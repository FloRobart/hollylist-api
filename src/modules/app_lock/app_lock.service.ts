import { AppError } from '../../core/models/AppError.model';
import { hashCode, isCodeMatching } from '../../core/utils/code_hasher';
import * as AppLockRepository from './app_lock.repository';
import { AppLock, AppLockCode, AppLockRow, AppLockUpdate, AppLockVerification } from './app_lock.types';



/* A code of 4 digits only resists if it cannot be tried many times */
export const MAX_ATTEMPTS = 5;

/* Time to wait after too many wrong codes, in seconds */
export const BLOCK_DURATION = 5 * 60;

const ONE_SECOND_IN_MILLISECONDS = 1000;



/*========*/
/* SELECT */
/*========*/
/**
 * Tells whether a user has chosen a code.
 * @param userId The ID of the user.
 * @returns The state of the lock.
 * @throws AppError if the lock cannot be retrieved.
 */
export async function selectAppLock(userId: number): Promise<AppLock> {
    const appLock = await AppLockRepository.selectAppLock(userId);

    return { is_code_set: appLock !== null };
}

/**
 * Checks the code typed by a user.
 * @param userId The ID of the user.
 * @param typedCode The typed code.
 * @returns The result of the check.
 * @throws AppError 404 if the user has not chosen a code yet.
 */
export async function verifyCode(userId: number, { code }: AppLockCode): Promise<AppLockVerification> {
    const appLock = await AppLockRepository.countAttempt(userId, MAX_ATTEMPTS, BLOCK_DURATION);
    if (appLock === null) { return await explainRefusedAttempt(userId); }

    if (!await isCodeMatching(code, appLock.code_hash)) { return toFailedVerification(appLock); }

    await AppLockRepository.resetAttempts(userId);
    return { status: 'valid', remaining_attempts: MAX_ATTEMPTS, retry_after_seconds: 0 };
}


/*========*/
/* INSERT */
/*========*/
/**
 * Chooses the code of a user who has none.
 * @param userId The ID of the user.
 * @param chosenCode The chosen code.
 * @returns The state of the lock.
 * @throws AppError 409 if the user already has a code.
 */
export async function insertAppLock(userId: number, { code }: AppLockCode): Promise<AppLock> {
    await AppLockRepository.insertAppLock(userId, await hashCode(code));

    return { is_code_set: true };
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Changes the code of a user, who must type the current one. A wrong code counts as a failed attempt.
 * @param userId The ID of the user.
 * @param codes The current code and the new one.
 * @returns The result of the check of the current code. The code only changes if it is valid.
 * @throws AppError 404 if the user has not chosen a code yet.
 */
export async function updateAppLock(userId: number, codes: AppLockUpdate): Promise<AppLockVerification> {
    const verification = await verifyCode(userId, { code: codes.current_code });
    if (verification.status !== 'valid') { return verification; }

    await AppLockRepository.updateCode(userId, await hashCode(codes.new_code));
    return verification;
}


/*========*/
/* DELETE */
/*========*/
/**
 * Forgets the code of a user, who can then choose a new one.
 * @param userId The ID of the user.
 * @returns The state of the lock.
 * @throws AppError if the code cannot be forgotten.
 */
export async function deleteAppLock(userId: number): Promise<AppLock> {
    await AppLockRepository.deleteAppLock(userId);

    return { is_code_set: false };
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Explains why an attempt was refused without checking the code.
 * @param userId The ID of the user.
 * @returns The result of the check: the user is blocked.
 * @throws AppError 404 if the user has not chosen a code yet.
 */
async function explainRefusedAttempt(userId: number): Promise<AppLockVerification> {
    const appLock = await AppLockRepository.selectAppLock(userId);
    if (appLock === null) { throw new AppError("No code is set", 404); }

    return toFailedVerification(appLock);
}

/**
 * Builds the result of the check of a wrong code.
 * @param appLock The lock, once the attempt is counted.
 * @returns The result of the check.
 */
function toFailedVerification(appLock: AppLockRow): AppLockVerification {
    if (appLock.blocked_until === null) {
        return { status: 'wrong', remaining_attempts: MAX_ATTEMPTS - appLock.failed_attempts, retry_after_seconds: 0 };
    }

    const remainingTime = appLock.blocked_until.getTime() - Date.now();
    const retryAfterSeconds = Math.max(0, Math.ceil(remainingTime / ONE_SECOND_IN_MILLISECONDS));

    return { status: 'blocked', remaining_attempts: 0, retry_after_seconds: retryAfterSeconds };
}
