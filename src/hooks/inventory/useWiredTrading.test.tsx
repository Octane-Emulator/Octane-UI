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
vi.mock('@/state/useSharedHook', () => ({
    createSharedFieldsHook: (hook: () => unknown) => () => hook(),
    registerSharedHook: () => {},
    useSharedHook: (hook: () => unknown) => hook()
}));
vi.mock('../events', () => ({ useMessageEvent: on, useOctaneEvent: on }));
vi.mock('../notification', () => ({ useNotificationActions: () => ({ simpleAlert: () => {} }) }));
vi.mock('./useInventoryFurni', () => ({ useInventoryFurni: () => ({}) }));

import { OctaneEventType, WiredTradeOpenEvent } from '@octane/renderer';
import { useWiredTrading } from './useWiredTrading';

describe('useWiredTrading', () => {
    it('closes the trade when the connection was lost and is back', () => {
        const { result } = renderHook(() => useWiredTrading());

        act(() => handlers.get(WiredTradeOpenEvent)({ getParser: () => ({ requirementType: -1, giveRules: [], timeoutSeconds: 60 }) }));
        expect(result.current.isOpen).toBe(true);

        act(() => handlers.get(OctaneEventType.SOCKET_REAUTHENTICATED)({}));
        expect(result.current.isOpen).toBe(false);
    });
});
