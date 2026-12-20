import { friendlyDate, greeting } from '../lib/format';
import { TEMPLATES } from '../lib/templates';
import { buildQuery } from '../api/notes';
import { shelvesOf } from '../features/notes/Sidebar';
import type { NoteSummary } from '../api/types';

describe('format helpers', () => {
  const now = new Date(2026, 11, 20, 9, 0);
  it('says Today, Yesterday or a short date', () => {
    expect(friendlyDate(new Date(2026, 11, 20, 8).toISOString(), now)).toBe('Today');
    expect(friendlyDate(new Date(2026, 11, 19, 23).toISOString(), now)).toBe('Yesterday');
    expect(friendlyDate(new Date(2026, 11, 2).toISOString(), now)).toBe('2 Dec');
    expect(friendlyDate(new Date(2025, 0, 5).toISOString(), now)).toMatch(/2025/);
  });
  it('greets by time of day', () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe('good morning');
    expect(greeting(new Date(2026, 0, 1, 14))).toBe('good afternoon');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('good evening');
  });
});

describe('templates', () => {
  it('are all valid TipTap documents with a known paper', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(4);
    for (const t of TEMPLATES) {
      expect(t.content.type).toBe('doc');
      expect(['lined', 'dotted', 'grid', 'blank']).toContain(t.paperStyle);
    }
  });
});

describe('buildQuery', () => {
  it('only sends filters that are set', () => {
    expect(buildQuery({})).toBe('');
    expect(buildQuery({ search: '  ' })).toBe('');
    expect(buildQuery({ search: 'milk & eggs', favorite: true, shelf: 'Home' })).toBe('?search=milk+%26+eggs&favorite=true&shelf=Home');
  });
});

describe('shelvesOf', () => {
  it('lists each shelf once, sorted', () => {
    const n = (shelf: string | null) => ({ shelf } as NoteSummary);
    expect(shelvesOf([n('Travel'), n(null), n('Home'), n('Travel')])).toEqual(['Home', 'Travel']);
  });
});
