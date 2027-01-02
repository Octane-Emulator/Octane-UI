import { OctaneSoundEvent } from '@octane/renderer';
import { DispatchMainEvent } from '../events';

let canPlaySound = false;

export const PlaySound = (sampleCode: string) => {
    if (!canPlaySound) return;

    DispatchMainEvent(new OctaneSoundEvent(OctaneSoundEvent.PLAY_SOUND, sampleCode));
};

// Capture: a window that keeps its clicks to itself would keep the sounds off.
const eventTypes = ['pointerdown', 'click', 'keydown'];

const startListening = () => {
    const stopListening = () =>
        eventTypes.forEach((type) => {
            window.removeEventListener(type, onEvent, true);
        });

    const onEvent = () => {
        canPlaySound = true;
        stopListening();
    };

    eventTypes.forEach((type) => {
        window.addEventListener(type, onEvent, true);
    });
};

startListening();
