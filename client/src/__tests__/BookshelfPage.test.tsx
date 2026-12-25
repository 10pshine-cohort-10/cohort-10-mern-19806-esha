import { render, screen, waitFor } from '@testing-library/react';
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

function renderWith(handler: Parameters<typeof mockFetch>[0]) {
  const fetchMock = mockFetch(handler);
  render(<MemoryRouter><AuthProvider><BookshelfPage /></AuthProvider></MemoryRouter>);
  return fetchMock;
}

describe('BookshelfPage', () => {
  it('puts the star back and explains when saving a favourite fails', async () => {
    renderWith((url, init) => {
      if (url.endsWith('/auth/me')) return { status: 200, body: { user } };
      if (init?.method === 'PUT') return { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side' } } };
      return { status: 200, body: { notes } };
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Add Groceries to favourites' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on our side');
    expect(screen.getByRole('button', { name: 'Add Groceries to favourites' })).toBeInTheDocument();
  });

  it('shows a retry, not an endless loading message, when the shelf cannot load', async () => {
    let fail = true;
    renderWith((url) => {
      if (url.endsWith('/auth/me')) return { status: 200, body: { user } };
      return fail ? { status: 503 } : { status: 200, body: { notes } };
    });
    expect(await screen.findByText('we couldn’t open your shelf')).toBeInTheDocument();
    expect(screen.queryByText('Loading your notes…')).not.toBeInTheDocument();
    expect(screen.queryByText('a fresh, empty shelf')).not.toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('2 notes')).toBeInTheDocument();
  });

  it('locks the star while its change is being saved', async () => {
    let release: () => void = () => undefined;
    const fetchMock = jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const reply = (status: number, body: unknown) => ({ ok: status < 300, status, json: async () => body }) as Response;
      if (url.endsWith('/auth/me')) return Promise.resolve(reply(200, { user }));
      if (init?.method === 'PUT') return new Promise<Response>((r) => { release = () => r(reply(200, { note: notes[1] })); });
      return Promise.resolve(reply(200, { notes }));
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    render(<MemoryRouter><AuthProvider><BookshelfPage /></AuthProvider></MemoryRouter>);
    const star = await screen.findByRole('button', { name: 'Add Groceries to favourites' });
    await userEvent.click(star);
    const pressed = screen.getByRole('button', { name: 'Remove Groceries from favourites' });
    expect(pressed).toBeDisabled();
    release();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Groceries from favourites' })).toBeEnabled());
    expect(fetchMock.mock.calls.filter(([, i]) => i?.method === 'PUT')).toHaveLength(1);
  });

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
