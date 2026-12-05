import { AppError } from '../../core/models/AppError.model';
import * as WishesRepository from './wishes.repository';
import { WishesSchema } from './wishes.schema';
import { Wish, WishInsert, WishUpdate } from './wishes.types';



/* Far above what a relative would read: only there so that a single account cannot fill the database */
export const MAX_WISHES_PER_USER = 500;



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the wishes of a user, of all its wishlists.
 * @param userId The ID of the user.
 * @returns The wishes of the user.
 * @throws AppError if the wishes cannot be retrieved.
 */
export async function selectWishes(userId: number): Promise<Wish[]> {
    const wishes = await WishesRepository.selectWishes(userId);

    const parsedWishes = WishesSchema.array().safeParse(wishes);
    if (!parsedWishes.success) { throw new AppError("Failed to parse wishes", 500); }

    return parsedWishes.data;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates a wish in a wishlist of a user.
 * @param userId The ID of the user.
 * @param wish The wish to create.
 * @returns The created wish.
 * @throws AppError 403 if the user already has MAX_WISHES_PER_USER wishes, 404 if it has no wishlist with this ID.
 */
export async function insertWish(userId: number, wish: WishInsert): Promise<Wish> {
    await checkWishesLimit(userId);

    const insertedWish = await WishesRepository.insertWish(userId, wish);
    return parseWish(insertedWish, "inserted");
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of a wish of a user.
 * @param userId The ID of the user.
 * @param wishId The ID of the wish to update.
 * @param wish The new fields of the wish.
 * @returns The updated wish.
 * @throws AppError 404 if the user has no wish with this ID.
 */
export async function updateWish(userId: number, wishId: number, wish: WishUpdate): Promise<Wish> {
    const updatedWish = await WishesRepository.updateWish(userId, wishId, wish);
    return parseWish(updatedWish, "updated");
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes a wish of a user.
 * @param userId The ID of the user.
 * @param wishId The ID of the wish to delete.
 * @returns The deleted wish.
 * @throws AppError 404 if the user has no wish with this ID.
 */
export async function deleteWish(userId: number, wishId: number): Promise<Wish> {
    const deletedWish = await WishesRepository.deleteWish(userId, wishId);
    return parseWish(deletedWish, "deleted");
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Refuses a new wish to a user who already has MAX_WISHES_PER_USER wishes.
 * @param userId The ID of the user.
 * @throws AppError 403 if the user has reached the limit.
 */
async function checkWishesLimit(userId: number): Promise<void> {
    const wishesCount = await WishesRepository.countWishes(userId);
    if (wishesCount < MAX_WISHES_PER_USER) return;

    throw new AppError(`A user cannot have more than ${MAX_WISHES_PER_USER} wishes`, 403);
}

/**
 * Checks a wish written in the database, before it is sent to the client.
 * @param wish The wish returned by the repository.
 * @param action What was done to the wish, for the error message.
 * @returns The checked wish.
 * @throws AppError 500 if the wish does not match the schema, although the write succeeded.
 */
function parseWish(wish: Wish, action: string): Wish {
    const parsedWish = WishesSchema.safeParse(wish);
    if (!parsedWish.success) { throw new AppError(`Failed to parse wish (wish ${action} successfully)`, 500); }

    return parsedWish.data;
}
