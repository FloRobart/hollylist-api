import { z } from "zod";



/**
 * Schema of a code sent by the client: 4 digits.
 */
const CodeSchema = z.string().regex(/^\d{4}$/);



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of the lock of a user, as stored in the database. The code itself is never stored.
 * An empty code_hash means that the user chose to open the application without a code.
 */
export const AppLockRowsSchema = z.object({
    code_hash: z.string().nonempty().nullable(),
    failed_attempts: z.int().min(0),
    blocked_until: z.date().nullable(),
});

/**
 * Schema of the state of the lock, sent to the client:
 *   - is_code_set: the user has chosen a code, asked at each opening;
 *   - is_without_code: the user chose to open the application without a code.
 * Both are false while the user has not chosen yet.
 */
export const AppLockSchema = z.object({
    is_code_set: z.boolean(),
    is_without_code: z.boolean(),
});

/**
 * Schema of the result of the check of a code, sent to the client:
 *   - valid: the code is the right one;
 *   - wrong: it is not, and remaining_attempts are left;
 *   - blocked: too many wrong codes, the next ones are refused during retry_after_seconds.
 */
export const AppLockVerificationSchema = z.object({
    status: z.enum(['valid', 'wrong', 'blocked']),
    remaining_attempts: z.int().min(0),
    retry_after_seconds: z.int().min(0),
});



/*========*/
/* INSERT */
/*========*/
/**
 * Schema of a code sent by the client, to choose it or to check it.
 */
export const AppLockCodeSchema = z.object({
    code: CodeSchema,
});



/*========*/
/* UPDATE */
/*========*/
/**
 * Schema of the change of a code: the current one is required.
 */
export const AppLockUpdateSchema = z.object({
    current_code: CodeSchema,
    new_code: CodeSchema,
});
