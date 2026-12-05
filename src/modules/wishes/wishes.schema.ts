import { z } from "zod";
import { DatabaseIdSchema, nullableTextSchema, PriceSchema } from "../../core/schemas/common.schema";



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of a wish, as stored in the database.
 * Whether a relative has reserved it is not part of it: the owner of the wishlist must never know.
 */
export const WishesSchema = z.object({
    id: DatabaseIdSchema,
    wish_name: z.string(),
    wish_description: z.string().nullable(),
    price: z.number().min(0),
    link: z.string().nullable(),

    wishlist_id: DatabaseIdSchema,
    user_id: DatabaseIdSchema,

    created_at: z.date().readonly(),
    updated_at: z.date().readonly(),
});



/*========*/
/* INSERT */
/*========*/
/**
 * Schema of a wish sent by the client, to create it in one of its wishlists. Only its name is required.
 * There is no user_id: the user always comes from the authentication server.
 */
export const WishesInsertSchema = z.object({
    wish_name: z.string().trim().min(1).max(255),
    wish_description: nullableTextSchema(2000),
    price: PriceSchema,
    link: nullableTextSchema(2048),
    wishlist_id: DatabaseIdSchema,
});



/*========*/
/* UPDATE */
/*========*/
/**
 * Schema of a wish sent by the client, to replace an existing one: the same fields as a creation,
 * except its wishlist. A wish never moves to another wishlist: its reservation, made by the relatives
 * of the first one, would reach the relatives of the other one.
 */
export const WishesUpdateSchema = WishesInsertSchema.omit({ wishlist_id: true });
