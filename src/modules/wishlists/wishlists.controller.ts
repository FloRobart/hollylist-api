import { Request, Response, NextFunction } from 'express';
import * as WishlistsService from './wishlists.service';
import { WishlistInsert, WishlistUpdate } from './wishlists.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the wishlists of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the wishlists, an empty array if there are none.
 * @param next The next middleware function.
 */
export const selectWishlists = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const wishlists = await WishlistsService.selectWishlists(userId);
        res.status(200).json(wishlists);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* INSERT */
/*========*/
/**
 * Creates a wishlist for the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated wishlist to create.
 * @param res The response: 201 with the created wishlist.
 * @param next The next middleware function.
 */
export const insertWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishlist: WishlistInsert = req.body.validatedData.body;

        const insertedWishlist = await WishlistsService.insertWishlist(userId, wishlist);
        res.status(201).json(insertedWishlist);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of a wishlist of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wishlist to update.
 * @param req.body.validatedData.body The validated new fields of the wishlist.
 * @param res The response: 200 with the updated wishlist.
 * @param next The next middleware function.
 */
export const updateWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishlistId: number = req.body.validatedData.params.id;
        const wishlist: WishlistUpdate = req.body.validatedData.body;

        const updatedWishlist = await WishlistsService.updateWishlist(userId, wishlistId, wishlist);
        res.status(200).json(updatedWishlist);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes a wishlist of the user, with its wishes and its link.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wishlist to delete.
 * @param res The response: 200 with the deleted wishlist.
 * @param next The next middleware function.
 */
export const deleteWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishlistId: number = req.body.validatedData.params.id;

        const deletedWishlist = await WishlistsService.deleteWishlist(userId, wishlistId);
        res.status(200).json(deletedWishlist);
    } catch (error) {
        next(error);
    }
};
