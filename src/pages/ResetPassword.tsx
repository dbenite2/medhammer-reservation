import { useState, type FormEvent } from "react";
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import { Button, TextField } from '@mui/material';
import { getPendingRecoveryToken } from '../lib/supabase';
import { useTranslate } from '../i18n/useTranslate';
import { useFeedbackModal } from '../hooks/useFeedbackModal';
import { updatePassword, verifyRecoveryToken } from '../services/auth';
import { getPasswordError } from '../utils/functions';
import { minPasswordLength } from '../utils/constants';
import type { ResetPasswordStep } from '../types';
import AuthCard from '../components/auth/AuthCard';
import InfoModal from '../components/common/InfoModal';

const stepCopyKeys: Record<ResetPasswordStep, { title: string; hint: string }> = {
  verify: { title: "auth.reset.verifyTitle", hint: "auth.reset.verifyHint" },
  password: { title: "auth.reset.title", hint: "auth.reset.hint" },
  invalid: { title: "auth.reset.invalidTitle", hint: "auth.reset.invalidHint" },
};

const ResetPassword = () => {
  const translate = useTranslate();
  const navigate = useNavigate();
  // Read once: step 1 strips the token from the URL.
  const [recoveryToken] = useState(getPendingRecoveryToken);
  const [step, setStep] = useState<ResetPasswordStep>('verify');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { feedbackModal, showFeedback, closeFeedback } = useFeedbackModal();
  const [navigateAfterFeedbackClose, setNavigateAfterFeedbackClose] = useState(false);

  if (!recoveryToken) return <Navigate to="/forgot-password" replace />;

  const passwordErrorKey = submitAttempted ? getPasswordError(password, confirmation) : null;
  const copyKeys = stepCopyKeys[step];

  const handleFeedbackModalClose = () => {
    closeFeedback();

    if (navigateAfterFeedbackClose) {
      navigate('/reserve', { replace: true });
    }
  };

  const handleVerify = async () => {
    setLoading(true);

    try {
      const { data, error } = await verifyRecoveryToken(recoveryToken);

      if (error || !data.user) {
        console.error('Recovery verification failed:', error);
        setStep('invalid');
        return;
      }

      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('token_hash');
      cleanUrl.searchParams.delete('type');
      window.history.replaceState({}, document.title, `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      setStep('password');
    } catch (error) {
      console.error('Recovery verification failed:', error);
      setStep('invalid');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);
    if (getPasswordError(password, confirmation)) return;

    setLoading(true);

    try {
      const { error } = await updatePassword(password);
      if (error) throw error;
      setNavigateAfterFeedbackClose(true);
      showFeedback('success', translate("auth.reset.success"));
    } catch (error) {
      console.error('Password update failed:', error);
      showFeedback('error', translate("auth.reset.updateFailed"));
    } finally {
      setLoading(false);
    }
  };

  const renderContent = () => {
    if (step === 'verify') {
      return (
        <Button
          type="button"
          fullWidth
          variant="contained"
          color="primary"
          size="large"
          loading={loading}
          onClick={handleVerify}
          sx={{ mt: 3, mb: 2 }}
        >
          {translate("auth.reset.verifyAction")}
        </Button>
      );
    }

    if (step === 'invalid') {
      return (
        <Button
          component={RouterLink}
          to="/forgot-password"
          fullWidth
          variant="contained"
          color="primary"
          size="large"
          sx={{ mt: 3, mb: 2 }}
        >
          {translate("auth.reset.requestNewLink")}
        </Button>
      );
    }

    return (
      <form onSubmit={handleSubmit} noValidate>
        <TextField
          fullWidth
          label={translate("auth.reset.passwordLabel")}
          type="password"
          autoComplete="new-password"
          margin="normal"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          fullWidth
          label={translate("auth.reset.confirmationLabel")}
          type="password"
          autoComplete="new-password"
          margin="normal"
          required
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={Boolean(passwordErrorKey)}
          helperText={passwordErrorKey ? translate(passwordErrorKey, { count: minPasswordLength }) : undefined}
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
          {translate("auth.reset.submitAction")}
        </Button>
      </form>
    );
  };

  return (
    <>
      <AuthCard title={translate(copyKeys.title)} hint={translate(copyKeys.hint)}>
        {renderContent()}
      </AuthCard>
      <InfoModal
        open={feedbackModal.open}
        severity={feedbackModal.severity}
        title={feedbackModal.title}
        message={feedbackModal.message}
        handleClose={handleFeedbackModalClose}
      />
    </>
  );
};

export default ResetPassword;
