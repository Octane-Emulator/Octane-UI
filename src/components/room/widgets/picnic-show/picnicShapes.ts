import { COOL, type PicnicDot, WARM } from './picnicMath';

const GLYPHS = {
    A: [14, 17, 17, 31, 17, 17, 17],
    B: [30, 17, 17, 30, 17, 17, 30],
    C: [15, 16, 16, 16, 16, 16, 15],
    D: [30, 17, 17, 17, 17, 17, 30],
    E: [31, 16, 16, 30, 16, 16, 31],
    F: [31, 16, 16, 30, 16, 16, 16],
    G: [15, 16, 16, 23, 17, 17, 15],
    H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14],
    J: [7, 2, 2, 2, 2, 18, 12],
    K: [17, 18, 20, 24, 20, 18, 17],
    L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17],
    N: [17, 25, 25, 21, 19, 19, 17],
    O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13],
    R: [30, 17, 17, 30, 20, 18, 17],
    S: [15, 16, 16, 14, 1, 1, 30],
    T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14],
    V: [17, 17, 17, 17, 17, 10, 4],
    W: [17, 17, 17, 21, 21, 21, 10],
    X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 10, 4, 4, 4, 4],
    Z: [31, 1, 2, 4, 8, 16, 31],
    0: [14, 17, 17, 17, 17, 17, 14],
    1: [4, 12, 4, 4, 4, 4, 14],
    2: [30, 1, 1, 14, 16, 16, 31],
    3: [30, 1, 1, 14, 1, 1, 30],
    4: [17, 17, 17, 31, 1, 1, 1],
    5: [31, 16, 16, 30, 1, 1, 30],
    6: [14, 16, 16, 30, 17, 17, 14],
    7: [31, 1, 2, 4, 8, 8, 8],
    8: [14, 17, 17, 14, 17, 17, 14],
    9: [14, 17, 17, 15, 1, 1, 14],
    ':': [0, 4, 4, 0, 4, 4, 0],
    "'": [4, 4, 8],
    '!': [4, 4, 4, 4, 4, 0, 4]
};

function eachPixel(text: string, paint: (x: number, y: number) => void) {
    const t = text.toUpperCase();
    for (let r = 0; r < t.length; r++) {
        const a = GLYPHS[t[r]];
        if (a) {
            for (let s = 0; s < a.length; s++) {
                for (let o = 0; o < 5; o++) {
                    if (a[s] & (16 >> o)) {
                        paint(r * 6 + o, s);
                    }
                }
            }
        }
    }
}

/** A line of text in lights, five by seven dots a letter. */
export function titleShape(text: string, top: number, step: number, colors: string[]) {
    const a: PicnicDot[] = [];
    eachPixel(text, (s, o) => {
        for (let d = 0; d < 2; d++) {
            for (let c = 0; c < 2; c++) {
                a.push({
                    x: (s * 2 + d - (text.length * 6 - 1.5)) * step,
                    y: (o * 2 + c - 6.5) * step + top - 64,
                    color: colors[Math.floor(o / 2)],
                    opacity: 1
                });
            }
        }
    });
    return a;
}

const DIGITS = [
    '01110/11011/11011/11011/11011/11011/01110',
    '00110/01110/00110/00110/00110/00110/01111',
    '11110/00011/00011/01110/11000/11000/11111',
    '11110/00011/00011/01110/00011/00011/11110',
    '11011/11011/11011/11111/00011/00011/00011',
    '11111/11000/11000/11110/00011/00011/11110',
    '01111/11000/11000/11110/11011/11011/01110',
    '11111/00011/00011/00110/00110/01100/01100',
    '01110/11011/11011/01110/11011/11011/01110',
    '01110/11011/11011/01111/00011/00011/11110'
];

/** A number in big digits: the countdown and the new year. */
export function numberShape(value: number) {
    const e = String(value);
    const t = value > 10 ? 5 : value === 10 ? 4 : 6;
    const r = value > 10 ? 2.16 : 1.85;
    const a = value > 10 ? WARM : COOL;
    const s = ((e.length * 6 - 1) * t - 1) / 2 + (e[0] === '1' ? t / 2 : 0);
    const o: PicnicDot[] = [];
    for (let d = 0; d < e.length; d++) {
        const c = DIGITS[Number(e[d])].split('/');
        for (let f = 0; f < 7 * t; f++) {
            const l = a[Math.floor((3.8 * f) / (7 * t))];
            for (let b = 0; b < 5 * t; b++) {
                if (c[Math.floor(f / t)][Math.floor(b / t)] !== '0') {
                    o.push({
                        x: (d * 6 * t + b - s) * r,
                        y: (f - (7 * t - 1) / 2) * r,
                        color: l,
                        opacity: 1
                    });
                }
            }
        }
    }
    return o;
}

/** The distance between two dots of the heart. */
export const HEART_STEP = 2.15;

export function heartShape() {
    const i: PicnicDot[] = [];
    for (let e = -22; e <= 22; e++) {
        for (let t = -25; t <= 25; t++) {
            const r = t / 20;
            const a = -e / 19 + 0.13;
            const s = (r * r + a * a - 1) ** 3 - r * r * a ** 3;
            if (s > 0) {
                continue;
            }
            const o = (r + 0.56) ** 2 + (a - 0.74) ** 2 * 1.5;
            const d = o < 0.033 ? '#fff4ea' : o < 0.095 ? '#ffabb1' : s > -0.034 ? '#ff234d' : a > 0.6 ? '#ff4975' : a > -0.28 ? '#ff234d' : '#eb1654';
            i.push({
                x: t * HEART_STEP,
                y: e * HEART_STEP,
                color: d,
                opacity: 1
            });
        }
    }
    return i;
}
