import { Database } from '../../../src/core/models/Database.model';
import * as AppLockRepository from '../../../src/modules/app_lock/app_lock.repository';



const USER_ID = 42;



/**
 * App lock repository tests
 */
describe('App lock repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Gives null when the user has no code', async () => {
        await expect(AppLockRepository.selectAppLock(USER_ID)).resolves.toBeNull();
    });


    it('Never replaces an existing code by a new one', async () => {
        await expect(AppLockRepository.insertAppLock(USER_ID, 'hash')).rejects.toMatchObject({ httpStatus: 409 });

        expect(executeMock.mock.calls[0][0].text).toContain('ON CONFLICT DO NOTHING');
    });


    it('Counts an attempt and checks the block in a single query', async () => {
        await expect(AppLockRepository.countAttempt(USER_ID, 5, 300)).resolves.toBeNull();

        const query = executeMock.mock.calls[0][0];
        expect(executeMock).toHaveBeenCalledTimes(1);
        expect(query.text).toContain('UPDATE app_locks');
        expect(query.text).toContain('WHERE user_id = $1 AND (blocked_until IS NULL OR blocked_until <= CURRENT_TIMESTAMP)');
        expect(query.values).toEqual([USER_ID, 5, 300]);
    });


    it('Only touches the code of the user', async () => {
        await AppLockRepository.resetAttempts(USER_ID);
        await AppLockRepository.updateCode(USER_ID, 'hash');
        await AppLockRepository.deleteAppLock(USER_ID);

        for (const [query] of executeMock.mock.calls) {
            expect(query.text).toContain('WHERE user_id = $1');
            expect(query.values[0]).toBe(USER_ID);
        }
    });
});
