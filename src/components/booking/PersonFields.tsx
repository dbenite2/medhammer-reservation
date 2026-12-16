import { FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Stack, Switch, TextField } from "@mui/material";
import type { Member, PersonSelection } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import MemberSelect from "./MemberSelect";

interface Props {
  person: PersonSelection;
  /** Picks the wording: who the booking is for, or who comes along. */
  role: "owner" | "partner";
  members: Member[];
  membersLoadFailed: boolean;
  onChange: (person: PersonSelection) => void;
}

const PersonFields = ({ person, role, members, membersLoadFailed, onChange }: Props) => {
  const translate = useTranslate();
  const kindLabelId = `booking-${role}-kind-label`;

  const handleToggle = (enabled: boolean) => {
    onChange(enabled ? { kind: "member", userId: null } : { kind: "none" });
  };

  const handleKindChange = (kind: string) => {
    onChange(kind === "member" ? { kind: "member", userId: null } : { kind: "guest", name: "", email: "" });
  };

  return (
    <Stack spacing={2}>
      <FormControlLabel
        control={<Switch checked={person.kind !== "none"} onChange={(event) => handleToggle(event.target.checked)} />}
        label={translate(`reservation.form.${role}.toggleLabel`)}
      />
      {person.kind !== "none" && (
        <FormControl>
          <FormLabel id={kindLabelId}>{translate("reservation.form.isMemberLabel")}</FormLabel>
          <RadioGroup
            row
            aria-labelledby={kindLabelId}
            value={person.kind}
            onChange={(event) => handleKindChange(event.target.value)}
          >
            <FormControlLabel value="member" control={<Radio />} label={translate("reservation.form.isMemberYes")} />
            <FormControlLabel value="guest" control={<Radio />} label={translate("reservation.form.isMemberNo")} />
          </RadioGroup>
        </FormControl>
      )}
      {person.kind === "member" && (
        <MemberSelect
          label={translate(`reservation.form.${role}.memberLabel`)}
          members={members}
          selectedId={person.userId}
          loadFailed={membersLoadFailed}
          onChange={(userId) => onChange({ kind: "member", userId })}
        />
      )}
      {person.kind === "guest" && (
        <>
          <TextField
            label={translate(`reservation.form.${role}.nameLabel`)}
            value={person.name}
            onChange={(event) => onChange({ ...person, name: event.target.value })}
            slotProps={{ htmlInput: { maxLength: 80 } }}
            fullWidth
          />
          <TextField
            type="email"
            label={translate(`reservation.form.${role}.emailLabel`)}
            helperText={translate("reservation.form.guestEmailHint")}
            value={person.email}
            onChange={(event) => onChange({ ...person, email: event.target.value })}
            fullWidth
          />
        </>
      )}
    </Stack>
  );
};

export default PersonFields;
