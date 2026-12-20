import { request } from './http';
import type { Note, NoteInput, NoteSummary } from './types';

export interface NoteFilters {
  search?: string;
  favorite?: boolean;
  shelf?: string;
}

export function buildQuery(f: NoteFilters): string {
  const params = new URLSearchParams();
  if (f.search?.trim()) params.set('search', f.search.trim());
  if (f.favorite !== undefined) params.set('favorite', String(f.favorite));
  if (f.shelf) params.set('shelf', f.shelf);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const notesApi = {
  list: (f: NoteFilters = {}) => request<{ notes: NoteSummary[] }>('GET', `/notes${buildQuery(f)}`).then((r) => r.notes),
  get: (id: string) => request<{ note: Note }>('GET', `/notes/${id}`).then((r) => r.note),
  create: (input: NoteInput) => request<{ note: Note }>('POST', '/notes', input).then((r) => r.note),
  update: (id: string, input: NoteInput) => request<{ note: Note }>('PUT', `/notes/${id}`, input).then((r) => r.note),
  remove: (id: string) => request<void>('DELETE', `/notes/${id}`),
};
