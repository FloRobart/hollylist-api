import { Router } from "express";
import * as AppLockController from "./app_lock.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { freshSessionValidator } from "../../core/middlewares/validators/fresh_session_validator.middleware";
import { AppLockCodeSchema, AppLockUpdateSchema } from "./app_lock.schema";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /app_lock:
 *   get:
 *     tags:
 *       - App lock
 *     summary: Tell whether the authenticated user has chosen a code, or to open the application without one
 *     description: The code locks the application on every device of the user, so that the people around do not see their gifts. It is optional.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The state of the lock
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLock'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.get('/', AppLockController.selectAppLock);

/**
 * @swagger
 * /app_lock/verify:
 *   post:
 *     tags:
 *       - App lock
 *     summary: Check the code typed by the authenticated user
 *     description: After 5 wrong codes in a row, every code is refused during 5 minutes, even the right one.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AppLockCode'
 *     responses:
 *       200:
 *         description: The result of the check, even when the code is wrong
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLockVerification'
 *       400:
 *         description: Bad request. Please check the input data.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       404:
 *         description: The user has not chosen a code yet.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.post('/verify', bodyValidator(AppLockCodeSchema), AppLockController.verifyCode);


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * /app_lock:
 *   post:
 *     tags:
 *       - App lock
 *     summary: Choose the code of the authenticated user
 *     description: Only for a user who has no code, even if they chose to open the application without one. Only the hash of the code is stored.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AppLockCode'
 *     responses:
 *       201:
 *         description: The state of the lock
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLock'
 *       400:
 *         description: Bad request. Please check the input data.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       409:
 *         description: The user already has a code.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error409'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.post('/', bodyValidator(AppLockCodeSchema), AppLockController.insertAppLock);

/**
 * @swagger
 * /app_lock/without_code:
 *   post:
 *     tags:
 *       - App lock
 *     summary: Choose to open the application without a code
 *     description: Only for a user who has no code. The choice is the same on every device. Choosing it again changes nothing.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: The state of the lock
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLock'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       409:
 *         description: The user already has a code. It must be typed to be removed, with PUT /app_lock/without_code.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error409'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.post('/without_code', AppLockController.insertWithoutCode);


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * /app_lock:
 *   put:
 *     tags:
 *       - App lock
 *     summary: Change the code of the authenticated user
 *     description: The current code is required. A wrong one counts as a failed attempt, as for /app_lock/verify.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AppLockUpdate'
 *     responses:
 *       200:
 *         description: The result of the check of the current code, even when it is wrong. The code only changes if it is valid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLockVerification'
 *       400:
 *         description: Bad request. Please check the input data.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       404:
 *         description: The user has not chosen a code yet.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.put('/', bodyValidator(AppLockUpdateSchema), AppLockController.updateAppLock);

/**
 * @swagger
 * /app_lock/without_code:
 *   put:
 *     tags:
 *       - App lock
 *     summary: Remove the code of the authenticated user
 *     description: The current code is required. A wrong one counts as a failed attempt, as for /app_lock/verify. The application then opens without a code, on every device.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AppLockCode'
 *     responses:
 *       200:
 *         description: The result of the check of the current code, even when it is wrong. The code is only removed if it is valid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLockVerification'
 *       400:
 *         description: Bad request. Please check the input data.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       404:
 *         description: The user has no code.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.put('/without_code', bodyValidator(AppLockCodeSchema), AppLockController.removeCode);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /app_lock:
 *   delete:
 *     tags:
 *       - App lock
 *     summary: Forget the code of the authenticated user
 *     description: Only for a user who logged in with the code received by email less than 15 minutes ago, which replaces the forgotten code.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The state of the lock
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AppLock'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       403:
 *         description: The user did not log in recently.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error403'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.delete('/', freshSessionValidator, AppLockController.deleteAppLock);



export default router;
