import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { KineticScene } from './kinetic-scene';
import './waitlist.css';

const updates = 'https://x.com/atharvaxdevs';

export function Waitlist({ endpoint }: { endpoint?: string }) {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => { media.removeEventListener('change', change); request.current?.abort(); };
  }, []);

  useEffect(() => {
    const title = heading.current;
    const letters = Array.from(heading.current?.querySelectorAll<HTMLElement>('[data-letter]') ?? []);
    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    let animations: Animation[] = [];
    let frame = 0;
    const paint = () => {
      frame = 0;
      const bounds = page.current?.getBoundingClientRect();
      const progress = reduced || !bounds ? 0 : Math.min(1, Math.max(0, -bounds.top / Math.max(1, bounds.height - window.innerHeight)));
      letters.forEach((letter, index) => {
        const offset = Math.sin(index * .65) * progress;
        letter.style.transform = `translateY(${offset * 28}px) rotate(${offset * 5}deg)`;
      });
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const wave = (event: PointerEvent) => {
      if (reduced || event.pointerType !== 'mouse' || !hover.matches) return;
      animations.forEach(animation => animation.cancel());
      animations = letters.map((letter, index) => letter.firstElementChild!.animate([
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: 'translateY(-8px) rotate(-2deg)', offset: .4 },
        { transform: 'translateY(0) rotate(0deg)' },
      ], { duration: 480, delay: index * 30, easing: 'cubic-bezier(.23,1,.32,1)' }));
    };
    paint();
    if (!reduced) window.addEventListener('scroll', scroll, { passive: true });
    title?.addEventListener('pointerenter', wave);
    return () => { cancelAnimationFrame(frame); animations.forEach(animation => animation.cancel()); window.removeEventListener('scroll', scroll); title?.removeEventListener('pointerenter', wave); };
  }, [reduced]);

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

  return <main ref={page} className="landing-page waitlist-page" data-still={reduced}>
    <a className="waitlist-skip" href="#waitlist">Skip to launch updates</a>
    <section className="waitlist-hero" aria-labelledby="coming-soon">
      <KineticScene still={reduced}/>
      <div className="waitlist-content">
        <h1 ref={heading} id="coming-soon" aria-label="Coming soon.">{['Coming', 'soon.'].map((word, row) => <span className="waitlist-title-line" aria-hidden="true" key={word}>{Array.from(word).map((letter, index) => <span data-letter key={index}><span style={{ '--letter-delay': `${(row * 6 + index) * 35}ms` } as CSSProperties}>{letter}</span></span>)}</span>)}</h1>
        <div id="waitlist" className="waitlist-invitation">
          <h2>Be first in when the lab opens.</h2>
          {endpoint ? <form className="waitlist-form" onSubmit={join} aria-busy={status === 'sending'}>
            <label className="waitlist-sr-only" htmlFor="waitlist-email">Email address</label>
            <div className="waitlist-input-row"><input id="waitlist-email" type="email" name="email" autoComplete="email" placeholder="Your email address" required maxLength={254} disabled={status === 'sending' || status === 'success'} aria-describedby="waitlist-status"/><button type="submit" disabled={status === 'sending' || status === 'success'}>{status === 'success' ? <>You’re on the list <Check size={16}/></> : status === 'sending' ? 'Joining…' : <>Keep me in the loop <ArrowUpRight size={16}/></>}</button></div>
            <p id="waitlist-status" className="waitlist-fineprint" role="status">{status === 'success' ? 'You’re in. We’ll email you when the lab opens.' : status === 'error' ? 'Couldn’t join just yet. Please try again.' : 'Just the opening bell. No noise.'}</p>
          </form> : <div className="waitlist-updates"><a className="waitlist-cta" href={updates}>Follow the opening <ArrowUpRight size={17}/></a><p className="waitlist-fineprint">Follow @atharvaxdevs for the first look.</p></div>}
        </div>
      </div>
    </section>
  </main>;
}
