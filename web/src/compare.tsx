import { ArrowUpRight, Check, Minus } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';
import { comparisons } from './compare-content';
import { LandingHeader } from './landing';
import { LandingFooter } from './ui/landing-footer';

const tints = [
  'border-blue-100 bg-sky-50 [--dot:#bcd3f5]',
  'border-violet-100 bg-violet-50 [--dot:#d6cbf5]',
  'border-amber-100 bg-amber-50 [--dot:#f1dca4]',
];

function Value({ value, ours }: { value: boolean | string; ours?: boolean }) {
  if (value === true)
    return (
      <span
        className={`inline-grid size-6 place-items-center rounded-full ${ours ? 'bg-blue-600 text-white' : 'bg-neutral-200 text-neutral-700'}`}
      >
        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
        <span className="sr-only">Yes</span>
      </span>
    );
  if (value === false)
    return (
      <span className="inline-grid size-6 place-items-center text-neutral-400">
        <Minus size={14} aria-hidden="true" />
        <span className="sr-only">No</span>
      </span>
    );
  return <span>{value}</span>;
}

export function ComparePage() {
  const { rival = '' } = useParams();
  const comparison = comparisons.find((item) => item.id === rival);
  if (!comparison) return <Navigate to="/vs/go-tool-trace" replace />;
  return (
    <div className="landing-page">
      <div className="landing-frame">
        <LandingHeader />
        <main>
          <section className="px-5 pt-12 pb-10 sm:px-11 sm:pt-20 sm:pb-14">
            <nav aria-label="Comparisons" className="mb-8 flex flex-wrap gap-2">
              {comparisons.map((item) => (
                <Link
                  key={item.id}
                  to={`/vs/${item.id}`}
                  aria-current={item.id === comparison.id ? 'page' : undefined}
                  className="rounded-full border border-neutral-200 px-3 py-1.5 text-[13px] text-neutral-600 no-underline motion-safe:transition-colors hover:border-neutral-300 hover:text-neutral-900 aria-[current=page]:border-blue-200 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-700"
                >
                  vs {item.rival}
                </Link>
              ))}
            </nav>
            <p className="landing-kicker mb-3!">Compare Go trace viewers</p>
            <h1 className="m-0 max-w-4xl font-[Geist_Pixel,var(--font-mono)] text-[clamp(36px,6vw,60px)] leading-[1.1] font-normal tracking-[-0.04em] text-balance">
              gofunc <span className="text-blue-600">vs</span> {comparison.rival}
            </h1>
            <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-neutral-600">
              {comparison.lede}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="landing-button primary no-underline" to="/lab">
                Open the trace viewer <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link className="landing-button no-underline" to="/local">
                Install the CLI
              </Link>
            </div>
          </section>

          <section className="landing-section" aria-labelledby="glance-title">
            <h2 id="glance-title">At a glance</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {comparison.highlights.map(([title, copy], index) => (
                <article
                  key={title}
                  className={`rounded-2xl border bg-[radial-gradient(var(--dot)_0.8px,transparent_1px)] bg-size-[10px_10px] p-5 ${tints[index % tints.length]}`}
                >
                  <h3 className="m-0 text-lg font-semibold tracking-tight text-slate-900">
                    {title}
                  </h3>
                  <p className="mt-2! mb-0! text-sm! leading-relaxed! text-slate-600!">{copy}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="landing-section" aria-labelledby="table-title">
            <h2 id="table-title">Feature by feature</h2>
            <div className="overflow-hidden rounded-2xl border border-neutral-200">
              <table className="w-full table-fixed border-collapse text-left text-[13px] sm:text-sm">
                <thead>
                  <tr className="border-b border-neutral-200">
                    <th
                      scope="col"
                      className="w-[38%] px-3 py-3 font-medium text-neutral-500 sm:px-5"
                    >
                      Feature
                    </th>
                    <th
                      scope="col"
                      className="bg-blue-50 px-3 py-3 font-semibold text-blue-700 sm:px-5"
                    >
                      gofunc
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold text-neutral-800 sm:px-5">
                      {comparison.rival}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.rows.map(([feature, ours, theirs]) => (
                    <tr key={feature} className="border-b border-neutral-100 last:border-0">
                      <th
                        scope="row"
                        className="px-3 py-3 align-top font-medium text-neutral-800 sm:px-5"
                      >
                        {feature}
                      </th>
                      <td className="bg-blue-50/60 px-3 py-3 align-top text-neutral-700 sm:px-5">
                        <Value value={ours} ours />
                      </td>
                      <td className="px-3 py-3 align-top text-neutral-600 sm:px-5">
                        <Value value={theirs} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            className="landing-section grid gap-3 md:grid-cols-2"
            aria-label="When to choose each"
          >
            {[
              { name: 'gofunc', reasons: comparison.chooseGofunc, ours: true },
              { name: comparison.rival, reasons: comparison.chooseRival, ours: false },
            ].map(({ name, reasons, ours }) => (
              <article
                key={name}
                className={`rounded-2xl border p-6 ${ours ? 'border-blue-100 bg-sky-50' : 'border-neutral-200 bg-neutral-50'}`}
              >
                <h2 className="text-2xl! tracking-tight!">Choose {name} when</h2>
                <ul className="m-0 grid list-none gap-3 p-0">
                  {reasons.map((reason) => (
                    <li
                      key={reason}
                      className="flex gap-3 text-[15px] leading-relaxed text-neutral-700"
                    >
                      <Check
                        size={16}
                        className={`mt-1 shrink-0 ${ours ? 'text-blue-600' : 'text-neutral-500'}`}
                        aria-hidden="true"
                      />
                      {reason}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>

          <section className="landing-section" aria-labelledby="faq-title">
            <h2 id="faq-title">Questions</h2>
            <div className="grid max-w-3xl gap-6">
              {comparison.faq.map(([question, answer]) => (
                <div key={question}>
                  <h3 className="m-0 text-[17px] font-semibold tracking-tight text-neutral-900">
                    {question}
                  </h3>
                  <p className="mt-1! mb-0!">{answer}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="landing-section flex flex-col items-start gap-5 bg-[radial-gradient(#d6e3f8_0.8px,transparent_1px)] bg-size-[10px_10px] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="mb-2!">Open your trace in the browser.</h2>
              <p className="mb-0!">Free and MIT licensed. Your file stays on your device.</p>
            </div>
            <Link className="landing-button primary shrink-0 no-underline" to="/lab">
              Open the trace viewer <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </section>
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}
