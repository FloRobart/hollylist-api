import * as Calendar from '../../../src/core/utils/calendar';



/**
 * Current day and hour in a time zone
 */
describe('Local time tests', () => {
    it('Gives the day and the hour of the time zone, not the ones of the server', () => {
        const now = new Date('2026-12-31T23:30:00Z');

        expect(Calendar.getLocalTime('Europe/Paris', now)).toEqual({ date: '2027-01-01', hour: 0 });
        expect(Calendar.getLocalTime('America/New_York', now)).toEqual({ date: '2026-12-31', hour: 18 });
        expect(Calendar.getToday('Europe/Paris', now)).toBe('2027-01-01');
    });


    it('Follows the summer time', () => {
        expect(Calendar.getLocalTime('Europe/Paris', new Date('2026-07-14T07:00:00Z')).hour).toBe(9);
        expect(Calendar.getLocalTime('Europe/Paris', new Date('2026-12-14T07:00:00Z')).hour).toBe(8);
    });
});



/**
 * Arithmetic on the days
 */
describe('Calendar arithmetic tests', () => {
    it('Keeps a day in its month', () => {
        expect(Calendar.toCalendarDate(2026, 12, 25)).toBe('2026-12-25');
        expect(Calendar.toCalendarDate(2026, 2, 29)).toBe('2026-02-28');
        expect(Calendar.toCalendarDate(2028, 2, 29)).toBe('2028-02-29');
    });


    it('Moves a day to another year', () => {
        expect(Calendar.moveToYear('1990-05-12', 2027)).toBe('2027-05-12');
        expect(Calendar.moveToYear('2000-02-29', 2027)).toBe('2027-02-28');
        expect(Calendar.getYear('1990-05-12')).toBe(1990);
    });


    it('Adds and removes days, across the months and the years', () => {
        expect(Calendar.addDays('2026-12-25', -7)).toBe('2026-12-18');
        expect(Calendar.addDays('2027-01-03', -7)).toBe('2026-12-27');
        expect(Calendar.addDays('2028-02-28', 1)).toBe('2028-02-29');
    });


    it('Adds and removes months, without leaving the right month', () => {
        expect(Calendar.addMonths('2026-12-25', -1)).toBe('2026-11-25');
        expect(Calendar.addMonths('2027-01-10', -1)).toBe('2026-12-10');
        expect(Calendar.addMonths('2027-03-31', -1)).toBe('2027-02-28');
        expect(Calendar.addMonths('2026-12-31', 2)).toBe('2027-02-28');
    });


    it('Counts the days between two days, even when the time changes in between', () => {
        expect(Calendar.getDaysBetween('2026-12-02', '2026-12-25')).toBe(23);
        expect(Calendar.getDaysBetween('2026-03-01', '2026-04-01')).toBe(31);
        expect(Calendar.getDaysBetween('2026-12-25', '2026-12-18')).toBe(-7);
    });
});



/**
 * Sundays of a month
 */
describe('Sundays tests', () => {
    it('Finds a Sunday from its rank', () => {
        expect(Calendar.getSundayOfMonth(2026, 3, 1)).toBe('2026-03-01');
        expect(Calendar.getSundayOfMonth(2026, 6, 3)).toBe('2026-06-21');
    });


    it('Finds the last Sunday, in a month of any length', () => {
        expect(Calendar.getLastSundayOfMonth(2026, 5)).toBe('2026-05-31');
        expect(Calendar.getLastSundayOfMonth(2027, 2)).toBe('2027-02-28');
        expect(Calendar.getLastSundayOfMonth(2027, 5)).toBe('2027-05-30');
    });
});
