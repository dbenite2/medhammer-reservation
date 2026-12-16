import { Alert, Autocomplete, Box, Chip, ListItemText, Stack, TextField } from "@mui/material";
import type { Member } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";

interface Props {
  label: string;
  members: Member[];
  selectedId: string | null;
  loadFailed: boolean;
  onChange: (memberId: string | null) => void;
}

/** Searchable member picker. Inactive members stay selectable so the form can explain why they can't be booked. */
const MemberSelect = ({ label, members, selectedId, loadFailed, onChange }: Props) => {
  const translate = useTranslate();
  const selectedMember = members.find((member) => member.id === selectedId) ?? null;

  return (
    <Stack spacing={1}>
      <Autocomplete
        options={members}
        value={selectedMember}
        onChange={(_event, member) => onChange(member?.id ?? null)}
        getOptionLabel={(member) => member.display_name}
        getOptionKey={(member) => member.id}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        noOptionsText={translate("reservation.form.noMembersFound")}
        renderOption={({ key, ...optionProps }, member) => (
          <Box component="li" key={key} {...optionProps}>
            <ListItemText primary={member.display_name} />
            {!member.is_active && <Chip size="small" label={translate("reservation.form.inactiveTag")} />}
          </Box>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            error={loadFailed}
            helperText={loadFailed ? translate("reservation.form.membersLoadFailed") : undefined}
          />
        )}
      />
      {selectedMember && !selectedMember.is_active && (
        <Alert severity="warning">
          {translate("reservation.form.inactiveMember", { name: selectedMember.display_name })}
        </Alert>
      )}
    </Stack>
  );
};

export default MemberSelect;
