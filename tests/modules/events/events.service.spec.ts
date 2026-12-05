import * as EventsRepository from '../../../src/modules/events/events.repository';
import * as EventsService from '../../../src/modules/events/events.service';
import { EventInsert, EventRow, EventUpdate } from '../../../src/modules/events/events.types';



const USER_ID = 42;
const TODAY = '2026-12-02';

const EVENT_ROW: EventRow = {
    id: 5,
    event_type: 'housewarming',
    event_name: 'Crémaillère de Paul',
    event_description: null,
    event_date: '2027-03-20',
    is_yearly: false,
    peoples: [],
    user_id: USER_ID,
    created_at: new Date('2026-11-01T10:00:00.000Z'),
    updated_at: new Date('2026-11-01T10:00:00.000Z'),
};

const EVENT_UPDATE: EventUpdate = {
    event_name: 'Pendaison de crémaillère',
    event_description: null,
    event_date: '2027-03-21',
    is_yearly: false,
    people_ids: [1],
};



/**
 * Next date of the events
 */
describe('Next date tests', () => {
    it('Follows the calendar for its events', () => {
        expect(findNextDate({ event_type: 'christmas' })).toBe('2026-12-25');
        expect(findNextDate({ event_type: 'mothers_day' })).toBe('2027-05-30');
    });


    it('Gives today on the day of the event, and the next year from the day after', () => {
        expect(findNextDate({ event_type: 'christmas' }, null, '2026-12-25')).toBe('2026-12-25');
        expect(findNextDate({ event_type: 'christmas' }, null, '2026-12-26')).toBe('2027-12-25');
    });


    it('Follows the date of birth of the person for the birthdays', () => {
        expect(findNextDate({ event_type: 'birthday' }, '1990-12-12')).toBe('2026-12-12');
        expect(findNextDate({ event_type: 'birthday' }, '1990-05-12')).toBe('2027-05-12');
        expect(findNextDate({ event_type: 'birthday' }, '2000-02-29')).toBe('2027-02-28');
        expect(findNextDate({ event_type: 'birthday' }, '2000-02-29', '2028-01-01')).toBe('2028-02-29');
        expect(findNextDate({ event_type: 'birthday' }, null)).toBeNull();
    });


    it('Comes back every year for a yearly event, from its first date', () => {
        expect(findNextDate({ event_type: 'wedding_anniversary', is_yearly: true, event_date: '2015-06-20' })).toBe('2027-06-20');
        expect(findNextDate({ event_type: 'wedding_anniversary', is_yearly: true, event_date: '2030-06-20' })).toBe('2030-06-20');
    });


    it('Happens once for the other events', () => {
        expect(findNextDate({ event_date: '2027-03-20' })).toBe('2027-03-20');
        expect(findNextDate({ event_date: TODAY })).toBe(TODAY);
        expect(findNextDate({ event_date: '2026-12-01' })).toBeNull();
    });


    it('Has no date while nobody knows it', () => {
        expect(findNextDate({ event_date: null })).toBeNull();
        expect(findNextDate({ event_date: null, is_yearly: true })).toBeNull();
    });


    /**
     * Finds the next date of an event.
     * @param event The fields of the event that matter
     * @param dateOfBirth The date of birth of the person
     * @param today The current day
     * @returns The next date
     */
    function findNextDate(event: Partial<EventRow>, dateOfBirth: string | null = null, today: string = TODAY): string | null {
        return EventsService.findNextDate({ ...EVENT_ROW, ...event }, dateOfBirth, today);
    }
});



/**
 * Events service tests
 */
describe('Events service tests', () => {
    beforeEach(() => {
        jest.useFakeTimers().setSystemTime(new Date(`${TODAY}T12:00:00Z`));
    });


    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });


    it('Gives the next date of each person, without its name nor its date of birth', async () => {
        jest.spyOn(EventsRepository, 'selectEvents').mockResolvedValue([{
            ...EVENT_ROW,
            event_type: 'birthday',
            peoples: [
                { people_id: 1, first_name: 'Marie', date_of_birth: '1990-12-12', is_birth_year_known: true },
                { people_id: 2, first_name: 'Paul', date_of_birth: null, is_birth_year_known: true },
            ],
        }]);

        const [event] = await EventsService.selectEvents(USER_ID);

        expect(event.next_date).toBeNull();
        expect(event.participants).toEqual([{ people_id: 1, next_date: '2026-12-12' }, { people_id: 2, next_date: null }]);
        expect(event).not.toHaveProperty('peoples');
    });


    it('Gives a new user its default events', async () => {
        const selectMock = jest.spyOn(EventsRepository, 'selectEvents').mockResolvedValueOnce([]).mockResolvedValueOnce([EVENT_ROW]);
        const insertMock = jest.spyOn(EventsRepository, 'insertDefaultEvents').mockResolvedValue();

        await expect(EventsService.selectEvents(USER_ID)).resolves.toHaveLength(1);
        expect(insertMock).toHaveBeenCalledWith(USER_ID);
        expect(selectMock).toHaveBeenCalledTimes(2);
    });


    it('Never creates the default events again', async () => {
        jest.spyOn(EventsRepository, 'selectEvents').mockResolvedValue([EVENT_ROW]);
        const insertMock = jest.spyOn(EventsRepository, 'insertDefaultEvents');

        await EventsService.selectEvents(USER_ID);

        expect(insertMock).not.toHaveBeenCalled();
    });


    it('Ignores the date sent for an event of the calendar', async () => {
        jest.spyOn(EventsRepository, 'countEvents').mockResolvedValue(0);
        jest.spyOn(EventsRepository, 'selectEvent').mockResolvedValue({ ...EVENT_ROW, event_type: 'christmas' });
        const insertMock = jest.spyOn(EventsRepository, 'insertEvent').mockResolvedValue(5);
        const event: EventInsert = { ...EVENT_UPDATE, event_type: 'christmas' };

        await EventsService.insertEvent(USER_ID, event);

        expect(insertMock).toHaveBeenCalledWith(USER_ID, { ...event, event_name: null, event_date: null, is_yearly: true });
    });


    it('Refuses a new event with 403 once the user has reached the limit', async () => {
        jest.spyOn(EventsRepository, 'countEvents').mockResolvedValue(EventsService.MAX_EVENTS_PER_USER);
        const insertMock = jest.spyOn(EventsRepository, 'insertEvent');

        await expect(EventsService.insertEvent(USER_ID, { ...EVENT_UPDATE, event_type: 'party' })).rejects.toMatchObject({ httpStatus: 403 });
        expect(insertMock).not.toHaveBeenCalled();
    });


    it('Updates the event', async () => {
        jest.spyOn(EventsRepository, 'selectEvent').mockResolvedValue(EVENT_ROW);
        const updateMock = jest.spyOn(EventsRepository, 'updateEvent').mockResolvedValue();

        await EventsService.updateEvent(USER_ID, EVENT_ROW.id, EVENT_UPDATE);

        expect(updateMock).toHaveBeenCalledWith(USER_ID, EVENT_ROW.id, EVENT_UPDATE);
    });


    it('Refuses with 400 to remove the only name of an event', async () => {
        jest.spyOn(EventsRepository, 'selectEvent').mockResolvedValue({ ...EVENT_ROW, event_type: 'other' });
        const updateMock = jest.spyOn(EventsRepository, 'updateEvent');

        await expect(EventsService.updateEvent(USER_ID, EVENT_ROW.id, { ...EVENT_UPDATE, event_name: null })).rejects.toMatchObject({ httpStatus: 400 });
        expect(updateMock).not.toHaveBeenCalled();
    });


    it('Refuses with 403 to delete the birthdays', async () => {
        jest.spyOn(EventsRepository, 'selectEvent').mockResolvedValue({ ...EVENT_ROW, event_type: 'birthday' });
        const deleteMock = jest.spyOn(EventsRepository, 'deleteEvent');

        await expect(EventsService.deleteEvent(USER_ID, EVENT_ROW.id)).rejects.toMatchObject({ httpStatus: 403 });
        expect(deleteMock).not.toHaveBeenCalled();
    });


    it('Answers 500 without the details when the database returns an unexpected row', async () => {
        jest.spyOn(EventsRepository, 'selectEvents').mockResolvedValue([{ ...EVENT_ROW, event_type: 'unknown' } as unknown as EventRow]);

        await expect(EventsService.selectEvents(USER_ID)).rejects.toMatchObject({ httpStatus: 500, message: 'Failed to parse events' });
    });
});



/**
 * Date of the events of the calendar in a given year, used by the wishlists
 */
describe('Calendar date of an event tests', () => {
    it('Gives the date of Christmas and Easter in a year', () => {
        expect(EventsService.getCalendarDate('christmas', 2027)).toBe('2027-12-25');
        expect(EventsService.getCalendarDate('easter', 2027)).toBe('2027-03-28');
    });


    it('Gives no date for the events the calendar does not date', () => {
        expect(EventsService.getCalendarDate('birthday', 2027)).toBeNull();
        expect(EventsService.getCalendarDate('housewarming', 2027)).toBeNull();
    });
});
