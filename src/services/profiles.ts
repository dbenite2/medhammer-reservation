import { supabase } from "../lib/supabase";

export const fetchCurrentProfile = (userId: string) => {
    return supabase
        .from("profiles")
        .select("id, is_admin, is_active, event_organizer")
        .eq("id", userId)
        .maybeSingle();
};

/** Names and active state (no emails) of every member who has signed in; only active members may call it. */
export const fetchMembers = () => {
    return supabase.rpc("list_members");
};

/** Admin-only RPC (raises for everyone else) listing every profile with its auth data. */
export const fetchAdminUsers = () => {
    return supabase.rpc("admin_list_users");
};

/** Admin-only RPC; raises when an admin targets their own account. */
export const setUserActive = ({ userId, active }: { userId: string; active: boolean }) => {
    return supabase.rpc("admin_set_user_active", { target_user_id: userId, active });
};

/** Invokes the `invite-users` Edge Function, which checks the caller's `profiles.is_admin`. */
export const inviteUsers = (emails: string[]) => {
    return supabase.functions.invoke("invite-users", {
        body: { emails, redirectTo: `${window.location.origin}/login` },
    });
};
