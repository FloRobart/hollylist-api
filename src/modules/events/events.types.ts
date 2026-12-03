import { z } from "zod";
import {
    EventPeopleSchema,
    EventRowsSchema,
    EventsInsertSchema,
    EventsSchema,
    EventsUpdateSchema,
    EventTypeSchema,
} from "./events.schema";



/* SELECT */
export type EventType = z.infer<typeof EventTypeSchema>;
export type EventPeople = z.infer<typeof EventPeopleSchema>;
export type EventRow = z.infer<typeof EventRowsSchema>;
export type Event = z.infer<typeof EventsSchema>;

/* INSERT */
export type EventInsert = z.infer<typeof EventsInsertSchema>;

/* UPDATE */
export type EventUpdate = z.infer<typeof EventsUpdateSchema>;
