import { Database } from '../../../src/core/models/Database.model';
import * as RemindersRepository from '../../../src/modules/reminders/reminders.repository';
import { Reminder } from '../../../src/modules/reminders/reminders.types';



const USER_ID = 42;

const REMINDER: Reminder = {
    event_id: 10,
    occurrence_date: '2026-12-25',
    reminder_date: '2026-12-18',
    title: 'Noël dans 1 semaine',
    body: 'C\'est le vendredi 25 décembre.',
    path: '/events/10',
};



/**
 * Reminders repository tests
 */
describe('Reminders repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([{ event_id: 10 }]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Writes down a reminder once', async () => {
        await expect(RemindersRepository.insertSentReminder(USER_ID, REMINDER)).resolves.toBe(true);

        executeMock.mockResolvedValue([]);
        await expect(RemindersRepository.insertSentReminder(USER_ID, REMINDER)).resolves.toBe(false);

        expect(executeMock).toHaveBeenCalledWith({
            text: expect.stringContaining('ON CONFLICT DO NOTHING'),
            values: [10, '2026-12-25', '2026-12-18', USER_ID],
        });
    });


    it('Never writes down the texts of a reminder', async () => {
        await RemindersRepository.insertSentReminder(USER_ID, REMINDER);

        expect(JSON.stringify(executeMock.mock.calls)).not.toContain(REMINDER.title);
    });


    it('Forgets only this reminder', async () => {
        await RemindersRepository.deleteSentReminder(USER_ID, REMINDER);

        expect(executeMock).toHaveBeenCalledWith({
            text: expect.stringContaining('WHERE event_id = $1 AND occurrence_date = $2 AND reminder_date = $3 AND user_id = $4'),
            values: [10, '2026-12-25', '2026-12-18', USER_ID],
        });
    });
});
