import * as WishlistsRepository from '../../../src/modules/wishlists/wishlists.repository';
import * as WishlistsService from '../../../src/modules/wishlists/wishlists.service';
import { Wishlist, WishlistInsert } from '../../../src/modules/wishlists/wishlists.types';



const USER_ID = 42;
const WISHLIST_ID = 7;

const CHRISTMAS_INSERT: WishlistInsert = {
    wishlist_name: null,
    occasion_type: 'christmas',
    occasion_year: 2026,
    occasion_date: '2026-12-24',
};

const HOUSEWARMING_INSERT: WishlistInsert = {
    wishlist_name: "Crémaillère de l'appartement",
    occasion_type: 'housewarming',
    occasion_year: 2026,
    occasion_date: '2026-06-13',
};

/**
 * Builds a wishlist as the database returns it.
 * @param wishlist The fields of the wishlist.
 * @returns The row of the wishlist, not shared.
 */
function toRow(wishlist: WishlistInsert): Wishlist {
    return {
        id: WISHLIST_ID,
        ...wishlist,
        share_token: null,
        share_expires_on: null,
        user_id: USER_ID,
        created_at: new Date('2026-11-01T10:00:00.000Z'),
        updated_at: new Date('2026-11-01T10:00:00.000Z'),
    };
}



/**
 * Wishlists service tests
 */
describe('Wishlists service tests', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Gives Christmas its date, computed from the year', async () => {
        jest.spyOn(WishlistsRepository, 'selectWishlists').mockResolvedValue([toRow({ ...CHRISTMAS_INSERT, occasion_date: null })]);

        const [wishlist] = await WishlistsService.selectWishlists(USER_ID);

        expect(wishlist.occasion_date).toBe('2026-12-25');
    });


    it('Keeps the date chosen by the user for the other occasions, and none for the whole year', async () => {
        const allYear: WishlistInsert = { wishlist_name: null, occasion_type: null, occasion_year: null, occasion_date: null };
        jest.spyOn(WishlistsRepository, 'selectWishlists').mockResolvedValue([toRow(HOUSEWARMING_INSERT), toRow(allYear)]);

        const [housewarming, wholeYear] = await WishlistsService.selectWishlists(USER_ID);

        expect(housewarming.occasion_date).toBe('2026-06-13');
        expect(wholeYear.occasion_date).toBeNull();
    });


    it('Stores no date for an occasion of the calendar, and the chosen one for the others', async () => {
        jest.spyOn(WishlistsRepository, 'countWishlists').mockResolvedValue(0);
        const insertMock = jest.spyOn(WishlistsRepository, 'insertWishlist').mockResolvedValue(WISHLIST_ID);
        jest.spyOn(WishlistsRepository, 'selectWishlist').mockResolvedValue(toRow(HOUSEWARMING_INSERT));

        await WishlistsService.insertWishlist(USER_ID, CHRISTMAS_INSERT);
        await WishlistsService.insertWishlist(USER_ID, HOUSEWARMING_INSERT);

        expect(insertMock).toHaveBeenNthCalledWith(1, USER_ID, { ...CHRISTMAS_INSERT, occasion_date: null });
        expect(insertMock).toHaveBeenNthCalledWith(2, USER_ID, HOUSEWARMING_INSERT);
    });


    it('Refuses a new wishlist with 403 once the user has reached the limit', async () => {
        jest.spyOn(WishlistsRepository, 'countWishlists').mockResolvedValue(WishlistsService.MAX_WISHLISTS_PER_USER);
        const insertMock = jest.spyOn(WishlistsRepository, 'insertWishlist');

        await expect(WishlistsService.insertWishlist(USER_ID, CHRISTMAS_INSERT)).rejects.toMatchObject({ httpStatus: 403 });
        expect(insertMock).not.toHaveBeenCalled();
    });


    it('Answers the deleted wishlist, as it was before its deletion', async () => {
        jest.spyOn(WishlistsRepository, 'selectWishlist').mockResolvedValue(toRow(HOUSEWARMING_INSERT));
        const deleteMock = jest.spyOn(WishlistsRepository, 'deleteWishlist').mockResolvedValue();

        await expect(WishlistsService.deleteWishlist(USER_ID, WISHLIST_ID)).resolves.toMatchObject({ id: WISHLIST_ID });
        expect(deleteMock).toHaveBeenCalledWith(USER_ID, WISHLIST_ID);
    });


    it('Never sends a reservation to the owner, even if the database returned one', async () => {
        jest.spyOn(WishlistsRepository, 'selectWishlists').mockResolvedValue([
            { ...toRow(HOUSEWARMING_INSERT), reserved_by: 'Mamie' } as Wishlist,
        ]);

        const [wishlist] = await WishlistsService.selectWishlists(USER_ID);

        expect(wishlist).not.toHaveProperty('reserved_by');
    });
});
