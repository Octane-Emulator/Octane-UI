/* @vitest-environment jsdom */
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
    sent: [] as string[],
    receive: null as (event: { getParser(): object }) => void,
    leave: null as () => void,
    still: false
}));

vi.mock('@octane/renderer', () => ({
    PicnicShowEvent: class {},
    PlayPicnicShowComposer: class {
        constructor(readonly what: string) {}
    },
    RoomSessionEvent: { ENDED: 'ended' }
}));
vi.mock('../../../api', () => ({ SendMessageComposer: ({ what }: { what: string }) => state.sent.push(what) }));
vi.mock('../../events', () => ({
    useMessageEvent: (_type: unknown, handler: typeof state.receive) => {
        state.receive = handler;
    },
    useOctaneEvent: (_type: string, handler: typeof state.leave) => {
        state.leave = handler;
    }
}));

const { askPicnicShow, usePicnicShowStore } = await import('./picnicShowStore');
const { usePicnicShowMessages } = await import('./usePicnicShowMessages');

const show = () => usePicnicShowStore.getState().show;
const receive = (what: string, elapsed = 0) => state.receive({ getParser: () => ({ roomId: 7, what, elapsed }) });

beforeEach(() => {
    window.matchMedia = (() => ({ matches: state.still })) as never;
    state.sent = [];
    state.still = false;
    usePicnicShowStore.getState().stop();
    renderHook(() => usePicnicShowMessages());
});

describe(':picnicshow', () => {
    it('asks the hotel for a show it knows, and plays nothing by itself', () => {
        for (const what of ['', 'new york', 'staff', 'atlantis', 'stop']) askPicnicShow(what);

        expect(state.sent).toEqual(['', 'new york', 'staff', 'stop']);
        expect(show()).toBeNull();
    });

    it('plays what the hotel says, from where it is by now', () => {
        receive('');
        expect(show()).toMatchObject({ roomId: 7, stop: { city: 'Sydney' }, short: false });
        receive('staff');
        expect(show()).toMatchObject({ stop: { city: 'Sydney' }, short: true });
        receive('amsterdam', 20_000);
        expect(show()).toMatchObject({ stop: { city: 'Amsterdam' }, short: false });
        expect(performance.now() - show().startedAt).toBeGreaterThanOrEqual(20_000);
    });

    it('leaves the show alone for a city it does not know or a show that is over', () => {
        receive('tokyo');
        receive('atlantis');
        receive('staff', 40_000);
        receive('rome', 60_000);
        expect(show()?.stop.city).toBe('Tokyo');
    });

    it('ends when the hotel says so, and for who leaves', () => {
        receive('tokyo');
        receive('stop');
        expect(show()).toBeNull();
        receive('tokyo');
        state.leave();
        expect(show()).toBeNull();
    });

    it('shows who wants less motion only what they asked for', () => {
        state.still = true;
        receive('tokyo');
        expect(show()).toBeNull();
        askPicnicShow('tokyo');
        receive('tokyo');
        expect(show()?.stop.city).toBe('Tokyo');
    });
});
