import { Request, Response } from 'express';
import { freshSessionValidator } from '../../../../src/core/middlewares/validators/fresh_session_validator.middleware';



const ONE_MINUTE_IN_MILLISECONDS = 60 * 1000;



/**
 * Fresh session middleware tests
 */
describe('Fresh session middleware tests', () => {
    it('Lets through a user who has just logged in', () => {
        expect(getForwardedError(buildToken({ session_started_at: Date.now() - ONE_MINUTE_IN_MILLISECONDS }))).toBeUndefined();
    });


    it('Refuses with 403 a user who logged in a while ago', () => {
        const token = buildToken({ session_started_at: Date.now() - 16 * ONE_MINUTE_IN_MILLISECONDS });

        expect(getForwardedError(token)).toMatchObject({ httpStatus: 403 });
    });


    it('Does not trust the date on which the token was renewed', () => {
        const token = buildToken({ session_started_at: 0, iat: Math.floor(Date.now() / 1000) });

        expect(getForwardedError(token)).toMatchObject({ httpStatus: 403 });
    });


    it('Refuses with 403 a token that does not tell when its session started', () => {
        const tokens = [buildToken({}), buildToken({ session_started_at: 'now' }), 'header.!!!.signature', 'not-a-token', ''];

        for (const token of tokens) {
            expect(getForwardedError(token)).toMatchObject({ httpStatus: 403 });
        }
    });
});



/*=========*/
/* HELPERS */
/*=========*/
/**
 * Builds an unsigned token: the authentication server has already checked the signature.
 * @param claims The content of the token
 * @returns The token
 */
function buildToken(claims: object): string {
    return `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
}

/**
 * Runs the middleware with a token.
 * @param token The token
 * @returns The error given to the next middleware, undefined if there is none
 */
function getForwardedError(token: string): unknown {
    const request = { headers: { authorization: `Bearer ${token}` } } as unknown as Request;
    const next = jest.fn();

    freshSessionValidator(request, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    return next.mock.calls[0][0];
}
