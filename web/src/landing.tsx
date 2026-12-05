import { useState } from 'react';
import { Activity, ArrowUpRight, Layers, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router';
import { CodeBlock } from './ui/code-block';
import { GopherDither } from './ui/gopher-dither';
import {
  HeroDitheringActions,
  HeroDitheringContainer,
  HeroDitheringContent,
  HeroDitheringDescription,
  HeroDitheringHeading,
  HeroDitheringRoot,
  HeroDitheringVisual,
} from './ui/hero-dithering';
import { LandingFAQ } from './ui/landing-faq';
import { LandingFooter } from './ui/landing-footer';
import './landing.css';

const repository = 'https://github.com/atharvamhaske/gofunc';
const batch = [4, 2, 5, 3, 2, 4];

function PoolPreview() {
  const [workers, setWorkers] = useState(2);
  const [selected, setSelected] = useState(2);
  const lanes = Array<number>(workers).fill(0);
  // Each queued job goes to the first available worker.
  const jobs = batch.map((duration, index) => {
    const start = Math.min(...lanes);
    const lane = lanes.indexOf(start);
    lanes[lane] += duration;
    return { index, start, lane, duration };
  });
  const total = Math.max(...lanes);
  const job = jobs[selected];
  const fills = ['bg-blue-200', 'bg-violet-200', 'bg-cyan-200'];

  return (
    <div id="demo" className="rounded-3xl bg-sky-200 bg-[radial-gradient(#78baf0_1px,transparent_1px)] bg-size-[8px_8px] p-2 sm:p-6">
      <div className="overflow-hidden rounded-2xl border border-blue-950/10 bg-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-semibold"><img src="/landing/stovepipe-hat.svg" alt="" width="22" height="22" /> gofunc / laboratory</span>
          <span className="font-mono text-xs text-slate-600">Interactive example</span>
        </div>
        <div className="grid lg:grid-cols-[1fr_13rem]">
          <div className="min-w-0 p-4 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-semibold tracking-tight">Worker pool</h3>
              <div role="group" aria-label="Worker count" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-sm">
                <span className="px-2">Workers</span>
                {[1, 2, 3].map(count => <button type="button" key={count} aria-label={count + ' workers'} aria-pressed={count === workers} onClick={() => setWorkers(count)} className="size-8 rounded-md font-mono aria-pressed:bg-blue-700 aria-pressed:text-white focus-visible:outline-2">{count}</button>)}
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-600">Six queued jobs. Change the pool size, then select a job to inspect its timing.</p>
            <div className="mt-6 space-y-2">
              {lanes.map((_, lane) => (
                <div key={lane} className="grid grid-cols-[2rem_1fr] items-center gap-2">
                  <span className="font-mono text-xs" title={'Worker ' + (lane + 1)}>W{lane + 1}</span>
                  <div className="flex h-10 rounded-md bg-slate-50">
                    {jobs.filter(item => item.lane === lane).map(item => (
                      <button key={item.index} type="button" aria-label={'Inspect job ' + (item.index + 1)} aria-pressed={selected === item.index} onClick={() => setSelected(item.index)}
                        style={{ width: (item.duration / total * 100) + '%' }}
                        className={fills[lane] + ' min-w-0 rounded-md border border-white font-mono text-xs text-slate-900 aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-blue-700 focus-visible:z-10'}>
                        J{item.index + 1}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 ml-10 flex justify-between font-mono text-xs text-slate-600"><span>0 ms</span><span>{total} ms</span></div>
          </div>
          <aside aria-live="polite" className="border-t border-slate-200 bg-slate-50 p-4 sm:p-6 lg:border-t-0 lg:border-l">
            <span className="text-sm text-slate-600">Job inspector</span>
            <h4 className="mt-2 text-xl font-semibold">Job {selected + 1}</h4>
            <dl className="mt-3 space-y-2 text-sm">
              {[['Worker', 'W' + (job.lane + 1)], ['Queued for', job.start + ' ms'], ['Running for', job.duration + ' ms'], ['Finished at', (job.start + job.duration) + ' ms']].map(([label, value]) => (
                <div className="flex justify-between gap-3" key={label}><dt>{label}</dt><dd className="font-mono">{value}</dd></div>
              ))}
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}

const examples = [
  { icon: Activity, color: 'text-blue-700', title: 'Find the wait', copy: 'Select a blocked interval to see how long a goroutine waited and where it stopped.', detail: 'G24 · channel receive', visual: <div className="flex h-4 gap-1" aria-hidden="true"><i className="w-1/4 rounded bg-blue-400" /><i className="w-1/2 rounded bg-teal-300" /><i className="flex-1 rounded bg-blue-400" /></div> },
  { icon: Layers, color: 'text-violet-700', title: 'Follow the allocations', copy: 'Open a memory profile and follow the widest stack to the function allocating memory.', detail: 'Allocation profile', visual: <div className="space-y-1 font-mono text-xs"><div className="w-3/4 rounded bg-violet-200 px-2">runtime.mallocgc</div><div className="rounded bg-indigo-100 px-2">All samples</div></div> },
  { icon: SlidersHorizontal, color: 'text-amber-700', title: 'Test your prediction', copy: 'Give the same batch more workers. Compare when the last job finishes.', detail: 'Example batch · completion time', visual: <div className="space-y-1 font-mono text-xs">{[1, 2].map(count => <div className="flex items-center gap-2" key={count}><span>W×{count}</span><i className={count === 1 ? 'h-2 w-1/2 rounded bg-amber-400' : 'h-2 w-1/4 rounded bg-amber-300'} /><span>{count === 1 ? 20 : 11} ms</span></div>)}</div> },
];

export function Landing() {
  const [terminal, setTerminal] = useState(false);
  const commands = `git clone ${repository}.git\ncd gofunc\nbun install --frozen-lockfile\nmake LOW_MEMORY=1 ${terminal ? 'tui' : 'dev'}`;
  return (
    <div className="landing-page">
      <div className="landing-frame">
        <header className="landing-nav">
          <Link className="landing-brand" to="/" aria-label="gofunc.xyz home">
            <img src="/landing/stovepipe-hat.svg" width="28" height="28" alt="" />
            <span className="landing-wordmark">
              gofunc<span className="landing-domain">.xyz</span>
            </span>
          </Link>
          <nav aria-label="Main navigation">
            <a
              className="nav-github"
              href={repository}
              aria-label="gofunc on GitHub"
              title="GitHub"
            >
              <img src="/landing/github.svg" width="24" height="24" alt="" />
            </a>
            <Link className="landing-button primary" to="/lab">
              Open lab <ArrowUpRight size={15} />
            </Link>
          </nav>
        </header>
        <main>
          <HeroDitheringRoot
            title={
              <>
                Go <span className="hero-highlight">concurrency</span>.
              </>
            }
            subtitle={
              <>
                Made <span className="hero-highlight">visible</span>.
              </>
            }
            description="Which goroutine was waiting when your program slowed down? Run a Go example, pick a wait on the timeline, and inspect the stack behind it. You can also bring a trace from your own service."
          >
            <HeroDitheringContainer>
              <HeroDitheringVisual>
                <GopherDither />
              </HeroDitheringVisual>
              <HeroDitheringContent>
                <p className="landing-kicker">Go traces and profiles</p>
                <HeroDitheringHeading />
                <HeroDitheringDescription />
                <HeroDitheringActions />
              </HeroDitheringContent>
            </HeroDitheringContainer>
          </HeroDitheringRoot>
          <section className="landing-section dashboard-tour" id="inside" aria-labelledby="dashboard-title">
            <header>
              <h2 id="dashboard-title">Inside the laboratory</h2>
              <Link className="landing-text-link" to="/lab">Open lab <ArrowUpRight size={15} /></Link>
            </header>
            <PoolPreview />
            <div id="features" className="mt-12 sm:mt-16">
              <h2 className="max-w-3xl text-balance text-3xl font-medium tracking-tight sm:text-5xl">See where Go waits, what it allocates, and what changes on the next run.</h2>
              <div className="mt-6 grid gap-3 md:grid-cols-3">
                {examples.map(({ icon: Icon, color, title, copy, detail, visual }) => (
                  <article key={title} className="flex min-w-0 flex-col rounded-2xl bg-stone-100 p-5">
                    <Icon size={22} className={color} aria-hidden="true" />
                    <h3 className="mt-4 text-xl font-semibold tracking-tight">{title}</h3>
                    <p className="mt-2 mb-5 text-sm leading-relaxed text-slate-600">{copy}</p>
                    <figure className="mt-auto rounded-xl bg-white p-3">
                      <figcaption className="mb-3 text-xs font-medium text-slate-600">{detail}</figcaption>
                      {visual}
                    </figure>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <section className="landing-section install-lab" id="local" aria-labelledby="local-title">
            <div>
              <p className="landing-kicker">Local setup</p>
              <h2 id="local-title">Capture your first run.</h2>
              <p>With Go 1.26.5+ and Bun installed, run these commands to start the lab on your computer. Try Worker Pool first to see when its workers run and wait.</p>
              <a className="landing-text-link" href={`${repository}/blob/main/docs/RUNBOOK.md`}>Setup guide <ArrowUpRight size={15} /></a>
            </div>
            <div className="install-panel">
              <div className="install-modes" role="group" aria-label="Choose setup commands">
                <button type="button" aria-pressed={!terminal} onClick={() => setTerminal(false)}>Browser lab</button>
                <button type="button" aria-pressed={terminal} onClick={() => setTerminal(true)}>Terminal UI</button>
              </div>
              <CodeBlock key={String(terminal)} code={commands} language="bash" filename="Shell" mode="light" accent="#2457c6" showLineNumbers={false} />
              <p>{terminal ? 'Select an experiment in the terminal to capture a run.' : <>When the runner starts, open <code>localhost:7070</code>.</>}</p>
            </div>
          </section>
          <LandingFAQ />
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'data-policy' | 'terms' }) {
  const title = kind === 'terms' ? 'Terms of use' : 'Data policy';
  return (
    <div className="landing-page">
      <div className="landing-frame">
        <header className="landing-nav">
          <Link className="landing-brand" to="/inside" aria-label="gofunc.xyz home">
            <img src="/landing/stovepipe-hat.svg" width="28" height="28" alt="" />
            <span>gofunc.xyz</span>
          </Link>
          <Link to="/lab">Open laboratory</Link>
        </header>
        <main className="mx-auto w-full max-w-[760px] px-5 py-10 sm:px-8 sm:py-16">
          <nav aria-label="Policies" className="mb-8 flex gap-5 text-[13px] text-neutral-500">
            <Link
              to="/terms"
              aria-current={kind === 'terms' ? 'page' : undefined}
              className="aria-[current=page]:text-blue-600"
            >
              Terms of use
            </Link>
            <Link
              to="/data-policy"
              aria-current={kind === 'data-policy' ? 'page' : undefined}
              className="aria-[current=page]:text-blue-600"
            >
              Data policy
            </Link>
          </nav>
          <h1 className="mb-6 text-[clamp(28px,4vw,38px)] font-medium tracking-tight text-neutral-900">
            {title}
          </h1>
          <article className="text-[15px] leading-[1.8] text-neutral-600 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-[18px] [&_h2]:font-medium [&_h2]:text-neutral-900 [&_p]:mb-4">
            {kind === 'terms' ? (
              <>
                <p className="mt-3">
                  Updated 20 October 2026. gofunc is maintained by Atharva Mhaske as a tool for
                  learning about and investigating Go programs.
                </p>
                <h2>Use code you are authorized to run</h2>
                <p>
                  You are responsible for the code, commands, repositories, and captures you use. Do
                  not use the service to access systems without permission or disrupt another
                  person's service. A local runner executes with your user permissions; only pair it
                  with websites and run programs you trust.
                </p>
                <h2>Understand the results</h2>
                <p>
                  Traces and profiles describe a particular run. Instrumentation adds overhead, and
                  results depend on your environment. Verify findings before relying on them for
                  production decisions. Availability and features may change; uninterrupted
                  operation and error-free results are not guaranteed.
                </p>
                <h2>Your work and third-party services</h2>
                <p>
                  You retain your rights in your code and captures. Using gofunc does not transfer
                  those rights. Third-party tools, runner hosts, and linked services have their own
                  terms. These website terms do not grant a separate software license.
                </p>
                <p>
                  For questions, contact the maintainer through{' '}
                  <a
                    className="text-blue-600 underline underline-offset-4"
                    href="https://github.com/atharvamhaske"
                  >
                    Atharva's GitHub profile
                  </a>
                  . Do not post confidential information in public issues.
                </p>
              </>
            ) : (
              <>
                <p className="mt-3">
                  Updated 20 October 2026. This describes the current gofunc website and browser
                  workspace.
                </p>
                <h2>Code, captures, and runner tokens</h2>
                <p>
                  Imported captures are processed in your browser. When you run an experiment, the
                  browser sends the execution request to the selected runner. Local execution sends
                  source or repository instructions to your local runner; an invited runner receives
                  supported lab requests. Your runner host controls its server-side handling and
                  logs.
                </p>
                <p>
                  Connection tokens and session captures are held in page memory, rather than saved
                  by the workspace to browser storage. Reloading clears that session state. Exported
                  files remain on your device until you remove them. Captures can contain source
                  paths and other sensitive information, so review them before sharing.
                </p>
                <h2>Waitlist and analytics</h2>
                <p>
                  If an email signup form is enabled, it sends your email to the deployment's
                  configured signup service for launch updates. That service controls storage and
                  retention. When signup is unavailable, the waitlist links to the maintainer's X
                  profile instead.
                </p>
                <p>
                  The waitlist includes Vercel Web Analytics for page-view statistics. Its
                  configured event filter limits reporting to waitlist routes. Vercel describes the
                  collected URL, referrer, device, browser, and approximate location data in its{' '}
                  <a
                    className="text-blue-600 underline underline-offset-4"
                    href="https://vercel.com/docs/analytics/privacy-policy"
                  >
                    analytics privacy documentation
                  </a>
                  . Website and runner hosting providers may also process connection metadata and
                  operational logs.
                </p>
                <h2>Questions and deletion requests</h2>
                <p>
                  Contact the maintainer through{' '}
                  <a
                    className="text-blue-600 underline underline-offset-4"
                    href="https://github.com/atharvamhaske"
                  >
                    Atharva's GitHub profile
                  </a>{' '}
                  to ask about signup data or arrange a private data request. Never publish tokens
                  or sensitive captures in a public issue. For a separately operated runner, contact
                  its operator about retained data.
                </p>
              </>
            )}
          </article>
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}
