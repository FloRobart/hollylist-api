import AppConfig from '../../../src/config/AppConfig';
import { getToday } from '../../../src/core/utils/calendar';
import { generateSecretToken } from '../../../src/core/utils/secret_token';
import * as WishlistShareRepository from '../../../src/modules/wishlist_share/wishlist_share.repository';
import * as WishlistShareService from '../../../src/modules/wishlist_share/wishlist_share.service';



const USER_ID = 42;
const WISHLIST_ID = 7;
const NEVER_EXPIRES = { expires_on: null };



/**
 * Wishlist share service tests
 */
describe('Wishlist share service tests', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Creates a new random link at each request, which replaces the former one', async () => {
        const upsertMock = jest.spyOn(WishlistShareRepository, 'upsertShare')
            .mockImplementation(async (_userId, wishlistId, shareToken, _ownerName, expiresOn) => (
                { wishlist_id: wishlistId, share_token: shareToken, expires_on: expiresOn }
            ));

        const firstShare = await WishlistShareService.createWishlistShare(USER_ID, WISHLIST_ID, 'Floris', NEVER_EXPIRES);
        const secondShare = await WishlistShareService.createWishlistShare(USER_ID, WISHLIST_ID, 'Floris', NEVER_EXPIRES);

        expect(firstShare.share_token).not.toBe(secondShare.share_token);
        expect(upsertMock).toHaveBeenCalledWith(USER_ID, WISHLIST_ID, firstShare.share_token, 'Floris', null);
    });


    it('Creates a link that works until the end of today', async () => {
        const today = getToday(AppConfig.time_zone);
        const upsertMock = jest.spyOn(WishlistShareRepository, 'upsertShare')
            .mockResolvedValue({ wishlist_id: WISHLIST_ID, share_token: generateSecretToken(), expires_on: today });

        await expect(WishlistShareService.createWishlistShare(USER_ID, WISHLIST_ID, 'Floris', { expires_on: today }))
            .resolves.toMatchObject({ expires_on: today });
        expect(upsertMock).toHaveBeenCalledWith(USER_ID, WISHLIST_ID, expect.any(String), 'Floris', today);
    });


    it('Refuses with 400 a link already expired, without writing anything', async () => {
        const upsertMock = jest.spyOn(WishlistShareRepository, 'upsertShare');
        const updateMock = jest.spyOn(WishlistShareRepository, 'updateExpiry');
        const expiredDay = { expires_on: '2000-01-01' };

        await expect(WishlistShareService.createWishlistShare(USER_ID, WISHLIST_ID, 'Floris', expiredDay))
            .rejects.toMatchObject({ httpStatus: 400 });
        await expect(WishlistShareService.updateWishlistShareExpiry(USER_ID, WISHLIST_ID, expiredDay))
            .rejects.toMatchObject({ httpStatus: 400 });

        expect(upsertMock).not.toHaveBeenCalled();
        expect(updateMock).not.toHaveBeenCalled();
    });


    it('Changes the last day of a link without changing the link', async () => {
        const shareToken = generateSecretToken();
        const upsertMock = jest.spyOn(WishlistShareRepository, 'upsertShare');
        const updateMock = jest.spyOn(WishlistShareRepository, 'updateExpiry')
            .mockResolvedValue({ wishlist_id: WISHLIST_ID, share_token: shareToken, expires_on: null });

        await expect(WishlistShareService.updateWishlistShareExpiry(USER_ID, WISHLIST_ID, NEVER_EXPIRES))
            .resolves.toEqual({ wishlist_id: WISHLIST_ID, share_token: shareToken, expires_on: null });
        expect(updateMock).toHaveBeenCalledWith(USER_ID, WISHLIST_ID, null);
        expect(upsertMock).not.toHaveBeenCalled();
    });


    it('Answers the wishlist without link once it is no longer shared', async () => {
        const deleteMock = jest.spyOn(WishlistShareRepository, 'deleteShare').mockResolvedValue();

        await expect(WishlistShareService.deleteWishlistShare(USER_ID, WISHLIST_ID))
            .resolves.toEqual({ wishlist_id: WISHLIST_ID, share_token: null, expires_on: null });
        expect(deleteMock).toHaveBeenCalledWith(USER_ID, WISHLIST_ID);
    });


    it('Answers 500 when the database returns a token the API could not have created', async () => {
        jest.spyOn(WishlistShareRepository, 'updateExpiry')
            .mockResolvedValue({ wishlist_id: WISHLIST_ID, share_token: `${generateSecretToken()}/`, expires_on: null });

        await expect(WishlistShareService.updateWishlistShareExpiry(USER_ID, WISHLIST_ID, NEVER_EXPIRES))
            .rejects.toMatchObject({ httpStatus: 500 });
    });
});
