import { Router } from "express";
import * as WishesController from "./wishes.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { paramsQueryValidator } from "../../core/middlewares/validators/params_query_validator.middleware";
import { IdParamsSchema } from "../../core/schemas/common.schema";
import { WishesInsertSchema, WishesUpdateSchema } from "./wishes.schema";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /wishes:
 *   get:
 *     tags:
 *       - Wishes
 *     summary: Retrieve the wishes of the authenticated user
 *     description: Retrieve every wish of the authenticated user, of all its wishlists, in the order of their creation. The reservations of its relatives are never sent.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The wishes of the user, an empty array if there are none
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Wishes'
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
router.get('/', WishesController.selectWishes);


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * /wishes:
 *   post:
 *     tags:
 *       - Wishes
 *     summary: Add a wish to a wishlist of the authenticated user
 *     description: Add a wish to a wishlist of the authenticated user. Empty texts are stored as null.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WishesInsert'
 *     responses:
 *       201:
 *         description: Created wish
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wishes'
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
 *         description: The user has reached the maximum number of wishes.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error403'
 *       404:
 *         description: The user has no wishlist with this ID.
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
router.post('/', bodyValidator(WishesInsertSchema), WishesController.insertWish);


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * /wishes/{id}:
 *   put:
 *     tags:
 *       - Wishes
 *     summary: Update a wish of the authenticated user
 *     description: Replace every field of a wish of the authenticated user, except its wishlist. A reservation made by a relative is kept.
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
 *             $ref: '#/components/schemas/WishesUpdate'
 *     responses:
 *       200:
 *         description: Updated wish
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wishes'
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
 *         description: The user has no wish with this ID.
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
router.put('/:id', paramsQueryValidator(IdParamsSchema), bodyValidator(WishesUpdateSchema), WishesController.updateWish);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /wishes/{id}:
 *   delete:
 *     tags:
 *       - Wishes
 *     summary: Delete a wish of the authenticated user
 *     description: Delete a wish of the authenticated user, with its reservation if a relative made one.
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
 *         description: Deleted wish
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wishes'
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
 *         description: The user has no wish with this ID.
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
router.delete('/:id', paramsQueryValidator(IdParamsSchema), WishesController.deleteWish);



export default router;
