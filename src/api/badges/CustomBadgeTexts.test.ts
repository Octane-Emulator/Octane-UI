import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const values = vi.hoisted(() => new Map<string, string>());

vi.mock('@octane/renderer', () => ({
    GetConfiguration: () => ({ getValue: (_key: string, fallback: string) => fallback, interpolate: (value: string) => value }),
    GetLocalizationManager: () => ({
        getBadgeName: (code: string) => values.get(`badge_name_${code}`) ?? '',
        getBadgeDesc: (code: string) => values.get(`badge_desc_${code}`) ?? '',
        setValue: (key: string, value: string) => values.set(key, value)
    })
}));

const CODE = 'CUSTABCDE-1700000000';
const LATER = 'CUSTFGHIJ-1700000100';

// The names of badges people draw were only loaded by somebody's own inventory and the badge editor: on a profile or in
// a room everybody else read badge_name_CUST….
describe('texts of badges people draw', () => {
    let texts: Record<string, string> = {};
    const load = vi.fn(async () => new Response(JSON.stringify({ texts })));

    beforeEach(() => {
        vi.resetModules();
        vi.useFakeTimers();
        values.clear();
        load.mockClear();
        vi.stubGlobal('fetch', load);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('are loaded once for whoever shows one, and again for a badge drawn later', async () => {
        const { ensureCustomBadgeText } = await import('./CustomBadgeApi');
        const { LocalizeBadgeName } = await import('../utils/LocalizeBageName');

        texts = { [`badge_name_${CODE}`]: 'Rood' };
        await ensureCustomBadgeText('ACH_1');
        expect(load).not.toHaveBeenCalled();
        await ensureCustomBadgeText(CODE);
        await ensureCustomBadgeText(CODE);
        expect(load).toHaveBeenCalledTimes(1);
        expect(LocalizeBadgeName(CODE)).toBe('Rood');

        texts = { ...texts, [`badge_name_${LATER}`]: '' };
        await ensureCustomBadgeText(LATER);
        expect(load).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(30_000);
        await ensureCustomBadgeText(LATER);
        expect(load).toHaveBeenCalledTimes(2);
        expect(values.get(`badge_name_${LATER}`)).toBe(LATER);
    });

    it('show the code and no description for one that has none', async () => {
        const { LocalizeBadgeName } = await import('../utils/LocalizeBageName');
        const { LocalizeBadgeDescription } = await import('../utils/LocalizeBadgeDescription');

        expect([LocalizeBadgeName(CODE), LocalizeBadgeDescription(CODE)]).toEqual([CODE, '']);
        expect([LocalizeBadgeName('ACH_1'), LocalizeBadgeDescription('ACH_1')]).toEqual(['badge_name_ACH_1', 'badge_desc_ACH_1']);
    });
});
