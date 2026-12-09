import type { ReactNode } from "react";
import { Box, Paper, Typography } from "@mui/material";

interface Props {
    title: string;
    hint: string;
    children: ReactNode;
}

/** Centered card shared by the sign-in, forgot-password and reset-password pages. */
const AuthCard = ({ title, hint, children }: Props) => {
    return (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 10, px: 2 }}>
            <Paper elevation={3} sx={{ p: 4, width: "100%", maxWidth: 400 }}>
                <Typography variant="h5" component="h1" align="center" gutterBottom fontWeight="bold">
                    {title}
                </Typography>
                <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 2 }}>
                    {hint}
                </Typography>
                {children}
            </Paper>
        </Box>
    );
};

export default AuthCard;
