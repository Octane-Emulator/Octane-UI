import type { FC } from 'react';
import { LocalizeText } from '../../api';
import { BaseButton } from '../../common/BaseButton';
import { NativeTextTree } from '../../common/native-text/NativeTextTree';
import { Hint } from '../../common/Tooltip';
import type { DisplaySoundboardSound } from '../../hooks/soundboard/soundboardPresentation';
import { formatSoundboardSeconds } from '../../hooks/soundboard/soundboardUi.helpers';
import { SOUNDBOARD_TONE_CLASSES } from './SoundboardPadView';

interface SoundboardShelfViewProps {
    label: string;
    sounds: DisplaySoundboardSound[];
    disabled: boolean;
    playingSoundId?: number | null;
    /** Seconds left per pad held by its own cooldown, by sound id. */
    padCooldowns?: Readonly<Record<number, number>>;
    onPlay: (sound: DisplaySoundboardSound) => void;
}

/** A short row of round buttons above the list: the pads a player reaches for most. */
export const SoundboardShelfView: FC<SoundboardShelfViewProps> = ({ label, sounds, disabled, playingSoundId = null, padCooldowns = {}, onPlay }) => (
    <NativeTextTree>
        <div className="soundboard-shelf" data-testid="soundboard-shelf">
            <span className="soundboard-shelf__label">{label}</span>
            <div className="soundboard-shelf__row">
                {sounds.map((sound) => {
                    const heldSeconds = padCooldowns[sound.id] ?? 0;
                    const held = heldSeconds > 0;
                    const locked = disabled || held;
                    const time = held ? formatSoundboardSeconds(heldSeconds) : '';

                    return (
                        <Hint key={sound.id} content={sound.name}>
                            <BaseButton
                                type="button"
                                aria-label={held ? `${sound.name}, ${LocalizeText('soundboard.pad.held', ['time'], [time])}` : sound.name}
                                aria-disabled={locked}
                                data-held={held || undefined}
                                data-playing={sound.id === playingSoundId || undefined}
                                onClick={() => !locked && onPlay(sound)}
                                className={`soundboard-shelf__button ${SOUNDBOARD_TONE_CLASSES[sound.tone]}`}
                            >
                                {held ? time : '♪'}
                            </BaseButton>
                        </Hint>
                    );
                })}
            </div>
        </div>
    </NativeTextTree>
);
