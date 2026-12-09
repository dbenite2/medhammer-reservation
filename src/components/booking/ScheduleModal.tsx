import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControl, InputLabel, MenuItem, Select, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";
import type { BookingFormValues, GameTable } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import { hourOptionValues, playTimeOptionValues } from "../../utils/constants";
import { getTableDisplayName, isReservationStartInPast } from "../../utils/functions";

interface Props {
  open: boolean;
  selectedDate: Date;
  form: BookingFormValues;
  tables: GameTable[];
  creatingReservation: boolean;
  onFormChange: (changes: Partial<BookingFormValues>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

const ScheduleModal = ({ open, selectedDate, form, tables, creatingReservation, onFormChange, onClose, onSubmit }: Props) => {
  const translate = useTranslate();
  const selectedStartIsPast = isReservationStartInPast(selectedDate, form.time);
  // Closing mid-request wouldn't stop the insert, so the dialog stays put until it settles.
  const handleClose = creatingReservation ? undefined : onClose;

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 1 }}>
        {translate("reservation.form.title")}
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Stack spacing={2}>
          <Typography variant="h6" component="p">
            {dayjs(selectedDate).format(translate("reservation.dateFormat"))}
          </Typography>
          <Divider />
          <FormControl fullWidth>
            <InputLabel id="booking-start-time-label">{translate("reservation.form.startTimeLabel")}</InputLabel>
            <Select
              labelId="booking-start-time-label"
              value={form.time}
              label={translate("reservation.form.startTimeLabel")}
              onChange={(event) => onFormChange({ time: event.target.value })}
            >
              {hourOptionValues.map((value) => (
                <MenuItem key={value} value={value} disabled={isReservationStartInPast(selectedDate, value)}>
                  {translate(`reservation.hourOptions.${value}`)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="booking-play-time-label">{translate("reservation.form.playTimeLabel")}</InputLabel>
            <Select
              labelId="booking-play-time-label"
              value={form.playTime}
              label={translate("reservation.form.playTimeLabel")}
              onChange={(event) => onFormChange({ playTime: Number(event.target.value) })}
            >
              {playTimeOptionValues.map((value) => (
                <MenuItem key={value} value={value}>
                  {translate(`reservation.playTimeOptions.${value}`)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="booking-table-label">{translate("reservation.form.gameTableLabel")}</InputLabel>
            <Select
              labelId="booking-table-label"
              value={form.tableId}
              label={translate("reservation.form.gameTableLabel")}
              onChange={(event) => onFormChange({ tableId: event.target.value })}
            >
              {tables.map((table) => (
                <MenuItem key={table.id} value={table.id}>
                  {getTableDisplayName(table.table_number)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button variant="text" onClick={onClose} disabled={creatingReservation}>
          {translate("reservation.form.cancelButton")}
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={onSubmit}
          loading={creatingReservation}
          disabled={selectedStartIsPast}
        >
          {translate("reservation.form.confirmButton")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ScheduleModal;
