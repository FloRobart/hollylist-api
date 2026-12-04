import { Router } from "express";
import * as WishlistShareController from "./wishlist_share.controller";



const router = Router();



/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * /wishlist_share:
 *   get:
 *     tags:
 *       - Wishlist share
 *     summary: Know whether the authenticated user shares its wishlist
 *     description: Retrieve the token of the secret link to the wishlist of the authenticated user, or null if it is not shared.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The sharing of the wishlist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/WishlistShare'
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
router.get('/', WishlistShareController.selectWishlistShare);


/*========*/
/* UPSERT */
/*========*/
/**
 * @swagger
 * /wishlist_share:
 *   post:
 *     tags:
 *       - Wishlist share
 *     summary: Create a new secret link to the wishlist of the authenticated user
 *     description: Create a secret link to the wishlist of the authenticated user. The former link, if any, stops working. The relatives who open the link see the pseudo of the user.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: The new link
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/WishlistShare'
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
router.post('/', WishlistShareController.createWishlistShare);


/*========*/
/* DELETE */
/*========*/
/**
 * @swagger
 * /wishlist_share:
 *   delete:
 *     tags:
 *       - Wishlist share
 *     summary: Stop sharing the wishlist of the authenticated user
 *     description: The secret link stops working. The wishes, and the reservations of the relatives, are kept.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The sharing, now without link
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/WishlistShare'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       404:
 *         description: The wishlist of the user is not shared.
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
router.delete('/', WishlistShareController.deleteWishlistShare);



export default router;
