/** A point of the show's own drawing plane: 480 wide with its middle at 240, 294 high. */
export interface PicnicPoint {
    x: number;
    y: number;
}

/** A dot of a drone shape, measured from the middle of the shape. */
export interface PicnicDot extends PicnicPoint {
    color: string;
    opacity: number;
}

/** Something in the room the show aims at: a picnic blanket, a lamp or a player who waved a heart. */
export interface PicnicSpot extends PicnicPoint {
    footY?: number;
    /** When the player held up the heart sign, in milliseconds from the start; only players have it. */
    startMs?: number;
    ownAvatar?: boolean;
}

export interface PicnicParticle {
    angle: number;
    cos: number;
    sin: number;
    delay: number;
    radius: number;
    drift: number;
    size: number;
    color: string;
}

export const TAU = Math.PI * 2;
export const WHITE = '#fff8e6';
export const CREAM = '#fff3ae';
export const GOLD = '#ffb759';
export const WARM = ['#fff9c4', '#ffe56a', '#ffc02b', '#ff851c'];
export const COOL = ['#d9fff8', '#8bf5ff', '#37cfff', '#869aff'];
export const MINT = '#51ffc0';
export const ROSE = '#ff4975';
export const SUNSET = [CREAM, '#ffb64a', '#ff7841', ROSE];
const SPARK_COLORS = [CREAM, '#fe6c96', '#84f9fb', GOLD];

export function clamp01(value: number) {
    return Math.max(0, Math.min(1, value));
}

/** 0 before `from`, 1 after `to` and a soft curve between them. */
export function smooth(value: number, from = 0, to = 1) {
    const r = clamp01((value - from) / (to - from));
    return r * r * (3 - 2 * r);
}

export function mix(from: number, to: number, progress: number) {
    return from + (to - from) * progress;
}

/** The same particles on every screen: the numbers come from a fixed seed. */
export function createParticles(count: number): PicnicParticle[] {
    let seed = 1807;
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    return Array.from(
        {
            length: count
        },
        () => {
            const r = random() * TAU;
            return {
                angle: r,
                cos: Math.cos(r),
                sin: Math.sin(r),
                delay: random(),
                radius: random(),
                drift: random(),
                size: random(),
                color: SPARK_COLORS[Math.floor(random() * SPARK_COLORS.length)]
            };
        }
    );
}
