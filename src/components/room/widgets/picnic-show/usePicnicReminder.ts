import { useEffect, useRef } from 'react';
import { GetConfigurationValue, NotificationBubbleType } from '../../../../api';
import { useNotificationActions } from '../../../../hooks/notification';
import { picnicStopAt } from './picnicStops';

const LOOK_EVERY_MS = 5000;

/** Tells everyone in the hotel five minutes ahead that the next city's New Year is about to start in the picnic room. */
export const usePicnicReminder = () => {
    const { showSingleBubble = null } = useNotificationActions();
    const remindedRef = useRef(0);

    useEffect(() => {
        const roomId = Number(GetConfigurationValue('picnic.show.room.id', 0));

        if (!(roomId > 0)) return;

        const look = () => {
            const now = Date.now();
            const stop = picnicStopAt(now, GetConfigurationValue<string>('picnic.show.home.city', ''));

            if (!stop || stop.start <= now || stop.start === remindedRef.current) return;

            remindedRef.current = stop.start;
            showSingleBubble?.(stop.city, NotificationBubbleType.PICNIC, null, `navigator/goto/${roomId}`);
        };

        look();

        const timer = window.setInterval(look, LOOK_EVERY_MS);

        return () => window.clearInterval(timer);
    }, [showSingleBubble]);
};
