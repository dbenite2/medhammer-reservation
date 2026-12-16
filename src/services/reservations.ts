import { supabase } from "../lib/supabase";
import type { NewBooking, ReservationRow } from "../types";

export const fetchGameTables = () => {
    return supabase
        .from("game_tables")
        .select("id, table_number")
        .order("table_number");
};

/** Columns are listed because Supabase rejects `*`: the owner's email isn't readable through the API. */
export const fetchActiveReservations = () => {
    return supabase
        .from("reservations")
        .select("id, user_id, table_id, reservation_date, start_time, play_time, status, created_by_name, guest_owner_name, partner_user_id, partner_name, game_tables(table_number)")
        .or("status.is.null,status.neq.cancelled")
        // The untyped client infers `game_tables` as an array; a many-to-one relation returns one object.
        .overrideTypes<ReservationRow[], { merge: false }>();
};

/**
 * Creates one reservation per table, all-or-nothing (e.g. one already-booked table fails them all), and returns their ids.
 * Supabase fills in the owner's and member partner's names, and stores a guest's email where only the booking's owner can read it.
 */
export const createReservations = ({ tableIds, reservationDate, startTime, playTime, owner, partner }: NewBooking) => {
    return supabase.rpc("create_reservations", {
        p_table_ids: tableIds,
        p_reservation_date: reservationDate,
        p_start_time: startTime,
        p_play_time: playTime,
        p_owner_id: owner.kind === "member" ? owner.userId : null,
        p_partner_user_id: partner.kind === "member" ? partner.userId : null,
        p_partner_name: partner.kind === "guest" ? partner.name.trim() : null,
        p_partner_email: partner.kind === "guest" ? partner.email.trim().toLowerCase() : null,
        p_guest_owner_name: owner.kind === "guest" ? owner.name.trim() : null,
        p_guest_owner_email: owner.kind === "guest" ? owner.email.trim().toLowerCase() : null,
    });
};

/** Soft-cancels a reservation; the `user_id` filter mirrors the owner-only RLS policy. */
export const cancelReservation = (reservationId: string, userId: string) => {
    return supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", reservationId)
        .eq("user_id", userId)
        .select("id");
};

/** Invokes the `send-reservation-email` Edge Function (Resend). The client attaches the user's JWT. */
export const sendReservationConfirmationEmail = (reservationId: string) => {
    return supabase.functions.invoke("send-reservation-email", {
        body: { reservationId },
    });
};
