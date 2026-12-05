import { Database } from '../../../src/core/models/Database.model';
import * as WishlistsRepository from '../../../src/modules/wishlists/wishlists.repository';
import { WishlistInsert } from '../../../src/modules/wishlists/wishlists.types';



const USER_ID = 42;
const WISHLIST_ID = 7;

const CHRISTMAS: WishlistInsert = {
    wishlist_name: null,
    occasion_type: 'christmas',
    occasion_year: 2027,
    occasion_date: null,
};



/**
 * Wishlists repository tests: a user only reaches its own wishlists.
 */
describe('Wishlists repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([{ id: WISHLIST_ID }]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Selects only the wishlists of the user, with their link', async () => {
        await WishlistsRepository.selectWishlists(USER_ID);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('LEFT JOIN wishlist_shares ON wishlist_shares.wishlist_id = wishlists.id');
        expect(query.text).toContain('WHERE wishlists.user_id = $1');
        expect(query.values).toEqual([USER_ID]);
    });


    it('Creates a wishlist for the user of the session', async () => {
        await expect(WishlistsRepository.insertWishlist(USER_ID, CHRISTMAS)).resolves.toBe(WISHLIST_ID);

        expect(executeMock).toHaveBeenCalledWith({
            text: expect.stringContaining('INSERT INTO wishlists'),
            values: [null, 'christmas', 2027, null, USER_ID],
        });
    });


    it('Deletes the reservations of the relatives only when the wishlist moves to another year', async () => {
        await WishlistsRepository.updateWishlist(USER_ID, WISHLIST_ID, CHRISTMAS);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('DELETE FROM wish_reservations');
        expect(query.text).toContain('previous.occasion_year IS NOT NULL');
        expect(query.text).toContain('previous.occasion_year IS DISTINCT FROM updated.occasion_year');
        expect(query.text).toContain('WHERE id = $6 AND user_id = $5');
        expect(query.values).toEqual([null, 'christmas', 2027, null, USER_ID, WISHLIST_ID]);
    });


    it('Reads, updates and deletes only a wishlist of the user, and answers 404 otherwise', async () => {
        executeMock.mockResolvedValue([]);

        await expect(WishlistsRepository.selectWishlist(USER_ID, WISHLIST_ID)).rejects.toMatchObject({ httpStatus: 404 });
        await expect(WishlistsRepository.updateWishlist(USER_ID, WISHLIST_ID, CHRISTMAS)).rejects.toMatchObject({ httpStatus: 404 });
        await expect(WishlistsRepository.deleteWishlist(USER_ID, WISHLIST_ID)).rejects.toMatchObject({ httpStatus: 404 });

        expect(executeMock.mock.calls[0][0].text).toContain('WHERE wishlists.id = $1 AND wishlists.user_id = $2');
        expect(executeMock.mock.calls[2][0]).toEqual({
            text: expect.stringContaining('WHERE id = $1 AND user_id = $2'),
            values: [WISHLIST_ID, USER_ID],
        });
    });
});
