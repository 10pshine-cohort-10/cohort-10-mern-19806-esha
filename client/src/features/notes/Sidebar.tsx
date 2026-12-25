import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/http';
import { Logo } from '../../components/Logo';
import { useAuth } from '../auth/AuthContext';
import type { NoteSummary } from '../../api/types';

export const SHELF_COLOURS = ['#782F40', '#747B58', '#B9A98A', '#292622', '#5A2230', '#C98A98'];

export type ShelfView = { kind: 'all' } | { kind: 'favorites' } | { kind: 'shelf'; name: string };

export function shelvesOf(notes: NoteSummary[]): string[] {
  return [...new Set(notes.map((n) => n.shelf).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b));
}

interface SidebarProps {
  allNotes: NoteSummary[];
  view?: ShelfView;
}

export function Sidebar({ allNotes, view }: Readonly<SidebarProps>) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const shelves = shelvesOf(allNotes);
  const favCount = allNotes.filter((n) => n.isFavorite).length;
  const isActive = (v: ShelfView) =>
    view?.kind === v.kind && (v.kind !== 'shelf' || (view.kind === 'shelf' && view.name === v.name));

  const [logoutError, setLogoutError] = useState<string | null>(null);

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
    <aside className="sidebar">
      <Logo to="/shelf" size={40} wordSize={24} />
      <Link to="/notes/new" className="btn btn-primary">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        New note
      </Link>
      <nav className="side-nav" aria-label="Library">
        <p className="eyebrow">Library</p>
        <Link to="/shelf" className="side-link" aria-current={isActive({ kind: 'all' })}>
          <span className="label">All notes</span><span className="count">{allNotes.length}</span>
        </Link>
        <Link to="/shelf?view=favorites" className="side-link" aria-current={isActive({ kind: 'favorites' })}>
          <span className="label">Favourites</span><span className="count">{favCount}</span>
        </Link>
      </nav>
      {shelves.length > 0 ? (
        <nav className="side-nav" aria-label="Shelves">
          <p className="eyebrow">Shelves</p>
          {shelves.map((name, i) => (
            <Link key={name} to={`/shelf?shelf=${encodeURIComponent(name)}`} className="side-link"
              aria-current={isActive({ kind: 'shelf', name })}>
              <span className="swatch" style={{ background: SHELF_COLOURS[i % SHELF_COLOURS.length] }} aria-hidden="true" />
              <span className="label">{name}</span>
              <span className="count">{allNotes.filter((n) => n.shelf === name).length}</span>
            </Link>
          ))}
        </nav>
      ) : null}
      <div className="side-user">
        <span className="avatar" aria-hidden="true">{user?.name.charAt(0).toUpperCase()}</span>
        <div>
          <p>{user?.name}</p>
          <Link to="/profile" style={{ fontSize: 13 }}>Profile</Link>{' · '}
          <button type="button" className="linkish" onClick={onLogout}>Log out</button>
          {logoutError ? <p className="field-error" role="alert">{logoutError}</p> : null}
        </div>
      </div>
    </aside>
  );
}
