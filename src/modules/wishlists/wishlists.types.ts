import { z } from "zod";
import { WishlistsInsertSchema, WishlistsSchema, WishlistsUpdateSchema } from "./wishlists.schema";



/* SELECT */
export type Wishlist = z.infer<typeof WishlistsSchema>;

/* INSERT */
export type WishlistInsert = z.infer<typeof WishlistsInsertSchema>;

/* UPDATE */
export type WishlistUpdate = z.infer<typeof WishlistsUpdateSchema>;

/* OCCASION */
/**
 * The occasion of a wishlist: its type and its year, null for a wishlist for the whole year,
 * and its date, null when nobody knows it.
 */
export type Occasion = Pick<Wishlist, 'occasion_type' | 'occasion_year' | 'occasion_date'>;
