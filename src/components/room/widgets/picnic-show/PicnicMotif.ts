import { COOL, CREAM, GOLD, MINT, type PicnicDot, ROSE, SUNSET, smooth, TAU, WARM, WHITE } from './picnicMath';
import { titleShape } from './picnicShapes';
import type { PicnicMotifName, PicnicStop } from './picnicStops';

const MOTIF_COLORS: Record<PicnicMotifName, string[]> = {
    island: SUNSET,
    roo: [WHITE, '#baff71', MINT, '#14d997'],
    peak: COOL,
    flower: ['#fff4ea', '#ffabb1', '#ff78ae', ROSE],
    aurora: [WHITE, MINT, COOL[2], COOL[3]],
    sugarloaf: [WHITE, '#fff36f', '#99fc43', '#23e694'],
    bigBen: WARM,
    cathedral: [WHITE, COOL[1], COOL[2], COOL[3]],
    bosphorus: [WHITE, '#ffc881', '#ff7044', ROSE],
    gate: WARM,
    sol: [WHITE, '#ffdc6b', '#ff8840', '#ff4569'],
    colosseum: [WHITE, '#ffe296', '#ffab53', '#ff7044'],
    canal: [WHITE, COOL[1], MINT, '#0fdec1'],
    clock: WARM,
    ball: COOL,
    tower: WARM,
    sail: COOL,
    bridge: SUNSET,
    spire: WARM
};

const ROO = [
    '                                    y    y',
    '                                    yy  yy',
    '                                    yyo yo',
    '                                     yoyyo',
    '                                      yyy',
    '                                      gyygg',
    '                                      gyy  gg',
    '                                     gyyy  ygggg',
    '                                    gyyyyyyyyyyyo',
    '                                   gyyyyyyyyoogg',
    '                                  gyyyywgggg',
    '                                gyyyyyww',
    '                              gyyyyyyww',
    '                           gggyyyyyywww',
    '                        gggyyyyyyyyywww',
    '                      ggyyyyyyyyyyywwygggg',
    '                     gyyyyyyyyyyyyywwyyoyygg',
    '                    gyyyyyyyyyyyywwwyyo   yy',
    '                   gyyyyyooooyyywwww yo   yo',
    '                  gyyyyoyyyyyoowwww  oo',
    '                 gyyyyoyyyyyyyowww',
    '                gyyyyooyyyyyyyowo',
    '              ggyyyyyooyyyyyyyo',
    '            ggyyyyyyyooyyyyyyo',
    '         gggyyyyyooo  oyyyyyo',
    '     ggggyyyyyooo      oyyyyoo',
    'yyyyyyyyyoooo         oyyyoooo',
    ' oooooooo           oyyyo   oo',
    '                   oyyyo     ooooooo',
    '                   oyyyyoooo  oooooooo',
    '                    oyyyyyyyyoo',
    '                      oooooooooo'
];

const ROO_COLORS = {
    g: WARM[0],
    y: WARM[2],
    o: WARM[3],
    w: WHITE
};

const SOUTHERN_CROSS = [
    [-123, 17],
    [-145, 41],
    [-113, 43],
    [-135, 72],
    [-133, 50]
];

const QUADRIGA = [
    '             *             ',
    '           *****           ',
    '    +    +   *   +    +    ',
    '   ++   ++  +*+  ++   ++   ',
    '  +++  +++ ++*++ +++  +++  ',
    ' ++ + ++ +  +*+  + ++ + ++ ',
    '   +++++ +  +++  + +++++   ',
    '   +++ +++ +++++ +++ +++   ',
    '   + + + + +++++ + + + +   ',
    '  +  + + ++++++++  + +  +  '
];

const CANAL_HOUSES: [number, number, string, string][] = [
    [10, 32, 'step', '#ff724b'],
    [11, 42, 'bell', COOL[2]],
    [10, 36, 'peak', '#ffcb36'],
    [12, 46, 'step', ROSE],
    [10, 32, 'bell', MINT],
    [11, 40, 'peak', '#ff9242'],
    [10, 34, 'step', '#a885ff']
];

/** The city in lights: its name with a moving landmark above it. */
export class PicnicMotif {
    private readonly points: PicnicDot[];
    private readonly titleLength: number;
    private count = 0;

    constructor(private readonly stop: PicnicStop) {
        this.points = titleShape(stop.city, 102, 1.76, stop.australia ? MOTIF_COLORS.roo : MOTIF_COLORS[stop.motif]);
        this.titleLength = this.points.length;
    }

    point(x: number, y: number, color: string, opacity = 1) {
        // The same objects every frame: thousands of new ones a second would make the picture stutter.
        this.points[this.count] ??= { x, y, color, opacity };

        const dot = this.points[this.count++];

        dot.x = x;
        dot.y = y - 64;
        dot.color = color;
        dot.opacity = opacity;
    }

    project(progress: number) {
        this.count = this.titleLength;
        const t = progress * TAU;
        switch (this.stop.motif) {
            case 'sugarloaf':
                this.sugarloaf(progress);
                break;
            case 'bigBen':
                this.bigBen(progress);
                break;
            case 'cathedral':
                this.cathedral(t);
                break;
            case 'bosphorus':
                this.bosphorus(t);
                break;
            case 'gate':
                this.gate(progress);
                break;
            case 'sol':
                this.sol(progress);
                break;
            case 'colosseum':
                this.colosseum(progress);
                break;
            case 'canal':
                this.canal(progress);
                break;
            case 'roo':
                this.roo(progress);
                break;
            case 'island':
                this.island(t);
                break;
            case 'peak':
                this.peak(progress);
                break;
            case 'flower':
                this.flower(t);
                break;
            case 'clock':
                this.clock(progress);
                break;
            case 'aurora':
                this.aurora(t);
                break;
            case 'tower':
                this.tower(t);
                break;
            case 'sail':
                this.sail(t);
                break;
            case 'bridge':
                this.bridge(t);
                break;
            case 'spire':
                this.spire(t);
                break;
            case 'ball':
                this.ball(progress);
                break;
        }
        this.points.length = this.count;
        return this.points;
    }

    row(from: number, to: number, y: number, color: string, opacity = 1) {
        for (let o = from; o <= to; o += 2) {
            this.point(o, y, color, opacity);
        }
    }

    sugarloaf(progress: number) {
        const t = progress * TAU;
        this.sun(-84, 26 - 5 * Math.sin(t / 2), 16);
        for (const [d, c, f] of [
            [-69, 20, 27],
            [49, 53, 29]
        ]) {
            for (let l = 0; l <= 44; l++) {
                const b = l / 44;
                const _ = 66 - c * Math.cos((b * Math.PI) / 2);
                const u = f * (0.63 * Math.sin((b * Math.PI) / 2) + 0.62 * b ** 5);
                const p = d + 6 * b * b;
                this.point(p - u, _, CREAM);
                this.point(p + u, _, MINT);
                if (l > 6 && l % 2 === 0) {
                    for (let m = 1; m < 8; m++) {
                        this.point(p - u + (u * m) / 4, _, m < 3 ? '#99fc43' : '#16dca2', 0.8 - m * 0.07);
                    }
                }
            }
        }
        const r = (d) => 38 - 32 * d + 20 * d * (1 - d);
        for (let d = 0; d <= 60; d++) {
            this.point(-69 + (118 * d) / 60, r(d / 60), COOL[0], 0.84);
        }
        for (const d of [-69, 49]) {
            const c = d < 0 ? 38 : 6;
            this.row(d - 4, d + 4, c, WHITE);
            for (let f = c + 2; f <= c + 8; f += 2) {
                this.point(d, f, WARM[1]);
            }
        }
        const a = 0.32 + 0.43 * smooth(progress);
        const s = -69 + 118 * a;
        const o = r(a);
        for (let d = 1; d <= 3; d++) {
            this.point(s, o + 2 * d, WHITE);
        }
        this.row(s - 8, s + 8, o + 7, '#ff4445');
        for (let d = 9; d <= 13; d += 2) {
            for (let c = -8; c <= 8; c += 2) {
                this.point(s + c, o + d, c % 8 ? COOL[1] : WHITE);
            }
        }
        this.row(s - 8, s + 8, o + 15, '#ff4445');
        this.row(s - 6, s + 6, o + 17, ROSE);
        for (let d = -48; d <= 48; d++) {
            const c = 2.6 * Math.sin(d * 0.36 + t);
            for (let f = 0; f < 4; f++) {
                this.point(2 * d, 69 + f * 4 + c, f === 0 ? WHITE : COOL[f], 0.8 + 0.2 * Math.cos(d * 0.22 - t));
            }
        }
    }

    dial(progress: number, y: number, radius: number, color: string, tickColor: string) {
        for (let d = 0; d < 60; d++) {
            const c = (d * TAU) / 60;
            this.point(radius * Math.sin(c), y - radius * Math.cos(c), color);
            if (d % 5 === 0) {
                this.point((radius - 3) * Math.sin(c), y - (radius - 3) * Math.cos(c), tickColor);
            }
        }
        const o = TAU * (smooth(progress, 0, 0.94) - 1);
        for (const d of [1, 12]) {
            const c = o / d;
            const f = (radius - (d === 1 ? 3 : 7)) / 2;
            for (let l = 1; l <= f; l++) {
                const b = l * 1.8;
                this.point(b * Math.sin(c), y - b * Math.cos(c), d === 1 ? WHITE : COOL[1]);
            }
        }
        this.point(0, y, WHITE);
    }

    bigBen(progress: number) {
        const t = TAU * progress;
        for (let r = 4; r <= 16; r += 2) {
            this.point(0, r, WARM[1]);
            if (r >= 10) {
                this.row(10 - r, r - 10, r, MINT);
            }
        }
        for (const r of [-1, 1]) {
            for (let a = 18; a <= 22; a += 2) {
                this.point(r * 4, a, WHITE);
            }
            for (let a = 0; a < 6; a++) {
                const s = 6 + 2 * a;
                this.point(r * s, 23 + a * 1.5, WARM[1]);
                for (let o = 1; o < s; o += 2) {
                    this.point(r * o, 23 + a * 1.5, MINT, 0.7);
                }
            }
            for (let a = 0; a < 3; a++) {
                const s = r * (17 + 2 * a);
                for (let o = 27 + 2 * a; o <= 82; o += 2) {
                    this.point(s, o, WARM[a], a === 1 ? 0.48 : 0.9);
                }
            }
            for (let a = 0; a < 9; a++) {
                const s = 26 + 8 * a;
                const o = a % 4 === 3;
                const d = o ? 50 : 63;
                const c = 0.25 + 0.75 * smooth(progress, 0.65 - a * 0.08, 0.84 - a * 0.08);
                if (o) {
                    for (let l = 50; l <= 63; l += 2) {
                        this.point(r * (s + 4), l, WARM[2]);
                    }
                }
                for (let l = d; l <= 81; l += 2) {
                    this.point(r * (s - 4), l, WARM[2]);
                    if (l > d + 2 && l !== 73) {
                        this.point(r * s, l, CREAM, c);
                    }
                }
                const f = o ? 4 : 2;
                for (let l = -f; l <= f; l++) {
                    this.point(r * (s + (l * 4) / f), d - (f - Math.abs(l)) * (o ? 2 : 1.5), o ? COOL[1] : GOLD);
                }
                for (let l = -2; l <= 2; l++) {
                    this.point(r * (s + 2 * l), 73, WARM[3], 0.65);
                }
            }
            for (let a = 3; a <= 15; a += 4) {
                for (let s = 70; s <= 82; s += 2) {
                    this.point(r * a, s, WARM[2], 0.85);
                }
            }
        }
        this.row(-22, 22, 32, WARM[0]);
        this.row(-22, 22, 66, WARM[0]);
        this.row(-96, 96, 83, GOLD);
        this.dial(progress, 49, 15, COOL[0], WARM[1]);
        for (const r of [-1, 1]) {
            for (let a = 0; a < 3; a++) {
                const s = Math.max(0, Math.cos(t * 2 - a * 1.25)) ** 2;
                for (let o = -6; o <= 6; o++) {
                    this.point(r * (32 + 6 * a - o * o * 0.18), 30 + o * 2, WARM[1], s);
                }
            }
        }
    }

    dome(x: number, y: number, width: number, height: number, color: string) {
        const o = Math.ceil(height * 0.8);
        for (let d = 0; d <= o; d++) {
            const c = (d * Math.PI) / (2 * o);
            const f = width * Math.sin(c);
            const l = y - height * Math.cos(c);
            for (let b = -2; b <= 2; b++) {
                this.point(x + (f * b) / 2, l, color, Math.abs(b) === 2 ? 1 : 0.48);
            }
        }
        this.row(x - width, x + width, y, color);
    }

    cathedral(phase: number) {
        for (let t = -54; t <= 54; t++) {
            const r = Math.abs(t);
            if (r < 12) {
                continue;
            }
            const a = 25 + 6 * Math.cos(t * 0.15 + phase) + 3 * Math.sin(t * 0.25 - phase) + 6 * smooth(r, 33, 47);
            const s = smooth(r, 12, 24) * (1 - smooth(r, 45, 55));
            for (let o = 0; o < 10; o++) {
                const d = a - 1.35 * o;
                const c = 1 - smooth(d, 24, 30) * (1 - smooth(r, 19, 26));
                this.point(t * 2 + 0.5 * o, d, o < 4 ? MINT : COOL[3], (1 - o / 11) * s * c);
            }
        }
        for (const t of [-55, -34, 0, 34, 55]) {
            const r = t === 0;
            const a = r ? 15 : 7;
            const s = r ? 14 : 7;
            const o = r ? 28 : Math.abs(t) === 34 ? 43 : 48;
            const d = o - s;
            this.dome(t, o, a, s, MINT);
            for (let c = 2; c <= (r ? 10 : 6); c += 2) {
                this.point(t, d - c, WARM[1]);
            }
            this.row(t - 2, t + 2, d - (r ? 7 : 4), WARM[1]);
            this.row(t - a - 1, t + a + 1, o + 2, WHITE);
            for (let c = r ? -15 : -6; c <= a; c += r ? 5 : 4) {
                for (let f = o + 4; f <= (r ? 40 : 56); f += 2) {
                    this.point(t + c, f, COOL[0]);
                }
            }
        }
        for (const t of [-1, 1]) {
            for (let r = 0; r <= 15; r++) {
                this.point(t * r * 2, 40 + r * 0.85, WHITE);
                this.point(t * r * 2, 43 + r * 0.85, COOL[2], 0.6);
            }
            for (let r = 30; r <= 68; r += 2) {
                this.point(r * t, 58, WHITE);
                this.point(r * t, 60, COOL[2]);
                if (r % 6 === 0) {
                    for (let a = 63; a <= 73; a += 2) {
                        this.point(r * t, a, COOL[0]);
                    }
                } else if (r % 6 === 2) {
                    for (let a = 65; a <= 69; a += 2) {
                        this.point(r * t, a, WARM[1], 0.72);
                    }
                }
            }
            for (const r of [5, 14, 23]) {
                this.row(r * t - 3, r * t + 3, 58, WHITE);
                for (let a = 60; a <= 74; a += 2) {
                    this.point(r * t - 1, a, WHITE);
                    this.point(r * t + 1, a, COOL[1]);
                }
            }
        }
        this.row(-30, 30, 55, WHITE);
        this.row(-70, 70, 76, WHITE);
        for (let t = 0; t < 3; t++) {
            this.row(-32 - t * 5, 32 + t * 5, 78 + 2 * t, COOL[t + 1]);
        }
    }

    bosphorus(phase: number) {
        this.dome(0, 31, 16, 13, COOL[1]);
        for (let t = 11; t <= 17; t += 2) {
            this.point(0, t, WARM[1]);
        }
        for (const t of [-1, 1]) {
            this.dome(t * 20, 38, 8, 6, COOL[2]);
            this.dome(t * 81, 37, 8, 8, COOL[3]);
            for (const r of [31, 43, 92]) {
                const a = t * r;
                const s = r === 31 ? 5 : r === 43 ? 13 : 19;
                for (let o = s; o <= (r === 92 ? 49 : r === 43 ? 36 : 42); o += 2) {
                    const d = Math.min(1, (o - s) / 8);
                    this.point(a - d, o, o < s + 8 ? WARM[1] : COOL[1]);
                    this.point(a + d, o, COOL[3]);
                }
                for (const o of [10, 18]) {
                    this.row(a - 3, a + 3, s + o, WHITE);
                }
            }
            for (let r = 2; r <= 26; r += 4) {
                for (let a = r < 12 ? 34 : 40; a <= 48 - 23 * (r / 56) ** 2; a += 2) {
                    this.point(r * t, a, WARM[1], a <= 40 ? 0.86 : 0.48);
                }
            }
            for (let r = 76; r <= 88; r += 4) {
                for (let a = 39; a <= 25 + (r - 56) * 0.62; a += 2) {
                    this.point(r * t, a, COOL[0], 0.55);
                }
            }
        }
        for (let t = -52; t <= 52; t++) {
            const r = t * 2;
            const a = Math.abs(r);
            const s = a <= 56 ? 51 - 23 * (a / 56) ** 2 : 28 + (a - 56) * 0.62;
            const o = 0.5 + 0.5 * Math.cos(r * 0.058 - phase * 2);
            this.point(r, s, ROSE);
            this.point(r, 60, WARM[1]);
            this.point(r, 62, WHITE, 0.32 + 0.68 * o);
            if (a === 56) {
                for (let d = 20; d <= 71; d += 2) {
                    this.point(r - 1, d, WHITE);
                    this.point(r + 1, d, ROSE);
                }
            } else if (t % 3 === 0) {
                for (let d = s + 2; d < 59; d += 2) {
                    this.point(r, d, '#ff5447', 0.42 + 0.58 * o);
                }
            }
            for (let d = 0; d < 4; d++) {
                const c = Math.sin(t / 4 + phase + d);
                const f = Math.abs(a - 56) < 6 || (a < 21 && t % 3 === 0);
                this.point(r + c * 2, 71 + d * 3 + c, f ? WARM[1] : COOL[(d % 2) + 2], 0.55 + c * 0.35);
            }
        }
    }

    gate(progress: number) {
        const t = progress * 2 * TAU - 2.45;
        for (const [r, a] of QUADRIGA.entries()) {
            const s = smooth(progress, 0.35 - r * 0.025, 0.6 - r * 0.025);
            for (let o = 0; o < a.length; o++) {
                if (a[o] !== ' ') {
                    this.point((o - 13) * 1.9, 5 + r * 2, a[o] === '*' ? CREAM : MINT, s);
                }
            }
        }
        this.row(-44, 44, 25, WARM[1]);
        this.row(-44, 44, 27, GOLD, 0.7);
        this.row(-64, 64, 29, WHITE);
        this.row(-62, 62, 31, WARM[2]);
        for (let r = -56; r <= 56; r += 4) {
            this.point(r, 34, WARM[2], 0.65 + 0.35 * Math.cos(r * 0.07 - t));
            this.point(r, 36, WARM[3]);
        }
        this.row(-60, 60, 39, WARM[0]);
        for (const r of [-1, 1]) {
            for (const a of [12, 32, 52]) {
                const s = a * r;
                const o = Math.max(0, Math.cos(t - s * 0.047)) ** 4;
                this.row(s - 6, s + 6, 41, WARM[1]);
                this.row(s - 4, s + 4, 43, GOLD);
                for (let d = 0; d < 17; d++) {
                    const c = 45 + 2 * d;
                    const f = 3 + d / 16;
                    this.point(s - f, c, CREAM, 0.75 + o * 0.25);
                    this.point(s - 1, c, WARM[1], 0.15 + o * 0.85);
                    this.point(s + 1, c, GOLD, 0.12 + o * 0.88);
                    this.point(s + f, c, WARM[3]);
                }
                this.row(s - 5, s + 5, 79, WARM[1]);
            }
            for (let a = 60; a <= 90; a += 2) {
                this.point(a * r, 55 - (15 - Math.abs(75 - a)) * 0.4, WARM[1]);
                this.point(a * r, 58, GOLD);
            }
            for (let a = 64; a <= 88; a += 8) {
                for (let s = 61; s <= 79; s += 2) {
                    this.point(a * r, s, WARM[2], 0.83);
                }
            }
        }
        this.row(-92, 92, 81, WARM[0]);
        this.row(-62, 62, 83, WARM[3]);
    }

    sol(progress: number) {
        const t = smooth(progress, 0.78, 0.94);
        for (let r = 4; r <= 14; r += 2) {
            this.point(0, r, GOLD);
        }
        for (let r = 0; r < 10; r++) {
            const a = (r * TAU) / 10;
            this.point(3 * Math.cos(a), 6 + 6 * t + 3 * Math.sin(a), WARM[1]);
        }
        for (let r = -14; r <= 14; r += 2) {
            this.point(r, 14 + Math.abs(r) * 0.42, COOL[1]);
            this.point(r, 22, COOL[2]);
        }
        for (const r of [-1, 1]) {
            for (let a = 24; a <= 30; a += 2) {
                this.point(r * 10, a, WHITE);
                this.point(r * 6, a, GOLD);
            }
            for (let a = 34; a <= 72; a += 2) {
                this.point(r * 21, a, WARM[0]);
                this.point(r * 23, a, ROSE);
            }
            for (let a = 25; a <= 55; a += 2) {
                this.point(r * a, 55 + (a - 25) * 0.23, COOL[2]);
                this.point(r * a, 64, WHITE);
                this.point(r * a, 80, ROSE);
            }
            for (let a = 28; a <= 52; a += 8) {
                for (let s = 67; s <= 77; s += 2) {
                    this.point(r * a, s, '#ff5447');
                    if (s < 75) {
                        this.point(r * (a + 4), s, WARM[1]);
                    }
                }
            }
        }
        this.row(-24, 24, 32, WHITE);
        this.row(-24, 24, 73, WHITE);
        this.row(-26, 26, 76, WARM[2]);
        this.row(-28, 28, 80, ROSE);
        this.dial(progress, 52, 17, WARM[1], WHITE);
        for (let r = 0; r < 12; r++) {
            const a = r < 6 ? 1 : -1;
            const s = ((r % 6) - 2.5) * 0.4;
            const o = smooth(progress, r / 14, (r + 1) / 14);
            const d = a * (42 + 50 * Math.cos(s) + 4 * Math.sin(o * Math.PI));
            const c = 44 + a * 39 * Math.sin(s);
            const f = 0.28 + 0.72 * o;
            for (let l = -2; l <= 2; l++) {
                for (let b = -2; b <= 2; b++) {
                    if (l * l + b * b > 5) {
                        continue;
                    }
                    const _ = l === -1 && b === -1 ? WHITE : l + b < 0 ? '#dbff53' : '#56e52d';
                    this.point(d + b * 2, c + l * 2, _, f);
                }
            }
            this.point(d + 2, c - 6, MINT, f);
            this.point(d + 4, c - 7, MINT, f);
        }
    }

    colosseum(progress: number) {
        for (let t = 0; t <= 42; t++) {
            const r = t / 42;
            const a = 6 + 75 * r;
            const s = 33 + 6 * r ** 3;
            this.point(a, s, GOLD, 0.8);
            this.point(a, s + 3, WARM[3], 0.56);
            if (t % 3) {
                this.point(a, s + 5, '#ff6849', 0.5);
            }
        }
        for (let t = 0; t < 15; t++) {
            const r = 84 * Math.sin((t - 7.5) * 0.17);
            const a = 84 * Math.sin((t - 6.5) * 0.17);
            const s = a - r;
            const o = (r + a) / 2;
            const d = 82 - 13 * (o / 83) ** 2;
            const c = 17 - 0.6 * (o / 83) ** 2;
            const f = t < 9 ? 3 : 2;
            const l = Math.ceil(s / 2);
            for (let _ = 0; _ < f; _++) {
                const u = d - _ * c;
                const m = 0.14 + 0.86 * (0.5 + 0.5 * Math.cos(progress * TAU * 1.6 - t * 0.43 - _ * 0.7)) ** 3;
                for (let g = 0; g < l; g++) {
                    const w = g / l;
                    const I = r + w * s;
                    const x = u - ((w - 0.5) * o * s * 26) / 83 ** 2;
                    this.point(I, x, WARM[2]);
                    this.point(I, x - c + 2, '#ff744d', 0.8);
                }
                for (let g = 1; g <= 7; g++) {
                    this.point(r, u - g * 2, WARM[0], 0.88);
                    this.point(r + 2, u - g * 2, WARM[3], 0.64);
                }
                for (let g = 0; g <= l; g++) {
                    const w = (Math.PI * g) / l;
                    const I = Math.cos(w) * s * 0.34;
                    const x = u - 8 - Math.sin(w) * 5;
                    this.point(o + I, x, CREAM, 0.4 + 0.6 * m);
                    this.point(o + I * 0.72, x + 2, '#ff6038', m);
                }
                for (let g = 1; g <= 4; g++) {
                    this.point(o + s * 0.32, u - g * 2, GOLD, m);
                }
            }
            const b = d - f * c;
            for (let _ = 0; _ < l; _++) {
                const u = _ / l;
                const p = r + s * u;
                const m = b - ((u - 0.5) * o * s * 26) / 83 ** 2;
                this.point(p, m, WARM[0]);
                if (f === 2) {
                    continue;
                }
                const g = 13 - Math.max(0, p + 13) * 0.34;
                for (let w = 2; w < g; w += 2) {
                    if (!(w >= 4 && w <= 8 && u > 0.3 && u < 0.7)) {
                        this.point(p, m - w, w < 5 ? WARM[3] : GOLD, 0.68);
                    }
                }
                this.point(p, m - g, WARM[0]);
            }
        }
    }

    canal(progress: number) {
        const t = progress * TAU;
        let r = -86;
        for (const [a, [s, o, d, c]] of CANAL_HOUSES.entries()) {
            const f = r + s;
            const l = 65 - o;
            r += s * 2 + 4;
            for (let _ = l; _ <= 65; _ += 2) {
                this.point(f - s, _, c);
                this.point(f + s, _, c);
            }
            for (const _ of [-1, 1]) {
                for (let u = 0; u <= 7; u++) {
                    const p = u / 7;
                    const m = d === 'step' ? s - 2 * Math.floor(u / 2) : d === 'bell' ? 3 + (s - 3) * (1 - p) ** 3 : s * (1 - p);
                    this.point(f + _ * m, l - 1.8 * u, WHITE);
                    this.point(f + _ * (m - 1.5), l - 1.8 * u + 1.5, c, 0.86);
                }
            }
            if (d !== 'peak') {
                this.row(f - 3, f + 3, l - 13, WHITE);
            }
            this.point(f, l - 4, CREAM);
            this.point(f, l - 2, CREAM);
            const b = Math.floor(o / 10);
            this.row(f - s, f + s, 65, c);
            for (let _ = 0; _ < b; _++) {
                const u = 57 - 10 * _;
                this.row(f - s + 2, f + s - 2, u - 3, c, 0.6);
                for (let p = -1; p <= 1; p++) {
                    const m = _ === 0 && p === 0;
                    const g = f + p * 6;
                    const w = ((a * 13 + _ * 5 + p * 3 + 17) % 29) / 39;
                    const I = m ? 1 : 0.16 + 0.84 * smooth(progress, w, w + 0.12);
                    for (let x = 0; x < (m ? 4 : 3); x++) {
                        this.point(g - 1, u + 2 * x, m ? c : CREAM, I);
                        this.point(g + 1, u + 2 * x, m ? c : WARM[2], I);
                    }
                }
            }
            for (let _ = 0; _ < 8; _++) {
                const u = 2 * Math.sin(_ * 2 + t * 2 + a);
                for (let p = -4; p <= 4; p++) {
                    const m = 0.5 + 0.5 * Math.cos(t * 3 + _ * 5 + p * 0.66 + a);
                    this.point(f + p * 2 + u, 69 + _ * 2, p % 3 ? c : WARM[1], m * (1 - _ / 9));
                }
            }
        }
        for (let a = -54; a <= 54; a++) {
            this.point(a * 2, 67 + Math.sin(a / 4 + t * 2), COOL[1], 0.64 + 0.35 * Math.cos(a * 0.52 - t * 2));
        }
    }

    roo(progress: number) {
        const t = (progress * 3) % 1;
        const r = 4 * t * (1 - t);
        const a = 104 * smooth(progress) - 48;
        for (const [s, o] of ROO.entries()) {
            for (let d = 0; d < o.length; d++) {
                const c = ROO_COLORS[o[d]];
                if (!c) {
                    continue;
                }
                const f = smooth(s, 23, 31) * smooth(d, 15, 20);
                const l = 1 - smooth(d, 0, 20);
                const b = a + (d - 25) * 2.12 - f * 8 * Math.sin(t * TAU) + r * (15 - s) * 0.18;
                const _ = 20 + s * 2.05 - (11 + f * 4) * r - l * 7 * Math.cos(t * TAU - d * 0.09);
                this.point(b, _, c);
            }
        }
        for (let s = 0; s < 38; s++) {
            const o = Math.min(0.63, t * 1.8);
            const d = 104 * smooth(Math.floor(progress * 3) / 3) - 48;
            const c = (Math.PI * (s + 1)) / 40;
            const f = 42 + ((s * 13) % 34);
            this.point(d + Math.cos(c) * f * o, 82 - Math.sin(c) * f * o + 78 * o ** 2, s % 2 ? GOLD : CREAM, smooth(o, 0, 0.12) * (1 - smooth(o, 0.19, 0.63)));
        }
        for (const [s, [o, d]] of SOUTHERN_CROSS.entries()) {
            const c = 0.7 + 0.3 * Math.cos(progress * 13 + s * 2);
            for (let f = -3; f <= 3; f++) {
                const l = f * (s === 4 ? 1 : 1.9);
                this.point(o, d + l, COOL[1], c);
                if (f) {
                    this.point(o + l * 0.8, d, WHITE, c);
                }
            }
        }
    }

    sun(x: number, y: number, radius: number) {
        for (let a = -radius; a <= radius; a += 2) {
            for (let s = -radius; s <= radius; s += 2) {
                if (s * s + a * a <= radius * radius && (a < 6 || a % 4)) {
                    this.point(x + s, y + a, SUNSET[Math.floor(((a + radius) * 3.99) / (2 * radius))]);
                }
            }
        }
    }

    waves(phase: number) {
        for (let t = -67; t <= 67; t += 2) {
            for (let r = 0; r < 3; r++) {
                this.point(t, 72 + r * 5 + 2 * Math.sin(t / 8 + phase + r), COOL[r + 1]);
            }
        }
    }

    sail(phase: number) {
        this.waves(phase);
        const t = 25 * Math.sin(phase);
        const r = 10 + Math.cos(phase * 2) * 2;
        for (let a = 0; a < 24; a++) {
            this.point(t, r + 2 * a, GOLD);
            for (let s = 0; s < a / 2; s++) {
                this.point(t - 4 - 2 * s, r + 2 * a, WHITE);
                if (a > 6) {
                    this.point(t + 4 + 2 * s, r + 2 * a, '#ff4975');
                }
            }
        }
        for (let a = 0; a < 6; a++) {
            for (let s = -16 + a; s <= 16 - a; s++) {
                this.point(t + 2 * s, r + 49 + 2 * a, a ? COOL[2] : WHITE);
            }
        }
    }

    bridge(phase: number) {
        this.waves(phase);
        for (let t = -84; t <= 84; t += 2) {
            const r = Math.abs(t) - 48;
            const a = 48 - 31 * (t / 48) ** 2;
            const s = r > 0 ? 17 + r : a;
            this.point(t, 58, GOLD);
            this.point(t, 60, COOL[0], 0.6 + 0.4 * Math.cos(t * 0.08 - phase));
            this.point(t, s, WARM[1]);
            if (t % 8 === 0) {
                for (let o = r === 0 ? 10 : s + 2; o < (r === 0 ? 74 : 57); o += 2) {
                    this.point(t, o, r === 0 ? WHITE : WARM[3], r === 0 ? 1 : 0.6);
                }
            }
        }
    }

    spire(phase: number) {
        for (let t = 0; t < 38; t++) {
            const r = Math.floor(t / 6) * 2;
            for (let a = -r; a <= r; a += 2) {
                this.point(a, 8 + 2 * t, Math.abs(a) === r ? WHITE : COOL[2], 0.7 + 0.3 * Math.cos(phase - t * 0.2));
            }
        }
        for (const t of [-32, -20, 20, 32]) {
            for (let r = 0; r < 31 - Math.abs(t) / 2; r++) {
                this.point(t - 4, 82 - r * 2, WARM[2]);
                this.point(t + 4, 82 - r * 2, WARM[2]);
                if (r % 2 === 0) {
                    this.point(t, 82 - r * 2, GOLD);
                }
            }
        }
    }

    island(phase: number) {
        this.sun(0, 39 + 5 * Math.cos(phase), 28);
        this.waves(phase);
        for (const t of [-1, 1]) {
            for (let r = 0; r <= 23; r++) {
                this.point(t * (44 + 11 * (r / 23) ** 2), 28 + r * 2, GOLD);
                this.point(t * (46 + 11 * (r / 23) ** 2), 28 + r * 2, WARM[3]);
            }
            for (let r = -2; r <= 2; r++) {
                for (let a = 0; a < 15; a++) {
                    const s = a / 14;
                    const o = t * (44 + r * s * 13) + s * Math.sin(phase + r) * 4;
                    const d = 28 - 39 * s + 20 * s * s + 8 * s * r ** 2;
                    this.point(o, d, MINT);
                    if (a < 12) {
                        this.point(o, d + 2, '#14d997');
                    }
                }
            }
        }
    }

    peak(progress: number) {
        this.sun(46, 50 - 20 * smooth(progress), 20);
        for (let t = 0; t <= 27; t++) {
            const r = 8 + t * 1.35 + t ** 2 * 0.033;
            for (let a = -r; a <= r; a += 2) {
                const s = t < 8 + 1.6 * Math.sin(a * 0.7);
                this.point(a - 9, 25 + t * 2, s ? WHITE : a < -t ? COOL[1] : COOL[3], s || a < -t ? 1 : 0.62);
            }
        }
    }

    flower(phase: number) {
        for (let t = 0; t < 8; t++) {
            const r = (t * TAU) / 8 + phase / 8;
            const a = 30 + 4 * Math.sin(phase * 2);
            for (let s = 0; s < 44; s++) {
                const o = (s * TAU) / 44;
                const d = 6 + (a * (1 - Math.cos(o))) / 2;
                for (let c = 1; c <= 2; c++) {
                    const f = Math.sin(o) * c * 3.5;
                    this.point(Math.cos(r) * d - Math.sin(r) * f, 46 + Math.sin(r) * d + Math.cos(r) * f, c === 1 ? ROSE : '#ffabb1');
                }
            }
        }
        this.sun(0, 46, 8);
    }

    clock(progress: number) {
        for (let t = 0; t < 120; t++) {
            const r = (t * TAU) / 120;
            for (let a = t % 10 ? 34 : 26; a <= 36; a += 2) {
                this.point(Math.sin(r) * a, 46 - Math.cos(r) * a, t % 10 ? GOLD : WHITE);
            }
        }
        for (const t of [1, 12]) {
            const r = (TAU * (smooth(progress) - 1)) / t;
            for (let a = 0; a < (t === 1 ? 14 : 9); a++) {
                this.point(2 * a * Math.sin(r), 46 - 2 * a * Math.cos(r), WHITE);
            }
        }
    }

    aurora(phase: number) {
        for (let t = -52; t <= 52; t++) {
            const r = 55 + 12 * Math.cos(t * 0.095 + phase) + 6 * Math.sin(t / 5 - phase);
            for (let a = 0; a < 16; a++) {
                this.point(t * 2 + a * 0.6, r - 2 * a, a < 7 ? MINT : COOL[3], 1 - a / 18);
            }
            this.point(t * 2, 77 - 6 * Math.cos(t / 8) ** 2, COOL[0]);
        }
    }

    tower(phase: number) {
        for (const t of [-1, 1]) {
            for (let r = 0; r <= 37; r++) {
                const a = 1 + (r / 37) ** 2.8 * 32;
                const s = 8 + r * 2;
                const o = 0.78 + 0.22 * Math.cos(r * 0.5 - phase * 3);
                for (let d = 0; d <= 3; d++) {
                    this.point(t * (a + (d * r) / 56), s, WARM[d], o);
                }
                this.point(t * a * 0.66, s, GOLD);
                if (r === 21 || r === 30) {
                    for (let d = 0; d < a + 7; d += 2) {
                        this.point(t * d, s, WHITE);
                        this.point(t * d, s + 2, GOLD);
                    }
                }
            }
            for (let r = 1; r < 20; r++) {
                this.point(t * r, 82 - Math.sqrt(400 - r * r) * 0.72, WARM[1]);
            }
        }
    }

    ball(progress: number) {
        const r = 33 + 25 * smooth(progress, 0.18, 0.91);
        for (let a = 0; a < 38; a++) {
            this.point(0, 8 + a * 2, COOL[2]);
        }
        for (let a = -10; a <= 10; a++) {
            const s = Math.cos((a * Math.PI) / 20);
            for (let o = 0; o < 36; o++) {
                const d = (o / 36 + progress * 0.5) * TAU;
                if (!(Math.cos(d) < 0)) {
                    this.point(25 * s * Math.sin(d), r + 25 * Math.sin((a * Math.PI) / 20), (a + o) % 4 === 0 ? WHITE : a % 2 ? COOL[2] : ROSE);
                }
            }
        }
    }
}
