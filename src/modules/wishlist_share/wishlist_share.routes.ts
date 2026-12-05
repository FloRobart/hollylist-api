import { Router } from "express";
import * as WishlistShareController from "./wishlist_share.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { paramsQueryValidator } from "../../core/middlewares/validators/params_query_validator.middleware";
import { IdParamsSchema } from "../../core/schemas/common.schema";
import { WishlistShareExpirySchema } from "./wishlist_share.schema";



/*
 * The secret link of each wishlist. Whether a wishlist is shared, and until when, comes with the
 * wishlist itself (GET /wishlists).
 */
const router = Router();



/*========*/
/* UPSERT */
/*========*/
/**
 * @swagger
 * /wishlist_share/{id}:
 *   post:
 *     tags:
 *       - Wishlist share
 *     summary: Create a new secret link to a wishlist of the authenticated user
 *     description: Create a secret link to a wishlist of the authenticated user, which works until the end of the chosen day, or forever. The former link of this wishlist, if any, stops working. The relatives who open the link see the pseudo of the user.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the wishlist
 *         schema:
 *           type: integer
 *           example: 1
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WishlistShareExpiry'
 *     responses:
 *       201:
 *         description: The sharing of the wishlist, with the new link
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/WishlistShare'
 *       400:
 *         description: Bad request. Please check the input data, and that the last day is not over.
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
router.post('/:id', paramsQueryValidator(IdParamsSchema), bodyValidator(WishlistShareExpirySchema), WishlistShareController.createWishlistShare);


/*========*/
/* UPDATE */
/*========*/
/**
 * @swagger
 * /wishlist_share/{id}:
 *   put:
 *     tags:
 *       - Wishlist share
 *     summary: Change the last day of the secret link of a wishlist
 *     description: Change the day until which the secret link of a wishlist of the authenticated user works, or make it work forever. The link stays the same, an expired one works again.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the wishlist
 *         schema:
 *           type: integer
 *           example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WishlistShareExpiry'
 *     responses:
 *       200:
 *         description: The sharing of the wishlist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/WishlistShare'
 *       400:
 *         description: Bad request. Please check the input data, and that the last day is not over.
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
 *         description: The user has no shared wishlist with this ID.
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
router.put('/:id', paramsQueryValidator(IdParamsSchema), bodyValidator(WishlistShareExpirySchema), WishlistShareController.updateWishlistShareExpiry);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /wishlist_share/{id}:
 *   delete:
 *     tags:
 *       - Wishlist share
 *     summary: Stop sharing a wishlist of the authenticated user
 *     description: The secret link stops working. The wishes, and the reservations of the relatives, are kept.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the wishlist
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       200:
 *         description: The sharing of the wishlist, now without link
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/WishlistShare'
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
 *         description: The user has no shared wishlist with this ID.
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
router.delete('/:id', paramsQueryValidator(IdParamsSchema), WishlistShareController.deleteWishlistShare);



export default router;
