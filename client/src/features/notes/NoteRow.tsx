import { Link } from 'react-router-dom';
import type { NoteSummary } from '../../api/types';
import { friendlyDate } from '../../lib/format';

interface NoteRowProps {
  note: NoteSummary;
  onToggleFavorite: (note: NoteSummary) => void;
  /** True while a favourite change for this note is being saved. */
  busy?: boolean;
}

export function StarIcon({ filled }: Readonly<{ filled: boolean }>) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M9 2l2.1 4.4 4.9.6-3.6 3.3.9 4.8L9 12.8 4.7 15.1l.9-4.8L2 7l4.9-.6z"
        fill={filled ? '#782F40' : 'none'} stroke={filled ? '#782F40' : '#8C7B5C'} strokeWidth="1.2" />
    </svg>
  );
}

export function NoteRow({ note, onToggleFavorite, busy = false }: Readonly<NoteRowProps>) {
  return (
    <div className="note-row">
      <Link to={`/notes/${note.id}`} className="note-link">
        <span className="note-date">{friendlyDate(note.updatedAt)}</span>
        <span className="note-body">
          <span className="note-title">{note.title}</span>
          <span className="note-preview">{note.preview || 'Empty page'}</span>
        </span>
        {note.shelf ? <span className="note-shelf">{note.shelf}</span> : null}
      </Link>
      <button type="button" className="star" onClick={() => onToggleFavorite(note)} disabled={busy}
        aria-pressed={note.isFavorite} aria-label={note.isFavorite ? `Remove ${note.title} from favourites` : `Add ${note.title} to favourites`}>
        <StarIcon filled={note.isFavorite} />
      </button>
    </div>
  );
}
