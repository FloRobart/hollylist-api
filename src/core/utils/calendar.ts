/*
 * Days of the calendar, written "YYYY-MM-DD" like the DATE columns of PostgreSQL, without time nor time zone.
 * Such texts are in the same order alphabetically and chronologically: they can be compared directly.
 * The computations go through dates in UTC, where every day lasts 24 hours.
 */



const ONE_DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;



/*=======*/
/* TODAY */
/*=======*/
/**
 * Gives the day and the hour in a time zone: the day of the users is not always the one of the server.
 * @param timeZone The name of the time zone, such as "Europe/Paris"
 * @param now The current time
 * @returns The day, and the hour from 0 to 23
 */
export function getLocalTime(timeZone: string, now: Date = new Date()): { date: string, hour: number } {
    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    });
    const parts = Object.fromEntries(formatter.formatToParts(now).map((part) => [part.type, part.value]));

    return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/**
 * Gives the day in a time zone.
 * @param timeZone The name of the time zone, such as "Europe/Paris"
 * @param now The current time
 * @returns The day
 */
export function getToday(timeZone: string, now: Date = new Date()): string {
    return getLocalTime(timeZone, now).date;
}



/*============*/
/* ARITHMETIC */
/*============*/
/**
 * Builds a day of the calendar.
 * A day after the end of the month gives the last day of the month: the 29th of February becomes
 * the 28th in a common year.
 * @param year The year
 * @param month The month, from 1 to 12
 * @param day The day of the month, from 1 to 31
 * @returns The day
 */
export function toCalendarDate(year: number, month: number, day: number): string {
    const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return toText(new Date(Date.UTC(year, month - 1, Math.min(day, lastDayOfMonth))));
}

/**
 * Reads the year of a day.
 * @param date The day
 * @returns The year
 */
export function getYear(date: string): number {
    return Number(date.slice(0, 4));
}

/**
 * Moves a day to another year.
 * @param date The day
 * @param year The other year
 * @returns The same day and month in the other year
 */
export function moveToYear(date: string, year: number): string {
    const [, month, day] = date.split('-').map(Number);

    return toCalendarDate(year, month, day);
}

/**
 * Adds days to a day.
 * @param date The day
 * @param days The number of days to add, negative to go back in time
 * @returns The resulting day
 */
export function addDays(date: string, days: number): string {
    return toText(new Date(toTime(date) + days * ONE_DAY_IN_MILLISECONDS));
}

/**
 * Adds months to a day, which stays in the right month: one month before the 31st of March is the last day of February.
 * @param date The day
 * @param months The number of months to add, negative to go back in time
 * @returns The resulting day
 */
export function addMonths(date: string, months: number): string {
    const [year, month, day] = date.split('-').map(Number);
    const firstDayOfMonth = new Date(Date.UTC(year, month - 1 + months, 1));

    return toCalendarDate(firstDayOfMonth.getUTCFullYear(), firstDayOfMonth.getUTCMonth() + 1, day);
}

/**
 * Counts the days from a day to another one.
 * @param from The first day
 * @param to The second day
 * @returns The number of days, negative if the second day is before the first one
 */
export function getDaysBetween(from: string, to: string): number {
    return (toTime(to) - toTime(from)) / ONE_DAY_IN_MILLISECONDS;
}



/*=======*/
/* WEEKS */
/*=======*/
/**
 * Finds a Sunday of a month from its rank.
 * @param year The year
 * @param month The month, from 1 to 12
 * @param rank The rank of the Sunday in the month: 1 for the first one
 * @returns The day
 */
export function getSundayOfMonth(year: number, month: number, rank: number): string {
    const firstDayOfMonth = toCalendarDate(year, month, 1);
    const daysBeforeFirstSunday = (DAYS_PER_WEEK - getWeekday(firstDayOfMonth)) % DAYS_PER_WEEK;

    return addDays(firstDayOfMonth, daysBeforeFirstSunday + (rank - 1) * DAYS_PER_WEEK);
}

/**
 * Finds the last Sunday of a month.
 * @param year The year
 * @param month The month, from 1 to 12
 * @returns The day
 */
export function getLastSundayOfMonth(year: number, month: number): string {
    const lastDayOfMonth = toCalendarDate(year, month, 31);

    return addDays(lastDayOfMonth, -getWeekday(lastDayOfMonth));
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Converts a day into the time of its midnight in UTC.
 * @param date The day
 * @returns The time, in milliseconds
 */
function toTime(date: string): number {
    return Date.parse(`${date}T00:00:00Z`);
}

/**
 * Writes a date as a day of the calendar.
 * @param date The date, at midnight in UTC
 * @returns The day
 */
function toText(date: Date): string {
    return date.toISOString().slice(0, 10);
}

/**
 * Gives the weekday of a day.
 * @param date The day
 * @returns The weekday, from 0 for Sunday to 6 for Saturday
 */
function getWeekday(date: string): number {
    return new Date(toTime(date)).getUTCDay();
}
