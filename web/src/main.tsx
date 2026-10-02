import React, { lazy, Suspense, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { Landing } from './landing';
import './style.css';
const Workspace = lazy(() => import('./workspace'));
function NavigationScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
function Home() {
  const { hash } = useLocation();
  return hash === '#lab' ? <Navigate to="/lab" replace/> : <Landing/>;
}
function AppRoutes() {
  return <><NavigationScroll/><Suspense fallback={<p role="status" style={{padding:32}}>Opening the laboratory…</p>}><Routes><Route path="/" element={<Home/>}/><Route path="/lab/:view?" element={<Workspace/>}/><Route path="*" element={<main style={{padding:32}}><h1>Page not found</h1><Link to="/">Return home</Link></main>}/></Routes></Suspense></>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><AppRoutes/></BrowserRouter></React.StrictMode>);
