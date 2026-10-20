import React, { lazy, Suspense, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { Waitlist } from '../../waitlist/waitlist';
import { Landing, PolicyPage } from './landing';
import './style.css';

const landingSections: Record<string, string> = {
  '/inside': 'inside',
  '/local': 'local',
  '/footer': 'footer',
};
const Workspace = lazy(() => import('./workspace'));
function NavigationScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const pointer = () => {
      document.documentElement.dataset.motionInput = 'pointer';
    };
    const keyboard = () => {
      document.documentElement.dataset.motionInput = 'keyboard';
    };
    document.addEventListener('pointerdown', pointer, true);
    document.addEventListener('keydown', keyboard, true);
    return () => {
      document.removeEventListener('pointerdown', pointer, true);
      document.removeEventListener('keydown', keyboard, true);
    };
  }, []);
  useEffect(() => {
    const section = landingSections[pathname] ?? hash.slice(1);
    if (section) document.getElementById(section)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
function Home() {
  const { hash } = useLocation();
  const legacyPath =
    hash === '#lab'
      ? '/lab'
      : Object.keys(landingSections).find((path) => landingSections[path] === hash.slice(1));
  return legacyPath ? <Navigate to={legacyPath} replace /> : <Landing />;
}
function AppRoutes() {
  return (
    <>
      <NavigationScroll />
      <Suspense
        fallback={
          <p role="status" style={{ padding: 32 }}>
            Opening the laboratory…
          </p>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              import.meta.env.VITE_HOMEPAGE === 'landing' ? (
                <Home />
              ) : (
                <Waitlist endpoint={import.meta.env.VITE_WAITLIST_ENDPOINT} />
              )
            }
          />
          {Object.keys(landingSections).map((path) => (
            <Route key={path} path={path} element={<Home />} />
          ))}
          <Route
            path="/wt"
            element={<Waitlist endpoint={import.meta.env.VITE_WAITLIST_ENDPOINT} />}
          />
          <Route path="/terms" element={<PolicyPage kind="terms" />} />
          <Route path="/data-policy" element={<PolicyPage kind="data-policy" />} />
          <Route path="/lab/:view?" element={<Workspace />} />
          <Route
            path="*"
            element={
              <main style={{ padding: 32 }}>
                <h1>Page not found</h1>
                <Link to="/">Return home</Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
}
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </React.StrictMode>,
);
