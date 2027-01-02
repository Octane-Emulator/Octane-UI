import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileReservedNamesLink } from './ProfileReservedNamesLink';

const mocks = vi.hoisted(() => ({ send: vi.fn(), confirm: vi.fn(), handlers: new Map<string, (event: unknown) => void>() }));

vi.mock('@octane/renderer', () => ({
    GetReservedNamesComposer: class GetReservedNamesComposer {},
    NameChangeBoughtEvent: class NameChangeBoughtEvent {},
    ReleaseReservedNameComposer: class ReleaseReservedNameComposer {
        constructor(public readonly id: number) {}
    },
    ReservedNamesEvent: class ReservedNamesEvent {}
}));

vi.mock('../../api', () => ({
    localizeWithFallback: (_key: string, fallback: string) => fallback,
    SendMessageComposer: mocks.send
}));

vi.mock('../../common', () => ({
    OctaneCardView: ({ children }: { children: ReactNode }) => <div role="dialog">{children}</div>,
    OctaneCardHeaderView: ({ onCloseClick }: { onCloseClick: () => void }) => (
        <button type="button" onClick={onCloseClick}>
            close
        </button>
    ),
    OctaneCardContentView: ({ children }: { children: ReactNode }) => <div>{children}</div>
}));

vi.mock('../../hooks', () => ({
    useMessageEvent: (type: { name: string }, handler: (event: unknown) => void) => mocks.handlers.set(type.name, handler),
    useNotificationActions: () => ({ showConfirm: mocks.confirm })
}));

const fire = (name: string, parser: unknown) => act(() => mocks.handlers.get(name)({ getParser: () => parser }));

beforeEach(() => {
    vi.clearAllMocks();
    render(<ProfileReservedNamesLink className="link" />);
});

afterEach(cleanup);

describe('ProfileReservedNamesLink', () => {
    it('asks the hotel, and is not there when it keeps no names', () => {
        expect(mocks.send).toHaveBeenCalledTimes(1);
        fire('ReservedNamesEvent', { max: 0, names: [] });
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('shows the names and releases one after a confirm', () => {
        fire('ReservedNamesEvent', { max: 3, names: [{ id: 7, name: 'Ada' }] });
        fireEvent.click(screen.getByText('Reserved names (1 / 3)'));
        expect(screen.getByRole('dialog')).toHaveTextContent('Ada');

        fireEvent.click(screen.getByText('Release name'));
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(mocks.confirm.mock.calls[0][0]).toContain('Ada');
        act(() => mocks.confirm.mock.calls[0][1]());
        expect(mocks.send).toHaveBeenLastCalledWith(expect.objectContaining({ id: 7 }));

        fire('ReservedNamesEvent', { max: 3, names: [] });
        expect(screen.getByRole('dialog')).toHaveTextContent('You have no reserved names.');
        fireEvent.click(screen.getByText('close'));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('opens when a name change is refused because all places are taken', () => {
        fire('ReservedNamesEvent', { max: 1, names: [{ id: 7, name: 'Ada' }] });
        fire('NameChangeBoughtEvent', { result: 3 });
        expect(screen.queryByRole('dialog')).toBeNull();
        fire('NameChangeBoughtEvent', { result: 6 });
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
});
