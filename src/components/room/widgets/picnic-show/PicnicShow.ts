import { GlowSheet, PicnicBrush } from './PicnicBrush';
import type { PicnicCrowd } from './PicnicCrowd';
import { PicnicDuck } from './PicnicDuck';
import { PicnicFireworks } from './PicnicFireworks';
import { PicnicMotif } from './PicnicMotif';
import { clamp01, createParticles, GOLD, mix, type PicnicDot, type PicnicParticle, type PicnicSpot, smooth, TAU, WHITE } from './picnicMath';
import { heartShape, numberShape, titleShape } from './picnicShapes';
import { PICNIC_SHORT_SHOW_MS, PICNIC_SHOW_MS, type PicnicStop } from './picnicStops';

/**
 * The New Year show of the official picnic room, drawn from the time alone: a heart made of the players' heart signs
 * melts into a rubber duck, the city's landmark appears, the last ten seconds are counted down and at thirty seconds
 * the new year and the fireworks start.
 */
export class PicnicShow {
    readonly durationMs: number;
    private readonly heart = heartShape();
    private readonly numbers = Array.from({ length: 11 }, (_, value) => numberShape(value));
    private readonly yearShape: PicnicDot[];
    private readonly motif: PicnicMotif;
    private readonly duck = new PicnicDuck(this.heart);
    private readonly duckShape = this.duck.project(13.02).map((dot) => ({ ...dot }));
    private readonly particles: PicnicParticle[];
    private readonly fireworks: PicnicFireworks;
    private glows: GlowSheet | null = new GlowSheet();

    /** Without a crowd it is the short version: fireworks without faces. */
    constructor(
        stop: PicnicStop,
        readonly crowd: PicnicCrowd | null
    ) {
        this.durationMs = crowd ? PICNIC_SHOW_MS : PICNIC_SHORT_SHOW_MS;
        this.motif = new PicnicMotif(stop);
        this.yearShape = numberShape(stop.year);

        if (stop.australia) {
            for (const dot of this.yearShape) {
                dot.x *= 0.88;
                dot.y = dot.y * 0.88 + 11;
            }

            this.yearShape.push(...titleShape('CRIKEY!', 20, 1.67, ['#fff9c4', '#baff71', '#51ffc0', '#14d997']));
        }

        this.particles = createParticles(
            Math.max(
                this.heart.length,
                this.yearShape.length,
                ...this.numbers.map((shape) => shape.length),
                1880,
                this.duckShape.length,
                this.motif.project(0).length
            )
        );
        this.fireworks = new PicnicFireworks(this.particles, stop.australia, crowd);
    }

    dispose() {
        this.glows?.dispose();
        this.glows = null;
    }

    draw(context: CanvasRenderingContext2D, timeMs: number, guests: PicnicSpot[], lamps: PicnicSpot[], width = 480) {
        if (!this.glows || !Number.isFinite(timeMs) || timeMs < 0 || timeMs > this.durationMs) return;

        const time = timeMs / 1000;
        const brush = new PicnicBrush(context, this.glows, width);

        context.save();
        context.globalCompositeOperation = 'lighter';
        context.imageSmoothingEnabled = true;
        this.fireworks.draw(brush, time, guests);
        this.lamps(brush, time, lamps, guests[0]);

        if (time < 6.1) this.signs(brush, time, guests);

        if (this.crowd && time >= 30) {
            // The year goes out sooner, to leave the sky to the faces.
            const yearTime = time + 1.6 * smooth(time, 31.35, 32.5);

            if (yearTime < 34) this.newYear(brush, yearTime, guests);
        } else if (time >= 1.5) {
            this.story(brush, time, guests);
            this.orbits(brush, time);
        }

        this.land(brush, time, guests);
        context.restore();
    }

    lamps(brush: PicnicBrush, time: number, lamps: PicnicSpot[], guest: PicnicSpot) {
        for (let s = 0; s < 75; s++) {
            const o = this.particles[s];
            const d = 240 + 221 * o.cos * o.size + 4 * Math.sin(time + o.angle);
            const c = Math.sin(time * 1.7 + o.angle);
            brush.light(d, 166 + o.radius * 136 + 7 * c, s % 3 === 0 ? '#62f9ed' : '#ffda56', 0.76 + 0.51 * o.drift, 0.43 + 0.39 * c);
        }
        for (let s = 0; s < lamps.length; s++) {
            const o = lamps[s];
            if (o.footY != null) {
                brush.halo(o.x, o.footY, 20, GOLD, 0.24);
            }
            const d = time >= 27 && time < 30 ? 1 - smooth(time % 1, 0, 0.6) : 0;
            brush.halo(o.x, o.y, 25 + d * 14, '#fe9629', 0.44 + 0.16 * Math.sin(time * 4) + d * 0.33);
            brush.sparkle(o.x, o.y, 4 + d * 3);
            if (!(time > 3.12 || !guest || s >= 2)) {
                for (let c = 0; c < 88; c++) {
                    const f = (time - 0.23 * s - c * 0.007) / 2.19;
                    if (f < 0 || f > 1) {
                        continue;
                    }
                    const l = smooth(f);
                    const b = Math.sin(l * Math.PI);
                    const _ = this.particles[10 + s * 240 + c];
                    const u = mix(o.x, guest.x, l) + b * (s ? 36 : -36) + c * 0.062 * _.cos;
                    const p = mix(o.y, guest.y, l) - b * (s ? 139 : 98) + c * 0.06 * _.sin;
                    brush.light(u, p, c < 12 ? WHITE : s ? GOLD : '#7bfff6', 1.73 - _.delay * 0.74, (1 - c / 88) * clamp01((1 - f) * 7));
                    if (c === 0) {
                        brush.sparkle(u, p, 6);
                    }
                }
            }
        }
    }

    story(brush: PicnicBrush, time: number, guests: PicnicSpot[]) {
        if (time < 7.15) {
            this.rise(brush, time, guests);
        } else if (time < 13.02) {
            brush.halo(240, 56, 70, '#ffaa21', 0.12 * smooth(time, 7.54, 8.12));
            this.shape(brush, time, this.duck.project(time), 240, 64, 1, false);
            const a = smooth(time, 7.48, 7.75) * (1 - smooth(time, 7.75, 8.06));
            if (a > 0) {
                brush.sparkle(240, 60, 10 * a, 0.92 * a);
            }
        } else if (time < 20) {
            const a = this.motif.project(clamp01((time - 14.4) / 4.4));
            if (time < 14.4) {
                this.shift(brush, this.duckShape, a, smooth(time, 13.02, 14.4), 71);
            } else if (time < 18.8) {
                this.shape(brush, time, a, 240, 64, 1);
            } else {
                this.shift(brush, a, this.numbers[10], smooth(time, 18.8, 20), 54);
            }
        } else if (time < 30) {
            this.countdown(brush, time);
        } else {
            this.newYear(brush, time, guests);
        }
    }

    signs(brush: PicnicBrush, time: number, guests: PicnicSpot[]) {
        for (let a = 0; a < guests.length; a++) {
            const s = guests[a];
            if (s.startMs == null) {
                continue;
            }
            const o = time - s.startMs / 1e3;
            if (o < 0 || o > 1.6) {
                continue;
            }
            const d = this.heart[(a * 317) % this.heart.length];
            for (let c = 0; c < 18; c++) {
                const f = (o - c * 0.013) / 1.35;
                if (f < 0 || f >= 1) {
                    continue;
                }
                const l = mix(s.x, 240 + d.x, smooth(f)) + Math.sin(f * Math.PI) * (a % 2 ? 26 : -26);
                const b = mix(s.y, 63 + d.y, f) - Math.sin(Math.PI * f) * 22;
                const _ = (1 - c / 18) * (1 - smooth(f, 0.8, 1));
                brush.light(l, b, c < 2 ? WHITE : d.color, 1.7 - c * 0.05, _);
                if (c === 0) {
                    brush.sparkle(l, b, 4, _);
                }
            }
        }
    }

    rise(brush: PicnicBrush, time: number, guests: PicnicSpot[]) {
        const a = Math.max(0, Math.cos((time - 5.7) * TAU)) ** 6;
        const s = 1 + 0.088 * a;
        if (time > 4.7) {
            const o = smooth(time, 4.7, 5.5) * (1 - smooth(time, 6.84, 7.15));
            brush.halo(240, 64, 106, '#ff234d', (0.12 + a * 0.23) * o);
            for (const d of guests) {
                if (d.startMs == null) {
                    brush.halo(d.x, d.y, 28, '#ff4975', 0.32 * a * o);
                }
            }
        }
        for (let o = 0; o < this.particles.length; o++) {
            const d = this.particles[o];
            const c = 1.5 + 3.1 * d.delay;
            if (time < c) {
                continue;
            }
            let f = guests.length;
            for (; f > 0 && (guests[f - 1].startMs ?? 0) > c * 1e3; ) {
                f--;
            }
            const l = f > 0 ? guests[o % f] : undefined;
            const b = l ? smooth(time, c, c + 0.14) : smooth(time, 4, 5.8);
            if (!b) {
                continue;
            }
            const _ = l ? smooth(time, c, 5 + 0.84 * d.drift) : 1;
            if (o >= this.heart.length && _ === 1) {
                continue;
            }
            const u = this.heart[o % this.heart.length];
            const p = Math.sin(_ * Math.PI);
            const m = mix(l?.x ?? 240, 240 + u.x * s, _) + Math.sin(d.angle + _ * 5) * (4 + p * 52) * (1 - _);
            const g = mix(l?.y ?? 64, 63 + u.y * s, _) - p * d.radius * 47;
            const w = b * (o >= this.heart.length ? 1 - _ : 1);
            brush.light(m, g, _ < 0.46 ? d.color : u.color, 0.83 + d.size * 0.36, w * (0.7 + 0.29 * Math.sin(time * 4 + d.angle) ** 2));
            if (o % 109 === 0 && _ < 1) {
                brush.sparkle(m, g, 4, w);
            }
        }
    }

    shift(brush: PicnicBrush, from: PicnicDot[], to: PicnicDot[], progress: number, spread: number) {
        const o = Math.max(from.length, to.length);
        const d = from === this.duckShape;
        for (let c = 0; c < o; c++) {
            const f = this.particles[c];
            const l = smooth(progress, f.drift * 0.19, f.drift * 0.19 + 0.81);
            const b = from[c % from.length];
            const _ = to[c % to.length];
            const u = 4 * l * (1 - l);
            const p = mix(c < from.length ? b.opacity : 0, c < to.length ? _.opacity : 0, l);
            const m = 240 + mix(b.x, _.x, l) + u * spread * f.cos * f.radius;
            const g = d && b.y > 18;
            const w = g ? 17 + f.size * (6 + (64 + _.y) * 0.39) : -spread * f.sin * f.size * 0.51;
            const I = mix(64 + b.y, 64 + _.y, l) - u * w;
            if (g && c % 23 === 0 && u > 0.5) {
                brush.sparkle(m, I, 3, (u - 0.5) * 1.4 * p);
            }
            brush.light(m, I, l < f.delay ? b.color : _.color, 1.05, 0.94 * p * (1 - u * 0.28));
        }
    }

    shape(brush: PicnicBrush, time: number, points: PicnicDot[], x: number, y: number, scale: number, sparkles = true) {
        for (let c = 0; c < points.length; c++) {
            const f = points[c];
            const l = this.particles[c % this.particles.length].angle;
            const b = x + f.x * scale;
            const _ = y + f.y * scale;
            brush.light(b, _, f.color, 1.02 * scale, f.opacity * (0.81 + 0.19 * Math.sin(l + 4 * time)));
            if (sparkles && c % 53 === 1 && f.opacity === 1) {
                const u = Math.sin(l + time * 3);
                if (u > 0.86) {
                    brush.sparkle(b, _, 3, (0.83 * (u - 0.86)) / 0.14);
                }
            }
        }
    }

    countdown(brush: PicnicBrush, time: number) {
        const r = 30 - Math.floor(time);
        const a = time % 1;
        if (r > 1 && a > 0.69) {
            this.shift(brush, this.numbers[r], this.numbers[r - 1], smooth(a, 0.69, 1), 16);
        } else if (r === 1 && a > 0.76) {
            const d = 1 - smooth(a, 0.76, 0.98);
            for (const c of this.numbers[1]) {
                brush.light(240 + c.x * d, 64 + c.y * d, c.color, d, 0.8 * d);
            }
            brush.sparkle(240, 64, 15 * (1 - d), 1 - d);
        } else {
            this.shape(brush, time, this.numbers[r], 240, 64, 1 + 0.07 * (1 - smooth(a, 0, 0.37)));
        }
        const s = 1 - smooth(time, 29.3, 29.84);
        const o = ((30 - time) / 10) * TAU - Math.PI / 2;
        brush.sparkle(240 + Math.cos(o) * 54, 64 + Math.sin(o) * 54, 4.5, s);
        for (let d = 0; d < 180; d++) {
            const c = (d / 180) * TAU - Math.PI / 2;
            const f = d / 180 < (30 - time) / 10;
            brush.light(
                240 + Math.cos(c) * 54,
                64 + Math.sin(c) * 54,
                f ? (r <= 3 ? GOLD : '#85eeff') : '#7f8fff',
                d % 18 === 0 ? 1.55 : 0.96,
                s * (f ? 0.9 : 0.28)
            );
        }
    }

    newYear(brush: PicnicBrush, time: number, guests: PicnicSpot[]) {
        if (time < 30.65) {
            for (let a = 0; a < this.yearShape.length; a++) {
                const s = this.yearShape[a];
                const o = this.particles[a];
                const d = 1 - (1 - clamp01((time - 30 - 0.08 * o.delay) / 0.57)) ** 3;
                const c = Math.sin(d * Math.PI) * o.radius;
                brush.light(240 + s.x * d * brush.fit + o.cos * c * 84, 64 + s.y * d * brush.fit + o.sin * c * 56, s.color, brush.fit, clamp01(d * 4));
            }
        } else if (this.crowd && time >= 32.95) {
            if (time < 34) {
                for (const [a, s] of this.yearShape.entries()) {
                    const o = this.particles[a];
                    const d = smooth(time, 32.95 + o.delay * 0.45, 34);
                    brush.light(240 + s.x * brush.fit + o.cos * d * 18, 64 + s.y * brush.fit + d * d * 73, s.color, brush.fit, 0.85 * (1 - d));
                }
            }
        } else if (time < 36.6) {
            this.shape(brush, time, this.yearShape, 240, 64, brush.fit);
        } else {
            for (let a = 0; a < this.yearShape.length; a++) {
                const s = this.yearShape[a];
                const o = this.particles[a];
                const d = guests.length ? guests[a % guests.length] : undefined;
                const c = smooth(time, 36.6 + 0.7 * o.delay, 39.3 + o.drift * 0.68);
                const f = Math.sin(c * Math.PI);
                const l = mix(240 + s.x * brush.fit, d?.x ?? 240, c) + f * o.cos * 51;
                const b = mix(64 + s.y * brush.fit, d ? (d.footY ?? d.y + 28) - 6 : 210, c) - f * 38 * o.drift;
                brush.light(l, b, s.color, brush.fit, 0.91 * (1 - c));
            }
        }
        for (let a = 0; a < 150; a++) {
            const s = this.particles[a];
            const o = time - 30 - s.delay * 2.7;
            if (o < 0) {
                continue;
            }
            const d = -7 + 36 * o + 9 * Math.sin(o * 3 + s.angle);
            const c = s.radius * 480 + 15 * Math.cos(o * 2 + s.angle);
            brush.light(c, d, s.color, 0.95, brush.clearOfTitle(c, d) * (1 - smooth(time, 37, 39)));
        }
    }

    land(brush: PicnicBrush, time: number, guests: PicnicSpot[]) {
        const a = this.durationMs / 1e3;
        const s = smooth(time, a - 1.55, a - 0.44);
        if (s > 0) {
            const o = guests.findIndex((l) => l.startMs != null);
            const d = Math.max(0, o);
            const c = Math.min(d + 24, guests.length) - 1;
            const f = guests.findIndex((l) => l.ownAvatar);
            for (let l = d; l <= c; l++) {
                const b = guests[l === c && f > c ? f : l];
                brush.duckling(b.x + 8, (b.footY ?? b.y + 28) - Math.sin(time * 6) * 0.8, s);
            }
        }
    }

    orbits(brush: PicnicBrush, time: number) {
        const r = smooth(time, 3.3, 5.9) * (1 - smooth(time, 7.15, 7.77));
        const a = smooth(time, 30, 31.25) * (1 - (this.crowd ? smooth(time, 32.7, 33.5) : smooth(time, 36.2, 38)));
        if (!(r + a < 0.01)) {
            for (let s = 0; s < 2; s++) {
                for (let o = 0; o < 148; o++) {
                    const d = time * 1.6 + Math.PI * s - o * 0.018;
                    const c = this.particles[o + 140 * s];
                    const l = 240 + (78 + Math.sin(d * 0.5) * 7 + a * (157 * brush.fit - 78)) * Math.cos(d) + c.size * o * 0.031;
                    const b = 65 + Math.sin(d) * (26 + a * 24) - Math.cos(d) * 15 + c.delay * o * 0.025;
                    if ((a && brush.clearOfTitle(l, b) < 0.5) || (Math.sin(d) < 0 && Math.abs(l - 240) < 47 + a * 75)) {
                        continue;
                    }
                    const _ = (1 - o / 150) * (r + a) * 0.83;
                    brush.light(l, b, o < 8 ? WHITE : s ? '#84f6ff' : '#ff9b48', o < 6 ? 1.65 : 0.89, _);
                    if (o === 0) {
                        brush.sparkle(l, b, 4, _);
                    }
                }
            }
        }
    }
}
