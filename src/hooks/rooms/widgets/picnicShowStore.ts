import { PlayPicnicShowComposer } from '@octane/renderer';
import { SendMessageComposer } from '../../../api';
import { findPicnicStop, PICNIC_SHORT_SHOW_MS, PICNIC_SHOW_MS, type PicnicStop } from '../../../components/room/widgets/picnic-show/picnicStops';
import { createOctaneStore } from '../../../state/createOctaneStore';

interface PicnicRoomShow {
    /** The room it plays in. */
    roomId: number;
    stop: PicnicStop;
    /** The short version, without the players' faces (`:picnicshow staff`). */
    short: boolean;
    /** When it started, on the page's own clock (performance.now). */
    startedAt: number;
}

interface PicnicShowState {
    show: PicnicRoomShow | null;
    /** The user asked for the next show themselves. */
    isAsked: boolean;
    play: (show: PicnicRoomShow) => void;
    ask: () => void;
    stop: () => void;
}

/** The show a staff member or the room's owner plays with `:picnicshow`, for everyone in the room. */
export const usePicnicShowStore = createOctaneStore<PicnicShowState>()((set) => ({
    show: null,
    isAsked: false,
    play: (show) => set({ show, isAsked: false }),
    ask: () => set({ isAsked: true }),
    stop: () => set({ show: null, isAsked: false })
}));

/** What follows `:picnicshow`: nothing (Sydney), a city, "staff" for the short version or "stop"; null for an unknown city. */
const readShow = (what: string) => {
    const short = what === 'staff';
    const stop = findPicnicStop(short ? '' : what, Date.now());

    return stop && { short, stop };
};

const prefersStill = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

/** Asks the hotel to play the show for everyone in the room, or to end it. An unknown city does nothing. */
export const askPicnicShow = (what: string) => {
    if (what !== 'stop') {
        if (!readShow(what)) return;

        usePicnicShowStore.getState().ask();
    }

    SendMessageComposer(new PlayPicnicShowComposer(what));
};

/** The hotel says what plays in a room, and for how many milliseconds already. Who wants less motion only sees a show they asked for. */
export const receivePicnicShow = (roomId: number, what: string, elapsed: number) => {
    const { isAsked, play, stop } = usePicnicShowStore.getState();

    if (what === 'stop') return stop();

    const show = readShow(what);

    if (!show || elapsed >= (show.short ? PICNIC_SHORT_SHOW_MS : PICNIC_SHOW_MS)) return;
    if (prefersStill() && !isAsked) return;

    play({ roomId, ...show, startedAt: performance.now() - elapsed });
};
