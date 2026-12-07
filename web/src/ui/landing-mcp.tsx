import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { CodeBlock } from './code-block';

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ease = [0.23, 1, 0.32, 1] as const;
const tools = [
  ['list_labs', 'List the built-in Go concurrency labs.'],
  ['run', 'Run a lab or your project and summarize its waits.'],
  ['attach', 'Capture a running service through net/http/pprof.'],
  ['inspect', 'Summarize a report, a trace or a pprof file.'],
  ['diff', 'Rank how wait reasons changed between two runs.'],
];
const setup = `go install github.com/atharvamhaske/gofunc/cmd/gofunc@latest
claude mcp add gofunc -- gofunc mcp`;

// An ordered-dither fade in the landing accent, drawn once per size.
function DitherField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const cell = 3;
    const draw = () => {
      const columns = Math.ceil(element.clientWidth / cell);
      const rows = Math.ceil(element.clientHeight / cell);
      element.width = columns;
      element.height = rows;
      const accent = getComputedStyle(element).getPropertyValue('--landing-accent-rgb');
      context.clearRect(0, 0, columns, rows);
      context.fillStyle = `rgb(${accent})`;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < columns; x++) {
          const glow = 1 - Math.hypot(x / columns - 0.85, y / rows - 0.1) / 1.1;
          if (glow * 0.55 > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16) context.fillRect(x, y, 1, 1);
        }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div aria-hidden="true" className="absolute inset-0 opacity-25">
      <canvas ref={canvas} className="size-full [image-rendering:pixelated]" />
    </div>
  );
}

export function LandingMCP() {
  const reduceMotion = useReducedMotion();
  const reveal = (index: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, transform: 'translateY(6px)' },
          whileInView: { opacity: 1, transform: 'translateY(0px)' },
          viewport: { once: true, margin: '-80px' },
          transition: { duration: 0.3, ease, delay: index * 0.05 },
        };
  return (
    <section className="landing-section" id="mcp" aria-labelledby="mcp-title">
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="min-w-0">
          <p className="landing-kicker">MCP server</p>
          <h2 id="mcp-title" className="text-balance">
            Ask your AI assistant why Go is waiting.
          </h2>
          <p>
            gofunc mcp runs on stdio. Your assistant can run a lab or your project, attach to a
            service that is slow right now, or compare two runs, then answer from the summary.
          </p>
          <CodeBlock
            code={setup}
            language="bash"
            filename="Shell"
            mode="light"
            accent="#2457c6"
            showLineNumbers={false}
          />
          <p className="mt-3! text-[13px]!">
            Other MCP clients take the command <code>gofunc</code> with the argument{' '}
            <code>mcp</code>.
          </p>
          <ul className="m-0 mt-6 grid list-none gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 p-0">
            {tools.map(([name, copy], index) => (
              <motion.li
                key={name}
                {...reveal(index)}
                className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-3 bg-white px-4 py-3"
              >
                <code className="text-[12px] font-medium text-blue-700">{name}</code>
                <span className="text-[13px] leading-relaxed text-neutral-600">{copy}</span>
              </motion.li>
            ))}
          </ul>
        </div>
        <figure className="relative m-0 min-w-0 overflow-hidden rounded-2xl border border-blue-100 bg-sky-50 p-4 sm:p-6">
          <DitherField />
          <div className="relative grid gap-3">
            <motion.p
              {...reveal(0)}
              className="m-0! max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-[14px] leading-snug text-white!"
            >
              Run the broken goroutine leak lab. Why does it leak?
            </motion.p>
            <motion.div
              {...reveal(1)}
              className="rounded-xl bg-white/90 p-4 font-mono text-[12px] leading-relaxed text-neutral-700 ring-1 ring-black/5 backdrop-blur-sm"
            >
              <div className="mb-2 flex items-center gap-2 font-sans text-[12px] text-neutral-500">
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                gofunc · run
                <span className="ml-auto text-neutral-400">766 ms</span>
              </div>
              <div className="font-medium text-neutral-900">## Trace</div>
              <div>Elapsed 52.4ms, 10 goroutines, 86 events.</div>
              <div className="mt-2 text-neutral-500">Still waiting when the capture ended:</div>
              <div>
                - <span className="text-blue-700">G38</span> waiting on{' '}
                <span className="text-amber-700">chan send</span> for 52.3ms at main.run.func1
                (main.go:23)
              </div>
            </motion.div>
            <motion.p
              {...reveal(2)}
              className="m-0! max-w-[92%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-[14px] leading-relaxed text-neutral-800! ring-1 ring-black/5"
            >
              G38 is the producer, blocked on{' '}
              <code className="text-[13px] whitespace-nowrap [font-variant-ligatures:none]">
                ch &lt;- i
              </code>{' '}
              at main.go:23 after main took one value. Nothing else receives, so it waits until the
              process exits. Select on ctx.Done() to let it stop.
            </motion.p>
          </div>
          <figcaption className="relative mt-4 text-[12px] text-neutral-500">
            Output from the goroutine leak lab, trimmed.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
