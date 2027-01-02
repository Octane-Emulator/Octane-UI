import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const setIntParams = vi.fn();
const setSourceTypes = vi.fn();
let trigger: { intData: number[]; furniSourceTypes: number[] } | null = null;

vi.mock('../../../../api', () => ({
    LocalizeText: (key: string) => key,
    localizeWithFallback: (key: string) => key,
    WiredFurniType: {}
}));
vi.mock('../../../../hooks', () => ({ useWired: () => ({ trigger, setIntParams, setSourceTypes }) }));
vi.mock('../../../../common', () => ({ Text: ({ children }: PropsWithChildren) => <span>{children}</span> }));
vi.mock('../WiredSourcesSelector', () => ({ WiredSourcesSelector: () => null }));
vi.mock('./WiredTriggerBaseView', () => ({
    WiredTriggerBaseView: ({ children, save }: PropsWithChildren<{ save: () => void }>) => (
        <div>
            {children}
            <button type="button" onClick={save}>
                Save
            </button>
        </div>
    )
}));

import { WiredTriggerAvatarWalksOnFurniView } from './WiredTriggerAvatarWalksOnFurni';

beforeEach(() => setIntParams.mockClear());
afterEach(cleanup);

it('saves whether each step over the furni counts, which a box without numbers does not', () => {
    trigger = { intData: [], furniSourceTypes: [200] };
    render(<WiredTriggerAvatarWalksOnFurniView />);
    fireEvent.click(screen.getByText('Save'));
    expect(setIntParams).toHaveBeenLastCalledWith([0]);

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Save'));
    expect(setIntParams).toHaveBeenLastCalledWith([1]);
    expect(setSourceTypes).toHaveBeenLastCalledWith({ furni: [200], users: [] });
});

it('shows the box as it was saved', () => {
    trigger = { intData: [1], furniSourceTypes: [100] };
    render(<WiredTriggerAvatarWalksOnFurniView />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
});
