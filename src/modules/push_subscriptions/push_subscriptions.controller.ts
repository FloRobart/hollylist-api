import { Request, Response, NextFunction } from 'express';
import * as PushSubscriptionsService from './push_subscriptions.service';
import { PushSubscriptionDelete, PushSubscriptionInsert } from './push_subscriptions.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the public key of the API, which a browser needs to subscribe.
 * @param res The response: 200 with the public key, null when the API cannot send notifications.
 */
export const selectPublicKey = (_req: Request, res: Response) => {
    res.status(200).json(PushSubscriptionsService.selectPublicKey());
};


/*========*/
/* INSERT */
/*========*/
/**
 * Subscribes a browser of the user to the notifications.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated subscription of the browser.
 * @param res The response: 201 with the created subscription.
 * @param next The next middleware function.
 */
export const insertPushSubscription = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const subscription: PushSubscriptionInsert = req.body.validatedData.body;

        const insertedSubscription = await PushSubscriptionsService.insertPushSubscription(userId, subscription);
        res.status(201).json(insertedSubscription);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Unsubscribes a browser of the user from the notifications.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated subscription to delete.
 * @param res The response: 200 with the deleted subscription.
 * @param next The next middleware function.
 */
export const deletePushSubscription = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const subscription: PushSubscriptionDelete = req.body.validatedData.body;

        const deletedSubscription = await PushSubscriptionsService.deletePushSubscription(userId, subscription);
        res.status(200).json(deletedSubscription);
    } catch (error) {
        next(error);
    }
};
