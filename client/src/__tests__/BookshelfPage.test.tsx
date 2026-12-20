import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { BookshelfPage } from '../features/notes/BookshelfPage';
import { mockFetch } from './setup/mockFetch';
import type { NoteSummary } from '../api/types';

const user = { id: 'u1', name: 'Esha Ashfaq', email: 'esha@margin.app', createdAt: '2026-12-20T00:00:00Z' };
const now = new Date().toISOString();
const notes: NoteSummary[] = [
  { id: 'a', title: 'Lisbon to Porto', preview: 'Passport', paperStyle: 'grid', shelf: 'Travel', isFavorite: true, createdAt: now, updatedAt: now },
  { id: 'b', title: 'Groceries', preview: 'eggs', paperStyle: 'dotted', shelf: 'Home', isFavorite: false, createdAt: now, updatedAt: now },
];

function renderShelf(list: NoteSummary[]) {
  const fetchMock = mockFetch((url, init) => {
    if (url.endsWith('/auth/me')) return { status: 200, body: { user } };
    if (init?.method === 'PUT') return { status: 200, body: { note: { ...list[1], isFavorite: true } } };
    return { status: 200, body: { notes: list } };
  });
  render(<MemoryRouter><AuthProvider><BookshelfPage /></AuthProvider></MemoryRouter>);
  return fetchMock;
}

describe('BookshelfPage', () => {
  it('greets the user and lists their notes with shelves in the sidebar', async () => {
    renderShelf(notes);
    expect(await screen.findByText(/, Esha$/)).toBeInTheDocument();
    expect(await screen.findAllByText('Lisbon to Porto')).not.toHaveLength(0);
    expect(screen.getByText('2 notes')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Shelves' })).toHaveTextContent('Travel');
  });

  it('shows a friendly empty state', async () => {
    renderShelf([]);
    expect(await screen.findByText('a fresh, empty shelf')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Write your first note' })).toHaveAttribute('href', '/notes/new');
  });

  it('saves a favourite when the star is clicked', async () => {
    const fetchMock = renderShelf(notes);
    await userEvent.click(await screen.findByRole('button', { name: 'Add Groceries to favourites' }));
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(put?.[0]).toBe('/api/notes/b');
    expect(JSON.parse(String(put?.[1]?.body))).toEqual({ isFavorite: true });
    expect(await screen.findByRole('button', { name: 'Remove Groceries from favourites' })).toBeInTheDocument();
  });

  it('searches through the API', async () => {
    const fetchMock = renderShelf(notes);
    await userEvent.type(await screen.findByLabelText('Search notes'), 'milk');
    await screen.findByText('Results for “milk”');
    expect(fetchMock.mock.calls.some(([u]) => String(u) === '/api/notes?search=milk')).toBe(true);
  });
});
