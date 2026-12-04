/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     SharedWishes:
 *       type: object
 *       required:
 *         - id
 *         - wish_name
 *         - wish_description
 *         - price
 *         - link
 *         - is_reserved
 *         - reserved_by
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
 *         is_reserved:
 *           type: boolean
 *           description: Whether a relative has reserved the wish
 *           example: true
 *         reserved_by:
 *           type: string
 *           nullable: true
 *           description: The name the relative gave when it reserved the wish, if any
 *           example: "Mamie"
 *     SharedWishlists:
 *       type: object
 *       required:
 *         - owner_name
 *         - wishes
 *       properties:
 *         owner_name:
 *           type: string
 *           description: The pseudo of the owner, when it created the link
 *           example: "Floris"
 *         wishes:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/SharedWishes'
 */


/*=============*/
/* RESERVATION */
/*=============*/
/**
 * @swagger
 * components:
 *   schemas:
 *     ReservationsInsert:
 *       type: object
 *       properties:
 *         reserved_by:
 *           type: string
 *           nullable: true
 *           maxLength: 100
 *           description: The name of the relative, shown to the other relatives. Empty or missing means no name
 *           example: "Mamie"
 *     ReservationsDelete:
 *       type: object
 *       required:
 *         - reservation_key
 *       properties:
 *         reservation_key:
 *           type: string
 *           minLength: 43
 *           maxLength: 43
 *           description: The key given when the wish was reserved
 *           example: "Zp4Lk8sQ2wE6rT0yU3iO7pA1sD5fG9hJ2kL6zX0cV4b"
 *     Reservations:
 *       type: object
 *       required:
 *         - wish
 *         - reservation_key
 *       properties:
 *         wish:
 *           $ref: '#/components/schemas/SharedWishes'
 *         reservation_key:
 *           type: string
 *           minLength: 43
 *           maxLength: 43
 *           description: The only way to cancel the reservation. The API keeps its hash only, and cannot give it again
 *           example: "Zp4Lk8sQ2wE6rT0yU3iO7pA1sD5fG9hJ2kL6zX0cV4b"
 */
