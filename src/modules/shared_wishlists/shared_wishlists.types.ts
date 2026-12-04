import { z } from "zod";
import {
    ReservationsDeleteSchema,
    ReservationsInsertSchema,
    ReservationsSchema,
    SharedWishesSchema,
    SharedWishlistsSchema,
} from "./shared_wishlists.schema";



/* SELECT */
export type SharedWish = z.infer<typeof SharedWishesSchema>;
export type SharedWishlist = z.infer<typeof SharedWishlistsSchema>;

/* RESERVATION */
export type ReservationInsert = z.infer<typeof ReservationsInsertSchema>;
export type ReservationDelete = z.infer<typeof ReservationsDeleteSchema>;
export type Reservation = z.infer<typeof ReservationsSchema>;

/* OWNER */
/**
 * The user who shares its wishlist, found from the token of the link.
 */
export type SharedWishlistOwner = {
    user_id: number;
    owner_name: string;
};
