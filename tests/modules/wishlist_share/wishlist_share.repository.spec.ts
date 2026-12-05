import { Database } from '../../../src/core/models/Database.model';
import * as WishlistShareRepository from '../../../src/modules/wishlist_share/wishlist_share.repository';



const USER_ID = 42;
const WISHLIST_ID = 7;
const SHARE_TOKEN = 'q3Xv9dK2pL0sT8wYbN4mZ1cR7eF6gH5jA2uI9oP3kQx';



/**
 * Wishlist share repository tests: a user only shares its own wishlists.
 */
describe('Wishlist share repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Creates a link only for a wishlist of the user, and answers 404 otherwise', async () => {
        await expect(WishlistShareRepository.upsertShare(USER_ID, WISHLIST_ID, SHARE_TOKEN, 'Floris', '2026-12-26'))
            .rejects.toMatchObject({ httpStatus: 404 });

        expect(executeMock).toHaveBeenCalledWith({
            text: expect.stringContaining('WHERE wishlists.id = $2 AND wishlists.user_id = $1'),
            values: [USER_ID, WISHLIST_ID, SHARE_TOKEN, 'Floris', '2026-12-26'],
        });
    });


    it('Replaces the former link of the wishlist, with its last day', async () => {
        executeMock.mockResolvedValue([{ wishlist_id: WISHLIST_ID, share_token: SHARE_TOKEN, expires_on: null }]);

        await WishlistShareRepository.upsertShare(USER_ID, WISHLIST_ID, SHARE_TOKEN, 'Floris', null);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('ON CONFLICT (wishlist_id) DO UPDATE');
        expect(query.text).toContain('expires_on = EXCLUDED.expires_on');
    });


    it('Changes the last day and stops sharing only a wishlist of the user, and answers 404 otherwise', async () => {
        await expect(WishlistShareRepository.updateExpiry(USER_ID, WISHLIST_ID, null)).rejects.toMatchObject({ httpStatus: 404 });
        await expect(WishlistShareRepository.deleteShare(USER_ID, WISHLIST_ID)).rejects.toMatchObject({ httpStatus: 404 });

        for (const [query] of executeMock.mock.calls) {
            expect(query.text).toContain('WHERE wishlist_id = $2 AND user_id = $1');
            expect(query.values.slice(0, 2)).toEqual([USER_ID, WISHLIST_ID]);
        }
    });
});
