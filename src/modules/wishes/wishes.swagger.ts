/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Wishes:
 *       type: object
 *       required:
 *         - id
 *         - wish_name
 *         - wish_description
 *         - price
 *         - link
 *         - wishlist_id
 *         - user_id
 *         - created_at
 *         - updated_at
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         wish_name:
 *           type: string
 *           example: "Un livre de cuisine japonaise"
 *         wish_description:
 *           type: string
 *           nullable: true
 *           example: "En français, pas en anglais"
 *         price:
 *           type: number
 *           example: 29.9
 *         link:
 *           type: string
 *           nullable: true
 *           example: "https://example.com/livre"
 *         wishlist_id:
 *           type: integer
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
 *     WishesInsert:
 *       type: object
 *       required:
 *         - wish_name
 *         - wishlist_id
 *       properties:
 *         wish_name:
 *           type: string
 *           minLength: 1
 *           maxLength: 255
 *           example: "Un livre de cuisine japonaise"
 *         wish_description:
 *           type: string
 *           nullable: true
 *           maxLength: 2000
 *           description: Empty or missing means no description
 *           example: "En français, pas en anglais"
 *         price:
 *           type: number
 *           minimum: 0
 *           maximum: 9999999999.99
 *           description: 0 when missing
 *           example: 29.9
 *         link:
 *           type: string
 *           nullable: true
 *           maxLength: 2048
 *           description: Empty or missing means no link
 *           example: "https://example.com/livre"
 *         wishlist_id:
 *           type: integer
 *           description: The wishlist of the user the wish is added to
 *           example: 1
 */


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     WishesUpdate:
 *       type: object
 *       description: A wish never moves to another wishlist
 *       required:
 *         - wish_name
 *       properties:
 *         wish_name:
 *           type: string
 *           minLength: 1
 *           maxLength: 255
 *           example: "Un livre de cuisine japonaise"
 *         wish_description:
 *           type: string
 *           nullable: true
 *           maxLength: 2000
 *           description: Empty or missing means no description
 *           example: "En français, pas en anglais"
 *         price:
 *           type: number
 *           minimum: 0
 *           maximum: 9999999999.99
 *           description: 0 when missing
 *           example: 29.9
 *         link:
 *           type: string
 *           nullable: true
 *           maxLength: 2048
 *           description: Empty or missing means no link
 *           example: "https://example.com/livre"
 */
