import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button, Container, Snackbar, Stack, Typography } from "@mui/material";
import { green } from "@mui/material/colors";
import type { AdminUser } from "../types";
import { useTranslate } from "../i18n/useTranslate";
import { useFeedbackModal } from "../hooks/useFeedbackModal";
import { fetchAdminUsers, setUserActive } from "../services/profiles";
import InviteUsersForm from "../components/admin/InviteUsersForm";
import UsersTable from "../components/admin/UsersTable";
import InfoModal from "../components/common/InfoModal";

interface Props {
  currentUserId: string;
}

const Admin = ({ currentUserId }: Props) => {
  const translate = useTranslate();
  const { feedbackModal, showFeedback, closeFeedback } = useFeedbackModal();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [usersLoadFailed, setUsersLoadFailed] = useState(false);
  const [pendingUserIds, setPendingUserIds] = useState<string[]>([]);
  // `open` is kept apart from `message` so the text stays put while the snackbar fades out;
  // `key` changes per toggle so a replaced message restarts the auto-hide timer.
  const [statusToast, setStatusToast] = useState({ open: false, message: "", key: 0 });

  const loadUsers = async () => {
    const { data, error } = await fetchAdminUsers();

    if (error) {
      console.error(translate("admin.logs.fetchUsersError"), error);
      showFeedback("error", error.message || translate("admin.users.fetchFailed"));
      return;
    }

    setUsersLoadFailed(false);
    setUsers(data ?? []);
  };

  // Initial load from Supabase (an external system). State is only set in the async callback,
  // and the `ignore` flag drops a response that arrives after unmount (or StrictMode's re-run).
  useEffect(() => {
    let ignore = false;

    fetchAdminUsers().then(({ data, error }) => {
      if (ignore) return;
      if (error) {
        console.error(translate("admin.logs.fetchUsersError"), error);
        setUsersLoadFailed(true);
        setUsers([]);
        return;
      }
      setUsers(data ?? []);
    });

    return () => {
      ignore = true;
    };
  }, [translate]);

  const handleToggleActive = async (user: AdminUser, active: boolean) => {
    setPendingUserIds((current) => [...current, user.id]);
    const { error } = await setUserActive({ userId: user.id, active });
    setPendingUserIds((current) => current.filter((id) => id !== user.id));

    if (error) {
      console.error(translate("admin.logs.setUserActiveError"), error);
      showFeedback("error", error.message || translate("admin.users.setActiveFailed"));
      return;
    }

    setUsers((current) => current?.map((row) => (row.id === user.id ? { ...row, is_active: active } : row)) ?? null);
    const toastKey = active ? "admin.users.activated" : "admin.users.deactivated";
    setStatusToast((current) => ({
      open: true,
      message: translate(toastKey, { name: user.display_name ?? user.email }),
      key: current.key + 1,
    }));
  };

  const closeStatusToast = () => setStatusToast((current) => ({ ...current, open: false }));

  const handleInviteError = (message: string) => showFeedback("error", message);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 4 } }}>
        <Stack spacing={4}>
          <Stack direction="row" spacing={2} useFlexGap flexWrap="wrap" alignItems="center" justifyContent="space-between">
            <Typography variant="h5" component="h1" color="primary" fontWeight={700}>
              {translate("admin.title")}
            </Typography>
            <Button variant="outlined" component={Link} to="/reserve">
              {translate("admin.backToCalendar")}
            </Button>
          </Stack>
          <Stack component="section" spacing={2}>
            <Typography variant="h6" component="h2">{translate("admin.invite.title")}</Typography>
            <InviteUsersForm onInvited={loadUsers} onError={handleInviteError} />
          </Stack>
          <Stack component="section" spacing={2}>
            <Typography variant="h6" component="h2">{translate("admin.users.title")}</Typography>
            {usersLoadFailed && <Alert severity="error" variant="outlined">{translate("admin.users.fetchFailed")}</Alert>}
            <UsersTable
              users={users}
              currentUserId={currentUserId}
              pendingUserIds={pendingUserIds}
              onToggleActive={handleToggleActive}
            />
          </Stack>
        </Stack>
      </Container>
      <InfoModal
        open={feedbackModal.open}
        severity={feedbackModal.severity}
        title={feedbackModal.title}
        message={feedbackModal.message}
        handleClose={closeFeedback}
      />
      <Snackbar
        key={statusToast.key}
        open={statusToast.open}
        autoHideDuration={4000}
        onClose={closeStatusToast}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="success" variant="filled" onClose={closeStatusToast} sx={{ width: "100%", bgcolor: green[700] }}>
          {statusToast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Admin;
