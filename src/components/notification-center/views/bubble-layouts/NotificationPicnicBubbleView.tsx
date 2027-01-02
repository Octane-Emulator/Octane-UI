import { type FC, useEffect, useState } from 'react';
import { localizeWithFallback, type NotificationBubbleItem, OpenUrl } from '../../../../api';
import { LayoutNotificationBubbleView, type LayoutNotificationBubbleViewProps } from '../../../../common';
import { NativeTextTree } from '../../../../common/native-text/NativeTextTree';
import { useRoom } from '../../../../hooks/rooms/useRoom';
import { findPicnicStop, PICNIC_REMINDER_MS } from '../../../room/widgets/picnic-show/picnicStops';

export interface NotificationPicnicBubbleViewProps extends LayoutNotificationBubbleViewProps {
    item: NotificationBubbleItem;
}

/** The duck of the official picnic notification, one letter a pixel: h crown, l light, e eye, b beak, y and o body. */
const DUCK = ['     hh', '    llll', '    llle', '    llllbb', 'h   llll', 'hyyhhlll', ' yyyyyyy', ' yyyyyyy', '  ooooo'];
const DUCK_COLORS: Record<string, string> = { h: '#fff3c6', l: '#ffdc40', e: '#0b1026', b: '#ff7236', y: '#ffc824', o: '#ed8624' };

const Duck: FC = () => (
    <svg aria-hidden="true" className="octane-picnic-notification__duck" shapeRendering="crispEdges" viewBox="0 0 10 9">
        {DUCK.flatMap((row, y) =>
            [...row].map((pixel, x) =>
                DUCK_COLORS[pixel] ? (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a pixel is its place in the picture.
                    <rect key={`${x}-${y}`} fill={DUCK_COLORS[pixel]} height="1" width="1" x={x} y={y} />
                ) : null
            )
        )}
    </svg>
);

const clock = (ms: number) => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));

    return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
};

/** "Sydney 04:59 Visit": the next New Year in the picnic room, counting down; without the link for who is there. */
export const NotificationPicnicBubbleView: FC<NotificationPicnicBubbleViewProps> = ({ item, onClose, ...rest }) => {
    const { roomSession = null } = useRoom('roomSession');
    const [start] = useState(() => findPicnicStop(item.message, Date.now())?.start ?? 0);
    const [left, setLeft] = useState(() => start - Date.now());
    const isThere = item.linkUrl === `navigator/goto/${roomSession?.roomId}`;

    useEffect(() => {
        const timer = window.setInterval(() => setLeft(start - Date.now()), 1000);

        return () => window.clearInterval(timer);
    }, [start]);

    // The show has started: the reminder has nothing left to count.
    useEffect(() => {
        if (left <= 0) onClose?.();
    }, [left, onClose]);

    return (
        <NativeTextTree>
            <LayoutNotificationBubbleView
                classNames={['octane-picnic-notification']}
                timeoutMs={PICNIC_REMINDER_MS}
                onClick={() => !isThere && OpenUrl(item.linkUrl)}
                onClose={onClose}
                {...rest}
            >
                <Duck />
                <span>{item.message}</span>
                <span className="octane-picnic-notification__time">{clock(left)}</span>
                {!isThere && <span className="octane-picnic-notification__visit">{localizeWithFallback('wiredlink.visit_room', 'Visit')}</span>}
            </LayoutNotificationBubbleView>
        </NativeTextTree>
    );
};
