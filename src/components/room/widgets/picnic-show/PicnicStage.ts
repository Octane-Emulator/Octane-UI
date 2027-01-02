import { type OctaneContainer, OctaneSprite, OctaneTexture } from '@octane/renderer';
import type { PicnicShow } from './PicnicShow';
import { type PicnicSpot, smooth } from './picnicMath';

/** The largest picture that is drawn and sent to the graphics card each time; a bigger screen stretches it. */
const MAX_WIDTH = 1280;
const MAX_HEIGHT = 800;
/** The part of the drawing plane that has to fit on every screen. */
const PLANE_WIDTH = 330;
const PLANE_HEIGHT = 294;
const PLANE_MIDDLE = 240;

const createCanvas = (width: number, height: number) => {
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    return canvas;
};

/** The sheet keeps its soft look at every zoom, and is not shared through the texture cache. */
const createTexture = (canvas: HTMLCanvasElement) => {
    const texture = OctaneTexture.from(canvas, true);

    texture.source.scaleMode = 'linear';
    (texture.source as typeof texture.source & { octaneFixedScaleMode?: boolean }).octaneFixedScaleMode = true;

    return texture;
};

/** The two pictures of the show in the room: the night sky behind the floor and walls, and the lights before them. */
export class PicnicStage {
    private readonly unit: number;
    private readonly left: number;
    private readonly top: number;
    private readonly canvas: HTMLCanvasElement;
    private readonly context: CanvasRenderingContext2D;
    private readonly tint: CanvasGradient;
    private readonly lights: OctaneSprite;
    private readonly sky: OctaneSprite;
    private readonly textures: OctaneTexture[];

    /** `room` is the room's own container, with the background colour as its first child. */
    constructor(
        room: OctaneContainer,
        readonly width: number,
        readonly height: number
    ) {
        this.unit = Math.min(width / PLANE_WIDTH, height / PLANE_HEIGHT);
        this.left = width / 2 - PLANE_MIDDLE * this.unit;
        this.top = (height - PLANE_HEIGHT * this.unit) / 2;

        const shrink = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);

        this.canvas = createCanvas(Math.max(1, Math.round(width * shrink)), Math.max(1, Math.round(height * shrink)));
        this.context = this.canvas.getContext('2d');
        this.tint = this.context.createLinearGradient(0, 0, 0, this.canvas.height);
        this.tint.addColorStop(0, '#060e3920');
        this.tint.addColorStop(0.4, '#0b164654');
        this.tint.addColorStop(0.56, '#090f3db8');
        this.tint.addColorStop(0.77, '#090e3766');
        this.tint.addColorStop(1, '#07112b70');

        this.textures = [createTexture(this.canvas), createTexture(this.drawSky())];
        this.lights = new OctaneSprite(this.textures[0]);
        this.sky = new OctaneSprite(this.textures[1]);

        for (const sprite of [this.sky, this.lights]) {
            sprite.width = width;
            sprite.height = height;
            sprite.alpha = 0;
            sprite.eventMode = 'none';
        }

        room.addChildAt(this.sky, Math.min(1, room.children.length));
        room.addChild(this.lights);
    }

    /** The room's canvas was taken down, and these pictures with it. */
    get isGone(): boolean {
        return this.sky.destroyed || this.lights.destroyed;
    }

    /** A place on the room's canvas, on the show's drawing plane; `footY` is where it stands on the floor. */
    toPlane(x: number, y: number, footY = y): PicnicSpot {
        return { x: (x - this.left) / this.unit, y: (y - this.top) / this.unit, footY: (footY - this.top) / this.unit };
    }

    draw(show: PicnicShow, timeMs: number, guests: PicnicSpot[], lamps: PicnicSpot[]) {
        const { context } = this;
        const { durationMs } = show;
        const fadeIn = smooth(timeMs, 0, 950);
        const nightLeaves = 1 - smooth(timeMs, durationMs - 2000, durationMs);

        context.resetTransform();
        context.clearRect(0, 0, this.canvas.width, this.canvas.height);
        context.fillStyle = this.tint;
        context.globalAlpha = nightLeaves * (1 - 0.37 * smooth(timeMs, 29900, 30300));
        context.fillRect(0, 0, this.canvas.width, this.canvas.height);
        context.globalAlpha = 1;
        this.fitToPlane(context);
        show.draw(context, timeMs, guests, lamps, this.width / this.unit);

        this.textures[0].source.update();
        this.sky.alpha = fadeIn * nightLeaves;
        this.lights.alpha = fadeIn * (1 - smooth(timeMs, durationMs - 420, durationMs));
    }

    dispose() {
        // Leaving the room may have destroyed the sprites with it, but never what they show.
        for (const sprite of [this.sky, this.lights]) if (!sprite.destroyed) sprite.destroy();
        for (const texture of this.textures) texture.destroy(true);

        this.canvas.width = this.canvas.height = 0;
    }

    private fitToPlane(context: CanvasRenderingContext2D) {
        const x = this.canvas.width / this.width;
        const y = this.canvas.height / this.height;

        context.setTransform(x * this.unit, 0, 0, y * this.unit, this.left * x, this.top * y);
    }

    private drawSky() {
        const canvas = createCanvas(this.canvas.width, this.canvas.height);
        const context = canvas.getContext('2d');
        const area = [-this.left / this.unit, -this.top / this.unit, this.width / this.unit, this.height / this.unit] as const;

        this.fitToPlane(context);

        const dusk = context.createLinearGradient(0, 0, 0, PLANE_HEIGHT);

        dusk.addColorStop(0, '#071433');
        dusk.addColorStop(0.24, '#193776');
        dusk.addColorStop(0.48, '#53488f');
        dusk.addColorStop(0.71, '#1b376a');
        dusk.addColorStop(1, '#091938');
        context.fillStyle = dusk;
        context.fillRect(...area);

        const glow = context.createRadialGradient(PLANE_MIDDLE, 156, 0, PLANE_MIDDLE, 156, 169);

        glow.addColorStop(0, '#ffa293');
        glow.addColorStop(0.48, '#dc709977');
        glow.addColorStop(1, '#974bb000');
        context.fillStyle = glow;
        context.fillRect(...area);

        let seed = 2027;
        const random = (max: number) => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

            return Math.floor((seed / 4294967296) * max);
        };

        for (let star = 0; star < 1650; star++) {
            const x = random(1024) - 272;
            const y = random(520) - 200;
            const size = star % 6 === 0 ? 1 : 0.6;

            context.fillStyle = random(3) ? '#c1e6ff99' : '#fff8e4ed';
            context.fillRect(x, y, size, size);

            if (star % 31 === 0) {
                context.fillRect(x - 1, y, 3, 0.6);
                context.fillRect(x, y - 1, 0.6, 3);
            }
        }

        return canvas;
    }
}
