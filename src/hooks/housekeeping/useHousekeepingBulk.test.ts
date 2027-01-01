/* @vitest-environment jsdom */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    api: {} as Record<string, (...args: unknown[]) => Promise<unknown>>,
    store: {} as Record<string, unknown>,
    bubble: vi.fn()
}));

vi.mock('../../api', async () => {
    const validation = await vi.importActual<object>('../../api/housekeeping/HousekeepingValidation');
    const actions = await vi.importActual<object>('../../api/housekeeping/HousekeepingActionType');

    return {
        ...validation,
        ...actions,
        GetRoomSession: () => null,
        HousekeepingApi: mocks.api,
        HousekeepingErrorKey: { NONE: 'none' },
        LocalizeText: (key: string) => key,
        NotificationBubbleType: { INFO: 'info' }
    };
});
vi.mock('../notification', () => ({ useNotificationActions: () => ({ showSingleBubble: mocks.bubble }) }));
vi.mock('./useHousekeepingStore', () => ({ useHousekeepingStore: () => mocks.store }));

import { useHousekeepingActions } from './useHousekeepingActions';

type Selected = { id: number; [key: string]: unknown } | null;

/** A selection as the store keeps it: a value, or a change of the value that is there by then. */
const selection = (start: Selected) => {
    const box = {
        current: start,
        set: (next: Selected | ((value: Selected) => Selected)) => {
            box.current = typeof next === 'function' ? next(box.current) : next;
        }
    };

    return box;
};

let user: ReturnType<typeof selection>;
let room: ReturnType<typeof selection>;
let done: ReturnType<typeof vi.fn>;

beforeEach(() => {
    for (const key of Object.keys(mocks.api)) delete mocks.api[key];
    user = selection({ id: 7, username: 'Alice', rank: 1 });
    room = selection({ id: 70, name: 'Old', isLocked: false, settings: null });
    done = vi.fn();
    mocks.bubble.mockReset();
    mocks.store = {
        selectedUser: user.current,
        selectedRoom: room.current,
        setSelectedUser: user.set,
        setSelectedRoom: room.set,
        markActionPending: vi.fn(),
        markActionDone: done,
        recordActionMetric: vi.fn(),
        revealPassword: vi.fn()
    };
});

describe('bulk actions', () => {
    const ban = async (answers: (() => Promise<unknown>)[]) => {
        mocks.api.banUser = vi.fn(async (id: number) => answers[id - 1]()) as never;

        const { result } = renderHook(() => useHousekeepingActions());

        return result.current.banUsersBulk(
            answers.map((_, index) => index + 1),
            'spam',
            18
        );
    };
    const ok = async () => ({ ok: true });
    const refused = async () => ({ ok: false });
    const broken = async () => {
        throw new Error('net');
    };
    const nothing = async () => null;

    it('says that all of them succeeded', async () => {
        expect(await ban([ok, ok])).toEqual({ ok: 2, failed: 0 });
        expect(done).toHaveBeenLastCalledWith(null, 'housekeeping.bulk.success');
    });

    it('says so when some of them failed', async () => {
        expect(await ban([ok, refused, broken, nothing])).toEqual({ ok: 1, failed: 3 });
        expect(done).toHaveBeenLastCalledWith('housekeeping.bulk.partial', null);
    });

    it('says so when all of them failed', async () => {
        expect(await ban([refused, broken])).toEqual({ ok: 0, failed: 2 });
        expect(done).toHaveBeenLastCalledWith('housekeeping.bulk.failed', null);
    });

    it('does nothing for an empty selection', async () => {
        expect(await ban([])).toEqual({ ok: 0, failed: 0 });
        expect(done).not.toHaveBeenCalled();
    });
});

describe('an answer that comes after something else was selected', () => {
    it('changes the rank on the card that is still open', async () => {
        mocks.api.setUserRank = async () => ({ ok: true });

        const { result } = renderHook(() => useHousekeepingActions());

        await act(async () => void (await result.current.setUserRank(7, 3)));
        expect(user.current).toMatchObject({ id: 7, rank: 3 });
    });

    it('leaves the card of the next user open', async () => {
        mocks.api.setUserRank = async () => {
            user.set({ id: 8, username: 'Bob', rank: 2 });

            return { ok: true };
        };

        const { result } = renderHook(() => useHousekeepingActions());

        await act(async () => void (await result.current.setUserRank(7, 3)));
        expect(user.current).toEqual({ id: 8, username: 'Bob', rank: 2 });
    });

    it.each(['openRoom', 'closeRoom', 'deleteRoom'] as const)('leaves the page of the next room open after %s', async (action) => {
        mocks.api[action] = async () => {
            room.set({ id: 71, name: 'Next' });

            return { ok: true };
        };

        const { result } = renderHook(() => useHousekeepingActions());

        await act(async () => void (await result.current[action](70)));
        expect(room.current).toEqual({ id: 71, name: 'Next' });
    });

    it('closes the page of a room that was deleted', async () => {
        mocks.api.deleteRoom = async () => ({ ok: true });

        const { result } = renderHook(() => useHousekeepingActions());

        await act(async () => void (await result.current.deleteRoom(70)));
        expect(room.current).toBeNull();
    });
});
