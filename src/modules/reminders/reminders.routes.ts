import { Router } from "express";
import * as RemindersController from "./reminders.controller";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /reminders:
 *   get:
 *     tags:
 *       - Reminders
 *     summary: Retrieve the reminders to come of the authenticated user
 *     description: Each event of the user is announced 1 month and 1 week before its next date. A device that plans its notifications by itself (Android) reads them here. The browsers receive them from the API on the right day.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The reminders, from the closest to the furthest, an empty array if there are none
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Reminders'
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
router.get('/', RemindersController.selectReminders);



export default router;
