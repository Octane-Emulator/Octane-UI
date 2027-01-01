/* @vitest-environment jsdom */
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { handlers, on } = vi.hoisted(() => {
    const handlers = new Map<unknown, (event: unknown) => void>();
    const on = (type: unknown, handler: (event: unknown) => void) => handlers.set(type, handler);
    return { handlers, on };
});

vi.mock('@octane/renderer', async (importOriginal) => {
    const real = await importOriginal<Record<string, unknown>>();
    const stubs = new Map<string, unknown>();
    const stub = (name: string) => {
        if (!stubs.has(name)) stubs.set(name, Object.assign(class {}, { stubName: name }));
        return stubs.get(name);
    };
    return new Proxy(real, {
        get: (target, prop: string) => (prop in target || prop === 'then' ? target[prop] : stub(prop)),
        has: (_, prop) => prop !== 'then'
    });
});
vi.mock('../../events', () => ({ useMessageEvent: on, useOctaneEvent: on }));
vi.mock('../../notification/useNotification', () => ({ useNotificationActions: () => ({ showMentionBubble: vi.fn() }) }));
vi.mock('../mentionsRequests', () => ({ requestMentions: vi.fn() }));
vi.mock('../../../api', async (importOriginal) => ({
    ...(await importOriginal<Record<string, unknown>>()),
    GetConfigurationValue: (_key: string, fallback: unknown) => fallback
}));

import { OctaneEventType } from '@octane/renderer';
import { requestMentions } from '../mentionsRequests';
import { useMentionMessages } from '../useMentionMessages';

describe('useMentionMessages', () => {
    it('asks for the mentions again once the connection is back', () => {
        renderHook(() => useMentionMessages());
        vi.mocked(requestMentions).mockClear();

        act(() => handlers.get(OctaneEventType.SOCKET_REAUTHENTICATED)({}));

        expect(requestMentions).toHaveBeenCalledTimes(1);
    });
});
