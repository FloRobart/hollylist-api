import { Request, Response, NextFunction } from 'express';
import * as WishesService from './wishes.service';
import { WishInsert, WishUpdate } from './wishes.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the wishes of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the wishes, an empty array if there are none.
 * @param next The next middleware function.
 */
export const selectWishes = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const wishes = await WishesService.selectWishes(userId);
        res.status(200).json(wishes);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* INSERT */
/*========*/
/**
 * Creates a wish for the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated wish to create.
 * @param res The response: 201 with the created wish.
 * @param next The next middleware function.
 */
export const insertWish = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wish: WishInsert = req.body.validatedData.body;

        const insertedWish = await WishesService.insertWish(userId, wish);
        res.status(201).json(insertedWish);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of a wish of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wish to update.
 * @param req.body.validatedData.body The validated new fields of the wish.
 * @param res The response: 200 with the updated wish.
 * @param next The next middleware function.
 */
export const updateWish = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishId: number = req.body.validatedData.params.id;
        const wish: WishUpdate = req.body.validatedData.body;

        const updatedWish = await WishesService.updateWish(userId, wishId, wish);
        res.status(200).json(updatedWish);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes a wish of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the wish to delete.
 * @param res The response: 200 with the deleted wish.
 * @param next The next middleware function.
 */
export const deleteWish = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const wishId: number = req.body.validatedData.params.id;

        const deletedWish = await WishesService.deleteWish(userId, wishId);
        res.status(200).json(deletedWish);
    } catch (error) {
        next(error);
    }
};
