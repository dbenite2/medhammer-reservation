import type { AlertColor } from "@mui/material/Alert";

/** Row shape returned by `profiles.select('id, is_admin, is_active, event_organizer')`. */
export interface ProfileRow {
    id: string;
    is_admin: boolean | null;
    is_active: boolean | null;
    event_organizer: boolean | null;
}

/** The signed-in user's permissions, parsed from their `ProfileRow`. UX only: Supabase enforces both. */
export interface CurrentProfile {
    isAdmin: boolean;
    isActive: boolean;
    isEventOrganizer: boolean;
}

/** Row shape returned by `rpc('admin_list_users')`. */
export interface AdminUser {
    id: string;
    email: string;
    display_name: string | null;
    is_active: boolean;
    is_admin: boolean;
    event_organizer: boolean;
    created_at: string;
    last_sign_in_at: string | null;
}

/** One entry of the `invite-users` Edge Function's `results`. */
export interface InviteResult {
    email: string;
    invited: boolean;
    error?: string;
}

/** /reset-password: confirm the emailed link, then choose a password; `invalid` when the link was rejected. */
export type ResetPasswordStep = "verify" | "password" | "invalid";

export interface GameTable {
    id: string;
    table_number: number;
}

export type ReservationStatus = "confirmed" | "cancelled";

export interface ReservationTableRef {
    table_number: number;
}

/** Row shape returned by `reservations.select('*, game_tables(table_number)')`. */
export interface ReservationRow {
    id: string;
    user_id: string;
    table_id: string;
    reservation_date: string;
    start_time: string;
    play_time: number;
    status: ReservationStatus | null;
    created_by_name: string | null;
    created_by_email: string | null;
    game_tables: ReservationTableRef | null;
}

export interface NewReservation {
    user_id: string;
    table_id: string;
    created_by_name: string;
    created_by_email?: string;
    reservation_date: string;
    start_time: string;
    play_time: number;
    status: ReservationStatus;
}

export interface BookingFormValues {
    time: string;
    playTime: number;
    /** Regular users always hold 0 or 1 id; admins may select several tables. */
    tableIds: string[];
}

export interface CalendarReservationEvent {
    id: string;
    title: string;
    userId: string;
    createdByName: string;
    createdByEmail: string;
    tableNumber: string | number;
    tableLabel: string;
    start: Date;
    end: Date;
}

export interface FeedbackModalState {
    open: boolean;
    severity: AlertColor;
    title: string;
    message: string;
}
