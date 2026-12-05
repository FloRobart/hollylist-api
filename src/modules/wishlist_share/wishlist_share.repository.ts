import { AppError } from "../../core/models/AppError.model";
import { Database } from "../../core/models/Database.model";
import { WishlistShare } from "./wishlist_share.types";



/*
 * A wishlist has at most one secret link. Every query names the user: a user only ever shares its own
 * wishlists.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/*========*/
/* UPSERT */
/*========*/
/**
 * Gives a new secret link to a wishlist of a user. The former link, if any, stops working.
 * The link is only written if the wishlist is one of the user.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @param shareToken The token of the new link.
 * @param ownerName The name of the user, shown to its relatives.
 * @param expiresOn The last day on which the link works, or null if it never expires.
 * @returns The sharing of the wishlist, with the new link.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function upsertShare(
    userId: number,
    wishlistId: number,
    shareToken: string,
    ownerName: string,
    expiresOn: string | null,
): Promise<WishlistShare> {
    const query = `
        INSERT INTO wishlist_shares (wishlist_id, share_token, owner_name, expires_on, user_id)
        SELECT wishlists.id, $3::varchar, $4::varchar, $5::date, wishlists.user_id
        FROM wishlists
        WHERE wishlists.id = $2 AND wishlists.user_id = $1
        ON CONFLICT (wishlist_id) DO UPDATE
        SET share_token = EXCLUDED.share_token,
            owner_name = EXCLUDED.owner_name,
            expires_on = EXCLUDED.expires_on
        RETURNING wishlist_id, share_token, expires_on;
    `;

    const values = [userId, wishlistId, shareToken, ownerName, expiresOn];

    const rows = await Database.execute<WishlistShare>({ text: query, values });
    if (rows.length === 0) { throw new AppError("Wishlist not found", 404); }

    return rows[0];
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Changes the last day on which the secret link of a wishlist works. The link stays the same.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @param expiresOn The last day on which the link works, or null if it never expires.
 * @returns The sharing of the wishlist.
 * @throws AppError 404 if the user has no shared wishlist with this ID.
 */
export async function updateExpiry(userId: number, wishlistId: number, expiresOn: string | null): Promise<WishlistShare> {
    const query = `
        UPDATE wishlist_shares
        SET expires_on = $3
        WHERE wishlist_id = $2 AND user_id = $1
        RETURNING wishlist_id, share_token, expires_on;
    `;

    const rows = await Database.execute<WishlistShare>({ text: query, values: [userId, wishlistId, expiresOn] });
    if (rows.length === 0) { throw new AppError("No shared wishlist updated", 404); }

    return rows[0];
}


/*========*/
/* DELETE */
/*========*/
/**
 * Stops sharing a wishlist of a user: its secret link stops working.
 * The wishes and their reservations are kept.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @throws AppError 404 if the user has no shared wishlist with this ID.
 */
export async function deleteShare(userId: number, wishlistId: number): Promise<void> {
    const query = "DELETE FROM wishlist_shares WHERE wishlist_id = $2 AND user_id = $1 RETURNING wishlist_id;";

    const rows = await Database.execute({ text: query, values: [userId, wishlistId] });
    if (rows.length === 0) { throw new AppError("No shared wishlist deleted", 404); }
}
