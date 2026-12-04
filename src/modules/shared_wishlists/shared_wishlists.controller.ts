import { Request, Response, NextFunction } from 'express';
import * as SharedWishlistsService from './shared_wishlists.service';
import { ReservationDelete, ReservationInsert } from './shared_wishlists.types';



/*
 * Requests sent by the relatives, with the secret link and without session:
 * there is no user in req.body.user here.
 */



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the wishlist shared with a secret link.
 * @param req.body.validatedData.params.token The token of the link.
 * @param res The response: 200 with the name of the owner and its wishes.
 * @param next The next middleware function.
 */
export const selectSharedWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const shareToken: string = req.body.validatedData.params.token;

        const sharedWishlist = await SharedWishlistsService.selectSharedWishlist(shareToken);
        res.status(200).json(sharedWishlist);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* INSERT */
/*========*/
/**
 * Reserves a wish of a shared wishlist.
 * @param req.body.validatedData.params.token The token of the link.
 * @param req.body.validatedData.params.id The ID of the wish.
 * @param req.body.validatedData.body The name of the relative, if any.
 * @param res The response: 201 with the reserved wish and the key that cancels the reservation.
 * @param next The next middleware function.
 */
export const reserveWish = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const shareToken: string = req.body.validatedData.params.token;
        const wishId: number = req.body.validatedData.params.id;
        const reservation: ReservationInsert = req.body.validatedData.body;

        const createdReservation = await SharedWishlistsService.reserveWish(shareToken, wishId, reservation);
        res.status(201).json(createdReservation);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Cancels the reservation of a wish of a shared wishlist.
 * @param req.body.validatedData.params.token The token of the link.
 * @param req.body.validatedData.params.id The ID of the wish.
 * @param req.body.validatedData.body The key given at the reservation.
 * @param res The response: 200 with the wish, free again.
 * @param next The next middleware function.
 */
export const cancelReservation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const shareToken: string = req.body.validatedData.params.token;
        const wishId: number = req.body.validatedData.params.id;
        const cancellation: ReservationDelete = req.body.validatedData.body;

        const freedWish = await SharedWishlistsService.cancelReservation(shareToken, wishId, cancellation);
        res.status(200).json(freedWish);
    } catch (error) {
        next(error);
    }
};
