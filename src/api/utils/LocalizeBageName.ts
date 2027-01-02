import { GetLocalizationManager } from '@octane/renderer';
import { isCustomBadgeCode } from '../badges/CustomBadgeApi';

export const LocalizeBadgeName = (key: string) => {
    let badgeName = GetLocalizationManager().getBadgeName(key);

    if (!badgeName?.length) badgeName = isCustomBadgeCode(key) ? key : `badge_name_${key}`;

    return badgeName;
};
