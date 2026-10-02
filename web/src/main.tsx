import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Landing } from './landing';
import './style.css';
const Workspace = lazy(() => import('./workspace'));
function Router() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const change = () => setHash(location.hash); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  useEffect(() => { if (hash === '#lab' || !hash || hash === '#') window.scrollTo(0, 0); }, [hash]);
  return hash === '#lab' ? <Suspense fallback={<p role="status" style={{padding:32}}>Opening the laboratory…</p>}><Workspace/></Suspense> : <Landing/>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Router/></React.StrictMode>);
