import { PicnicShowEvent, RoomSessionEvent } from '@octane/renderer';
import { useMessageEvent, useOctaneEvent } from '../../events';
import { receivePicnicShow, usePicnicShowStore } from './picnicShowStore';

/** Keeps the show that the hotel plays in the room; it ends for who leaves. */
export const usePicnicShowMessages = () => {
    useMessageEvent<PicnicShowEvent>(PicnicShowEvent, (event) => {
        const { roomId, what, elapsed } = event.getParser();

        receivePicnicShow(roomId, what, elapsed);
    });

    useOctaneEvent<RoomSessionEvent>(RoomSessionEvent.ENDED, () => usePicnicShowStore.getState().stop());
};
