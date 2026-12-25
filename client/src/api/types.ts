export type PaperStyle = 'lined' | 'dotted' | 'grid' | 'blank';

/** A TipTap document. TipTap owns the inner shape. */
export interface DocJSON {
  type: 'doc';
  content?: Record<string, unknown>[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface NoteSummary {
  id: string;
  title: string;
  preview: string;
  paperStyle: PaperStyle;
  shelf: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Note extends Omit<NoteSummary, 'preview'> {
  content: DocJSON;
  version: number;
  contentText: string;
}

export interface NoteInput {
  title?: string;
  content?: DocJSON;
  paperStyle?: PaperStyle;
  shelf?: string | null;
  isFavorite?: boolean;
  expectedVersion?: number;
}
