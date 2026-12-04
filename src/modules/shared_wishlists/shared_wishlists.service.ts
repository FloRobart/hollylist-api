import { AppError } from '../../core/models/AppError.model';
import { generateSecretToken, hashSecretToken } from '../../core/utils/secret_token';
import * as SharedWishlistsRepository from './shared_wishlists.repository';
import { ReservationsSchema, SharedWishesSchema, SharedWishlistsSchema } from './shared_wishlists.schema';
import { Reservation, ReservationDelete, ReservationInsert, SharedWish, SharedWishlist } from './shared_wishlists.types';



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the wishlist shared with a secret link, as the relatives see it.
 * @param shareToken The token of the link.
 * @returns The name of the owner, and its wishes with their reservations.
 * @throws AppError 404 if no wishlist is shared with this link: it never was, or it was replaced.
 */
export async function selectSharedWishlist(shareToken: string): Promise<SharedWishlist> {
    const owner = await SharedWishlistsRepository.selectOwner(shareToken);
    if (owner === null) { throw new AppError("Shared wishlist not found", 404); }

    const wishes = await SharedWishlistsRepository.selectSharedWishes(owner.user_id);

    const parsedSharedWishlist = SharedWishlistsSchema.safeParse({ owner_name: owner.owner_name, wishes });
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
 * @throws AppError 404 if the wishlist of this link has no wish with this ID, 409 if the wish is already reserved.
 */
export async function reserveWish(shareToken: string, wishId: number, reservation: ReservationInsert): Promise<Reservation> {
    const wish = await findSharedWish(shareToken, wishId);
    if (wish.is_reserved) { throw new AppError("This wish is already reserved", 409); }

    const reservationKey = generateSecretToken();
    const isReserved = await SharedWishlistsRepository.insertReservation(
        shareToken,
        wishId,
        reservation.reserved_by,
        hashSecretToken(reservationKey),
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
 * @throws AppError 404 if the wish has no reservation made with this key.
 */
export async function cancelReservation(shareToken: string, wishId: number, cancellation: ReservationDelete): Promise<SharedWish> {
    const reservationKeyHash = hashSecretToken(cancellation.reservation_key);

    const isCancelled = await SharedWishlistsRepository.deleteReservation(shareToken, wishId, reservationKeyHash);
    if (!isCancelled) { throw new AppError("No reservation cancelled", 404); }

    const wish = await findSharedWish(shareToken, wishId);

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
 * @returns The wish, with its reservation.
 * @throws AppError 404 if the wishlist of this link has no wish with this ID.
 */
async function findSharedWish(shareToken: string, wishId: number): Promise<SharedWish> {
    const wish = await SharedWishlistsRepository.selectSharedWish(shareToken, wishId);
    if (wish === null) { throw new AppError("Wish not found", 404); }

    return wish;
}
