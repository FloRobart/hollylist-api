import AppConfig from '../../../src/config/AppConfig';
import { startSendRemindersJob } from '../../../src/core/cron/send_reminders.job';
import * as RemindersService from '../../../src/modules/reminders/reminders.service';



/* The failures are expected in these tests: nothing needs to be printed */
jest.mock('../../../src/core/utils/logger');

const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;



/**
 * Job of the reminders tests
 */
describe('Send reminders job tests', () => {
    let sendMock: jest.SpyInstance;


    beforeEach(() => {
        jest.useFakeTimers();
        Object.assign(AppConfig, { web_push_private_key: 'a private key', time_zone: 'Europe/Paris' });
        sendMock = jest.spyOn(RemindersService, 'sendDueReminders').mockResolvedValue();
    });


    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });


    it('Sends the reminders at the start, then every hour', () => {
        jest.setSystemTime(new Date('2026-12-18T09:30:00+01:00'));

        startSendRemindersJob();
        expect(sendMock).toHaveBeenCalledTimes(1);

        jest.advanceTimersByTime(2 * ONE_HOUR_IN_MILLISECONDS);
        expect(sendMock).toHaveBeenCalledTimes(3);
    });


    it('Waits for the morning, and stops in the evening', () => {
        jest.setSystemTime(new Date('2026-12-18T03:30:00+01:00'));

        startSendRemindersJob();
        expect(sendMock).not.toHaveBeenCalled();

        jest.advanceTimersByTime(6 * ONE_HOUR_IN_MILLISECONDS);
        expect(sendMock).toHaveBeenCalledTimes(1);

        sendMock.mockClear();
        jest.advanceTimersByTime(24 * ONE_HOUR_IN_MILLISECONDS);
        expect(sendMock).toHaveBeenCalledTimes(12);
    });


    it('Keeps running after a failure', async () => {
        jest.setSystemTime(new Date('2026-12-18T09:30:00+01:00'));
        sendMock.mockRejectedValue(new Error('Database unknown error'));

        startSendRemindersJob();
        await jest.advanceTimersByTimeAsync(ONE_HOUR_IN_MILLISECONDS);

        expect(sendMock).toHaveBeenCalledTimes(2);
    });


    it('Does not start without the private key of the API', () => {
        jest.setSystemTime(new Date('2026-12-18T09:30:00+01:00'));
        Object.assign(AppConfig, { web_push_private_key: '' });

        startSendRemindersJob();
        jest.advanceTimersByTime(ONE_HOUR_IN_MILLISECONDS);

        expect(sendMock).not.toHaveBeenCalled();
    });
});
