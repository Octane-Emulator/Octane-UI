import { type FC, lazy, Suspense, useEffect, useState } from 'react';
import { GetConfigurationValue } from '../../../../api';
import { WidgetErrorBoundary } from '../../../../common';
import { useRoom } from '../../../../hooks';
import { usePicnicShowStore } from '../../../../hooks/rooms/widgets/picnicShowStore';
import { type PicnicStop, picnicStopAt } from './picnicStops';

// The show is a few minutes a year: its code is only fetched when one starts.
const PicnicShowStageView = lazy(() => import('./PicnicShowStageView').then((module) => ({ default: module.PicnicShowStageView })));

const prefersStill = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

/** The show that is on now in the hotel's picnic room, by the clock; null outside that room and the New Year. */
const useLiveStop = (roomId: number): PicnicStop | null => {
    const [stop, setStop] = useState<PicnicStop>(null);
    const isPicnicRoom = roomId > 0 && Number(GetConfigurationValue('picnic.show.room.id', 0)) === roomId;

    useEffect(() => {
        if (!isPicnicRoom || prefersStill()) return;

        const look = () => {
            const now = Date.now();
            const next = picnicStopAt(now, GetConfigurationValue<string>('picnic.show.home.city', ''));
            const live = next && now >= next.start ? next : null;

            setStop((current) => (current?.start === live?.start ? current : live));
        };

        look();

        const timer = window.setInterval(look, 500);

        return () => {
            window.clearInterval(timer);
            setStop(null);
        };
    }, [isPicnicRoom]);

    return stop;
};

/** The New Year's picnic show over the room: by itself in the picnic room, and where staff or the room's owner play it (`:picnicshow`). */
export const PicnicShowView: FC = () => {
    const { roomSession = null } = useRoom('roomSession');
    const playedShow = usePicnicShowStore((state) => state.show);
    const endShow = usePicnicShowStore((state) => state.stop);
    const roomId = roomSession?.roomId ?? -1;
    const liveStop = useLiveStop(roomId);

    const show = playedShow?.roomId === roomId ? playedShow : null;
    const stop = liveStop ?? show?.stop;

    if (!roomSession || !stop) return null;

    return (
        <WidgetErrorBoundary name="PicnicShow">
            <Suspense fallback={null}>
                <PicnicShowStageView
                    key={liveStop ? `live-${liveStop.start}` : `played-${show.startedAt}`}
                    getTime={liveStop ? () => Date.now() - liveStop.start : () => performance.now() - show.startedAt}
                    session={roomSession}
                    short={!liveStop && show.short}
                    stop={stop}
                    onEnd={endShow}
                />
            </Suspense>
        </WidgetErrorBoundary>
    );
};
