/* @vitest-environment jsdom */
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { VariablesWebApiClient, WebApiProfile } from '../../api';
import type { ExplorerHolderTarget } from '../../components/variables-explorer/VariablesExplorer.helpers';
import { useVariablesExplorerProfile } from './useVariablesExplorerProfile';

const profileOf = (entityId: number) => ({ entityId, variables: {} }) as unknown as WebApiProfile;
const client = { getProfile: async (_scope: string, _kind: string, entityId: number) => profileOf(entityId) } as unknown as VariablesWebApiClient;
const holder = (entityId: number) => ({ scope: 'user', kind: 'users', entityId }) as ExplorerHolderTarget;

describe('useVariablesExplorerProfile', () => {
    it.each([
        ['ends', (finish: { resolve: (value: unknown) => void; reject: (error: Error) => void }) => finish.resolve(profileOf(1))],
        ['fails', (finish: { resolve: (value: unknown) => void; reject: (error: Error) => void }) => finish.reject(new Error('offline'))]
    ])('keeps showing the next holder when a write for the one before %s late', async (_how, end) => {
        const { result, rerender } = renderHook(({ target }) => useVariablesExplorerProfile(client, target), { initialProps: { target: holder(1) } });

        await waitFor(() => expect(result.current.profile).toMatchObject({ entityId: 1 }));

        const finish = {} as { resolve: (value: unknown) => void; reject: (error: Error) => void };
        let written: Promise<boolean>;

        act(() => {
            written = result.current.write(
                () =>
                    new Promise((resolve, reject) => {
                        finish.resolve = resolve;
                        finish.reject = reject;
                    })
            );
        });
        rerender({ target: holder(2) });
        await waitFor(() => expect(result.current.profile).toMatchObject({ entityId: 2 }));

        await act(async () => {
            end(finish);
            await written;
        });

        expect(result.current.profile).toMatchObject({ entityId: 2 });
        expect(result.current.status).toBe('');
        expect(result.current.busy).toBe(false);
    });

    it('shows what a write made of the holder that is still open', async () => {
        const target = holder(1);
        const { result } = renderHook(() => useVariablesExplorerProfile(client, target));

        await waitFor(() => expect(result.current.profile).not.toBeNull());
        await act(async () => void (await result.current.write(async () => ({ ...profileOf(1), variables: { score: 5 } }))));

        expect(result.current.profile).toMatchObject({ variables: { score: 5 } });
    });

    it('says so when the holder could not be read again after a write', async () => {
        const target = holder(1);
        let isOffline = false;
        const failing = {
            getProfile: async () => {
                if (isOffline) throw new Error('offline');

                return profileOf(1);
            }
        } as unknown as VariablesWebApiClient;
        const { result } = renderHook(() => useVariablesExplorerProfile(failing, target));

        await waitFor(() => expect(result.current.profile).not.toBeNull());
        isOffline = true;
        await act(async () => void (await result.current.write(async () => undefined)));

        expect(result.current.status).not.toBe('');
    });
});
