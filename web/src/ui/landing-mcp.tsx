import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const install = 'go install github.com/atharvamhaske/gofunc/cmd/gofunc@latest';
const clients = [
  { name: 'Claude Code', step: 'Add the server:', command: 'claude mcp add gofunc -- gofunc mcp' },
  {
    name: 'Cursor',
    step: 'Add this to ~/.cursor/mcp.json:',
    command: '{ "mcpServers": { "gofunc": { "command": "gofunc", "args": ["mcp"] } } }',
  },
  { name: 'Any client', step: 'Use this stdio command:', command: 'gofunc mcp' },
];
// Line drawings in the style of a system diagram, one per tool.
const ink = '#2563eb';
const line = '#bcd0f7';
const fill = '#eef4ff';
const node = { fill: '#fff', stroke: ink, strokeWidth: 1.5 };
const pin = (x: number, y: number) => (
  <rect
    x={x - 3}
    y={y - 3}
    width="6"
    height="6"
    rx="1.5"
    fill="#fff"
    stroke={ink}
    strokeWidth="1.2"
  />
);
const tools = [
  {
    name: 'list_labs',
    copy: 'Lists the 46 built-in concurrency labs.',
    art: (
      <>
        {[22, 48, 74].map((y, i) => (
          <g key={y}>
            <rect
              x="56"
              y={y}
              width="128"
              height="22"
              rx="6"
              {...node}
              stroke={i === 1 ? ink : line}
              fill={i === 1 ? fill : '#fff'}
            />
            <rect
              x="66"
              y={y + 8}
              width={i === 1 ? 54 : 44}
              height="6"
              rx="3"
              fill={i === 1 ? ink : line}
            />
            <rect
              x="126"
              y={y + 8}
              width="28"
              height="6"
              rx="3"
              fill={line}
              opacity={i === 1 ? 1 : 0.6}
            />
          </g>
        ))}
        <circle cx="168" cy="59" r="6" fill={ink} />
        <path
          d="m165.5 59 1.8 1.8 3.2-3.6"
          stroke="#fff"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    name: 'run',
    copy: 'Runs a lab or your project and summarizes its waits.',
    art: (
      <>
        {[30, 59, 88].map((y) => (
          <path
            key={y}
            d={`M76 59 C 96 59, 92 ${y}, 112 ${y}`}
            stroke={line}
            strokeWidth="1.5"
            fill="none"
          />
        ))}
        <rect x="38" y="41" width="36" height="36" rx="9" {...node} />
        <path d="m51 52 v14 l11-7z" fill={ink} />
        {pin(76, 59)}
        {[
          { y: 30, run: 40, wait: [168, 30] },
          { y: 59, run: 20, wait: [150, 52] },
          { y: 88, run: 64, wait: [194, 14] },
        ].map(({ y, run, wait: [x, w] }) => (
          <g key={y}>
            <line x1="112" x2="212" y1={y} y2={y} stroke={line} strokeDasharray="3 4" />
            <rect x="112" y={y - 5} width={run} height="10" rx="3" fill={ink} />
            <rect x={x} y={y - 5} width={w} height="10" rx="3" fill={ink} opacity="0.35" />
          </g>
        ))}
      </>
    ),
  },
  {
    name: 'attach',
    copy: 'Captures a service that is slow right now, through net/http/pprof.',
    art: (
      <>
        <path d="M94 59 H146" stroke={ink} strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
        <rect x="36" y="27" width="56" height="64" rx="8" {...node} stroke={line} />
        {[39, 55, 71].map((y) => (
          <g key={y}>
            <rect x="46" y={y} width="36" height="10" rx="3" fill={fill} stroke={line} />
            <circle cx="76" cy={y + 5} r="1.6" fill={ink} />
          </g>
        ))}
        {pin(92, 59)}
        {pin(148, 59)}
        <rect x="150" y="39" width="40" height="40" rx="10" {...node} />
        <circle cx="170" cy="59" r="3" fill={ink} />
        <path
          d="M163 52a10 10 0 0 0 0 14M177 52a10 10 0 0 1 0 14"
          stroke={ink}
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
      </>
    ),
  },
  {
    name: 'inspect',
    copy: 'Reads a saved report, a trace or a pprof file.',
    art: (
      <>
        <rect x="40" y="20" width="124" height="78" rx="8" {...node} stroke={line} />
        {[
          [34, 70],
          [50, 96],
          [66, 52],
          [82, 84],
        ].map(([y, w]) => (
          <rect key={y} x="52" y={y} width={w} height="7" rx="3.5" fill={y === 66 ? ink : line} />
        ))}
        <circle cx="150" cy="70" r="20" fill="#ffffffcc" stroke={ink} strokeWidth="1.5" />
        <rect x="138" y="66" width="20" height="7" rx="3.5" fill={ink} />
        <path d="m164.5 84.5 13 13" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: 'diff',
    copy: 'Ranks how wait reasons changed between two runs.',
    art: (
      <>
        <line x1="148" x2="148" y1="18" y2="100" stroke={line} strokeDasharray="3 4" />
        <line x1="200" x2="200" y1="18" y2="100" stroke={line} strokeDasharray="3 4" />
        <rect x="40" y="30" width="160" height="16" rx="5" fill={fill} stroke={line} />
        <rect x="40" y="30" width="96" height="16" rx="5" fill={line} />
        <rect
          x="40"
          y="72"
          width="108"
          height="16"
          rx="5"
          fill={fill}
          stroke={ink}
          strokeWidth="1.5"
        />
        <rect x="40" y="72" width="44" height="16" rx="5" fill={ink} />
        <path
          d="M196 59 H154 m5 -4 -5 4 5 4"
          stroke={ink}
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
];

// A Bayer-dithered sky in the landing accent, redrawn when the card resizes.
function DitherField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const draw = () => {
      const columns = Math.ceil(element.clientWidth / 4);
      const rows = Math.ceil(element.clientHeight / 4);
      element.width = columns;
      element.height = rows;
      const accent = getComputedStyle(element).getPropertyValue('--landing-accent-rgb');
      context.fillStyle = '#e0efff';
      context.fillRect(0, 0, columns, rows);
      context.fillStyle = `rgb(${accent})`;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < columns; x++) {
          const depth = (1 - y / rows) * 0.75 + Math.sin(x / 9 + y / 14) * 0.06;
          if (depth > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16) context.fillRect(x, y, 1, 1);
        }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div aria-hidden="true" className="absolute inset-0 opacity-60">
      <canvas ref={canvas} className="size-full [image-rendering:pixelated]" />
    </div>
  );
}

function CopyLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-white py-1.5 pr-1.5 pl-3.5 ring-1 ring-black/5">
      <span className="min-w-0 flex-1 overflow-x-auto text-[13px] whitespace-nowrap text-neutral-800 [scrollbar-width:none]">
        {text}
      </span>
      <button
        type="button"
        aria-label={copied ? 'Copied' : 'Copy'}
        onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 motion-safe:transition-[background-color,transform] motion-safe:duration-150 motion-safe:active:scale-[0.97]"
      >
        {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
      </button>
    </div>
  );
}

export function LandingMCP() {
  const [client, setClient] = useState(0);
  const current = clients[client];
  return (
    <section className="landing-section" id="mcp" aria-labelledby="mcp-title">
      <div className="grid gap-x-12 gap-y-2 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="landing-kicker">MCP server</p>
          <h2 id="mcp-title" className="mb-0! text-balance">
            Ask your AI assistant why Go is waiting.
          </h2>
        </div>
        <p className="mb-0! max-w-lg">
          gofunc runs your code, records what the runtime did, and hands your assistant a short
          summary: which goroutines waited, on what, and where.
        </p>
      </div>

      <div className="mt-10 grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="flex min-w-0 flex-col rounded-3xl bg-neutral-100 p-5 sm:p-6">
          <h3 className="m-0 text-lg font-semibold tracking-tight text-neutral-900">
            Connect in two steps
          </h3>
          <fieldset
            aria-label="Choose your client"
            className="m-0 mt-4 grid min-w-0 border-0 grid-cols-[auto_1fr_1fr] gap-1 rounded-xl bg-white/70 p-1 ring-1 ring-black/5 sm:flex"
          >
            {clients.map((item, index) => (
              <button
                type="button"
                key={item.name}
                aria-pressed={client === index}
                onClick={() => setClient(index)}
                className="min-h-9 rounded-lg px-2 text-[12px] whitespace-nowrap sm:px-3 sm:text-[13px] font-medium text-neutral-600 hover:text-neutral-900 aria-pressed:bg-white aria-pressed:text-neutral-900 aria-pressed:shadow-[0_1px_2px_#0000001a] motion-safe:transition-[color,transform] motion-safe:duration-150 motion-safe:active:scale-[0.97]"
              >
                {item.name}
              </button>
            ))}
          </fieldset>
          <ol className="m-0 mt-5 grid list-none gap-4 p-0">
            <li className="grid gap-2">
              <span className="text-[13px] text-neutral-600">
                <b className="mr-2 font-medium text-neutral-900">1</b>Install the CLI:
              </span>
              <CopyLine text={install} />
            </li>
            <li className="grid gap-2">
              <span className="text-[13px] text-neutral-600">
                <b className="mr-2 font-medium text-neutral-900">2</b>
                {current.step}
              </span>
              <CopyLine key={current.name} text={current.command} />
            </li>
          </ol>
          <p className="mt-auto! mb-0! pt-5 text-[12px]! leading-relaxed! text-neutral-500!">
            Runs on your computer over stdio. run executes code with your user permissions.
          </p>
        </div>

        <figure className="relative m-0 min-w-0 overflow-hidden rounded-3xl p-4 sm:p-8">
          <DitherField />
          <div className="relative grid gap-3 rounded-2xl bg-white p-4 shadow-[0_8px_30px_#1d4ed81f] sm:p-5">
            <p className="m-0! max-w-[88%] justify-self-end rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-[14px] leading-snug text-white!">
              Run the broken goroutine leak lab. Why does it leak?
            </p>
            <div className="flex items-center gap-2 text-[13px] text-neutral-500">
              <img src="/landing/stovepipe-hat.svg" width="14" height="20" alt="" />
              <b className="font-medium text-neutral-900">gofunc</b> ran the lab
              <span className="ml-auto text-[12px]">766 ms</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Trace captured', '10 goroutines', '86 events'].map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[12px] font-medium text-blue-700"
                >
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                  {chip}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-neutral-50 px-3.5 py-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-[12px] font-semibold text-amber-800">
                G38
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-neutral-900">
                  Still waiting at the end
                </span>
                <span className="block text-[13px] text-neutral-500">chan send at main.go:23</span>
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[12px] font-medium text-amber-800">
                52.3 ms
              </span>
            </div>
            <p className="m-0! text-[14px] leading-relaxed text-neutral-700!">
              G38 is the producer. Main took one value and nothing else receives, so the send never
              completes and the goroutine lives until the process exits. Select on ctx.Done() to let
              it stop.
            </p>
          </div>
          <figcaption className="relative mt-3 w-fit rounded-full bg-white/90 px-2.5 py-1 text-[12px] text-neutral-600">
            From a real run of the goroutine leak lab.
          </figcaption>
        </figure>
      </div>

      <h3 className="mt-14 mb-4 text-lg font-semibold tracking-tight text-neutral-900">
        Five tools, one job each
      </h3>
      <ul className="m-0 grid list-none gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 p-0 sm:grid-cols-2 lg:grid-cols-5">
        {tools.map(({ name, copy, art }) => (
          <li key={name} className="bg-white sm:last:col-span-2 lg:last:col-span-1">
            <svg
              viewBox="0 0 240 118"
              aria-hidden="true"
              className="block h-auto max-h-32 w-full border-b border-neutral-200 bg-[#fbfcff] sm:max-h-none bg-[linear-gradient(#eef2f9_1px,transparent_1px),linear-gradient(90deg,#eef2f9_1px,transparent_1px)] bg-size-[14px_14px]"
            >
              {art}
            </svg>
            <div className="p-5">
              <span className="block text-[14px] font-medium text-neutral-900">{name}</span>
              <span className="mt-1 block text-[13px] leading-relaxed text-neutral-600">
                {copy}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
