import { Router } from "express";
import * as PushSubscriptionsController from "./push_subscriptions.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { PushSubscriptionsDeleteSchema, PushSubscriptionsInsertSchema } from "./push_subscriptions.schema";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /push_subscriptions/public_key:
 *   get:
 *     tags:
 *       - Push subscriptions
 *     summary: Retrieve the public key of the API
 *     description: A browser needs this key to subscribe to the notifications. It is null when the API has no private key and cannot send any notification.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The public key of the API
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PushPublicKey'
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
router.get('/public_key', PushSubscriptionsController.selectPublicKey);


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * /push_subscriptions:
 *   post:
 *     tags:
 *       - Push subscriptions
 *     summary: Subscribe a browser of the authenticated user to the notifications
 *     description: The browser then receives the reminders of the events of the user. A browser belongs to the last user who subscribed on it.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PushSubscriptionsInsert'
 *     responses:
 *       201:
 *         description: Created subscription
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PushSubscriptions'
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
 *       403:
 *         description: The user has reached the maximum number of subscriptions.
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
router.post('/', bodyValidator(PushSubscriptionsInsertSchema), PushSubscriptionsController.insertPushSubscription);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /push_subscriptions:
 *   delete:
 *     tags:
 *       - Push subscriptions
 *     summary: Unsubscribe a browser of the authenticated user from the notifications
 *     description: The browser no longer receives the reminders of the events of the user.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PushSubscriptionsDelete'
 *     responses:
 *       200:
 *         description: Deleted subscription
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PushSubscriptions'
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
 *         description: The user has no such subscription.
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
router.delete('/', bodyValidator(PushSubscriptionsDeleteSchema), PushSubscriptionsController.deletePushSubscription);



export default router;
