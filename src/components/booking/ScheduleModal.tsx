import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  Typography,
  type SelectChangeEvent,
} from "@mui/material";
import dayjs from "dayjs";
import type { BookingFormValues, GameTable } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import { allTablesOptionValue, hourOptionValues, playTimeOptionValues } from "../../utils/constants";
import { getEndHourOptions, getMaxPlayTime, getTableDisplayName, isReservationStartInPast } from "../../utils/functions";

interface Props {
  open: boolean;
  selectedDate: Date;
  form: BookingFormValues;
  tables: GameTable[];
  /** Admins and event organizers pick several tables and an end time up to midnight; regular users one table and 1–5 h. */
  canBulkBook: boolean;
  creatingReservation: boolean;
  onFormChange: (changes: Partial<BookingFormValues>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

const ScheduleModal = ({ open, selectedDate, form, tables, canBulkBook, creatingReservation, onFormChange, onClose, onSubmit }: Props) => {
  const translate = useTranslate();
  const selectedStartIsPast = isReservationStartInPast(selectedDate, form.time);
  // Closing mid-request wouldn't stop the insert, so the dialog stays put until it settles.
  const handleClose = creatingReservation ? undefined : onClose;
  const allTablesSelected = tables.length > 0 && form.tableIds.length === tables.length;
  const confirmLabel = form.tableIds.length > 1
    ? translate("reservation.form.confirmManyButton", { count: form.tableIds.length })
    : translate("reservation.form.confirmButton");

  // The end time is derived from start + playTime, so a later start must shrink playTime to stay before midnight.
  const handleStartTimeChange = (time: string) => {
    onFormChange({ time, playTime: Math.min(form.playTime, getMaxPlayTime(time, canBulkBook)) });
  };

  const handleTablesChange = (event: SelectChangeEvent<string[]>) => {
    const { value } = event.target;
    const tableIds = typeof value === "string" ? value.split(",") : value;

    if (tableIds.includes(allTablesOptionValue)) {
      onFormChange({ tableIds: allTablesSelected ? [] : tables.map((table) => table.id) });
      return;
    }

    onFormChange({ tableIds });
  };

  const renderSelectedTables = (tableIds: string[]) => {
    if (allTablesSelected) return translate("reservation.form.allTablesOption");
    if (tableIds.length > 1) return translate("reservation.form.selectedTablesCount", { count: tableIds.length });
    const table = tables.find((candidate) => candidate.id === tableIds[0]);
    return table ? getTableDisplayName(table.table_number) : "";
  };

  const renderDurationField = () => {
    if (!canBulkBook) {
      return (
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
      );
    }

    return (
      <FormControl fullWidth>
        <InputLabel id="booking-end-time-label">{translate("reservation.form.endTimeLabel")}</InputLabel>
        <Select
          labelId="booking-end-time-label"
          value={form.playTime}
          label={translate("reservation.form.endTimeLabel")}
          onChange={(event) => onFormChange({ playTime: Number(event.target.value) })}
        >
          {getEndHourOptions(form.time).map(({ playTime, endHour }) => (
            <MenuItem key={endHour} value={playTime}>
              {translate(`reservation.hourOptions.${endHour}`)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  };

  const renderTableField = () => {
    if (!canBulkBook) {
      return (
        <FormControl fullWidth>
          <InputLabel id="booking-table-label">{translate("reservation.form.gameTableLabel")}</InputLabel>
          <Select
            labelId="booking-table-label"
            value={form.tableIds[0] ?? ""}
            label={translate("reservation.form.gameTableLabel")}
            onChange={(event) => onFormChange({ tableIds: [event.target.value] })}
          >
            {tables.map((table) => (
              <MenuItem key={table.id} value={table.id}>
                {getTableDisplayName(table.table_number)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      );
    }

    return (
      <FormControl fullWidth>
        <InputLabel id="booking-tables-label">{translate("reservation.form.gameTableLabel")}</InputLabel>
        <Select
          labelId="booking-tables-label"
          multiple
          value={form.tableIds}
          label={translate("reservation.form.gameTableLabel")}
          onChange={handleTablesChange}
          renderValue={renderSelectedTables}
        >
          <MenuItem value={allTablesOptionValue}>
            <Checkbox
              checked={allTablesSelected}
              indeterminate={form.tableIds.length > 0 && !allTablesSelected}
            />
            <ListItemText primary={translate("reservation.form.allTablesOption")} />
          </MenuItem>
          {tables.map((table) => (
            <MenuItem key={table.id} value={table.id}>
              <Checkbox checked={form.tableIds.includes(table.id)} />
              <ListItemText primary={getTableDisplayName(table.table_number)} />
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  };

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
              onChange={(event) => handleStartTimeChange(event.target.value)}
            >
              {hourOptionValues.map((value) => (
                <MenuItem key={value} value={value} disabled={isReservationStartInPast(selectedDate, value)}>
                  {translate(`reservation.hourOptions.${value}`)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {renderDurationField()}
          {renderTableField()}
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
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ScheduleModal;
