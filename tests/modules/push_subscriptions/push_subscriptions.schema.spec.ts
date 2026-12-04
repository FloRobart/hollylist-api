import { PushSubscriptionsInsertSchema } from '../../../src/modules/push_subscriptions/push_subscriptions.schema';



const VALID_SUBSCRIPTION = {
    endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/test',
    keys: {
        p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
        auth: 'BTBZMqHH6r4Tts7J_aSIgg',
    },
};



/**
 * Schema of the subscription of a browser
 */
describe('Push subscriptions insert schema tests', () => {
    it('Accepts the push services of the browsers', () => {
        const endpoints = [
            VALID_SUBSCRIPTION.endpoint,
            'https://fcm.googleapis.com/fcm/send/test',
            'https://web.push.apple.com/test',
            'https://wns2-db5p.notify.windows.com/w/?token=test',
        ];

        for (const endpoint of endpoints) {
            expect(PushSubscriptionsInsertSchema.parse({ ...VALID_SUBSCRIPTION, endpoint }).endpoint).toBe(endpoint);
        }
    });


    it('Refuses any other server: the API would call it', () => {
        const endpoints = [
            'https://evil.example.com/test',
            'https://fcm.googleapis.com.example.com/test',
            'https://evilgoogleapis.com/test',
            'https://example.com/fcm.googleapis.com',
            'https://example.com#.googleapis.com',
            'http://fcm.googleapis.com/test',
            'https://127.0.0.1/test',
            'https://hollylist-database:5432/test',
            'file:///etc/passwd',
            `https://fcm.googleapis.com/${'a'.repeat(2048)}`,
            'not a url',
        ];

        for (const endpoint of endpoints) {
            expect(PushSubscriptionsInsertSchema.safeParse({ ...VALID_SUBSCRIPTION, endpoint }).success).toBe(false);
        }
    });


    it('Refuses the keys a browser cannot give', () => {
        const invalidKeys = [
            { ...VALID_SUBSCRIPTION.keys, p256dh: 'short' },
            { ...VALID_SUBSCRIPTION.keys, auth: 'short' },
            { ...VALID_SUBSCRIPTION.keys, auth: undefined },
            undefined,
        ];

        for (const keys of invalidKeys) {
            expect(PushSubscriptionsInsertSchema.safeParse({ ...VALID_SUBSCRIPTION, keys }).success).toBe(false);
        }
    });
});
