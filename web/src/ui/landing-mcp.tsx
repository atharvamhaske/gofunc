import { Check, Copy, GitCompare, Library, Play, Radio, ScanSearch } from 'lucide-react';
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
const tools = [
  {
    name: 'list_labs',
    copy: 'Lists the 46 built-in concurrency labs.',
    icon: Library,
    tint: 'bg-violet-100 text-violet-700',
  },
  {
    name: 'run',
    copy: 'Runs a lab or your project and summarizes its waits.',
    icon: Play,
    tint: 'bg-blue-100 text-blue-700',
  },
  {
    name: 'attach',
    copy: 'Captures a service that is slow right now, through net/http/pprof.',
    icon: Radio,
    tint: 'bg-emerald-100 text-emerald-700',
  },
  {
    name: 'inspect',
    copy: 'Reads a saved report, a trace or a pprof file.',
    icon: ScanSearch,
    tint: 'bg-amber-100 text-amber-700',
  },
  {
    name: 'diff',
    copy: 'Ranks how wait reasons changed between two runs.',
    icon: GitCompare,
    tint: 'bg-rose-100 text-rose-700',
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

      <div className="mt-3 rounded-3xl bg-neutral-100 p-5 sm:p-6">
        <h3 className="m-0 text-lg font-semibold tracking-tight text-neutral-900">
          Five tools, one job each
        </h3>
        <ul className="m-0 mt-4 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-5">
          {tools.map(({ name, copy, icon: Icon, tint }) => (
            <li
              key={name}
              className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5 lg:block"
            >
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tint}`}>
                <Icon size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-medium text-neutral-900 lg:mt-3">
                  {name}
                </span>
                <span className="mt-1 block text-[13px] leading-relaxed text-neutral-600">
                  {copy}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
