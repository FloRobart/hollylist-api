import { WishlistsInsertSchema } from '../../../src/modules/wishlists/wishlists.schema';



/**
 * Wishlists schema tests: what a client may send to create or update a wishlist.
 */
describe('Wishlists schema tests', () => {
    it('Accepts an empty wishlist, for the whole year', () => {
        expect(WishlistsInsertSchema.parse({})).toEqual({
            wishlist_name: null,
            occasion_type: null,
            occasion_year: null,
            occasion_date: null,
        });
    });


    it('Accepts an occasion with its year, and a date in this year', () => {
        expect(WishlistsInsertSchema.safeParse({ occasion_type: 'christmas', occasion_year: 2026 }).success).toBe(true);
        expect(WishlistsInsertSchema.safeParse({
            occasion_type: 'housewarming',
            occasion_year: 2026,
            occasion_date: '2026-06-13',
        }).success).toBe(true);
    });


    it('Refuses an occasion without year, and a year without occasion', () => {
        expect(WishlistsInsertSchema.safeParse({ occasion_type: 'christmas' }).success).toBe(false);
        expect(WishlistsInsertSchema.safeParse({ occasion_year: 2026 }).success).toBe(false);
    });


    it('Refuses a date in another year than the one of the occasion', () => {
        expect(WishlistsInsertSchema.safeParse({
            occasion_type: 'housewarming',
            occasion_year: 2026,
            occasion_date: '2027-01-10',
        }).success).toBe(false);
    });


    it('Refuses the occasion "other" without name, and an unknown occasion', () => {
        expect(WishlistsInsertSchema.safeParse({ occasion_type: 'other', occasion_year: 2026 }).success).toBe(false);
        expect(WishlistsInsertSchema.safeParse({ occasion_type: 'other', occasion_year: 2026, wishlist_name: 'Mon départ' }).success).toBe(true);
        expect(WishlistsInsertSchema.safeParse({ occasion_type: 'holidays', occasion_year: 2026 }).success).toBe(false);
    });
});
