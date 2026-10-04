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
    const word = 'gofunc';
    const dither = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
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
    let scroll = 0;
    let scrollTarget = 0;
    let touchY = 0;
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
    function wheel(event: WheelEvent) {
      if (still || event.ctrlKey) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
      scrollTarget += Math.max(-height, Math.min(height, delta)) / Math.max(1, height);
    }
    function touchStart(event: TouchEvent) { touchY = event.touches[0].clientY; }
    function touchMove(event: TouchEvent) {
      if (still || event.touches.length !== 1) return;
      const nextY = event.touches[0].clientY;
      scrollTarget += (touchY - nextY) / Math.max(1, height);
      touchY = nextY;
    }

    function draw() {
      if (!width || !height) return;
      const ctx = context!;
      ctx.clearRect(0, 0, width, height);
      const cell = width < 600 ? 10 : 16;
      ctx.font = `${cell * .75}px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = paper || '#fff';
      const phase = time.current * .24 + scroll * 1.4;
      const unit = Math.min(width, height);
      const reach = Math.min(width * .35, 220);
      const step = ctx.measureText(word).width + cell * .8;
      const margin = unit * .18;
      for (let row = 0, sy = -margin; sy < height + margin; row++, sy += cell * 1.1) {
        for (let column = 0, sx = -margin; sx < width + margin; column++, sx += step) {
          const nx = (sx - width * .5) / unit;
          const ny = (sy - height * .5) / unit;
          const bendX = Math.sin(ny * 5 + phase) * .09 + Math.cos(nx * 3 + ny * 2 - phase * .7) * .04;
          const bendY = Math.sin(nx * 4 - phase * .8) * .08 + Math.cos(ny * 4 + nx * 2 + phase * .5) * .035;
          const x = sx + bendX * unit;
          const y = sy + bendY * unit;
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          const influence = Math.max(0, 1 - distance / reach) ** 2 * pointer.strength;
          const ripple = Math.sin(distance * .025 - phase * 2) * influence;
          const u = nx + .32 * Math.sin(ny * 3 + phase * .4);
          const v = ny + .28 * Math.cos(nx * 3 - phase * .3);
          const field = Math.sin(u * 3.5 + phase * .5) + Math.cos(v * 4 - phase * .4) + .5 * Math.sin((u + v) * 4.5);
          const density = .5 + .5 * Math.sin(field * 3.2 + phase * .6 + ripple);
          const threshold = (dither[(row % 4) * 4 + column % 4] + .5) / 16;
          const coverage = Math.min(1, Math.max(0, (density - threshold) * 5 + .5));
          if (coverage < .02) continue;
          const center = Math.hypot((x / width - .5) * 1.8, (y / height - .5) * 1.5);
          const edge = Math.min(1, Math.max(0, (center - .3) / .45));
          const clearance = .035 + .965 * edge * edge * (3 - 2 * edge);
          ctx.globalAlpha = coverage * clearance * .85;
          ctx.save();
          ctx.translate(x + ripple * 10, y + ripple * 7);
          ctx.rotate(Math.atan(.32 * Math.cos(nx * 4 - phase * .8) - .07 * Math.sin(ny * 4 + nx * 2 + phase * .5)));
          ctx.fillText(word, 0, 0);
          ctx.restore();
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
      if (!previous || timestamp - previous >= 33) {
        const elapsed = previous ? Math.min(timestamp - previous, 100) / 1000 : .05;
        time.current += elapsed;
        scroll += (scrollTarget - scroll) * (1 - Math.exp(-elapsed * 2));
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
    surface?.addEventListener('wheel', wheel, { passive: true });
    surface?.addEventListener('touchstart', touchStart, { passive: true });
    surface?.addEventListener('touchmove', touchMove, { passive: true });
    surface?.addEventListener('pointerenter', move);
    surface?.addEventListener('pointermove', move, { passive: true });
    surface?.addEventListener('pointerleave', leave);
    hover.addEventListener('change', leave);
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(animation); resize.disconnect(); intersection.disconnect(); surface?.removeEventListener('wheel', wheel); surface?.removeEventListener('touchstart', touchStart); surface?.removeEventListener('touchmove', touchMove); surface?.removeEventListener('pointerenter', move); surface?.removeEventListener('pointermove', move); surface?.removeEventListener('pointerleave', leave); hover.removeEventListener('change', leave); window.removeEventListener('blur', leave); document.removeEventListener('visibilitychange', visibility); };
  }, [frames, still]);

  return <>
    <div className="waitlist-scene" aria-hidden="true"><canvas className="waitlist-ascii" ref={canvas}/><div className="waitlist-gopher waitlist-gopher-left"><canvas ref={left} width="12" height="14"/></div><div className="waitlist-gopher waitlist-gopher-right"><canvas ref={right} width="12" height="14"/></div></div>
    {failed && <p className="waitlist-scene-status" role="status">Gophers are taking a breather. Animation unavailable.</p>}
  </>;
}
