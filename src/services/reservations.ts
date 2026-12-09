import { supabase } from "../lib/supabase";
import type { NewReservation } from "../types";

export const fetchGameTables = () => {
    return supabase
        .from("game_tables")
        .select("id, table_number")
        .order("table_number");
};

export const fetchActiveReservations = () => {
    return supabase
        .from("reservations")
        .select("*, game_tables(table_number)")
        .or("status.is.null,status.neq.cancelled");
};

/** One insert statement, so the rows are created all-or-nothing (e.g. one already-booked table fails them all). */
export const createReservations = (reservations: NewReservation[]) => {
    return supabase
        .from("reservations")
        .insert(reservations)
        .select("id");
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
