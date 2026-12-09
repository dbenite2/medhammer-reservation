import { Chip, Paper, Skeleton, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import dayjs from "dayjs";
import type { AdminUser } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import { adminUsersSkeletonRowKeys } from "../../utils/constants";

interface Props {
  /** `null` while the list is loading. */
  users: AdminUser[] | null;
  currentUserId: string;
  pendingUserIds: string[];
  onToggleActive: (user: AdminUser, active: boolean) => void;
}

const columnCount = 5;

const UsersTable = ({ users, currentUserId, pendingUserIds, onToggleActive }: Props) => {
  const translate = useTranslate();
  const lastSignInFormat = translate("admin.users.lastSignInFormat");

  const renderSkeletonRows = () => adminUsersSkeletonRowKeys.map((key) => (
    <TableRow key={key}>
      <TableCell colSpan={columnCount}>
        <Skeleton variant="text" />
      </TableCell>
    </TableRow>
  ));

  const renderUserRow = (user: AdminUser) => {
    const lastSignIn = user.last_sign_in_at
      ? dayjs(user.last_sign_in_at).format(lastSignInFormat)
      : translate("admin.users.neverSignedIn");
    // Admins can't deactivate themselves (the RPC refuses too), so the last admin can't lock everyone out.
    const toggleDisabled = user.id === currentUserId || pendingUserIds.includes(user.id);

    return (
      <TableRow key={user.id} hover>
        <TableCell>{user.display_name ?? translate("admin.users.noName")}</TableCell>
        <TableCell sx={{ whiteSpace: "nowrap" }}>{user.email}</TableCell>
        <TableCell>
          <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
            {user.is_admin && <Chip size="small" color="primary" label={translate("admin.users.adminRole")} />}
            {user.event_organizer && <Chip size="small" variant="outlined" label={translate("admin.users.organizerRole")} />}
          </Stack>
        </TableCell>
        <TableCell sx={{ whiteSpace: "nowrap" }}>{lastSignIn}</TableCell>
        <TableCell align="center">
          <Switch
            checked={user.is_active}
            disabled={toggleDisabled}
            onChange={(event) => onToggleActive(user, event.target.checked)}
            slotProps={{ input: { "aria-label": translate("admin.users.activeToggleLabel", { email: user.email }) } }}
          />
        </TableCell>
      </TableRow>
    );
  };

  const renderBody = () => {
    if (!users) return renderSkeletonRows();
    if (!users.length) {
      return (
        <TableRow>
          <TableCell colSpan={columnCount}>{translate("admin.users.empty")}</TableCell>
        </TableRow>
      );
    }
    return users.map(renderUserRow);
  };

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{translate("admin.users.nameColumn")}</TableCell>
            <TableCell>{translate("admin.users.emailColumn")}</TableCell>
            <TableCell>{translate("admin.users.roleColumn")}</TableCell>
            <TableCell>{translate("admin.users.lastSignInColumn")}</TableCell>
            <TableCell align="center">{translate("admin.users.activeColumn")}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {renderBody()}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default UsersTable;
