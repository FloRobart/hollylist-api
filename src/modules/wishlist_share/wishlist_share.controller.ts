import { Request, Response, NextFunction } from 'express';
import * as WishlistShareService from './wishlist_share.service';
import { UserSafe } from '../auth/auth.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Tells whether the user shares its wishlist, and with which secret link.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the token of the link, null if the wishlist is not shared.
 * @param next The next middleware function.
 */
export const selectWishlistShare = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const wishlistShare = await WishlistShareService.selectWishlistShare(userId);
        res.status(200).json(wishlistShare);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* UPSERT */
/*========*/
/**
 * Creates a new secret link to the wishlist of the user, which replaces the former one.
 * The relatives see the pseudo of the user, as the authentication server gives it now.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 201 with the token of the new link.
 * @param next The next middleware function.
 */
export const createWishlistShare = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user: UserSafe = req.body.user;

        const wishlistShare = await WishlistShareService.createWishlistShare(user.id, user.pseudo);
        res.status(201).json(wishlistShare);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Stops sharing the wishlist of the user: its secret link stops working.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the sharing, now without link.
 * @param next The next middleware function.
 */
export const deleteWishlistShare = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const wishlistShare = await WishlistShareService.deleteWishlistShare(userId);
        res.status(200).json(wishlistShare);
    } catch (error) {
        next(error);
    }
};
