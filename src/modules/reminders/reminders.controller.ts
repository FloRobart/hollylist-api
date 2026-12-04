import { Request, Response, NextFunction } from 'express';
import * as RemindersService from './reminders.service';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the reminders to come of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the reminders, an empty array if there are none.
 * @param next The next middleware function.
 */
export const selectReminders = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const reminders = await RemindersService.selectReminders(userId);
        res.status(200).json(reminders);
    } catch (error) {
        next(error);
    }
};
