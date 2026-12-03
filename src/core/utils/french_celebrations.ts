import { addDays, getLastSundayOfMonth, getSundayOfMonth, toCalendarDate } from './calendar';



/* Pentecost is always 49 days after Easter */
const DAYS_FROM_EASTER_TO_PENTECOST = 49;



/**
 * Gives Christmas Day.
 * @param year The year
 * @returns The day
 */
export function getChristmas(year: number): string {
    return toCalendarDate(year, 12, 25);
}

/**
 * Gives Valentine's Day.
 * @param year The year
 * @returns The day
 */
export function getValentinesDay(year: number): string {
    return toCalendarDate(year, 2, 14);
}

/**
 * Gives Easter Sunday, with the anonymous Gregorian algorithm (Meeus, Jones, Butcher).
 * Its steps have no meaning by themselves, hence the names with a single letter: they are the ones of the algorithm.
 * @param year The year
 * @returns The day
 */
export function getEasterSunday(year: number): string {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);

    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;

    return toCalendarDate(year, month, day);
}

/**
 * Gives Grandmothers' Day: the first Sunday of March.
 * @param year The year
 * @returns The day
 */
export function getGrandmothersDay(year: number): string {
    return getSundayOfMonth(year, 3, 1);
}

/**
 * Gives Mothers' Day: the last Sunday of May, or the first Sunday of June when that day is Pentecost.
 * @param year The year
 * @returns The day
 */
export function getMothersDay(year: number): string {
    const lastSundayOfMay = getLastSundayOfMonth(year, 5);
    const pentecost = addDays(getEasterSunday(year), DAYS_FROM_EASTER_TO_PENTECOST);

    return lastSundayOfMay === pentecost ? getSundayOfMonth(year, 6, 1) : lastSundayOfMay;
}

/**
 * Gives Fathers' Day: the third Sunday of June.
 * @param year The year
 * @returns The day
 */
export function getFathersDay(year: number): string {
    return getSundayOfMonth(year, 6, 3);
}

/**
 * Gives Grandfathers' Day: the first Sunday of October.
 * @param year The year
 * @returns The day
 */
export function getGrandfathersDay(year: number): string {
    return getSundayOfMonth(year, 10, 1);
}
