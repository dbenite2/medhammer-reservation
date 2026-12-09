import { createClient } from "@supabase/supabase-js";
import { INVITE_LINK_STORAGE_KEY } from "../utils/constants";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY");
}

// Read the URL once at import time, before the Supabase client or the router can rewrite it.
// An invite link carries `?token_hash=…` (or `#type=invite` for the implicit flow); we remember it
// in sessionStorage so a page refresh mid-registration still lands on the registration form.
const initialAuthHashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
const initialAuthQueryParams = new URLSearchParams(window.location.search);
const isInitialInviteLink = initialAuthHashParams.get("type") === "invite"
    || Boolean(initialAuthQueryParams.get("token_hash"));

if (isInitialInviteLink) {
    window.sessionStorage.setItem(INVITE_LINK_STORAGE_KEY, "true");
}

export const getPendingInviteToken = () => {
    return new URLSearchParams(window.location.search).get("token_hash");
};

export const hasStoredInviteLink = () => {
    return window.sessionStorage.getItem(INVITE_LINK_STORAGE_KEY) === "true";
};

export const clearStoredInviteLink = () => {
    window.sessionStorage.removeItem(INVITE_LINK_STORAGE_KEY);
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
