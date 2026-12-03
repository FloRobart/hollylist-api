import * as WebPushSender from '../../../src/core/push/web_push_sender';
import * as PushSubscriptionsRepository from '../../../src/modules/push_subscriptions/push_subscriptions.repository';
import * as PushSubscriptionsService from '../../../src/modules/push_subscriptions/push_subscriptions.service';
import { PushSubscription, PushSubscriptionInsert } from '../../../src/modules/push_subscriptions/push_subscriptions.types';



const USER_ID = 42;

const SUBSCRIPTION_INSERT: PushSubscriptionInsert = {
    endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/first',
    keys: { p256dh: 'public key', auth: 'secret' },
};

const SUBSCRIPTION_ROW: PushSubscription = {
    id: 1,
    endpoint: SUBSCRIPTION_INSERT.endpoint,
    p256dh_key: 'public key',
    auth_key: 'secret',
    user_id: USER_ID,
    created_at: new Date('2026-11-01T10:00:00.000Z'),
    updated_at: new Date('2026-11-01T10:00:00.000Z'),
};

const NOTIFICATION = { title: 'Noël dans 1 semaine', body: 'C\'est le vendredi 25 décembre.', path: '/events/1' };



/**
 * Push subscriptions service tests
 */
describe('Push subscriptions service tests', () => {
    let deleteMock: jest.SpyInstance;


    beforeEach(() => {
        deleteMock = jest.spyOn(PushSubscriptionsRepository, 'deletePushSubscription').mockResolvedValue(SUBSCRIPTION_ROW);
        jest.spyOn(PushSubscriptionsRepository, 'selectPushSubscriptions').mockResolvedValue([
            SUBSCRIPTION_ROW,
            { ...SUBSCRIPTION_ROW, id: 2, endpoint: 'https://fcm.googleapis.com/fcm/send/second' },
        ]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Subscribes a browser while the user is under the limit', async () => {
        jest.spyOn(PushSubscriptionsRepository, 'countPushSubscriptions').mockResolvedValue(0);
        jest.spyOn(PushSubscriptionsRepository, 'insertPushSubscription').mockResolvedValue(SUBSCRIPTION_ROW);

        await expect(PushSubscriptionsService.insertPushSubscription(USER_ID, SUBSCRIPTION_INSERT)).resolves.toEqual(SUBSCRIPTION_ROW);
    });


    it('Refuses a new browser with 403 once the user has reached the limit', async () => {
        jest.spyOn(PushSubscriptionsRepository, 'countPushSubscriptions').mockResolvedValue(PushSubscriptionsService.MAX_PUSH_SUBSCRIPTIONS_PER_USER);
        const insertMock = jest.spyOn(PushSubscriptionsRepository, 'insertPushSubscription');

        await expect(PushSubscriptionsService.insertPushSubscription(USER_ID, SUBSCRIPTION_INSERT)).rejects.toMatchObject({ httpStatus: 403 });
        expect(insertMock).not.toHaveBeenCalled();
    });


    it('Notifies every browser of the user', async () => {
        const sendMock = jest.spyOn(WebPushSender, 'sendWebPush').mockResolvedValue('sent');

        await expect(PushSubscriptionsService.notifyUser(USER_ID, NOTIFICATION)).resolves.toBe(true);
        expect(sendMock).toHaveBeenCalledTimes(2);
        expect(deleteMock).not.toHaveBeenCalled();
    });


    it('Forgets a browser that no longer wants notifications, and only this one', async () => {
        jest.spyOn(WebPushSender, 'sendWebPush').mockResolvedValueOnce('expired').mockResolvedValueOnce('sent');

        await expect(PushSubscriptionsService.notifyUser(USER_ID, NOTIFICATION)).resolves.toBe(true);
        expect(deleteMock).toHaveBeenCalledTimes(1);
        expect(deleteMock).toHaveBeenCalledWith(USER_ID, SUBSCRIPTION_ROW.endpoint);
    });


    it('Tells when no browser got the notification', async () => {
        jest.spyOn(WebPushSender, 'sendWebPush').mockResolvedValue('failed');

        await expect(PushSubscriptionsService.notifyUser(USER_ID, NOTIFICATION)).resolves.toBe(false);
        expect(deleteMock).not.toHaveBeenCalled();
    });
});
