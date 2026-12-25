import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notesApi } from '../../api/notes';
import { ApiError } from '../../api/http';
import type { NoteSummary } from '../../api/types';
import { useAuth } from '../auth/AuthContext';
import { Sidebar } from '../notes/Sidebar';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    notesApi
      .list()
      .then(setNotes)
      .catch((e) => setLoadError(e instanceof ApiError ? e.message : 'Could not load your notes'));
  }, []);

  useEffect(load, [load]);

  if (!user) return null;
  const joined = new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const count = (n: number) => (notes ? String(n) : loadError ? 'Unavailable' : '…');

  async function onLogout() {
    setLogoutError(null);
    try {
      await logout();
      navigate('/', { replace: true });
    } catch (e) {
      setLogoutError(e instanceof ApiError ? `Could not log out: ${e.message}` : 'Could not log out. Please try again');
    }
  }

  return (
    <div className="shell">
      <Sidebar allNotes={notes ?? []} />
      <main className="main">
        <p className="page-hello">this page is yours</p>
        <h1 className="page-title">Profile</h1>
        <div className="profile-card">
          {loadError ? (
            <p className="alert" role="alert" style={{ marginBottom: 20 }}>
              {loadError}{' '}
              <button type="button" className="linkish" onClick={load}>Try again</button>
            </p>
          ) : null}
          <dl>
            <dt>Name</dt><dd>{user.name}</dd>
            <dt>Email</dt><dd>{user.email}</dd>
            <dt>Writing since</dt><dd>{joined}</dd>
            <dt>Notes</dt><dd>{count(notes?.length ?? 0)}</dd>
            <dt>Favourites</dt><dd>{count(notes?.filter((n) => n.isFavorite).length ?? 0)}</dd>
          </dl>
          {logoutError ? <p className="alert" role="alert" style={{ marginBottom: 16 }}>{logoutError}</p> : null}
          <button type="button" className="btn btn-dark" onClick={onLogout}>Log out</button>
        </div>
      </main>
    </div>
  );
}
