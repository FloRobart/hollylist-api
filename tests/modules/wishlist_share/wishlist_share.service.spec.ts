import { generateSecretToken } from '../../../src/core/utils/secret_token';
import * as WishlistShareRepository from '../../../src/modules/wishlist_share/wishlist_share.repository';
import * as WishlistShareService from '../../../src/modules/wishlist_share/wishlist_share.service';



const USER_ID = 42;



/**
 * Wishlist share service tests
 */
describe('Wishlist share service tests', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Answers null when the wishlist of the user is not shared', async () => {
        jest.spyOn(WishlistShareRepository, 'selectShareToken').mockResolvedValue(null);

        await expect(WishlistShareService.selectWishlistShare(USER_ID)).resolves.toEqual({ share_token: null });
    });


    it('Creates a new random link at each request, which replaces the former one', async () => {
        const upsertMock = jest.spyOn(WishlistShareRepository, 'upsertShareToken')
            .mockImplementation(async (_userId, shareToken) => shareToken);

        const firstShare = await WishlistShareService.createWishlistShare(USER_ID, 'Floris');
        const secondShare = await WishlistShareService.createWishlistShare(USER_ID, 'Floris');

        expect(firstShare.share_token).not.toBe(secondShare.share_token);
        expect(upsertMock).toHaveBeenCalledWith(USER_ID, firstShare.share_token, 'Floris');
    });


    it('Answers 500 when the database returns a token the API could not have created', async () => {
        jest.spyOn(WishlistShareRepository, 'selectShareToken').mockResolvedValue(`${generateSecretToken()}/`);

        await expect(WishlistShareService.selectWishlistShare(USER_ID)).rejects.toMatchObject({ httpStatus: 500 });
    });
});
