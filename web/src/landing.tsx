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
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}
