/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     WishlistShare:
 *       type: object
 *       required:
 *         - wishlist_id
 *         - share_token
 *         - expires_on
 *       properties:
 *         wishlist_id:
 *           type: integer
 *           example: 1
 *         share_token:
 *           type: string
 *           nullable: true
 *           minLength: 43
 *           maxLength: 43
 *           description: The token of the secret link, null if the wishlist is not shared
 *           example: "q3Xv9dK2pL0sT8wYbN4mZ1cR7eF6gH5jA2uI9oP3kQx"
 *         expires_on:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: The last day on which the link works, null if it never expires
 *           example: "2026-12-26"
 */


/*========*/
/* UPSERT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     WishlistShareExpiry:
 *       type: object
 *       properties:
 *         expires_on:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: The last day on which the link works, today or later. Missing or null means that the link never expires
 *           example: "2026-12-26"
 */
