import {
    GetEventDispatcher,
    type IRoomSession,
    LatencyPingRequestMessageComposer,
    LatencyPingResponseEvent,
    RoomSessionChatEvent,
    SystemChatStyleEnum
} from '@octane/renderer';
import { useCallback, useRef } from 'react';
import { SendMessageComposer } from '../../../api';
import { useMessageEvent } from '../../events';

/** Far above the numbers `:showstats` counts with, so neither takes the other's answer. */
const FIRST_REQUEST_ID = 1_000_000_000;

/** `:ping`: times one round trip to the server and shows it over the own avatar, to nobody else. */
export const useShowPing = () => {
    const requestRef = useRef<{ id: number; sentAt: number; session: IRoomSession | null }>({ id: FIRST_REQUEST_ID, sentAt: 0, session: null });

    useMessageEvent<LatencyPingResponseEvent>(LatencyPingResponseEvent, (event) => {
        const { id, sentAt, session } = requestRef.current;

        if (!session || event.getParser().requestId !== id) return;

        requestRef.current.session = null;
        GetEventDispatcher().dispatchEvent(
            new RoomSessionChatEvent(
                RoomSessionChatEvent.CHAT_EVENT,
                session,
                session.ownRoomIndex,
                '',
                RoomSessionChatEvent.CHAT_TYPE_PING,
                SystemChatStyleEnum.GENERIC,
                '',
                [],
                Math.round(performance.now() - sentAt)
            )
        );
    });

    return useCallback((session: IRoomSession | null) => {
        if (!session) return;

        requestRef.current = { id: requestRef.current.id + 1, sentAt: performance.now(), session };
        SendMessageComposer(new LatencyPingRequestMessageComposer(requestRef.current.id));
    }, []);
};
