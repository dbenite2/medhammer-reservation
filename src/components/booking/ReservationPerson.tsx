import { Chip, Typography } from "@mui/material";
import { useTranslate } from "../../i18n/useTranslate";

interface Props {
  label: string;
  name: string;
  isGuest: boolean;
}

/** "Label: name" line of a reservation card, with a tag when the person isn't a club member. */
const ReservationPerson = ({ label, name, isGuest }: Props) => {
  const translate = useTranslate();

  return (
    <Typography component="div">
      <strong>{label}:</strong> {name}
      {isGuest && (
        <Chip size="small" variant="outlined" label={translate("reservation.notification.guestTag")} sx={{ ml: 1 }} />
      )}
    </Typography>
  );
};

export default ReservationPerson;
