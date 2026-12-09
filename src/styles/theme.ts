import { createTheme } from "@mui/material/styles";

// Keep in sync with the CSS variables in `designTokens.css` (used by the react-big-calendar styles).
export const theme = createTheme({
    palette: {
        mode: "light",
        primary: {
            main: "#2D4059",
            light: "#53677F",
            dark: "#1F2D40",
            contrastText: "#FFFFFF",
        },
        secondary: {
            main: "#EA5455",
            light: "#F07B7C",
            dark: "#C53F46",
            contrastText: "#FFFFFF",
        },
        error: {
            main: "#EA5455",
        },
        warning: {
            main: "#F07B3F",
            contrastText: "#2D4059",
        },
        success: {
            main: "#2D4059",
        },
        background: {
            default: "#FFF9EC",
            paper: "#FFFFFF",
        },
        text: {
            primary: "#2D4059",
            secondary: "#657184",
        },
        divider: "rgba(45, 64, 89, 0.18)",
    },
    shape: {
        borderRadius: 8,
    },
});
