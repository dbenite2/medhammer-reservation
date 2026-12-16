import { useState } from "react";
import { useTranslate } from "../i18n/useTranslate";
import { fetchMembers } from "../services/profiles";
import type { Member } from "../types";

/** Members for the booking dialog's pickers. Loaded on demand because the list is only readable when signed in. */
export const useMembers = () => {
    const translate = useTranslate();
    const [members, setMembers] = useState<Member[]>([]);
    const [membersLoadFailed, setMembersLoadFailed] = useState(false);

    const loadMembers = async () => {
        const { data, error } = await fetchMembers();

        setMembersLoadFailed(Boolean(error));

        if (error) {
            console.error(translate("reservation.logs.fetchMembersError"), error);
            return;
        }

        setMembers(data);
    };

    return { members, membersLoadFailed, loadMembers };
};
