import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/css/hotelview/HotelDayNightScene.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const flat = css.replace(/\s+/g, ' ');

/** Rules that keep the scene still below `scene`; what is animated there costs a phone over a gigabyte, and its browser reloads the page. */
const stillRules = (scene: string) => [
    `${scene} .octane-daynight-stack, ${scene} .octane-daynight-stack *, ${scene} .octane-daynight-stack *::before { animation: none; }`,
    `${scene} .octane-daynight-stack.is-leaving, ${scene} .octane-daynight-shooting-star, ${scene} .octane-daynight-ghost { display: none; }`
];

describe('day and night hotel view on phones', () => {
    it('animates nothing in the fitted scene', () => {
        for (const rule of stillRules('.octane-daynight-scene.is-fitted')) expect(flat).toContain(rule);
    });

    it('animates nothing on other touch screens', () => {
        const touch = flat.slice(flat.indexOf('@media (hover: none) and (pointer: coarse)'));

        expect(flat).toContain('@media (hover: none) and (pointer: coarse)');
        for (const rule of stillRules('.octane-daynight-scene')) expect(touch).toContain(rule);
    });
});
