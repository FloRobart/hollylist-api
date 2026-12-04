import webPush, { WebPushError } from 'web-push';
import AppConfig from '../../../src/config/AppConfig';
import { getWebPushPublicKey, isWebPushEnabled, sendWebPush } from '../../../src/core/push/web_push_sender';
import { PushSubscription } from '../../../src/modules/push_subscriptions/push_subscriptions.types';



/* The refused notifications are expected: nothing needs to be printed */
jest.mock('../../../src/core/utils/logger');

const KEY_PAIR = webPush.generateVAPIDKeys();

const SUBSCRIPTION: PushSubscription = {
    id: 1,
    endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/test',
    p256dh_key: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    auth_key: 'BTBZMqHH6r4Tts7J_aSIgg',
    user_id: 42,
    created_at: new Date(),
    updated_at: new Date(),
};

const NOTIFICATION = { title: 'Noël dans 1 semaine', body: 'C\'est le vendredi 25 décembre.', path: '/events/1' };



/**
 * Web push sender tests
 */
describe('Web push sender tests', () => {
    let sendMock: jest.SpyInstance;


    beforeEach(() => {
        setPrivateKey(KEY_PAIR.privateKey);
        sendMock = jest.spyOn(webPush, 'sendNotification').mockResolvedValue({ statusCode: 201, body: '', headers: {} });
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Computes the public key from the private one', () => {
        expect(isWebPushEnabled()).toBe(true);
        expect(getWebPushPublicKey()).toBe(KEY_PAIR.publicKey);
    });


    it('Sends nothing without a private key', async () => {
        setPrivateKey('');

        expect(isWebPushEnabled()).toBe(false);
        expect(getWebPushPublicKey()).toBeNull();
        await expect(sendWebPush(SUBSCRIPTION, NOTIFICATION)).resolves.toBe('failed');
        expect(sendMock).not.toHaveBeenCalled();
    });


    it('Sends the notification to the browser, signed by the API', async () => {
        await expect(sendWebPush(SUBSCRIPTION, NOTIFICATION)).resolves.toBe('sent');

        const [subscription, payload, options] = sendMock.mock.calls[0];
        expect(subscription).toEqual({
            endpoint: SUBSCRIPTION.endpoint,
            keys: { p256dh: SUBSCRIPTION.p256dh_key, auth: SUBSCRIPTION.auth_key },
        });
        expect(JSON.parse(payload)).toEqual(NOTIFICATION);
        expect(options.vapidDetails.privateKey).toBe(KEY_PAIR.privateKey);
        expect(options.vapidDetails.publicKey).toBe(KEY_PAIR.publicKey);
        expect(options.timeout).toBeGreaterThan(0);
    });


    it('Recognizes a browser that no longer wants notifications', async () => {
        for (const statusCode of [404, 410]) {
            sendMock.mockRejectedValue(buildRefusal(statusCode));

            await expect(sendWebPush(SUBSCRIPTION, NOTIFICATION)).resolves.toBe('expired');
        }
    });


    it('Never throws when the push service fails', async () => {
        for (const error of [buildRefusal(500), buildRefusal(429), new Error('socket hang up')]) {
            sendMock.mockRejectedValue(error);

            await expect(sendWebPush(SUBSCRIPTION, NOTIFICATION)).resolves.toBe('failed');
        }
    });
});



/*=========*/
/* HELPERS */
/*=========*/
/**
 * Replaces the private key of the configuration.
 * @param privateKey The private key
 */
function setPrivateKey(privateKey: string): void {
    Object.assign(AppConfig, { web_push_private_key: privateKey });
}

/**
 * Builds the answer of a push service that refuses a notification.
 * @param statusCode The HTTP status of the answer
 * @returns The error thrown by the library
 */
function buildRefusal(statusCode: number): WebPushError {
    return new WebPushError('Received unexpected response code', statusCode, {}, '', SUBSCRIPTION.endpoint);
}
