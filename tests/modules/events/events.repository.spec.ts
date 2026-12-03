import { Database } from '../../../src/core/models/Database.model';
import * as EventsRepository from '../../../src/modules/events/events.repository';
import { EventInsert } from '../../../src/modules/events/events.types';



const USER_ID = 42;
const EVENT_ID = 5;

const EVENT: EventInsert = {
    event_type: 'housewarming',
    event_name: 'Crémaillère de Paul',
    event_description: null,
    event_date: '2027-03-20',
    is_yearly: false,
    people_ids: [1, 2],
};



/**
 * Events repository tests: a user only reaches its own events and people.
 */
describe('Events repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([{ id: EVENT_ID }]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Selects only the events of the user', async () => {
        await EventsRepository.selectEvents(USER_ID);
        await EventsRepository.selectEvent(USER_ID, EVENT_ID);

        expect(executeMock).toHaveBeenCalledWith({ text: expect.stringContaining('WHERE events.user_id = $1'), values: [USER_ID] });
        expect(executeMock).toHaveBeenCalledWith({ text: expect.stringContaining('AND events.id = $2'), values: [USER_ID, EVENT_ID] });
    });


    it('Creates an event only with people of the user', async () => {
        await expect(EventsRepository.insertEvent(USER_ID, EVENT)).resolves.toBe(EVENT_ID);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('JOIN peoples ON peoples.user_id = inserted_event.user_id');
        expect(query.values).toEqual(['housewarming', 'Crémaillère de Paul', null, '2027-03-20', false, USER_ID, [1, 2]]);
    });


    it('Answers 409 when the user already has this event of the calendar', async () => {
        executeMock.mockResolvedValue([]);

        await expect(EventsRepository.insertEvent(USER_ID, EVENT)).rejects.toMatchObject({ httpStatus: 409 });
    });


    it('Updates an event only if it belongs to the user, and only with its people', async () => {
        await EventsRepository.updateEvent(USER_ID, EVENT_ID, EVENT);

        const query = executeMock.mock.calls[0][0];
        expect(query.text).toContain('WHERE id = $5 AND user_id = $6');
        expect(query.text).toContain('JOIN peoples ON peoples.user_id = updated_event.user_id');
        expect(query.values.slice(-3)).toEqual([EVENT_ID, USER_ID, [1, 2]]);
    });


    it('Deletes an event only if it belongs to the user', async () => {
        await EventsRepository.deleteEvent(USER_ID, EVENT_ID);

        expect(executeMock).toHaveBeenCalledWith({ text: expect.stringContaining('WHERE id = $1 AND user_id = $2'), values: [EVENT_ID, USER_ID] });
    });


    it('Answers 404 when the user has no event with this ID', async () => {
        executeMock.mockResolvedValue([]);

        await expect(EventsRepository.selectEvent(USER_ID, EVENT_ID)).rejects.toMatchObject({ httpStatus: 404 });
        await expect(EventsRepository.updateEvent(USER_ID, EVENT_ID, EVENT)).rejects.toMatchObject({ httpStatus: 404 });
        await expect(EventsRepository.deleteEvent(USER_ID, EVENT_ID)).rejects.toMatchObject({ httpStatus: 404 });
    });
});
