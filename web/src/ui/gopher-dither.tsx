import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { parseGIF, decompressFrames } from 'gifuct-js';

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function GopherDither() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const playing = useRef(!reduced);
  const updatePlayback = useRef(() => {});
  useEffect(() => { playing.current = !paused && !reduced; updatePlayback.current(); }, [paused, reduced]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    change(); media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const context = target.getContext('2d');
    if (!context) { setFailed(true); return; }
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = true;
    let resume = () => {};
    const stop = () => clearTimeout(timer);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; stop(); resume(); });
    observer.observe(target);
    const visibility = () => { stop(); resume(); };
    document.addEventListener('visibilitychange', visibility);
    async function load() {
      try {
        const response = await fetch('/landing/gopher-dance.gif', { signal: abort.signal });
        if (!response.ok) throw new Error('Gopher asset unavailable');
        const gif = parseGIF(await response.arrayBuffer());
        if (abort.signal.aborted) return;
        const frames = decompressFrames(gif, true);
        const composite = document.createElement('canvas');
        composite.width = gif.lsd.width; composite.height = gif.lsd.height;
        target!.width = gif.lsd.width; target!.height = gif.lsd.height;
        const ctx = composite.getContext('2d')!;
        const patch = document.createElement('canvas');
        const patchContext = patch.getContext('2d')!;
        let index = 0;
        let restore: ImageData | undefined;
        function draw() {
          if (abort.signal.aborted) return;
          const previous = frames[(index + frames.length - 1) % frames.length];
          if (index === 0) ctx.clearRect(0, 0, composite.width, composite.height);
          else if (previous.disposalType === 2) ctx.clearRect(previous.dims.left, previous.dims.top, previous.dims.width, previous.dims.height);
          else if (previous.disposalType === 3 && restore) ctx.putImageData(restore, 0, 0);
          const frame = frames[index];
          restore = frame.disposalType === 3 ? ctx.getImageData(0, 0, composite.width, composite.height) : undefined;
          patch.width = frame.dims.width; patch.height = frame.dims.height;
          const pixels = patchContext.createImageData(patch.width, patch.height);
          pixels.data.set(frame.patch); patchContext.putImageData(pixels, 0, 0);
          ctx.drawImage(patch, frame.dims.left, frame.dims.top);
          const output = ctx.getImageData(0, 0, composite.width, composite.height);
          for (let y = 0; y < output.height; y++) for (let x = 0; x < output.width; x++) {
            const offset = (y * output.width + x) * 4;
            const alpha = output.data[offset + 3] / 255;
            const luminance = (output.data[offset] * .2126 + output.data[offset + 1] * .7152 + output.data[offset + 2] * .0722) * alpha + 255 * (1 - alpha);
            const ink = luminance / 255 < (bayer[(y % 4) * 4 + x % 4] + .5) / 16;
            output.data[offset] = output.data[offset + 1] = output.data[offset + 2] = ink ? 35 : 250;
            output.data[offset + 3] = 255;
          }
          context!.putImageData(output, 0, 0);
          index = (index + 1) % frames.length;
          if (playing.current && visible && !document.hidden) timer = setTimeout(draw, Math.max(100, frame.delay * 3));
        }
        resume = () => { if (playing.current && visible && !document.hidden) draw(); };
        updatePlayback.current = () => { stop(); resume(); };
        draw();
      } catch (error) { if (!abort.signal.aborted) setFailed(true); }
    }
    void load();
    return () => { abort.abort(); stop(); updatePlayback.current = () => {}; observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  return <><div className="gopher-stage">{failed ? <p>Gopher illustration unavailable.</p> : <canvas ref={canvas} aria-label="Dancing Go gopher, rendered in monochrome dithering" role="img"/>}</div><div className="gopher-caption"><span>Goroutines have moves.</span><button type="button" disabled={reduced || failed} onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play gopher animation' : 'Pause gopher animation'}>{paused || reduced ? <Play size={14}/> : <Pause size={14}/>} {reduced ? 'Still mode' : paused ? 'Play' : 'Pause'}</button></div></>;
}
