import AppConfig from '../../config/AppConfig';
import { AppError } from '../../core/models/AppError.model';
import { getToday } from '../../core/utils/calendar';
import { generateSecretToken } from '../../core/utils/secret_token';
import * as WishlistShareRepository from './wishlist_share.repository';
import { WishlistShareSchema } from './wishlist_share.schema';
import { WishlistShare, WishlistShareExpiry } from './wishlist_share.types';



/*========*/
/* UPSERT */
/*========*/
/**
 * Creates a new secret link to a wishlist of a user. The former link, if any, stops working:
 * this is how a link sent to the wrong person is taken back.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @param ownerName The name of the user, shown to its relatives.
 * @param expiry The last day on which the link works, if the user chose one.
 * @returns The sharing of the wishlist, with the new link.
 * @throws AppError 400 if the link would already be expired, 404 if the user has no wishlist with this ID.
 */
export async function createWishlistShare(
    userId: number,
    wishlistId: number,
    ownerName: string,
    expiry: WishlistShareExpiry,
): Promise<WishlistShare> {
    checkExpiryToCome(expiry);

    const wishlistShare = await WishlistShareRepository.upsertShare(
        userId,
        wishlistId,
        generateSecretToken(),
        ownerName,
        expiry.expires_on,
    );
    return parseWishlistShare(wishlistShare);
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Changes the last day on which the secret link of a wishlist works: the relatives keep the same link.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @param expiry The last day on which the link works, if the user chose one.
 * @returns The sharing of the wishlist.
 * @throws AppError 400 if the link would already be expired, 404 if the user has no shared wishlist with this ID.
 */
export async function updateWishlistShareExpiry(
    userId: number,
    wishlistId: number,
    expiry: WishlistShareExpiry,
): Promise<WishlistShare> {
    checkExpiryToCome(expiry);

    const wishlistShare = await WishlistShareRepository.updateExpiry(userId, wishlistId, expiry.expires_on);
    return parseWishlistShare(wishlistShare);
}


/*========*/
/* DELETE */
/*========*/
/**
 * Stops sharing a wishlist of a user.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @returns The sharing of the wishlist, now without link.
 * @throws AppError 404 if the user has no shared wishlist with this ID.
 */
export async function deleteWishlistShare(userId: number, wishlistId: number): Promise<WishlistShare> {
    await WishlistShareRepository.deleteShare(userId, wishlistId);

    return parseWishlistShare({ wishlist_id: wishlistId, share_token: null, expires_on: null });
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Refuses a last day already over: the link would not work at all.
 * The day is the one of the users, not the one of the server.
 * @param expiry The last day on which the link works, if the user chose one.
 * @throws AppError 400 if this day is before today.
 */
function checkExpiryToCome(expiry: WishlistShareExpiry): void {
    if (expiry.expires_on === null) return;
    if (expiry.expires_on >= getToday(AppConfig.time_zone)) return;

    throw new AppError("The link would already be expired", 400);
}

/**
 * Checks the sharing of a wishlist, before it is sent to the client.
 * @param wishlistShare The sharing returned by the repository.
 * @returns The checked sharing.
 * @throws AppError 500 if the sharing does not match the schema.
 */
function parseWishlistShare(wishlistShare: WishlistShare): WishlistShare {
    const parsedWishlistShare = WishlistShareSchema.safeParse(wishlistShare);
    if (!parsedWishlistShare.success) { throw new AppError("Failed to parse wishlist share", 500); }

    return parsedWishlistShare.data;
}
