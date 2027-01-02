/* @vitest-environment jsdom */
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
    answer: null as (event: { getParser(): { requestId: number } }) => void,
    asked: [] as number[],
    shown: [] as unknown[][]
}));

vi.mock('@octane/renderer', () => ({
    GetEventDispatcher: () => ({ dispatchEvent: (event: { args: unknown[] }) => state.shown.push(event.args) }),
    LatencyPingRequestMessageComposer: class {
        constructor(readonly id: number) {}
    },
    LatencyPingResponseEvent: class {},
    RoomSessionChatEvent: class {
        static CHAT_EVENT = 'chat';
        static CHAT_TYPE_PING = 11;
        args: unknown[];
        constructor(...args: unknown[]) {
            this.args = args;
        }
    },
    SystemChatStyleEnum: { GENERIC: 1 }
}));
vi.mock('../../../api', () => ({ SendMessageComposer: ({ id }: { id: number }) => state.asked.push(id) }));
vi.mock('../../events', () => ({
    useMessageEvent: (_type: unknown, handler: typeof state.answer) => {
        state.answer = handler;
    }
}));

const { useShowPing } = await import('./useShowPing');
const answer = (requestId: number) => act(() => state.answer({ getParser: () => ({ requestId }) }));

beforeEach(() => {
    state.asked = [];
    state.shown = [];
});

describe(':ping', () => {
    it('shows its own round trip once, over the own avatar', () => {
        const session = { ownRoomIndex: 4 };
        const { result } = renderHook(() => useShowPing());

        act(() => result.current(session as never));
        expect(state.asked).toHaveLength(1);

        // An answer to the statistics readout is not ours.
        answer(1);
        expect(state.shown).toEqual([]);

        answer(state.asked[0]);
        answer(state.asked[0]);
        expect(state.shown).toHaveLength(1);
        expect(state.shown[0].slice(0, 5)).toEqual(['chat', session, 4, '', 11]);
        expect(state.shown[0].at(-1)).toBeGreaterThanOrEqual(0);
    });

    it('does nothing outside a room', () => {
        const { result } = renderHook(() => useShowPing());

        act(() => result.current(null));
        expect(state.asked).toEqual([]);
    });
});
