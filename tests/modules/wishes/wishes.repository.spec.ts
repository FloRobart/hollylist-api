import { Database } from '../../../src/core/models/Database.model';
import * as WishesRepository from '../../../src/modules/wishes/wishes.repository';
import { WishInsert } from '../../../src/modules/wishes/wishes.types';



const USER_ID = 42;
const WISH_ID = 5;
const WISHLIST_ID = 7;

const WISH: WishInsert = {
    wish_name: 'Un livre de cuisine',
    wish_description: 'En français',
    price: 29.9,
    link: null,
    wishlist_id: WISHLIST_ID,
};



/**
 * Wishes repository tests: a user only reaches its own wishes, never their reservations.
 */
describe('Wishes repository tests', () => {
    let executeMock: jest.SpyInstance;


    beforeEach(() => {
        /* PostgreSQL returns the NUMERIC price as a string */
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([{ id: WISH_ID, user_id: USER_ID, price: '29.90' }]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Selects only the wishes of the user, with their price as a number', async () => {
        const wishes = await WishesRepository.selectWishes(USER_ID);

        expect(executeMock).toHaveBeenCalledWith({ text: expect.stringContaining('WHERE user_id = $1'), values: [USER_ID] });
        expect(wishes[0].price).toBe(29.9);
    });


    it('Never reads the reservations of the relatives', async () => {
        await WishesRepository.selectWishes(USER_ID);
        await WishesRepository.insertWish(USER_ID, WISH);
        await WishesRepository.updateWish(USER_ID, WISH_ID, WISH);
        await WishesRepository.deleteWish(USER_ID, WISH_ID);

        for (const [query] of executeMock.mock.calls) {
            expect(query.text).not.toContain('wish_reservations');
        }
    });


    it('Creates a wish only in a wishlist of the user of the session', async () => {
        await WishesRepository.insertWish(USER_ID, WISH);

        expect(executeMock).toHaveBeenCalledWith({
            text: expect.stringContaining('WHERE wishlists.id = $5 AND wishlists.user_id = $6'),
            values: ['Un livre de cuisine', 'En français', 29.9, null, WISHLIST_ID, USER_ID],
        });
    });


    it('Answers 404 when the wishlist is not one of the user', async () => {
        executeMock.mockResolvedValue([]);

        await expect(WishesRepository.insertWish(USER_ID, WISH)).rejects.toMatchObject({ httpStatus: 404 });
    });


    it('Never moves a wish to another wishlist', async () => {
        await WishesRepository.updateWish(USER_ID, WISH_ID, WISH);

        expect(executeMock.mock.calls[0][0].text).not.toContain('wishlist_id');
    });


    it('Updates and deletes only a wish of the user, and answers 404 otherwise', async () => {
        executeMock.mockResolvedValue([]);

        await expect(WishesRepository.updateWish(USER_ID, WISH_ID, WISH)).rejects.toMatchObject({ httpStatus: 404 });
        expect(executeMock.mock.calls[0][0].text).toContain('WHERE id = $6 AND user_id = $5');

        await expect(WishesRepository.deleteWish(USER_ID, WISH_ID)).rejects.toMatchObject({ httpStatus: 404 });
        expect(executeMock.mock.calls[1][0]).toEqual({
            text: expect.stringContaining('WHERE id = $1 AND user_id = $2'),
            values: [WISH_ID, USER_ID],
        });
    });
});
