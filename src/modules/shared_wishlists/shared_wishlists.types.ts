import { z } from "zod";
import {
    ReservationsDeleteSchema,
    ReservationsInsertSchema,
    ReservationsSchema,
    SharedWishesSchema,
    SharedWishlistsSchema,
} from "./shared_wishlists.schema";
import { Occasion } from "../wishlists/wishlists.types";



/* SELECT */
export type SharedWish = z.infer<typeof SharedWishesSchema>;
export type SharedWishlist = z.infer<typeof SharedWishlistsSchema>;

/* RESERVATION */
export type ReservationInsert = z.infer<typeof ReservationsInsertSchema>;
export type ReservationDelete = z.infer<typeof ReservationsDeleteSchema>;
export type Reservation = z.infer<typeof ReservationsSchema>;

/* HEADER */
/**
 * The wishlist shared with a link, without its wishes: its ID, the name of its owner, its name
 * and its occasion, as stored in the database.
 */
export type SharedWishlistHeader = Occasion & {
    wishlist_id: number;
    owner_name: string;
    wishlist_name: string | null;
};
