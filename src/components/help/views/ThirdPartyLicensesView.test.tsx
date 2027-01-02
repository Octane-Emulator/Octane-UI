import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import licenses from '../../../assets/third-party-licenses.json';

const trackers: { linkReceived(url: string): void }[] = [];

vi.mock('@octane/renderer', async (original) => ({
    ...(await original<Record<string, unknown>>()),
    AddLinkEventTracker: (tracker: { linkReceived(url: string): void }) => trackers.push(tracker),
    RemoveLinkEventTracker: () => undefined
}));

const { ThirdPartyLicensesView } = await import('./ThirdPartyLicensesView');

afterEach(() => {
    cleanup();
    trackers.length = 0;
});

const runtimeDependencies = (path: string): string[] => Object.keys(JSON.parse(readFileSync(path, 'utf8')).dependencies ?? {});

describe('third-party licenses', () => {
    it('lists every package the client is built with (node scripts/third-party-licenses.mjs)', () => {
        const listed = new Set(licenses.map(({ name }) => name));

        expect(runtimeDependencies('package.json').filter((name) => !listed.has(name))).toEqual([]);
        expect(licenses.filter(({ text, license }) => !text || !license)).toEqual([]);
    });

    it('opens by its link and shows the license of the library that is picked', async () => {
        render(<ThirdPartyLicensesView />);
        expect(screen.queryByText('Third-party licenses')).toBeNull();

        act(() => trackers[0].linkReceived('toolbar/third-party-licenses'));

        const react = licenses.findIndex(({ name }) => name === 'react');

        await screen.findByText(new RegExp(`^react ${licenses[react].version}`));
        fireEvent.change(screen.getByRole('combobox'), { target: { value: String(react) } });
        expect(document.querySelector('.octane-licenses__text')?.textContent).toBe(licenses[react].text);
    });
});
