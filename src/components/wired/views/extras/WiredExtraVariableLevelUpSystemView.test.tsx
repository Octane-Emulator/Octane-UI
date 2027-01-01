import { cleanup, render } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const setIntParams = vi.fn();
const setStringParam = vi.fn();
let trigger: { stringData: string; intData: number[] } | null = null;
let baseProps: { save: () => void } | null = null;

vi.mock('../../../../api', () => ({
    LocalizeText: (key: string) => key,
    localizeWithFallback: (_key: string, fallback: string) => fallback,
    WiredFurniType: { STUFF_SELECTION_OPTION_NONE: 0 }
}));
vi.mock('../../../../common', () => ({ Text: ({ children }: PropsWithChildren) => <span>{children}</span> }));
vi.mock('../../../../hooks', () => ({ useWired: () => ({ trigger, setIntParams, setStringParam }) }));
vi.mock('./WiredExtraBaseView', () => ({
    WiredExtraBaseView: (props: PropsWithChildren<{ save: () => void }>) => {
        baseProps = { save: props.save };
        return <div>{props.children}</div>;
    }
}));

const { WiredExtraVariableLevelUpSystemView } = await import('./WiredExtraVariableLevelUpSystemView');

const rows = () => document.querySelectorAll('.octane-wired__levelup-preview-entry').length;

describe('WiredExtraVariableLevelUpSystemView', () => {
    afterEach(cleanup);

    it('works out no more levels than the server does, and lists only the first of many', () => {
        trigger = { stringData: '', intData: [1, 1, 10, 20_000] };
        render(<WiredExtraVariableLevelUpSystemView />);

        // A thousand, and the line that says there are more.
        expect(rows()).toBe(1_001);
        baseProps.save();
        expect(setIntParams).toHaveBeenLastCalledWith([1, 1, 10, 10_000]);
    });

    it('leaves out a typed level above the most there can be', () => {
        trigger = { stringData: '1=0\n3=100\n20000=5', intData: [1, 0] };
        render(<WiredExtraVariableLevelUpSystemView />);

        expect(rows()).toBe(3);
        baseProps.save();
        expect(setStringParam).toHaveBeenLastCalledWith('1=0\n3=100\n20000=5');
    });
});
