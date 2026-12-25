import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notesApi } from '../../api/notes';
import type { NoteSummary } from '../../api/types';
import { useAuth } from '../auth/AuthContext';
import { Sidebar } from '../notes/Sidebar';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notes, setNotes] = useState<NoteSummary[]>([]);

  useEffect(() => {
    notesApi.list().then(setNotes).catch(() => undefined);
  }, []);

  if (!user) return null;
  const joined = new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="shell">
      <Sidebar allNotes={notes} />
      <main className="main">
        <p className="page-hello">this page is yours</p>
        <h1 className="page-title">Profile</h1>
        <div className="profile-card">
          <dl>
            <dt>Name</dt><dd>{user.name}</dd>
            <dt>Email</dt><dd>{user.email}</dd>
            <dt>Writing since</dt><dd>{joined}</dd>
            <dt>Notes</dt><dd>{notes.length}</dd>
            <dt>Favourites</dt><dd>{notes.filter((n) => n.isFavorite).length}</dd>
          </dl>
          <button type="button" className="btn btn-dark" onClick={async () => { await logout(); navigate('/', { replace: true }); }}>
            Log out
          </button>
        </div>
      </main>
    </div>
  );
}
