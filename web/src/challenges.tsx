import { ArrowUpRight } from 'lucide-react';
import { IconMagnifierOutline18 as Search } from 'nucleo-ui-essential-outline-18';
import { useState } from 'react';
import challenges from './challenges.json';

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
    <div className="challenges">
      <div className="challenge-toolbar">
        <fieldset className="variant-group" aria-label="Challenge track">
          {['Fly.io', 'go-kata'].map((t) => (
            <button
              type="button"
              key={t}
              aria-pressed={track === t}
              className={track === t ? 'current' : ''}
              onClick={() => setTrack(t)}
            >
              {t} <span>{challenges.filter((c) => c.track === t).length}</span>
            </button>
          ))}
        </fieldset>
        <label className="search-box">
          <Search size={16} />
          <input
            aria-label="Search challenges"
            placeholder="Find an exercise…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <p className="challenge-attribution">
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
      <div className="challenge-layout">
        <nav aria-label="Exercises" className="challenge-list">
          {visible.map((c) => (
            <button
              type="button"
              key={c.id}
              aria-current={current?.id === c.id ? 'true' : undefined}
              onClick={() => setSelected(c.id)}
            >
              <small>
                {c.id.replace('fly-', '').replace('kata-', '')} · {c.category}
              </small>
              <span>{c.title}</span>
            </button>
          ))}
          {!visible.length && <p>No matching exercises. Try another search.</p>}
        </nav>
        {current && (
          <article className="challenge-detail" key={current.id}>
            <span className="tag">
              {current.track} / {current.id.split('-')[1]}
            </span>
            <h2>{current.title}</h2>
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
                    Build your node and run the evaluation command from this challenge’s
                    specification.
                  </li>
                  <li>
                    Inspect Maelstrom’s results for failures, consistency violations, and the
                    stage’s performance targets.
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
                  These are local Maelstrom exercises. The editor’s Run button does not launch a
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
                <pre className="tool-output">
                  git clone https://github.com/MedUnes/go-kata.git{'\n'}cd go-kata{'\n'}go test
                  -race ./{current.path}
                </pre>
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
                <div className="button-row">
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
