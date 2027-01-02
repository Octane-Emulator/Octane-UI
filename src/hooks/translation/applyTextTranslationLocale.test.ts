/* @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';

const texts = vi.hoisted(() => ({
    shown: null as string | null,
    answers: new Map<string, (text: string) => void>()
}));

vi.mock('@octane/renderer', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    GetConfiguration: () => ({ getValue: (key: string) => (key === 'base.locale' ? 'en' : ''), interpolate: (value: string) => value }),
    GetLocalizationManager: () => ({
        getValue: (key: string) => key,
        getValueWithParameters: (key: string) => key,
        setOverrideValues: (values: Map<string, string>) => {
            texts.shown = values.get('hello');
        },
        clearOverrideValues: () => {
            texts.shown = null;
        }
    }),
    GetSessionDataManager: () => ({ applyFurnitureDataOverrides: async () => undefined, clearFurnitureDataOverrides: () => undefined })
}));

import { applyTextTranslationLocale } from './useTranslation';

const answer = (file: string) => {
    for (const [url, resolve] of texts.answers) if (url.includes(`ExternalTexts_${file}`)) resolve(JSON.stringify({ hello: file }));
};

describe('applyTextTranslationLocale', () => {
    afterEach(() => vi.unstubAllGlobals());

    const choose = () => {
        texts.shown = null;
        texts.answers.clear();
        vi.stubGlobal(
            'fetch',
            (url: string) =>
                new Promise((resolve) => {
                    texts.answers.set(String(url), (text) => resolve({ ok: true, text: async () => text }));
                })
        );
    };

    it('keeps the language chosen last when the one before loads slower', async () => {
        choose();

        const german = applyTextTranslationLocale('de');
        const french = applyTextTranslationLocale('fr');

        answer('fr');
        await french;
        expect(texts.shown).toBe('fr');

        answer('de');
        await german;
        expect(texts.shown).toBe('fr');
    });

    it('stays with the texts of the hotel when those were chosen meanwhile', async () => {
        choose();

        const german = applyTextTranslationLocale('de');

        await applyTextTranslationLocale('');
        answer('de');
        await german;

        expect(texts.shown).toBeNull();
    });
});
