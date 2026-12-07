import { AppError } from "../../core/models/AppError.model";
import { Database } from "../../core/models/Database.model";
import { AppLockRow } from "./app_lock.types";



/*
 * A user has at most one lock, shared by all of its devices.
 * A lock without code_hash means that the user chose to open the application without a code.
 * Database.execute already turns any failure into an AppError, without revealing the database.
 */



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the lock of a user.
 * @param userId The ID of the user.
 * @returns The lock, or null if the user has not chosen yet between a code and no code.
 * @throws AppError if the lock cannot be retrieved.
 */
export async function selectAppLock(userId: number): Promise<AppLockRow | null> {
    const query = "SELECT code_hash, failed_attempts, blocked_until FROM app_locks WHERE user_id = $1;";

    const rows = await Database.execute<AppLockRow>({ text: query, values: [userId] });
    return rows[0] ?? null;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Sets the code of a user who has none: either it has not chosen yet, or it chose to open the
 * application without a code. An existing code is never replaced: it must be typed to be changed.
 * @param userId The ID of the user.
 * @param codeHash The hash of the code.
 * @throws AppError 409 if the user already has a code.
 */
export async function insertAppLock(userId: number, codeHash: string): Promise<void> {
    const query = `
        INSERT INTO app_locks (user_id, code_hash)
        VALUES ($1, $2)
        ON CONFLICT (user_id) DO UPDATE
            SET code_hash = EXCLUDED.code_hash, failed_attempts = 0, blocked_until = NULL
            WHERE app_locks.code_hash IS NULL
        RETURNING user_id;
    `;

    const rows = await Database.execute({ text: query, values: [userId, codeHash] });
    if (rows.length === 0) { throw new AppError("A code is already set", 409); }
}

/**
 * Remembers that a user, who has no code, chose to open the application without one.
 * Choosing it again changes nothing.
 * @param userId The ID of the user.
 * @throws AppError 409 if the user already has a code.
 */
export async function insertWithoutCode(userId: number): Promise<void> {
    const query = `
        INSERT INTO app_locks (user_id, code_hash)
        VALUES ($1, NULL)
        ON CONFLICT (user_id) DO UPDATE
            SET code_hash = NULL
            WHERE app_locks.code_hash IS NULL
        RETURNING user_id;
    `;

    const rows = await Database.execute({ text: query, values: [userId] });
    if (rows.length === 0) { throw new AppError("A code is already set", 409); }
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Counts an attempt to type the code, before the code is checked: attempts sent at the same time
 * are then all counted. A right code resets the counter with resetAttempts.
 * The last allowed attempt blocks the next ones for a while. Once this time is over, the counter starts again.
 * @param userId The ID of the user.
 * @param maxAttempts The number of attempts allowed before the block.
 * @param blockDuration The duration of the block, in seconds.
 * @returns The lock once the attempt is counted, or null if the user has no code or is blocked.
 * @throws AppError if the attempt cannot be counted.
 */
export async function countAttempt(userId: number, maxAttempts: number, blockDuration: number): Promise<AppLockRow | null> {
    const query = `
        UPDATE app_locks
        SET
            failed_attempts = CASE WHEN blocked_until IS NULL THEN failed_attempts + 1 ELSE 1 END,
            blocked_until = CASE
                WHEN blocked_until IS NULL AND failed_attempts + 1 >= $2 THEN CURRENT_TIMESTAMP + make_interval(secs => $3)
            END
        WHERE user_id = $1
            AND code_hash IS NOT NULL
            AND (blocked_until IS NULL OR blocked_until <= CURRENT_TIMESTAMP)
        RETURNING code_hash, failed_attempts, blocked_until;
    `;

    const rows = await Database.execute<AppLockRow>({ text: query, values: [userId, maxAttempts, blockDuration] });
    return rows[0] ?? null;
}

/**
 * Forgets the failed attempts of a user, who has just typed the right code.
 * @param userId The ID of the user.
 * @throws AppError if the attempts cannot be reset.
 */
export async function resetAttempts(userId: number): Promise<void> {
    const query = "UPDATE app_locks SET failed_attempts = 0, blocked_until = NULL WHERE user_id = $1;";

    await Database.execute({ text: query, values: [userId] });
}

/**
 * Replaces the code of a user.
 * @param userId The ID of the user.
 * @param codeHash The hash of the new code.
 * @throws AppError if the code cannot be replaced.
 */
export async function updateCode(userId: number, codeHash: string): Promise<void> {
    const query = "UPDATE app_locks SET code_hash = $2 WHERE user_id = $1;";

    await Database.execute({ text: query, values: [userId, codeHash] });
}

/**
 * Removes the code of a user, who then opens the application without a code.
 * @param userId The ID of the user.
 * @throws AppError if the code cannot be removed.
 */
export async function removeCode(userId: number): Promise<void> {
    const query = "UPDATE app_locks SET code_hash = NULL, failed_attempts = 0, blocked_until = NULL WHERE user_id = $1;";

    await Database.execute({ text: query, values: [userId] });
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes the lock of a user, who can then choose a new code.
 * @param userId The ID of the user.
 * @throws AppError if the lock cannot be deleted.
 */
export async function deleteAppLock(userId: number): Promise<void> {
    const query = "DELETE FROM app_locks WHERE user_id = $1;";

    await Database.execute({ text: query, values: [userId] });
}
