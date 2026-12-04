/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     PushPublicKey:
 *       type: object
 *       required:
 *         - public_key
 *       properties:
 *         public_key:
 *           type: string
 *           nullable: true
 *           description: 65 bytes in base64url
 *           example: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     PushSubscriptions:
 *       type: object
 *       required:
 *         - id
 *         - endpoint
 *         - p256dh_key
 *         - auth_key
 *         - user_id
 *         - created_at
 *         - updated_at
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         endpoint:
 *           type: string
 *           example: "https://updates.push.services.mozilla.com/wpush/v2/gAAAA"
 *         p256dh_key:
 *           type: string
 *           example: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4"
 *         auth_key:
 *           type: string
 *           example: "BTBZMqHH6r4Tts7J_aSIgg"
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
 *     PushSubscriptionsInsert:
 *       type: object
 *       required:
 *         - endpoint
 *         - keys
 *       properties:
 *         endpoint:
 *           type: string
 *           maxLength: 2048
 *           description: Address given by the browser, at the push service of Chrome, Firefox, Safari or Edge
 *           example: "https://updates.push.services.mozilla.com/wpush/v2/gAAAA"
 *         keys:
 *           type: object
 *           required:
 *             - p256dh
 *             - auth
 *           properties:
 *             p256dh:
 *               type: string
 *               description: 65 bytes in base64url
 *               example: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4"
 *             auth:
 *               type: string
 *               description: 16 bytes in base64url
 *               example: "BTBZMqHH6r4Tts7J_aSIgg"
 */


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     PushSubscriptionsDelete:
 *       type: object
 *       required:
 *         - endpoint
 *       properties:
 *         endpoint:
 *           type: string
 *           maxLength: 2048
 *           example: "https://updates.push.services.mozilla.com/wpush/v2/gAAAA"
 */
