import { AppError } from "../../core/models/AppError.model";
import { Database, QueryValue } from "../../core/models/Database.model";
import { Wishlist, WishlistInsert, WishlistUpdate } from "./wishlists.types";



/*
 * Every query names the user: a user only ever reaches its own wishlists.
 * None of them reads the reservations of the relatives, which must stay a surprise.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/* Columns of a wishlist, with the secret link that shares it, if any */
const WISHLIST_COLUMNS = `
    wishlists.*,
    wishlist_shares.share_token,
    wishlist_shares.expires_on AS share_expires_on
`;



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the wishlists of a user.
 * @param userId The ID of the user.
 * @returns The wishlists of the user, in the order of their creation.
 * @throws AppError if the wishlists cannot be retrieved.
 */
export async function selectWishlists(userId: number): Promise<Wishlist[]> {
    const query = `
        SELECT ${WISHLIST_COLUMNS}
        FROM wishlists
        LEFT JOIN wishlist_shares ON wishlist_shares.wishlist_id = wishlists.id
        WHERE wishlists.user_id = $1
        ORDER BY wishlists.id;
    `;

    return await Database.execute<Wishlist>({ text: query, values: [userId] });
}

/**
 * Gets a wishlist of a user.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @returns The wishlist.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function selectWishlist(userId: number, wishlistId: number): Promise<Wishlist> {
    const query = `
        SELECT ${WISHLIST_COLUMNS}
        FROM wishlists
        LEFT JOIN wishlist_shares ON wishlist_shares.wishlist_id = wishlists.id
        WHERE wishlists.id = $1 AND wishlists.user_id = $2;
    `;

    const rows = await Database.execute<Wishlist>({ text: query, values: [wishlistId, userId] });
    if (rows.length === 0) { throw new AppError("Wishlist not found", 404); }

    return rows[0];
}

/**
 * Counts the wishlists of a user.
 * @param userId The ID of the user.
 * @returns The number of wishlists of the user.
 * @throws AppError if the wishlists cannot be counted.
 */
export async function countWishlists(userId: number): Promise<number> {
    const query = "SELECT count(*)::integer AS count FROM wishlists WHERE user_id = $1;";

    const rows = await Database.execute<{ count: number }>({ text: query, values: [userId] });
    return rows[0].count;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates a wishlist for a user.
 * @param userId The ID of the user.
 * @param wishlist The wishlist to create.
 * @returns The ID of the created wishlist.
 * @throws AppError if the wishlist cannot be created.
 */
export async function insertWishlist(userId: number, wishlist: WishlistInsert): Promise<number> {
    const query = `
        INSERT INTO wishlists (wishlist_name, occasion_type, occasion_year, occasion_date, user_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id;
    `;

    const rows = await Database.execute<{ id: number }>({ text: query, values: [...toValues(wishlist), userId] });
    return rows[0].id;
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of a wishlist of a user.
 * When the wishlist moves to another year (Christmas 2026 becomes Christmas 2027), the reservations
 * of the relatives are deleted in the same query: they were for the former year, whose gifts are
 * given. The user, who never sees them, is told so by the application.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist to update.
 * @param wishlist The new fields of the wishlist.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function updateWishlist(userId: number, wishlistId: number, wishlist: WishlistUpdate): Promise<void> {
    /* Every part of a WITH query sees the rows as they were before it: previous holds the former year */
    const query = `
        WITH previous AS (
            SELECT occasion_year FROM wishlists WHERE id = $6 AND user_id = $5
        ),
        updated AS (
            UPDATE wishlists
            SET wishlist_name = $1, occasion_type = $2, occasion_year = $3, occasion_date = $4
            WHERE id = $6 AND user_id = $5
            RETURNING id, occasion_year
        ),
        deleted_reservations AS (
            DELETE FROM wish_reservations
            USING wishes, previous, updated
            WHERE wishes.id = wish_reservations.wish_id
                AND wishes.wishlist_id = updated.id
                AND wishes.user_id = $5
                AND previous.occasion_year IS NOT NULL
                AND previous.occasion_year IS DISTINCT FROM updated.occasion_year
        )
        SELECT id FROM updated;
    `;

    const rows = await Database.execute({ text: query, values: [...toValues(wishlist), userId, wishlistId] });
    if (rows.length === 0) { throw new AppError("No wishlist updated", 404); }
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes a wishlist of a user. The database deletes its wishes, its link and their reservations with it.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist to delete.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function deleteWishlist(userId: number, wishlistId: number): Promise<void> {
    const query = "DELETE FROM wishlists WHERE id = $1 AND user_id = $2 RETURNING id;";

    const rows = await Database.execute({ text: query, values: [wishlistId, userId] });
    if (rows.length === 0) { throw new AppError("No wishlist deleted", 404); }
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Lists the fields of a wishlist, as the parameters $1 to $4 of the queries that write it.
 * @param wishlist The wishlist.
 * @returns The parameters.
 */
function toValues(wishlist: WishlistInsert): QueryValue[] {
    return [
        wishlist.wishlist_name,
        wishlist.occasion_type,
        wishlist.occasion_year,
        wishlist.occasion_date,
    ];
}
