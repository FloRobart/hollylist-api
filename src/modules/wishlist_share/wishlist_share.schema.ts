import { z } from "zod";
import { CalendarDateSchema, DatabaseIdSchema, SecretTokenSchema } from "../../core/schemas/common.schema";



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of the sharing of a wishlist: the token of its secret link, null if the wishlist is not shared,
 * and the last day on which the link works, null if it never expires.
 */
export const WishlistShareSchema = z.object({
    wishlist_id: DatabaseIdSchema,
    share_token: SecretTokenSchema.nullable(),
    expires_on: z.iso.date().nullable(),
});



/*========*/
/* UPSERT */
/*========*/
/**
 * Schema of the last day on which a link works, sent by the client when it creates the link or changes
 * this day. Missing or null: the link never expires.
 */
export const WishlistShareExpirySchema = z.object({
    expires_on: CalendarDateSchema.nullable().default(null),
});
