/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     AppLock:
 *       type: object
 *       required:
 *         - is_code_set
 *         - is_without_code
 *       properties:
 *         is_code_set:
 *           type: boolean
 *           description: Whether the user has chosen a code
 *           example: true
 *         is_without_code:
 *           type: boolean
 *           description: Whether the user chose to open the application without a code. Both are false while the user has not chosen yet
 *           example: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AppLockVerification:
 *       type: object
 *       required:
 *         - status
 *         - remaining_attempts
 *         - retry_after_seconds
 *       properties:
 *         status:
 *           type: string
 *           enum:
 *             - valid
 *             - wrong
 *             - blocked
 *           example: wrong
 *         remaining_attempts:
 *           type: integer
 *           description: Number of attempts left before the next ones are refused for a while
 *           example: 4
 *         retry_after_seconds:
 *           type: integer
 *           description: Time to wait before the next attempt, 0 unless the status is "blocked"
 *           example: 0
 */


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     AppLockCode:
 *       type: object
 *       required:
 *         - code
 *       properties:
 *         code:
 *           type: string
 *           pattern: '^\d{4}$'
 *           example: "4821"
 */


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     AppLockUpdate:
 *       type: object
 *       required:
 *         - current_code
 *         - new_code
 *       properties:
 *         current_code:
 *           type: string
 *           pattern: '^\d{4}$'
 *           example: "4821"
 *         new_code:
 *           type: string
 *           pattern: '^\d{4}$'
 *           example: "7390"
 */
