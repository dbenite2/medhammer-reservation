import { useEffect, useState } from "react";
import { useTranslate } from "../i18n/useTranslate";
import { fetchCurrentProfile } from "../services/profiles";
import type { CurrentProfile } from "../types";
import { parseCurrentProfile } from "../utils/functions";

interface LoadedProfile {
    userId: string;
    profile: CurrentProfile;
}

export const useCurrentProfile = (userId: string | null) => {
    const translate = useTranslate();
    const [loaded, setLoaded] = useState<LoadedProfile | null>(null);

    // Sync with Supabase (an external system) whenever the signed-in user changes. State is only set in the
    // async callback; the `ignore` flag drops a response for a user who has since signed out or switched.
    useEffect(() => {
        if (!userId) return;
        let ignore = false;

        fetchCurrentProfile(userId).then(({ data, error }) => {
            if (ignore) return;
            if (error) {
                console.error(translate("profile.logs.fetchProfileError"), error);
            }
            setLoaded({ userId, profile: parseCurrentProfile(data) });
        });

        return () => {
            ignore = true;
        };
    }, [userId, translate]);

    // A profile loaded for another user is stale, so it is derived away rather than reset inside the effect.
    const profile = userId && loaded?.userId === userId ? loaded.profile : null;
    const loading = Boolean(userId) && !profile;

    return { profile, loading };
};
