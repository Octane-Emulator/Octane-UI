import { GetRoomEngine, type IRoomCaptureOptions, TextureUtils } from '@octane/renderer';

export interface RoomScreenshotOptions extends IRoomCaptureOptions {
    /** Fills what is behind the room with its background colour instead of leaving it open. */
    background: boolean;
    /** Cuts the empty edges off. */
    crop: boolean;
}

const LAYERS = ['me', 'avatars', 'noavatars'] as const;

/** The words after `:screenshot` (AIR): bg, view, me / avatars / noavatars, nome, noshadows and crop. */
export const parseScreenshotOptions = (words: string[], ownUserRoomId: number): RoomScreenshotOptions => {
    const given = words.map((word) => word.toLowerCase());

    return {
        background: given.includes('bg') || given.includes('background'),
        crop: given.includes('crop'),
        layer: LAYERS.find((layer) => given.includes(layer)) ?? null,
        viewOnly: given.includes('view'),
        hideOwnUser: given.includes('nome'),
        hideShadows: given.includes('noshadows'),
        ownUserRoomId
    };
};

export interface PixelBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** The smallest rectangle around every pixel of an RGBA picture that is not fully see-through; null for an empty one. */
export const visiblePixelBounds = (data: ArrayLike<number>, width: number, height: number): PixelBounds | null => {
    let left = width;
    let right = -1;
    let top = -1;
    let bottom = -1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (!data[(y * width + x) * 4 + 3]) continue;
            if (top < 0) top = y;

            bottom = y;
            left = Math.min(left, x);
            right = Math.max(right, x);
        }
    }

    return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
};

/** A PNG of the room as the options ask for it; null when there is no room to draw. */
export const captureRoomScreenshot = async (roomId: number, options: RoomScreenshotOptions, backgroundColor = 0): Promise<string | null> => {
    const texture = GetRoomEngine().createTextureFromRoom(roomId, 1, null, options);

    if (!texture) return null;

    try {
        if (!options.background && !options.crop) return await TextureUtils.generateImageUrl(texture);

        const source = TextureUtils.generateCanvas(texture) as HTMLCanvasElement;
        const pixels = options.crop ? source.getContext('2d')?.getImageData(0, 0, source.width, source.height).data : null;
        const area = (pixels && visiblePixelBounds(pixels, source.width, source.height)) ?? { x: 0, y: 0, width: source.width, height: source.height };
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = area.width;
        canvas.height = area.height;

        if (!context) return null;

        if (options.background) {
            context.fillStyle = `#${(backgroundColor & 0xffffff).toString(16).padStart(6, '0')}`;
            context.fillRect(0, 0, area.width, area.height);
        }

        context.drawImage(source, -area.x, -area.y);

        return canvas.toDataURL('image/png');
    } finally {
        // A whole-room texture: freed even when the image could not be made.
        texture.destroy(true);
    }
};
