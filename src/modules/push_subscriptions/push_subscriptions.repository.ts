import { AppError } from "../../core/models/AppError.model";
import { Database } from "../../core/models/Database.model";
import { PushSubscription, PushSubscriptionInsert } from "./push_subscriptions.types";



/*
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the subscriptions of a user: one for each of its browsers.
 * @param userId The ID of the user.
 * @returns The subscriptions of the user.
 * @throws AppError if the subscriptions cannot be retrieved.
 */
export async function selectPushSubscriptions(userId: number): Promise<PushSubscription[]> {
    const query = "SELECT * FROM push_subscriptions WHERE user_id = $1 ORDER BY id;";

    return await Database.execute<PushSubscription>({ text: query, values: [userId] });
}

/**
 * Gets the users who have at least one subscription.
 * @returns The IDs of the users.
 * @throws AppError if the users cannot be retrieved.
 */
export async function selectSubscribedUserIds(): Promise<number[]> {
    const query = "SELECT DISTINCT user_id FROM push_subscriptions ORDER BY user_id;";

    const rows = await Database.execute<{ user_id: number }>({ text: query, values: [] });
    return rows.map((row) => row.user_id);
}

/**
 * Counts the subscriptions of a user.
 * @param userId The ID of the user.
 * @returns The number of subscriptions of the user.
 * @throws AppError if the subscriptions cannot be counted.
 */
export async function countPushSubscriptions(userId: number): Promise<number> {
    const query = "SELECT count(*)::integer AS count FROM push_subscriptions WHERE user_id = $1;";

    const rows = await Database.execute<{ count: number }>({ text: query, values: [userId] });
    return rows[0].count;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates the subscription of a browser, or gives it to the user who has just subscribed on this browser.
 * @param userId The ID of the user.
 * @param subscription The subscription of the browser.
 * @returns The created subscription.
 * @throws AppError if the subscription cannot be created.
 */
export async function insertPushSubscription(userId: number, subscription: PushSubscriptionInsert): Promise<PushSubscription> {
    const query = `
        INSERT INTO push_subscriptions (endpoint, p256dh_key, auth_key, user_id)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (endpoint) DO UPDATE
        SET p256dh_key = EXCLUDED.p256dh_key, auth_key = EXCLUDED.auth_key, user_id = EXCLUDED.user_id
        RETURNING *;
    `;
    const values = [subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, userId];

    const rows = await Database.execute<PushSubscription>({ text: query, values });
    if (rows.length === 0) { throw new AppError("No push subscription inserted", 500); }

    return rows[0];
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes the subscription of a browser of a user.
 * @param userId The ID of the user.
 * @param endpoint The address of the browser at its push service.
 * @returns The deleted subscription.
 * @throws AppError 404 if the user has no subscription with this address.
 */
export async function deletePushSubscription(userId: number, endpoint: string): Promise<PushSubscription> {
    const query = "DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2 RETURNING *;";

    const rows = await Database.execute<PushSubscription>({ text: query, values: [endpoint, userId] });
    if (rows.length === 0) { throw new AppError("No push subscription deleted", 404); }

    return rows[0];
}
