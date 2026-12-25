import type { Queryable } from '../db/pool';
import type { DocNode } from '../utils/extractText';

export type PaperStyle = 'lined' | 'dotted' | 'grid' | 'blank';

export interface NoteRecord {
  id: string;
  userId: string;
  title: string;
  content: DocNode;
  contentText: string;
  paperStyle: PaperStyle;
  shelf: string | null;
  isFavorite: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export type NoteSummary = Omit<NoteRecord, 'content' | 'contentText'> & { preview: string };

export interface NoteFilters {
  search?: string;
  favorite?: boolean;
  shelf?: string;
}

export interface NoteWrite {
  title: string;
  content: DocNode;
  contentText: string;
  paperStyle: PaperStyle;
  shelf: string | null;
  isFavorite: boolean;
}

export interface NoteRepository {
  listByUser(userId: string, filters: NoteFilters): Promise<NoteSummary[]>;
  findForUser(userId: string, id: string): Promise<NoteRecord | null>;
  create(userId: string, data: NoteWrite): Promise<NoteRecord>;
  /** Returns null when the note is not the user's, or when expectedVersion no longer matches. */
  update(userId: string, id: string, data: Partial<NoteWrite>, expectedVersion?: number): Promise<NoteRecord | null>;
  delete(userId: string, id: string): Promise<boolean>;
}

interface NoteRow {
  id: string;
  user_id: string;
  title: string;
  content: DocNode;
  content_text: string;
  paper_style: PaperStyle;
  shelf: string | null;
  is_favorite: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}

const toNote = (r: NoteRow): NoteRecord => ({
  id: r.id,
  userId: r.user_id,
  title: r.title,
  content: r.content,
  contentText: r.content_text,
  paperStyle: r.paper_style,
  shelf: r.shelf,
  isFavorite: r.is_favorite,
  version: r.version,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const ALL = 'id, user_id, title, content, content_text, paper_style, shelf, is_favorite, version, created_at, updated_at';

/** Maps our field names to column names. Only these columns can ever be updated. */
const UPDATABLE: Record<keyof NoteWrite, string> = {
  title: 'title',
  content: 'content',
  contentText: 'content_text',
  paperStyle: 'paper_style',
  shelf: 'shelf',
  isFavorite: 'is_favorite',
};

/** Escapes % and _ so a search for "50%" means the text, not a wildcard. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export function createNoteRepository(db: Queryable): NoteRepository {
  return {
    async listByUser(userId, filters) {
      const where = ['user_id = $1'];
      const params: unknown[] = [userId];
      if (filters.search) {
        params.push(`%${escapeLike(filters.search)}%`);
        where.push(`(title ILIKE $${params.length} OR content_text ILIKE $${params.length})`);
      }
      if (filters.favorite !== undefined) {
        params.push(filters.favorite);
        where.push(`is_favorite = $${params.length}`);
      }
      if (filters.shelf) {
        params.push(filters.shelf);
        where.push(`shelf = $${params.length}`);
      }
      const { rows } = await db.query<NoteRow>(
        `SELECT ${ALL} FROM notes WHERE ${where.join(' AND ')} ORDER BY updated_at DESC`,
        params,
      );
      return rows.map((r) => {
        const { content: _c, contentText, ...rest } = toNote(r);
        return { ...rest, preview: contentText.slice(0, 160) };
      });
    },

    async findForUser(userId, id) {
      const { rows } = await db.query<NoteRow>(`SELECT ${ALL} FROM notes WHERE id = $1 AND user_id = $2`, [id, userId]);
      return rows[0] ? toNote(rows[0]) : null;
    },

    async create(userId, d) {
      const { rows } = await db.query<NoteRow>(
        `INSERT INTO notes (user_id, title, content, content_text, paper_style, shelf, is_favorite)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${ALL}`,
        [userId, d.title, JSON.stringify(d.content), d.contentText, d.paperStyle, d.shelf, d.isFavorite],
      );
      return toNote(rows[0]);
    },

    async update(userId, id, data, expectedVersion) {
      const sets: string[] = [];
      const params: unknown[] = [];
      for (const key of Object.keys(UPDATABLE) as (keyof NoteWrite)[]) {
        if (data[key] === undefined) continue;
        params.push(key === 'content' ? JSON.stringify(data[key]) : data[key]);
        sets.push(`${UPDATABLE[key]} = $${params.length}`);
      }
      if (sets.length === 0) return this.findForUser(userId, id);
      params.push(id, userId);
      const where = [`id = $${params.length - 1}`, `user_id = $${params.length}`];
      if (expectedVersion !== undefined) {
        params.push(expectedVersion);
        where.push(`version = $${params.length}`);
      }
      const { rows } = await db.query<NoteRow>(
        `UPDATE notes SET ${sets.join(', ')}, updated_at = now(), version = version + 1
         WHERE ${where.join(' AND ')} RETURNING ${ALL}`,
        params,
      );
      return rows[0] ? toNote(rows[0]) : null;
    },

    async delete(userId, id) {
      const { rowCount } = await db.query('DELETE FROM notes WHERE id = $1 AND user_id = $2', [id, userId]);
      return (rowCount ?? 0) > 0;
    },
  };
}
