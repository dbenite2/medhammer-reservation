import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";
import type { CalendarReservationEvent } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import ReservationPerson from "./ReservationPerson";

interface Props {
  reservation: CalendarReservationEvent | null;
  canCancelReservation: boolean;
  cancelingReservation: boolean;
  onCancelReservation: () => void;
  onClose: () => void;
}

const NotificationModal = ({ reservation, canCancelReservation, cancelingReservation, onCancelReservation, onClose }: Props) => {
  const translate = useTranslate();

  if (!reservation) {
    return null;
  }

  const timeFormat = translate("reservation.timeFormat");
  const durationInMinutes = dayjs(reservation.end).diff(reservation.start, "minute");
  const durationLabel = durationInMinutes >= 60
    ? translate("reservation.duration.hours", { hours: durationInMinutes / 60 })
    : translate("reservation.duration.minutes", { minutes: durationInMinutes });
  const details = [
    { key: "date", label: translate("reservation.notification.dateLabel"), value: dayjs(reservation.start).format(translate("reservation.dateFormat")) },
    { key: "start", label: translate("reservation.notification.startLabel"), value: dayjs(reservation.start).format(timeFormat) },
    { key: "end", label: translate("reservation.notification.endLabel"), value: dayjs(reservation.end).format(timeFormat) },
    { key: "duration", label: translate("reservation.notification.durationLabel"), value: durationLabel },
    { key: "owner", label: translate("reservation.notification.ownerLabel"), value: reservation.createdByName },
  ];

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 1 }}>
        {translate("reservation.notification.title")}
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Stack spacing={2}>
          <Typography variant="h6" component="p">
            {reservation.tableLabel}
          </Typography>
          <Typography color="text.secondary">
            {translate("reservation.notification.reservedMessage")}
          </Typography>
          <Divider />
          <Stack spacing={1}>
            {details.map((detail) => (
              <Typography key={detail.key}>
                <strong>{detail.label}:</strong> {detail.value}
              </Typography>
            ))}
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
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        {canCancelReservation && (
          <Button
            variant="text"
            color="error"
            loading={cancelingReservation}
            onClick={onCancelReservation}
            sx={{ mr: "auto" }}
          >
            {translate("reservation.notification.cancelButton")}
          </Button>
        )}
        <Button variant="contained" color="primary" onClick={onClose}>
          {translate("reservation.notification.closeButton")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default NotificationModal;
