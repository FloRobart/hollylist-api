/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     EventTypes:
 *       type: string
 *       description: The calendar gives the date of the first eight types, every year. The date of a birthday is the one of each person.
 *       enum:
 *         - birthday
 *         - christmas
 *         - valentines_day
 *         - easter
 *         - grandmothers_day
 *         - mothers_day
 *         - fathers_day
 *         - grandfathers_day
 *         - name_day
 *         - wedding_anniversary
 *         - wedding
 *         - birth
 *         - baptism
 *         - housewarming
 *         - graduation
 *         - retirement
 *         - party
 *         - other
 *       example: housewarming
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Events:
 *       type: object
 *       required:
 *         - id
 *         - event_type
 *         - event_name
 *         - event_description
 *         - event_date
 *         - is_yearly
 *         - next_date
 *         - participants
 *         - user_id
 *         - created_at
 *         - updated_at
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         event_type:
 *           $ref: '#/components/schemas/EventTypes'
 *         event_name:
 *           type: string
 *           nullable: true
 *           example: "Crémaillère de Paul et Léa"
 *         event_description:
 *           type: string
 *           nullable: true
 *           example: "Chez eux, à partir de 19 h"
 *         event_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: Null when nobody knows it, and for the events of the calendar
 *           example: "2027-03-20"
 *         is_yearly:
 *           type: boolean
 *           description: Whether the event comes back every year
 *           example: false
 *         next_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: Today or the closest day to come. Null when nobody knows it, when the event is over, and for the birthdays
 *           example: "2027-03-20"
 *         participants:
 *           type: array
 *           description: The people concerned by the event
 *           items:
 *             type: object
 *             required:
 *               - people_id
 *               - next_date
 *             properties:
 *               people_id:
 *                 type: integer
 *                 example: 1
 *               next_date:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *                 description: The next date of the event for this person
 *                 example: "2027-03-20"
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
 *     EventsInsert:
 *       allOf:
 *         - type: object
 *           required:
 *             - event_type
 *           properties:
 *             event_type:
 *               $ref: '#/components/schemas/EventTypes'
 *         - $ref: '#/components/schemas/EventsUpdate'
 */


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     EventsUpdate:
 *       type: object
 *       required:
 *         - event_date
 *         - is_yearly
 *         - people_ids
 *       properties:
 *         event_name:
 *           type: string
 *           nullable: true
 *           maxLength: 255
 *           description: Required for the type "other". Empty or missing means no name
 *           example: "Crémaillère de Paul et Léa"
 *         event_description:
 *           type: string
 *           nullable: true
 *           maxLength: 2000
 *           description: Empty or missing means no description
 *           example: "Chez eux, à partir de 19 h"
 *         event_date:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: From 1900-01-01 to 2200-12-31. Null when nobody knows it
 *           example: "2027-03-20"
 *         is_yearly:
 *           type: boolean
 *           example: false
 *         people_ids:
 *           type: array
 *           maxItems: 500
 *           description: The people concerned by the event. The ones that are not people of the user are ignored
 *           items:
 *             type: integer
 *           example: [1, 2]
 */
