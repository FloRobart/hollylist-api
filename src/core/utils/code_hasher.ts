import crypto from 'node:crypto';
import { promisify } from 'node:util';



/*
 * Hash of a short secret code, with scrypt and a random salt.
 * Format of the hash: "scrypt$<cost>$<block size>$<parallelization>$<salt in base64>$<key in base64>".
 * The parameters are stored with the key: they can be raised later, without losing the existing codes.
 */



const scrypt = promisify<string, Buffer, number, crypto.ScryptOptions, Buffer>(crypto.scrypt);

const ALGORITHM = 'scrypt';
const COST = 16384;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 1;
const SALT_LENGTH = 16;
const KEY_LENGTH = 32;



/**
 * Hashes a code, with a new random salt.
 * @param code The code
 * @returns The hash to store
 */
export async function hashCode(code: string): Promise<string> {
    const salt = crypto.randomBytes(SALT_LENGTH);
    const key = await scrypt(code, salt, KEY_LENGTH, { N: COST, r: BLOCK_SIZE, p: PARALLELIZATION });

    return [ALGORITHM, COST, BLOCK_SIZE, PARALLELIZATION, salt.toString('base64'), key.toString('base64')].join('$');
}

/**
 * Tells whether a code is the one of a hash. The comparison takes the same time whatever the code.
 * @param code The code to check
 * @param codeHash A hash made by hashCode
 * @returns true if the code is the right one
 */
export async function isCodeMatching(code: string, codeHash: string): Promise<boolean> {
    const [, cost, blockSize, parallelization, salt, storedKey] = codeHash.split('$');
    const expectedKey = Buffer.from(storedKey, 'base64');

    const key = await scrypt(code, Buffer.from(salt, 'base64'), expectedKey.length, {
        N: Number(cost),
        r: Number(blockSize),
        p: Number(parallelization),
    });

    return crypto.timingSafeEqual(key, expectedKey);
}
