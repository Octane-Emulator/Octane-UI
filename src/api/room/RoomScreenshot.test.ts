import { describe, expect, it, vi } from 'vitest';

const room = vi.hoisted(() => ({ asked: [] as unknown[], texture: { destroy: vi.fn() } as { destroy: () => void } | null }));

vi.mock('@octane/renderer', () => ({
    GetRoomEngine: () => ({
        createTextureFromRoom: (...given: unknown[]) => {
            room.asked.push(given);

            return room.texture;
        }
    }),
    TextureUtils: { generateImageUrl: async () => 'data:picture' }
}));

import { captureRoomScreenshot, parseScreenshotOptions, visiblePixelBounds } from './RoomScreenshot';

describe(':screenshot', () => {
    it('reads the words of the original client, in any case and order', () => {
        expect(parseScreenshotOptions([], 3)).toEqual({
            background: false,
            crop: false,
            layer: null,
            viewOnly: false,
            hideOwnUser: false,
            hideShadows: false,
            ownUserRoomId: 3
        });
        expect(parseScreenshotOptions(['CROP', 'avatars', 'noshadows', 'bg', 'view', 'nome'], 3)).toEqual({
            background: true,
            crop: true,
            layer: 'avatars',
            viewOnly: true,
            hideOwnUser: true,
            hideShadows: true,
            ownUserRoomId: 3
        });
    });

    it('crops to what can be seen', () => {
        const pixels = new Uint8Array(4 * 3 * 4);

        expect(visiblePixelBounds(pixels, 4, 3)).toBeNull();

        pixels[(1 * 4 + 2) * 4 + 3] = 1;
        pixels[(2 * 4 + 1) * 4 + 3] = 255;

        expect(visiblePixelBounds(pixels, 4, 3)).toEqual({ x: 1, y: 1, width: 2, height: 2 });
    });

    it('asks the room for it and frees the texture', async () => {
        const options = parseScreenshotOptions(['me'], 3);

        expect(await captureRoomScreenshot(7, options)).toBe('data:picture');
        expect(room.asked).toEqual([[7, 1, null, options]]);
        expect(room.texture?.destroy).toHaveBeenCalledWith(true);

        room.texture = null;

        expect(await captureRoomScreenshot(7, options)).toBeNull();
    });
});
