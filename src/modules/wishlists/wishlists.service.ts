import { AppError } from '../../core/models/AppError.model';
import { getCalendarDate } from '../events/events.service';
import * as WishlistsRepository from './wishlists.repository';
import { WishlistsSchema } from './wishlists.schema';
import { Occasion, Wishlist, WishlistInsert, WishlistUpdate } from './wishlists.types';



/* Far above the needs of a user: only there so that a single account cannot fill the database */
export const MAX_WISHLISTS_PER_USER = 100;



/*========*/
/* SELECT */
/*========*/
/**
 * Gets all the wishlists of a user, with the date of their occasion and the link that shares them.
 * @param userId The ID of the user.
 * @returns The wishlists of the user.
 * @throws AppError if the wishlists cannot be retrieved.
 */
export async function selectWishlists(userId: number): Promise<Wishlist[]> {
    const wishlists = await WishlistsRepository.selectWishlists(userId);

    const parsedWishlists = WishlistsSchema.array().safeParse(wishlists.map(withOccasionDate));
    if (!parsedWishlists.success) { throw new AppError("Failed to parse wishlists", 500); }

    return parsedWishlists.data;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Creates a wishlist for a user.
 * @param userId The ID of the user.
 * @param wishlist The wishlist to create.
 * @returns The created wishlist, not shared yet.
 * @throws AppError 403 if the user already has MAX_WISHLISTS_PER_USER wishlists.
 */
export async function insertWishlist(userId: number, wishlist: WishlistInsert): Promise<Wishlist> {
    await checkWishlistsLimit(userId);

    const insertedWishlistId = await WishlistsRepository.insertWishlist(userId, withoutCalendarDate(wishlist));
    return await selectWishlist(userId, insertedWishlistId, "inserted");
}


/*========*/
/* UPDATE */
/*========*/
/**
 * Replaces the fields of a wishlist of a user. Moving it to another year deletes the reservations of
 * the relatives, made for the former year.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist to update.
 * @param wishlist The new fields of the wishlist.
 * @returns The updated wishlist.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function updateWishlist(userId: number, wishlistId: number, wishlist: WishlistUpdate): Promise<Wishlist> {
    await WishlistsRepository.updateWishlist(userId, wishlistId, withoutCalendarDate(wishlist));
    return await selectWishlist(userId, wishlistId, "updated");
}


/*========*/
/* DELETE */
/*========*/
/**
 * Deletes a wishlist of a user, with its wishes and its link.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist to delete.
 * @returns The deleted wishlist.
 * @throws AppError 404 if the user has no wishlist with this ID.
 */
export async function deleteWishlist(userId: number, wishlistId: number): Promise<Wishlist> {
    const wishlist = await selectWishlist(userId, wishlistId, "found");

    await WishlistsRepository.deleteWishlist(userId, wishlistId);
    return wishlist;
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Gives an occasion its date: the one of the calendar for Christmas or Easter, the one chosen by the
 * user for the others.
 * @param occasion The occasion, as stored in the database.
 * @returns The same occasion, with its date when it is known.
 */
export function withOccasionDate<T extends Occasion>(occasion: T): T {
    if (occasion.occasion_type === null || occasion.occasion_year === null) { return occasion; }

    const calendarDate = getCalendarDate(occasion.occasion_type, occasion.occasion_year);
    return { ...occasion, occasion_date: calendarDate ?? occasion.occasion_date };
}

/**
 * Removes the date of an occasion of the calendar before it is stored: the API computes it from the year.
 * @param wishlist The wishlist sent by the client.
 * @returns The wishlist to store.
 */
function withoutCalendarDate(wishlist: WishlistInsert): WishlistInsert {
    if (wishlist.occasion_type === null || wishlist.occasion_year === null) { return wishlist; }
    if (getCalendarDate(wishlist.occasion_type, wishlist.occasion_year) === null) { return wishlist; }

    return { ...wishlist, occasion_date: null };
}

/**
 * Gets a wishlist of a user, checked, with the date of its occasion.
 * @param userId The ID of the user.
 * @param wishlistId The ID of the wishlist.
 * @param action What was done to the wishlist, for the error message.
 * @returns The wishlist.
 * @throws AppError 404 if the user has no wishlist with this ID, 500 if it does not match the schema.
 */
async function selectWishlist(userId: number, wishlistId: number, action: string): Promise<Wishlist> {
    const wishlist = await WishlistsRepository.selectWishlist(userId, wishlistId);

    const parsedWishlist = WishlistsSchema.safeParse(withOccasionDate(wishlist));
    if (!parsedWishlist.success) { throw new AppError(`Failed to parse wishlist (wishlist ${action} successfully)`, 500); }

    return parsedWishlist.data;
}

/**
 * Refuses a new wishlist to a user who already has MAX_WISHLISTS_PER_USER wishlists.
 * @param userId The ID of the user.
 * @throws AppError 403 if the user has reached the limit.
 */
async function checkWishlistsLimit(userId: number): Promise<void> {
    const wishlistsCount = await WishlistsRepository.countWishlists(userId);
    if (wishlistsCount < MAX_WISHLISTS_PER_USER) return;

    throw new AppError(`A user cannot have more than ${MAX_WISHLISTS_PER_USER} wishlists`, 403);
}
