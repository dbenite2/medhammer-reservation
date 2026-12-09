import { useEffect, useState } from "react";
import { useTranslate } from "../i18n/useTranslate";
import { fetchActiveReservations, fetchGameTables } from "../services/reservations";
import type { GameTable, ReservationRow } from "../types";
import { mapReservationToEvent } from "../utils/functions";

/** Loads the game tables and active reservations, and exposes a way to reload reservations. */
export const useReservations = () => {
    const translate = useTranslate();
    const [tables, setTables] = useState<GameTable[]>([]);
    const [reservations, setReservations] = useState<ReservationRow[]>([]);

    const loadReservations = async () => {
        const { data, error } = await fetchActiveReservations();

        if (error) {
            console.error(translate("reservation.logs.fetchReservationsError"), error);
            return;
        }

        setReservations(data);
    };

    // Initial load from Supabase (an external system). State is only set in the async callbacks,
    // and the `ignore` flag drops responses that arrive after unmount (or StrictMode's re-run).
    useEffect(() => {
        let ignore = false;

        fetchGameTables().then(({ data, error }) => {
            if (ignore) return;
            if (error) {
                console.error(translate("reservation.logs.fetchTablesError"), error);
                return;
            }
            setTables(data);
        });

        fetchActiveReservations().then(({ data, error }) => {
            if (ignore) return;
            if (error) {
                console.error(translate("reservation.logs.fetchReservationsError"), error);
                return;
            }
            setReservations(data);
        });

        return () => {
            ignore = true;
        };
    }, [translate]);

    const events = reservations.map((reservation) => mapReservationToEvent(reservation, translate));

    return { tables, events, loadReservations };
};
