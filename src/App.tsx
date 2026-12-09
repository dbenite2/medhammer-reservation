import { useEffect, useState } from 'react'
import './App.css'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js'
import { CircularProgress, Box, CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { hasStoredInviteLink, supabase } from './lib/supabase';
import { theme } from './styles/theme';
import Reserve from './pages/Reserve'
import Login from './pages/Login'
import Admin from './pages/Admin'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import { useCurrentProfile } from './hooks/useCurrentProfile';
import InviteRedirectToLogin from './components/auth/InviteRedirectToLogin';

const App = () => {
  const [isInviteFlow, setIsInviteFlow] = useState(hasStoredInviteLink);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const currentUserId = session?.user.id ?? null;
  const { profile, loading: profileLoading } = useCurrentProfile(currentUserId);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleInviteCompleted = () => setIsInviteFlow(false);

  const spinner = (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
      <CircularProgress />
    </Box>
  );

  if (loading) return spinner;

  // Client-side gate is UX only: the admin RPCs and the invite function check `profiles.is_admin` themselves.
  const renderAdminRoute = () => {
    if (isInviteFlow) return <InviteRedirectToLogin />;
    if (profileLoading) return spinner;
    if (currentUserId && profile?.isAdmin) return <Admin currentUserId={currentUserId} />;
    return <Navigate to="/reserve" replace />;
  };

  const renderForgotPasswordRoute = () => {
    if (isInviteFlow) return <InviteRedirectToLogin />;
    if (session) return <Navigate to="/reserve" replace />;
    return <ForgotPassword />;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Routes>
          <Route
            path="/login"
            element={!session || isInviteFlow
              ? <Login onInviteCompleted={handleInviteCompleted} />
              : <Navigate to="/reserve" replace />}
          />
          <Route
            path="/reserve"
            element={isInviteFlow ? <InviteRedirectToLogin /> : <Reserve user={session?.user ?? null} profile={profile} />}
          />
          <Route path="/admin" element={renderAdminRoute()} />
          <Route
            path="/forgot-password"
            element={renderForgotPasswordRoute()}
          />
          <Route
            path="/reset-password"
            element={isInviteFlow ? <InviteRedirectToLogin /> : <ResetPassword />}
          />
          <Route
            path="/"
            element={isInviteFlow ? <InviteRedirectToLogin /> : <Navigate to="/reserve" replace />}
          />
        </Routes>
      </Router>
    </ThemeProvider>
  )
}

export default App
