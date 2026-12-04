/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Reminders:
 *       type: object
 *       required:
 *         - event_id
 *         - occurrence_date
 *         - reminder_date
 *         - title
 *         - body
 *         - path
 *       properties:
 *         event_id:
 *           type: integer
 *           example: 1
 *         occurrence_date:
 *           type: string
 *           format: date
 *           description: The date of the event
 *           example: "2026-12-25"
 *         reminder_date:
 *           type: string
 *           format: date
 *           description: The day on which the event is announced
 *           example: "2026-12-18"
 *         title:
 *           type: string
 *           example: "Noël dans 1 semaine"
 *         body:
 *           type: string
 *           description: The date of the event, and where the gifts stand. It never names a gift
 *           example: "C'est le vendredi 25 décembre. Il manque un cadeau pour Marie et Paul."
 *         path:
 *           type: string
 *           description: The page of the application opened by the notification
 *           example: "/events/1"
 */
