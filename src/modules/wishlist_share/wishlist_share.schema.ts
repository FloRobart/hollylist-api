import { z } from "zod";
import { SecretTokenSchema } from "../../core/schemas/common.schema";



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of the sharing of the wishlist of a user: the token of its secret link,
 * or null if the wishlist is not shared.
 */
export const WishlistShareSchema = z.object({
    share_token: SecretTokenSchema.nullable(),
});
