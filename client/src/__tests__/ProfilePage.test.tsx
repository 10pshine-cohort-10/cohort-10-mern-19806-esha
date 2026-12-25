import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { ProfilePage } from '../features/profile/ProfilePage';
import { mockFetch } from './setup/mockFetch';

const user = { id: 'u1', name: 'Esha', email: 'esha@margin.app', createdAt: '2026-12-20T00:00:00Z' };

describe('ProfilePage', () => {
  it('shows counts as unavailable, not zero, when notes cannot load', async () => {
    mockFetch((url) => (url.endsWith('/auth/me') ? { status: 200, body: { user } } : { status: 503 }));
    render(<MemoryRouter><AuthProvider><ProfilePage /></AuthProvider></MemoryRouter>);
    expect(await screen.findAllByText('Unavailable')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
