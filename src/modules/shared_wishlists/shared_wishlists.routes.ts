import { Router } from "express";
import * as SharedWishlistsController from "./shared_wishlists.controller";
import { bodyValidator } from "../../core/middlewares/validators/body_validator.middleware";
import { paramsQueryValidator } from "../../core/middlewares/validators/params_query_validator.middleware";
import {
    ReservationsDeleteSchema,
    ReservationsInsertSchema,
    SharedWishlistParamsSchema,
    SharedWishParamsSchema,
} from "./shared_wishlists.schema";



/*
 * Routes of the relatives: mounted before the authentication middleware, they are reached without session.
 * The secret token of the link, of 256 bits, is what protects them: it cannot be guessed.
 */
const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /shared_wishlists/{token}:
 *   get:
 *     tags:
 *       - Shared wishlists
 *     summary: Retrieve a wishlist shared with a secret link
 *     description: Retrieve the name of the owner and its wishes, with their reservations. No authentication is needed, the token of the link is enough.
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 43
 *           maxLength: 43
 *     responses:
 *       200:
 *         description: The shared wishlist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SharedWishlists'
 *       400:
 *         description: Bad request. The token is not a valid one.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       404:
 *         description: No wishlist is shared with this link, or the link was replaced, stopped or expired.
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
router.get('/:token', paramsQueryValidator(SharedWishlistParamsSchema), SharedWishlistsController.selectSharedWishlist);


/*========*/
/* INSERT */
/*========*/
/**
 * @swagger
 * /shared_wishlists/{token}/wishes/{id}/reservation:
 *   post:
 *     tags:
 *       - Shared wishlists
 *     summary: Reserve a wish of a shared wishlist
 *     description: Reserve a wish, so that the other relatives know it is taken. The owner of the wishlist never knows. The key sent back is the only way to cancel the reservation.
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 43
 *           maxLength: 43
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReservationsInsert'
 *     responses:
 *       201:
 *         description: The reserved wish, and the key that cancels the reservation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Reservations'
 *       400:
 *         description: Bad request. Please check the input data.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       404:
 *         description: The wishlist of this link has no wish with this ID, or the link no longer works.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 *       409:
 *         description: The wish is already reserved.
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
router.post(
    '/:token/wishes/:id/reservation',
    paramsQueryValidator(SharedWishParamsSchema),
    bodyValidator(ReservationsInsertSchema),
    SharedWishlistsController.reserveWish,
);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /shared_wishlists/{token}/wishes/{id}/reservation:
 *   delete:
 *     tags:
 *       - Shared wishlists
 *     summary: Cancel the reservation of a wish of a shared wishlist
 *     description: Cancel a reservation, with the key given when it was made. The wish can then be reserved again.
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 43
 *           maxLength: 43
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
 *             $ref: '#/components/schemas/ReservationsDelete'
 *     responses:
 *       200:
 *         description: The wish, free again
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SharedWishes'
 *       400:
 *         description: Bad request. Please check the input data.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       404:
 *         description: The wish has no reservation made with this key, or the link no longer works.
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
router.delete(
    '/:token/wishes/:id/reservation',
    paramsQueryValidator(SharedWishParamsSchema),
    bodyValidator(ReservationsDeleteSchema),
    SharedWishlistsController.cancelReservation,
);



export default router;
