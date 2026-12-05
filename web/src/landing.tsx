import { useState } from 'react';
import { ArrowUpRight, Activity, Layers, Flame } from 'lucide-react';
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
const captures = [
  { name: 'Goroutine timeline', icon: Activity, image: 'timeline', detail: 'Follow a goroutine from running to waiting.', alt: 'Captured scheduler timeline with one row per goroutine and coloured state intervals.' },
  { name: 'Heap memory', icon: Layers, image: 'memory', detail: 'Compare the live heap with the GC target.', alt: 'Memory chart showing heap samples and the garbage collector target over time.' },
  { name: 'Profile flamegraph', icon: Flame, image: 'flamegraph', detail: 'Find the call stacks that account for a sample.', alt: 'Profile flamegraph with nested function frames sized by their share of the profile.' },
];
export function Landing() {
  const [selected, select] = useState(0);
  const [terminal, setTerminal] = useState(false);
  const capture = captures[selected];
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
            description="Run Go locally and inspect when goroutines run or block. Capture execution traces and CPU or memory profiles, or import a capture you already have."
          >
            <HeroDitheringContainer>
              <HeroDitheringVisual>
                <GopherDither />
              </HeroDitheringVisual>
              <HeroDitheringContent>
                <p className="landing-kicker">A workspace for Go runtime analysis</p>
                <HeroDitheringHeading />
                <HeroDitheringDescription />
                <HeroDitheringActions />
              </HeroDitheringContent>
            </HeroDitheringContainer>
          </HeroDitheringRoot>
          <section className="landing-section capture-gallery" id="inside" aria-labelledby="capture-heading">
            <div className="capture-menu">
              <p className="landing-kicker">Inside the lab</p>
              <h2 id="capture-heading">Read a Go capture.</h2>
              <div className="capture-options" aria-label="Choose a capture" role="group">
                {captures.map(({ name, icon: Icon, detail }, index) => (
                  <button key={name} type="button" aria-pressed={selected === index} onClick={() => select(index)}>
                    <Icon size={18} aria-hidden="true" />
                    <span><strong>{name}</strong><small>{detail}</small></span>
                  </button>
                ))}
              </div>
              <Link className="landing-text-link" to="/lab">Open the laboratory <ArrowUpRight size={15} /></Link>
            </div>
            <figure className="capture-stage">
              <a href={`/landing/${capture.image}.webp`} target="_blank" rel="noreferrer" aria-label={`View full-size ${capture.name.toLowerCase()} screenshot (opens in a new tab)`}>
                <img src={`/landing/${capture.image}.webp`} alt={capture.alt} loading="lazy" />
              </a>
              <figcaption>{capture.name} <span>Local capture</span></figcaption>
            </figure>
          </section>
          <section className="landing-section runner-setup" id="local" aria-labelledby="local-title">
            <div>
              <p className="landing-kicker">Local setup</p>
              <h2 id="local-title">Run it on your machine.</h2>
              <p>Build from source with Go 1.26.5 or later and Bun. The runner compiles your code and records the capture locally.</p>
              <a className="landing-text-link" href={`${repository}/blob/main/docs/RUNBOOK.md`}>Read the setup guide <ArrowUpRight size={15} /></a>
            </div>
            <div className="runner-shell">
              <div className="runner-modes" role="group" aria-label="Setup instructions">
                <button type="button" aria-pressed={!terminal} onClick={() => setTerminal(false)}>Browser lab</button>
                <button type="button" aria-pressed={terminal} onClick={() => setTerminal(true)}>Terminal UI</button>
              </div>
              <CodeBlock code={commands} language="bash" filename="Shell" mode="dark" accent="#8bb2ff" showLineNumbers={false} className="min-w-0 shadow-none!" />
              <p>{terminal ? 'Choose a lab in your terminal to start a run.' : <>After the build, open <code>localhost:7070</code>.</>}</p>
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
