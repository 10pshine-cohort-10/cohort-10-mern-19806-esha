import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { RequireAuth } from './features/auth/RequireAuth';
import { AuthPage } from './features/auth/AuthPage';
import { LandingPage } from './features/landing/LandingPage';
import { BookshelfPage } from './features/notes/BookshelfPage';
import { ProfilePage } from './features/profile/ProfilePage';

// The writing studio holds the editor, the biggest part of the app, so it loads only when opened.
const StudioPage = lazy(() => import('./features/studio/StudioPage').then((m) => ({ default: m.StudioPage })));
const studioFallback = <div className="spinner-page">opening the studio…</div>;

const router = createBrowserRouter([
  {
    element: <AuthProvider><Outlet /></AuthProvider>,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <AuthPage mode="login" /> },
      { path: '/signup', element: <AuthPage mode="signup" /> },
      { path: '/shelf', element: <RequireAuth><BookshelfPage /></RequireAuth> },
      { path: '/notes/new', element: <RequireAuth><Suspense fallback={studioFallback}><StudioPage key="new" /></Suspense></RequireAuth> },
      { path: '/notes/:id', element: <RequireAuth><Suspense fallback={studioFallback}><StudioPage /></Suspense></RequireAuth> },
      { path: '/profile', element: <RequireAuth><ProfilePage /></RequireAuth> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
