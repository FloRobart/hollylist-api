import crypto from 'node:crypto';
import webPush, { WebPushError } from 'web-push';
import AppConfig from '../../config/AppConfig';
import * as logger from '../utils/logger';
import { PushSubscription } from '../../modules/push_subscriptions/push_subscriptions.types';



/* Elliptic curve of the keys of Web Push, as named by Node */
const WEB_PUSH_CURVE = 'prime256v1';

/* Time during which the push service keeps a notification for a browser that is closed, in seconds */
const NOTIFICATION_LIFETIME = 3 * 24 * 60 * 60;

/* Maximum wait for an answer of a push service, in milliseconds */
const PUSH_REQUEST_TIMEOUT = 10_000;

/* Answers of a push service for a browser that no longer exists, or that no longer wants notifications */
const EXPIRED_SUBSCRIPTION_STATUSES = [404, 410];



/**
 * Notification shown by a browser.
 */
export type WebPushNotification = {
    title: string;
    body: string;

    /* Page of the application opened by the notification */
    path: string;
};

/**
 * What happened to a notification. An expired subscription can be deleted: it will never work again.
 */
export type WebPushResult = 'sent' | 'expired' | 'failed';



/**
 * Tells whether the API can send notifications to the browsers: it needs its private key.
 * @returns true if the private key is set
 */
export function isWebPushEnabled(): boolean {
    return AppConfig.web_push_private_key !== '';
}

/**
 * Gives the public key of the API, which a browser needs to subscribe. It is computed from the private key.
 * @returns The public key in base64url, or null if the private key is not set
 */
export function getWebPushPublicKey(): string | null {
    if (!isWebPushEnabled()) return null;

    const keyPair = crypto.createECDH(WEB_PUSH_CURVE);
    keyPair.setPrivateKey(Buffer.from(AppConfig.web_push_private_key, 'base64url'));

    return keyPair.getPublicKey('base64url');
}

/**
 * Sends a notification to a browser. Never throws: a browser that cannot be reached must not keep
 * the other ones from being notified.
 * @param subscription The subscription of the browser
 * @param notification The notification
 * @returns What happened to the notification
 */
export async function sendWebPush(subscription: PushSubscription, notification: WebPushNotification): Promise<WebPushResult> {
    const publicKey = getWebPushPublicKey();
    if (publicKey === null) return 'failed';

    try {
        await webPush.sendNotification(
            {
                endpoint: subscription.endpoint,
                keys: { p256dh: subscription.p256dh_key, auth: subscription.auth_key },
            },
            JSON.stringify(notification),
            {
                vapidDetails: { subject: AppConfig.web_push_contact, publicKey, privateKey: AppConfig.web_push_private_key },
                TTL: NOTIFICATION_LIFETIME,
                timeout: PUSH_REQUEST_TIMEOUT,
            },
        );

        return 'sent';
    } catch (error) {
        return toFailedResult(error);
    }
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Reads why a notification could not be sent.
 * @param error The error thrown by the sending
 * @returns The result of the sending
 */
function toFailedResult(error: unknown): WebPushResult {
    const statusCode = error instanceof WebPushError ? error.statusCode : null;
    if (statusCode !== null && EXPIRED_SUBSCRIPTION_STATUSES.includes(statusCode)) { return 'expired'; }

    /* The endpoint is not logged: whoever knows it can try to notify the browser */
    logger.warning('Notification not sent :', error instanceof Error ? error.message : error, `(HTTP status: ${statusCode})`);
    return 'failed';
}
