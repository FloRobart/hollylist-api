import { Database } from "../../core/models/Database.model";
import { SharedWish, SharedWishlistOwner } from "./shared_wishlists.types";



/*
 * These queries are run for anyone who has the secret link, without session: the token of the link
 * is the only way to the wishlist. A wish is always looked for through the token, so that the link of
 * a user never reaches the wishes of another one.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/**
 * Row of a wish shown to the relatives, as returned by PostgreSQL: a NUMERIC column comes as a string,
 * which keeps the exact value of the price.
 */
type SharedWishRow = Omit<SharedWish, 'price'> & { price: string };

/* Columns of a wish shown to the relatives: never its user, never the hash of the key of its reservation */
const SHARED_WISH_COLUMNS = `
    wishes.id, wishes.wish_name, wishes.wish_description, wishes.price, wishes.link,
    (wish_reservations.wish_id IS NOT NULL) AS is_reserved,
    wish_reservations.reserved_by
`;



/*========*/
/* SELECT */
/*========*/
/**
 * Finds the user who shares its wishlist with a link.
 * @param shareToken The token of the link.
 * @returns The user, or null if no wishlist is shared with this link.
 * @throws AppError if the user cannot be retrieved.
 */
export async function selectOwner(shareToken: string): Promise<SharedWishlistOwner | null> {
    const query = "SELECT user_id, owner_name FROM wishlist_shares WHERE share_token = $1;";

    const rows = await Database.execute<SharedWishlistOwner>({ text: query, values: [shareToken] });
    return rows[0] ?? null;
}

/**
 * Gets the wishes of a user, with their reservations, as its relatives see them.
 * @param userId The ID of the user, found from the token of the link.
 * @returns The wishes, in the order of their creation.
 * @throws AppError if the wishes cannot be retrieved.
 */
export async function selectSharedWishes(userId: number): Promise<SharedWish[]> {
    const query = `
        SELECT ${SHARED_WISH_COLUMNS}
        FROM wishes
        LEFT JOIN wish_reservations ON wish_reservations.wish_id = wishes.id
        WHERE wishes.user_id = $1
        ORDER BY wishes.id;
    `;

    const rows = await Database.execute<SharedWishRow>({ text: query, values: [userId] });
    return rows.map(toSharedWish);
}

/**
 * Gets a wish of a shared wishlist, with its reservation.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @returns The wish, or null if the wishlist of this link has no wish with this ID.
 * @throws AppError if the wish cannot be retrieved.
 */
export async function selectSharedWish(shareToken: string, wishId: number): Promise<SharedWish | null> {
    const query = `
        SELECT ${SHARED_WISH_COLUMNS}
        FROM wishes
        JOIN wishlist_shares ON wishlist_shares.user_id = wishes.user_id
        LEFT JOIN wish_reservations ON wish_reservations.wish_id = wishes.id
        WHERE wishlist_shares.share_token = $1 AND wishes.id = $2;
    `;

    const rows = await Database.execute<SharedWishRow>({ text: query, values: [shareToken, wishId] });
    return rows.length === 0 ? null : toSharedWish(rows[0]);
}


/*========*/
/* INSERT */
/*========*/
/**
 * Reserves a wish of a shared wishlist. A wish has at most one reservation: if two relatives
 * reserve it at the same time, only the first one gets it.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @param reservedBy The name of the relative, or null.
 * @param reservationKeyHash The hash of the key that will cancel the reservation.
 * @returns true if the wish is now reserved by this relative, false if it already was, or does not exist.
 * @throws AppError if the reservation cannot be saved.
 */
export async function insertReservation(
    shareToken: string,
    wishId: number,
    reservedBy: string | null,
    reservationKeyHash: string,
): Promise<boolean> {
    const query = `
        INSERT INTO wish_reservations (wish_id, reserved_by, reservation_key_hash, user_id)
        SELECT wishes.id, $3::varchar, $4::varchar, wishes.user_id
        FROM wishes
        JOIN wishlist_shares ON wishlist_shares.user_id = wishes.user_id
        WHERE wishlist_shares.share_token = $1 AND wishes.id = $2
        ON CONFLICT DO NOTHING
        RETURNING wish_id;
    `;

    const rows = await Database.execute({ text: query, values: [shareToken, wishId, reservedBy, reservationKeyHash] });
    return rows.length > 0;
}


/*========*/
/* DELETE */
/*========*/
/**
 * Cancels the reservation of a wish of a shared wishlist, made with this key.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @param reservationKeyHash The hash of the key given at the reservation.
 * @returns true if the reservation is cancelled, false if the wish has no reservation made with this key.
 * @throws AppError if the reservation cannot be cancelled.
 */
export async function deleteReservation(shareToken: string, wishId: number, reservationKeyHash: string): Promise<boolean> {
    const query = `
        DELETE FROM wish_reservations
        USING wishlist_shares
        WHERE wishlist_shares.user_id = wish_reservations.user_id
            AND wishlist_shares.share_token = $1
            AND wish_reservations.wish_id = $2
            AND wish_reservations.reservation_key_hash = $3
        RETURNING wish_reservations.wish_id;
    `;

    const rows = await Database.execute({ text: query, values: [shareToken, wishId, reservationKeyHash] });
    return rows.length > 0;
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Converts a row into a wish shown to the relatives, with its price as a number.
 * @param row The row returned by PostgreSQL.
 * @returns The wish.
 */
function toSharedWish(row: SharedWishRow): SharedWish {
    return { ...row, price: Number(row.price) };
}
