import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from 'react-router-dom';
import { Box, Button, CircularProgress, Paper, TextField, Typography } from '@mui/material';
import { clearStoredInviteLink, getPendingInviteToken, hasStoredInviteLink, supabase } from '../lib/supabase';
import { useTranslate } from '../i18n/useTranslate';
import { useFeedbackModal } from '../hooks/useFeedbackModal';
import { getUserPreferredName } from '../utils/functions';
import InfoModal from '../components/common/InfoModal';

interface Props {
  onInviteCompleted?: () => void;
}

const Login = ({ onInviteCompleted }: Props) => {
  const translate = useTranslate();
  const navigate = useNavigate();
  const [initialInviteState] = useState(() => {
    const token = getPendingInviteToken();

    return {
      token,
      active: Boolean(token) || hasStoredInviteLink(),
    };
  });
  const pendingInviteToken = initialInviteState.token;
  const [isInviteRegistration, setIsInviteRegistration] = useState(initialInviteState.active);
  const [inviteReady, setInviteReady] = useState(false);
  const [checkingInviteSession, setCheckingInviteSession] = useState(
    initialInviteState.active && !initialInviteState.token
  );

  const [preferredName, setPreferredName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { feedbackModal, showFeedback, closeFeedback } = useFeedbackModal();
  const [navigateAfterFeedbackClose, setNavigateAfterFeedbackClose] = useState(false);

  const handleFeedbackModalClose = () => {
    closeFeedback();

    if (navigateAfterFeedbackClose) {
      setNavigateAfterFeedbackClose(false);
      onInviteCompleted?.();
      navigate('/reserve', { replace: true });
    }
  };

  useEffect(() => {
    if (!checkingInviteSession) return;

    let cancelled = false;

    supabase.auth.getUser().then(({ data: { user }, error: userError }) => {
      if (cancelled) return;

      if (userError || !user) {
        clearStoredInviteLink();
        setIsInviteRegistration(false);
        onInviteCompleted?.();
        setCheckingInviteSession(false);
        return;
      }

      setEmail(user.email ?? '');
      setPreferredName(getUserPreferredName(user));
      setInviteReady(true);
      setCheckingInviteSession(false);
    });

    return () => {
      cancelled = true;
    };
  }, [checkingInviteSession, onInviteCompleted]);

  const handleAcceptInvite = async () => {
    if (!pendingInviteToken) return;

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: pendingInviteToken,
        type: 'invite',
      });

      if (error || !data.user) {
        console.error('Invite verification failed:', error);
        showFeedback('error', translate("auth.inviteInvalid"));
        return;
      }

      const user = data.user;
      setEmail(user.email ?? '');
      setPreferredName(getUserPreferredName(user));

      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('token_hash');
      cleanUrl.searchParams.delete('type');
      window.history.replaceState({}, document.title, `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      setInviteReady(true);
    } catch (error) {
      console.error('Invite verification failed:', error);
      showFeedback('error', translate("auth.inviteInvalid"));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    try {
      if (isInviteRegistration) {
        const cleanPreferredName = preferredName.trim();
        const { error: updateError } = await supabase.auth.updateUser({
          password,
          data: {
            full_name: cleanPreferredName,
            name: cleanPreferredName,
            preferred_name: cleanPreferredName,
          },
        });

        if (updateError) throw updateError;
        clearStoredInviteLink();
        setNavigateAfterFeedbackClose(true);
        showFeedback('success', translate("auth.inviteCompleteSuccess"));
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (signInError) throw signInError;
      }
    } catch {
      showFeedback('error', translate("auth.authenticationError"));
    } finally {
      setLoading(false);
    }
  };

  const showAcceptInviteStep = !inviteReady && Boolean(pendingInviteToken);
  const inviteStepKey = inviteReady ? "invite" : "inviteAccept";
  const titleKey = isInviteRegistration ? `auth.${inviteStepKey}Title` : "auth.signInTitle";
  const hintKey = isInviteRegistration ? `auth.${inviteStepKey}Hint` : "auth.existingUserHint";
  const submitLabelKey = isInviteRegistration ? "auth.inviteCompleteAction" : "auth.signInAction";

  const renderContent = () => {
    if (checkingInviteSession) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={32} />
        </Box>
      );
    }

    if (showAcceptInviteStep) {
      return (
        <Button
          type="button"
          fullWidth
          variant="contained"
          color="primary"
          size="large"
          loading={loading}
          onClick={handleAcceptInvite}
          sx={{ mt: 3, mb: 2 }}
        >
          {translate("auth.inviteAcceptAction")}
        </Button>
      );
    }

    return (
      <form onSubmit={handleSubmit}>
        {isInviteRegistration && (
          <TextField
            fullWidth
            label={translate("auth.preferredNameLabel")}
            type="text"
            margin="normal"
            required
            value={preferredName}
            onChange={(event) => setPreferredName(event.target.value)}
          />
        )}
        <TextField
          fullWidth
          label={translate("auth.emailLabel")}
          type="email"
          autoComplete="email"
          margin="normal"
          required
          disabled={isInviteRegistration}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          fullWidth
          label={translate("auth.passwordLabel")}
          type="password"
          autoComplete={isInviteRegistration ? "new-password" : "current-password"}
          margin="normal"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          type="submit"
          fullWidth
          variant="contained"
          color="primary"
          size="large"
          loading={loading}
          sx={{ mt: 3, mb: 2 }}
        >
          {translate(submitLabelKey)}
        </Button>
      </form>
    );
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10, px: 2 }}>
      <Paper elevation={3} sx={{ p: 4, width: '100%', maxWidth: 400 }}>
        <Typography variant="h5" component="h1" align="center" gutterBottom fontWeight="bold">
          {translate(titleKey)}
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 2 }}>
          {translate(hintKey)}
        </Typography>
        {renderContent()}
      </Paper>
      <InfoModal
        open={feedbackModal.open}
        severity={feedbackModal.severity}
        title={feedbackModal.title}
        message={feedbackModal.message}
        handleClose={handleFeedbackModalClose}
      />
    </Box>
  );
};

export default Login;
