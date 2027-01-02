import { type PicnicPortrait, portraitOf } from './picnicPortrait';

/** One player's place in the sky: when and where the burst with their face comes. */
export interface PicnicSlot {
    id: number;
    wave: number;
    lane: number;
    columns: number;
    /** Seconds until the next wave. */
    interval: number;
    /** When the burst opens, in seconds from the start. */
    at: number;
    color: string;
    face?: PicnicPortrait;
}

/** What the crowd needs from the room, so the order can be tested without one. */
export interface PicnicCrowdRoom {
    /** Whether the list of players has arrived: it comes some time after the player enters. */
    hasPlayers(): boolean;
    /** The ids of the players in the room. */
    playerIds(): number[];
    figureOf(id: number): string | null;
    isHidden(id: number): boolean;
    /** The pixels of a player's head, or null while its clothes are still loading. */
    headOf(figure: string, direction: number): ImageData | null;
}

/**
 * Everyone who was in the room when the show started, or when the player came in later, in waves between the 32nd and the 57th second. The order follows
 * from the seed, so everybody in the room sees the same one. One head is drawn a frame, ahead of its turn.
 */
export class PicnicCrowd {
    readonly slots: PicnicSlot[] = [];
    private readonly waiting: { slot: PicnicSlot; figure: string; next: number }[] = [];
    private readonly visible: PicnicSlot[] = [];

    constructor(
        private readonly room: PicnicCrowdRoom,
        private readonly seed: number
    ) {
        this.gather();
    }

    private gather() {
        const { room, seed } = this;

        if (!room.hasPlayers()) return;

        const ids = [...new Set(room.playerIds())].filter((id) => id > 0).sort((a, b) => a - b);
        let random = seed;

        for (let index = ids.length - 1; index > 0; index--) {
            random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
            const other = Math.floor((random / 4294967296) * (index + 1));
            [ids[index], ids[other]] = [ids[other], ids[index]];
        }

        const count = ids.length;
        const columnsPerWave = count <= 12 ? 1 : count <= 24 ? 2 : count <= 36 ? 3 : count <= 60 ? 4 : 5;
        const waves = Math.ceil(count / columnsPerWave);
        const interval = 25 / Math.max(1, waves);

        for (let wave = 0; wave < waves; wave++) {
            const first = Math.round((wave * count) / waves);
            const columns = Math.round(((wave + 1) * count) / waves) - first;

            for (let lane = 0; lane < columns; lane++) {
                const id = ids[first + lane];
                const delay = (wave % 2 ? columns - 1 - lane : lane) * Math.min(0.043, interval / 10);
                const slot: PicnicSlot = {
                    id,
                    wave,
                    lane,
                    columns,
                    interval: Math.min(3.6, interval),
                    at: 32.5 + wave * interval + delay,
                    color: (wave + lane) % 2 ? '#51ffc0' : '#ffcb36'
                };
                const figure = room.figureOf(id);

                this.slots.push(slot);

                if (figure && !room.isHidden(id)) this.waiting.push({ slot, figure, next: 0 });
            }
        }
    }

    /** Draws the next head that is needed, at most one a call. `time` is in seconds. */
    prepare(time: number) {
        if (!this.slots.length) this.gather();

        while (this.waiting.length) {
            const entry = this.waiting[0];

            if (entry.next > time) return;

            this.waiting.shift();

            const { slot } = entry;

            // Too late for its turn, or blocked meanwhile: that burst comes without a face.
            if (time >= slot.at || this.room.isHidden(slot.id)) continue;

            // The heads on the left look right and the other way round.
            const head = this.room.headOf(entry.figure, 3 + Math.sign(2 * slot.lane + 1 - slot.columns));

            if (!head) {
                entry.next = time + 0.5;
                this.waiting.push(entry);
                return;
            }

            const face = portraitOf(head, slot.color);

            if (face.stars.length) slot.face = face;

            return;
        }
    }

    /** A face on screen belongs to someone who was blocked since: the picture has to be drawn again at once. */
    get showsHiddenFace(): boolean {
        return this.visible.some((slot) => this.room.isHidden(slot.id));
    }

    startFrame() {
        this.visible.length = 0;
    }

    faceOf(slot: PicnicSlot): PicnicPortrait | undefined {
        if (!slot.face || this.room.isHidden(slot.id)) return undefined;

        this.visible.push(slot);

        return slot.face;
    }
}
