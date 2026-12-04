import { AppError } from '../../core/models/AppError.model';
import { generateSecretToken } from '../../core/utils/secret_token';
import * as WishlistShareRepository from './wishlist_share.repository';
import { WishlistShareSchema } from './wishlist_share.schema';
import { WishlistShare } from './wishlist_share.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Tells whether a user shares its wishlist, and with which secret link.
 * @param userId The ID of the user.
 * @returns The token of the link, null if the wishlist is not shared.
 * @throws AppError if the link cannot be retrieved.
 */
export async function selectWishlistShare(userId: number): Promise<WishlistShare> {
    const shareToken = await WishlistShareRepository.selectShareToken(userId);

    return parseWishlistShare(shareToken);
}


/*========*/
/* UPSERT */
/*========*/
/**
 * Creates a new secret link to the wishlist of a user. The former link, if any, stops working:
 * this is how a link sent to the wrong person is taken back.
 * @param userId The ID of the user.
 * @param ownerName The name of the user, shown to its relatives.
 * @returns The token of the new link.
 * @throws AppError if the link cannot be saved.
 */
export async function createWishlistShare(userId: number, ownerName: string): Promise<WishlistShare> {
    const shareToken = await WishlistShareRepository.upsertShareToken(userId, generateSecretToken(), ownerName);

    return parseWishlistShare(shareToken);
}


/*========*/
/* DELETE */
/*========*/
/**
 * Stops sharing the wishlist of a user.
 * @param userId The ID of the user.
 * @returns The sharing, now without link.
 * @throws AppError 404 if the wishlist of the user is not shared.
 */
export async function deleteWishlistShare(userId: number): Promise<WishlistShare> {
    await WishlistShareRepository.deleteShare(userId);

    return parseWishlistShare(null);
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Checks the sharing of a wishlist, before it is sent to the client.
 * @param shareToken The token of the secret link, null if the wishlist is not shared.
 * @returns The checked sharing.
 * @throws AppError 500 if the token does not match the schema.
 */
function parseWishlistShare(shareToken: string | null): WishlistShare {
    const parsedWishlistShare = WishlistShareSchema.safeParse({ share_token: shareToken });
    if (!parsedWishlistShare.success) { throw new AppError("Failed to parse wishlist share", 500); }

    return parsedWishlistShare.data;
}
