import { generateSecretToken, hashSecretToken } from '../../../src/core/utils/secret_token';
import * as SharedWishlistsRepository from '../../../src/modules/shared_wishlists/shared_wishlists.repository';
import * as SharedWishlistsService from '../../../src/modules/shared_wishlists/shared_wishlists.service';
import { SharedWish } from '../../../src/modules/shared_wishlists/shared_wishlists.types';



const SHARE_TOKEN = generateSecretToken();
const WISH_ID = 5;

const FREE_WISH: SharedWish = {
    id: WISH_ID,
    wish_name: 'Un livre de cuisine',
    wish_description: null,
    price: 29.9,
    link: null,
    is_reserved: false,
    reserved_by: null,
};

const RESERVED_WISH: SharedWish = { ...FREE_WISH, is_reserved: true, reserved_by: 'Mamie' };



/**
 * Shared wishlists service tests
 */
describe('Shared wishlists service tests', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Answers 404 to a link that shares no wishlist, without reading any wish', async () => {
        jest.spyOn(SharedWishlistsRepository, 'selectOwner').mockResolvedValue(null);
        const selectWishesMock = jest.spyOn(SharedWishlistsRepository, 'selectSharedWishes');

        await expect(SharedWishlistsService.selectSharedWishlist(SHARE_TOKEN)).rejects.toMatchObject({ httpStatus: 404 });
        expect(selectWishesMock).not.toHaveBeenCalled();
    });


    it('Answers the name of the owner and its wishes, never its user ID', async () => {
        jest.spyOn(SharedWishlistsRepository, 'selectOwner').mockResolvedValue({ user_id: 42, owner_name: 'Floris' });
        const selectWishesMock = jest.spyOn(SharedWishlistsRepository, 'selectSharedWishes').mockResolvedValue([RESERVED_WISH]);

        const sharedWishlist = await SharedWishlistsService.selectSharedWishlist(SHARE_TOKEN);

        expect(selectWishesMock).toHaveBeenCalledWith(42);
        expect(sharedWishlist).toEqual({ owner_name: 'Floris', wishes: [RESERVED_WISH] });
        expect(JSON.stringify(sharedWishlist)).not.toContain('user_id');
    });


    it('Reserves a free wish, and gives the key that cancels the reservation, storing its hash only', async () => {
        jest.spyOn(SharedWishlistsRepository, 'selectSharedWish').mockResolvedValue(FREE_WISH);
        const insertMock = jest.spyOn(SharedWishlistsRepository, 'insertReservation').mockResolvedValue(true);

        const reservation = await SharedWishlistsService.reserveWish(SHARE_TOKEN, WISH_ID, { reserved_by: 'Mamie' });

        expect(reservation.wish).toEqual(RESERVED_WISH);
        expect(insertMock).toHaveBeenCalledWith(SHARE_TOKEN, WISH_ID, 'Mamie', hashSecretToken(reservation.reservation_key));
    });


    it('Refuses with 409 a wish already reserved, without writing anything', async () => {
        jest.spyOn(SharedWishlistsRepository, 'selectSharedWish').mockResolvedValue(RESERVED_WISH);
        const insertMock = jest.spyOn(SharedWishlistsRepository, 'insertReservation');

        await expect(SharedWishlistsService.reserveWish(SHARE_TOKEN, WISH_ID, { reserved_by: null }))
            .rejects.toMatchObject({ httpStatus: 409 });
        expect(insertMock).not.toHaveBeenCalled();
    });


    it('Refuses with 409 a wish reserved by another relative at the same time', async () => {
        jest.spyOn(SharedWishlistsRepository, 'selectSharedWish').mockResolvedValue(FREE_WISH);
        jest.spyOn(SharedWishlistsRepository, 'insertReservation').mockResolvedValue(false);

        await expect(SharedWishlistsService.reserveWish(SHARE_TOKEN, WISH_ID, { reserved_by: null }))
            .rejects.toMatchObject({ httpStatus: 409 });
    });


    it('Answers 404 to a wish that is not in the wishlist of the link', async () => {
        jest.spyOn(SharedWishlistsRepository, 'selectSharedWish').mockResolvedValue(null);

        await expect(SharedWishlistsService.reserveWish(SHARE_TOKEN, WISH_ID, { reserved_by: null }))
            .rejects.toMatchObject({ httpStatus: 404 });
    });


    it('Cancels a reservation only with its key', async () => {
        const reservationKey = generateSecretToken();
        const deleteMock = jest.spyOn(SharedWishlistsRepository, 'deleteReservation').mockResolvedValue(true);
        jest.spyOn(SharedWishlistsRepository, 'selectSharedWish').mockResolvedValue(FREE_WISH);

        await expect(SharedWishlistsService.cancelReservation(SHARE_TOKEN, WISH_ID, { reservation_key: reservationKey }))
            .resolves.toEqual(FREE_WISH);
        expect(deleteMock).toHaveBeenCalledWith(SHARE_TOKEN, WISH_ID, hashSecretToken(reservationKey));
    });


    it('Answers 404 when the key is not the one of the reservation', async () => {
        jest.spyOn(SharedWishlistsRepository, 'deleteReservation').mockResolvedValue(false);
        const selectMock = jest.spyOn(SharedWishlistsRepository, 'selectSharedWish');

        await expect(SharedWishlistsService.cancelReservation(SHARE_TOKEN, WISH_ID, { reservation_key: generateSecretToken() }))
            .rejects.toMatchObject({ httpStatus: 404 });
        expect(selectMock).not.toHaveBeenCalled();
    });
});
