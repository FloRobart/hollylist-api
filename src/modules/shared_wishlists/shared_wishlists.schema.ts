import { z } from "zod";
import { DatabaseIdSchema, IdParamsSchema, nullableTextSchema, SecretTokenSchema } from "../../core/schemas/common.schema";



/*========*/
/* PARAMS */
/*========*/
/**
 * Schema of the parameters of the URL of a shared wishlist: the token of its secret link.
 */
export const SharedWishlistParamsSchema = z.object({
    token: SecretTokenSchema,
});

/**
 * Schema of the parameters of the URL of a wish of a shared wishlist.
 */
export const SharedWishParamsSchema = IdParamsSchema.extend({
    token: SecretTokenSchema,
});



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of a wish, as the relatives see it. Neither the user nor the key of the reservation
 * are part of it: whoever has the link only learns what is in the wishlist.
 */
export const SharedWishesSchema = z.object({
    id: DatabaseIdSchema,
    wish_name: z.string(),
    wish_description: z.string().nullable(),
    price: z.number().min(0),
    link: z.string().nullable(),

    is_reserved: z.boolean(),
    reserved_by: z.string().nullable(),
});

/**
 * Schema of a shared wishlist: the name of its owner, and its wishes.
 */
export const SharedWishlistsSchema = z.object({
    owner_name: z.string(),
    wishes: SharedWishesSchema.array(),
});



/*=============*/
/* RESERVATION */
/*=============*/
/**
 * Schema of a reservation sent by a relative. Its name is optional: it only tells the other relatives
 * whom to ask.
 */
export const ReservationsInsertSchema = z.object({
    reserved_by: nullableTextSchema(100),
});

/**
 * Schema of the cancellation of a reservation: only the key given at the reservation allows it.
 */
export const ReservationsDeleteSchema = z.object({
    reservation_key: SecretTokenSchema,
});

/**
 * Schema of a reservation sent back to the relative who made it, with the key that cancels it.
 */
export const ReservationsSchema = z.object({
    wish: SharedWishesSchema,
    reservation_key: SecretTokenSchema,
});
