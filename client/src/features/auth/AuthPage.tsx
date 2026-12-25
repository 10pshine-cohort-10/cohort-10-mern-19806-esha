import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { Illustration } from '../../components/Illustration';
import { ApiError } from '../../api/http';
import { useAuth } from './AuthContext';
import deskShelf from '../../assets/illustrations/desk-shelf.svg?raw';

type Mode = 'login' | 'signup';
type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>;

/** A simple email check without a regular expression: one @, no spaces, and a dot inside the domain. */
export function looksLikeEmail(value: string): boolean {
  const at = value.indexOf('@');
  if (at < 1 || at !== value.lastIndexOf('@') || /\s/.test(value)) return false;
  const domain = value.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}

/** Checks the form in the browser first, so people get instant, friendly feedback. */
export function validateAuthForm(mode: Mode, v: { name: string; email: string; password: string }): Errors {
  const errors: Errors = {};
  if (mode === 'signup' && !v.name.trim()) errors.name = 'Please tell us your name';
  if (!looksLikeEmail(v.email.trim())) errors.email = 'Enter a valid email address';
  if (mode === 'login') {
    if (!v.password) errors.password = 'Enter your password';
  } else if (v.password.length < 8) {
    errors.password = 'Use at least 8 characters';
  } else if (!/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) {
    errors.password = 'Use at least one letter and one number';
  }
  return errors;
}

export function AuthPage({ mode }: Readonly<{ mode: Mode }>) {
  const { user, login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';
  const from = (location.state as { from?: string } | null)?.from ?? '/shelf';

  if (user) return <Navigate to={from} replace />;

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validateAuthForm(mode, values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      if (isSignup) await signup(values.name.trim(), values.email.trim(), values.password);
      else await login(values.email.trim(), values.password);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : 'Something went wrong. Please try again' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth-side">
        <Logo onDark />
        <div>
          <p className="auth-quote">“Fill your paper with the breathings of your heart.”</p>
          <p className="auth-quote-by">William Wordsworth</p>
        </div>
        <Illustration svg={deskShelf} className="auth-art" />
      </aside>

      <main className="auth-main">
        <form className="auth-form" onSubmit={onSubmit} noValidate aria-describedby={errors.form ? 'form-error' : undefined}>
          <div>
            <h1 className="auth-title">{isSignup ? 'Start your notebook.' : 'Welcome back.'}</h1>
            <p className="auth-sub">{isSignup ? 'Create an account to keep your notes in one place.' : 'Log in to open your notebook.'}</p>
          </div>

          {errors.form ? <p id="form-error" className="alert" role="alert">{errors.form}</p> : null}

          {isSignup ? (
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" className="input" autoComplete="name" value={values.name} onChange={set('name')}
                aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
              {errors.name ? <p id="name-error" className="field-error">{errors.name}</p> : null}
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" className="input" autoComplete="email" placeholder="you@example.com"
              value={values.email} onChange={set('email')} aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined} />
            {errors.email ? <p id="email-error" className="field-error">{errors.email}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className="input" placeholder={isSignup ? 'At least 8 characters, with a number' : 'Your password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'} value={values.password} onChange={set('password')}
              aria-invalid={!!errors.password} aria-describedby={errors.password ? 'password-error' : undefined} />
            {errors.password ? <p id="password-error" className="field-error">{errors.password}</p> : null}
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
            {busy ? 'One moment…' : isSignup ? 'Create account' : 'Log in'}
          </button>

          <p className="auth-switch">
            {isSignup ? 'Already have an account? ' : 'New to margin? '}
            <Link to={isSignup ? '/login' : '/signup'} state={location.state}>{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
          <p className="auth-note hand">your notes stay private to you</p>
        </form>
      </main>
    </div>
  );
}
