import { Router } from "express";
import * as EventsController from "./events.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { paramsQueryValidator } from "../../core/middlewares/validators/params_query_validator.middleware";
import { IdParamsSchema } from "../../core/schemas/common.schema";
import { EventsInsertSchema, EventsUpdateSchema } from "./events.schema";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /events:
 *   get:
 *     tags:
 *       - Events
 *     summary: Retrieve the events of the authenticated user
 *     description: Retrieve every event of the authenticated user, with its next date for each person it concerns. A new user starts with the birthdays and Christmas.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The events of the user
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Events'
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
router.get('/', EventsController.selectEvents);


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * /events:
 *   post:
 *     tags:
 *       - Events
 *     summary: Create an event of the authenticated user
 *     description: Create an event of the authenticated user, with the people it concerns. The date of an event of the calendar (Christmas, Mothers' Day...) is found by the API, whatever the client sends.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EventsInsert'
 *     responses:
 *       201:
 *         description: Created event
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Events'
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
 *         description: The user has reached the maximum number of events.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error403'
 *       409:
 *         description: The user already has this event of the calendar.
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
router.post('/', bodyValidator(EventsInsertSchema), EventsController.insertEvent);


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * /events/{id}:
 *   put:
 *     tags:
 *       - Events
 *     summary: Update an event of the authenticated user
 *     description: Replace every field of an event of the authenticated user, and the people it concerns. Its type never changes.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EventsUpdate'
 *     responses:
 *       200:
 *         description: Updated event
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Events'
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
 *         description: The user has no event with this ID.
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
router.put('/:id', paramsQueryValidator(IdParamsSchema), bodyValidator(EventsUpdateSchema), EventsController.updateEvent);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /events/{id}:
 *   delete:
 *     tags:
 *       - Events
 *     summary: Delete an event of the authenticated user
 *     description: Delete an event of the authenticated user. Its gifts are kept, without event. The birthdays cannot be deleted.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       200:
 *         description: Deleted event
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Events'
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
 *         description: The birthdays cannot be deleted.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error403'
 *       404:
 *         description: The user has no event with this ID.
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
router.delete('/:id', paramsQueryValidator(IdParamsSchema), EventsController.deleteEvent);



export default router;
