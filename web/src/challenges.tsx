import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { ArrowUpRight } from 'lucide-react';
import { IconMagnifierOutline18 as Search } from 'nucleo-ui-essential-outline-18';
import { useState } from 'react';
import challenges from './challenges.json';
import { CodeBlock } from './ui/code-block';

export function Challenges({
  repo,
  setRepo,
  local,
  onPrepare,
}: {
  repo: string;
  setRepo: (value: string) => void;
  local: boolean;
  onPrepare: (path: string, trace: boolean) => void;
}) {
  const [track, setTrack] = useState('Fly.io'),
    [query, setQuery] = useState(''),
    [selected, setSelected] = useState(challenges[0].id);
  const visible = challenges.filter(
    (c) =>
      c.track === track && `${c.title} ${c.category}`.toLowerCase().includes(query.toLowerCase()),
  );
  const current = visible.find((c) => c.id === selected) ?? visible[0];
  return (
    <div className="challenges min-w-0 [&_.button]:min-h-[36px]! [&_.button]:rounded-md! [&_.button]:px-3! [&_.button]:text-[13px]! [&_.button]:shadow-none!">
      <header className="mb-6 max-w-[640px]">
        <h2 className="m-0! text-[22px]! font-medium! tracking-[-0.02em] text-neutral-900">
          Practice with Go challenges
        </h2>
        <p className="mb-0 mt-2 text-[14px] leading-relaxed text-neutral-600">
          Choose an exercise, work on it locally, then inspect its runtime behavior in gofunc.
          Fly.io covers distributed systems. Go Katas focuses on Go language exercises.
        </p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <ToggleGroup
          className="m-0 flex min-w-0 gap-1 rounded-lg border-0 bg-neutral-100 p-1"
          aria-label="Challenge track"
          value={[track]}
          onValueChange={(values) => {
            if (values[0]) setTrack(values[0]);
          }}
        >
          {['Fly.io', 'go-kata'].map((t) => (
            <Toggle
              type="button"
              key={t}
              value={t}
              className={`inline-flex min-h-[36px] items-center gap-2 rounded-md border-0 px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${track === t ? 'bg-white text-neutral-900 shadow-sm' : 'bg-transparent text-neutral-600 hover:bg-white/60 hover:text-neutral-900'}`}
            >
              {t}{' '}
              <span className="text-[11px] tabular-nums text-neutral-500">
                {challenges.filter((c) => c.track === t).length}
              </span>
            </Toggle>
          ))}
        </ToggleGroup>
        <label className="relative flex min-h-[36px] w-full items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 text-neutral-400 focus-within:border-blue-500 sm:w-[240px]">
          <Search size={16} />
          <input
            className="m-0! min-w-0 w-full border-0! bg-transparent! p-0! text-[13px]! outline-none! shadow-none!"
            aria-label="Search challenges"
            placeholder="Search exercises"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <p className="my-4 text-[12px] leading-relaxed text-neutral-500 [&_a]:underline [&_a]:underline-offset-2">
        {track === 'Fly.io' ? (
          <>Gossip Glomers by Fly.io and Kyle Kingsbury. Validate Go nodes with Maelstrom.</>
        ) : (
          <>
            Go Katas by MedUnes. Practice idiomatic Go with the upstream exercises.{' '}
            <a href="/go-kata-LICENSE.txt" target="_blank" rel="noreferrer">
              MIT license
            </a>
            .
          </>
        )}
      </p>
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 min-[1101px]:grid-cols-[minmax(180px,260px)_minmax(0,1fr)]">
        <nav
          aria-label="Exercises"
          className="flex max-h-[260px] min-w-0 flex-col gap-1 overflow-y-auto rounded-lg border border-neutral-200 p-1.5 min-[1101px]:max-h-[620px]"
        >
          {visible.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`flex w-full flex-col gap-1 rounded-md border-0 px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${current?.id === c.id ? 'bg-blue-50 text-blue-700' : 'bg-transparent text-neutral-700 hover:bg-neutral-50'}`}
              aria-current={current?.id === c.id ? 'true' : undefined}
              onClick={() => setSelected(c.id)}
            >
              <small className="text-[11px] leading-relaxed text-neutral-500">
                {c.id.replace('fly-', '').replace('kata-', '')} · {c.category}
              </small>
              <span className="text-[13px] font-medium leading-normal">{c.title}</span>
            </button>
          ))}
          {!visible.length && (
            <p role="status" className="m-0 px-3 py-6 text-[13px] leading-relaxed text-neutral-500">
              No matching exercises. Try a different title or category.
            </p>
          )}
        </nav>
        {current && (
          <article
            className="challenge-detail min-w-0 rounded-lg border border-neutral-200 p-4 sm:p-6 [&_h2]:my-2! [&_h2]:text-[22px]! [&_h2]:font-medium! [&_h3]:text-[14px]! [&_h3]:font-medium! [&_p]:text-[13px]! [&_li]:text-[13px]! [&_p]:text-neutral-600 [&_li]:text-neutral-600 [&_.callout]:rounded-md [&_.callout]:border-0! [&_.callout]:bg-neutral-50!"
            key={current.id}
          >
            <span className="text-[11px] font-medium tracking-wide text-neutral-500">
              {current.track} / {current.id.split('-')[1]}
            </span>
            <h2>{current.title}</h2>
            <p className="mt-0 mb-4">
              {track === 'Fly.io'
                ? `Practice ${current.category.toLowerCase()} by implementing a Go node. Read the specification for the required behavior and validation command.`
                : `Practice ${current.category.toLowerCase()} in your local checkout. Read the exercise requirements, implement your solution, and run its tests.`}
            </p>
            <a className="button" href={current.url} target="_blank" rel="noreferrer">
              Read the original challenge
              <ArrowUpRight size={16} />
            </a>
            {track === 'Fly.io' ? (
              <>
                <h3>Build and validate locally</h3>
                <ol>
                  <li>
                    Follow the Echo setup guide to install Maelstrom, Java, Graphviz, and gnuplot.
                  </li>
                  <li>
                    Implement this stage in Go. Keep protocol messages on stdout and diagnostics on
                    stderr.
                  </li>
                  <li>
                    Build your node and run the evaluation command from this challenge's
                    specification.
                  </li>
                  <li>
                    Inspect Maelstrom's results for failures, consistency violations, and the
                    stage's performance targets.
                  </li>
                </ol>
                <a
                  className="reference-link"
                  href="https://fly.io/dist-sys/1/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open the Go and Maelstrom setup guide
                  <ArrowUpRight size={16} />
                </a>
                <h3>Inspect with gofunc</h3>
                <p>
                  Capture a Go runtime trace or pprof profile from each instrumented node, then
                  import those artifacts. Use the Distributed view to correlate explicit request
                  IDs.
                </p>
                <p className="callout">
                  These are local Maelstrom exercises. The editor's Run button does not launch a
                  cluster or grade these challenges. Maelstrom result files are not Go runtime
                  traces.
                </p>
              </>
            ) : (
              <>
                <h3>Work on the exercise</h3>
                <ol>
                  <li>Clone the upstream repository and open the selected exercise directory.</li>
                  <li>Read its README for the requirements and edit your local solution.</li>
                  <li>
                    Run its tests, then inspect races or capture a runtime trace with the controls
                    below.
                  </li>
                </ol>
                <CodeBlock
                  code={`git clone https://github.com/MedUnes/go-kata.git\ncd go-kata\ngo test -race ./${current.path}`}
                  language="bash"
                  filename="Terminal"
                  mode="light"
                  accent="#171717"
                  showLineNumbers={false}
                  className="my-4 min-w-0 max-w-full [&_pre]:w-full! [&_pre]:whitespace-pre-wrap! [&_pre>div>span]:min-w-0 [&_pre>div>span]:[overflow-wrap:anywhere]"
                />
                <a
                  className="mb-4 inline-block text-[11px] text-neutral-500 underline underline-offset-2 hover:text-neutral-800"
                  href="https://www.rareui.com/components/codeblock"
                  target="_blank"
                  rel="noreferrer"
                >
                  Code block by Rare UI
                </a>
                <div className="form-stack">
                  <label>
                    Local go-kata repository root
                    <input
                      value={repo}
                      onChange={(e) => setRepo(e.target.value)}
                      placeholder="/absolute/path/to/go-kata"
                    />
                  </label>
                </div>
                <div className="button-row flex-wrap gap-2">
                  <button
                    type="button"
                    className="button"
                    disabled={!local || !repo.trim()}
                    onClick={() => onPrepare(current.path, false)}
                  >
                    Prepare race check
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled={!local || !repo.trim()}
                    onClick={() => onPrepare(current.path, true)}
                  >
                    Prepare test trace
                  </button>
                </div>
                <p>
                  {local
                    ? 'This opens Repository with the selected test command. Review it, then run.'
                    : 'Start the local gofunc server to run repository tests. The hosted site can browse exercises and inspect imported captures.'}
                </p>
              </>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
