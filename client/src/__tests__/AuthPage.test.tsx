import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { AuthPage, validateAuthForm } from '../features/auth/AuthPage';
import { mockFetch } from './setup/mockFetch';

const user = { id: 'u1', name: 'Esha', email: 'esha@margin.app', createdAt: '2026-12-20T00:00:00Z' };

function renderAt(path: '/login' | '/signup') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/shelf" element={<p>Bookshelf page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('validateAuthForm', () => {
  it('needs a name, a real email and a strong password to sign up', () => {
    expect(validateAuthForm('signup', { name: '', email: 'x', password: 'short' })).toEqual({
      name: 'Please tell us your name', email: 'Enter a valid email address', password: 'Use at least 8 characters',
    });
    expect(validateAuthForm('signup', { name: 'E', email: 'e@x.com', password: 'lettersonly' }).password).toMatch(/number/);
    expect(validateAuthForm('signup', { name: 'E', email: 'e@x.com', password: 'notes2026' })).toEqual({});
  });
  it('only needs an email and a password to log in', () => {
    expect(validateAuthForm('login', { name: '', email: 'e@x.com', password: '' })).toEqual({ password: 'Enter your password' });
  });
});

describe('AuthPage', () => {
  it('shows field errors without calling the server', async () => {
    const fetchMock = mockFetch(() => ({ status: 401, body: { error: { code: 'UNAUTHORIZED', message: 'x' } } }));
    renderAt('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('/auth/login'))).toHaveLength(0);
  });

  it('shows the server message when the login is wrong', async () => {
    mockFetch((url) => url.endsWith('/auth/me')
      ? { status: 401, body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } } }
      : { status: 401, body: { error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' } } });
    renderAt('/login');
    await userEvent.type(await screen.findByLabelText('Email'), 'esha@margin.app');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong1234');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
  });

  it('signs up and moves on to the bookshelf', async () => {
    const fetchMock = mockFetch((url) => url.endsWith('/auth/me')
      ? { status: 401, body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } } }
      : { status: 201, body: { user } });
    renderAt('/signup');
    await userEvent.type(await screen.findByLabelText('Name'), 'Esha');
    await userEvent.type(screen.getByLabelText('Email'), 'esha@margin.app');
    await userEvent.type(screen.getByLabelText('Password'), 'notes2026');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Bookshelf page')).toBeInTheDocument();
    const signupCall = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/auth/signup'));
    expect(JSON.parse(String(signupCall?.[1]?.body))).toEqual({ name: 'Esha', email: 'esha@margin.app', password: 'notes2026' });
  });
});

describe('looksLikeEmail', () => {
  it('accepts normal emails and rejects broken ones', () => {
    const { looksLikeEmail } = jest.requireActual('../features/auth/AuthPage');
    expect(looksLikeEmail('esha@margin.app')).toBe(true);
    for (const bad of ['', 'esha', '@margin.app', 'esha@', 'esha@margin', 'esha@margin.', 'a@b@c.com', 'es ha@margin.app']) {
      expect(looksLikeEmail(bad)).toBe(false);
    }
  });
});
