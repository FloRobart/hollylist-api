import { z } from "zod";
import { WishlistShareSchema } from "./wishlist_share.schema";



/* SELECT */
export type WishlistShare = z.infer<typeof WishlistShareSchema>;
