import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { marked } from 'marked';
import { defineConfig, type Plugin } from 'vite';
import labs from './internal/labs/catalog.json' with { type: 'json' };
import {
  allTags,
  type BlogPost,
  formatDate,
  parsePost,
  publishedPosts,
  tagSlug,
} from './web/src/blog/parse.ts';
import challengesData from './web/src/challenges.json' with { type: 'json' };
import { type Comparison, comparisons } from './web/src/compare-content.ts';
import { gomaxprocsGuide, guidesIndex } from './web/src/guides/content.ts';
import {
  guideArticleHTML,
  guideMarkdown,
  guidesIndexHTML,
  guidesIndexMarkdown,
} from './web/src/guides/html.ts';
import { readTraceMarkdown } from './web/src/guides/read-trace.md.ts';
import { readTraceGuide } from './web/src/guides/read-trace-content.ts';
import {
  blogMeta,
  blogTagMeta,
  type Challenge,
  challengeMeta,
  challengeSlug,
  challengeTestCommand,
  labMeta,
  pageMeta,
  pagePaths,
} from './web/src/route-meta.ts';
import { comparison, pageCopy } from './web/src/seo-content.ts';
import {
  comparisonCopy,
  extraCopy,
  formatsTable,
  limits,
  noJsNote,
  openSteps,
  recordFromCLI,
  recordFromProgram,
  recordFromTest,
  recordFromTestAlt,
  relatedLinks,
  sampleSummary,
  sampleTracePath,
  traceViewerDescription,
  traceViewerFaq,
  traceViewerGoVersion,
  traceViewerH1,
  traceViewerLede,
  traceViewerMarkdown,
  traceViewerTitle,
  traceViewerUpdated,
  troubleshooting,
} from './web/src/trace-viewer-content.ts';

const challenges: Challenge[] = challengesData;

type Meta = ReturnType<typeof pageMeta>;
type Page = {
  path: string;
  meta: Meta;
  body: string;
  schema: object[];
  lastmod?: string;
  text: string;
  image?: { url: string; alt: string };
};

const shareImage = {
  url: 'https://gofunc.xyz/landing/share.png',
  alt: 'The blue gopher perched on the gofunc.xyz footer wordmark. Stay curious. See what runs underneath.',
};

// Each post ships a 1200x630 og.jpg next to its cover for link previews.
function ogImage(post: BlogPost) {
  const path = `${post.image.slice(0, post.image.lastIndexOf('/'))}/og.jpg`;
  if (!existsSync(`web/public${path}`))
    throw new Error(`Blog post ${post.slug} needs a 1200x630 social image at web/public${path}`);
  return { url: `https://gofunc.xyz${path}`, alt: post.imageAlt };
}

const site = 'https://gofunc.xyz';
// The footer section page and the 404 page stay reachable but out of search results.
const noindexPaths = new Set(['/footer', '/404']);
const indexedPaths = pagePaths.filter((path) => !noindexPaths.has(path));
const escapeHTML = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const link = (path: string, name: string) => `<a href="${path}">${escapeHTML(name)}</a>`;

function lastModified(...files: string[]) {
  try {
    return (
      execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], {
        encoding: 'utf8',
      }).trim() || undefined
    );
  } catch {
    return undefined;
  }
}

function imageSize(file: string) {
  const png = readFileSync(`web/public/screens/${file}`);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

function nameOf(path: string) {
  if (path.startsWith('/labs/')) {
    const lab = labs.find((item) => `/labs/${item.id}` === path);
    if (lab) return labMeta(lab).name;
  }
  if (path.startsWith('/challenges/')) {
    const challenge = challenges.find((item) => `/challenges/${challengeSlug(item)}` === path);
    if (challenge) return challengeMeta(challenge).name;
  }
  return pageMeta(path).name;
}

function breadcrumbs(path: string, meta: Meta) {
  const trail: [string, string][] = [[`${site}/`, 'gofunc.xyz']];
  if (path.startsWith('/lab/') || path.startsWith('/labs/'))
    trail.push([`${site}/lab`, pageMeta('/lab').name]);
  if (path.startsWith('/labs/')) trail.push([`${site}/lab/learn`, pageMeta('/lab/learn').name]);
  if (path.startsWith('/challenges/'))
    trail.push([`${site}/lab/challenges`, pageMeta('/lab/challenges').name]);
  if (path.startsWith('/blog/')) trail.push([`${site}/blog`, 'Blog']);
  if (path.startsWith('/guides/')) trail.push([`${site}/guides`, 'Guides']);
  trail.push([meta.url, meta.name]);
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([item, name], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item,
    })),
  };
}

function faqSchema(faq: [string, string][]) {
  if (!faq.length) return [];
  return [
    {
      '@type': 'FAQPage',
      mainEntity: faq.map(([name, text]) => ({
        '@type': 'Question',
        name,
        acceptedAnswer: { '@type': 'Answer', text },
      })),
    },
  ];
}

function softwareApplication(page: Pick<Page, 'meta' | 'image'>) {
  return {
    '@type': 'SoftwareApplication',
    name: page.meta.name,
    url: page.meta.url,
    description: page.meta.description,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'macOS, Linux',
    isAccessibleForFree: true,
    license: 'https://opensource.org/licenses/MIT',
    codeRepository: 'https://github.com/atharvamhaske/gofunc',
    sameAs: [
      'https://github.com/atharvamhaske/gofunc',
      'https://pkg.go.dev/github.com/atharvamhaske/gofunc',
    ],
    screenshot: page.image?.url ?? `${site}/screens/timeline.png`,
    downloadUrl: 'https://github.com/atharvamhaske/gofunc/releases',
    installUrl: `${site}/local`,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@id': `${site}/#author` },
  };
}

function labMarkdown(lab: (typeof labs)[number]) {
  const related = labs.filter((item) => item.category === lab.category && item.id !== lab.id);
  const sections = [
    lab.description,
    '',
    '## Predict first',
    lab.question,
    '',
    '## The program',
    '```go',
    lab.variants.minimal.trimEnd(),
    '```',
    '',
    '## What happens',
    lab.answer,
    `Flow: ${lab.diagram}`,
    '',
    '## Realistic and broken variants',
    lab.productionNote,
    'The broken variant removes a guarantee the minimal one relies on, so you can watch the failure in a trace.',
    '',
    '## Experiments',
    ...lab.experiments.map((item) => `- ${item}`),
    '',
    '## Exercise',
    lab.exercise,
    '',
    '## Run it',
    `Open this page with JavaScript to run the lab in the browser workspace, or run gofunc lab ${lab.id} -mode trace with the gofunc CLI and open the report.`,
    '',
    '## References',
    ...lab.references.map((url) => `- ${url}`),
  ];
  if (related.length)
    sections.push(
      '',
      `## More ${lab.category} labs`,
      ...related.map((item) => `- [${item.title}](${site}/labs/${item.id})`),
    );
  sections.push('', `[All Go concurrency labs](${site}/lab/learn)`);
  return sections.join('\n');
}

const about =
  '<p>gofunc.xyz is a free, open source Go runtime lab under the MIT license, built by Atharva Mhaske. Source code: <a href="https://github.com/atharvamhaske/gofunc">github.com/atharvamhaske/gofunc</a>.</p>';
const siteNav = `<nav aria-label="Site">${list(['/', '/lab', '/lab/learn', '/guides', '/lab/challenges', '/local'].map((path) => link(path, nameOf(path))))}</nav>`;

function traceViewerPage(): Page {
  const meta = pageMeta('/lab');
  const code = (text: string) => `<pre><code>${escapeHTML(text)}</code></pre>`;
  const parts = [
    `<nav aria-label="Breadcrumb"><a href="/">Home</a> / Go trace file viewer</nav>`,
    `<h1>${escapeHTML(traceViewerH1)}</h1>`,
    `<p>${escapeHTML(traceViewerLede)}</p>`,
    `<p>Atharva Mhaske. Updated ${escapeHTML(traceViewerUpdated)}. Checked with ${escapeHTML(traceViewerGoVersion)}.</p>`,
    '<h2>Drop a Go trace file</h2>',
    '<p>Choose a .trace, .out, gofunc JSON or pprof file, or drop it onto the viewer. Parsing stays in this browser. The file is not uploaded. Files can be up to 64 MiB. The viewer is free and needs no signup.</p>',
    `<p><a href="${sampleTracePath}" download>Download the sample Worker Pool trace</a></p>`,
    `<p>${escapeHTML(noJsNote)}</p>`,
    '<h2>Sample: Worker Pool trace</h2>',
    `<p>Recorded from the Worker Pool lab with 8 jobs, 3 workers, buffer size 2 and delay 8 ms.</p>`,
    `<img src="/screens/trace-viewer-sample.png" alt="Worker Pool goroutine timeline with a labelled sleep interval and call stack" width="1200" height="750">`,
    `<p>File ${escapeHTML(sampleSummary.file)}. Capture duration ${escapeHTML(sampleSummary.duration)}. ${sampleSummary.goroutines} goroutines. ${sampleSummary.events} events.</p>`,
    '<p>Largest cumulative wait reasons. These sums can overlap and exceed elapsed time.</p>',
    list(sampleSummary.waits.map(([reason, time]) => `${escapeHTML(reason)}: ${escapeHTML(time)}`)),
    `<p>${escapeHTML(sampleSummary.observation)}</p>`,
    '<h2>How to open a Go trace file</h2>',
    `<ol>${openSteps.map((step) => `<li>${escapeHTML(step)}</li>`).join('')}</ol>`,
    `<p>Accepted formats are .trace, .out and gofunc JSON. pprof files can also be opened. For profiles, use the <a href="/lab/profiles">pprof viewer</a>.</p>`,
    '<h2>How to record a Go execution trace</h2>',
    '<h3>From a test</h3>',
    `<p>Run <code>${escapeHTML(recordFromTest)}</code> and replace <code>./pkg</code> with your package path. Official docs also show <code>${escapeHTML(recordFromTestAlt)}</code>.</p>`,
    '<h3>From a program</h3>',
    '<p>Write the trace to a local file, then stop tracing so the runtime flushes it.</p>',
    code(recordFromProgram),
    '<h3>From a running service</h3>',
    '<p>If the process imports net/http/pprof, it can expose /debug/pprof/trace. gofunc can attach to a running service. See <a href="/local">local setup</a>. Do not expose pprof endpoints publicly.</p>',
    '<h3>With the gofunc CLI</h3>',
    `<p><code>${escapeHTML(recordFromCLI)}</code></p>`,
    ...extraCopy.map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`),
    '<h2>What the viewer shows</h2>',
    '<h3>Goroutine timeline</h3>',
    '<p>One row per goroutine. Each interval is running, runnable, in a syscall, or waiting. Select an interval to read its duration, wait reason and stack, then step between intervals or zoom.</p>',
    '<h3>Wait reasons</h3>',
    '<p>Waiting intervals are labelled with reasons such as chan receive, select, sleep and sync.</p>',
    '<h3>Processors, memory and GC</h3>',
    '<p>After a trace opens, switch to the scheduler view for processor rows, or the memory view for heap and GC samples from the same capture. Runtime goroutines can be hidden or included.</p>',
    '<h2>Supported files and limits</h2>',
    `<table><thead><tr><th>Input</th><th>Where it comes from</th><th>Result</th></tr></thead><tbody>${formatsTable
      .map(
        ([input, from, result]) =>
          `<tr><td>${escapeHTML(input)}</td><td>${escapeHTML(from)}</td><td>${escapeHTML(result)}</td></tr>`,
      )
      .join('')}</tbody></table>`,
    list(limits.map(escapeHTML)),
    '<h2>If your trace does not open</h2>',
    ...troubleshooting.flatMap(([title, copy]) => [
      `<h3>${escapeHTML(title)}</h3>`,
      `<p>${escapeHTML(copy)}</p>`,
    ]),
    '<h2>gofunc, go tool trace or Gotraceui?</h2>',
    `<p>${escapeHTML(comparisonCopy)}</p>`,
    '<p>Read <a href="/vs/go-tool-trace">gofunc vs go tool trace</a> and <a href="/vs/gotraceui">gofunc vs Gotraceui</a>.</p>',
    '<h2>Frequently asked questions</h2>',
    ...traceViewerFaq.flatMap(([question, answer]) => [
      `<h3>${escapeHTML(question)}</h3>`,
      `<p>${escapeHTML(answer)}</p>`,
    ]),
    '<h2>Related tools and guides</h2>',
    list(relatedLinks.map(([path, label]) => link(path, label))),
  ];
  const schema = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${site}/` },
        { '@type': 'ListItem', position: 2, name: 'Go trace file viewer', item: `${site}/lab` },
      ],
    },
    {
      '@type': 'WebApplication',
      name: 'Go Trace File Viewer',
      url: `${site}/lab`,
      description: traceViewerDescription,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any modern web browser',
      browserRequirements: 'Requires a modern browser with JavaScript and WebAssembly.',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      license: 'https://opensource.org/licenses/MIT',
      author: { '@id': `${site}/#author` },
      isPartOf: { '@id': `${site}/#website` },
    },
    {
      '@type': 'FAQPage',
      mainEntity: traceViewerFaq.map(([question, answer]) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    },
    {
      '@type': 'HowTo',
      name: 'How to open a Go trace file',
      step: openSteps.map((text, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        text,
      })),
    },
  ];
  return {
    path: '/lab',
    meta: { ...meta, title: traceViewerTitle, description: traceViewerDescription },
    body: parts.join(''),
    schema,
    lastmod: lastModified(
      'web/src/trace-viewer-content.ts',
      'web/src/trace-viewer.tsx',
      'web/src/route-meta.ts',
    ),
    text: traceViewerMarkdown(),
    image: {
      url: `${site}/screens/trace-viewer-og.png`,
      alt: 'Worker Pool goroutine timeline with labelled chan receive and sleep waits, and a selected sleep interval',
    },
  };
}

function toolPage(path: string): Page {
  const meta = pageMeta(path);
  const copy = pageCopy[path] ?? { body: [], faq: [], related: [] };
  const parts = [`<h1>${escapeHTML(meta.name)}</h1>`, `<p>${escapeHTML(meta.description)}</p>`];
  parts.push(...copy.body.map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`));
  if (copy.image) {
    const [file, alt] = copy.image;
    const { width, height } = imageSize(file);
    parts.push(
      `<img src="/screens/${file}" alt="${escapeHTML(alt)}" width="${width}" height="${height}" loading="lazy">`,
    );
  }
  if (copy.faq.length) {
    parts.push('<h2>Questions</h2>');
    for (const [question, answer] of copy.faq)
      parts.push(`<h3>${escapeHTML(question)}</h3><p>${escapeHTML(answer)}</p>`);
  }
  if (path === '/lab/learn' || path === '/lab/interview') {
    parts.push(`<h2>${labs.length} Go concurrency labs</h2>`);
    for (const category of [...new Set(labs.map((lab) => lab.category))]) {
      const items = labs.filter((lab) => lab.category === category);
      parts.push(
        `<h3>${escapeHTML(category)}</h3>`,
        list(
          items.map((lab) => `${link(`/labs/${lab.id}`, lab.title)}: ${escapeHTML(lab.question)}`),
        ),
      );
    }
  }
  if (path === '/lab/challenges') {
    for (const track of [...new Set(challenges.map((challenge) => challenge.track))]) {
      parts.push(`<h2>${track === 'Fly.io' ? 'Fly.io Gossip Glomers' : 'Go Katas'}</h2>`);
      const items = challenges.filter((challenge) => challenge.track === track);
      parts.push(
        list(
          items.map(
            (challenge) =>
              `${link(`/challenges/${challengeSlug(challenge)}`, challengeMeta(challenge).name)} (${escapeHTML(challenge.category)})`,
          ),
        ),
      );
    }
  }
  if (copy.related.length)
    parts.push(
      '<h2>Related</h2>',
      list(copy.related.map((related) => link(related, nameOf(related)))),
    );
  const schema: object[] = [
    ...(path.startsWith('/lab') ? [breadcrumbs(path, meta)] : []),
    ...faqSchema(copy.faq),
  ];
  const text = [
    meta.description,
    ...copy.body,
    ...copy.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`),
  ].join('\n\n');
  return {
    path,
    meta,
    body: parts.join(''),
    schema,
    lastmod: lastModified('web/src/seo-content.ts', 'web/src/route-meta.ts'),
    text,
  };
}

function labPage(lab: (typeof labs)[number]): Page {
  const meta = labMeta(lab);
  const related = labs.filter((item) => item.category === lab.category && item.id !== lab.id);
  const parts = [
    `<h1>${escapeHTML(meta.name)}</h1>`,
    `<p>${escapeHTML(lab.description)}</p>`,
    `<h2>Predict first</h2><p>${escapeHTML(lab.question)}</p>`,
    `<h2>The program</h2><pre><code>${escapeHTML(lab.variants.minimal)}</code></pre>`,
    `<h2>What happens</h2><p>${escapeHTML(lab.answer)}</p><p>Flow: ${escapeHTML(lab.diagram)}</p>`,
    `<h2>Realistic and broken variants</h2><p>${escapeHTML(lab.productionNote)}</p><p>The broken variant removes a guarantee the minimal one relies on, so you can watch the failure in a trace.</p>`,
    `<h2>Experiments</h2>${list(lab.experiments.map(escapeHTML))}`,
    `<h2>Exercise</h2><p>${escapeHTML(lab.exercise)}</p>`,
    `<h2>Run it</h2><p>Open this page with JavaScript to run the lab in the browser workspace, or run gofunc lab ${escapeHTML(lab.id)} -mode trace with the gofunc CLI and open the report.</p>`,
    `<h2>References</h2>${list(lab.references.map((url) => `<a href="${escapeHTML(url)}">${escapeHTML(url)}</a>`))}`,
  ];
  if (related.length)
    parts.push(
      `<h2>More ${escapeHTML(lab.category)} labs</h2>`,
      list(related.map((item) => link(`/labs/${item.id}`, item.title))),
    );
  parts.push(`<p>${link('/lab/learn', 'All Go concurrency labs')}</p>`);
  if (lab.id === 'work-stealing' || lab.id === 'worker-pool')
    parts.push(
      `<p>See ${link('/guides/gomaxprocs', 'what GOMAXPROCS controls')} with recorded traces of this program at GOMAXPROCS 1 and 4.</p>`,
    );
  const schema = [
    breadcrumbs(`/labs/${lab.id}`, meta),
    {
      '@type': 'LearningResource',
      name: meta.name,
      description: meta.description,
      url: meta.url,
      learningResourceType: 'Interactive lab',
      teaches: lab.title,
      educationalLevel: lab.category,
      inLanguage: 'en',
      isAccessibleForFree: true,
      author: { '@id': `${site}/#author` },
    },
  ];
  return {
    path: `/labs/${lab.id}`,
    meta,
    body: parts.join(''),
    schema,
    lastmod: lastModified('internal/labs/catalog.json'),
    text: labMarkdown(lab),
  };
}

function challengePage(challenge: Challenge): Page {
  const meta = challengeMeta(challenge);
  const gossip = challenge.track === 'Fly.io';
  const inlineKata = !gossip && !challenge.url;
  const raceCmd = challengeTestCommand(challenge, false).join(' ');
  const traceCmd = challengeTestCommand(challenge, true).join(' ');
  const steps = gossip
    ? [
        'Follow the Fly.io setup guide to install Maelstrom and its dependencies.',
        'Implement this stage in Go. Keep protocol messages on stdout and diagnostics on stderr.',
        "Build your node and run the evaluation command from the challenge's specification, then read Maelstrom's results.",
        'Capture a Go execution trace or pprof profile from each instrumented node, import them into gofunc, and use the Distributed view to follow request IDs.',
      ]
    : inlineKata
      ? [
          'Create or open a local Go module (go mod init example.com/kata) and implement the requirements.',
          `Run the tests with the race detector: ${raceCmd}.`,
          `Capture a trace of the tests with gofunc trace -- ${traceCmd} and inspect goroutines, waits and leaks in the lab.`,
        ]
      : [
          `Clone the exercises: git clone https://github.com/MedUnes/go-kata.git, then open ${challenge.path}.`,
          'Read its README for the requirements and write your solution.',
          `Run the tests with the race detector: go test -race ./${challenge.path}.`,
          `Capture a trace of the tests with gofunc trace -dir go-kata -- go test ./${challenge.path} and inspect goroutines, waits and leaks in the lab.`,
        ];
  const related = challenges.filter(
    (item) => item.category === challenge.category && item.id !== challenge.id,
  );
  const parts = [`<h1>${escapeHTML(meta.name)}</h1>`, `<p>${escapeHTML(meta.description)}</p>`];
  if (challenge.url) {
    parts.push(
      `<p>Read the full challenge statement at <a href="${escapeHTML(challenge.url)}">${escapeHTML(challenge.url)}</a>.</p>`,
    );
  }
  if (challenge.why) {
    parts.push(`<h2>The Why</h2><p>${escapeHTML(challenge.why)}</p>`);
  }
  if (challenge.scenario) {
    parts.push(`<h2>The Scenario</h2><p>${escapeHTML(challenge.scenario)}</p>`);
  }
  if (challenge.challenges?.length) {
    parts.push(`<h2>Challenges</h2>${list(challenge.challenges.map(escapeHTML))}`);
  }
  if (challenge.requirements?.length) {
    parts.push(`<h2>Requirements</h2>${list(challenge.requirements.map(escapeHTML))}`);
  }
  if (challenge.constraints?.length) {
    parts.push(`<h2>Constraints</h2>${list(challenge.constraints.map(escapeHTML))}`);
  }
  if (challenge.selfCorrection?.length) {
    parts.push(`<h2>Self-Correction</h2>${list(challenge.selfCorrection.map(escapeHTML))}`);
  }
  parts.push(
    `<h2>Practise it with gofunc</h2><ol>${steps.map((step) => `<li>${escapeHTML(step)}</li>`).join('')}</ol>`,
  );
  if (related.length)
    parts.push(
      `<h2>More ${escapeHTML(challenge.category)} challenges</h2>`,
      list(
        related.map((item) => link(`/challenges/${challengeSlug(item)}`, challengeMeta(item).name)),
      ),
    );
  parts.push(`<p>${link('/lab/challenges', 'All Go challenges')}</p>`);
  const path = `/challenges/${challengeSlug(challenge)}`;
  return {
    path,
    meta,
    body: parts.join(''),
    schema: [breadcrumbs(path, meta)],
    lastmod: lastModified('web/src/challenges.json'),
    text: challenge.scenario ?? meta.description,
  };
}

function comparePage(comparison: Comparison): Page {
  const path = `/vs/${comparison.id}`;
  const meta = pageMeta(path);
  const cell = (value: boolean | string) =>
    value === true ? 'Yes' : value === false ? 'No' : escapeHTML(value);
  const others = comparisons.filter((item) => item.id !== comparison.id);
  const parts = [
    `<h1>${escapeHTML(meta.name)}</h1>`,
    `<p>${escapeHTML(comparison.lede)}</p>`,
    ...comparison.highlights.map(
      ([title, copy]) => `<h2>${escapeHTML(title)}</h2><p>${escapeHTML(copy)}</p>`,
    ),
    `<table><thead><tr><th>Feature</th><th>gofunc</th><th>${escapeHTML(comparison.rival)}</th></tr></thead>${comparison.groups.map(([group, rows]) => `<tbody><tr><th colspan="3">${escapeHTML(group)}</th></tr>${rows.map(([feature, ours, theirs]) => `<tr><td>${escapeHTML(feature)}</td><td>${cell(ours)}</td><td>${cell(theirs)}</td></tr>`).join('')}</tbody>`).join('')}</table>`,
    `<h2>Choose gofunc when</h2>${list(comparison.chooseGofunc.map(escapeHTML))}`,
    `<h2>Choose ${escapeHTML(comparison.rival)} when</h2>${list(comparison.chooseRival.map(escapeHTML))}`,
    '<h2>Questions</h2>',
    ...comparison.faq.map(([q, a]) => `<h3>${escapeHTML(q)}</h3><p>${escapeHTML(a)}</p>`),
    `<h2>More comparisons</h2>${list(others.map((item) => link(`/vs/${item.id}`, item.name)))}`,
    `<p>${link('/lab', 'Open the Go trace viewer')}</p>`,
    comparison.id === 'go-tool-trace'
      ? `<p>${link('/guides/how-to-read-go-tool-trace', 'How to read a Go execution trace')}</p>`
      : '',
  ];
  const text = [
    comparison.lede,
    ...comparison.highlights.map(([title, copy]) => `${title}: ${copy}`),
    ...comparison.groups
      .flatMap(([, rows]) => rows)
      .map(
        ([feature, ours, theirs]) =>
          `- ${feature}: gofunc ${cell(ours)}; ${comparison.rival} ${cell(theirs)}`,
      ),
    `Choose gofunc when: ${comparison.chooseGofunc.join(' ')}`,
    `Choose ${comparison.rival} when: ${comparison.chooseRival.join(' ')}`,
    ...comparison.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`),
  ].join('\n');
  const lastmod = lastModified('web/src/compare-content.ts');
  const schema = [
    breadcrumbs(path, meta),
    {
      '@type': 'TechArticle',
      headline: meta.name,
      description: meta.description,
      url: meta.url,
      inLanguage: 'en',
      dateModified: lastmod,
      author: { '@id': `${site}/#author` },
    },
    ...faqSchema(comparison.faq),
  ];
  return { path, meta, body: parts.join(''), schema, lastmod, text };
}

const posts = publishedPosts(
  readdirSync('web/src/blog/posts')
    .filter((file) => file.endsWith('.md'))
    .map((file) =>
      parsePost(file.slice(0, -3), readFileSync(`web/src/blog/posts/${file}`, 'utf8')),
    ),
);

function postCard(post: BlogPost) {
  return `<li>${link(`/blog/${post.slug}`, post.title)}: ${escapeHTML(post.description)} (${formatDate(post.date)})</li>`;
}

function blogIndexPage(tag?: string): Page {
  const meta = tag ? blogTagMeta(tag, tagSlug(tag)) : pageMeta('/blog');
  const path = tag ? `/blog/tag/${tagSlug(tag)}` : '/blog';
  const shown = tag ? posts.filter((post) => post.tags.includes(tag)) : posts;
  const body = [
    `<h1>${escapeHTML(meta.name)}</h1>`,
    `<p>${escapeHTML(meta.description)}</p>`,
    `<ul>${shown.map(postCard).join('')}</ul>`,
    `<h2>Topics</h2>${list(allTags(posts).map((item) => link(`/blog/tag/${tagSlug(item)}`, item)))}`,
  ].join('');
  const schema: object[] = [
    breadcrumbs(path, meta),
    {
      '@type': tag ? 'CollectionPage' : 'Blog',
      name: meta.name,
      description: meta.description,
      url: meta.url,
      blogPost: shown.map((post) => ({
        '@type': 'BlogPosting',
        headline: post.title,
        url: `${site}/blog/${post.slug}`,
      })),
    },
  ];
  return {
    path,
    meta,
    body,
    schema,
    lastmod: shown
      .map((post) => post.updated ?? post.date)
      .sort()
      .at(-1),
    text: meta.description,
  };
}

function blogPostPage(post: BlogPost): Page {
  const meta = blogMeta(post);
  const path = `/blog/${post.slug}`;
  const body = [
    `<h1>${escapeHTML(post.title)}</h1>`,
    `<p>${escapeHTML(post.description)}</p>`,
    `<p>${formatDate(post.date)}. Topics: ${post.tags.map((tag) => link(`/blog/tag/${tagSlug(tag)}`, tag)).join(', ')}</p>`,
    marked.parse(post.body) as string,
    `<p>${link('/blog', 'All blog posts')}</p>`,
  ].join('');
  const schema = [
    breadcrumbs(path, meta),
    {
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      url: meta.url,
      mainEntityOfPage: meta.url,
      image: `${site}${post.image}`,
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      keywords: post.tags.join(', '),
      inLanguage: 'en',
      author: { '@id': `${site}/#author` },
      publisher: { '@id': `${site}/#author` },
    },
  ];
  return {
    path,
    meta,
    body,
    schema,
    lastmod: post.updated ?? post.date,
    text: `${post.description}\n\n${post.body}`,
    image: ogImage(post),
  };
}

function guidesIndexPage(): Page {
  const meta = {
    name: guidesIndex.h1,
    title: guidesIndex.title,
    description: guidesIndex.description,
    url: `${site}/guides`,
  };
  return {
    path: '/guides',
    meta,
    body: guidesIndexHTML(),
    schema: [
      breadcrumbs('/guides', meta),
      {
        '@type': 'CollectionPage',
        name: guidesIndex.h1,
        description: guidesIndex.description,
        url: meta.url,
      },
    ],
    lastmod: gomaxprocsGuide.dateModified,
    text: guidesIndexMarkdown(),
  };
}

function tableHTML(headers: string[], rows: string[][]) {
  return `<table><thead><tr>${headers.map((header) => `<th>${escapeHTML(header)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

function readTracePage(): Page {
  const g = readTraceGuide;
  const meta = {
    ...pageMeta(g.path),
    title: g.title,
    description: g.description,
  };
  const body = [
    `<nav aria-label="Breadcrumb">${link('/', 'Home')} &gt; ${link('/guides', 'Guides')} &gt; How to read go tool trace</nav>`,
    `<h1>${escapeHTML(g.h1)}</h1>`,
    `<p>${escapeHTML(g.directAnswer)}</p>`,
    `<p>By ${escapeHTML(g.author)}. Updated ${escapeHTML(g.dateModified)}. Checked against ${escapeHTML(g.goVersion)}.</p>`,
    `<h2>A sample trace to follow along with</h2>`,
    `<p>Follow one recorded worker-pool run: 8 jobs, 3 workers, a buffer of 2, and an 8 ms sleep in each job. The capture lasts ${escapeHTML(g.captures.workers3.duration)} with GOMAXPROCS ${g.captures.workers3.gomaxprocs}. A second capture of the same program with 1 worker lasts ${escapeHTML(g.captures.workers1.duration)}. Both files were recorded with ${escapeHTML(g.goVersion)}.</p>`,
    `<p>Recorded capture. Worker pool, 8 jobs, 3 workers, buffer 2, 8 ms sleep. Trace duration ${escapeHTML(g.captures.workers3.duration)}. The long bars are sleep and channel receive. This capture has no GC cycle.</p>`,
    `<img src="${g.image}" alt="${escapeHTML(g.imageAlt)}" width="1200" height="430">`,
    `<p><a href="${g.path}">Explore this trace</a>. <a href="/lab">Open your own trace</a>.</p>`,
    `<p>Guided intervals: ${escapeHTML(g.captures.workers3.sleepGoroutine)} sleeps for ${escapeHTML(g.captures.workers3.sleep)}. After a worker finishes sleep, ${escapeHTML(g.captures.workers3.sendGoroutine)} waits in select for ${escapeHTML(g.captures.workers3.sendWait)} at line 38, where the worker sends on the unbuffered results channel.</p>`,
    `<details><summary>Source code for the sample</summary><pre><code>${escapeHTML(g.sourceCode)}</code></pre></details>`,
    `<p>${link('/labs/worker-pool', 'run the worker pool lab')}. <a href="/guides/worker-pool-3-workers.trace">Download the 3-worker trace</a>. <a href="/guides/worker-pool-1-worker.trace">Download the 1-worker trace</a>.</p>`,
    `<h2>Record and open a short trace</h2>`,
    `<p>Record a short slice of a test, then open the file with the tool that ships with Go.</p>`,
    `<pre><code>go test -trace=trace.out ./pkg\ngo tool trace trace.out</code></pre>`,
    `<p>You can also call trace.Start and trace.Stop from runtime/trace, or download a trace from a service that imports net/http/pprof. Other recording methods are on the ${link('/lab', 'lab page, where you can open your Go trace file in the browser')}. The official viewer page is only actively tested on Chrome and Chromium. The blocking profiles still open in other browsers.</p>`,
    `<h2>Which go tool trace view should you open first?</h2>`,
    `<p>Open the view that matches the question. The names below are the labels on the ${escapeHTML(g.goVersion)} start page.</p>`,
    tableHTML(['Question', 'go tool trace view', 'Matching gofunc view'], g.viewTable),
    `<p>Goroutine analysis first lists start locations. Click a start location to open the per-goroutine table for that group. gofunc does not show user-defined tasks and regions. Use go tool trace when you need those.</p>`,
    `<h2>How to read the processor timeline</h2>`,
    `<p>View trace by proc draws one row per logical processor. Read it when you want to know when work actually ran.</p>`,
    `<h3>Rows and bars</h3>`,
    `<p>Each row is a logical processor (P). The horizontal axis is elapsed time. A colored bar is one goroutine running on that processor. GOMAXPROCS sets how many of those rows you get. In the 3-worker sample, four processor rows appear because the capture ran with GOMAXPROCS 4.</p>`,
    `<h3>Gaps</h3>`,
    `<p>An idle processor can mean goroutines are blocked, or that there is no work left. In this sample the processors are often idle while workers sleep. That idle time is the sleep, not a stuck scheduler.</p>`,
    `<h3>Viewer controls</h3>`,
    `<p>In the official trace view, W and S zoom and A and D pan. Click a span to see its duration and the stack at the moment the goroutine yielded the processor.</p>`,
    `<h2>How to read Goroutine analysis</h2>`,
    `<p>Goroutine analysis tells you whether time went to running, waiting for a processor, or blocking.</p>`,
    `<p>Running means the goroutine held a processor and executed. Runnable means it was ready and waiting for a processor. That wait is Sched wait time. Blocked means it could not continue until something else happened, such as a channel operation, a lock, a timer, or I/O.</p>`,
    tableHTML(
      ['Kind of wait', 'Column labels in Goroutine analysis', 'What it means'],
      g.analysisTable,
    ),
    `<p>Block reasons come from the runtime. In this sample you will see sleep, chan receive, select, and sync. A send inside select is recorded as select, even though the code is waiting to send.</p>`,
    `<h3>Why cumulative wait can exceed elapsed time</h3>`,
    `<p>Several goroutines can wait during the same interval. Adding those waits together counts overlapping time more than once. In the 3-worker capture, application sleep totals about 65 ms while the trace lasts 24.64 ms, because three workers slept at the same time.</p>`,
    `<h2>Walk through the worker-pool trace</h2>`,
    `<p>Use the sample above. Answer the prediction, then use the four step buttons. Each step selects an interval that exists in the recorded capture.</p>`,
    `<ol>${g.walkthrough.map((step) => `<li><strong>${escapeHTML(step.title)}.</strong> ${escapeHTML(step.body)}</li>`).join('')}</ol>`,
    `<h2>How to recognize scheduler waits and GC in a trace</h2>`,
    `<p>Scheduler wait shows up as runnable time. GC shows up as collector work on the processor view, and as Minimum mutator utilization.</p>`,
    `<p>The worker-pool jobs spend most of their time asleep, so runnable intervals there are short. The CPU-bound sample from ${link('/labs/work-stealing', 'Scheduler Distribution')} at GOMAXPROCS 1 is a clearer picture. That capture lasts ${escapeHTML(g.captures.cpu1.duration)}. ${escapeHTML(g.captures.cpu1.runnableGoroutine)} stays runnable for ${escapeHTML(g.captures.cpu1.runnable)} while another goroutine holds the only processor.</p>`,
    `<p>These worker-pool captures recorded 0 GC cycles. They are too short and allocate too little to force a collection. To inspect garbage collection, ${link('/lab/memory', 'inspect Go garbage collection')} on a capture that has a cycle. On the official processor view, the GC row shows when the collector ran.</p>`,
    `<h2>When to use pprof instead</h2>`,
    `<p>Use a trace when the question is about latency: when goroutines ran, waited, or sat runnable. Use pprof when the question is about sampled CPU time or allocations. A sleeping worker barely shows up in a CPU profile, because sleep is not CPU work. You can ${link('/lab/profiles', 'read a pprof flame graph')} in the lab.</p>`,
    `<h2>Common misreadings</h2>`,
    `<ul><li>Treating a flame graph's horizontal axis as time. Width is sample weight. A trace interval is elapsed time.</li><li>Assuming every blocked goroutine is leaked. Workers in this sample block on purpose. To ${link('/blog/goroutine-leaks', 'tell a blocked goroutine from a leak')}, ask whether anything later can release it.</li><li>Assuming movement between processors proves work stealing. The trace shows where a goroutine ran. It does not record every steal.</li><li>Expecting ordinary traces to show channel values. The sample logs job numbers with trace.Logf, but the channel payload itself is not in the trace.</li></ul>`,
    `<h2>Frequently asked questions</h2>`,
    ...g.faq.map(
      ([question, answer]) => `<h3>${escapeHTML(question)}</h3><p>${escapeHTML(answer)}</p>`,
    ),
    `<h2>Sources and related pages</h2>`,
    `<ul>${g.sources.map(([name, url]) => `<li><a href="${escapeHTML(url)}">${escapeHTML(name)}</a></li>`).join('')}${g.related.map(([path, label]) => `<li>${link(path, label)}</li>`).join('')}</ul>`,
  ].join('');
  const schema = [
    breadcrumbs(g.path, meta),
    {
      '@type': 'TechArticle',
      headline: g.h1,
      description: g.description,
      url: meta.url,
      mainEntityOfPage: meta.url,
      image: [`${site}${g.image}`, `${site}${g.ogImage}`],
      datePublished: g.datePublished,
      dateModified: g.dateModified,
      inLanguage: 'en',
      author: { '@id': `${site}/#author` },
      citation: g.sources.map(([, url]) => url),
    },
    {
      '@type': 'FAQPage',
      mainEntity: g.faq.map(([question, answer]) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    },
  ];
  return {
    path: g.path,
    meta,
    body,
    schema,
    lastmod: g.dateModified,
    text: readTraceMarkdown(),
    image: {
      url: `${site}${g.ogImage}`,
      alt: g.imageAlt,
    },
  };
}

function gomaxprocsPage(): Page {
  const guide = gomaxprocsGuide;
  const meta = {
    name: guide.h1,
    title: guide.title,
    description: guide.description,
    url: `${site}${guide.path}`,
  };
  const schema = [
    {
      '@type': 'TechArticle',
      headline: guide.h1,
      description: guide.description,
      url: meta.url,
      mainEntityOfPage: meta.url,
      about: 'GOMAXPROCS',
      datePublished: guide.datePublished,
      dateModified: guide.dateModified,
      inLanguage: 'en',
      author: { '@id': `${site}/#author` },
      citation: guide.sources.map((source) => source.href),
    },
    breadcrumbs(guide.path, { ...meta, name: 'GOMAXPROCS' }),
    {
      '@type': 'FAQPage',
      mainEntity: guide.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer.replace(/`/g, '') },
      })),
    },
  ];
  return {
    path: guide.path,
    meta,
    body: guideArticleHTML(guide),
    schema,
    lastmod: guide.dateModified,
    text: guideMarkdown(guide),
    image: {
      url: `${site}/guides/gomaxprocs/og.jpg`,
      alt: 'Processor rows from recorded GOMAXPROCS 1 and 4 traces of the same Go CPU program',
    },
  };
}

function allPages() {
  return [
    guidesIndexPage(),
    gomaxprocsPage(),
    blogIndexPage(),
    ...allTags(posts).map((tag) => blogIndexPage(tag)),
    ...posts.map(blogPostPage),
    readTracePage(),
    ...pagePaths
      .filter((path) => path !== '/blog' && !path.startsWith('/guides'))
      .map((path) => {
        const comparison = comparisons.find((item) => path === `/vs/${item.id}`);
        if (path === '/lab') return traceViewerPage();
        return comparison ? comparePage(comparison) : toolPage(path);
      }),
    ...labs.map(labPage),
    ...challenges.map(challengePage),
  ];
}

const markdownPath = (path: string) => (path === '/' ? '/index.md' : `${path}.md`);
const hasMarkdown = (page: Page) => Boolean(page.text) && !noindexPaths.has(page.path);
const pageMarkdown = (page: Page) =>
  page.path.startsWith('/guides')
    ? `${page.text.trim()}\n`
    : page.path === '/lab'
      ? `${traceViewerMarkdown().trim()}\n`
      : `# ${page.meta.name}\n\nSource: ${page.meta.url}\n\n${page.text.trim().replaceAll('](/', `](${site}/`)}\n`;

function llmsIndex() {
  const blog = posts.map(
    (post) => `- [${post.title}](${site}/blog/${post.slug}): ${post.description}`,
  );
  return readFileSync('web/llms.txt', 'utf8').replace(
    '\n## Docs',
    `\n## Blog\n\n${blog.join('\n')}\n\nEvery page also has a Markdown version at the same URL plus \`.md\`, for example ${site}/blog/${posts[0]?.slug ?? ''}.md.\n\n## Docs`,
  );
}

function pageHTML(template: string, page: Page) {
  const { title, description, url } = page.meta;
  const schema = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [softwareApplication(page), ...page.schema] }).replaceAll('<', '\\u003c')}</script>`;
  // Readers without JavaScript see the page copy; with JavaScript it stays hidden until React replaces it.
  const guard =
    "<script>document.documentElement.classList.add('js')</script><style>.js #root>main{display:none}</style>";
  const head = noindexPaths.has(page.path)
    ? template.replace(
        '<link rel="canonical" href="__PAGE_URL__">',
        '<meta name="robots" content="noindex, follow">',
      )
    : template;
  return head
    .replaceAll('__PAGE_TITLE__', escapeHTML(title))
    .replaceAll('__PAGE_DESCRIPTION__', escapeHTML(description))
    .replaceAll('__PAGE_URL__', escapeHTML(url))
    .replaceAll('__PAGE_IMAGE__', escapeHTML((page.image ?? shareImage).url))
    .replaceAll('__PAGE_IMAGE_ALT__', escapeHTML((page.image ?? shareImage).alt))
    .replace(
      '</head>',
      `${hasMarkdown(page) ? `<link rel="alternate" type="text/markdown" href="${markdownPath(page.path)}" title="${escapeHTML(page.meta.name)} as Markdown">` : ''}${schema}${guard}</head>`,
    )
    .replace(
      '<div id="root"></div>',
      `<div id="root"><main>${page.body}${about}${siteNav}</main></div>`,
    );
}

function llmsFull(pages: Page[]) {
  const section = (page: Page) => `### ${page.meta.name}\nURL: ${page.meta.url}\n\n${page.text}`;
  const tools = pages.filter(
    (page) =>
      indexedPaths.includes(page.path) &&
      !page.path.startsWith('/vs/') &&
      !page.path.startsWith('/guides') &&
      page.text,
  );
  const guidePages = pages.filter((page) => page.path.startsWith('/guides'));
  const comparePages = pages.filter((page) => page.path.startsWith('/vs/'));
  const labPages = pages.filter((page) => page.path.startsWith('/labs/'));
  const challengePages = pages.filter((page) => page.path.startsWith('/challenges/'));
  const blogPages = pages.filter((page) =>
    posts.some((post) => page.path === `/blog/${post.slug}`),
  );
  return `# gofunc.xyz

> gofunc.xyz is a free, open source (MIT) Go runtime lab: a browser trace viewer, goroutine timeline, G-M-P scheduler view, heap and GC charts, pprof flame graphs, 46 predict-first Go concurrency labs, and a CLI with a terminal UI, an MCP server and attach for running services.

## Guides

${guidePages.map(section).join('\n\n')}

## Pages

${tools.map(section).join('\n\n')}

## Comparison and limits

${comparison.join('\n\n')}

${comparePages.map(section).join('\n\n')}

## Labs

${labPages.map(section).join('\n\n')}

## Blog

${blogPages.map(section).join('\n\n')}

## Challenges

${challengePages.map((page) => `- ${page.meta.name}: ${page.meta.url}`).join('\n')}
`;
}

function routePages(): Plugin {
  return {
    name: 'gofunc-route-pages',
    enforce: 'post',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname;
        if (path === '/llms.txt') {
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.end(llmsIndex());
          return;
        }
        if (!path.endsWith('.md')) return next();
        const page = allPages().find((item) => markdownPath(item.path) === path);
        if (!page || !hasMarkdown(page)) return next();
        response.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        response.end(pageMarkdown(page));
      });
    },
    configurePreviewServer(server) {
      const paths = new Set(allPages().map((page) => page.path));
      server.middlewares.use((request, _, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        const path = url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
        if (path && paths.has(path)) request.url = `${path}/index.html${url.search}`;
        next();
      });
    },
    transformIndexHtml(html, context) {
      if (!context.server) return html;
      const path = (context.originalUrl ?? '/').split('?')[0];
      return pageHTML(html, allPages().find((page) => page.path === path) ?? toolPage(path));
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset' || typeof index.source !== 'string')
          throw new Error('Missing HTML entry');
        const template = index.source;
        const pages = allPages();
        for (const page of pages) {
          const source = pageHTML(template, page);
          if (page.path === '/') index.source = source;
          else
            this.emitFile({ type: 'asset', fileName: `${page.path.slice(1)}/index.html`, source });
        }
        this.emitFile({
          type: 'asset',
          fileName: '404.html',
          source: pageHTML(template, toolPage('/404')),
        });
        const urls = pages
          .filter((page) => !noindexPaths.has(page.path))
          .map(
            (page) =>
              `  <url><loc>${page.meta.url}</loc>${page.lastmod ? `<lastmod>${page.lastmod}</lastmod>` : ''}</url>`,
          );
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
        });
        this.emitFile({ type: 'asset', fileName: 'llms-full.txt', source: llmsFull(pages) });
        this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsIndex() });
        for (const page of pages.filter(hasMarkdown))
          this.emitFile({
            type: 'asset',
            fileName: markdownPath(page.path).slice(1),
            source: pageMarkdown(page),
          });
      },
    },
  };
}

export default defineConfig({
  root: 'web',
  plugins: [react(), tailwindcss(), routePages()],
  build: { outDir: '../dist', emptyOutDir: true },
  server: { proxy: { '/api': 'http://127.0.0.1:7070' } },
});
