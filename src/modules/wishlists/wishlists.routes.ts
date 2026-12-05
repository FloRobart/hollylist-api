import { Router } from "express";
import * as WishlistsController from "./wishlists.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { paramsQueryValidator } from "../../core/middlewares/validators/params_query_validator.middleware";
import { IdParamsSchema } from "../../core/schemas/common.schema";
import { WishlistsInsertSchema, WishlistsUpdateSchema } from "./wishlists.schema";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /wishlists:
 *   get:
 *     tags:
 *       - Wishlists
 *     summary: Retrieve the wishlists of the authenticated user
 *     description: Retrieve every wishlist of the authenticated user, in the order of their creation, with the date of its occasion and the secret link that shares it.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The wishlists of the user, an empty array if there are none
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Wishlists'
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
router.get('/', WishlistsController.selectWishlists);


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * /wishlists:
 *   post:
 *     tags:
 *       - Wishlists
 *     summary: Create a wishlist for the authenticated user
 *     description: Create a wishlist for an occasion of a year, or for the whole year without occasion. It is not shared until a link is created.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WishlistsInsert'
 *     responses:
 *       201:
 *         description: Created wishlist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wishlists'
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
 *         description: The user has reached the maximum number of wishlists.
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
router.post('/', bodyValidator(WishlistsInsertSchema), WishlistsController.insertWishlist);


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * /wishlists/{id}:
 *   put:
 *     tags:
 *       - Wishlists
 *     summary: Update a wishlist of the authenticated user
 *     description: Replace every field of a wishlist of the authenticated user. When the wishlist moves to another year, the reservations of the relatives, made for the former year, are deleted.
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
 *             $ref: '#/components/schemas/WishlistsInsert'
 *     responses:
 *       200:
 *         description: Updated wishlist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wishlists'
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
router.put('/:id', paramsQueryValidator(IdParamsSchema), bodyValidator(WishlistsUpdateSchema), WishlistsController.updateWishlist);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /wishlists/{id}:
 *   delete:
 *     tags:
 *       - Wishlists
 *     summary: Delete a wishlist of the authenticated user
 *     description: Delete a wishlist of the authenticated user, with its wishes, its secret link and the reservations of the relatives.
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
 *         description: Deleted wishlist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wishlists'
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
router.delete('/:id', paramsQueryValidator(IdParamsSchema), WishlistsController.deleteWishlist);



export default router;
