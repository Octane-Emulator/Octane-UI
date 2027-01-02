export interface PicnicPortraitStar {
    /** From the middle of the head, in heads high. */
    x: number;
    y: number;
    color: string;
    brightness: number;
}

export interface PicnicPortrait {
    stars: PicnicPortraitStar[];
    width: number;
    height: number;
}

const OPAQUE = 128;
/** Darker than this is an outline: only the outer edge of it is drawn. */
const DARK = 0.035;

/** The firework colour nearest to a pixel: bright, since a light cannot be brown or grey. */
const lightColor = (r: number, g: number, b: number, brightness: number): string => {
    if (b > r + 28 && b > g + 10) return brightness > 0.5 ? '#61d8ff' : '#7189ff';
    if (b > r + 10 && g > r + 30) return '#3fffd4';
    if (g > b + 20 && g > r + 13) return '#5bf78c';
    if (r > g + 45 && b > g + 16) return '#ff70c2';
    if (g > r && g > b + 50) return brightness > 0.6 ? '#dcff39' : '#80da17';
    if (b > g + 25 && r > g + 25) return r > b ? '#fe5a9e' : '#986dff';
    if (r > g * 3) return '#ff3153';
    if (r - b < 17) return brightness > 0.72 ? '#d9fff8' : brightness > 0.33 ? '#63daff' : '#5886fe';
    if (brightness < 0.24) return '#cc6554';
    if (brightness < 0.4) return '#ff8053';

    return brightness > 0.74 ? '#ffdb9c' : '#ff923e';
};

/** Turns the picture of a head into lights, one for each pixel; `edgeColor` draws its outline. */
export const portraitOf = ({ data, width: fullWidth, height: fullHeight }: ImageData, edgeColor: string): PicnicPortrait => {
    const isOpaque = (x: number, y: number) => x >= 0 && y >= 0 && x < fullWidth && y < fullHeight && data[(y * fullWidth + x) * 4 + 3] >= OPAQUE;
    let left = fullWidth;
    let right = -1;
    let top = fullHeight;
    let bottom = -1;

    for (let y = 0; y < fullHeight; y++) {
        for (let x = 0; x < fullWidth; x++) {
            if (!isOpaque(x, y)) continue;

            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    }

    if (right < 0) return { stars: [], width: 0, height: 0 };

    const width = right - left + 1;
    const height = bottom - top + 1;
    const stars: PicnicPortraitStar[] = [];

    for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
            if (!isOpaque(x, y)) continue;

            const at = (y * fullWidth + x) * 4;
            const [r, g, b] = [data[at], data[at + 1], data[at + 2]];
            const brightness = (r * 0.3 + g * 0.6 + b * 0.1) / 255;
            const isDark = brightness < DARK;

            if (isDark && isOpaque(x - 1, y) && isOpaque(x + 1, y) && isOpaque(x, y - 1) && isOpaque(x, y + 1)) continue;

            stars.push({
                x: (x - left - (width - 1) / 2) / height,
                y: (y - top - (height - 1) / 2) / height,
                color: isDark ? edgeColor : lightColor(r, g, b, brightness),
                brightness: isDark ? 0.72 : 0.31 + 0.69 * brightness
            });
        }
    }

    return { stars, width, height };
};
