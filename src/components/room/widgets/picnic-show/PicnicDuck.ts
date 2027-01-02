import { COOL, clamp01, mix, type PicnicDot, smooth, TAU, WARM } from './picnicMath';
import { HEART_STEP } from './picnicShapes';

/** The heart that melts into a rubber duck, which then swims a round on the water. */
export class PicnicDuck {
    private readonly depth = new Float32Array(1880);
    private readonly grid: PicnicDot[] = Array.from({ length: 1880 }, (_, index) => ({
        x: ((index % 47) - 23) * 2.12,
        y: (Math.floor(index / 47) - 21) * 2.12,
        color: '',
        opacity: 1
    }));
    private readonly visible: PicnicDot[] = [];
    private readonly pool: PicnicDot[] = [];
    private count = 0;
    /** Which dots of the heart lie on its outline: those melt last. */
    private readonly edge: boolean[];

    constructor(private readonly heart: PicnicDot[]) {
        const places = heart.map((dot) => Math.round(dot.x / HEART_STEP) + 64 * Math.round(dot.y / HEART_STEP));
        const taken = new Set(places);
        const around = [-128, -65, -63, -2, 2, 63, 65, 128];

        this.edge = places.map((place) => around.some((step) => !taken.has(place + step)));
    }

    drift(progress: number) {
        const t = Math.max(0, progress);
        return -2 + 22 * Math.sin(Math.PI * t) - 3.2 * Math.sin(TAU * t) - 16 * smooth(t, 0.53, 1);
    }

    project(time: number) {
        const t = (time - 9.21) / 3.81;
        const r = t * TAU;
        const a = -0.16 - (Math.PI - 0.32) * mix(t, smooth(t), 0.68);
        const s = 22 * (1 - smooth(time, 7.42, 8.64));
        const o = Math.sin(a) ** 2;
        const d = this.drift(t);
        this.count = 0;
        if (time < 8.94) {
            this.dissolveHeart(time, r, s);
        }
        if (time > 7.74) {
            this.float(a, r, d, time, s);
        }
        if (time > 7.37) {
            this.water(d, r, o, time, s);
        }
        this.visible.length = this.count;
        return this.visible;
    }

    dissolveHeart(time: number, phase: number, lift: number) {
        const a = smooth(time, 7.24, 8.53);
        const s = smooth(time, 8.49, 8.94);
        for (let o = 0; o < this.heart.length; o++) {
            const d = this.heart[o];
            const c = this.edge[o];
            const f = Math.hypot(d.x, d.y + 4);
            const l = time - 0.008 * f - 0.04 * Math.sin(o * 3.38);
            const b = c ? 1 - s : 1 - smooth(l, 7.62, 7.94);
            if (b <= 0) {
                continue;
            }
            const _ = 1 + 0.18 * a + s * (0.07 + 0.06 * Math.sin(o * 3.38));
            const u = d.x * _ + s * 6 * Math.sin(o * 2.8);
            const p = -1 + d.y * _ - 2 * a + 4 * s * Math.cos(o * 1.8);
            const m = lift + this.waterLine(u, phase) - p;
            const g = 1 - smooth(time, 7.36, 7.97) * (1 - clamp01(m / 3));
            const w = c || l < 7.57 ? d.color : l < 7.7 ? '#ff8b38' : WARM[1];
            this.point(u, p, w, b * g * (c ? 1 - 0.18 * a : 1));
        }
    }

    float(turn: number, phase: number, x: number, time: number, lift: number) {
        const o = phase * 1.91 + 0.52 + 0.29 * Math.sin(phase);
        const d = -4 - 4.7 * Math.cos(o) + 1.4 * Math.sin(phase * 2.8) + 6 * (1 - smooth(time, 8.48, 9.21));
        const c = 0.105 * Math.sin(o - 0.9) - 0.042 * Math.cos(phase * 2.6);
        const f = 2.1 * Math.sin(o - 1.6);
        const l = 1 + 0.075 * Math.sin(turn) ** 2;
        const b = l * Math.cos(c);
        const _ = l * Math.sin(c);
        this.surface(turn, f);
        for (let u = 0; u < this.grid.length; u++) {
            if (this.depth[u] === -1 / 0) {
                continue;
            }
            const p = this.grid[u];
            const m = x + p.x * b - (p.y - 15) * _;
            const g = d + 15 + p.x * _ + (p.y - 15) * b;
            const w = lift + this.waterLine(m, phase) - g;
            if (w <= 0) {
                continue;
            }
            const I = 0.0065 * Math.hypot(m, g + 4);
            const dx = smooth(time, 7.74 + I, 8.04 + I);
            this.point(m, g, p.color, p.opacity * clamp01(w / 2) * dx);
        }
    }

    point(x: number, y: number, color: string, opacity: number) {
        // The same objects every frame: thousands of new ones a second would make the picture stutter.
        this.pool[this.count] ??= { x, y, color, opacity };

        const dot = this.pool[this.count];

        this.visible[this.count++] = dot;
        dot.x = x;
        dot.y = y;
        dot.color = color;
        dot.opacity = opacity;
    }

    waterLine(x: number, phase: number) {
        return 22 - 2.4 * Math.cos(x * 0.087 - 2 * phase) + 1.15 * Math.sin(x * 0.18 + phase);
    }

    water(x: number, phase: number, side: number, time: number, lift: number) {
        const o = (x - 4 * Math.cos(phase / 2)) * smooth(time, 7.9, 8.55);
        for (let d = -48; d <= 48; d++) {
            const c = d * 2;
            const f = lift + this.waterLine(c, phase);
            const l = Math.abs(c) * 0.0065;
            const b = (1 - smooth(Math.abs(c), 67, 97)) * smooth(time, 7.37 + l, 7.92 + l);
            this.point(c, f, COOL[0], b * (0.83 + 0.17 * Math.cos(d * 0.44 + phase * 3)));
            this.point(c, f + 2, '#21eacb', b);
            this.point(c, f + 4, COOL[2], 0.73 * b);
            for (let _ = 0; _ < 6; _++) {
                const u = Math.sin(d / 5 + phase * 2 + _ * 1.4);
                const p = Math.cos(phase * 3 - d * 0.45 + _ * 4);
                const m = Math.abs(c - o - 4 * u);
                const g = 32 - 9 * side - 2.7 * _;
                const w = m < g + p * 5;
                const I = b * (1 - _ / 6) * (0.52 + 0.46 * p);
                const dx = time < 7.94 + 0.09 * u + 0.035 * _ ? '#ff4975' : WARM[(_ % 3) + 1];
                const E = w ? dx : COOL[(_ % 2) + 2];
                this.point(c + 2 * u, lift + 30 + 4 * _ + u * 1.7, E, I);
            }
        }
        for (const d of [0.19, 0.755]) {
            const c = (phase / TAU - d) / 0.24;
            if (c <= 0 || c >= 1) {
                continue;
            }
            const f = this.drift(d);
            for (let _ = 0; _ < 6; _++) {
                const u = (c - 0.045 * (_ % 3)) / 0.54;
                if (u <= 0 || u >= 1) {
                    continue;
                }
                const p = f + (_ % 2 ? 1 : -1) * (31 + u * (14 + 5 * (_ % 3)));
                const m = 24 - (11 + (_ % 3) * 5) * 4 * u * (1 - u);
                this.point(p, m, COOL[0], Math.sin(Math.PI * u));
                this.point(p, m + 2, COOL[2], 0.6 * Math.sin(Math.PI * u));
            }
            const l = 28 + 60 * c;
            const b = 0.78 * smooth(c, 0, 0.13) * (1 - smooth(c, 0.32, 1));
            for (let _ = 0; _ < 100; _++) {
                const u = (TAU * _) / 100;
                const p = l * Math.cos(u);
                const m = l * 0.17 * Math.sin(u);
                if (!(m < 0 && Math.abs(p) < 43)) {
                    this.point(f + p, 27 + m, COOL[1], b);
                }
            }
        }
    }

    surface(turn: number, wing: number) {
        const r = Math.cos(turn);
        const a = Math.sin(turn);
        const s = this.grid;
        const o = this.depth;
        o.fill(-1 / 0);
        function d(f, l, b, _, u, p, m = '', g = 1, w = 0) {
            const I = r * f + a * b;
            const x = -a * f + r * b;
            const E = a ** 2 / _ ** 2 + r ** 2 / p ** 2;
            const R = r * a * (1 / p ** 2 - 1 / _ ** 2);
            const T = r ** 2 / _ ** 2 + a ** 2 / p ** 2;
            const S = Math.hypot(r * _, a * p);
            const O = Math.max(0, Math.ceil((I - S) / 2.12) + 23);
            const V = Math.min(46, Math.floor((I + S) / 2.12) + 23);
            for (let Y = 0; Y < 40; Y++) {
                const j = (s[Y * 47].y - l) / u;
                if (!(Math.abs(j) > 1)) {
                    for (let ee = Y * 47 + O; ee <= Y * 47 + V; ee++) {
                        const K = s[ee];
                        const ie = K.x - I;
                        const Ae = (ie * R) ** 2 - E * (ie ** 2 * T + j ** 2 - 1);
                        if (Ae < 0) {
                            continue;
                        }
                        const ue = (Math.sqrt(Ae) - ie * R) / E;
                        if (ue + x <= o[ee]) {
                            continue;
                        }
                        o[ee] = ue + x;
                        const Le = w - j * 0.8 - (T * ie + R * ue) * _ * 0.38;
                        K.color = m || WARM[Le > 0.74 ? 0 : Le > 0.18 ? 1 : Le > -0.51 ? 2 : 3];
                        K.opacity = g;
                    }
                }
            }
        }
        d;
        d(-5, 15, 0, 34, 21, 24);
        d(-27, 10, 0, 14, 13, 16);
        d(-35, 4, 0, 8, 7, 9);
        d(-41, 0, 0, 4.6, 4.4, 6);
        d(11, -15, 0, 22, 22, 21);
        d(4, -34, 0, 7, 5, 6);
        d(-1, -38, 0, 4, 3.8, 4);
        d(31, -8, 0, 12, 4.6, 11, '#fb3e18', 0.64);
        d(34, -12, 0, 13, 3.8, 12.7, '#ff751c');
        const c = a ** 2;
        for (let f = -1; f <= 1; f += 2) {
            d(-8, 14, f * 19, 18, 11, 6.6, '', 1, 0.16);
            d(-18, 10 + wing, f * 20, 11, 6, 5, '', 1, 0.16);
            const l = 21 + 9 * c;
            const b = f * (17.8 - 7 * c);
            d(l, -20, b, 4.4, 5.2, 4.4, '#354075', 0.14);
            const _ = Math.atan2(b, l - 11);
            if (Math.sin(_ - turn) > 0.48) {
                d(l - 3.6 * a - r, -22, b + 3.6 * r - a, 1.65, 1.65, 1.65, '#fffcea');
            }
            d(14 + 12 * c, -12, f * (19 - 3 * c), 3.4, 2.3, 3.2, '#ff7841');
        }
    }
}
