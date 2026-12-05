import AppConfig from '../../config/AppConfig';
import { AppError } from '../../core/models/AppError.model';
import { getToday, getYear, moveToYear } from '../../core/utils/calendar';
import * as FrenchCelebrations from '../../core/utils/french_celebrations';
import * as EventsRepository from './events.repository';
import { CalendarEventTypeSchema, EventRowsSchema } from './events.schema';
import { Event, EventInsert, EventRow, EventType, EventUpdate } from './events.types';



/* Far above the needs of a family: only there so that a single account cannot fill the database */
export const MAX_EVENTS_PER_USER = 1_000;

/* Date of the events of the calendar in a year. The birthdays are not here: their date is the one of each person */
const CALENDAR_DATES: Partial<Record<EventType, (year: number) => string>> = {
    christmas: FrenchCelebrations.getChristmas,
    valentines_day: FrenchCelebrations.getValentinesDay,
    easter: FrenchCelebrations.getEasterSunday,
    grandmothers_day: FrenchCelebrations.getGrandmothersDay,
    mothers_day: FrenchCelebrations.getMothersDay,
    fathers_day: FrenchCelebrations.getFathersDay,
    grandfathers_day: FrenchCelebrations.getGrandfathersDay,
};



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the events of a user, with their next date for each person they concern.
 * @param userId The ID of the user.
 * @returns The events of the user.
 * @throws AppError if the events cannot be retrieved.
 */
export async function selectEvents(userId: number): Promise<Event[]> {
    const rows = await selectEventRows(userId);
    const today = getToday(AppConfig.time_zone);

    return rows.map((row) => toEvent(row, today));
}

/**
 * Gets all the events of a user, as stored in the database. A new user gets its default events first.
 * The birthdays cannot be deleted: a user without any event is a new one.
 * @param userId The ID of the user.
 * @returns The events of the user, with the people they concern.
 * @throws AppError if the events cannot be retrieved.
 */
export async function selectEventRows(userId: number): Promise<EventRow[]> {
    const rows = await EventsRepository.selectEvents(userId);
    if (rows.length > 0) { return parseEventRows(rows); }

    await EventsRepository.insertDefaultEvents(userId);
    return parseEventRows(await EventsRepository.selectEvents(userId));
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates an event of a user.
 * @param userId The ID of the user.
 * @param event The event to create.
 * @returns The created event.
 * @throws AppError 403 if the user already has MAX_EVENTS_PER_USER events, 409 if it already has this event of the calendar.
 */
export async function insertEvent(userId: number, event: EventInsert): Promise<Event> {
    await checkEventsLimit(userId);

    const insertedEventId = await EventsRepository.insertEvent(userId, { ...event, ...getFixedFields(event.event_type) });
    return await selectEvent(userId, insertedEventId);
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of an event of a user.
 * @param userId The ID of the user.
 * @param eventId The ID of the event to update.
 * @param event The new fields of the event.
 * @returns The updated event.
 * @throws AppError 400 if the event loses the name it needs, 404 if the user has no event with this ID.
 */
export async function updateEvent(userId: number, eventId: number, event: EventUpdate): Promise<Event> {
    const { event_type } = await EventsRepository.selectEvent(userId, eventId);
    if (event_type === 'other' && event.event_name === null) { throw new AppError("This event needs a name", 400); }

    await EventsRepository.updateEvent(userId, eventId, { ...event, ...getFixedFields(event_type) });
    return await selectEvent(userId, eventId);
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes an event of a user. Its gifts are kept, without event.
 * @param userId The ID of the user.
 * @param eventId The ID of the event to delete.
 * @returns The deleted event.
 * @throws AppError 403 for the birthdays, 404 if the user has no event with this ID.
 */
export async function deleteEvent(userId: number, eventId: number): Promise<Event> {
    const event = await selectEvent(userId, eventId);
    if (event.event_type === 'birthday') { throw new AppError("The birthdays cannot be deleted", 403); }

    await EventsRepository.deleteEvent(userId, eventId);
    return event;
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Gives the date of an event of the calendar in a year, such as Christmas or Easter.
 * @param eventType The type of the event.
 * @param year The year.
 * @returns The date, or null for the events whose date the calendar does not give: birthdays, weddings...
 */
export function getCalendarDate(eventType: EventType, year: number): string | null {
    const getDateOfYear = CALENDAR_DATES[eventType];

    return getDateOfYear === undefined ? null : getDateOfYear(year);
}

/**
 * Finds the next date of an event for a person: today, or the closest day to come.
 * @param event The event.
 * @param dateOfBirth The date of birth of the person, or null if nobody knows it.
 * @param today The current day.
 * @returns The date, or null when nobody knows it, or when the event is over.
 */
export function findNextDate(event: EventRow, dateOfBirth: string | null, today: string): string | null {
    if (event.event_type === 'birthday') { return findNextYearlyDate(dateOfBirth, today); }

    const getDateOfYear = CALENDAR_DATES[event.event_type];
    if (getDateOfYear !== undefined) { return findNextCalendarDate(getDateOfYear, today); }

    if (event.is_yearly) { return findNextYearlyDate(event.event_date, today); }
    if (event.event_date === null || event.event_date < today) { return null; }

    return event.event_date;
}

/**
 * Finds the next date of an event that comes back on the same day every year.
 * @param firstDate The first date of the event, or null if nobody knows it.
 * @param today The current day.
 * @returns The date, or null when nobody knows it.
 */
function findNextYearlyDate(firstDate: string | null, today: string): string | null {
    if (firstDate === null) { return null; }
    if (firstDate >= today) { return firstDate; }

    return findNextCalendarDate((year) => moveToYear(firstDate, year), today);
}

/**
 * Finds the next date of an event from its date in each year.
 * @param getDateOfYear The function which gives the date of the event in a year.
 * @param today The current day.
 * @returns The date.
 */
function findNextCalendarDate(getDateOfYear: (year: number) => string, today: string): string {
    const currentYear = getYear(today);
    const dateOfCurrentYear = getDateOfYear(currentYear);

    return dateOfCurrentYear >= today ? dateOfCurrentYear : getDateOfYear(currentYear + 1);
}

/**
 * Gives the fields of an event of the calendar, which are not chosen by the user.
 * @param eventType The type of the event.
 * @returns The fields to replace, none for the other events.
 */
function getFixedFields(eventType: EventType): Partial<EventUpdate> {
    if (!CalendarEventTypeSchema.safeParse(eventType).success) { return {}; }

    return { event_name: null, event_date: null, is_yearly: true };
}

/**
 * Gets an event of a user, with its next date for each person it concerns.
 * @param userId The ID of the user.
 * @param eventId The ID of the event.
 * @returns The event.
 * @throws AppError 404 if the user has no event with this ID.
 */
async function selectEvent(userId: number, eventId: number): Promise<Event> {
    const [row] = parseEventRows([await EventsRepository.selectEvent(userId, eventId)]);

    return toEvent(row, getToday(AppConfig.time_zone));
}

/**
 * Converts an event of the database into the one sent to the client.
 * @param row The event of the database.
 * @param today The current day.
 * @returns The event, with its next date for each person it concerns.
 */
function toEvent(row: EventRow, today: string): Event {
    const { peoples, ...event } = row;

    return {
        ...event,
        next_date: findNextDate(row, null, today),
        participants: peoples.map((people) => ({
            people_id: people.people_id,
            next_date: findNextDate(row, people.date_of_birth, today),
        })),
    };
}

/**
 * Refuses a new event to a user who already has MAX_EVENTS_PER_USER events.
 * @param userId The ID of the user.
 * @throws AppError 403 if the user has reached the limit.
 */
async function checkEventsLimit(userId: number): Promise<void> {
    const eventsCount = await EventsRepository.countEvents(userId);
    if (eventsCount < MAX_EVENTS_PER_USER) return;

    throw new AppError(`A user cannot have more than ${MAX_EVENTS_PER_USER} events`, 403);
}

/**
 * Checks the events read in the database.
 * @param rows The events returned by the repository.
 * @returns The checked events.
 * @throws AppError 500 if an event does not match the schema.
 */
function parseEventRows(rows: EventRow[]): EventRow[] {
    const parsedRows = EventRowsSchema.array().safeParse(rows);
    if (!parsedRows.success) { throw new AppError("Failed to parse events", 500); }

    return parsedRows.data;
}
