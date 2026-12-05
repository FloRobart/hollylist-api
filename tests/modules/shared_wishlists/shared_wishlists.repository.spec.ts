import { Database } from '../../../src/core/models/Database.model';
import * as SharedWishlistsRepository from '../../../src/modules/shared_wishlists/shared_wishlists.repository';



const SHARE_TOKEN = 'q3Xv9dK2pL0sT8wYbN4mZ1cR7eF6gH5jA2uI9oP3kQx';
const WISH_ID = 5;
const KEY_HASH = 'a'.repeat(64);
const TODAY = '2026-12-05';



/**
 * Shared wishlists repository tests: the link of a user only reaches the wishes of this user.
 */
describe('Shared wishlists repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Never selects the user nor the hash of the key of a reservation', async () => {
        executeMock.mockResolvedValue([{ id: WISH_ID, price: '29.90', is_reserved: false, reserved_by: null }]);

        const wishes = await SharedWishlistsRepository.selectSharedWishes(42);
        await SharedWishlistsRepository.selectSharedWish(SHARE_TOKEN, WISH_ID, TODAY);

        expect(wishes[0].price).toBe(29.9);
        for (const [query] of executeMock.mock.calls) {
            const selectedColumns = query.text.split('FROM')[0];

            expect(selectedColumns).not.toContain('*');
            expect(selectedColumns).not.toContain('user_id');
            expect(query.text).not.toContain('reservation_key_hash');
        }
    });


    it('Finds a wishlist only through a link that still works', async () => {
        await expect(SharedWishlistsRepository.selectSharedWishlistHeader(SHARE_TOKEN, TODAY)).resolves.toBeNull();

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('wishlist_shares.share_token = $1');
        expect(query.text).toContain('wishlist_shares.expires_on IS NULL OR wishlist_shares.expires_on >= $2::date');
        expect(query.values).toEqual([SHARE_TOKEN, TODAY]);
    });


    it('Reads only the wishes of the wishlist of the link', async () => {
        await SharedWishlistsRepository.selectSharedWishes(7);

        expect(executeMock).toHaveBeenCalledWith({ text: expect.stringContaining('WHERE wishes.wishlist_id = $1'), values: [7] });
    });


    it('Looks for a wish through the token of a link that still works', async () => {
        await expect(SharedWishlistsRepository.selectSharedWish(SHARE_TOKEN, WISH_ID, TODAY)).resolves.toBeNull();

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('wishlist_shares.wishlist_id = wishes.wishlist_id');
        expect(query.text).toContain('WHERE wishlist_shares.share_token = $1 AND wishes.id = $2');
        expect(query.text).toContain('wishlist_shares.expires_on >= $3::date');
        expect(query.values).toEqual([SHARE_TOKEN, WISH_ID, TODAY]);
    });


    it('Reserves a wish only through the token of the link, at most once', async () => {
        await expect(SharedWishlistsRepository.insertReservation(SHARE_TOKEN, WISH_ID, 'Mamie', KEY_HASH, TODAY)).resolves.toBe(false);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('WHERE wishlist_shares.share_token = $1 AND wishes.id = $2');
        expect(query.text).toContain('wishlist_shares.expires_on >= $5::date');
        expect(query.text).toContain('ON CONFLICT DO NOTHING');
        expect(query.values).toEqual([SHARE_TOKEN, WISH_ID, 'Mamie', KEY_HASH, TODAY]);
    });


    it('Cancels a reservation only with the token of the link and the key of the reservation', async () => {
        executeMock.mockResolvedValue([{ wish_id: WISH_ID }]);

        await expect(SharedWishlistsRepository.deleteReservation(SHARE_TOKEN, WISH_ID, KEY_HASH, TODAY)).resolves.toBe(true);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('wishlist_shares.share_token = $1');
        expect(query.text).toContain('wish_reservations.reservation_key_hash = $3');
        expect(query.text).toContain('wishlist_shares.expires_on >= $4::date');
        expect(query.values).toEqual([SHARE_TOKEN, WISH_ID, KEY_HASH, TODAY]);
    });
});
