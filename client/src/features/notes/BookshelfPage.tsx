import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { notesApi, type NoteFilters } from '../../api/notes';
import { ApiError } from '../../api/http';
import type { NoteSummary } from '../../api/types';
import { useAuth } from '../auth/AuthContext';
import { greeting } from '../../lib/format';
import { NoteRow } from './NoteRow';
import { Sidebar, type ShelfView } from './Sidebar';

const SPINES = [
  { bg: '#782F40', fg: '#F5F0E6', w: 52, h: 186 },
  { bg: '#747B58', fg: '#F5F0E6', w: 44, h: 160 },
  { bg: '#FFFCF5', fg: '#292622', w: 58, h: 176 },
  { bg: '#292622', fg: '#F5F0E6', w: 40, h: 150 },
  { bg: '#B9A98A', fg: '#292622', w: 50, h: 190 },
  { bg: '#5A2230', fg: '#F5F0E6', w: 46, h: 170 },
];

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function BookshelfPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const view: ShelfView = params.get('view') === 'favorites'
    ? { kind: 'favorites' }
    : params.get('shelf') ? { kind: 'shelf', name: params.get('shelf')! } : { kind: 'all' };

  const [allNotes, setAllNotes] = useState<NoteSummary[]>([]);
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebounced(search, 250);

  const favoriteOnly = view.kind === 'favorites';
  const shelfName = view.kind === 'shelf' ? view.name : undefined;
  const filters: NoteFilters = useMemo(
    () => ({ search: debounced, favorite: favoriteOnly ? true : undefined, shelf: shelfName }),
    [debounced, favoriteOnly, shelfName],
  );

  const loadAll = useCallback(() => notesApi.list().then(setAllNotes), []);

  useEffect(() => {
    loadAll().catch(() => undefined);
  }, [loadAll]);

  useEffect(() => {
    let alive = true;
    notesApi.list(filters)
      .then((list) => { if (alive) { setNotes(list); setError(null); } })
      .catch((e) => { if (alive) setError(e instanceof ApiError ? e.message : 'Could not load your notes'); });
    return () => { alive = false; };
  }, [filters]);

  async function toggleFavorite(note: NoteSummary) {
    const next = !note.isFavorite;
    const patch = (list: NoteSummary[]) => list.map((n) => (n.id === note.id ? { ...n, isFavorite: next } : n));
    setNotes((l) => (l ? patch(l) : l));
    setAllNotes(patch);
    try {
      await notesApi.update(note.id, { isFavorite: next });
      if (view.kind === 'favorites' && !next) setNotes((l) => l?.filter((n) => n.id !== note.id) ?? l);
    } catch {
      setError('Could not update the favourite. Please try again');
      loadAll().catch(() => undefined);
    }
  }

  const heading = view.kind === 'favorites' ? 'Favourites' : view.kind === 'shelf' ? view.name : 'Your bookshelf';
  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <div className="shell">
      <Sidebar allNotes={allNotes} view={view} />
      <main className="main">
        <div className="page-head">
          <div>
            <p className="page-hello">{greeting()}, {firstName}</p>
            <h1 className="page-title">{heading}</h1>
          </div>
          <div>
            <label htmlFor="search" className="sr-only">Search notes</label>
            <input id="search" type="search" className="input search" placeholder="Search every page"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {error ? <p className="alert" role="alert" style={{ marginTop: 24 }}>{error}</p> : null}

        <section className="shelf" aria-label="Shelf view">
          <div className="spines">
            {(notes ?? []).slice(0, 8).map((n, i) => {
              const s = SPINES[i % SPINES.length];
              return (
                <Link key={n.id} to={`/notes/${n.id}`} className="spine" title={n.title}
                  style={{ width: s.w, height: s.h, background: s.bg, color: s.fg, border: s.bg === '#FFFCF5' ? '1px solid #D9D0BD' : undefined }}>
                  <span>{n.title}</span>
                </Link>
              );
            })}
            <Link to="/notes/new" className="spine add" style={{ width: 52, height: 172 }} aria-label="Write a new note">
              <span>new page?</span>
            </Link>
          </div>
          <div className="shelf-board" />
          <div className="shelf-under" />
        </section>

        <section aria-labelledby="list-title">
          <div className="list-head">
            <h2 id="list-title">{debounced ? `Results for “${debounced}”` : 'Recently written'}</h2>
            <p>{notes ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}` : ''}</p>
          </div>
          {notes === null ? (
            <p className="empty">Loading your notes…</p>
          ) : notes.length === 0 ? (
            <div className="empty">
              <p className="hand">{debounced ? 'nothing matches that yet' : 'a fresh, empty shelf'}</p>
              <p>{debounced ? 'Try another word.' : 'Write your first page and it will appear here.'}</p>
              {debounced ? null : <Link to="/notes/new" className="btn btn-pop" style={{ marginTop: 12 }}>Write your first note</Link>}
            </div>
          ) : (
            notes.map((n) => <NoteRow key={n.id} note={n} onToggleFavorite={toggleFavorite} />)
          )}
        </section>
      </main>
    </div>
  );
}
