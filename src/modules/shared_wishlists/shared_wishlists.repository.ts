import { Database } from "../../core/models/Database.model";
import { SharedWish, SharedWishlistHeader } from "./shared_wishlists.types";



/*
 * These queries are run for anyone who has the secret link, without session: the token of the link
 * is the only way to the wishlist. A wish is always looked for through the token, so that the link of
 * a wishlist never reaches the wishes of another one.
 * An expired link reaches nothing: every query receives the current day, the one of the users.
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
 * Finds the wishlist shared with a link that still works.
 * @param shareToken The token of the link.
 * @param today The current day.
 * @returns The wishlist, without its wishes, or null if no wishlist is shared with this link, or if it expired.
 * @throws AppError if the wishlist cannot be retrieved.
 */
export async function selectSharedWishlistHeader(shareToken: string, today: string): Promise<SharedWishlistHeader | null> {
    const query = `
        SELECT
            wishlists.id AS wishlist_id, wishlist_shares.owner_name, wishlists.wishlist_name,
            wishlists.occasion_type, wishlists.occasion_year, wishlists.occasion_date
        FROM wishlist_shares
        JOIN wishlists ON wishlists.id = wishlist_shares.wishlist_id
        WHERE wishlist_shares.share_token = $1 AND ${isLinkWorking('$2')};
    `;

    const rows = await Database.execute<SharedWishlistHeader>({ text: query, values: [shareToken, today] });
    return rows[0] ?? null;
}

/**
 * Gets the wishes of a wishlist, with their reservations, as the relatives see them.
 * @param wishlistId The ID of the wishlist, found from the token of the link.
 * @returns The wishes, in the order of their creation.
 * @throws AppError if the wishes cannot be retrieved.
 */
export async function selectSharedWishes(wishlistId: number): Promise<SharedWish[]> {
    const query = `
        SELECT ${SHARED_WISH_COLUMNS}
        FROM wishes
        LEFT JOIN wish_reservations ON wish_reservations.wish_id = wishes.id
        WHERE wishes.wishlist_id = $1
        ORDER BY wishes.id;
    `;

    const rows = await Database.execute<SharedWishRow>({ text: query, values: [wishlistId] });
    return rows.map(toSharedWish);
}

/**
 * Gets a wish of a shared wishlist, with its reservation.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @param today The current day.
 * @returns The wish, or null if the wishlist of this link has no wish with this ID, or if the link expired.
 * @throws AppError if the wish cannot be retrieved.
 */
export async function selectSharedWish(shareToken: string, wishId: number, today: string): Promise<SharedWish | null> {
    const query = `
        SELECT ${SHARED_WISH_COLUMNS}
        FROM wishes
        JOIN wishlist_shares ON wishlist_shares.wishlist_id = wishes.wishlist_id
        LEFT JOIN wish_reservations ON wish_reservations.wish_id = wishes.id
        WHERE wishlist_shares.share_token = $1 AND wishes.id = $2 AND ${isLinkWorking('$3')};
    `;

    const rows = await Database.execute<SharedWishRow>({ text: query, values: [shareToken, wishId, today] });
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
 * @param today The current day.
 * @returns true if the wish is now reserved by this relative, false if it already was, does not exist,
 *          or if the link expired.
 * @throws AppError if the reservation cannot be saved.
 */
export async function insertReservation(
    shareToken: string,
    wishId: number,
    reservedBy: string | null,
    reservationKeyHash: string,
    today: string,
): Promise<boolean> {
    const query = `
        INSERT INTO wish_reservations (wish_id, reserved_by, reservation_key_hash, user_id)
        SELECT wishes.id, $3::varchar, $4::varchar, wishes.user_id
        FROM wishes
        JOIN wishlist_shares ON wishlist_shares.wishlist_id = wishes.wishlist_id
        WHERE wishlist_shares.share_token = $1 AND wishes.id = $2 AND ${isLinkWorking('$5')}
        ON CONFLICT DO NOTHING
        RETURNING wish_id;
    `;

    const values = [shareToken, wishId, reservedBy, reservationKeyHash, today];

    const rows = await Database.execute({ text: query, values });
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
 * @param today The current day.
 * @returns true if the reservation is cancelled, false if the wish has no reservation made with this key,
 *          or if the link expired.
 * @throws AppError if the reservation cannot be cancelled.
 */
export async function deleteReservation(
    shareToken: string,
    wishId: number,
    reservationKeyHash: string,
    today: string,
): Promise<boolean> {
    const query = `
        DELETE FROM wish_reservations
        USING wishes, wishlist_shares
        WHERE wishes.id = wish_reservations.wish_id
            AND wishlist_shares.wishlist_id = wishes.wishlist_id
            AND wishlist_shares.share_token = $1
            AND wish_reservations.wish_id = $2
            AND wish_reservations.reservation_key_hash = $3
            AND ${isLinkWorking('$4')}
        RETURNING wish_reservations.wish_id;
    `;

    const rows = await Database.execute({ text: query, values: [shareToken, wishId, reservationKeyHash, today] });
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

/**
 * Condition of a query on a link that still works.
 * @param todayParameter The parameter of the query that holds the current day, such as "$3".
 * @returns The condition, on the table wishlist_shares.
 */
function isLinkWorking(todayParameter: string): string {
    return `(wishlist_shares.expires_on IS NULL OR wishlist_shares.expires_on >= ${todayParameter}::date)`;
}
