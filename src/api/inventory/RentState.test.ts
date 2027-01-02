import { describe, expect, it, vi } from 'vitest';
import type { GroupItem } from './GroupItem';
import { getRentState } from './RentState';

vi.mock('../octane/GetConfigurationValue', () => ({ GetConfigurationValue: (_key: string, fallback: unknown) => fallback }));

const DAY = 86400;
const group = (item?: object) => ({ items: item ? [item] : [] }) as unknown as GroupItem;

describe('rent clock of an inventory tile (AIR GroupItem rent_state)', () => {
    it('is only there for rented furni', () => {
        expect(getRentState(group())).toBeNull();
        expect(getRentState(group({ rentable: false, hasRentPeriodStarted: true, secondsToExpiration: 1 }))).toBeNull();
    });

    it('tells a rent that has not started, runs, or ends within two days', () => {
        expect(getRentState(group({ rentable: true, hasRentPeriodStarted: false, secondsToExpiration: DAY }))).toBe('not-started');
        expect(getRentState(group({ rentable: true, hasRentPeriodStarted: true, secondsToExpiration: 3 * DAY }))).toBe('started');
        expect(getRentState(group({ rentable: true, hasRentPeriodStarted: true, secondsToExpiration: DAY }))).toBe('ending');
    });
});
