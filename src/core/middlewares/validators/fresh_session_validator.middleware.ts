import { Request, Response, NextFunction } from "express";
import { AppError } from "../../models/AppError.model";
import { SessionClaimsSchema } from "../../../modules/auth/auth.schema";



/* Time during which a session is fresh after the login, in milliseconds */
const FRESH_SESSION_DURATION = 15 * 60 * 1000;



/**
 * Middleware that only lets through a user who has just logged in with the code received by email.
 * It must come after authorizationValidator: the authentication server has then checked the token,
 * whose content can be trusted.
 * @throws AppError with status 403 if the session is not fresh.
 */
export const freshSessionValidator = (req: Request, _res: Response, next: NextFunction) => {
    const sessionAge = Date.now() - readSessionStart(req.headers.authorization);
    if (sessionAge <= FRESH_SESSION_DURATION) { return next(); }

    next(new AppError("A recent login is required", 403));
};

/**
 * Reads when the session of a token started. Renewing a token does not start a new session.
 * @param authorization The Authorization header, as "Bearer <token>"
 * @returns The start of the session in milliseconds, 0 if the token does not say it
 */
function readSessionStart(authorization: string = ""): number {
    try {
        const payload = Buffer.from(authorization.split(".")[1], "base64url").toString("utf8");

        return SessionClaimsSchema.parse(JSON.parse(payload)).session_started_at;
    } catch {
        return 0;
    }
}
