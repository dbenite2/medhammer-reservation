import dayjs from "dayjs";
import type { AlertColor } from "@mui/material/Alert";
import { dayjsLocalizer, type View } from "react-big-calendar";
import type { BookingFormValues, FeedbackModalState } from "../types";

export const hourOptionValues = [
    "06:00",
    "07:00",
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "18:00",
    "19:00",
    "20:00",
    "21:00",
    "22:00",
    "23:00",
] as const;

export const playTimeOptionValues = [1, 2, 3, 4, 5] as const;

export const defaultHourValue = "18:00";
export const defaultPlayTimeValue = 1;

export const defaultBookingForm: BookingFormValues = {
    time: defaultHourValue,
    playTime: defaultPlayTimeValue,
    tableIds: [],
    owner: { kind: "none" },
    partner: { kind: "none" },
};

/** Bookings may run up to midnight (24:00) but never into the next day. */
export const lastBookableEndHour = 24;

/** Sentinel value of the "all tables" item in the admin's multi-select. */
export const allTablesOptionValue = "__all_tables__";

/** Keys for the loading placeholder rows of the admin users table. */
export const adminUsersSkeletonRowKeys = ["skeleton-1", "skeleton-2", "skeleton-3"] as const;

/** Rows per page of the admin users table; the full list is paged on the client. */
export const adminUsersPageSize = 50;

export const calendarLocalizer = dayjsLocalizer(dayjs);

export const calendarViews: View[] = ["month", "week", "day"];

export const feedbackTitleKeys: Record<AlertColor, string> = {
    success: "feedback.successTitle",
    error: "feedback.errorTitle",
    warning: "feedback.warningTitle",
    info: "feedback.infoTitle",
};

/** Number of alternating colour styles for calendar events (see `.reservation-event--N` in Reserve.css). */
export const reservationColorVariantCount = 4;

export const INVITE_LINK_STORAGE_KEY = "medhammer.invite-link";

/** Supabase Auth's default minimum password length. */
export const minPasswordLength = 6;

export const closedFeedbackModal: FeedbackModalState = {
    open: false,
    severity: "info",
    title: "",
    message: "",
};

export const tableLabels: Record<number, string> = {
    0: "Mesa garaje 1 - Bastión del Dragón",
    1: "Mesa garaje 2 - Forja del Martillo",
    2: "Mesa ventana primer piso - Mirador del Grifo",
    3: "Mesa escaleras - Paso del Hechicero",
    4: "Mesa cocina - Taberna del Ogro",
    5: "Mesa patio - Arena del Coloso",
    6: "Mesa balcón 1 - Torre del Cuervo",
    7: "Mesa balcón 2 - Balcón del Fénix",
    8: "Mesa ventana segundo piso - Atalaya de la Luna",
    9: "Mesa sobre cocina - Caverna del troll",
};
