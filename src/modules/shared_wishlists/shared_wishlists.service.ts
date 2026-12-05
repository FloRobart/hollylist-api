import AppConfig from '../../config/AppConfig';
import { AppError } from '../../core/models/AppError.model';
import { getToday } from '../../core/utils/calendar';
import { generateSecretToken, hashSecretToken } from '../../core/utils/secret_token';
import { withOccasionDate } from '../wishlists/wishlists.service';
import * as SharedWishlistsRepository from './shared_wishlists.repository';
import { ReservationsSchema, SharedWishesSchema, SharedWishlistsSchema } from './shared_wishlists.schema';
import { Reservation, ReservationDelete, ReservationInsert, SharedWish, SharedWishlist } from './shared_wishlists.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the wishlist shared with a secret link, as the relatives see it.
 * @param shareToken The token of the link.
 * @returns The name of the owner, the name and the occasion of the wishlist, and its wishes with their reservations.
 * @throws AppError 404 if no wishlist is shared with this link: it never was, it was replaced, or it expired.
 */
export async function selectSharedWishlist(shareToken: string): Promise<SharedWishlist> {
    const header = await SharedWishlistsRepository.selectSharedWishlistHeader(shareToken, getToday(AppConfig.time_zone));
    if (header === null) { throw new AppError("Shared wishlist not found", 404); }

    const { wishlist_id, ...sharedWishlistHeader } = withOccasionDate(header);
    const wishes = await SharedWishlistsRepository.selectSharedWishes(wishlist_id);

    const parsedSharedWishlist = SharedWishlistsSchema.safeParse({ ...sharedWishlistHeader, wishes });
    if (!parsedSharedWishlist.success) { throw new AppError("Failed to parse shared wishlist", 500); }

    return parsedSharedWishlist.data;
}


/*========*/
/* INSERT */
/*========*/
/**
 * Reserves a wish of a shared wishlist, for a relative. The key sent back is the only way to cancel
 * the reservation: it is not stored, only its hash is.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @param reservation The name of the relative, if it gave one.
 * @returns The reserved wish, and the key that cancels the reservation.
 * @throws AppError 404 if the wishlist of this link has no wish with this ID, or if the link expired,
 *         409 if the wish is already reserved.
 */
export async function reserveWish(shareToken: string, wishId: number, reservation: ReservationInsert): Promise<Reservation> {
    const today = getToday(AppConfig.time_zone);
    const wish = await findSharedWish(shareToken, wishId, today);
    if (wish.is_reserved) { throw new AppError("This wish is already reserved", 409); }

    const reservationKey = generateSecretToken();
    const isReserved = await SharedWishlistsRepository.insertReservation(
        shareToken,
        wishId,
        reservation.reserved_by,
        hashSecretToken(reservationKey),
        today,
    );

    /* Another relative has reserved it in the meantime */
    if (!isReserved) { throw new AppError("This wish is already reserved", 409); }

    const reservedWish: SharedWish = { ...wish, is_reserved: true, reserved_by: reservation.reserved_by };

    const parsedReservation = ReservationsSchema.safeParse({ wish: reservedWish, reservation_key: reservationKey });
    if (!parsedReservation.success) { throw new AppError("Failed to parse reservation (wish reserved successfully)", 500); }

    return parsedReservation.data;
}


/*========*/
/* DELETE */
/*========*/
/**
 * Cancels the reservation of a wish of a shared wishlist, for the relative who made it.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @param cancellation The key given at the reservation.
 * @returns The wish, free again.
 * @throws AppError 404 if the wish has no reservation made with this key, or if the link expired.
 */
export async function cancelReservation(shareToken: string, wishId: number, cancellation: ReservationDelete): Promise<SharedWish> {
    const today = getToday(AppConfig.time_zone);
    const reservationKeyHash = hashSecretToken(cancellation.reservation_key);

    const isCancelled = await SharedWishlistsRepository.deleteReservation(shareToken, wishId, reservationKeyHash, today);
    if (!isCancelled) { throw new AppError("No reservation cancelled", 404); }

    const wish = await findSharedWish(shareToken, wishId, today);

    const parsedWish = SharedWishesSchema.safeParse(wish);
    if (!parsedWish.success) { throw new AppError("Failed to parse wish (reservation cancelled successfully)", 500); }

    return parsedWish.data;
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Finds a wish of a shared wishlist.
 * @param shareToken The token of the link.
 * @param wishId The ID of the wish.
 * @param today The current day.
 * @returns The wish, with its reservation.
 * @throws AppError 404 if the wishlist of this link has no wish with this ID, or if the link expired.
 */
async function findSharedWish(shareToken: string, wishId: number, today: string): Promise<SharedWish> {
    const wish = await SharedWishlistsRepository.selectSharedWish(shareToken, wishId, today);
    if (wish === null) { throw new AppError("Wish not found", 404); }

    return wish;
}
