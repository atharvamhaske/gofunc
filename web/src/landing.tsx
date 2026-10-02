import { useState } from 'react';
import { ArrowUpRight, Check, Copy, GitBranch, ScanLine, Terminal } from 'lucide-react';
import { HeroDitheringRoot, HeroDitheringContainer, HeroDitheringContent, HeroDitheringHeading, HeroDitheringDescription, HeroDitheringActions, HeroDitheringBadges, HeroDitheringVisual } from './ui/hero-dithering';
import { GopherDither } from './ui/gopher-dither';
import './landing.css';
const repository = 'https://github.com/atharvamhaske/gofunc';
const commands = `git clone ${repository}.git\ncd gofunc\nbun install --frozen-lockfile\nmake LOW_MEMORY=1 dev`;
export function Landing() {
  const preview = new URLSearchParams(location.search).get('border-preview');
  const [border, setBorder] = useState(preview === 'ticks' ? 'ticks' : preview === 'pipes' ? 'pipes' : 'waves');
  const [copy, setCopy] = useState('Copy commands');
  async function copyCommands() {
    try { await navigator.clipboard.writeText(commands); setCopy('Copied'); }
    catch { setCopy('Select and copy the commands below'); }
  }
  return <div className="landing-page"><div className="landing-frame" data-border={border}>
    <header className="landing-nav"><a className="landing-brand" href="#" aria-label="gofunc.xyz home"><img src="/landing/stovepipe-hat.svg" width="28" height="28" alt=""/><span className="landing-wordmark">gofunc<span className="landing-domain">.xyz</span></span></a><nav aria-label="Main navigation"><a href="#inside">What’s inside</a><a href={repository}>GitHub <ArrowUpRight size={14}/></a><a className="landing-button" href="#lab">Open lab <ArrowUpRight size={15}/></a></nav></header>
    {preview !== null && <fieldset className="border-preview"><legend>Border preview</legend>{[['waves', 'Goroutine waves'], ['pipes', 'Channel pipes'], ['ticks', 'Select ticks']].map(([value, label]) => <label key={value}><input type="radio" name="border-preview" value={value} checked={border === value} onChange={() => setBorder(value)}/>{label}</label>)}</fieldset>}
    <main>
      <HeroDitheringRoot title="Go concurrency." subtitle="Made visible." description="Follow the goroutines. Find the bottleneck. Understand what your code is really doing, with a hands-on laboratory for the Go runtime.">
        <HeroDitheringContainer><HeroDitheringContent><p className="landing-kicker">A little curiosity. A lot of goroutines.</p><HeroDitheringHeading/><HeroDitheringDescription/><HeroDitheringActions/><HeroDitheringBadges/></HeroDitheringContent><HeroDitheringVisual><GopherDither/></HeroDitheringVisual></HeroDitheringContainer>
      </HeroDitheringRoot>
      <section className="landing-section" id="inside"><div className="section-heading"><p className="landing-kicker">FROM SOURCE TO SCHEDULER</p><h2>Don’t just read about it.<br/>Watch it happen.</h2><p>A channel blocks. A goroutine wakes. A small change makes everything click. Bring your questions to the laboratory.</p></div>
        <div className="landing-features"><article><GitBranch size={23}/><h3>Learn the patterns</h3><p>Explore fan-in, worker pools, circuit breakers, and more. Compare minimal, realistic, and intentionally broken examples.</p><a href="#lab">Explore the laboratory <ArrowUpRight size={15}/></a></article><article><ScanLine size={23}/><h3>See the runtime</h3><p>Follow execution traces, inspect CPU and heap profiles, and connect waiting goroutines to the source behind them.</p><a href="#lab">Inspect an experiment <ArrowUpRight size={15}/></a></article><article><Terminal size={23}/><h3>Keep it local</h3><p>Run Go on your own machine. Use the browser, CLI, or terminal UI to investigate code with the Go toolchain.</p><a href="#local">Set up your runner <ArrowUpRight size={15}/></a></article></div>
      </section>
      <section className="landing-section local-section" id="local"><div><p className="landing-kicker">YOUR CODE. YOUR MACHINE.</p><h2>Small setup.<br/>Room to experiment.</h2><p>Start the local server, open <code>localhost:7070</code>, and run your first experiment.</p><p>The hosted website can also connect to your local runner through the laboratory’s Runner settings. Go compilation and execution happen on your computer.</p><a className="landing-text-link" href={`${repository}#readme`}>Read the setup guide <ArrowUpRight size={16}/></a></div><div className="landing-terminal"><div className="terminal-heading"><span>Terminal</span><button type="button" onClick={copyCommands}>{copy === 'Copied' ? <Check size={14}/> : <Copy size={14}/>}<span aria-live="polite">{copy}</span></button></div><pre><code>{commands}</code></pre><p>Requires Go 1.26.5+ and Bun. Low-memory build enabled.</p></div></section>
      <section className="landing-section landing-faq"><h2>A few things to know.</h2><details><summary>Does my code run in the browser?</summary><p>Go programs run through the local Go runner. The browser can parse imported trace artifacts with WebAssembly. It does not compile and execute your Go programs.</p></details><details><summary>Can I use this with my own code?</summary><p>Yes. Use the local CLI to inspect a project, or import supported trace and profile artifacts into the laboratory. Start with the repository’s setup guide for commands and supported inputs.</p></details><details><summary>What can I learn beyond concurrency?</summary><p>Explore profiling, race detection, compiler diagnostics, and links to Go kata and Fly.io distributed systems challenges. The Fly.io challenges use their own Maelstrom workflow.</p></details></section>
    </main><footer className="landing-footer"><div className="footer-maker"><span>Made by <a href="https://github.com/atharvamhaske">Atharva Mhaske</a></span><span className="footer-note">© {new Date().getFullYear()} Atharva Mhaske</span></div><a href="https://github.com/egonelbre/gophers">Gopher by Egon Elbre · CC0</a><a href={repository}>View source <ArrowUpRight size={14}/></a></footer>
  </div></div>;
}
