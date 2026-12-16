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

/** Row shape returned by `fetchActiveReservations`. Signed-out visitors can read it too, so it has no emails. */
export interface ReservationRow {
    id: string;
    user_id: string;
    table_id: string;
    reservation_date: string;
    start_time: string;
    play_time: number;
    status: ReservationStatus | null;
    created_by_name: string | null;
    /** Who the booking is for when they have no account; `user_id` is then the admin or organizer who booked. */
    guest_owner_name: string | null;
    partner_user_id: string | null;
    partner_name: string | null;
    game_tables: ReservationTableRef | null;
}

/** Row shape returned by `rpc('list_members')`: everyone who has signed in, inactive accounts included. */
export interface Member {
    id: string;
    display_name: string;
    is_active: boolean;
}

/** Someone named in the booking form: a member, or a guest from outside the club. `userId` is null until a member is picked. */
export type PersonSelection =
    | { kind: "none" }
    | { kind: "member"; userId: string | null }
    | { kind: "guest"; name: string; email: string };

/** One booking action: creates a reservation per table. */
export interface NewBooking {
    tableIds: string[];
    reservationDate: string;
    startTime: string;
    playTime: number;
    /** Who the booking is for; "none" = the signed-in user. */
    owner: PersonSelection;
    partner: PersonSelection;
}

export interface BookingFormValues {
    time: string;
    playTime: number;
    /** Regular users always hold 0 or 1 id; admins may select several tables. */
    tableIds: string[];
    /** Who the booking is for; "none" = the signed-in user. Only admins and organizers can set it. */
    owner: PersonSelection;
    partner: PersonSelection;
}

export interface CalendarReservationEvent {
    id: string;
    title: string;
    userId: string;
    createdByName: string;
    /** Empty when the reservation has no partner. */
    partnerName: string;
    partnerIsGuest: boolean;
    /** Empty unless the reservation is for someone outside the club. */
    guestOwnerName: string;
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
