import { Database } from "../../core/models/Database.model";
import { Reminder } from "./reminders.types";



/*
 * The reminders are computed from the events: only the ones already sent to the browsers are stored.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/*========*/
/* INSERT */
/*========*/
/**
 * Writes down that a reminder is sent.
 * @param userId The ID of the user.
 * @param reminder The reminder.
 * @returns true if it was not already written down: the reminder can then be sent.
 * @throws AppError if the reminder cannot be written down.
 */
export async function insertSentReminder(userId: number, reminder: Reminder): Promise<boolean> {
    const query = `
        INSERT INTO sent_reminders (event_id, occurrence_date, reminder_date, user_id)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT DO NOTHING
        RETURNING event_id;
    `;
    const values = [reminder.event_id, reminder.occurrence_date, reminder.reminder_date, userId];

    const rows = await Database.execute({ text: query, values });
    return rows.length > 0;
}


/*========*/
/* DELETE */
/*========*/
/**
 * Forgets that a reminder is sent: no browser got it.
 * @param userId The ID of the user.
 * @param reminder The reminder.
 * @throws AppError if the reminder cannot be forgotten.
 */
export async function deleteSentReminder(userId: number, reminder: Reminder): Promise<void> {
    const query = `
        DELETE FROM sent_reminders
        WHERE event_id = $1 AND occurrence_date = $2 AND reminder_date = $3 AND user_id = $4;
    `;
    const values = [reminder.event_id, reminder.occurrence_date, reminder.reminder_date, userId];

    await Database.execute({ text: query, values });
}
