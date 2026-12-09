import { PauseIcon, VolumeOffIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { decompressFrames, parseGIF } from 'gifuct-js';
import { Play } from 'lucide-react';
import { useTheme } from 'next-themes';
import { IconVolumeUpOutline18 as Volume2 } from 'nucleo-ui-essential-outline-18';
import { useEffect, useRef, useState } from 'react';

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function GopherDither() {
  const [sound, setSound] = useState(false);
  const [soundError, setSoundError] = useState('');
  const audio = useRef<AudioContext | null>(null);
  const lastChirp = useRef(0);
  const highlighted = useRef(false);
  const repaint = useRef(() => {});
  useEffect(
    () => () => {
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );
  async function chirp(enabled = sound) {
    if (!enabled || document.hidden || Date.now() - lastChirp.current < 600) return;
    lastChirp.current = Date.now();
    try {
      const context = audio.current ?? new AudioContext();
      audio.current = context;
      await context.resume();
      if (context.state !== 'running') return;
      const start = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(620, start);
      oscillator.frequency.exponentialRampToValueAtTime(1100, start + 0.08);
      oscillator.frequency.exponentialRampToValueAtTime(740, start + 0.19);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.24);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
        if (context.state !== 'closed') void context.suspend();
      };
      setSoundError('');
    } catch {
      setSound(false);
      setSoundError('Audio unavailable in this browser.');
    }
  }
  function highlight(active: boolean) {
    highlighted.current = active;
    repaint.current();
  }
  const canvas = useRef<HTMLCanvasElement>(null);
  const dark = useTheme().resolvedTheme === 'dark';
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const playing = useRef(!reduced);
  const updatePlayback = useRef(() => {});
  useEffect(() => {
    playing.current = !paused && !reduced;
    updatePlayback.current();
  }, [paused, reduced]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    change();
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const accent = getComputedStyle(target)
      .getPropertyValue('--landing-accent-rgb')
      .split(',')
      .map(Number);
    // Dark mode dithers the light pixels instead of the dark ones, so the gopher stays a
    // positive image (white eyes, dark pupils) rather than a photographic negative. The cube
    // thins the mid-tone body so it reads as light as the light-mode version.
    const tone = dark ? 235 : 35;
    const paper = dark ? 17 : 250;
    const backdrop = dark ? 0 : 255;
    // The dark body is dense, so its hover blue is softened toward the surface and skips the
    // white eyes and teeth; that keeps it a tint, like the sparse blue dots in light mode.
    const hover = dark ? accent.map((c) => Math.round(c * 0.6 + paper * 0.4)) : accent;
    const context = target.getContext('2d');
    if (!context) {
      setFailed(true);
      return;
    }
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = true;
    let resume = () => {};
    const stop = () => clearTimeout(timer);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      stop();
      resume();
    });
    observer.observe(target);
    const visibility = () => {
      stop();
      resume();
    };
    document.addEventListener('visibilitychange', visibility);
    async function load() {
      try {
        const response = await fetch('/landing/gopher-dance.gif', { signal: abort.signal });
        if (!response.ok) throw new Error('Gopher asset unavailable');
        const gif = parseGIF(await response.arrayBuffer());
        if (abort.signal.aborted) return;
        const frames = decompressFrames(gif, true);
        const composite = document.createElement('canvas');
        composite.width = gif.lsd.width;
        composite.height = gif.lsd.height;
        target!.width = gif.lsd.width;
        target!.height = gif.lsd.height;
        const ctx = composite.getContext('2d')!;
        const patch = document.createElement('canvas');
        const patchContext = patch.getContext('2d')!;
        let index = 0;
        let restore: ImageData | undefined;
        function draw() {
          if (abort.signal.aborted) return;
          const previous = frames[(index + frames.length - 1) % frames.length];
          if (index === 0) ctx.clearRect(0, 0, composite.width, composite.height);
          else if (previous.disposalType === 2)
            ctx.clearRect(
              previous.dims.left,
              previous.dims.top,
              previous.dims.width,
              previous.dims.height,
            );
          else if (previous.disposalType === 3 && restore) ctx.putImageData(restore, 0, 0);
          const frame = frames[index];
          restore =
            frame.disposalType === 3
              ? ctx.getImageData(0, 0, composite.width, composite.height)
              : undefined;
          patch.width = frame.dims.width;
          patch.height = frame.dims.height;
          const pixels = patchContext.createImageData(patch.width, patch.height);
          pixels.data.set(frame.patch);
          patchContext.putImageData(pixels, 0, 0);
          ctx.drawImage(patch, frame.dims.left, frame.dims.top);
          paint();
          index = (index + 1) % frames.length;
          if (playing.current && visible && !document.hidden)
            timer = setTimeout(draw, Math.max(100, frame.delay * 3));
        }
        function paint() {
          const output = ctx.getImageData(0, 0, composite.width, composite.height);
          for (let y = 0; y < output.height; y++)
            for (let x = 0; x < output.width; x++) {
              const offset = (y * output.width + x) * 4;
              const alpha = output.data[offset + 3] / 255;
              const luminance =
                (output.data[offset] * 0.2126 +
                  output.data[offset + 1] * 0.7152 +
                  output.data[offset + 2] * 0.0722) *
                  alpha +
                backdrop * (1 - alpha);
              const ink =
                (dark ? 1 - (luminance / 255) ** 3 : luminance / 255) <
                (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
              const blue = highlighted.current && luminance > 65 && (!dark || luminance < 230);
              output.data[offset] = ink ? (blue ? hover[0] : tone) : paper;
              output.data[offset + 1] = ink ? (blue ? hover[1] : tone) : paper;
              output.data[offset + 2] = ink ? (blue ? hover[2] : tone) : paper;
              output.data[offset + 3] = 255;
            }
          context!.putImageData(output, 0, 0);
        }
        repaint.current = paint;
        resume = () => {
          if (playing.current && visible && !document.hidden) draw();
        };
        updatePlayback.current = () => {
          stop();
          resume();
        };
        draw();
      } catch (_error) {
        if (!abort.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => {
      abort.abort();
      stop();
      repaint.current = () => {};
      updatePlayback.current = () => {};
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [dark]);
  return (
    <>
      <button
        type="button"
        className="gopher-stage"
        aria-label="Say hello to the gopher"
        disabled={failed}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            highlight(true);
            void chirp();
          }
        }}
        onPointerLeave={() => highlight(false)}
        onFocus={() => highlight(true)}
        onBlur={() => highlight(false)}
        onClick={() => {
          highlight(true);
          void chirp();
        }}
      >
        {failed ? (
          <span>Gopher illustration unavailable.</span>
        ) : (
          <canvas
            ref={canvas}
            aria-label="Dancing Go gopher in dithering, blue on hover"
            role="img"
          />
        )}
      </button>
      <div className="gopher-caption">
        <div className="gopher-controls">
          <button
            type="button"
            disabled={reduced || failed}
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? 'Play gopher animation' : 'Pause gopher animation'}
          >
            {paused || reduced ? (
              <Play size={14} />
            ) : (
              <HugeiconsIcon icon={PauseIcon} size={14} strokeWidth={1.5} aria-hidden="true" />
            )}{' '}
            <span className="gopher-control-label">
              {reduced ? 'Still mode' : paused ? 'Play' : 'Pause'}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={sound}
            aria-label={sound ? 'Mute gopher sound' : 'Enable gopher sound'}
            onClick={() => {
              setSound(!sound);
              if (!sound) void chirp(true);
              else void audio.current?.suspend();
            }}
          >
            {sound ? (
              <Volume2 size={14} />
            ) : (
              <HugeiconsIcon icon={VolumeOffIcon} size={14} strokeWidth={1.5} aria-hidden="true" />
            )}{' '}
            <span className="gopher-control-label">Sound {sound ? 'on' : 'off'}</span>
          </button>
        </div>
      </div>
      {soundError && (
        <p className="gopher-audio-error" role="status">
          {soundError}
        </p>
      )}
    </>
  );
}
