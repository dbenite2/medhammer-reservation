import { Navigate, useLocation } from "react-router-dom";

/** Sends the user to /login while keeping the invite's query string and hash intact. */
const InviteRedirectToLogin = () => {
    const { search, hash } = useLocation();

    return <Navigate to={{ pathname: "/login", search, hash }} replace />;
};

export default InviteRedirectToLogin;
