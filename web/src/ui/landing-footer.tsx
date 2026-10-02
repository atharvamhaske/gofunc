import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { decompressFrames, parseGIF, type ParsedFrame } from 'gifuct-js';

const repository = 'https://github.com/atharvamhaske/gofunc';
export function LandingFooter() {
  const footer = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frameIndex = useRef(0);
  const [frames, setFrames] = useState<ParsedFrame[]>([]);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  const running = visible && !hidden && !paused && !reduced && frames.length > 0;
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduced(media.matches);
    const visibility = () => setHidden(document.hidden);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (footer.current) observer.observe(footer.current);
    media.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    const abort = new AbortController();
    void fetch('/landing/gopher-run.gif', { signal: abort.signal }).then(async response => {
      if (!response.ok) throw new Error('Running gopher unavailable');
      const decoded = decompressFrames(parseGIF(await response.arrayBuffer()), true);
      if (!abort.signal.aborted) setFrames(decoded);
    }).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => { abort.abort(); observer.disconnect(); media.removeEventListener('change', motion); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (!frames.length || !canvas.current) return;
    const context = canvas.current.getContext('2d');
    if (!context) { setFailed(true); return; }
    const accent = getComputedStyle(canvas.current).getPropertyValue('--landing-accent-rgb').split(',').map(Number);
    let timer: ReturnType<typeof setTimeout>;
    function draw() {
      const frame = frames[frameIndex.current];
      const pixels = context!.createImageData(frame.dims.width, frame.dims.height);
      pixels.data.set(frame.patch);
      for (let i = 0; i < pixels.data.length; i += 4) {
        if (pixels.data[i] === pixels.data[i + 1] && pixels.data[i + 1] === pixels.data[i + 2]) continue;
        const color = pixels.data[i + 2] > pixels.data[i] ? accent : [35, 35, 35];
        pixels.data.set(color, i);
      }
      context!.putImageData(pixels, 0, 0);
      if (running) {
        frameIndex.current = (frameIndex.current + 1) % frames.length;
        timer = setTimeout(draw, frame.delay);
      }
    }
    draw();
    return () => clearTimeout(timer);
  }, [frames, running]);
  return <footer id="footer" ref={footer} className="landing-footer" data-running={running}>
    <div className="footer-top"><div><p className="footer-invitation">Stay curious.<br/>See what runs underneath.</p><p className="footer-description">A small laboratory for big Go questions.</p></div><nav aria-label="Footer navigation"><div><span>Explore</span><Link to="/lab">Laboratory</Link><Link to="/lab/challenges">Challenges</Link><Link to="/lab/tools">Runtime tools</Link></div><div><span>Build</span><Link to="/#local">Run locally</Link><a href={`${repository}/blob/main/docs/RUNBOOK.md`}>Runbook <ArrowUpRight size={13}/></a><a href={repository}>GitHub <ArrowUpRight size={13}/></a></div></nav></div>
    <div className="footer-track" aria-hidden="true"><div className="footer-runner"><canvas ref={canvas} width="12" height="14"/></div></div>
    <div className="footer-wordmark">gofunc<span>.xyz</span></div>
    <div className="footer-bottom"><div className="footer-maker"><span>Made by <a href="https://github.com/atharvamhaske">Atharva Mhaske</a></span><span className="footer-note">© {new Date().getFullYear()} Atharva Mhaske</span></div><a href="https://github.com/egonelbre/gophers">Gophers by Egon Elbre · CC0</a><button className="footer-motion" type="button" disabled={reduced || failed} onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play footer gopher' : 'Pause footer gopher'}>{paused || reduced ? <Play size={14}/> : <Pause size={14}/>} {failed ? 'Animation unavailable' : reduced ? 'Still mode' : paused ? 'Play gopher' : 'Pause gopher'}</button></div>
  </footer>;
}
