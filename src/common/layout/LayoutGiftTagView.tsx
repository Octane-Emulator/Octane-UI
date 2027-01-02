import type { FC } from 'react';
import { GetConfigurationValue, LocalizeText } from '../../api';
import { localizeWithFallback } from '../../api/utils/localizeWithFallback';
import blankCardImage from '../../assets/images/catalog/air/gift/gift-card-blank.png';
import staffCardImage from '../../assets/images/catalog/air/gift/gift-card-staff.png';
import incognitoImage from '../../assets/images/catalog/air/gift/incognito.png';
import staffIconImage from '../../assets/images/catalog/air/gift/staff-icon.png';
import staffStarImage from '../../assets/images/catalog/air/gift/staff-star.png';
import { BaseButton } from '../BaseButton';
import { Hint } from '../Tooltip';
import { LayoutAvatarImageView } from './LayoutAvatarImageView';

interface LayoutGiftTagViewProps {
    figure?: string;
    userName?: string;
    message?: string;
    /** A gift of the staff: the orange card with the staff star on it. */
    staff?: boolean;
    /** Makes the picture and the name of the sender a button (AIR opens the profile). */
    onSenderClick?: (() => void) | null;
}

const configuredCard = () => {
    const name = GetConfigurationValue<string>('catalog.gift_wrapping_new.gift_card', '');

    return name ? `${GetConfigurationValue<string>('image.library.url', '')}Giftcards/${name}.png` : blankCardImage;
};

/** The card on a gift (AIR packagecard_new gift_card_container, 306 x 149): who sent it at the left, the message at the right. */
export const LayoutGiftTagView: FC<LayoutGiftTagViewProps> = (props) => {
    const { figure = null, userName = null, message = null, staff = false, onSenderClick = null } = props;
    const senderHint = localizeWithFallback('widget.furni.present.sender.profile_tooltip', 'View profile');
    const from = LocalizeText('catalog.gift_wrapping_new.message_from', ['name'], [userName]);
    // A staff gift without a name shows the staff star alone.
    const face = figure ? (
        <LayoutAvatarImageView headOnly nativeCroppedHead classNames={['octane-gift-card__head']} direction={2} figure={figure} />
    ) : (
        !staff && !userName && <img alt="" draggable={false} src={incognitoImage} />
    );

    return (
        <div className="octane-gift-card">
            <img alt="" className="octane-gift-card__image" draggable={false} src={staff ? staffCardImage : configuredCard()} />
            <div className="octane-gift-card__sender">
                {staff && (
                    <span className="octane-gift-card__staff">
                        <img alt="" draggable={false} src={staffStarImage} />
                        <img alt="" draggable={false} src={staffIconImage} />
                    </span>
                )}
                {figure && onSenderClick ? (
                    <Hint content={senderHint}>
                        <BaseButton aria-label={senderHint} className="cursor-pointer" onClick={onSenderClick}>
                            {face}
                        </BaseButton>
                    </Hint>
                ) : (
                    face
                )}
            </div>
            <p className="octane-gift-card__message">{message}</p>
            {userName && onSenderClick && (
                <BaseButton className="octane-gift-card__from cursor-pointer" onClick={onSenderClick}>
                    {from}
                </BaseButton>
            )}
            {userName && !onSenderClick && <span className="octane-gift-card__from">{from}</span>}
        </div>
    );
};
