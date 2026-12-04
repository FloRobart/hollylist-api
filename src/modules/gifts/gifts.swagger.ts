/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Gifts:
 *       type: object
 *       required:
 *         - id
 *         - gift_name
 *         - gift_description
 *         - gift_year
 *         - price
 *         - link
 *         - is_purchased
 *         - purchase_date
 *         - people_id
 *         - event_id
 *         - user_id
 *         - created_at
 *         - updated_at
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         gift_name:
 *           type: string
 *           example: "Puzzle 1000 pièces"
 *         gift_description:
 *           type: string
 *           nullable: true
 *           example: "Un paysage de montagne"
 *         gift_year:
 *           type: integer
 *           nullable: true
 *           example: 2026
 *         price:
 *           type: number
 *           example: 24.99
 *         link:
 *           type: string
 *           nullable: true
 *           example: "https://example.com/puzzle"
 *         is_purchased:
 *           type: boolean
 *           example: true
 *         purchase_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: When the gift was purchased, or will be
 *           example: "2026-12-05"
 *         people_id:
 *           type: integer
 *           example: 1
 *         event_id:
 *           type: integer
 *           nullable: true
 *           description: The event the gift is given for
 *           example: 1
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
 *     GiftsInsert:
 *       type: object
 *       required:
 *         - gift_name
 *         - people_id
 *       properties:
 *         gift_name:
 *           type: string
 *           minLength: 1
 *           maxLength: 255
 *           example: "Puzzle 1000 pièces"
 *         gift_description:
 *           type: string
 *           nullable: true
 *           maxLength: 2000
 *           description: Empty or missing means no description
 *           example: "Un paysage de montagne"
 *         gift_year:
 *           type: integer
 *           nullable: true
 *           minimum: 1900
 *           maximum: 2200
 *           example: 2026
 *         price:
 *           type: number
 *           minimum: 0
 *           maximum: 9999999999.99
 *           description: 0 when missing
 *           example: 24.99
 *         link:
 *           type: string
 *           nullable: true
 *           maxLength: 2048
 *           description: Empty or missing means no link
 *           example: "https://example.com/puzzle"
 *         is_purchased:
 *           type: boolean
 *           description: false when missing
 *           example: true
 *         purchase_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: From 1900-01-01 to 2200-12-31. In the future, the purchase is only planned. Missing means no date
 *           example: "2026-12-05"
 *         people_id:
 *           type: integer
 *           description: One of the people of the user
 *           example: 1
 *         event_id:
 *           type: integer
 *           nullable: true
 *           description: One of the events of the user. Missing means no event
 *           example: 1
 */


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     GiftsUpdate:
 *       allOf:
 *         - $ref: '#/components/schemas/GiftsInsert'
 *         - type: object
 *           required:
 *             - is_purchased
 *             - purchase_date
 *             - event_id
 */
