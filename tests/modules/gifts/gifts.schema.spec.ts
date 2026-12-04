import { GiftsInsertSchema, GiftsSchema, GiftsUpdateSchema } from '../../../src/modules/gifts/gifts.schema';



const VALID_GIFT_INSERT = {
    gift_name: 'Puzzle',
    gift_description: '1000 pièces',
    gift_year: 2026,
    price: 24.99,
    link: 'https://example.com/puzzle',
    is_purchased: true,
    purchase_date: '2026-12-02',
    people_id: 3,
    event_id: 7,
};



/**
 * Schema of a gift sent by the client
 */
describe('Gifts insert schema tests', () => {
    it('Accepts a complete gift', () => {
        expect(GiftsInsertSchema.parse(VALID_GIFT_INSERT)).toEqual(VALID_GIFT_INSERT);
    });


    it('Only requires the name and the person: the gift is then an idea, without date', () => {
        expect(GiftsInsertSchema.parse({ gift_name: 'Puzzle', people_id: 3 })).toEqual({
            gift_name: 'Puzzle',
            gift_description: null,
            gift_year: null,
            price: 0,
            link: null,
            is_purchased: false,
            purchase_date: null,
            people_id: 3,
            event_id: null,
        });
    });


    it('Accepts a purchase date in the future: the purchase is planned', () => {
        const gift = GiftsInsertSchema.parse({ ...VALID_GIFT_INSERT, is_purchased: false, purchase_date: '2199-01-01' });

        expect(gift.purchase_date).toBe('2199-01-01');
    });


    it('Stores the empty texts as null', () => {
        const gift = GiftsInsertSchema.parse({ ...VALID_GIFT_INSERT, gift_description: '', link: '  ' });

        expect(gift.gift_description).toBeNull();
        expect(gift.link).toBeNull();
    });


    it('Ignores the user sent by the client', () => {
        const gift = GiftsInsertSchema.parse({ ...VALID_GIFT_INSERT, user_id: 1 });

        expect(gift).not.toHaveProperty('user_id');
    });


    it('Refuses an invalid gift', () => {
        const invalidGifts = [
            { ...VALID_GIFT_INSERT, gift_name: ' ' },
            { ...VALID_GIFT_INSERT, gift_name: 'a'.repeat(256) },
            { ...VALID_GIFT_INSERT, gift_description: 'a'.repeat(2001) },
            { ...VALID_GIFT_INSERT, gift_year: 1899 },
            { ...VALID_GIFT_INSERT, gift_year: 2026.5 },
            { ...VALID_GIFT_INSERT, gift_year: '2026' },
            { ...VALID_GIFT_INSERT, price: -1 },
            { ...VALID_GIFT_INSERT, price: 10_000_000_000 },
            { ...VALID_GIFT_INSERT, price: '24.99' },
            { ...VALID_GIFT_INSERT, link: 'a'.repeat(2049) },
            { ...VALID_GIFT_INSERT, is_purchased: 'true' },
            { ...VALID_GIFT_INSERT, purchase_date: '2026-02-30' },
            { ...VALID_GIFT_INSERT, purchase_date: '2201-01-01' },
            { ...VALID_GIFT_INSERT, event_id: 0 },
            { ...VALID_GIFT_INSERT, people_id: 0 },
            { ...VALID_GIFT_INSERT, people_id: undefined },
        ];

        for (const gift of invalidGifts) {
            expect(GiftsInsertSchema.safeParse(gift).success).toBe(false);
        }
    });
});



/**
 * Schema of a gift sent by the client, to replace an existing one
 */
describe('Gifts update schema tests', () => {
    it('Accepts a complete gift', () => {
        expect(GiftsUpdateSchema.parse(VALID_GIFT_INSERT)).toEqual(VALID_GIFT_INSERT);
    });


    it('Refuses a gift without a field that a former version of the application does not know', () => {
        for (const field of ['is_purchased', 'purchase_date', 'event_id']) {
            expect(GiftsUpdateSchema.safeParse({ ...VALID_GIFT_INSERT, [field]: undefined }).success).toBe(false);
        }
    });
});



/**
 * Schema of a gift read from the database
 */
describe('Gifts schema tests', () => {
    it('Accepts a row of the database', () => {
        const row = {
            id: 1,
            ...VALID_GIFT_INSERT,
            user_id: 42,
            created_at: new Date(),
            updated_at: new Date(),
        };

        expect(GiftsSchema.parse(row)).toEqual(row);
    });
});
