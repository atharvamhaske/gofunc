import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowDown, ArrowUpRight, Check, Pause, Play } from 'lucide-react';
import { LandingFooter } from '../web/src/ui/landing-footer';
import { KineticScene } from './kinetic-scene';

const repository = 'https://github.com/atharvamhaske/gofunc';

export function Waitlist({ endpoint }: { endpoint?: string }) {
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hero = useRef<HTMLElement>(null);
  const still = paused || reduced;

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => { media.removeEventListener('change', change); request.current?.abort(); };
  }, []);

  useEffect(() => {
    const letters = Array.from(heading.current?.querySelectorAll<HTMLElement>('[data-letter]') ?? []);
    let frame = 0;
    const paint = () => {
      frame = 0;
      const bounds = hero.current?.getBoundingClientRect();
      const progress = still || !bounds ? 0 : Math.min(1, Math.max(0, -bounds.top / bounds.height));
      letters.forEach((letter, index) => {
        const offset = Math.sin(index * .65) * progress;
        letter.style.transform = `translateY(${offset * 28}px) rotate(${offset * 5}deg)`;
      });
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(paint); };
    paint();
    if (!still) window.addEventListener('scroll', scroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', scroll); };
  }, [still]);

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endpoint || request.current) return;
    const form = event.currentTarget;
    const email = String(new FormData(form).get('email') ?? '').trim();
    if (!email || !form.reportValidity()) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setStatus('sending');
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email }), signal: controller.signal,
      });
      if (!response.ok) throw new Error('Signup was not accepted');
      setStatus('success');
      form.reset();
    } catch { setStatus('error'); }
    finally { clearTimeout(timeout); request.current = null; }
  }

  return <div className="landing-page waitlist-page" data-still={still}>
    <a className="waitlist-skip" href="#waitlist">Skip to launch updates</a>
    <div className="landing-frame">
      <header className="landing-nav">
        <a className="landing-brand" href="https://gofunc.xyz" aria-label="gofunc.xyz home"><img src="/landing/stovepipe-hat.svg" width="28" height="28" alt=""/><span>gofunc<span className="landing-domain">.xyz</span></span></a>
        <nav aria-label="Main navigation"><span className="waitlist-nav-note">A work in progress</span><a className="nav-github" href={repository} aria-label="gofunc on GitHub"><img src="/landing/github.svg" width="24" height="24" alt=""/></a></nav>
      </header>
      <main>
        <section ref={hero} className="waitlist-hero" aria-labelledby="coming-soon">
          <KineticScene still={still}/>
          <div className="waitlist-topline"><span><i aria-hidden="true"/> THE LAB IS WARMING UP</span><button type="button" className="waitlist-motion" disabled={reduced} aria-label={still ? 'Play background animation' : 'Pause background animation'} aria-pressed={still} onClick={() => setPaused(value => !value)}>{still ? <Play size={13}/> : <Pause size={13}/>}<span>{reduced ? 'Still mode' : paused ? 'Play motion' : 'Pause motion'}</span></button></div>
          <div className="waitlist-content">
            <p className="waitlist-eyebrow">A little curiosity. A lot of goroutines.</p>
            <h1 ref={heading} id="coming-soon" aria-label="Coming soon.">{['Coming', 'soon.'].map((word, row) => <span className="waitlist-title-line" aria-hidden="true" key={word}>{Array.from(word).map((letter, index) => <span data-letter key={index}><span style={{ '--letter-delay': `${(row * 6 + index) * 35}ms` } as CSSProperties}>{letter}</span></span>)}</span>)}</h1>
            <div id="waitlist" className="waitlist-invitation">
              <h2>Be first in when the lab opens.</h2>
              <p>A small laboratory for big Go questions.<br/>Something worth getting curious about.</p>
              {endpoint ? <form className="waitlist-form" onSubmit={join} aria-busy={status === 'sending'}>
                <label className="waitlist-sr-only" htmlFor="waitlist-email">Email address</label>
                <div className="waitlist-input-row"><input id="waitlist-email" type="email" name="email" autoComplete="email" placeholder="Your email address" required maxLength={254} disabled={status === 'sending' || status === 'success'} aria-describedby="waitlist-status"/><button type="submit" disabled={status === 'sending' || status === 'success'}>{status === 'success' ? <>You’re on the list <Check size={16}/></> : status === 'sending' ? 'Joining…' : <>Keep me in the loop <ArrowUpRight size={16}/></>}</button></div>
                <p id="waitlist-status" className="waitlist-fineprint" role="status">{status === 'success' ? 'You’re in. We’ll email you when the lab opens.' : status === 'error' ? 'Couldn’t join just yet. Please try again.' : 'Just the opening bell. No noise.'}</p>
              </form> : <div className="waitlist-updates"><a className="waitlist-cta" href={`${repository}/releases`}>Follow the opening <ArrowUpRight size={17}/></a><p className="waitlist-fineprint">Follow our releases for the first look.</p></div>}
            </div>
          </div>
          <div className="waitlist-bottomline"><span>GO CONCURRENCY. MADE VISIBLE.</span><a href="#footer">Stay curious <ArrowDown size={13}/></a></div>
        </section>
        <div className="waitlist-interlude"><span aria-hidden="true">{`go curiosity()`}</span><p>Good things are running underneath.</p><span aria-hidden="true">↓</span></div>
      </main>
      <LandingFooter/>
    </div>
  </div>;
}
