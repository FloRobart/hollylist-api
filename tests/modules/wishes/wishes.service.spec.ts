import * as WishesRepository from '../../../src/modules/wishes/wishes.repository';
import * as WishesService from '../../../src/modules/wishes/wishes.service';
import { Wish, WishInsert } from '../../../src/modules/wishes/wishes.types';



const USER_ID = 42;

const WISH_INSERT: WishInsert = {
    wish_name: 'Un livre de cuisine',
    wish_description: null,
    price: 29.9,
    link: null,
    wishlist_id: 7,
};

const WISH_ROW: Wish = {
    id: 1,
    ...WISH_INSERT,
    user_id: USER_ID,
    created_at: new Date('2026-11-01T10:00:00.000Z'),
    updated_at: new Date('2026-11-01T10:00:00.000Z'),
};



/**
 * Wishes service tests
 */
describe('Wishes service tests', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Creates a wish while the user is under the limit', async () => {
        jest.spyOn(WishesRepository, 'countWishes').mockResolvedValue(WishesService.MAX_WISHES_PER_USER - 1);
        const insertMock = jest.spyOn(WishesRepository, 'insertWish').mockResolvedValue(WISH_ROW);

        await expect(WishesService.insertWish(USER_ID, WISH_INSERT)).resolves.toEqual(WISH_ROW);
        expect(insertMock).toHaveBeenCalledWith(USER_ID, WISH_INSERT);
    });


    it('Refuses a new wish with 403 once the user has reached the limit', async () => {
        jest.spyOn(WishesRepository, 'countWishes').mockResolvedValue(WishesService.MAX_WISHES_PER_USER);
        const insertMock = jest.spyOn(WishesRepository, 'insertWish');

        await expect(WishesService.insertWish(USER_ID, WISH_INSERT)).rejects.toMatchObject({ httpStatus: 403 });
        expect(insertMock).not.toHaveBeenCalled();
    });


    it('Never sends a reservation to the owner of the wishlist, even if the database returned one', async () => {
        jest.spyOn(WishesRepository, 'selectWishes').mockResolvedValue([
            { ...WISH_ROW, is_reserved: true, reserved_by: 'Mamie' } as Wish,
        ]);

        const wishes = await WishesService.selectWishes(USER_ID);

        expect(wishes).toEqual([WISH_ROW]);
        expect(wishes[0]).not.toHaveProperty('is_reserved');
        expect(wishes[0]).not.toHaveProperty('reserved_by');
    });
});
