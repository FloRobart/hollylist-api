import { AppError } from "../../core/models/AppError.model";
import { Database } from "../../core/models/Database.model";
import { EventInsert, EventRow, EventUpdate } from "./events.types";



/*
 * Every query names the user: a user only ever reaches its own events, and can only link them to
 * its own people. The database checks it a second time, with the foreign keys of event_peoples.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/* Events of the user $1, each with the people it concerns */
const SELECT_EVENTS_QUERY = `
    SELECT
        events.*,
        COALESCE(
            json_agg(
                json_build_object(
                    'people_id', peoples.id,
                    'first_name', peoples.first_name,
                    'date_of_birth', peoples.date_of_birth,
                    'is_birth_year_known', peoples.is_birth_year_known
                )
                ORDER BY peoples.id
            ) FILTER (WHERE peoples.id IS NOT NULL),
            '[]'
        ) AS peoples
    FROM events
    LEFT JOIN event_peoples ON event_peoples.event_id = events.id
    LEFT JOIN peoples ON peoples.id = event_peoples.people_id
    WHERE events.user_id = $1
`;



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the events of a user.
 * @param userId The ID of the user.
 * @returns The events of the user, in the order of their creation.
 * @throws AppError if the events cannot be retrieved.
 */
export async function selectEvents(userId: number): Promise<EventRow[]> {
    const query = `${SELECT_EVENTS_QUERY} GROUP BY events.id ORDER BY events.id;`;

    return await Database.execute<EventRow>({ text: query, values: [userId] });
}

/**
 * Gets an event of a user.
 * @param userId The ID of the user.
 * @param eventId The ID of the event.
 * @returns The event.
 * @throws AppError 404 if the user has no event with this ID.
 */
export async function selectEvent(userId: number, eventId: number): Promise<EventRow> {
    const query = `${SELECT_EVENTS_QUERY} AND events.id = $2 GROUP BY events.id;`;

    const rows = await Database.execute<EventRow>({ text: query, values: [userId, eventId] });
    if (rows.length === 0) { throw new AppError("Event not found", 404); }

    return rows[0];
}

/**
 * Counts the events of a user.
 * @param userId The ID of the user.
 * @returns The number of events of the user.
 * @throws AppError if the events cannot be counted.
 */
export async function countEvents(userId: number): Promise<number> {
    const query = "SELECT count(*)::integer AS count FROM events WHERE user_id = $1;";

    const rows = await Database.execute<{ count: number }>({ text: query, values: [userId] });
    return rows[0].count;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates an event of a user, with the people it concerns.
 * @param userId The ID of the user.
 * @param event The event to create.
 * @returns The ID of the created event.
 * @throws AppError 409 if the user already has this event of the calendar.
 */
export async function insertEvent(userId: number, event: EventInsert): Promise<number> {
    const query = `
        WITH inserted_event AS (
            INSERT INTO events (event_type, event_name, event_description, event_date, is_yearly, user_id)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT DO NOTHING
            RETURNING id, user_id
        ), inserted_peoples AS (
            INSERT INTO event_peoples (event_id, people_id, user_id)
            SELECT inserted_event.id, peoples.id, peoples.user_id
            FROM inserted_event
            JOIN peoples ON peoples.user_id = inserted_event.user_id
            WHERE peoples.id = ANY ($7)
        )
        SELECT id FROM inserted_event;
    `;
    const values = [
        event.event_type, event.event_name, event.event_description, event.event_date, event.is_yearly, userId, event.people_ids,
    ];

    const rows = await Database.execute<{ id: number }>({ text: query, values });
    if (rows.length === 0) { throw new AppError("This event already exists", 409); }

    return rows[0].id;
}

/**
 * Creates the events a new user starts with: the birthdays and Christmas.
 * Two requests at the same time create them once, thanks to the unique index of the calendar events.
 * @param userId The ID of the user.
 * @throws AppError if the events cannot be created.
 */
export async function insertDefaultEvents(userId: number): Promise<void> {
    const query = `
        INSERT INTO events (event_type, is_yearly, user_id)
        VALUES ('birthday', TRUE, $1), ('christmas', TRUE, $1)
        ON CONFLICT DO NOTHING;
    `;

    await Database.execute({ text: query, values: [userId] });
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of an event of a user, and the people it concerns.
 * @param userId The ID of the user.
 * @param eventId The ID of the event to update.
 * @param event The new fields of the event.
 * @throws AppError 404 if the user has no event with this ID.
 */
export async function updateEvent(userId: number, eventId: number, event: EventUpdate): Promise<void> {
    const query = `
        WITH updated_event AS (
            UPDATE events
            SET event_name = $1, event_description = $2, event_date = $3, is_yearly = $4
            WHERE id = $5 AND user_id = $6
            RETURNING id, user_id
        ), removed_peoples AS (
            DELETE FROM event_peoples
            USING updated_event
            WHERE event_peoples.event_id = updated_event.id AND event_peoples.people_id <> ALL ($7)
        ), added_peoples AS (
            INSERT INTO event_peoples (event_id, people_id, user_id)
            SELECT updated_event.id, peoples.id, peoples.user_id
            FROM updated_event
            JOIN peoples ON peoples.user_id = updated_event.user_id
            WHERE peoples.id = ANY ($7)
            ON CONFLICT DO NOTHING
        )
        SELECT id FROM updated_event;
    `;
    const values = [
        event.event_name, event.event_description, event.event_date, event.is_yearly, eventId, userId, event.people_ids,
    ];

    const rows = await Database.execute<{ id: number }>({ text: query, values });
    if (rows.length === 0) { throw new AppError("No event updated", 404); }
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes an event of a user. Its gifts are kept, without event (ON DELETE SET NULL in the database).
 * @param userId The ID of the user.
 * @param eventId The ID of the event to delete.
 * @throws AppError 404 if the user has no event with this ID.
 */
export async function deleteEvent(userId: number, eventId: number): Promise<void> {
    const query = "DELETE FROM events WHERE id = $1 AND user_id = $2 RETURNING id;";

    const rows = await Database.execute<{ id: number }>({ text: query, values: [eventId, userId] });
    if (rows.length === 0) { throw new AppError("No event deleted", 404); }
}
