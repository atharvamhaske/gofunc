import { Analytics } from '@vercel/analytics/react';
import React, { lazy, Suspense, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { Landing, PolicyPage } from './landing';
import { pageMeta } from './route-meta';
import './style.css';

const landingSections: Record<string, string> = {
  '/inside': 'inside',
  '/local': 'local',
  '/footer': 'footer',
};
const Workspace = lazy(() => import('./workspace'));
const publicSite = import.meta.env.PROD && window.self === window.top &&
  ['gofunc.xyz', 'www.gofunc.xyz', 'gofunc.vercel.app'].includes(window.location.hostname);

if (publicSite && import.meta.env.VITE_DATABUDDY_CLIENT_ID) {
  const script = document.createElement('script');
  script.src = 'https://cdn.databuddy.cc/databuddy.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.clientId = import.meta.env.VITE_DATABUDDY_CLIENT_ID;
  script.dataset.trackInteractions = 'false';
  document.head.appendChild(script);
}

function NavigationScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const { title, description, url } = pageMeta(pathname);
    document.title = title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    for (const [selector, value] of [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description],
      ['meta[property="og:url"]', url],
    ]) document.querySelector(selector)?.setAttribute('content', value);
  }, [pathname]);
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
      {publicSite && <Analytics />}
      <Suspense
        fallback={
          <p role="status" style={{ padding: 32 }}>
            Opening the laboratory…
          </p>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          {Object.keys(landingSections).map((path) => (
            <Route key={path} path={path} element={<Home />} />
          ))}
          <Route path="/wt" element={<Navigate to="/" replace />} />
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
