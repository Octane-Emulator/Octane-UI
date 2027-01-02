/** The city landmarks the show can draw in lights. */
export type PicnicMotifName =
    | 'aurora'
    | 'ball'
    | 'bigBen'
    | 'bosphorus'
    | 'bridge'
    | 'canal'
    | 'cathedral'
    | 'clock'
    | 'colosseum'
    | 'flower'
    | 'gate'
    | 'island'
    | 'peak'
    | 'roo'
    | 'sail'
    | 'sol'
    | 'spire'
    | 'sugarloaf'
    | 'tower';

/** One show: the minute around midnight in a city. */
export interface PicnicStop {
    city: string;
    motif: PicnicMotifName;
    /** Green and gold fireworks, and "CRIKEY!" over the year. */
    australia: boolean;
    /** The year that begins. */
    year: number;
    /** When the show starts, half a minute before midnight there (milliseconds, UTC). */
    start: number;
}

export const PICNIC_SHOW_MS = 60_000;
export const PICNIC_SHORT_SHOW_MS = 40_000;
/** How long before a show its reminder appears. */
export const PICNIC_REMINDER_MS = 300_000;

/** Minutes ahead of UTC, city, landmark and whether it is in Australia: east to west, so in the order of midnight. */
const CITIES: [number, string, PicnicMotifName, boolean?][] = [
    [840, 'Kiritimati', 'island'],
    [825, 'Chatham', 'flower'],
    [780, 'Auckland', 'sail'],
    [720, 'Suva', 'island'],
    [660, 'Sydney', 'roo', true],
    [630, 'Adelaide', 'flower', true],
    [600, 'Brisbane', 'bridge', true],
    [570, 'Darwin', 'island', true],
    [540, 'Tokyo', 'peak'],
    [525, 'Eucla', 'roo', true],
    [480, 'Perth', 'sail', true],
    [420, 'Bangkok', 'bridge'],
    [390, 'Yangon', 'flower'],
    [360, 'Dhaka', 'sail'],
    [345, 'Kathmandu', 'peak'],
    [330, 'Mumbai', 'flower'],
    [300, 'Islamabad', 'peak'],
    [270, 'Kabul', 'flower'],
    [240, 'Dubai', 'spire'],
    [210, 'Tehran', 'peak'],
    [180, 'Istanbul', 'bosphorus'],
    [120, 'Helsinki', 'cathedral'],
    [60, 'Paris', 'tower'],
    [0, 'London', 'bigBen'],
    [-60, 'Praia', 'island'],
    [-120, 'Nuuk', 'aurora'],
    [-180, 'Rio', 'sugarloaf'],
    [-210, "St John's", 'clock'],
    [-240, 'San Juan', 'island'],
    [-300, 'New York', 'ball'],
    [-360, 'Mexico City', 'flower'],
    [-420, 'Denver', 'peak'],
    [-480, 'Los Angeles', 'island'],
    [-540, 'Anchorage', 'aurora'],
    [-570, 'Taiohae', 'flower'],
    [-600, 'Honolulu', 'island'],
    [-660, 'Pago Pago', 'island'],
    [-720, 'Baker Island', 'ball']
];

/** The cities that share their midnight with Paris: a hotel can take one of these in its place. */
const PARIS_TIME: [number, string, PicnicMotifName, boolean?][] = [
    [60, 'Berlin', 'gate'],
    [60, 'Madrid', 'sol'],
    [60, 'Rome', 'colosseum'],
    [60, 'Amsterdam', 'canal']
];

const HOUR_MS = 3_600_000;

const toStop = ([offset, city, motif, australia = false]: (typeof CITIES)[number], year: number): PicnicStop => ({
    city,
    motif,
    australia,
    year,
    start: Date.UTC(year, 0, 1) - offset * 60_000 - 30_000
});

/** The new year nearest ahead, or the one that is still beginning somewhere. */
const yearAround = (now: number) => {
    const year = new Date(now).getUTCFullYear();

    return now < Date.UTC(year, 0, 1) + 13 * HOUR_MS ? year : year + 1;
};

const sameCity = (city: string, name: string) => city.toLowerCase() === name.trim().toLowerCase();

/** The stop someone asks for by name (`:picnicshow new york`); Sydney without a name, null for an unknown city. */
export const findPicnicStop = (name: string, now: number): PicnicStop | null => {
    const entry = [...CITIES, ...PARIS_TIME].find(([, city]) => sameCity(city, name || 'Sydney'));

    return entry ? toStop(entry, yearAround(now)) : null;
};

/**
 * The show that is on, or else the next one within the reminder time; null the rest of the year. `homeCity` takes the
 * place of Paris when it shares that midnight (Berlin, Madrid, Rome or Amsterdam).
 */
export const picnicStopAt = (now: number, homeCity = ''): PicnicStop | null => {
    const year = yearAround(now);

    for (const entry of CITIES) {
        const stop = toStop(entry, year);

        if (now >= stop.start + PICNIC_SHOW_MS) continue;
        if (now < stop.start - PICNIC_REMINDER_MS) return null;

        const home = stop.city === 'Paris' ? PARIS_TIME.find(([, city]) => sameCity(city, homeCity)) : null;

        return home ? toStop(home, year) : stop;
    }

    return null;
};
