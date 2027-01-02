import { CREAM, clamp01, smooth, WHITE } from './picnicMath';

/** Every glow is drawn once per colour on this sheet and stamped from there. */
export class GlowSheet {
    private offsets = new Map<string, number>();
    private canvas = document.createElement('canvas');
    constructor() {
        this.canvas.width = 1920;
        this.canvas.height = 72;
    }

    dispose() {
        this.canvas.width = this.canvas.height = 0;
        this.offsets.clear();
    }

    draw(context: CanvasRenderingContext2D, x: number, y: number, color: string, size: number, opacity: number, kind: string) {
        if (opacity <= 0.01 || size <= 0) {
            return;
        }
        let c = this.offsets.get(color);
        if (c == null) {
            const l = this.canvas.getContext('2d');
            if (!l) {
                return;
            }
            c = this.offsets.size * 24;
            this.offsets.set(color, c);
            const b = l.createRadialGradient(c + 12, 12, 0, c + 12, 12, 12);
            b.addColorStop(0, `${color}bb`);
            b.addColorStop(0.22, `${color}45`);
            b.addColorStop(0.55, `${color}19`);
            b.addColorStop(1, `${color}00`);
            l.fillStyle = b;
            l.fillRect(c, 0, 24, 24);
            l.fillStyle = color;
            l.fillRect(c + 10, 10, 4, 4);
            l.fillStyle = '#fffbec99';
            l.fillRect(c + 11, 11, 2, 2);
            const _ = l.createRadialGradient(c + 12, 36, 0, c + 12, 36, 12);
            _.addColorStop(0, color);
            _.addColorStop(1, `${color}00`);
            l.fillStyle = _;
            l.fillRect(c, 24, 24, 24);
            const u = l.createRadialGradient(c + 12, 60, 0, c + 12, 60, 12);
            u.addColorStop(0, WHITE);
            u.addColorStop(0.13, color);
            u.addColorStop(0.23, `${color}c0`);
            u.addColorStop(0.38, `${color}32`);
            u.addColorStop(1, `${color}00`);
            l.fillStyle = u;
            l.fillRect(c, 48, 24, 24);
        }
        context.globalAlpha = clamp01(opacity);
        const f = kind === 'drone' ? 0 : kind === 'halo' ? 24 : 48;
        context.drawImage(this.canvas, c, f, 24, 24, x - size, y - size, size * 2, size * 2);
    }
}

/** Draws lights, glows and sparks of the picnic show at plane coordinates. */
export class PicnicBrush {
    private readonly alpha: number;
    /** Below 1 on a narrow screen, where the big shapes shrink to fit. */
    readonly fit: number;

    constructor(
        private readonly context: CanvasRenderingContext2D,
        private readonly glows: GlowSheet,
        readonly width: number
    ) {
        this.alpha = context.globalAlpha;
        this.fit = Math.min(1, width / 408);
    }

    clearOfTitle(x: number, y: number) {
        const r = Math.abs(x - 240) - 122 * this.fit;
        const a = Math.abs(y - 64) - 37 * this.fit;
        return smooth(Math.max(r, a), 0, 10);
    }

    light(x: number, y: number, color: string, size: number, opacity: number) {
        this.glows.draw(this.context, x, y, color, size * 4, opacity * this.alpha, 'drone');
    }

    halo(x: number, y: number, radius: number, color: string, opacity: number) {
        this.glows.draw(this.context, x, y, color, radius, opacity * this.alpha, 'halo');
    }

    ember(x: number, y: number, color: string, size: number, opacity: number) {
        this.glows.draw(this.context, x, y, color, size * 3, opacity * this.alpha, 'ember');
    }

    sparkle(x: number, y: number, size: number, opacity = 1) {
        this.light(x, y, WHITE, 1.8, opacity);
        this.context.globalAlpha = this.alpha * opacity * 0.75;
        this.context.fillStyle = WHITE;
        this.context.fillRect(x - 0.28, y - size, 0.56, 2 * size);
        this.context.fillRect(x - size * 0.72, y - 0.28, size * 1.44, 0.56);
    }

    duckling(x: number, y: number, opacity: number) {
        const a = this.context;
        this.halo(x, y, 12, '#ffc946', 0.48 * opacity);
        a.save();
        a.translate(Math.round(x), Math.round(y));
        a.globalCompositeOperation = 'source-over';
        a.globalAlpha = opacity * this.alpha;
        a.fillStyle = '#ffca24';
        a.fillRect(-4, -2, 7, 3);
        a.fillStyle = '#ed8624';
        a.fillRect(-3, 1, 5, 1);
        a.fillStyle = '#ffde40';
        a.fillRect(-1, -6, 4, 5);
        a.fillStyle = CREAM;
        a.fillRect(-5, -3, 1, 2);
        a.fillRect(0, -7, 2, 1);
        a.fillRect(-2, -2, 2, 1);
        a.fillStyle = '#0b1026';
        a.fillRect(2, -5, 1, 1);
        a.fillStyle = '#ff7236';
        a.fillRect(3, -4, 2, 1);
        a.restore();
    }
}
