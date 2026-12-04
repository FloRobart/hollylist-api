import { AppError } from "../../core/models/AppError.model";
import { Database } from "../../core/models/Database.model";



/*
 * A user has at most one secret link to its wishlist.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the token of the secret link of a user.
 * @param userId The ID of the user.
 * @returns The token, or null if the wishlist of the user is not shared.
 * @throws AppError if the token cannot be retrieved.
 */
export async function selectShareToken(userId: number): Promise<string | null> {
    const query = "SELECT share_token FROM wishlist_shares WHERE user_id = $1;";

    const rows = await Database.execute<{ share_token: string }>({ text: query, values: [userId] });
    return rows[0]?.share_token ?? null;
}


/*========*/
/* UPSERT */
/*========*/
/**
 * Gives a new secret link to the wishlist of a user. The former link, if any, stops working.
 * @param userId The ID of the user.
 * @param shareToken The token of the new link.
 * @param ownerName The name of the user, shown to its relatives.
 * @returns The token of the new link.
 * @throws AppError if the link cannot be saved.
 */
export async function upsertShareToken(userId: number, shareToken: string, ownerName: string): Promise<string> {
    const query = `
        INSERT INTO wishlist_shares (user_id, share_token, owner_name)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_id) DO UPDATE
        SET share_token = EXCLUDED.share_token, owner_name = EXCLUDED.owner_name
        RETURNING share_token;
    `;

    const rows = await Database.execute<{ share_token: string }>({ text: query, values: [userId, shareToken, ownerName] });
    return rows[0].share_token;
}


/*========*/
/* DELETE */
/*========*/
/**
 * Stops sharing the wishlist of a user: its secret link stops working.
 * The wishes and their reservations are kept.
 * @param userId The ID of the user.
 * @throws AppError 404 if the wishlist of the user is not shared.
 */
export async function deleteShare(userId: number): Promise<void> {
    const query = "DELETE FROM wishlist_shares WHERE user_id = $1 RETURNING user_id;";

    const rows = await Database.execute({ text: query, values: [userId] });
    if (rows.length === 0) { throw new AppError("No shared wishlist deleted", 404); }
}
