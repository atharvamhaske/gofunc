import { ArrowUpRight, GitBranch, ScanLine, Terminal } from 'lucide-react';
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
const commands = `git clone ${repository}.git\ncd gofunc\nbun install --frozen-lockfile\nmake LOW_MEMORY=1 dev`;
export function Landing() {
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
          <section className="landing-section" id="inside">
            <div className="section-heading">
              <p className="landing-kicker">What you can inspect</p>
              <h2>
                Run an example.
                <br />
                Inspect its execution.
              </h2>
              <p>
                Change an example's code or parameters, then capture a run. Use the trace to see
                goroutine state changes and the profiles to find where the program spends time or
                allocates memory.
              </p>
            </div>
            <div className="landing-features">
              <article>
                <GitBranch size={23} />
                <h3>Run concurrency examples</h3>
                <p>
                  Run worker pools, fan-in, and other Go patterns. Switch between minimal,
                  realistic, and broken variants to inspect how their behavior differs.
                </p>
                <Link to="/lab">
                  Explore the laboratory <ArrowUpRight size={15} />
                </Link>
              </article>
              <article>
                <ScanLine size={23} />
                <h3>Inspect traces and profiles</h3>
                <p>
                  View goroutine state changes in a timeline. Inspect sampled CPU and memory use,
                  then follow captured stack frames to source lines when available.
                </p>
                <Link to="/lab">
                  Inspect an experiment <ArrowUpRight size={15} />
                </Link>
              </article>
              <article>
                <Terminal size={23} />
                <h3>Use your own Go project</h3>
                <p>
                  Use the local runner or CLI to inspect your repository with the Go toolchain.
                  Import existing captures into the browser without connecting a runner.
                </p>
                <Link to="/local">
                  Set up your runner <ArrowUpRight size={15} />
                </Link>
              </article>
            </div>
          </section>
          <section
            className="landing-section grid! grid-cols-1! items-start! gap-8! py-12! min-[1000px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]! min-[1000px]:gap-12!"
            id="local"
            aria-labelledby="local-title"
          >
            <div className="min-w-0 max-w-[440px]">
              <p className="landing-kicker mb-3!">Local setup</p>
              <h2
                id="local-title"
                className="mb-4! text-[clamp(28px,3.4vw,40px)]! font-medium! leading-[1.15]! tracking-[-0.035em]!"
              >
                Run Go on your machine.
              </h2>
              <p className="mb-6! text-[15px]! leading-[1.7]!">
                Build the runner, then open the browser lab to edit examples and capture their
                execution. Your computer compiles and runs the code.
              </p>
              <ol className="m-0 mb-6 list-none space-y-5 p-0 text-[14px] text-neutral-600">
                <li className="flex gap-3">
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-[11px] text-neutral-500"
                    aria-hidden="true"
                  >
                    1
                  </span>
                  <div>
                    <span className="block font-medium text-neutral-900">
                      Install the prerequisites
                    </span>
                    <span className="mt-1 block leading-relaxed">
                      Use Go 1.26.5 or later and Bun.
                    </span>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-[11px] text-neutral-500"
                    aria-hidden="true"
                  >
                    2
                  </span>
                  <div>
                    <span className="block font-medium text-neutral-900">
                      Start the browser lab
                    </span>
                    <span className="mt-1 block leading-relaxed">
                      Run the commands, then open{' '}
                      <code className="text-[12px]">http://127.0.0.1:7070</code>.
                    </span>
                  </div>
                </li>
              </ol>
              <a className="landing-text-link text-[14px]!" href={`${repository}#readme`}>
                Read the setup guide <ArrowUpRight size={15} />
              </a>
              <p className="mt-5! mb-0! text-[12px]! leading-relaxed! text-neutral-500!">
                Using the hosted lab? Open Runner settings there to connect your local runner.
              </p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/60 p-2 sm:p-3">
              <div className="flex items-center justify-between gap-3 px-2 pb-3 pt-1 text-[12px] text-neutral-500">
                <span className="inline-flex items-center gap-2">
                  <Terminal size={14} aria-hidden="true" /> From source
                </span>
                <span>Browser lab</span>
              </div>
              <CodeBlock
                code={commands}
                language="bash"
                filename="Install and run"
                mode="light"
                accent="#171717"
                showLineNumbers={false}
                className="w-full min-w-0 shadow-none! [&_pre]:w-full! [&_pre]:whitespace-pre-wrap! [&_pre]:text-[12px]! [&_pre]:leading-[1.9]! [&_pre>div>span]:min-w-0 [&_pre>div>span]:[overflow-wrap:anywhere]"
              />
              <p className="m-0! px-2 py-3 text-[12px]! leading-relaxed! text-neutral-500!">
                The low-memory build compiles one Go package at a time.
              </p>
              <div className="border-t border-neutral-200 px-2 pt-4 pb-2">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="m-0! text-[14px]! font-medium!">Prefer the terminal?</h3>
                  <span className="text-[11px] text-neutral-500">From the same checkout</span>
                </div>
                <CodeBlock
                  code="make LOW_MEMORY=1 tui"
                  language="bash"
                  filename="Launch the TUI"
                  mode="light"
                  accent="#171717"
                  showLineNumbers={false}
                  className="min-w-0 shadow-none! [&_pre]:w-full! [&_pre]:whitespace-pre-wrap! [&_pre]:text-[12px]! [&_pre>div>span]:min-w-0 [&_pre>div>span]:[overflow-wrap:anywhere]"
                />
              </div>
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
