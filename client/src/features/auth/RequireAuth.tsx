import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';

/** Shows the page only to logged in users; everyone else goes to the login page. */
export function RequireAuth({ children }: Readonly<{ children: ReactNode }>) {
  const { user, loading, sessionError, retrySession } = useAuth();
  const location = useLocation();
  if (loading) return <div className="spinner-page">opening your notebook…</div>;
  if (!user && sessionError) {
    return (
      <div className="spinner-page" role="alert" style={{ gap: 16, textAlign: 'center', padding: 24 }}>
        <span>we couldn’t reach your notebook</span>
        <p style={{ margin: 0, fontFamily: 'var(--font-ui)', fontSize: 16, color: 'var(--ink-soft)' }}>{sessionError}</p>
        <button type="button" className="btn btn-primary" onClick={retrySession}>Try again</button>
      </div>
    );
  }
  if (!user) {
    // Keep the whole address (shelf, filters) so login brings people back to exactly where they were.
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  return <>{children}</>;
}
