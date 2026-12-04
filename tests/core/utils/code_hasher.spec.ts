import crypto from 'node:crypto';
import { hashCode, isCodeMatching } from '../../../src/core/utils/code_hasher';



/**
 * Code hasher tests
 */
describe('Code hasher tests', () => {
    it('Never keeps the code in the hash', async () => {
        const codeHash = await hashCode('4821');

        expect(codeHash).not.toContain('4821');
        expect(codeHash).toMatch(/^scrypt\$16384\$8\$1\$[^$]+\$[^$]+$/);
    });


    it('Fits in the column of the database', async () => {
        expect((await hashCode('4821')).length).toBeLessThanOrEqual(255);
    });


    it('Recognizes the right code, and only it', async () => {
        const codeHash = await hashCode('4821');

        await expect(isCodeMatching('4821', codeHash)).resolves.toBe(true);
        await expect(isCodeMatching('4822', codeHash)).resolves.toBe(false);
        await expect(isCodeMatching('', codeHash)).resolves.toBe(false);
    });


    it('Gives two different hashes for the same code', async () => {
        expect(await hashCode('4821')).not.toBe(await hashCode('4821'));
    });


    it('Still recognizes a code hashed with other parameters', async () => {
        const key = crypto.scryptSync('4821', 'salt', 32, { N: 1024, r: 8, p: 1 });
        const formerHash = `scrypt$1024$8$1$${Buffer.from('salt').toString('base64')}$${key.toString('base64')}`;

        await expect(isCodeMatching('4821', formerHash)).resolves.toBe(true);
        await expect(isCodeMatching('4822', formerHash)).resolves.toBe(false);
    });
});
