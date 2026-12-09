import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, IconButton, Menu, MenuItem, Stack, Typography } from "@mui/material";
import type { CalendarReservationEvent } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import MyReservationsDialog from "./MyReservationsDialog";

interface Props {
  isSignedIn: boolean;
  isAdmin: boolean;
  reservations: CalendarReservationEvent[];
  onSignOut: () => Promise<void>;
}

const UserMenu = ({ isSignedIn, isAdmin, reservations, onSignOut }: Props) => {
  const translate = useTranslate();
  const [anchorElement, setAnchorElement] = useState<HTMLElement | null>(null);
  const [reservationsOpen, setReservationsOpen] = useState(false);
  const isMenuOpen = Boolean(anchorElement);

  const closeMenu = () => setAnchorElement(null);

  const openReservations = () => {
    closeMenu();
    setReservationsOpen(true);
  };

  const closeReservations = () => setReservationsOpen(false);

  const signOut = async () => {
    closeMenu();
    await onSignOut();
  };

  // MUI's Menu does not accept Fragments as children, so the items are passed as an array.
  const adminMenuItems = isAdmin
    ? [
        <MenuItem key="admin" component={Link} to="/admin" onClick={closeMenu}>
          {translate("userMenu.admin")}
        </MenuItem>,
      ]
    : [];
  const mobileMenuItems = isSignedIn
    ? [
        ...adminMenuItems,
        <MenuItem key="reservations" onClick={openReservations}>
          {translate("userMenu.myReservations")}
        </MenuItem>,
        <MenuItem key="sign-out" onClick={signOut}>
          {translate("userMenu.signOut")}
        </MenuItem>,
      ]
    : (
        <MenuItem component={Link} to="/login" onClick={closeMenu}>
          {translate("userMenu.signIn")}
        </MenuItem>
      );

  return (
    <header className="calendar-header">
      <div className="calendar-header-copy">
        <Typography variant="h6" component="h1" className="calendar-header-title">
          {translate("userMenu.headerTitle")}
        </Typography>
      </div>
      <div className="calendar-header-actions calendar-header-actions-desktop">
        <Stack direction="row" spacing={1} useFlexGap>
          {isSignedIn ? (
            <>
              {isAdmin && (
                <Button variant="outlined" color="primary" component={Link} to="/admin">
                  {translate("userMenu.admin")}
                </Button>
              )}
              <Button variant="outlined" color="primary" onClick={openReservations}>
                {translate("userMenu.myReservations")}
              </Button>
              <Button variant="contained" color="primary" onClick={signOut}>
                {translate("userMenu.signOut")}
              </Button>
            </>
          ) : (
            <Button variant="contained" color="primary" component={Link} to="/login">
              {translate("userMenu.signIn")}
            </Button>
          )}
        </Stack>
      </div>
      <div className="calendar-header-mobile-menu">
        <IconButton
          className="calendar-header-menu-button"
          aria-label={translate("userMenu.openMenuLabel")}
          aria-controls={isMenuOpen ? "user-menu" : undefined}
          aria-expanded={isMenuOpen ? "true" : undefined}
          aria-haspopup="true"
          onClick={(event) => setAnchorElement(event.currentTarget)}
        >
          <span className="calendar-header-menu-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </IconButton>
      </div>
      <Menu id="user-menu" anchorEl={anchorElement} open={isMenuOpen} onClose={closeMenu}>
        {mobileMenuItems}
      </Menu>
      <MyReservationsDialog open={reservationsOpen} reservations={reservations} onClose={closeReservations} />
    </header>
  );
};

export default UserMenu;
