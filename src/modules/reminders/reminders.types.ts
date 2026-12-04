import { z } from "zod";
import { EventPeople, EventRow } from "../events/events.types";
import { RemindersSchema } from "./reminders.schema";



/* SELECT */
export type Reminder = z.infer<typeof RemindersSchema>;

/**
 * Where the gifts of a person stand for an event: none is chosen, some must still be purchased, or everything is ready.
 */
export type GiftStatus = 'missing' | 'to_buy' | 'ready';

/**
 * An event on one of its dates, with the people it concerns on this date.
 */
export type Occurrence = {
    event: EventRow;
    date: string;
    peoples: EventPeople[];
};

/**
 * A person concerned by a reminder, with where its gifts stand.
 */
export type ReminderPeople = EventPeople & {
    gift_status: GiftStatus;
    ideas_count: number;
};
