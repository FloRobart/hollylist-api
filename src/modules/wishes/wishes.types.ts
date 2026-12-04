import { z } from "zod";
import { WishesInsertSchema, WishesSchema, WishesUpdateSchema } from "./wishes.schema";



/* SELECT */
export type Wish = z.infer<typeof WishesSchema>;

/* INSERT */
export type WishInsert = z.infer<typeof WishesInsertSchema>;

/* UPDATE */
export type WishUpdate = z.infer<typeof WishesUpdateSchema>;
