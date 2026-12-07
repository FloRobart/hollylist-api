import { AppError } from '../../core/models/AppError.model';
import { hashCode, isCodeMatching } from '../../core/utils/code_hasher';
import * as AppLockRepository from './app_lock.repository';
import { AppLock, AppLockCode, AppLockRow, AppLockUpdate, AppLockVerification } from './app_lock.types';



/* A code of 4 digits only resists if it cannot be tried many times */
export const MAX_ATTEMPTS = 5;

/* Time to wait after too many wrong codes, in seconds */
export const BLOCK_DURATION = 5 * 60;

const ONE_SECOND_IN_MILLISECONDS = 1000;

/* The three states of the lock sent to the client */
const NOT_CHOSEN: AppLock = { is_code_set: false, is_without_code: false };
const WITHOUT_CODE: AppLock = { is_code_set: false, is_without_code: true };
const WITH_CODE: AppLock = { is_code_set: true, is_without_code: false };



/*========*/
/* SELECT */
/*========*/
/**
 * Tells whether a user has chosen a code, chose to open the application without one, or has not chosen yet.
 * @param userId The ID of the user.
 * @returns The state of the lock.
 * @throws AppError if the lock cannot be retrieved.
 */
export async function selectAppLock(userId: number): Promise<AppLock> {
    const appLock = await AppLockRepository.selectAppLock(userId);
    if (appLock === null) { return NOT_CHOSEN; }

    return appLock.code_hash === null ? WITHOUT_CODE : WITH_CODE;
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
    if (appLock === null || appLock.code_hash === null) { return await explainRefusedAttempt(userId); }

    if (!await isCodeMatching(code, appLock.code_hash)) { return toFailedVerification(appLock); }

    await AppLockRepository.resetAttempts(userId);
    return { status: 'valid', remaining_attempts: MAX_ATTEMPTS, retry_after_seconds: 0 };
}


/*========*/
/* INSERT */
/*========*/
/**
 * Chooses the code of a user who has none, even if it chose to open the application without a code.
 * @param userId The ID of the user.
 * @param chosenCode The chosen code.
 * @returns The state of the lock.
 * @throws AppError 409 if the user already has a code.
 */
export async function insertAppLock(userId: number, { code }: AppLockCode): Promise<AppLock> {
    await AppLockRepository.insertAppLock(userId, await hashCode(code));

    return WITH_CODE;
}

/**
 * Chooses to open the application without a code, for a user who has none.
 * @param userId The ID of the user.
 * @returns The state of the lock.
 * @throws AppError 409 if the user already has a code: it must be typed to be removed.
 */
export async function insertWithoutCode(userId: number): Promise<AppLock> {
    await AppLockRepository.insertWithoutCode(userId);

    return WITHOUT_CODE;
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

/**
 * Removes the code of a user, who must type it. A wrong code counts as a failed attempt.
 * The application then opens without a code, on every device.
 * @param userId The ID of the user.
 * @param currentCode The current code.
 * @returns The result of the check of the current code. The code is only removed if it is valid.
 * @throws AppError 404 if the user has no code.
 */
export async function removeCode(userId: number, currentCode: AppLockCode): Promise<AppLockVerification> {
    const verification = await verifyCode(userId, currentCode);
    if (verification.status !== 'valid') { return verification; }

    await AppLockRepository.removeCode(userId);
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

    return NOT_CHOSEN;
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
    if (appLock === null || appLock.code_hash === null) { throw new AppError("No code is set", 404); }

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
