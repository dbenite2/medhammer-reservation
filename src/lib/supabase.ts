import { createClient } from "@supabase/supabase-js";
import { INVITE_LINK_STORAGE_KEY } from "../utils/constants";
import { isInviteLink } from "../utils/functions";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY");
}

// Read the URL once at import time, before the Supabase client or the router can rewrite it.
// We remember an invite link in sessionStorage so a page refresh mid-registration still lands on the registration form.
if (isInviteLink(window.location.search, window.location.hash)) {
    window.sessionStorage.setItem(INVITE_LINK_STORAGE_KEY, "true");
}

export const getPendingInviteToken = () => {
    return new URLSearchParams(window.location.search).get("token_hash");
};

/** Password-recovery links land on /reset-password with `?token_hash=…&type=recovery`. */
export const getPendingRecoveryToken = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get("type") === "recovery" ? params.get("token_hash") : null;
};

export const hasStoredInviteLink = () => {
    return window.sessionStorage.getItem(INVITE_LINK_STORAGE_KEY) === "true";
};

export const clearStoredInviteLink = () => {
    window.sessionStorage.removeItem(INVITE_LINK_STORAGE_KEY);
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
