import { Request, Response, NextFunction } from 'express';
import * as WishlistShareService from './wishlist_share.service';
import { UserSafe } from '../auth/auth.types';
import { WishlistShareExpiry } from './wishlist_share.types';



/*========*/
/* UPSERT */
/*========*/
/**
 * Creates a new secret link to a wishlist of the user, which replaces the former one.
 * The relatives see the pseudo of the user, as the authentication server gives it now.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wishlist.
 * @param req.body.validatedData.body The last day on which the link works, if the user chose one.
 * @param res The response: 201 with the sharing of the wishlist, with the new link.
 * @param next The next middleware function.
 */
export const createWishlistShare = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user: UserSafe = req.body.user;
        const wishlistId: number = req.body.validatedData.params.id;
        const expiry: WishlistShareExpiry = req.body.validatedData.body;

        const wishlistShare = await WishlistShareService.createWishlistShare(user.id, wishlistId, user.pseudo, expiry);
        res.status(201).json(wishlistShare);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* UPDATE */
/*========*/
/**
 * Changes the last day on which the secret link of a wishlist of the user works.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wishlist.
 * @param req.body.validatedData.body The last day on which the link works, if the user chose one.
 * @param res The response: 200 with the sharing of the wishlist.
 * @param next The next middleware function.
 */
export const updateWishlistShareExpiry = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishlistId: number = req.body.validatedData.params.id;
        const expiry: WishlistShareExpiry = req.body.validatedData.body;

        const wishlistShare = await WishlistShareService.updateWishlistShareExpiry(userId, wishlistId, expiry);
        res.status(200).json(wishlistShare);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Stops sharing a wishlist of the user: its secret link stops working.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wishlist.
 * @param res The response: 200 with the sharing, now without link.
 * @param next The next middleware function.
 */
export const deleteWishlistShare = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishlistId: number = req.body.validatedData.params.id;

        const wishlistShare = await WishlistShareService.deleteWishlistShare(userId, wishlistId);
        res.status(200).json(wishlistShare);
    } catch (error) {
        next(error);
    }
};
