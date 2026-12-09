import { useState, type FormEvent } from "react";
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Link, TextField } from '@mui/material';
import { useTranslate } from '../i18n/useTranslate';
import { useFeedbackModal } from '../hooks/useFeedbackModal';
import { requestPasswordReset } from '../services/auth';
import { isRateLimitError, isValidEmail } from '../utils/functions';
import AuthCard from '../components/auth/AuthCard';
import InfoModal from '../components/common/InfoModal';

const ForgotPassword = () => {
  const translate = useTranslate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { feedbackModal, showFeedback, closeFeedback } = useFeedbackModal();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!isValidEmail(cleanEmail)) return;

    setLoading(true);

    try {
      const { error } = await requestPasswordReset(cleanEmail);

      // Every other outcome gets the same message, so the page never reveals whether an email is registered.
      if (error && isRateLimitError(error)) {
        showFeedback('warning', translate("auth.forgot.rateLimited"));
        return;
      }

      if (error) console.error('Password reset request failed:', error);
      showFeedback('success', translate("auth.forgot.sent"));
    } catch (error) {
      console.error('Password reset request failed:', error);
      showFeedback('success', translate("auth.forgot.sent"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthCard title={translate("auth.forgot.title")} hint={translate("auth.forgot.hint")}>
        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label={translate("auth.emailLabel")}
            type="email"
            autoComplete="email"
            margin="normal"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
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
            {translate("auth.forgot.submitAction")}
          </Button>
          <Box sx={{ textAlign: 'center' }}>
            <Link component={RouterLink} to="/login" variant="body2">
              {translate("auth.forgot.backToSignIn")}
            </Link>
          </Box>
        </form>
      </AuthCard>
      <InfoModal
        open={feedbackModal.open}
        severity={feedbackModal.severity}
        title={feedbackModal.title}
        message={feedbackModal.message}
        handleClose={closeFeedback}
      />
    </>
  );
};

export default ForgotPassword;
