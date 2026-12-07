import { Request, Response, NextFunction } from 'express';
import * as AppLockService from './app_lock.service';
import { AppLockCode, AppLockUpdate } from './app_lock.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Tells whether the user has chosen a code.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the state of the lock.
 * @param next The next middleware function.
 */
export const selectAppLock = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const appLock = await AppLockService.selectAppLock(userId);
        res.status(200).json(appLock);
    } catch (error) {
        next(error);
    }
};

/**
 * Checks the code typed by the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated typed code.
 * @param res The response: 200 with the result of the check, even when the code is wrong.
 * @param next The next middleware function.
 */
export const verifyCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const typedCode: AppLockCode = req.body.validatedData.body;

        const verification = await AppLockService.verifyCode(userId, typedCode);
        res.status(200).json(verification);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* INSERT */
/*========*/
/**
 * Chooses the code of the user, who has none.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated chosen code.
 * @param res The response: 201 with the state of the lock.
 * @param next The next middleware function.
 */
export const insertAppLock = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const chosenCode: AppLockCode = req.body.validatedData.body;

        const appLock = await AppLockService.insertAppLock(userId, chosenCode);
        res.status(201).json(appLock);
    } catch (error) {
        next(error);
    }
};

/**
 * Chooses to open the application without a code, for a user who has none.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 201 with the state of the lock.
 * @param next The next middleware function.
 */
export const insertWithoutCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const appLock = await AppLockService.insertWithoutCode(userId);
        res.status(201).json(appLock);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* UPDATE */
/*========*/
/**
 * Changes the code of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated current code and new code.
 * @param res The response: 200 with the result of the check of the current code, even when it is wrong.
 * @param next The next middleware function.
 */
export const updateAppLock = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const codes: AppLockUpdate = req.body.validatedData.body;

        const verification = await AppLockService.updateAppLock(userId, codes);
        res.status(200).json(verification);
    } catch (error) {
        next(error);
    }
};

/**
 * Removes the code of the user, who then opens the application without a code.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated current code.
 * @param res The response: 200 with the result of the check of the current code, even when it is wrong.
 * @param next The next middleware function.
 */
export const removeCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const currentCode: AppLockCode = req.body.validatedData.body;

        const verification = await AppLockService.removeCode(userId, currentCode);
        res.status(200).json(verification);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Forgets the code of the user, who has just logged in again.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the state of the lock.
 * @param next The next middleware function.
 */
export const deleteAppLock = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const appLock = await AppLockService.deleteAppLock(userId);
        res.status(200).json(appLock);
    } catch (error) {
        next(error);
    }
};
