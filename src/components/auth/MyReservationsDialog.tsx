import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";
import type { CalendarReservationEvent } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import ReservationPerson from "../booking/ReservationPerson";

interface Props {
  open: boolean;
  reservations: CalendarReservationEvent[];
  onClose: () => void;
}

const MyReservationsDialog = ({ open, reservations, onClose }: Props) => {
  const translate = useTranslate();
  const timeFormat = translate("reservation.timeFormat");
  const sortedReservations = [...reservations].sort((first, second) => first.start.getTime() - second.start.getTime());

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 1 }}>
        {translate("userMenu.myReservationsTitle")}
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        {sortedReservations.length ? (
          <Stack spacing={2} divider={<Divider />}>
            {sortedReservations.map((reservation) => (
              <Stack key={reservation.id} spacing={0.5}>
                <Typography variant="h6" component="p">
                  {reservation.tableLabel}
                </Typography>
                <Typography color="text.secondary">
                  {dayjs(reservation.start).format(translate("reservation.dateFormat"))}
                </Typography>
                <Typography>
                  {dayjs(reservation.start).format(timeFormat)} - {dayjs(reservation.end).format(timeFormat)}
                </Typography>
                {reservation.guestOwnerName && (
                  <ReservationPerson
                    label={translate("reservation.notification.guestOwnerLabel")}
                    name={reservation.guestOwnerName}
                    isGuest
                  />
                )}
                {reservation.partnerName && (
                  <ReservationPerson
                    label={translate("reservation.notification.partnerLabel")}
                    name={reservation.partnerName}
                    isGuest={reservation.partnerIsGuest}
                  />
                )}
              </Stack>
            ))}
          </Stack>
        ) : (
          <Typography color="text.secondary">
            {translate("userMenu.emptyReservations")}
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button variant="contained" color="primary" onClick={onClose}>
          {translate("reservation.notification.closeButton")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MyReservationsDialog;
