import { z } from "zod";
import { WishlistShareExpirySchema, WishlistShareSchema } from "./wishlist_share.schema";



/* SELECT */
export type WishlistShare = z.infer<typeof WishlistShareSchema>;

/* UPSERT */
export type WishlistShareExpiry = z.infer<typeof WishlistShareExpirySchema>;
