import { z } from "zod";
import { CalendarDateSchema, DatabaseIdSchema, nullableTextSchema, SecretTokenSchema } from "../../core/schemas/common.schema";
import { getYear } from "../../core/utils/calendar";
import { EventTypeSchema } from "../events/events.schema";



/* Years accepted from the client for an occasion */
const MIN_OCCASION_YEAR = 1900;
const MAX_OCCASION_YEAR = 2200;



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of a wishlist, with the secret link that shares it.
 * A wishlist is for an occasion of a year (Christmas 2026, a housewarming...), or for the whole year
 * when its occasion is null. Its occasion uses the types of the events, but is not one of the events
 * of the user: those are the events of its relatives.
 * The date of the occasion is null when nobody knows it.
 * The link of a wishlist that is not shared is null, and so is its last day when it never expires.
 */
export const WishlistsSchema = z.object({
    id: DatabaseIdSchema,
    wishlist_name: z.string().nullable(),
    occasion_type: EventTypeSchema.nullable(),
    occasion_year: z.int().nullable(),
    occasion_date: z.iso.date().nullable(),

    share_token: SecretTokenSchema.nullable(),
    share_expires_on: z.iso.date().nullable(),

    user_id: DatabaseIdSchema,

    created_at: z.date().readonly(),
    updated_at: z.date().readonly(),
});



/*========*/
/* INSERT */
/*========*/
/**
 * Schema of a wishlist sent by the client, to create it. Nothing is required: a wishlist without
 * occasion is for the whole year.
 * There is no user_id: the user always comes from the authentication server.
 * An occasion needs its year, the name is required when the type does not say what the occasion is,
 * and the date of the occasion is in its year.
 */
export const WishlistsInsertSchema = z.object({
    wishlist_name: nullableTextSchema(255),
    occasion_type: EventTypeSchema.nullable().default(null),
    occasion_year: z.int().min(MIN_OCCASION_YEAR).max(MAX_OCCASION_YEAR).nullable().default(null),
    occasion_date: CalendarDateSchema.nullable().default(null),
})
    .refine((wishlist) => (wishlist.occasion_type === null) === (wishlist.occasion_year === null))
    .refine((wishlist) => wishlist.occasion_type !== 'other' || wishlist.wishlist_name !== null)
    .refine((wishlist) => wishlist.occasion_date === null || getYear(wishlist.occasion_date) === wishlist.occasion_year);



/*========*/
/* UPDATE */
/*========*/
/**
 * Schema of a wishlist sent by the client, to replace an existing one: the same fields as a creation.
 */
export const WishlistsUpdateSchema = WishlistsInsertSchema;
