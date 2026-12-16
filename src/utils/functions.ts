import dayjs from "dayjs";
import type { AuthError, User } from "@supabase/supabase-js";
import type { Translate } from "../i18n/translate";
import type { AdminUser, CalendarReservationEvent, CurrentProfile, InviteResult, PersonSelection, ProfileRow, ReservationRow } from "../types";
import {
    defaultHourValue,
    hourOptionValues,
    lastBookableEndHour,
    minPasswordLength,
    playTimeOptionValues,
    reservationColorVariantCount,
    tableLabels,
} from "./constants";

export const getReservationStart = (date: Date, time: string) => {
    return dayjs(`${dayjs(date).format("YYYY-MM-DD")}T${time}`);
};

export const isReservationDayInPast = (date: Date) => {
    return dayjs(date).endOf("day").isBefore(dayjs());
};

export const isReservationStartInPast = (date: Date, time: string) => {
    return getReservationStart(date, time).isBefore(dayjs());
};

export const getFirstAvailableHour = (date: Date, preferredTime: string = defaultHourValue) => {
    if (!isReservationStartInPast(date, preferredTime)) return preferredTime;
    return hourOptionValues.find((time) => !isReservationStartInPast(date, time)) ?? null;
};

export const getTableDisplayName = (tableNumber: string | number | null | undefined) => {
    if (tableNumber === null || tableNumber === undefined || tableNumber === "") {
        return "";
    }

    const numericTableNumber = Number(tableNumber);

    if (!Number.isNaN(numericTableNumber)) {
        // `table_number` is 1-based in the database while `tableLabels` is 0-based;
        // fall back to a direct lookup in case a table was stored 0-based.
        const label = tableLabels[numericTableNumber - 1] ?? tableLabels[numericTableNumber];
        if (label) return label;
    }

    return `Mesa ${tableNumber}`;
};

/** Stable colour bucket per reservation so the same event keeps its colour across renders. */
export const getReservationColorVariant = (reservationId: string) => {
    let hash = 0;

    for (const character of reservationId) {
        hash = ((hash * 31) + character.charCodeAt(0)) >>> 0;
    }

    return hash % reservationColorVariantCount;
};

export const getReservationEventProps = (event: CalendarReservationEvent) => ({
    className: `reservation-event reservation-event--${getReservationColorVariant(event.id)}`,
});

export const getCalendarDayProps = (date: Date) => (
    isReservationDayInPast(date) ? { className: "reservation-slot-past" } : {}
);

export const getCalendarSlotProps = (date: Date) => (
    isReservationStartInPast(date, dayjs(date).format("HH:mm")) ? { className: "reservation-slot-past" } : {}
);

export const mapReservationToEvent = (reservation: ReservationRow, translate: Translate): CalendarReservationEvent => {
    const start = dayjs(`${reservation.reservation_date}T${reservation.start_time}`);
    const tableNumber = reservation.game_tables?.table_number ?? "";
    const createdByName = reservation.created_by_name || translate("reservation.unknownUser");
    const guestOwnerName = reservation.guest_owner_name ?? "";

    return {
        id: reservation.id,
        title: translate("reservation.eventTitleWithUser", { userName: guestOwnerName || createdByName }),
        userId: reservation.user_id,
        createdByName,
        partnerName: reservation.partner_name ?? "",
        partnerIsGuest: Boolean(reservation.partner_name) && !reservation.partner_user_id,
        guestOwnerName,
        tableNumber,
        tableLabel: getTableDisplayName(tableNumber) || translate("reservation.notification.fallbackTitle"),
        start: start.toDate(),
        end: start.add(reservation.play_time, "hour").toDate(),
    };
};

/** Name the user picked during invite registration, falling back to OAuth-style metadata fields. */
export const getUserPreferredName = (user: User) => {
    const metadata = user.user_metadata ?? {};
    const name = metadata.preferred_name || metadata.full_name || metadata.name || metadata.user_name;

    return typeof name === "string" ? name.trim() : "";
};

/** A missing row or null columns fall back to the database defaults (`is_admin` and `event_organizer` false, `is_active` true). */
export const parseCurrentProfile = (row: ProfileRow | null): CurrentProfile => ({
    isAdmin: row?.is_admin === true,
    isActive: row?.is_active !== false,
    isEventOrganizer: row?.event_organizer === true,
});

/** Longest booking in hours from `time` ("HH:mm"): bulk bookers may book until midnight, regular users up to 5 h. */
export const getMaxPlayTime = (time: string, canBulkBook: boolean) => {
    if (!canBulkBook) return playTimeOptionValues[playTimeOptionValues.length - 1];
    return lastBookableEndHour - Number(time.slice(0, 2));
};

/** Bulk-booking "end time" choices for a start `time`: one per hour from start + 1 h to 24:00. */
export const getEndHourOptions = (time: string) => {
    return Array.from({ length: getMaxPlayTime(time, true) }, (_, index) => {
        const playTime = index + 1;
        const endHour = `${String(Number(time.slice(0, 2)) + playTime).padStart(2, "0")}:00`;
        return { playTime, endHour };
    });
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email: string) => emailPattern.test(email);

/** Translation key for what's missing in a person's fields, or null when they are complete (or unused). */
export const getPersonError = (person: PersonSelection, role: "owner" | "partner") => {
    if (person.kind === "member" && !person.userId) return `reservation.alerts.${role}.memberRequired`;
    if (person.kind === "guest" && !person.name.trim()) return `reservation.alerts.${role}.nameRequired`;
    if (person.kind === "guest" && !isValidEmail(person.email.trim())) return `reservation.alerts.${role}.emailInvalid`;
    return null;
};

/** Splits pasted text on commas, semicolons, spaces and new lines; trims, lowercases and dedupes. */
export const parseEmailList = (text: string) => {
    const emails = text
        .split(/[\s,;]+/)
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);

    return [...new Set(emails)];
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === "object" && value !== null;
};

/** Parses the `invite-users` response body (`{ results: [...] }`), dropping malformed entries. */
export const parseInviteResults = (body: unknown): InviteResult[] => {
    if (!isRecord(body) || !Array.isArray(body.results)) return [];

    return body.results.flatMap((entry: unknown) => {
        if (!isRecord(entry) || typeof entry.email !== "string") return [];
        return [{
            email: entry.email,
            invited: entry.invited === true,
            error: typeof entry.error === "string" ? entry.error : undefined,
        }];
    });
};

/** 0 = admin (even when also an organizer), 1 = event organizer, 2 = everyone else. */
const getRoleRank = (user: AdminUser) => {
    if (user.is_admin) return 0;
    if (user.event_organizer) return 1;
    return 2;
};

/** Admins first, then event organizers, then everyone else; `sort` is stable, so each group keeps its input order. */
export const sortUsersByRole = (users: AdminUser[]) => {
    return [...users].sort((first, second) => getRoleRank(first) - getRoleRank(second));
};

/**
 * Whether the landing URL is an invite link: `#type=invite` (implicit flow) or `?token_hash=…`.
 * A `token_hash` with no `type` still counts, because older invite emails omit it; only recovery links are excluded.
 */
export const isInviteLink = (search: string, hash: string) => {
    const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(search);

    if (hashParams.get("type") === "invite") return true;
    return Boolean(queryParams.get("token_hash")) && queryParams.get("type") !== "recovery";
};

/** Translation key for the first problem with a new password and its confirmation, or null when both are fine. */
export const getPasswordError = (password: string, confirmation: string) => {
    if (password.length < minPasswordLength) return "auth.reset.passwordTooShort";
    if (password !== confirmation) return "auth.reset.passwordMismatch";
    return null;
};

export const isRateLimitError = (error: AuthError) => {
    return error.status === 429 || /rate limit/i.test(error.message);
};
