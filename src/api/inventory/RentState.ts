import { GetConfigurationValue } from '../octane/GetConfigurationValue';
import type { GroupItem } from './GroupItem';

export type RentState = 'not-started' | 'started' | 'ending';

const DEFAULT_WARNING_SECONDS = 172800;

/** The clock on a rented furni tile (AIR GroupItem rent_state): not placed yet, running, or about to run out. */
export const getRentState = (groupItem: GroupItem): RentState | null => {
    const item = groupItem?.items?.[0];

    if (!item?.rentable) return null;
    if (!item.hasRentPeriodStarted) return 'not-started';

    return item.secondsToExpiration < GetConfigurationValue<number>('purchase.rent.warning_duration_seconds', DEFAULT_WARNING_SECONDS) ? 'ending' : 'started';
};
