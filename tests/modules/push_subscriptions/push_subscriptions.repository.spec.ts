import { Database } from '../../../src/core/models/Database.model';
import * as PushSubscriptionsRepository from '../../../src/modules/push_subscriptions/push_subscriptions.repository';



const USER_ID = 42;
const ENDPOINT = 'https://updates.push.services.mozilla.com/wpush/v2/test';



/**
 * Push subscriptions repository tests
 */
describe('Push subscriptions repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([{ id: 1, user_id: USER_ID }]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Gives a browser to the last user who subscribed on it', async () => {
        await PushSubscriptionsRepository.insertPushSubscription(USER_ID, { endpoint: ENDPOINT, keys: { p256dh: 'key', auth: 'secret' } });

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('ON CONFLICT (endpoint) DO UPDATE');
        expect(query.text).toContain('user_id = EXCLUDED.user_id');
        expect(query.values).toEqual([ENDPOINT, 'key', 'secret', USER_ID]);
    });


    it('Deletes a subscription only if it belongs to the user', async () => {
        await PushSubscriptionsRepository.deletePushSubscription(USER_ID, ENDPOINT);

        expect(executeMock).toHaveBeenCalledWith({
            text: expect.stringContaining('WHERE endpoint = $1 AND user_id = $2'),
            values: [ENDPOINT, USER_ID],
        });
    });


    it('Answers 404 when the user has no such subscription', async () => {
        executeMock.mockResolvedValue([]);

        await expect(PushSubscriptionsRepository.deletePushSubscription(USER_ID, ENDPOINT)).rejects.toMatchObject({ httpStatus: 404 });
    });


    it('Lists each subscribed user once', async () => {
        executeMock.mockResolvedValue([{ user_id: 7 }, { user_id: 42 }]);

        await expect(PushSubscriptionsRepository.selectSubscribedUserIds()).resolves.toEqual([7, 42]);
        expect(executeMock.mock.calls[0][0].text).toContain('SELECT DISTINCT user_id');
    });
});
