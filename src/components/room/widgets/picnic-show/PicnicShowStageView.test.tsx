/* @vitest-environment jsdom */
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
    listeners: new Set<() => void>(),
    canvas: null as { master: object; width: number; height: number } | null,
    stages: [] as { isGone: boolean; isDisposed: boolean; drawn: number }[],
    breaks: false
}));

vi.mock('@octane/renderer', () => ({
    GetTicker: () => ({ add: (update: () => void) => state.listeners.add(update), remove: (update: () => void) => state.listeners.delete(update) }),
    GetRoomEngine: () => ({ getRoomInstanceRenderingCanvas: () => state.canvas })
}));
vi.mock('../../../../api', () => ({ localizeWithFallback: (_key: string, fallback: string) => fallback }));
vi.mock('./PicnicShow', () => ({
    PicnicShow: class {
        durationMs = 1000;
        dispose() {}
    }
}));
vi.mock('./PicnicStage', () => ({
    PicnicStage: class {
        isGone = false;
        isDisposed = false;
        drawn = 0;
        constructor(
            _room: object,
            readonly width: number,
            readonly height: number
        ) {
            state.stages.push(this);
        }
        draw() {
            if (state.breaks) throw new Error('no picture');
            this.drawn++;
        }
        dispose() {
            this.isDisposed = true;
        }
    }
}));
vi.mock('./picnicRoom', () => ({
    HEART_SIGN: 11,
    HEART_SIGN_MS: 0,
    ROOM_CANVAS_ID: 1,
    createCrowdRoom: () => ({ dispose: () => undefined }),
    noteHeartSigns: () => undefined,
    picnicSpots: () => ({ guests: [], lamps: [] })
}));

const { PicnicShowStageView } = await import('./PicnicShowStageView');

let time = 0;
const onEnd = vi.fn();
const tick = (at: number) => {
    time = at;
    for (const update of state.listeners) update();
};

beforeEach(() => {
    time = 0;
    onEnd.mockClear();
    state.canvas = { master: {}, width: 100, height: 80 };
    state.stages.length = 0;
    state.breaks = false;
    render(<PicnicShowStageView getTime={() => time} session={{ roomId: 1 } as never} short stop={{ start: 0 } as never} onEnd={onEnd} />);
});
afterEach(cleanup);

describe('the show over a room', () => {
    it('goes on with new pictures when the room is set up again or the screen changes size', () => {
        tick(100);
        state.stages[0].isGone = true;
        tick(200);
        expect(state.stages.map(({ isDisposed, drawn }) => [isDisposed, drawn])).toEqual([
            [true, 1],
            [false, 1]
        ]);

        state.canvas = { master: {}, width: 50, height: 80 };
        tick(300);
        expect(state.stages).toHaveLength(3);
    });

    it('waits while there is no room, and ends once', () => {
        state.canvas = null;
        tick(100);
        expect(state.stages).toHaveLength(0);

        state.canvas = { master: {}, width: 100, height: 80 };
        tick(900);
        tick(1000);
        tick(1100);
        expect(state.stages.map((stage) => stage.isDisposed)).toEqual([true]);
        expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it('ends by itself on an error, and leaves the clock of the room running', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        state.breaks = true;
        expect(() => tick(100)).not.toThrow();
        expect(() => tick(200)).not.toThrow();
        expect(state.stages.map((stage) => stage.isDisposed)).toEqual([true]);
        expect(onEnd).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });
});
