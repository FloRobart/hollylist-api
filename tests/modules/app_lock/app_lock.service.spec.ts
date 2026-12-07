import { hashCode } from '../../../src/core/utils/code_hasher';
import * as AppLockRepository from '../../../src/modules/app_lock/app_lock.repository';
import * as AppLockService from '../../../src/modules/app_lock/app_lock.service';
import { AppLockRow } from '../../../src/modules/app_lock/app_lock.types';



const USER_ID = 42;
const CODE = '4821';



/**
 * App lock service tests
 */
describe('App lock service tests', () => {
    let appLock: AppLockRow;
    let resetMock: jest.SpyInstance;


    beforeEach(async () => {
        appLock = { code_hash: await hashCode(CODE), failed_attempts: 1, blocked_until: null };
        resetMock = jest.spyOn(AppLockRepository, 'resetAttempts').mockResolvedValue();
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Tells whether a code is set, or the user chose none, and nothing else', async () => {
        jest.spyOn(AppLockRepository, 'selectAppLock')
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce(appLock)
            .mockResolvedValueOnce({ ...appLock, code_hash: null });

        await expect(AppLockService.selectAppLock(USER_ID)).resolves.toEqual({ is_code_set: false, is_without_code: false });
        await expect(AppLockService.selectAppLock(USER_ID)).resolves.toEqual({ is_code_set: true, is_without_code: false });
        await expect(AppLockService.selectAppLock(USER_ID)).resolves.toEqual({ is_code_set: false, is_without_code: true });
    });


    it('Stores the hash of the code, never the code', async () => {
        const insertMock = jest.spyOn(AppLockRepository, 'insertAppLock').mockResolvedValue();

        await AppLockService.insertAppLock(USER_ID, { code: CODE });

        expect(insertMock).toHaveBeenCalledWith(USER_ID, expect.stringMatching(/^scrypt\$/));
        expect(insertMock.mock.calls[0][1]).not.toContain(CODE);
    });


    it('Accepts the right code, and forgets the failed attempts', async () => {
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue(appLock);

        await expect(AppLockService.verifyCode(USER_ID, { code: CODE })).resolves.toMatchObject({ status: 'valid' });
        expect(resetMock).toHaveBeenCalledWith(USER_ID);
    });


    it('Refuses a wrong code, and tells how many attempts are left', async () => {
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue({ ...appLock, failed_attempts: 2 });

        await expect(AppLockService.verifyCode(USER_ID, { code: '0000' })).resolves.toEqual({
            status: 'wrong',
            remaining_attempts: AppLockService.MAX_ATTEMPTS - 2,
            retry_after_seconds: 0,
        });
        expect(resetMock).not.toHaveBeenCalled();
    });


    it('Blocks the next attempts after the last allowed one', async () => {
        const blockedUntil = new Date(Date.now() + AppLockService.BLOCK_DURATION * 1000);
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue({ ...appLock, failed_attempts: 5, blocked_until: blockedUntil });

        const verification = await AppLockService.verifyCode(USER_ID, { code: '0000' });

        expect(verification).toMatchObject({ status: 'blocked', remaining_attempts: 0 });
        expect(verification.retry_after_seconds).toBeGreaterThan(AppLockService.BLOCK_DURATION - 5);
    });


    it('Accepts the right code at the last allowed attempt', async () => {
        const blockedUntil = new Date(Date.now() + AppLockService.BLOCK_DURATION * 1000);
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue({ ...appLock, failed_attempts: 5, blocked_until: blockedUntil });

        await expect(AppLockService.verifyCode(USER_ID, { code: CODE })).resolves.toMatchObject({ status: 'valid' });
    });


    it('Refuses even the right code while the user is blocked', async () => {
        const blockedLock = { ...appLock, failed_attempts: 5, blocked_until: new Date(Date.now() + 60_000) };
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue(null);
        jest.spyOn(AppLockRepository, 'selectAppLock').mockResolvedValue(blockedLock);

        await expect(AppLockService.verifyCode(USER_ID, { code: CODE })).resolves.toMatchObject({ status: 'blocked' });
        expect(resetMock).not.toHaveBeenCalled();
    });


    it('Answers 404 when no code is set', async () => {
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue(null);
        jest.spyOn(AppLockRepository, 'selectAppLock').mockResolvedValue(null);

        await expect(AppLockService.verifyCode(USER_ID, { code: CODE })).rejects.toMatchObject({ httpStatus: 404 });
    });


    it('Changes the code only with the current one', async () => {
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue(appLock);
        const updateMock = jest.spyOn(AppLockRepository, 'updateCode').mockResolvedValue();

        await expect(AppLockService.updateAppLock(USER_ID, { current_code: '0000', new_code: '7390' })).resolves.toMatchObject({ status: 'wrong' });
        expect(updateMock).not.toHaveBeenCalled();

        await expect(AppLockService.updateAppLock(USER_ID, { current_code: CODE, new_code: '7390' })).resolves.toMatchObject({ status: 'valid' });
        expect(updateMock).toHaveBeenCalledWith(USER_ID, expect.stringMatching(/^scrypt\$/));
    });


    it('Opens the application without a code when the user chooses so', async () => {
        const insertMock = jest.spyOn(AppLockRepository, 'insertWithoutCode').mockResolvedValue();

        await expect(AppLockService.insertWithoutCode(USER_ID)).resolves.toEqual({ is_code_set: false, is_without_code: true });
        expect(insertMock).toHaveBeenCalledWith(USER_ID);
    });


    it('Removes the code only with the current one', async () => {
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue(appLock);
        const removeMock = jest.spyOn(AppLockRepository, 'removeCode').mockResolvedValue();

        await expect(AppLockService.removeCode(USER_ID, { code: '0000' })).resolves.toMatchObject({ status: 'wrong' });
        expect(removeMock).not.toHaveBeenCalled();

        await expect(AppLockService.removeCode(USER_ID, { code: CODE })).resolves.toMatchObject({ status: 'valid' });
        expect(removeMock).toHaveBeenCalledWith(USER_ID);
    });


    it('Answers 404 to a code typed by a user who chose to have none', async () => {
        jest.spyOn(AppLockRepository, 'countAttempt').mockResolvedValue(null);
        jest.spyOn(AppLockRepository, 'selectAppLock').mockResolvedValue({ ...appLock, code_hash: null });

        await expect(AppLockService.verifyCode(USER_ID, { code: CODE })).rejects.toMatchObject({ httpStatus: 404 });
        await expect(AppLockService.removeCode(USER_ID, { code: CODE })).rejects.toMatchObject({ httpStatus: 404 });
    });
});
