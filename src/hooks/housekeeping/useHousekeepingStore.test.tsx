/* @vitest-environment jsdom */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HousekeepingApi } from '../../api';
import { resetSession } from '../../api/octane/session/SessionLifecycle';
import { SharedHookRegistry } from '../../state/useSharedHook';
import { useHousekeepingStore } from './useHousekeepingStore';

const mount = () => renderHook(() => useHousekeepingStore(), { wrapper: SharedHookRegistry });

afterEach(() => vi.restoreAllMocks());

describe('useHousekeepingStore', () => {
    it('forgets what was looked up, a new password included, when the session ends', () => {
        const { result } = mount();

        act(() => {
            result.current.seedUserFromAvatar(7, 'Alice', 'hd-180-1');
            result.current.revealPassword(7, 'Alice', 'secret');
            result.current.toggleUserSelection(7);
        });
        expect(result.current.passwordReveal?.password).toBe('secret');

        act(() => resetSession('user-changed'));

        expect(result.current.selectedUser).toBeNull();
        expect(result.current.passwordReveal).toBeNull();
        expect(result.current.selectedUserIds).toEqual([]);
        expect(result.current.isVisible).toBe(false);
    });

    it('drops a lookup that is answered after the session ended', async () => {
        let found: (user: unknown) => void;

        vi.spyOn(HousekeepingApi, 'findUserById').mockReturnValue(
            new Promise((resolve) => {
                found = resolve as never;
            })
        );

        const { result } = mount();
        let lookup: Promise<unknown>;

        act(() => {
            lookup = result.current.lookupUserById(7);
        });
        act(() => resetSession('ended'));
        await act(async () => {
            found({ id: 7, username: 'Alice' });
            await lookup;
        });

        expect(result.current.selectedUser).toBeNull();
        expect(result.current.isUserLoading).toBe(false);
    });

    it('keeps the log and the numbers when one refresh gets no answer', async () => {
        vi.spyOn(HousekeepingApi, 'listActionLog')
            .mockResolvedValueOnce([{ id: 1 }] as never)
            .mockRejectedValue(new Error('timeout'));
        vi.spyOn(HousekeepingApi, 'getDashboard')
            .mockResolvedValueOnce({ onlineUsers: 5 } as never)
            .mockRejectedValue(new Error('timeout'));

        const { result } = mount();

        for (let round = 0; round < 2; round++) {
            await act(async () => {
                await result.current.refreshAuditLog();
                await result.current.refreshDashboard();
            });

            expect(result.current.actionLog).toEqual([{ id: 1 }]);
            expect(result.current.dashboard).toEqual({ onlineUsers: 5 });
        }
    });
});
