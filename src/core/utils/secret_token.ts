import crypto from 'node:crypto';



/*
 * Secret tokens given to the clients: the link of a shared wishlist, and the key of a reservation.
 * 32 random bytes cannot be guessed, even by trying a great many of them: only whoever received
 * a token can use it.
 */



/* Number of random bytes of a token: 256 bits */
const TOKEN_BYTES = 32;

/** Length of a token, once written in base64url without padding */
export const SECRET_TOKEN_LENGTH = 43;



/**
 * Creates a new random token.
 * @returns The token, in base64url: it can be written in a URL as it is.
 */
export function generateSecretToken(): string {
    return crypto.randomBytes(TOKEN_BYTES).toString('base64url');
}

/**
 * Hashes a token, to store it without being able to give it back.
 * A random token of 256 bits does not need a slow hash, unlike a short code chosen by a user
 * (see code_hasher.ts): it cannot be found by trying.
 * @param token The token
 * @returns The SHA-256 hash of the token, in hexadecimal (64 characters)
 */
export function hashSecretToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
}
