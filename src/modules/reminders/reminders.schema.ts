import { z } from "zod";
import { DatabaseIdSchema } from "../../core/schemas/common.schema";



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of a reminder: the notification that announces an event, some time before its date.
 */
export const RemindersSchema = z.object({
    event_id: DatabaseIdSchema,
    occurrence_date: z.iso.date(),
    reminder_date: z.iso.date(),

    title: z.string().nonempty(),
    body: z.string().nonempty(),

    /* Page of the application opened by the notification */
    path: z.string().nonempty(),
});
