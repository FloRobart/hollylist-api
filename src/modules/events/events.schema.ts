import { z } from "zod";
import { CalendarDateSchema, DatabaseIdSchema, databaseIdListSchema, nullableTextSchema } from "../../core/schemas/common.schema";



/* Far above the number of people concerned by an event */
const MAX_PEOPLES_PER_EVENT = 500;

/*
 * Types whose date is found by the API, every year: the calendar gives it, or the date of birth of the person.
 * A user has at most one event of each. The unique index of the database lists the same types.
 */
const CALENDAR_EVENT_TYPES = [
    'birthday',
    'christmas',
    'valentines_day',
    'easter',
    'grandmothers_day',
    'mothers_day',
    'fathers_day',
    'grandfathers_day',
] as const;

/* Types whose date is chosen by the user, or left empty when it is not known yet */
const CUSTOM_EVENT_TYPES = [
    'name_day',
    'wedding_anniversary',
    'wedding',
    'birth',
    'baptism',
    'housewarming',
    'graduation',
    'retirement',
    'party',
    'other',
] as const;



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of the type of an event.
 */
export const EventTypeSchema = z.enum([...CALENDAR_EVENT_TYPES, ...CUSTOM_EVENT_TYPES]);

/**
 * Schema of the types whose date is found by the API.
 */
export const CalendarEventTypeSchema = z.enum(CALENDAR_EVENT_TYPES);

/**
 * Schema of a person concerned by an event, as read with the event in the database.
 */
export const EventPeopleSchema = z.object({
    people_id: DatabaseIdSchema,
    first_name: z.string(),
    date_of_birth: z.iso.date().nullable(),
    is_birth_year_known: z.boolean(),
});

/**
 * Schema of an event, as stored in the database, with the people it concerns.
 */
export const EventRowsSchema = z.object({
    id: DatabaseIdSchema,
    event_type: EventTypeSchema,
    event_name: z.string().nullable(),
    event_description: z.string().nullable(),
    event_date: z.iso.date().nullable(),
    is_yearly: z.boolean(),
    peoples: EventPeopleSchema.array(),

    user_id: DatabaseIdSchema,

    created_at: z.date().readonly(),
    updated_at: z.date().readonly(),
});

/**
 * Schema of a person concerned by an event, sent to the client with the next date of the event for this person.
 */
export const EventParticipantSchema = z.object({
    people_id: DatabaseIdSchema,
    next_date: z.iso.date().nullable(),
});

/**
 * Schema of an event sent to the client.
 * Its next date is null when nobody knows it, when the event is over, and for the birthdays:
 * the date is then the one of each participant.
 */
export const EventsSchema = EventRowsSchema.omit({ peoples: true }).extend({
    next_date: z.iso.date().nullable(),
    participants: EventParticipantSchema.array(),
});



/*========*/
/* UPDATE */
/*========*/
/**
 * Schema of an event sent by the client, to replace an existing one. Its type never changes.
 */
export const EventsUpdateSchema = z.object({
    event_name: nullableTextSchema(255),
    event_description: nullableTextSchema(2000),
    event_date: CalendarDateSchema.nullable(),
    is_yearly: z.boolean(),
    people_ids: databaseIdListSchema(MAX_PEOPLES_PER_EVENT),
});



/*========*/
/* INSERT */
/*========*/
/**
 * Schema of an event sent by the client, to create it.
 * There is no user_id: the user always comes from the authentication server.
 * The name is required when the type does not say what the event is.
 */
export const EventsInsertSchema = EventsUpdateSchema
    .extend({ event_type: EventTypeSchema })
    .refine((event) => event.event_type !== 'other' || event.event_name !== null);
