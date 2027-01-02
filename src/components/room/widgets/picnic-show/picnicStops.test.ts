import { describe, expect, it } from 'vitest';
import { findPicnicStop, PICNIC_REMINDER_MS, PICNIC_SHOW_MS, picnicStopAt } from './picnicStops';

const MINUTE = 60_000;

describe('the cities of the New Year picnic', () => {
    it('starts half a minute before midnight in each city, in the order of midnight', () => {
        const sydneyMidnight = Date.UTC(2027, 11, 31, 13);

        expect(picnicStopAt(sydneyMidnight - 30_000)).toMatchObject({ city: 'Sydney', year: 2028, start: sydneyMidnight - 30_000, australia: true });
        expect(picnicStopAt(Date.UTC(2028, 0, 1) - 30_000)?.city).toBe('London');
        expect(picnicStopAt(Date.UTC(2028, 0, 1, 12) - 30_000)).toMatchObject({ city: 'Baker Island', year: 2028 });
    });

    it('announces a show five minutes ahead and is silent before and after', () => {
        const { start } = picnicStopAt(Date.UTC(2027, 11, 31, 10) - 30_000);

        expect(picnicStopAt(start - PICNIC_REMINDER_MS)?.city).toBe('Kiritimati');
        expect(picnicStopAt(start - PICNIC_REMINDER_MS - 1)).toBeNull();
        expect(picnicStopAt(start + PICNIC_SHOW_MS - 1)?.city).toBe('Kiritimati');
        expect(picnicStopAt(start + PICNIC_SHOW_MS)).toBeNull();
        expect(picnicStopAt(Date.UTC(2027, 5, 1))).toBeNull();
        expect(picnicStopAt(Date.UTC(2028, 0, 1, 12, 5))).toBeNull();
    });

    it('takes the city of the hotel in the place of Paris, and no other', () => {
        const parisMidnight = Date.UTC(2027, 11, 31, 23);

        expect(picnicStopAt(parisMidnight, 'amsterdam')?.city).toBe('Amsterdam');
        expect(picnicStopAt(parisMidnight, 'London')?.city).toBe('Paris');
        expect(picnicStopAt(parisMidnight + 60 * MINUTE, 'amsterdam')?.city).toBe('London');
    });

    it('finds a city by name for the preview, for the new year nearest by', () => {
        expect(findPicnicStop('new york', Date.UTC(2028, 0, 1, 3))).toMatchObject({ city: 'New York', year: 2028 });
        expect(findPicnicStop('', Date.UTC(2028, 0, 2))).toMatchObject({ city: 'Sydney', year: 2029 });
        expect(findPicnicStop('atlantis', 0)).toBeNull();
    });
});
