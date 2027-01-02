import { GetRoomEngine, GetTicker, type IRoomSession } from '@octane/renderer';
import { type FC, useEffect, useRef, useState } from 'react';
import { localizeWithFallback } from '../../../../api';
import heartSign from '../../../../assets/images/icons/sign-heart.png';
import { BaseButton } from '../../../../common/BaseButton';
import { PicnicCrowd } from './PicnicCrowd';
import { PicnicShow } from './PicnicShow';
import { PicnicStage } from './PicnicStage';
import { createCrowdRoom, HEART_SIGN, HEART_SIGN_MS, noteHeartSigns, picnicSpots, ROOM_CANVAS_ID } from './picnicRoom';
import type { PicnicStop } from './picnicStops';

const FRAMES_PER_SECOND = 30;

interface PicnicShowStageViewProps {
    session: IRoomSession;
    stop: PicnicStop;
    short: boolean;
    /** Milliseconds since the show started. */
    getTime: () => number;
    onEnd: () => void;
}

/** Plays one show over the room, and offers the heart sign while the heart in the sky is being made. */
export const PicnicShowStageView: FC<PicnicShowStageViewProps> = ({ session, stop, short, getTime, onEnd }) => {
    const [maySign, setMaySign] = useState(() => getTime() < HEART_SIGN_MS);
    const getTimeRef = useRef(getTime);
    const onEndRef = useRef(onEnd);

    useEffect(() => {
        getTimeRef.current = getTime;
        onEndRef.current = onEnd;
    });

    useEffect(() => {
        const { roomId } = session;
        const crowdRoom = createCrowdRoom(session);
        // Everyone in the room computes the same number, and so the same order of faces.
        const crowd = short ? null : new PicnicCrowd(crowdRoom, roomId ^ Math.floor(stop.start / 1000));
        const show = new PicnicShow(stop, crowd);
        const signs = new Map<number, { instanceId: number; startMs: number }>();
        const ticker = GetTicker();
        let stage: PicnicStage = null;
        let lastFrame = -1;
        let isOver = false;

        const finish = () => {
            isOver = true;
            stage?.dispose();
            stage = null;
            onEndRef.current();
        };

        const draw = () => {
            const canvas = GetRoomEngine().getRoomInstanceRenderingCanvas(roomId, ROOM_CANVAS_ID);
            const time = getTimeRef.current();

            if (isOver || !canvas || canvas.width <= 0 || canvas.height <= 0) return;

            if (time >= show.durationMs) {
                finish();
                return;
            }

            if (stage?.width !== canvas.width || stage?.height !== canvas.height || stage.isGone) {
                stage?.dispose();
                stage = new PicnicStage(canvas.master, canvas.width, canvas.height);
                lastFrame = -1;
            }

            crowd?.prepare(time / 1000);

            const frame = Math.floor((time * FRAMES_PER_SECOND) / 1000);

            if (frame === lastFrame && !crowd?.showsHiddenFace) return;

            lastFrame = frame;

            if (time < HEART_SIGN_MS) noteHeartSigns(roomId, time, signs);
            else setMaySign(false);

            // The hearts leave at the start, and the last sparks come down on who sent them.
            const { guests, lamps } = picnicSpots(session, stage, time < 7150 || time >= 33200 ? signs : null);

            stage.draw(show, time, guests, lamps);
        };

        // The whole room runs on this clock, and an error in one listener stops it: then only the show ends.
        const update = () => {
            try {
                draw();
            } catch (error) {
                console.warn('[PicnicShow] Ended:', error);
                finish();
            }
        };

        ticker.add(update);

        return () => {
            ticker.remove(update);
            stage?.dispose();
            show.dispose();
            crowdRoom.dispose();
        };
    }, [session, stop, short]);

    if (!maySign || session.isSpectator) return null;

    return (
        <BaseButton
            aria-label={localizeWithFallback('infostand.show.signs', 'Signs')}
            className="octane-picnic-heart"
            title={localizeWithFallback('infostand.show.signs', 'Signs')}
            type="button"
            onClick={() => {
                setMaySign(false);
                session.sendSignMessage(HEART_SIGN);
            }}
        >
            <img alt="" draggable={false} src={heartSign} />
        </BaseButton>
    );
};
