import { type ReactNode, useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { gomaxprocsGuide, guideLinks, guidesIndex } from './guides/content';
import { GomaxprocsLab } from './guides/lab';
import type { Guide, GuideBlock } from './guides/types';
import { LandingHeader, LandingPrompt } from './landing';
import { applyMeta } from './route-meta';
import { CodeBlock } from './ui/code-block';
import { LandingFooter } from './ui/landing-footer';

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="landing-page">
      <div className="landing-frame">
        <LandingHeader />
        <main className="mx-auto w-full max-w-[880px] px-5 py-10 sm:px-8 sm:py-16">{children}</main>
        <LandingFooter />
        <LandingPrompt />
      </div>
    </div>
  );
}

function Inline({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] && match[2]) {
      const href = match[2];
      nodes.push(
        href.startsWith('/') ? (
          <Link key={key} to={href}>
            {match[1]}
          </Link>
        ) : href.startsWith('https://') ? (
          <a key={key} href={href}>
            {match[1]}
          </a>
        ) : (
          match[1]
        ),
      );
    } else if (match[3]) {
      nodes.push(<code key={key}>{match[3]}</code>);
    }
    key += 1;
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}

function Block({ block }: { block: GuideBlock }) {
  if (block.type === 'p' || block.type === 'note')
    return (
      <p>
        <Inline text={block.text} />
      </p>
    );
  if (block.type === 'h3') return <h3 id={block.id}>{block.text}</h3>;
  if (block.type === 'ul')
    return (
      <ul>
        {block.items.map((item) => (
          <li key={item}>
            <Inline text={item} />
          </li>
        ))}
      </ul>
    );
  if (block.type === 'ol')
    return (
      <ol>
        {block.items.map((item) => (
          <li key={item}>
            <Inline text={item} />
          </li>
        ))}
      </ol>
    );
  if (block.type === 'code')
    return (
      <CodeBlock
        className="mb-6"
        code={block.code}
        language={block.lang}
        filename={block.filename}
        accent="#2563eb"
        showLineNumbers={block.lang === 'go'}
      />
    );
  return (
    <div className="mb-6 overflow-x-auto">
      <table className="w-full border-collapse text-left text-[14px]">
        <caption className="mb-2 text-left text-[13px] text-neutral-500">
          {block.table.caption}
        </caption>
        <thead>
          <tr>
            {block.table.headers.map((header) => (
              <th
                key={header}
                className="border-b border-neutral-200 py-2 pr-3 font-medium dark:border-neutral-800"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.table.rows.map((row) => (
            <tr key={row.join('|')}>
              {row.map((cell) => (
                <td
                  key={cell}
                  className="border-b border-neutral-100 py-2 pr-3 dark:border-neutral-900"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuideArticle({ guide }: { guide: Guide }) {
  useEffect(() => {
    applyMeta({
      name: guide.h1,
      title: guide.title,
      description: guide.description,
      url: `https://gofunc.xyz${guide.path}`,
    });
    const image = 'https://gofunc.xyz/guides/gomaxprocs/og.jpg';
    const alt = 'Processor rows from recorded GOMAXPROCS 1 and 4 traces of the same Go CPU program';
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', image);
    document.querySelector('meta[property="og:image:alt"]')?.setAttribute('content', alt);
    document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', image);
    document.querySelector('meta[name="twitter:image:alt"]')?.setAttribute('content', alt);
  }, [guide]);
  return (
    <Shell>
      <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-neutral-500">
        <Link to="/">Home</Link>
        {' > '}
        <Link to="/guides">Guides</Link>
        {' > '}
        <span>GOMAXPROCS</span>
      </nav>
      <article className="text-[16px] leading-[1.8] text-neutral-700 dark:text-neutral-300 [&_a]:text-blue-600 [&_a]:underline-offset-4 hover:[&_a]:underline dark:[&_a]:text-blue-400 [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.88em] dark:[&_code]:bg-neutral-800 [&_h2]:mt-12 [&_h2]:scroll-mt-6 [&_h2]:mb-4 [&_h2]:text-[24px] [&_h2]:font-medium [&_h2]:tracking-tight [&_h2]:text-neutral-900 dark:[&_h2]:text-neutral-100 [&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:text-[18px] [&_h3]:font-medium [&_h3]:text-neutral-900 dark:[&_h3]:text-neutral-100 [&_li]:mb-2 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-5 [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="m-0 text-[clamp(30px,4.6vw,46px)] leading-[1.15] font-medium tracking-tight text-neutral-900 dark:text-neutral-100">
          {guide.h1}
        </h1>
        <p className="mt-4 text-[17px] leading-[1.6] text-neutral-600 dark:text-neutral-400">
          {guide.answer}
        </p>
        <p className="text-[13px] text-neutral-500">
          By {guide.author}. Updated <time dateTime={guide.dateModified}>{guide.dateModified}</time>
          . Checked with {guide.goVersionChecked}.
        </p>
        <GomaxprocsLab />
        <nav
          aria-label="On this page"
          className="mb-10 rounded-xl border border-neutral-200 px-4 py-3 dark:border-neutral-800"
        >
          <p className="mt-0 mb-2 font-mono text-[12px] tracking-[0.2em] text-neutral-500 uppercase">
            On this page
          </p>
          <ol>
            {guide.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
            <li>
              <a href="#frequently-asked-questions">Frequently asked questions</a>
            </li>
            <li>
              <a href="#sources-and-related-guides">Sources and related guides</a>
            </li>
          </ol>
        </nav>
        {guide.sections.map((section) => (
          <section key={section.id}>
            {section.id !== 'see-gomaxprocs-in-action' && <h2 id={section.id}>{section.title}</h2>}
            {section.blocks.map((block, index) => (
              <Block key={`${section.id}-${index}`} block={block} />
            ))}
          </section>
        ))}
        <h2 id="frequently-asked-questions">Frequently asked questions</h2>
        {guide.faq.map((item) => (
          <section key={item.question}>
            <h3>{item.question}</h3>
            <p>
              <Inline text={item.answer} />
            </p>
          </section>
        ))}
        <h2 id="sources-and-related-guides">Sources and related guides</h2>
        <ul>
          {guide.sources.map((source) => (
            <li key={source.href}>
              <a href={source.href}>{source.label}</a>
            </li>
          ))}
          {guide.related.map((link) => (
            <li key={link.href}>
              <Link to={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      </article>
    </Shell>
  );
}

export function GuidesIndex() {
  useEffect(() => {
    applyMeta({
      name: guidesIndex.h1,
      title: guidesIndex.title,
      description: guidesIndex.description,
      url: 'https://gofunc.xyz/guides',
    });
  }, []);
  return (
    <Shell>
      <h1 className="m-0 text-[clamp(30px,4.6vw,46px)] leading-[1.15] font-medium tracking-tight text-neutral-900 dark:text-neutral-100">
        {guidesIndex.h1}
      </h1>
      <p className="mt-4 text-[17px] text-neutral-600 dark:text-neutral-400">
        {guidesIndex.description}
      </p>
      <ul className="mt-8 list-none p-0">
        {guideLinks.map((guide) => (
          <li key={guide.path} className="border-t border-neutral-200 py-5 dark:border-neutral-800">
            <Link
              to={guide.path}
              className="text-[20px] font-medium text-neutral-900 no-underline hover:text-blue-600 dark:text-neutral-100"
            >
              {guide.h1}
            </Link>
            <p className="mt-2 mb-0 text-[15px] text-neutral-600 dark:text-neutral-400">
              {guide.summary}
            </p>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

export function GuidePage() {
  const { slug } = useParams();
  if (slug === gomaxprocsGuide.slug) return <GuideArticle guide={gomaxprocsGuide} />;
  return <Navigate to="/guides" replace />;
}
