import { type CSSProperties, type FC, useEffect, useRef, useState } from 'react';
import { localizeWithFallback } from '../../../../../../api';
import frankBlush from '../../../../../../assets/images/catalog/air/recycler/frank-blush.png';
import frankDontKnow from '../../../../../../assets/images/catalog/air/recycler/frank-dont-know.png';
import frankHeart from '../../../../../../assets/images/catalog/air/recycler/frank-heart.png';
import frankSad from '../../../../../../assets/images/catalog/air/recycler/frank-sad.png';
import { BaseButton } from '../../../../../../common/BaseButton';

interface Emotion {
    id: number;
    image: string;
    left: number;
    seconds: number;
}

/** How far an emotion rises: from 210 px in the panel to 50 px above it. */
const RISE = 260;

/** AIR recyclerWidget disabled_border: the recycler is closed, and a pat makes Frank blush or send a heart up. */
export const RecyclerClosedFrank: FC<{ statusText: string }> = ({ statusText }) => {
    const [emotions, setEmotions] = useState<Emotion[]>([]);
    const nextIdRef = useRef(0);
    const timersRef = useRef<number[]>([]);

    useEffect(() => {
        const timers = timersRef.current;

        return () => {
            for (const timer of timers) window.clearTimeout(timer);
        };
    }, []);

    const patFrank = () => {
        const emotion = {
            id: nextIdRef.current++,
            image: Math.random() < 0.5 ? frankBlush : frankHeart,
            left: 32 - 20 + Math.floor(Math.random() * 70),
            // AIR: 30 to 110 px a second.
            seconds: RISE / (30 + Math.random() * 80)
        };

        setEmotions((prevValue) => [...prevValue, emotion]);
        timersRef.current.push(window.setTimeout(() => setEmotions((prevValue) => prevValue.filter(({ id }) => id !== emotion.id)), emotion.seconds * 1000));
    };

    return (
        <div className="octane-catalog-air-recycler__closed">
            <div className="octane-catalog-air-recycler__bubble" role="status">
                <span>{localizeWithFallback('recycler.broken', statusText)}</span>
                <img alt="" draggable={false} src={frankSad} />
            </div>
            <img alt="" draggable={false} className="octane-catalog-air-recycler__frank" src={frankDontKnow} />
            {emotions.map(({ id, image, left, seconds }) => (
                <img
                    key={id}
                    alt=""
                    className="octane-catalog-air-recycler__emotion"
                    draggable={false}
                    src={image}
                    style={{ left, '--octane-frank-rise': `${seconds}s` } as CSSProperties}
                />
            ))}
            <BaseButton className="octane-catalog-air-recycler__pat habbo-btn-primary" type="button" onClick={patFrank}>
                {localizeWithFallback('recycler.pat_frank', 'Pat Frank')}
            </BaseButton>
        </div>
    );
};
