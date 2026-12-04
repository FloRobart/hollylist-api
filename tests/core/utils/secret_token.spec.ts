import { SecretTokenSchema } from '../../../src/core/schemas/common.schema';
import { generateSecretToken, hashSecretToken, SECRET_TOKEN_LENGTH } from '../../../src/core/utils/secret_token';



/**
 * Secret token tests
 */
describe('Secret token tests', () => {
    it('Creates tokens that can be written in a URL, and that the schema accepts', () => {
        const token = generateSecretToken();

        expect(token).toHaveLength(SECRET_TOKEN_LENGTH);
        expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(SecretTokenSchema.safeParse(token).success).toBe(true);
    });


    it('Never creates the same token twice', () => {
        const tokens = new Set(Array.from({ length: 100 }, generateSecretToken));

        expect(tokens.size).toBe(100);
    });


    it('Hashes a token without keeping it, in the size of the column of the database', () => {
        const token = generateSecretToken();
        const tokenHash = hashSecretToken(token);

        expect(tokenHash).not.toContain(token);
        expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
        expect(hashSecretToken(token)).toBe(tokenHash);
    });


    it('Refuses a token of another length, or with other characters', () => {
        const validToken = generateSecretToken();
        const invalidTokens = ['', validToken.slice(1), `${validToken}a`, `${validToken.slice(1)}/`, `${validToken.slice(1)}=`];

        for (const token of invalidTokens) {
            expect(SecretTokenSchema.safeParse(token).success).toBe(false);
        }
    });
});
