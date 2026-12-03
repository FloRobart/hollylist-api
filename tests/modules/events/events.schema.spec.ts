import { EventsInsertSchema, EventsUpdateSchema } from '../../../src/modules/events/events.schema';



const VALID_EVENT_INSERT = {
    event_type: 'housewarming',
    event_name: 'Crémaillère de Paul',
    event_description: 'À partir de 19 h',
    event_date: '2027-03-20',
    is_yearly: false,
    people_ids: [1, 2],
};



/**
 * Schema of an event sent by the client
 */
describe('Events insert schema tests', () => {
    it('Accepts a complete event', () => {
        expect(EventsInsertSchema.parse(VALID_EVENT_INSERT)).toEqual(VALID_EVENT_INSERT);
    });


    it('Accepts an event without date nor name, for nobody', () => {
        const event = EventsInsertSchema.parse({ event_type: 'birth', event_date: null, is_yearly: false, people_ids: [] });

        expect(event).toEqual({
            event_type: 'birth',
            event_name: null,
            event_description: null,
            event_date: null,
            is_yearly: false,
            people_ids: [],
        });
    });


    it('Requires a name when the type does not say what the event is', () => {
        expect(EventsInsertSchema.safeParse({ ...VALID_EVENT_INSERT, event_type: 'other' }).success).toBe(true);
        expect(EventsInsertSchema.safeParse({ ...VALID_EVENT_INSERT, event_type: 'other', event_name: ' ' }).success).toBe(false);
    });


    it('Ignores the user sent by the client', () => {
        expect(EventsInsertSchema.parse({ ...VALID_EVENT_INSERT, user_id: 1 })).not.toHaveProperty('user_id');
    });


    it('Refuses an invalid event', () => {
        const invalidEvents = [
            { ...VALID_EVENT_INSERT, event_type: 'unknown' },
            { ...VALID_EVENT_INSERT, event_type: undefined },
            { ...VALID_EVENT_INSERT, event_name: 'a'.repeat(256) },
            { ...VALID_EVENT_INSERT, event_description: 'a'.repeat(2001) },
            { ...VALID_EVENT_INSERT, event_date: '2027-02-29' },
            { ...VALID_EVENT_INSERT, event_date: undefined },
            { ...VALID_EVENT_INSERT, is_yearly: 'yes' },
            { ...VALID_EVENT_INSERT, people_ids: undefined },
            { ...VALID_EVENT_INSERT, people_ids: [0] },
        ];

        for (const event of invalidEvents) {
            expect(EventsInsertSchema.safeParse(event).success).toBe(false);
        }
    });
});



/**
 * Schema of an event sent by the client, to replace an existing one
 */
describe('Events update schema tests', () => {
    it('Ignores the type: it never changes', () => {
        expect(EventsUpdateSchema.parse(VALID_EVENT_INSERT)).not.toHaveProperty('event_type');
    });
});
