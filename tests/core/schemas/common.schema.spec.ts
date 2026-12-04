import {
    CalendarDateSchema,
    databaseIdListSchema,
    IdParamsSchema,
    nullableTextSchema,
    textListSchema,
} from '../../../src/core/schemas/common.schema';



/**
 * Schema of the identifier in the URL
 */
describe('Id parameters schema tests', () => {
    it('Converts the identifier of the URL into a number', () => {
        expect(IdParamsSchema.parse({ id: '12' })).toEqual({ id: 12 });
        expect(IdParamsSchema.parse({ id: ' 7 ' })).toEqual({ id: 7 });
    });


    it('Refuses anything else than a positive integer written with digits', () => {
        const invalidIds = ['0', '-1', '1.5', '1e3', '0x10', 'abc', '', '2147483648'];

        for (const id of invalidIds) {
            expect(IdParamsSchema.safeParse({ id }).success).toBe(false);
        }
    });
});



/**
 * Schema of an optional text
 */
describe('Nullable text schema tests', () => {
    const TextSchema = nullableTextSchema(10);


    it('Stores a missing, empty or blank text as null', () => {
        expect(TextSchema.parse(undefined)).toBeNull();
        expect(TextSchema.parse(null)).toBeNull();
        expect(TextSchema.parse('')).toBeNull();
        expect(TextSchema.parse('   ')).toBeNull();
    });


    it('Trims the text', () => {
        expect(TextSchema.parse('  Martin  ')).toBe('Martin');
    });


    it('Refuses a text longer than the limit, once trimmed', () => {
        expect(TextSchema.parse('  1234567890  ')).toBe('1234567890');
        expect(TextSchema.safeParse('12345678901').success).toBe(false);
    });


    it('Refuses what is not a text', () => {
        expect(TextSchema.safeParse(42).success).toBe(false);
    });
});



/**
 * Schema of a day of the calendar
 */
describe('Calendar date schema tests', () => {
    it('Accepts the days of the years the application handles', () => {
        for (const date of ['1900-01-01', '2028-02-29', '2200-12-31']) {
            expect(CalendarDateSchema.parse(date)).toBe(date);
        }
    });


    it('Refuses the other ones', () => {
        for (const date of ['1899-12-31', '2201-01-01', '2026-02-29', '2026-12-25T00:00:00Z', '25/12/2026', '', null]) {
            expect(CalendarDateSchema.safeParse(date).success).toBe(false);
        }
    });
});



/**
 * Schemas of the lists
 */
describe('List schemas tests', () => {
    it('Keeps each text once, trimmed', () => {
        expect(textListSchema(3, 10).parse([' Vélo', 'Vélo ', 'Cuisine'])).toEqual(['Vélo', 'Cuisine']);
    });


    it('Refuses a list of texts that is too long, or with an invalid text', () => {
        for (const texts of [['a', 'b', 'c', 'd'], ['12345678901'], [''], [1], 'Vélo', null]) {
            expect(textListSchema(3, 10).safeParse(texts).success).toBe(false);
        }
    });


    it('Keeps each identifier once', () => {
        expect(databaseIdListSchema(3).parse([2, 1, 2])).toEqual([2, 1]);
    });


    it('Refuses a list of identifiers that is too long, or with an invalid identifier', () => {
        for (const ids of [[1, 2, 3, 4], [0], ['1'], null]) {
            expect(databaseIdListSchema(3).safeParse(ids).success).toBe(false);
        }
    });
});
