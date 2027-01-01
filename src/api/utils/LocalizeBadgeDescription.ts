import { GetLocalizationManager } from '@octane/renderer';
import { isCustomBadgeCode } from '../badges/CustomBadgeApi';

export const LocalizeBadgeDescription = (key: string) => {
    let badgeDesc = GetLocalizationManager().getBadgeDesc(key);

    // Somebody who draws a badge need not say anything about it.
    if (!badgeDesc?.length && isCustomBadgeCode(key)) return '';

    if (!badgeDesc?.length) badgeDesc = `badge_desc_${key}`;

    return badgeDesc;
};
