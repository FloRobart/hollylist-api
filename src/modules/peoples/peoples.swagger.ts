/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Peoples:
 *       type: object
 *       required:
 *         - id
 *         - first_name
 *         - last_name
 *         - date_of_birth
 *         - is_birth_year_known
 *         - people_description
 *         - interests
 *         - dislikes
 *         - user_id
 *         - created_at
 *         - updated_at
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         first_name:
 *           type: string
 *           example: "Alice"
 *         last_name:
 *           type: string
 *           nullable: true
 *           example: "Martin"
 *         date_of_birth:
 *           type: string
 *           format: date
 *           nullable: true
 *           example: "1990-05-12"
 *         is_birth_year_known:
 *           type: boolean
 *           description: When false, only the day and the month of the date of birth are right
 *           example: true
 *         people_description:
 *           type: string
 *           nullable: true
 *           example: "Taille M, pointure 39"
 *         interests:
 *           type: array
 *           items:
 *             type: string
 *           example: ["Cuisine", "Randonnée"]
 *         dislikes:
 *           type: array
 *           items:
 *             type: string
 *           example: ["Chocolat noir"]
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
 *     PeoplesInsert:
 *       type: object
 *       required:
 *         - first_name
 *       properties:
 *         first_name:
 *           type: string
 *           minLength: 1
 *           maxLength: 255
 *           example: "Alice"
 *         last_name:
 *           type: string
 *           nullable: true
 *           maxLength: 255
 *           description: Empty or missing means no last name
 *           example: "Martin"
 *         date_of_birth:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: Between 1900-01-01 and tomorrow
 *           example: "1990-05-12"
 *         is_birth_year_known:
 *           type: boolean
 *           description: true when missing
 *           example: true
 *         people_description:
 *           type: string
 *           nullable: true
 *           maxLength: 5000
 *           description: Empty or missing means no description
 *           example: "Taille M, pointure 39"
 *         interests:
 *           type: array
 *           maxItems: 50
 *           items:
 *             type: string
 *             maxLength: 100
 *           example: ["Cuisine", "Randonnée"]
 *         dislikes:
 *           type: array
 *           maxItems: 50
 *           items:
 *             type: string
 *             maxLength: 100
 *           example: ["Chocolat noir"]
 *         event_ids:
 *           type: array
 *           maxItems: 1000
 *           description: The events that concern the person. The ones that are not events of the user are ignored
 *           items:
 *             type: integer
 *           example: [1, 2]
 */


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     PeoplesUpdate:
 *       allOf:
 *         - $ref: '#/components/schemas/PeoplesInsert'
 *         - type: object
 *           required:
 *             - is_birth_year_known
 *             - interests
 *             - dislikes
 *             - event_ids
 */
