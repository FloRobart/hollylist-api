import * as FrenchCelebrations from '../../../src/core/utils/french_celebrations';



/**
 * French celebrations tests: the expected dates come from official calendars
 */
describe('French celebrations tests', () => {
    it('Knows the fixed celebrations', () => {
        expect(FrenchCelebrations.getChristmas(2026)).toBe('2026-12-25');
        expect(FrenchCelebrations.getValentinesDay(2027)).toBe('2027-02-14');
    });


    it('Finds Easter, from its earliest to its latest date', () => {
        expect(FrenchCelebrations.getEasterSunday(1818)).toBe('1818-03-22');
        expect(FrenchCelebrations.getEasterSunday(2024)).toBe('2024-03-31');
        expect(FrenchCelebrations.getEasterSunday(2025)).toBe('2025-04-20');
        expect(FrenchCelebrations.getEasterSunday(2026)).toBe('2026-04-05');
        expect(FrenchCelebrations.getEasterSunday(2027)).toBe('2027-03-28');
        expect(FrenchCelebrations.getEasterSunday(2038)).toBe('2038-04-25');
    });


    it('Finds Mothers\' Day: the last Sunday of May', () => {
        expect(FrenchCelebrations.getMothersDay(2024)).toBe('2024-05-26');
        expect(FrenchCelebrations.getMothersDay(2025)).toBe('2025-05-25');
        expect(FrenchCelebrations.getMothersDay(2026)).toBe('2026-05-31');
    });


    it('Moves Mothers\' Day to the first Sunday of June when the last Sunday of May is Pentecost', () => {
        expect(FrenchCelebrations.getMothersDay(2020)).toBe('2020-06-07');
        expect(FrenchCelebrations.getMothersDay(2023)).toBe('2023-06-04');
    });


    it('Finds Fathers\' Day and the days of the grandparents', () => {
        expect(FrenchCelebrations.getFathersDay(2025)).toBe('2025-06-15');
        expect(FrenchCelebrations.getFathersDay(2026)).toBe('2026-06-21');
        expect(FrenchCelebrations.getGrandmothersDay(2026)).toBe('2026-03-01');
        expect(FrenchCelebrations.getGrandfathersDay(2026)).toBe('2026-10-04');
    });
});
