import { describe, expect, it } from 'vitest';
import { PicnicCrowd, type PicnicCrowdRoom } from './PicnicCrowd';
import { portraitOf } from './picnicPortrait';

const picture = (width: number, height: number, paint: (x: number, y: number) => number[]) => {
    const data = new Uint8ClampedArray(width * height * 4);

    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(paint(x, y), (y * width + x) * 4);

    return { data, width, height, colorSpace: 'srgb' } as ImageData;
};
const head = picture(4, 4, () => [230, 170, 130, 255]);
const room = (ids: number[], over: Partial<PicnicCrowdRoom> = {}): PicnicCrowdRoom => ({
    hasPlayers: () => true,
    playerIds: () => ids,
    figureOf: (id) => `figure-${id}`,
    isHidden: () => false,
    headOf: () => head,
    ...over
});
const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe('the players in the fireworks', () => {
    it('gives everyone one place, in the same order on every screen', () => {
        const one = new PicnicCrowd(room(range(40)), 77).slots.map((slot) => slot.id);
        const other = new PicnicCrowd(room([...range(40)].reverse()), 77).slots.map((slot) => slot.id);

        expect(one).toEqual(other);
        expect([...one].sort((a, b) => a - b)).toEqual(range(40));
        expect(new PicnicCrowd(room(range(40)), 78).slots.map((slot) => slot.id)).not.toEqual(one);
    });

    it('fits any crowd between the new year and the finale', () => {
        for (const count of [1, 12, 13, 60, 200]) {
            const { slots } = new PicnicCrowd(room(range(count)), 1);

            expect(slots).toHaveLength(count);
            expect(Math.min(...slots.map((slot) => slot.at))).toBe(32.5);
            expect(Math.max(...slots.map((slot) => slot.at))).toBeLessThan(57.6);
        }

        expect(new PicnicCrowd(room([]), 1).slots).toEqual([]);
    });

    it('waits for the list of players when someone comes in during the show', () => {
        let hasPlayers = false;
        const crowd = new PicnicCrowd(room(range(5), { hasPlayers: () => hasPlayers }), 1);

        crowd.prepare(10);
        expect(crowd.slots).toEqual([]);
        hasPlayers = true;
        crowd.prepare(11);
        expect(crowd.slots).toEqual(new PicnicCrowd(room(range(5)), 1).slots.map((slot) => expect.objectContaining({ id: slot.id, at: slot.at })));
        crowd.prepare(12);
        expect(crowd.slots).toHaveLength(5);
    });

    it('draws one head at a time, and asks again for clothes that are still loading', () => {
        const asked: string[] = [];
        let isLoaded = false;
        const crowd = new PicnicCrowd(
            room(range(2), {
                headOf: (figure) => {
                    asked.push(figure);
                    return isLoaded ? head : null;
                }
            }),
            1
        );

        crowd.prepare(1);
        expect(asked).toHaveLength(1);
        crowd.prepare(1.1);
        crowd.prepare(1.2);
        expect(asked).toHaveLength(2);

        isLoaded = true;
        crowd.prepare(1.7);
        crowd.prepare(1.7);
        crowd.prepare(1.7);
        expect(asked).toHaveLength(4);
        expect(crowd.slots.every((slot) => !!crowd.faceOf(slot))).toBe(true);
    });

    it('hides the face of a player who is blocked, also in the middle of their burst', () => {
        const hidden = new Set<number>();
        const crowd = new PicnicCrowd(room(range(1), { isHidden: (id) => hidden.has(id) }), 1);

        crowd.prepare(1);
        expect(crowd.faceOf(crowd.slots[0])).toBeDefined();
        expect(crowd.showsHiddenFace).toBe(false);
        hidden.add(1);
        expect(crowd.showsHiddenFace).toBe(true);
        expect(crowd.faceOf(crowd.slots[0])).toBeUndefined();
    });
});

describe('a head in lights', () => {
    it('cuts off the empty border, keeps the middle in the middle and leaves the inside of black parts dark', () => {
        // A black square of 5 x 5 in a picture of 9 x 9: only its 16 edge pixels are lit, in the edge colour.
        const inSquare = (x: number, y: number) => x >= 3 && x < 8 && y >= 1 && y < 6;
        const { stars, width, height } = portraitOf(
            picture(9, 9, (x, y) => [0, 0, 0, inSquare(x, y) ? 255 : 0]),
            '#123456'
        );

        expect([width, height]).toEqual([5, 5]);
        expect(stars).toHaveLength(16);
        expect(new Set(stars.map((star) => star.color))).toEqual(new Set(['#123456']));
        expect(stars.reduce((sum, star) => sum + star.x + star.y, 0)).toBeCloseTo(0);
        expect(
            portraitOf(
                picture(3, 3, () => [0, 0, 0, 0]),
                '#fff'
            ).stars
        ).toEqual([]);
    });
});
