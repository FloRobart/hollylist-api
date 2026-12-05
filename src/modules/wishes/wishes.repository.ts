import { AppError } from "../../core/models/AppError.model";
import { Database, QueryValue } from "../../core/models/Database.model";
import { Wish, WishInsert, WishUpdate } from "./wishes.types";



/*
 * Every query names the user: a user only ever reaches its own wishes.
 * None of them reads the reservations of the relatives, which must stay a surprise.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/**
 * Row of the wishes table, as returned by PostgreSQL: a NUMERIC column comes as a string,
 * which keeps the exact value of the price.
 */
type WishRow = Omit<Wish, 'price'> & { price: string };



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the wishes of a user, of all its wishlists.
 * @param userId The ID of the user.
 * @returns The wishes of the user, in the order of their creation.
 * @throws AppError if the wishes cannot be retrieved.
 */
export async function selectWishes(userId: number): Promise<Wish[]> {
    const query = "SELECT * FROM wishes WHERE user_id = $1 ORDER BY id;";

    const rows = await Database.execute<WishRow>({ text: query, values: [userId] });
    return rows.map(toWish);
}

/**
 * Counts the wishes of a user.
 * @param userId The ID of the user.
 * @returns The number of wishes of the user.
 * @throws AppError if the wishes cannot be counted.
 */
export async function countWishes(userId: number): Promise<number> {
    const query = "SELECT count(*)::integer AS count FROM wishes WHERE user_id = $1;";

    const rows = await Database.execute<{ count: number }>({ text: query, values: [userId] });
    return rows[0].count;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates a wish in a wishlist of a user.
 * The wish is only written if the wishlist is one of the user: the foreign key would refuse it
 * anyway, but with an error the client could not tell from a failure of the database.
 * @param userId The ID of the user.
 * @param wish The wish to create.
 * @returns The created wish.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function insertWish(userId: number, wish: WishInsert): Promise<Wish> {
    const query = `
        INSERT INTO wishes (wish_name, wish_description, price, link, wishlist_id, user_id)
        SELECT $1::varchar, $2::text, $3::numeric, $4::varchar, wishlists.id, wishlists.user_id
        FROM wishlists
        WHERE wishlists.id = $5 AND wishlists.user_id = $6
        RETURNING *;
    `;

    const values = [...toValues(wish), wish.wishlist_id, userId];

    const rows = await Database.execute<WishRow>({ text: query, values });
    if (rows.length === 0) { throw new AppError("Wishlist not found", 404); }

    return toWish(rows[0]);
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of a wish of a user. A reservation made by a relative is kept.
 * @param userId The ID of the user.
 * @param wishId The ID of the wish to update.
 * @param wish The new fields of the wish.
 * @returns The updated wish.
 * @throws AppError 404 if the user has no wish with this ID.
 */
export async function updateWish(userId: number, wishId: number, wish: WishUpdate): Promise<Wish> {
    const query = `
        UPDATE wishes
        SET wish_name = $1, wish_description = $2, price = $3, link = $4
        WHERE id = $6 AND user_id = $5
        RETURNING *;
    `;

    const rows = await Database.execute<WishRow>({ text: query, values: [...toValues(wish), userId, wishId] });
    if (rows.length === 0) { throw new AppError("No wish updated", 404); }

    return toWish(rows[0]);
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes a wish of a user. The database deletes its reservation with it.
 * @param userId The ID of the user.
 * @param wishId The ID of the wish to delete.
 * @returns The deleted wish.
 * @throws AppError 404 if the user has no wish with this ID.
 */
export async function deleteWish(userId: number, wishId: number): Promise<Wish> {
    const query = "DELETE FROM wishes WHERE id = $1 AND user_id = $2 RETURNING *;";

    const rows = await Database.execute<WishRow>({ text: query, values: [wishId, userId] });
    if (rows.length === 0) { throw new AppError("No wish deleted", 404); }

    return toWish(rows[0]);
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Lists the fields of a wish, as the parameters $1 to $4 of the queries that write it.
 * @param wish The wish.
 * @returns The parameters.
 */
function toValues(wish: WishUpdate): QueryValue[] {
    return [
        wish.wish_name,
        wish.wish_description,
        wish.price,
        wish.link,
    ];
}

/**
 * Converts a row of the wishes table into a wish, with its price as a number.
 * @param row The row returned by PostgreSQL.
 * @returns The wish.
 */
function toWish(row: WishRow): Wish {
    return { ...row, price: Number(row.price) };
}
