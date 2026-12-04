import { AppError } from '../../core/models/AppError.model';
import { getWebPushPublicKey, sendWebPush, WebPushNotification, WebPushResult } from '../../core/push/web_push_sender';
import * as PushSubscriptionsRepository from './push_subscriptions.repository';
import { PushSubscriptionsSchema } from './push_subscriptions.schema';
import { PushPublicKey, PushSubscription, PushSubscriptionDelete, PushSubscriptionInsert } from './push_subscriptions.types';



/* Far above the number of browsers of a person: only there so that a single account cannot fill the database */
export const MAX_PUSH_SUBSCRIPTIONS_PER_USER = 50;



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the public key of the API, which a browser needs to subscribe.
 * @returns The public key, null when the API cannot send notifications.
 */
export function selectPublicKey(): PushPublicKey {
    return { public_key: getWebPushPublicKey() };
}

/**
 * Gets the users who have enabled the notifications on at least one browser.
 * @returns The IDs of the users.
 * @throws AppError if the users cannot be retrieved.
 */
export async function selectSubscribedUserIds(): Promise<number[]> {
    return await PushSubscriptionsRepository.selectSubscribedUserIds();
}


/*========*/
/* INSERT */
/*========*/
/**
 * Subscribes a browser of a user to the notifications.
 * @param userId The ID of the user.
 * @param subscription The subscription of the browser.
 * @returns The created subscription.
 * @throws AppError 403 if the user already has MAX_PUSH_SUBSCRIPTIONS_PER_USER subscriptions.
 */
export async function insertPushSubscription(userId: number, subscription: PushSubscriptionInsert): Promise<PushSubscription> {
    await checkPushSubscriptionsLimit(userId);

    const insertedSubscription = await PushSubscriptionsRepository.insertPushSubscription(userId, subscription);
    return parsePushSubscription(insertedSubscription, "inserted");
}


/*========*/
/* DELETE */
/*========*/
/**
 * Unsubscribes a browser of a user from the notifications.
 * @param userId The ID of the user.
 * @param subscription The subscription to delete.
 * @returns The deleted subscription.
 * @throws AppError 404 if the user has no such subscription.
 */
export async function deletePushSubscription(userId: number, subscription: PushSubscriptionDelete): Promise<PushSubscription> {
    const deletedSubscription = await PushSubscriptionsRepository.deletePushSubscription(userId, subscription.endpoint);
    return parsePushSubscription(deletedSubscription, "deleted");
}


/*======*/
/* SEND */
/*======*/
/**
 * Sends a notification to every browser of a user. The subscriptions that no longer work are deleted.
 * @param userId The ID of the user.
 * @param notification The notification.
 * @returns true if at least one browser got it.
 * @throws AppError if the subscriptions cannot be read or deleted.
 */
export async function notifyUser(userId: number, notification: WebPushNotification): Promise<boolean> {
    const subscriptions = await PushSubscriptionsRepository.selectPushSubscriptions(userId);
    const results = await Promise.all(
        subscriptions.map((subscription) => notifyBrowser(subscription, notification)),
    );

    return results.includes('sent');
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Sends a notification to a browser, and deletes its subscription if it no longer works.
 * @param subscription The subscription of the browser.
 * @param notification The notification.
 * @returns What happened to the notification.
 * @throws AppError if the subscription cannot be deleted.
 */
async function notifyBrowser(subscription: PushSubscription, notification: WebPushNotification): Promise<WebPushResult> {
    const result = await sendWebPush(subscription, notification);
    if (result !== 'expired') { return result; }

    await PushSubscriptionsRepository.deletePushSubscription(subscription.user_id, subscription.endpoint);
    return result;
}

/**
 * Refuses a new subscription to a user who already has MAX_PUSH_SUBSCRIPTIONS_PER_USER subscriptions.
 * @param userId The ID of the user.
 * @throws AppError 403 if the user has reached the limit.
 */
async function checkPushSubscriptionsLimit(userId: number): Promise<void> {
    const subscriptionsCount = await PushSubscriptionsRepository.countPushSubscriptions(userId);
    if (subscriptionsCount < MAX_PUSH_SUBSCRIPTIONS_PER_USER) return;

    throw new AppError(`A user cannot have more than ${MAX_PUSH_SUBSCRIPTIONS_PER_USER} push subscriptions`, 403);
}

/**
 * Checks a subscription written in the database, before it is sent to the client.
 * @param subscription The subscription returned by the repository.
 * @param action What was done to the subscription, for the error message.
 * @returns The checked subscription.
 * @throws AppError 500 if the subscription does not match the schema, although the write succeeded.
 */
function parsePushSubscription(subscription: PushSubscription, action: string): PushSubscription {
    const parsedSubscription = PushSubscriptionsSchema.safeParse(subscription);
    if (!parsedSubscription.success) {
        throw new AppError(`Failed to parse push subscription (push subscription ${action} successfully)`, 500);
    }

    return parsedSubscription.data;
}
