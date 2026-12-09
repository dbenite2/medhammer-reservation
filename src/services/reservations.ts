import { supabase } from "../lib/supabase";
import type { NewReservation } from "../types";

// Thin wrappers around the Supabase calls the booking flow makes. RLS, the per-user reservation
// limit and the confirmation e-mail all live in Supabase — see CLAUDE.md.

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

export const createReservation = (reservation: NewReservation) => {
    return supabase
        .from("reservations")
        .insert(reservation)
        .select("id")
        .single();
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
