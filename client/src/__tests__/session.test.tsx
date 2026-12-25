import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { RequireAuth } from '../features/auth/RequireAuth';
import { Sidebar } from '../features/notes/Sidebar';
import { request, setUnauthorizedHandler } from '../api/http';
import { mockFetch } from './setup/mockFetch';

const user = { id: 'u1', name: 'Esha', email: 'esha@margin.app', createdAt: '2026-12-20T00:00:00Z' };
const unauthorized = { status: 401, body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } } };

function LoginSpy() {
  const location = useLocation();
  return <p>login page, back to {(location.state as { from?: string } | null)?.from}</p>;
}

describe('session handling', () => {
  afterEach(() => setUnauthorizedHandler(null));

  it('tells the app when a protected request comes back 401, but not for login itself', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    mockFetch(() => unauthorized);
    await request('GET', '/notes').catch(() => undefined);
    expect(handler).toHaveBeenCalledTimes(1);
    await request('POST', '/auth/login', {}).catch(() => undefined);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('keeps the full address, filters included, when sending someone to log in', async () => {
    mockFetch(() => unauthorized);
    render(
      <MemoryRouter initialEntries={['/shelf?shelf=Work#top']}>
        <AuthProvider>
          <Routes>
            <Route path="/shelf" element={<RequireAuth><p>shelf</p></RequireAuth>} />
            <Route path="/login" element={<LoginSpy />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('login page, back to /shelf?shelf=Work#top')).toBeInTheDocument();
  });

  it('shows a retry instead of the login page when the server cannot be reached', async () => {
    let up = false;
    mockFetch(() => (up ? { status: 200, body: { user } } : { status: 503 }));
    render(
      <MemoryRouter initialEntries={['/shelf']}>
        <AuthProvider>
          <Routes>
            <Route path="/shelf" element={<RequireAuth><p>shelf</p></RequireAuth>} />
            <Route path="/login" element={<p>login page</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('we couldn’t reach your notebook')).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
    up = true;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('shelf')).toBeInTheDocument();
  });

  it('says so when logging out fails, and stays logged in', async () => {
    mockFetch((url) => (url.endsWith('/auth/me') ? { status: 200, body: { user } } : { status: 503 }));
    render(<MemoryRouter><AuthProvider><Sidebar allNotes={[]} /></AuthProvider></MemoryRouter>);
    await screen.findByText('Esha');
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not log out');
    expect(screen.getByText('Esha')).toBeInTheDocument();
  });
});
