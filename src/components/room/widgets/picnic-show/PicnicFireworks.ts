import type { PicnicBrush } from './PicnicBrush';
import type { PicnicCrowd, PicnicSlot } from './PicnicCrowd';
import { CREAM, GOLD, mix, type PicnicParticle, type PicnicPoint, type PicnicSpot, smooth, TAU, WHITE } from './picnicMath';

/** When (seconds), how far left or right (-1 to 1), size, height, colour, seed and kind. */
const VOLLEYS: [number, number, number, number, string, number, string?][] = [
    [9.8, 0.39, 56, 41, '#53e4ff', 271],
    [10.06, -0.44, 72, 48, '#fe5a9e', 418],
    [11.84, -0.78, 96, 45, '#4adbff', 56],
    [12, 0.73, 100, 45, '#ffb64a', 677],
    [30, -0.5, 70, 63, '#fe5c93', 141],
    [30, 0.5, 70, 63, '#ffb733', 371],
    [30.95, -0.27, 38, 41, '#53d4ff', 280],
    [31.1, 0.28, 38, 41, '#fa6aaa', 420],
    [31.76, 0.78, 82, 53, '#986dff', 266],
    [31.92, -0.78, 90, 53, '#ffa837', 230],
    [32.63, -0.42, 66, 62, '#ff78ae', 94],
    [32.75, 0.42, 66, 62, '#38fff2', 583],
    [33.34, -0.65, 92, 48, '#48ebff', 116],
    [33.39, 0.65, 92, 48, '#ff739e', 33],
    [34.26, -0.49, 47, 74, GOLD, 311, 'willow'],
    [34.39, 0.49, 47, 74, GOLD, 145, 'willow']
];

/** Where a rocket of that side (-1 left, 0 middle, 1 right) leaves the ground. */
const launchPoint = (side: number): PicnicPoint => ({ x: 240 + 105 * side, y: side === 0 ? 123 : 145 });

/** The rockets. With a crowd every player in the room gets a burst with their own face in it. */
export class PicnicFireworks {
    constructor(
        private readonly particles: PicnicParticle[],
        private readonly australia: boolean,
        private readonly crowd: PicnicCrowd | null
    ) {}

    draw(brush: PicnicBrush, time: number, guests: PicnicSpot[]) {
        if (this.crowd) {
            this.crowd.startFrame();

            if (time >= 30) this.drawCrowd(brush, time, guests, this.crowd);

            return;
        }

        if (time >= 27 && time < 30) {
            this.fountain(brush, time, launchPoint(-1), -1);
            this.fountain(brush, time, launchPoint(1), 1);
        }

        for (const [at, place, radius, y, ownColor, seed, kind] of VOLLEYS) {
            const age = time - at;

            if (age < -0.79 || age > (kind === 'willow' ? 3.25 : 2.45)) continue;

            const side = Math.sign(place);
            const afterMidnight = at >= 30;
            const mint = side === (Math.floor(at) % 2 ? -1 : 1);
            const color = this.australia && afterMidnight ? (mint ? '#51ffc0' : GOLD) : ownColor;
            const inner = afterMidnight ? 124 * brush.fit : 60;
            const reach = Math.min(brush.width / 2, 278) - inner;
            const x = 240 + side * inner + place * reach;

            if (age < 0) this.launch(brush, age, launchPoint(side), x, y, color, afterMidnight);
            else this.burst(brush, age, x, y, Math.min(radius, reach * 0.78), color, seed, afterMidnight, kind);
        }
    }

    drawCrowd(brush: PicnicBrush, time: number, guests: PicnicSpot[], crowd: PicnicCrowd) {
        const o = time - 30;
        const d = Math.min(244, brush.width * 0.5);
        for (const c of [-1, 1]) {
            const f = c < 0 ? '#51ffc0' : '#ffcb36';
            const l = 240 + c * d * 0.76;
            if (o < 3) {
                this.burst(brush, o, l, 47, d * 0.3, f, c < 0 ? 161 : 516, true);
                if (o < 0.6) {
                    this.launch(brush, (o / 0.6 - 1) * 0.79, launchPoint(c), l, 88, GOLD, true);
                } else {
                    this.burst(brush, o - 0.6, l, 88, d * 0.23, '#84f9fb', c < 0 ? 454 : 610, true);
                }
            }
            if (crowd.slots.length < 10) {
                for (let b = 0; b < 10; b++) {
                    const _ = o - 2.5 - b * 2.5 - (c > 0 ? 0.7 : 0);
                    if (_ < -0.5) {
                        break;
                    }
                    const u = 44 + ((b * 17) % 46);
                    if (_ < 0) {
                        this.launch(brush, (_ * 0.79) / 0.5, launchPoint(c), l, u, f, false);
                    } else {
                        this.burst(brush, _, l, u, d * 0.24, f, 180 + b * 101 + c, false, 'willow');
                    }
                }
            }
        }
        for (const c of crowd.slots) {
            const f = time - c.at;
            if (f < -0.5) {
                break;
            }
            if (!(f >= c.interval + 0.45)) {
                this.crowdBurst(brush, c, f, crowd);
            }
        }
        for (let c = -2; c <= 2; c++) {
            const f = o - 27.55 - Math.abs(c) * 0.13;
            if (f < -0.6) {
                continue;
            }
            const l = 240 + c * d * 0.366;
            const b = 33 + Math.abs(c) * 15;
            if (f < 0) {
                this.launch(brush, (f * 0.79) / 0.6, launchPoint(Math.sign(c)), l, b, GOLD, false);
            } else {
                this.burst(brush, f, l, b, 62, c % 2 ? '#51ffc0' : '#ffcb36', 700 + 110 * c, false, 'willow');
            }
        }
        if (!(o < 27.6)) {
            for (let c = 0; c < 520; c++) {
                const f = this.particles[c];
                const l = smooth(o, 27.6 + f.delay * 0.66, 29.24 + f.size * 0.64);
                if (l <= 0 || l >= 1) {
                    continue;
                }
                const b = guests[c % guests.length];
                const _ = mix(240 + d * f.cos * f.radius, b?.x ?? 240, l);
                const u = mix(44 + 31 * f.sin, b?.footY ?? 214, l * l);
                brush.ember(_, u, c % 4 ? GOLD : WHITE, 0.9 + f.size * 0.6, Math.sin(Math.PI * l));
            }
        }
    }

    crowdBurst(brush: PicnicBrush, slot: PicnicSlot, age: number, crowd: PicnicCrowd) {
        const { columns: o, lane: d, wave: c, interval: f, color: l } = slot;
        const _ = Math.min(brush.width * 0.96, 472, o * 123) / o;
        const u = (d + 0.5 - o / 2) * _;
        const p = 240 + u;
        const m = 62 + Math.cos(c * 1.77 + d * 1.92) * 10;
        if (age < 0) {
            this.launch(brush, (age * 0.79) / 0.5, launchPoint(Math.sign(u)), p, m, l, false);
            return;
        }
        const g = crowd.faceOf(slot);
        const w = 43 + ((c * 97 + d * 151) % 1200);
        const I = Math.min(59, _ * 0.5);
        if (!g) {
            this.burst(brush, (age * 2.4) / f, p, m, I, l, w, false, 'willow');
            return;
        }
        const { width: x, height: E, stars: R } = g;
        const T = Math.min(83, (_ * 0.84 * E) / x);
        const S = T / E;
        const O = Math.min(1, f / 1.25);
        this.burst(brush, (age * 2.25) / O, p, m, I, l, w, false, 'portrait');
        for (let V = 0; V < R.length; V++) {
            const Y = R[V];
            const j = this.particles[(w + V) % this.particles.length];
            const ee = age / O - j.delay * 0.025;
            if (ee <= 0) {
                continue;
            }
            const K = Math.max(0, (age - f) / O + 0.46 - 0.24 * j.delay);
            if (K >= 0.69) {
                continue;
            }
            const ie = 1 - Math.exp(-ee * 15);
            const Ae = K * K;
            const ue = Y.x * T * ie + j.cos * (S * 0.08 + 25 * K);
            const Le = Y.y * T * ie + j.sin * 12 * K + Ae * (65 + 96 * j.size);
            const gt = (0.86 + 0.14 * Math.cos(j.angle + ee * 9)) * (1 - smooth(K, 0.02, 0.58));
            const J = (0.25 + 0.75 * Y.brightness) * gt * smooth(ee, 0, 0.13);
            brush.ember(p + ue, m + Le, K > 0.17 ? l : Y.color, S * (0.45 + 0.09 * j.radius), J);
            if (V % 7 === 0 && K > 0.06) {
                brush.ember(p + ue, m + Le - 14 * K, GOLD, 0.82, J * 0.58);
            }
            if (V % 83 === 0) {
                brush.sparkle(p + ue, m + Le, 3.2, J * gt ** 16);
            }
        }
    }

    fountain(brush: PicnicBrush, time: number, origin: PicnicPoint, side: number) {
        const s = Math.floor(time) - 27;
        const o = time % 1;
        const d = Math.min(1, (brush.width - 256) / 210);
        const c = 1 - smooth(o, 0.55, 0.98);
        for (let f = -s; f <= s; f++) {
            const l = 240 + side * (104 + d * (29 + 36 * f));
            for (let b = 0; b < 68; b++) {
                const _ = o - b * 0.009;
                if (_ <= 0) {
                    break;
                }
                const u = this.particles[(f + 2) * 68 + b];
                const p = 1 - Math.exp(-_ * 3.8);
                const m = mix(origin.x, l, p) + b * u.sin * 0.057;
                const g = mix(origin.y, 53 - s * 14 + Math.abs(f) * 16, p) + 32 * _ * _ + b * u.cos * 0.08;
                const w = (1 - b / 68) * c;
                brush.ember(m, g, b < 6 ? WHITE : GOLD, 1.21 - 0.69 * u.size, w);
                if (b === 0) {
                    brush.sparkle(m, g, 4, w);
                }
            }
        }
    }

    launch(brush: PicnicBrush, age: number, origin: PicnicPoint, x: number, y: number, color: string, avoidTitle: boolean) {
        for (let c = 0; c < 31; c++) {
            const f = 1 + age / 0.79 - c * 0.014;
            if (f <= 0) {
                break;
            }
            const l = mix(origin.x, x, f) + Math.sign(x - 240) * 17 * Math.sin(Math.PI * f);
            const b = mix(origin.y, y, 1 - (1 - f) ** 1.62);
            const _ = avoidTitle ? brush.clearOfTitle(l, b) : 1;
            brush.ember(l, b, c > 8 ? color : CREAM, 1.48 - c * 0.036, _ * (1 - c / 31));
            if (!c) {
                brush.sparkle(l, b, 4, _);
            }
        }
    }

    burst(brush: PicnicBrush, age: number, x: number, y: number, radius: number, color: string, seed: number, avoidTitle: boolean, kind?: string) {
        if (age > 3.25) {
            return;
        }
        const l = kind === 'willow';
        const b = kind === 'portrait';
        const _ = 1 - smooth(age, 0.05, 0.56);
        brush.halo(x, y, radius * 1.3, color, 0.14 * (1 - smooth(age, 0.62, 2.44)) + 0.18 * _);
        brush.halo(x, y, radius * 0.47, CREAM, 0.28 * _);
        brush.halo(x, 184, 111, color, 0.24 * (1 - smooth(age, 0, 1.55)));
        const u = l ? 36 : b ? 54 : 86;
        for (let p = 0; p < u; p++) {
            const m = this.particles[seed + p];
            const g = l ? 1 - smooth(age, 1.77 + m.delay * 0.85, 3.25) : 1 - smooth(age, 0.56 + m.delay * 0.64, 1.55 + m.size * 0.9);
            if (g < 0.01) {
                continue;
            }
            const w = (TAU * p) / u + m.drift * 0.05;
            const I = radius * (b ? 0.9 + 0.21 * m.radius : 0.43 + 0.75 * m.radius);
            const dx = Math.cos(w) * I;
            const E = Math.sin(w) * I * (l ? 0.62 : 0.94);
            const R = l ? 22 : 6;
            for (let T = 0; T < R; T++) {
                const S = age - T * (l ? 0.035 : 0.041);
                if (S < 0) {
                    break;
                }
                const O = 1 - Math.exp(-S * (l ? 1.5 : b ? 3.6 : 2.12));
                const V = x + dx * O;
                const Y = y + E * O + (l ? 18 : 10) * S * S;
                const ee = (avoidTitle ? brush.clearOfTitle(V, Y) : 1) * g * (1 - T / R) * (1 - smooth(Y, 145, 190));
                if (ee < 0.01) {
                    continue;
                }
                const K = l ? 0.7 + 0.3 * Math.cos(22 * S + m.angle) : 1;
                brush.ember(V, Y, T === 0 && m.delay > 0.43 ? WHITE : color, T === 0 ? 1.14 : 0.77, ee * K);
            }
        }
    }
}
