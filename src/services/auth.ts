import { supabase } from "../lib/supabase";

/** Supabase answers the same way whether or not the email exists, except when it rate-limits the request. */
export const requestPasswordReset = (email: string) => {
    return supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
    });
};

/** Signs the user in with the one-time recovery token from the email link. */
export const verifyRecoveryToken = (tokenHash: string) => {
    return supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
};

export const updatePassword = (password: string) => {
    return supabase.auth.updateUser({ password });
};
