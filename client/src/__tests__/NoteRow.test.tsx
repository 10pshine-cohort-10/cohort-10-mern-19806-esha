import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { NoteRow } from '../features/notes/NoteRow';
import type { NoteSummary } from '../api/types';

const note: NoteSummary = {
  id: 'n1', title: 'Groceries', preview: 'eggs milk', paperStyle: 'dotted', shelf: 'Home',
  isFavorite: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
};

describe('NoteRow', () => {
  it('shows the title, preview, shelf and links to the note', () => {
    render(<MemoryRouter><NoteRow note={note} onToggleFavorite={() => undefined} /></MemoryRouter>);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/notes/n1');
    expect(screen.getByText('Groceries')).toBeInTheDocument();
    expect(screen.getByText('eggs milk')).toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
  });

  it('toggles the favourite star', async () => {
    const onToggle = jest.fn();
    render(<MemoryRouter><NoteRow note={note} onToggleFavorite={onToggle} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Add Groceries to favourites' }));
    expect(onToggle).toHaveBeenCalledWith(note);
  });

  it('says when a page is empty', () => {
    render(<MemoryRouter><NoteRow note={{ ...note, preview: '' }} onToggleFavorite={() => undefined} /></MemoryRouter>);
    expect(screen.getByText('Empty page')).toBeInTheDocument();
  });
});
