/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Wishlists:
 *       type: object
 *       required:
 *         - id
 *         - wishlist_name
 *         - occasion_type
 *         - occasion_year
 *         - occasion_date
 *         - share_token
 *         - share_expires_on
 *         - user_id
 *         - created_at
 *         - updated_at
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         wishlist_name:
 *           type: string
 *           nullable: true
 *           example: "Crémaillère de l'appartement"
 *         occasion_type:
 *           nullable: true
 *           allOf:
 *             - $ref: '#/components/schemas/EventTypes'
 *           description: The occasion of the wishlist, null for a wishlist for the whole year. It is not an event of the user, which are the events of its relatives
 *         occasion_year:
 *           type: integer
 *           nullable: true
 *           description: The year of the occasion, null for a wishlist for the whole year
 *           example: 2026
 *         occasion_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: Computed by the API for the occasions of the calendar (Christmas, Easter...), chosen by the user for the others. Null when nobody knows it
 *           example: "2026-12-25"
 *         share_token:
 *           type: string
 *           nullable: true
 *           minLength: 43
 *           maxLength: 43
 *           description: The token of the secret link, null if the wishlist is not shared
 *           example: "q3Xv9dK2pL0sT8wYbN4mZ1cR7eF6gH5jA2uI9oP3kQx"
 *         share_expires_on:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: The last day on which the link works, null if it never expires. An expired link is still sent, so that it can be extended
 *           example: "2026-12-26"
 *         user_id:
 *           type: integer
 *           example: 1
 *         created_at:
 *           type: string
 *           format: date-time
 *           example: "2026-01-01T00:00:00.000Z"
 *         updated_at:
 *           type: string
 *           format: date-time
 *           example: "2026-01-01T00:00:00.000Z"
 */


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     WishlistsInsert:
 *       type: object
 *       description: An occasion needs its year, and a wishlist without occasion has no year. The occasion "other" needs a name.
 *       properties:
 *         wishlist_name:
 *           type: string
 *           nullable: true
 *           maxLength: 255
 *           description: Empty or missing means no name
 *           example: "Crémaillère de l'appartement"
 *         occasion_type:
 *           nullable: true
 *           allOf:
 *             - $ref: '#/components/schemas/EventTypes'
 *           description: Missing means a wishlist for the whole year
 *         occasion_year:
 *           type: integer
 *           nullable: true
 *           minimum: 1900
 *           maximum: 2200
 *           example: 2026
 *         occasion_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: In the year of the occasion. Ignored for the occasions of the calendar (Christmas, Easter...), whose date the API computes
 *           example: "2026-06-13"
 */
