import { useEffect, useRef, useState } from 'react';
import { decompressFrames, parseGIF, type ParsedFrame } from 'gifuct-js';

export function KineticScene({ still }: { still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const left = useRef<HTMLCanvasElement>(null);
  const right = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const [frames, setFrames] = useState<ParsedFrame[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    void fetch('/landing/gopher-run.gif', { signal: abort.signal }).then(async response => {
      if (!response.ok) throw new Error('Gopher animation unavailable');
      const decoded = decompressFrames(parseGIF(await response.arrayBuffer()), true);
      if (!decoded.length) throw new Error('Gopher animation is empty');
      if (!abort.signal.aborted) setFrames(decoded);
    }).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, []);

  useEffect(() => {
    const target = canvas.current;
    const context = target?.getContext('2d');
    const surface = target?.closest<HTMLElement>('.waitlist-hero');
    const gophers = [left.current?.getContext('2d'), right.current?.getContext('2d')];
    if (!target || !context || gophers.some(gopher => !gopher)) { setFailed(true); return; }
    const ink = getComputedStyle(target).getPropertyValue('--landing-ink').trim();
    const paper = getComputedStyle(target).getPropertyValue('--landing-paper').trim();
    const glyphs = ' .:+*=<>GO{}#';
    const sprites = frames.map(frame => {
      const image = new ImageData(new Uint8ClampedArray(frame.patch), frame.dims.width, frame.dims.height);
      for (let index = 0; index < image.data.length; index += 4) {
        if (!image.data[index + 3]) continue;
        const isEye = image.data[index] < 40 && image.data[index + 1] < 40;
        const value = isEye ? 35 : 255;
        image.data[index] = value; image.data[index + 1] = value; image.data[index + 2] = value;
      }
      return image;
    });
    let width = 0;
    let height = 0;
    let visible = false;
    let animation = 0;
    let previous = 0;
    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    const pointer = { x: 0, y: 0, toX: 0, toY: 0, strength: 0, active: false };

    function move(event: PointerEvent) {
      if (still || event.pointerType !== 'mouse' || !hover.matches) return;
      const bounds = target!.getBoundingClientRect();
      pointer.toX = event.clientX - bounds.left;
      pointer.toY = event.clientY - bounds.top;
      if (!pointer.active) { pointer.x = pointer.toX; pointer.y = pointer.toY; }
      pointer.active = true;
    }
    function leave() { pointer.active = false; }

    function draw() {
      if (!width || !height) return;
      const ctx = context!;
      ctx.clearRect(0, 0, width, height);
      const cell = width < 500 ? 12 : 14;
      ctx.font = `10px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = paper || '#fff';
      const scroll = still ? 0 : Math.max(0, -target!.getBoundingClientRect().top) * .08;
      const reach = Math.min(width * .35, 220);
      for (let y = 0; y < height + cell; y += cell) {
        for (let x = 0; x < width; x += cell) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.hypot(dx, dy);
          const influence = Math.max(0, 1 - distance / reach) ** 2 * pointer.strength;
          const ripple = Math.sin(distance * .035 - time.current * 4) * influence;
          const nx = (x - width * .5 + dx * influence * .25) / width;
          const ny = (y - height * .37 + scroll + dy * influence * .25) / height;
          const radius = Math.hypot(nx * 1.05, ny * .8);
          const angle = Math.atan2(ny, nx);
          const wave = Math.sin(radius * 40 - time.current * .45 + Math.sin(angle * 3 + time.current * .16) * 2.6 + ripple * 3);
          const density = (wave + 1) * .5;
          const clearance = Math.min(1, Math.max(0, (Math.abs(nx) - .15) * 4 + (Math.abs(ny) - .22) * 2) + influence * .28);
          if (density < .22 || clearance < .03) continue;
          ctx.globalAlpha = Math.min(1, density * clearance * (.6 + influence * .8));
          const index = Math.min(glyphs.length - 1, Math.floor(density * (glyphs.length - 1)));
          ctx.fillText(glyphs[index], x + ripple * 12, y + ripple * 8);
        }
      }
      ctx.globalAlpha = 1;
      if (sprites.length) {
        gophers.forEach((gopher, index) => {
          const frame = Math.floor(time.current * 5 + index * 3) % sprites.length;
          gopher!.clearRect(0, 0, 12, 14);
          gopher!.putImageData(sprites[frame], 0, 0);
        });
      } else {
        gophers.forEach(gopher => {
          gopher!.fillStyle = paper; gopher!.fillRect(2, 3, 8, 10);
          gopher!.fillRect(0, 2, 3, 3); gopher!.fillRect(9, 2, 3, 3);
          gopher!.fillStyle = ink; gopher!.fillRect(4, 5, 1, 2); gopher!.fillRect(8, 5, 1, 2);
        });
      }
    }

    function tick(timestamp: number) {
      if (!previous || timestamp - previous >= 50) {
        const elapsed = previous ? Math.min(timestamp - previous, 100) / 1000 : .05;
        time.current += elapsed;
        const smoothing = 1 - Math.exp(-elapsed * 12);
        pointer.x += (pointer.toX - pointer.x) * smoothing;
        pointer.y += (pointer.toY - pointer.y) * smoothing;
        pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * smoothing;
        previous = timestamp;
        draw();
      }
      animation = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(animation);
      previous = 0;
      draw();
      if (!still && visible && !document.hidden) animation = requestAnimationFrame(tick);
    }
    const visibility = () => { if (document.hidden) leave(); update(); };
    const resize = new ResizeObserver(() => {
      const bounds = target.getBoundingClientRect();
      width = bounds.width; height = bounds.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      target.width = Math.round(width * ratio); target.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      update();
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    resize.observe(target); intersection.observe(target);
    surface?.addEventListener('pointerenter', move);
    surface?.addEventListener('pointermove', move, { passive: true });
    surface?.addEventListener('pointerleave', leave);
    hover.addEventListener('change', leave);
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(animation); resize.disconnect(); intersection.disconnect(); surface?.removeEventListener('pointerenter', move); surface?.removeEventListener('pointermove', move); surface?.removeEventListener('pointerleave', leave); hover.removeEventListener('change', leave); window.removeEventListener('blur', leave); document.removeEventListener('visibilitychange', visibility); };
  }, [frames, still]);

  return <>
    <div className="waitlist-scene" aria-hidden="true"><canvas className="waitlist-ascii" ref={canvas}/><div className="waitlist-gopher waitlist-gopher-left"><canvas ref={left} width="12" height="14"/></div><div className="waitlist-gopher waitlist-gopher-right"><canvas ref={right} width="12" height="14"/></div></div>
    {failed && <p className="waitlist-scene-status" role="status">Gophers are taking a breather. Animation unavailable.</p>}
  </>;
}
