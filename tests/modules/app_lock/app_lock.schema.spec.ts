import { AppLockCodeSchema, AppLockUpdateSchema } from '../../../src/modules/app_lock/app_lock.schema';



/**
 * Schemas of the codes sent by the client
 */
describe('App lock schemas tests', () => {
    it('Accepts a code of 4 digits, even starting with 0', () => {
        expect(AppLockCodeSchema.parse({ code: '0042' })).toEqual({ code: '0042' });
    });


    it('Refuses anything else', () => {
        for (const code of ['123', '12345', 'abcd', '12 4', ' 1234', '', 1234, null, undefined]) {
            expect(AppLockCodeSchema.safeParse({ code }).success).toBe(false);
        }
    });


    it('Requires the current code to change it', () => {
        expect(AppLockUpdateSchema.safeParse({ current_code: '4821', new_code: '7390' }).success).toBe(true);
        expect(AppLockUpdateSchema.safeParse({ new_code: '7390' }).success).toBe(false);
    });
});
