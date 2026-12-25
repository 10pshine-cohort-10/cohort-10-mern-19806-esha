import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { notesApi } from '../../api/notes';
import { authApi } from '../../api/auth';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../../api/http';
import type { DocJSON, PaperStyle } from '../../api/types';
import { LogoMark } from '../../components/Logo';
import { EMPTY_DOC, TEMPLATES, type Template } from '../../lib/templates';
import { EditorToolbar, ICONS, type ToolItem } from './EditorToolbar';
import { PaperPicker } from './PaperPicker';
import { StarIcon } from '../notes/NoteRow';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function StudioPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [paper, setPaper] = useState<PaperStyle>('lined');
  const [shelf, setShelf] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [loaded, setLoaded] = useState(isNew);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const leavingRef = useRef(false);
  const { user } = useAuth();
  // Who this page belongs to. If another tab logs in as someone else, we must not save into their account.
  const ownerRef = useRef(user?.id);
  // Goes up on every edit, so a save only clears "unsaved" if nothing changed while it was saving.
  const revisionRef = useRef(0);
  // The note version this page is based on, so two tabs cannot silently overwrite each other.
  const versionRef = useRef<number | undefined>(undefined);
  // The note this page just created. Moving from /notes/new to its address must not reload it over new typing.
  const createdIdRef = useRef<string | null>(null);
  const markEdited = () => {
    revisionRef.current += 1;
    setDirty(true);
  };

  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } }), TaskList, TaskItem.configure({ nested: true })],
    content: EMPTY_DOC,
    editorProps: { attributes: { 'aria-label': 'Note text', class: 'ProseMirror' } },
    onUpdate: () => markEdited(),
  });

  const editable = isNew || loaded;
  useEffect(() => {
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  // Load an existing note into the editor. Editing stays locked until it arrives, so nothing typed is lost.
  useEffect(() => {
    if (isNew || !editor || id === createdIdRef.current) return;
    let alive = true;
    setLoading(true);
    setError(null);
    notesApi
      .get(id)
      .then((note) => {
        if (!alive) return;
        setTitle(note.title === 'Untitled' ? '' : note.title);
        setPaper(note.paperStyle);
        setShelf(note.shelf ?? '');
        setFavorite(note.isFavorite);
        editor.commands.setContent(note.content, { emitUpdate: false });
        versionRef.current = note.version;
        setDirty(false);
        setLoaded(true);
      })
      .catch((e) => {
        if (alive) setError(e instanceof ApiError && e.status === 404 ? 'This note does not exist, or it is not yours.' : 'Could not open this note');
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id, isNew, editor, loadAttempt]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const save = useCallback(async () => {
    if (!editor || state === 'saving') return;
    if (!isNew && !loaded) return; // never write over a note we have not loaded
    setState('saving');
    setError(null);
    const revision = revisionRef.current;
    try {
      const me = await authApi.me();
      if (ownerRef.current && me.id !== ownerRef.current) {
        setState('error');
        setError('You are now logged in as a different account (maybe in another tab). Reload this page before saving.');
        return;
      }
    } catch (e) {
      setState('error');
      setError(e instanceof ApiError ? e.message : 'Could not check your login. Please try again');
      return;
    }
    const payload = {
      title: title.trim() || 'Untitled',
      content: editor.getJSON() as DocJSON,
      paperStyle: paper,
      shelf: shelf.trim() || null,
      isFavorite: favorite,
    };
    try {
      const stillSaved = () => setDirty(revisionRef.current !== revision);
      if (isNew) {
        const note = await notesApi.create(payload);
        createdIdRef.current = note.id;
        versionRef.current = note.version;
        setLoaded(true);
        stillSaved();
        leavingRef.current = true;
        navigate(`/notes/${note.id}`, { replace: true });
        leavingRef.current = false;
      } else {
        const note = await notesApi.update(id, { ...payload, expectedVersion: versionRef.current });
        versionRef.current = note.version;
        stillSaved();
      }
      setState('saved');
      flash('Saved to your shelf');
    } catch (e) {
      setState('error');
      setError(e instanceof ApiError ? e.message : 'Could not save. Please try again');
    }
  }, [editor, state, title, paper, shelf, favorite, isNew, id, navigate, loaded]);

  // Ctrl + S / Cmd + S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  // Warn before closing the tab or leaving the page with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirty && !leavingRef.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('You have unsaved changes. Leave without saving?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  const touch = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); markEdited(); };

  function applyTemplate(t: Template) {
    if (!editor) return;
    const hasText = editor.getText().trim().length > 0;
    if (hasText && !window.confirm(`Replace this page with the ${t.name} template?`)) return;
    editor.commands.setContent(t.content);
    if (!title.trim()) setTitle(t.title);
    setPaper(t.paperStyle);
    markEdited();
    editor.commands.focus('end');
  }

  async function remove() {
    if (isNew) { navigate('/shelf'); return; }
    if (!window.confirm('Delete this note? This cannot be undone.')) return;
    try {
      await notesApi.remove(id);
      leavingRef.current = true;
      setDirty(false);
      navigate('/shelf', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not delete this note');
    }
  }

  const active = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      bold: ed?.isActive('bold') ?? false,
      italic: ed?.isActive('italic') ?? false,
      underline: ed?.isActive('underline') ?? false,
      strike: ed?.isActive('strike') ?? false,
      h1: ed?.isActive('heading', { level: 1 }) ?? false,
      h2: ed?.isActive('heading', { level: 2 }) ?? false,
      bullet: ed?.isActive('bulletList') ?? false,
      ordered: ed?.isActive('orderedList') ?? false,
      task: ed?.isActive('taskList') ?? false,
      quote: ed?.isActive('blockquote') ?? false,
      canUndo: ed?.can().undo() ?? false,
      canRedo: ed?.can().redo() ?? false,
    }),
  });

  const chain = () => editor!.chain().focus();
  const groups: ToolItem[][] = editor ? [
    [
      { id: 'bold', label: 'Bold', icon: ICONS.bold, active: active?.bold, run: () => chain().toggleBold().run() },
      { id: 'italic', label: 'Italic', icon: ICONS.italic, active: active?.italic, run: () => chain().toggleItalic().run() },
      { id: 'underline', label: 'Underline', icon: ICONS.underline, active: active?.underline, run: () => chain().toggleUnderline().run() },
      { id: 'strike', label: 'Strikethrough', icon: ICONS.strike, active: active?.strike, run: () => chain().toggleStrike().run() },
    ],
    [
      { id: 'h1', label: 'Heading 1', icon: ICONS.h1, active: active?.h1, run: () => chain().toggleHeading({ level: 1 }).run() },
      { id: 'h2', label: 'Heading 2', icon: ICONS.h2, active: active?.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    ],
    [
      { id: 'bullet', label: 'Bulleted list', icon: ICONS.bullet, active: active?.bullet, run: () => chain().toggleBulletList().run() },
      { id: 'ordered', label: 'Numbered list', icon: ICONS.ordered, active: active?.ordered, run: () => chain().toggleOrderedList().run() },
      { id: 'task', label: 'Checklist', icon: ICONS.task, active: active?.task, run: () => chain().toggleTaskList().run() },
      { id: 'quote', label: 'Quote', icon: ICONS.quote, active: active?.quote, run: () => chain().toggleBlockquote().run() },
    ],
    [
      { id: 'undo', label: 'Undo', icon: ICONS.undo, disabled: !active?.canUndo, run: () => chain().undo().run() },
      { id: 'redo', label: 'Redo', icon: ICONS.redo, disabled: !active?.canRedo, run: () => chain().redo().run() },
    ],
  ] : [];

  const status = state === 'saving' ? 'Saving…' : !editable ? (loading ? 'Opening…' : 'Not opened') : dirty ? 'Unsaved changes' : isNew ? 'New page' : 'All changes saved';

  return (
    <div className="studio">
      <header className="studio-top">
        <div className="left">
          <Link to="/shelf" className="back">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            Bookshelf
          </Link>
          <Link to="/shelf" className="logo" aria-label="margin. bookshelf"><LogoMark size={32} /><span className="logo-word" style={{ fontSize: 20 }}>margin<span className="logo-dot">.</span></span></Link>
          <span className={`save-state${dirty ? ' dirty' : ''}`} aria-live="polite">{status}</span>
        </div>
        <div className="right">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/shelf')}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={state === 'saving' || !editable || (!dirty && !isNew)}>
            Save note
          </button>
        </div>
      </header>

      <EditorToolbar groups={groups} />

      {error ? (
        <p className="alert" role="alert" style={{ maxWidth: 860, margin: '20px auto 0' }}>
          {error}{' '}
          {!editable && !loading ? <button type="button" className="linkish" onClick={() => setLoadAttempt((n) => n + 1)}>Try again</button> : null}
        </p>
      ) : null}

      <div className="studio-body">
        <article className={`page paper-${paper}`} aria-busy={loading}>
          <label htmlFor="note-title" className="sr-only">Title</label>
          <input id="note-title" className="title-input" placeholder="Untitled page" maxLength={200}
            value={title} onChange={(e) => touch(setTitle)(e.target.value)} disabled={!editable} />
          <EditorContent editor={editor} />
        </article>

        <aside className="panel" aria-disabled={!editable} style={editable ? undefined : { opacity: 0.55, pointerEvents: 'none' }}>
          <PaperPicker value={paper} onChange={touch(setPaper)} />

          <section aria-labelledby="templates-title">
            <h2 id="templates-title" className="eyebrow">Templates</h2>
            <div className="templates">
              {TEMPLATES.map((t) => (
                <button key={t.id} type="button" className="template-btn" onClick={() => applyTemplate(t)}>
                  {t.name} <small>{t.hint}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="field">
            <label htmlFor="shelf">Shelf</label>
            <input id="shelf" className="input" placeholder="e.g. Travel, Journal, Uni" maxLength={40} list="shelf-ideas"
              value={shelf} onChange={(e) => touch(setShelf)(e.target.value)} />
            <datalist id="shelf-ideas"><option value="Journal" /><option value="Travel" /><option value="Home" /><option value="Uni" /><option value="Work" /></datalist>
          </section>

          <section className="panel-actions">
            <button type="button" className="btn btn-ghost" aria-pressed={favorite} onClick={() => touch(setFavorite)(!favorite)}>
              <StarIcon filled={favorite} /> {favorite ? 'In favourites' : 'Add to favourites'}
            </button>
            <button type="button" className="btn btn-danger" onClick={remove}>{isNew ? 'Discard page' : 'Delete note'}</button>
          </section>
        </aside>
      </div>
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  );
}
