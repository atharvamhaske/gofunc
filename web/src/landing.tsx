import { ArrowUpRight, ChevronDown, GitBranch, ScanLine, Terminal } from 'lucide-react';
import { useEffect } from 'react';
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
  useEffect(() => {
    const revealPolicy = () => {
      const id = window.location.hash.slice(1);
      if (id !== 'terms' && id !== 'data-policy') return;
      const policy = document.getElementById(id);
      policy?.setAttribute('open', '');
      policy?.scrollIntoView({ block: 'start' });
    };
    revealPolicy();
    window.addEventListener('hashchange', revealPolicy);
    return () => window.removeEventListener('hashchange', revealPolicy);
  }, []);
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
            description="Run your Go code locally to visualize goroutine activity and investigate leaks or blocked execution. Explore concurrency patterns with runtime traces and CPU and memory profiles."
          >
            <HeroDitheringContainer>
              <HeroDitheringVisual>
                <GopherDither />
              </HeroDitheringVisual>
              <HeroDitheringContent>
                <p className="landing-kicker">A little curiosity. A lot of goroutines.</p>
                <HeroDitheringHeading />
                <HeroDitheringDescription />
                <HeroDitheringActions />
              </HeroDitheringContent>
            </HeroDitheringContainer>
          </HeroDitheringRoot>
          <section className="landing-section" id="inside">
            <div className="section-heading">
              <p className="landing-kicker">FROM SOURCE TO SCHEDULER</p>
              <h2>
                Don’t just read about it.
                <br />
                Watch it happen.
              </h2>
              <p>
                A channel blocks. A goroutine wakes. A small change makes everything click. Bring
                your questions to the laboratory.
              </p>
            </div>
            <div className="landing-features">
              <article>
                <GitBranch size={23} />
                <h3>Learn the patterns</h3>
                <p>
                  Explore fan-in, worker pools, circuit breakers, and more. Compare minimal,
                  realistic, and intentionally broken examples.
                </p>
                <Link to="/lab">
                  Explore the laboratory <ArrowUpRight size={15} />
                </Link>
              </article>
              <article>
                <ScanLine size={23} />
                <h3>See the runtime</h3>
                <p>
                  Follow execution traces, inspect CPU and heap profiles, and connect waiting
                  goroutines to the source behind them.
                </p>
                <Link to="/lab">
                  Inspect an experiment <ArrowUpRight size={15} />
                </Link>
              </article>
              <article>
                <Terminal size={23} />
                <h3>Keep it local</h3>
                <p>
                  Run Go on your own machine. Use the browser, CLI, or terminal UI to investigate
                  code with the Go toolchain.
                </p>
                <Link to="/local">
                  Set up your runner <ArrowUpRight size={15} />
                </Link>
              </article>
            </div>
          </section>
          <section className="landing-section local-section" id="local">
            <div>
              <p className="landing-kicker">YOUR CODE. YOUR MACHINE.</p>
              <h2>
                Small setup.
                <br />
                Room to experiment.
              </h2>
              <p>
                Start the local server, open <code>localhost:7070</code>, and run your first
                experiment.
              </p>
              <p>
                The hosted website can also connect to your local runner through the laboratory’s
                Runner settings. Go compilation and execution happen on your computer.
              </p>
              <a className="landing-text-link" href={`${repository}#readme`}>
                Read the setup guide <ArrowUpRight size={16} />
              </a>
            </div>
            <div className="landing-terminal">
              <CodeBlock
                code={commands}
                language="bash"
                filename="Terminal"
                mode="light"
                accent="#171717"
                className="setup-codeblock"
              />
              <p>Requires Go 1.26.5+ and Bun. Low-memory build enabled.</p>
            </div>
          </section>
          <LandingFAQ />
          <section
            className="landing-section"
            id="troubleshooting"
            aria-labelledby="troubleshooting-title"
          >
            <div className="mx-auto max-w-[640px]">
              <p className="landing-kicker">WHEN SOMETHING GETS STUCK</p>
              <h2 id="troubleshooting-title">Get back to experimenting.</h2>
              <div className="space-y-2 [&_summary]:focus-visible:outline-2 [&_summary]:focus-visible:outline-blue-600">
                {[
                  [
                    'The runner will not connect',
                    'Start your local runner and keep its terminal open. In Runner settings, use the exact command shown for this website and paste the current session token. Check the address and port. If you restarted the runner, paste its new token.',
                  ],
                  [
                    'The browser blocks the connection',
                    'Check any local-network permission prompt and allow access only for a site you trust. The runner must allow the exact website origin, including its port. You can also open the UI served by your local runner instead of connecting from the hosted website.',
                  ],
                  [
                    'Some tools are unavailable',
                    'Invited runners support curated labs and a limited set of tools. Connect a local runner for your own repository and local toolchain features. Check that the Go toolchain required by the setup guide is installed.',
                  ],
                  [
                    'A capture will not open',
                    'Use a supported trace, profile, or exported gofunc report. Keep the original file and check the import error for details. A capture without source can still be inspected; the editor may show a separate scratch program.',
                  ],
                ].map(([question, answer]) => (
                  <details key={question} className="group rounded-lg bg-neutral-50 px-4 py-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-neutral-800 [&::-webkit-details-marker]:hidden">
                      {question}
                      <ChevronDown
                        size={16}
                        className="shrink-0 text-neutral-500 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mb-0! mt-3! text-[14px]! leading-[1.7]! text-neutral-600">
                      {answer}
                    </p>
                  </details>
                ))}
              </div>
              <a
                className="landing-text-link mt-5 inline-flex items-center gap-2"
                href={`${repository}/issues`}
              >
                Report a problem <ArrowUpRight size={15} />
              </a>
              <p className="mt-2! text-[12px]! text-neutral-500">
                Include your toolchain version and error message. Remove tokens, private code, and
                sensitive capture data before sharing.
              </p>
            </div>
          </section>
          <section className="landing-section" aria-label="Terms and data policy">
            <div className="mx-auto max-w-[640px] text-[14px] leading-[1.7] text-neutral-600 [&_summary]:focus-visible:outline-2 [&_summary]:focus-visible:outline-blue-600 [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-[15px] [&_h3]:font-medium [&_h3]:text-neutral-900 [&_p]:text-[14px]! [&_p]:leading-[1.7]!">
              <nav
                aria-label="Help and policies"
                className="mb-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-blue-600"
              >
                <a href="#troubleshooting">Troubleshooting</a>
                <a href="#terms">Terms of Use</a>
                <a href="#data-policy">Data Policy</a>
              </nav>
              <details id="terms" className="group scroll-mt-6 border-t border-neutral-200 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[18px] font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
                  Terms of Use
                  <ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3">
                  Updated 20 October 2026. gofunc is maintained by Atharva Mhaske as a tool for
                  learning about and investigating Go programs.
                </p>
                <h3>Use code you are authorized to run</h3>
                <p>
                  You are responsible for the code, commands, repositories, and captures you use. Do
                  not use the service to access systems without permission or disrupt another
                  person’s service. A local runner executes with your user permissions; only pair it
                  with websites and run programs you trust.
                </p>
                <h3>Understand the results</h3>
                <p>
                  Traces and profiles describe a particular run. Instrumentation adds overhead, and
                  results depend on your environment. Verify findings before relying on them for
                  production decisions. Availability and features may change; uninterrupted
                  operation and error-free results are not guaranteed.
                </p>
                <h3>Your work and third-party services</h3>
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
                    Atharva’s GitHub profile
                  </a>
                  . Do not post confidential information in public issues.
                </p>
              </details>
              <details
                id="data-policy"
                className="group scroll-mt-6 border-t border-neutral-200 py-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between text-[18px] font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
                  Data Policy
                  <ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3">
                  Updated 20 October 2026. This describes the current gofunc website and browser
                  workspace.
                </p>
                <h3>Code, captures, and runner tokens</h3>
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
                <h3>Waitlist and analytics</h3>
                <p>
                  If an email signup form is enabled, it sends your email to the deployment’s
                  configured signup service for launch updates. That service controls storage and
                  retention. When signup is unavailable, the waitlist links to the maintainer’s X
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
                <h3>Questions and deletion requests</h3>
                <p>
                  Contact the maintainer through{' '}
                  <a
                    className="text-blue-600 underline underline-offset-4"
                    href="https://github.com/atharvamhaske"
                  >
                    Atharva’s GitHub profile
                  </a>{' '}
                  to ask about signup data or arrange a private data request. Never publish tokens
                  or sensitive captures in a public issue. For a separately operated runner, contact
                  its operator about retained data.
                </p>
              </details>
            </div>
          </section>
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}
