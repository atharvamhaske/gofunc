import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router';
import { Waitlist } from './waitlist';
import '../web/src/style.css';
import '../web/src/landing.css';
import './waitlist.css';

function StandaloneWaitlist() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (pathname !== '/' && pathname !== '/index.html') window.location.assign(`https://gofunc.xyz${pathname}${search}${hash}`);
  }, [pathname, search, hash]);
  return <Waitlist endpoint={import.meta.env.VITE_WAITLIST_ENDPOINT}/>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><StandaloneWaitlist/></BrowserRouter></StrictMode>,
);
