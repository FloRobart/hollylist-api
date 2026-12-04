import { Request, Response, NextFunction } from 'express';
import * as EventsService from './events.service';
import { EventInsert, EventUpdate } from './events.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the events of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param res The response: 200 with the events.
 * @param next The next middleware function.
 */
export const selectEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;

        const events = await EventsService.selectEvents(userId);
        res.status(200).json(events);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* INSERT */
/*========*/
/**
 * Creates an event of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.body The validated event to create.
 * @param res The response: 201 with the created event.
 * @param next The next middleware function.
 */
export const insertEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const event: EventInsert = req.body.validatedData.body;

        const insertedEvent = await EventsService.insertEvent(userId, event);
        res.status(201).json(insertedEvent);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of an event of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the event to update.
 * @param req.body.validatedData.body The validated new fields of the event.
 * @param res The response: 200 with the updated event.
 * @param next The next middleware function.
 */
export const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const eventId: number = req.body.validatedData.params.id;
        const event: EventUpdate = req.body.validatedData.body;

        const updatedEvent = await EventsService.updateEvent(userId, eventId, event);
        res.status(200).json(updatedEvent);
    } catch (error) {
        next(error);
    }
};


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes an event of the user.
 * @param req.body.user The user, added by the authorization middleware.
 * @param req.body.validatedData.params.id The ID of the event to delete.
 * @param res The response: 200 with the deleted event.
 * @param next The next middleware function.
 */
export const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId: number = req.body.user.id;
        const eventId: number = req.body.validatedData.params.id;

        const deletedEvent = await EventsService.deleteEvent(userId, eventId);
        res.status(200).json(deletedEvent);
    } catch (error) {
        next(error);
    }
};
