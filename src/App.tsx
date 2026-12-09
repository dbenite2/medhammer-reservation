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
import InviteRedirectToLogin from './components/auth/InviteRedirectToLogin';

const App = () => {
  const [isInviteFlow, setIsInviteFlow] = useState(hasStoredInviteLink);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Subscribing to Supabase auth is a genuine external-system sync, so it belongs in an effect.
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

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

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
            element={isInviteFlow ? <InviteRedirectToLogin /> : <Reserve user={session?.user ?? null} />}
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
