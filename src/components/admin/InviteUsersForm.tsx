import { useState, type FormEvent } from "react";
import { Alert, Button, List, ListItem, ListItemText, Stack, TextField, Typography } from "@mui/material";
import type { InviteResult } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import { inviteUsers } from "../../services/profiles";
import { isValidEmail, parseEmailList, parseInviteResults } from "../../utils/functions";

interface Props {
  onInvited: () => void;
  onError: (message: string) => void;
}

const InviteUsersForm = ({ onInvited, onError }: Props) => {
  const translate = useTranslate();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState<InviteResult[]>([]);

  const emails = parseEmailList(text);
  const invalidEmails = emails.filter((email) => !isValidEmail(email));
  const canSubmit = emails.length > 0 && invalidEmails.length === 0;
  const helperText = invalidEmails.length
    ? translate("admin.invite.invalidEmails", { emails: invalidEmails.join(", ") })
    : translate(emails.length ? "admin.invite.validCount" : "admin.invite.hint", { count: emails.length });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSending(true);
    const { data, error } = await inviteUsers(emails);
    setSending(false);

    if (error) {
      console.error(translate("admin.logs.inviteUsersError"), error);
      onError(translate("admin.invite.sendFailed"));
      return;
    }

    const nextResults = parseInviteResults(data);
    setResults(nextResults);
    // Keep only the addresses that failed so the admin can fix and resend them.
    setText(nextResults.filter((result) => !result.invited).map((result) => result.email).join("\n"));
    if (nextResults.some((result) => result.invited)) onInvited();
  };

  const renderResult = (result: InviteResult) => {
    const status = result.invited
      ? translate("admin.invite.sent")
      : `${translate("admin.invite.failed")}: ${result.error ?? ""}`;

    return (
      <ListItem key={result.email} disableGutters>
        <ListItemText
          primary={result.email}
          secondary={status}
          slotProps={{ secondary: { color: result.invited ? "success.main" : "error.main" } }}
        />
      </ListItem>
    );
  };

  return (
    <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate>
      <TextField
        label={translate("admin.invite.emailsLabel")}
        value={text}
        onChange={(event) => setText(event.target.value)}
        multiline
        minRows={3}
        fullWidth
        error={invalidEmails.length > 0}
        helperText={helperText}
        disabled={sending}
      />
      <Button type="submit" variant="contained" loading={sending} disabled={!canSubmit} sx={{ alignSelf: "flex-start" }}>
        {translate("admin.invite.submitButton")}
      </Button>
      {results.length > 0 && (
        <Alert severity={results.every((result) => result.invited) ? "success" : "warning"} variant="outlined">
          <Typography variant="subtitle2">{translate("admin.invite.resultsTitle")}</Typography>
          <List dense disablePadding>
            {results.map(renderResult)}
          </List>
        </Alert>
      )}
    </Stack>
  );
};

export default InviteUsersForm;
