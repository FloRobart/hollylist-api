import * as EventsService from '../../../src/modules/events/events.service';
import { EventPeople, EventRow } from '../../../src/modules/events/events.types';
import * as GiftsService from '../../../src/modules/gifts/gifts.service';
import { Gift } from '../../../src/modules/gifts/gifts.types';
import * as PushSubscriptionsService from '../../../src/modules/push_subscriptions/push_subscriptions.service';
import * as RemindersRepository from '../../../src/modules/reminders/reminders.repository';
import * as RemindersService from '../../../src/modules/reminders/reminders.service';



/* The failures are expected in these tests: nothing needs to be printed */
jest.mock('../../../src/core/utils/logger');

const USER_ID = 42;

const MARIE: EventPeople = { people_id: 1, first_name: 'Marie', date_of_birth: '1990-12-31', is_birth_year_known: true };
const PAUL: EventPeople = { people_id: 2, first_name: 'Paul', date_of_birth: null, is_birth_year_known: true };

const CHRISTMAS = buildEvent({ id: 10, event_type: 'christmas', is_yearly: true, peoples: [MARIE, PAUL] });
const BIRTHDAYS = buildEvent({ id: 11, event_type: 'birthday', is_yearly: true, peoples: [MARIE, PAUL] });



/**
 * Reminders to come
 */
describe('Reminders to come tests', () => {
    beforeEach(() => {
        setToday('2026-11-20');
    });


    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });


    it('Announces an event 1 month and 1 week before its date', async () => {
        mockData([CHRISTMAS]);

        const reminders = await RemindersService.selectReminders(USER_ID);

        expect(reminders.map(({ reminder_date, title }) => [reminder_date, title])).toEqual([
            ['2026-11-25', 'Noël dans 1 mois'],
            ['2026-12-18', 'Noël dans 1 semaine'],
        ]);
    });


    it('Announces each birthday on its own date, except the ones nobody knows', async () => {
        mockData([BIRTHDAYS]);

        const reminders = await RemindersService.selectReminders(USER_ID);

        expect(reminders.map(({ reminder_date, title, path }) => [reminder_date, title, path])).toEqual([
            ['2026-11-30', 'Anniversaire de Marie dans 1 mois', '/peoples/1'],
            ['2026-12-24', 'Anniversaire de Marie dans 1 semaine', '/peoples/1'],
        ]);
    });


    it('Announces together the people born on the same day', async () => {
        mockData([{ ...BIRTHDAYS, peoples: [MARIE, { ...PAUL, date_of_birth: '1992-12-31' }] }]);

        const [reminder] = await RemindersService.selectReminders(USER_ID);

        expect(reminder.title).toBe('Anniversaire de Marie et Paul dans 1 mois');
        expect(reminder.path).toBe('/events/11');
    });


    it('Sorts the reminders of every event, from the closest to the furthest', async () => {
        mockData([CHRISTMAS, BIRTHDAYS]);

        const reminders = await RemindersService.selectReminders(USER_ID);

        expect(reminders.map((reminder) => reminder.reminder_date)).toEqual(['2026-11-25', '2026-11-30', '2026-12-18', '2026-12-24']);
    });


    it('Leaves out the reminders whose date is over', async () => {
        setToday('2026-12-01');
        mockData([CHRISTMAS]);

        const reminders = await RemindersService.selectReminders(USER_ID);

        expect(reminders.map((reminder) => reminder.reminder_date)).toEqual(['2026-12-18']);
    });


    it('Says nothing of an event without date, over, or of the calendar but for nobody', async () => {
        mockData([
            buildEvent({ event_type: 'birth', event_date: null, peoples: [MARIE] }),
            buildEvent({ event_type: 'wedding', event_date: '2026-11-19', peoples: [MARIE] }),
            { ...CHRISTMAS, peoples: [] },
        ]);

        await expect(RemindersService.selectReminders(USER_ID)).resolves.toEqual([]);
    });


    it('Announces an event of the user even for nobody', async () => {
        mockData([buildEvent({ event_type: 'party', event_name: 'Soirée jeux', event_date: '2027-01-10', peoples: [] })]);

        await expect(RemindersService.selectReminders(USER_ID)).resolves.toHaveLength(2);
    });


    it('Counts the gifts of the right year for an event that comes back', async () => {
        mockData([{ ...CHRISTMAS, peoples: [MARIE] }], [
            buildGift({ event_id: 10, gift_year: 2025, is_purchased: true }),
            buildGift({ event_id: 10, gift_year: 2026, is_purchased: false }),
        ]);

        const [reminder] = await RemindersService.selectReminders(USER_ID);

        expect(reminder.body).toContain('Le cadeau est choisi, il reste à l\'acheter.');
    });


    it('Counts the ideas, whatever their event', async () => {
        mockData([{ ...CHRISTMAS, peoples: [MARIE] }], [buildGift({}), buildGift({ event_id: 11 }), buildGift({ people_id: 2 })]);

        const [reminder] = await RemindersService.selectReminders(USER_ID);

        expect(reminder.body).toContain('Pas encore de cadeau, mais 2 idées sont notées.');
    });


    it('Counts any gift that is more than an idea for an event that happens once', async () => {
        const wedding = buildEvent({ id: 12, event_type: 'wedding', event_date: '2027-01-10', peoples: [MARIE] });
        mockData([wedding], [buildGift({ event_id: 12, is_purchased: true }), buildGift({ event_id: 12 })]);

        const [reminder] = await RemindersService.selectReminders(USER_ID);

        expect(reminder.body).toContain('Le cadeau est prêt.');
    });


    it('Never names a gift: the person it is for may see the screen', async () => {
        mockData([CHRISTMAS], [buildGift({ gift_name: 'Casque audio', event_id: 10, gift_year: 2026 })]);

        const reminders = await RemindersService.selectReminders(USER_ID);

        expect(JSON.stringify(reminders)).not.toContain('Casque audio');
    });
});



/**
 * Reminders sent to the browsers
 */
describe('Due reminders tests', () => {
    let insertMock: jest.SpyInstance;
    let deleteMock: jest.SpyInstance;
    let notifyMock: jest.SpyInstance;


    beforeEach(() => {
        jest.spyOn(PushSubscriptionsService, 'selectSubscribedUserIds').mockResolvedValue([USER_ID]);
        insertMock = jest.spyOn(RemindersRepository, 'insertSentReminder').mockResolvedValue(true);
        deleteMock = jest.spyOn(RemindersRepository, 'deleteSentReminder').mockResolvedValue();
        notifyMock = jest.spyOn(PushSubscriptionsService, 'notifyUser').mockResolvedValue(true);
        mockData([CHRISTMAS]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });


    it('Sends the reminders of the day', async () => {
        setToday('2026-11-25');

        await RemindersService.sendDueReminders();

        expect(notifyMock).toHaveBeenCalledTimes(1);
        expect(notifyMock).toHaveBeenCalledWith(USER_ID, {
            title: 'Noël dans 1 mois',
            body: 'C\'est le vendredi 25 décembre. Il manque un cadeau pour Marie et Paul.',
            path: '/events/10',
        });
    });


    it('Sends nothing on the other days', async () => {
        for (const today of ['2026-11-24', '2026-11-29', '2026-12-17', '2026-12-25']) {
            setToday(today);

            await RemindersService.sendDueReminders();
        }

        expect(notifyMock).not.toHaveBeenCalled();
    });


    it('Catches up a few days later when the API was stopped, with the right number of days', async () => {
        setToday('2026-12-20');

        await RemindersService.sendDueReminders();

        expect(notifyMock).toHaveBeenCalledWith(USER_ID, expect.objectContaining({ title: 'Noël dans 5 jours' }));
    });


    it('Never sends a reminder twice', async () => {
        setToday('2026-11-25');
        insertMock.mockResolvedValue(false);

        await RemindersService.sendDueReminders();

        expect(notifyMock).not.toHaveBeenCalled();
    });


    it('Tries again later when no browser got the reminder', async () => {
        setToday('2026-11-25');
        notifyMock.mockResolvedValue(false);

        await RemindersService.sendDueReminders();

        expect(deleteMock).toHaveBeenCalledWith(USER_ID, expect.objectContaining({ event_id: 10, reminder_date: '2026-11-25' }));
    });


    it('Reminds the next users even when one of them fails', async () => {
        setToday('2026-11-25');
        jest.spyOn(PushSubscriptionsService, 'selectSubscribedUserIds').mockResolvedValue([7, USER_ID]);
        jest.spyOn(GiftsService, 'selectGifts').mockRejectedValueOnce(new Error('Database unknown error')).mockResolvedValueOnce([]);

        await RemindersService.sendDueReminders();

        expect(notifyMock).toHaveBeenCalledTimes(1);
        expect(notifyMock).toHaveBeenCalledWith(USER_ID, expect.anything());
    });
});



/*=========*/
/* HELPERS */
/*=========*/
/**
 * Changes the current day.
 * @param today The day
 */
function setToday(today: string): void {
    jest.useFakeTimers().setSystemTime(new Date(`${today}T12:00:00Z`));
}

/**
 * Replaces the events and the gifts of the user.
 * @param events The events
 * @param gifts The gifts
 */
function mockData(events: EventRow[], gifts: Gift[] = []): void {
    jest.spyOn(EventsService, 'selectEventRows').mockResolvedValue(events);
    jest.spyOn(GiftsService, 'selectGifts').mockResolvedValue(gifts);
}

/**
 * Builds an event.
 * @param fields The fields that matter
 * @returns The event
 */
function buildEvent(fields: Partial<EventRow>): EventRow {
    return {
        id: 1,
        event_type: 'party',
        event_name: null,
        event_description: null,
        event_date: null,
        is_yearly: false,
        peoples: [],
        user_id: USER_ID,
        created_at: new Date(),
        updated_at: new Date(),
        ...fields,
    };
}

/**
 * Builds a gift: an idea for Marie, unless the fields say otherwise.
 * @param fields The fields that matter
 * @returns The gift
 */
function buildGift(fields: Partial<Gift>): Gift {
    return {
        id: 1,
        gift_name: 'Livre',
        gift_description: null,
        gift_year: null,
        price: 0,
        link: null,
        is_purchased: false,
        purchase_date: null,
        people_id: MARIE.people_id,
        event_id: null,
        user_id: USER_ID,
        created_at: new Date(),
        updated_at: new Date(),
        ...fields,
    };
}
