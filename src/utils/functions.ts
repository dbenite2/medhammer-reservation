import dayjs from "dayjs";
import type { User } from "@supabase/supabase-js";
import type { Translate } from "../i18n/translate";
import type { CalendarReservationEvent, ReservationRow } from "../types";
import { defaultHourValue, hourOptionValues, reservationColorVariantCount, tableLabels } from "./constants";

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
    const createdByName = reservation.created_by_name || reservation.created_by_email || translate("reservation.unknownUser");

    return {
        id: reservation.id,
        title: translate("reservation.eventTitleWithUser", { userName: createdByName }),
        userId: reservation.user_id,
        createdByName,
        createdByEmail: reservation.created_by_email || "",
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

export const getUserDisplayName = (user: User, fallback: string) => {
    return getUserPreferredName(user) || user.email?.split("@")[0] || fallback;
};
