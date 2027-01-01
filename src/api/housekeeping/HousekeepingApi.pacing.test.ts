import { beforeEach, describe, expect, it, vi } from 'vitest';

const wire = vi.hoisted(() => ({
    sent: [] as { name: string; args: unknown[] }[],
    subscribers: [] as { type: unknown; handler: (event: unknown) => void }[]
}));

vi.mock('@octane/renderer', () => {
    const classes = new Map<string, unknown>();
    const known: Record<string, unknown> = {
        GetCommunication: () => ({
            connection: {},
            subscribeMessage: (type: unknown, handler: (event: unknown) => void) => {
                const entry = { type, handler };

                wire.subscribers.push(entry);

                return () => wire.subscribers.splice(wire.subscribers.indexOf(entry), 1);
            }
        })
    };

    return new Proxy(known, {
        has: (_target, name) => name !== 'then',
        getOwnPropertyDescriptor: () => ({ configurable: true, enumerable: true }),
        get: (target, name: string) => {
            if (name === 'then') return undefined;
            if (name in target) return target[name];
            if (!classes.has(name)) {
                classes.set(
                    name,
                    class {
                        public readonly packet = name;
                        public readonly args: unknown[];
                        constructor(...args: unknown[]) {
                            this.args = args;
                        }
                    }
                );
            }

            return classes.get(name);
        }
    });
});
vi.mock('../octane/SendMessageComposer', () => ({
    SendMessageComposer: (composer: { packet: string; args: unknown[] }) => wire.sent.push({ name: composer.packet, args: composer.args })
}));

import { HousekeepingActionResultEvent, HousekeepingListEvent } from '@octane/renderer';
import { HousekeepingApi } from './HousekeepingApi';

const answer = (type: unknown, parser: object) => {
    for (const entry of [...wire.subscribers]) if (entry.type === type) entry.handler({ getParser: () => parser });
};
const acknowledge = (actionKey: string, ok = true) => answer(HousekeepingActionResultEvent, { actionKey, ok, actionId: 1, message: '' });

describe('the pace of housekeeping requests', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        // Far past what an earlier test sent.
        vi.advanceTimersByTime(60_000);
        wire.sent.length = 0;
        wire.subscribers.length = 0;
    });

    it('bans several users one after the other, each with an answer of its own', async () => {
        const results = [7, 8, 9].map((id) => HousekeepingApi.banUser(id, 'spam', 18));
        const settled: number[] = [];

        results.forEach((result, index) => {
            void result.then(() => settled.push(index));
        });

        await vi.advanceTimersByTimeAsync(0);
        expect(wire.sent.map((packet) => packet.args[0])).toEqual([7]);

        acknowledge('user.ban');
        await vi.advanceTimersByTimeAsync(0);
        // One answer is for one user.
        expect(settled).toEqual([0]);

        // The server hears a second ban after a second.
        await vi.advanceTimersByTimeAsync(1_000);
        expect(wire.sent).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(200);
        expect(wire.sent.map((packet) => packet.args[0])).toEqual([7, 8]);

        acknowledge('user.ban', false);
        await vi.advanceTimersByTimeAsync(1_200);
        acknowledge('user.ban');

        expect((await Promise.all(results)).map((result) => result.ok)).toEqual([true, false, true]);
    });

    it('does not hold up another kind of action', async () => {
        void HousekeepingApi.banUser(7, 'spam', 18);
        void HousekeepingApi.kickUser(7, 'spam');
        await vi.advanceTimersByTimeAsync(0);

        expect(wire.sent.map((packet) => packet.name)).toEqual(['HousekeepingBanUserComposer', 'HousekeepingKickUserComposer']);
    });

    it('asks for the list switched to last once the server hears it, and skips the one in between', async () => {
        const first = new AbortController();
        const second = new AbortController();

        HousekeepingApi.requestList('user.chatlog', 7, first.signal).catch(() => undefined);
        await vi.advanceTimersByTimeAsync(0);
        first.abort();
        HousekeepingApi.requestList('user.visits', 7, second.signal).catch(() => undefined);
        await vi.advanceTimersByTimeAsync(0);
        second.abort();

        const last = HousekeepingApi.requestList('user.names', 7);

        await vi.advanceTimersByTimeAsync(400);
        expect(wire.sent).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(200);
        expect(wire.sent.map((packet) => packet.args[0])).toEqual(['user.chatlog', 'user.names']);

        answer(HousekeepingListEvent, { listKey: 'user.names', targetId: 7, ok: true, message: '', columns: [], rows: [] });
        expect((await last).listKey).toBe('user.names');
    });
});
