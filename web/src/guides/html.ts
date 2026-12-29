import { captureBundle, gomaxprocsGuide, guideLinks, guidesIndex } from './content';
import { formatMs } from './extract';
import { renderInline } from './markup';
import type { Guide, GuideBlock } from './types';

const escapeHTML = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function blockHTML(block: GuideBlock) {
  if (block.type === 'p') return `<p>${renderInline(block.text)}</p>`;
  if (block.type === 'note') return `<p>${renderInline(block.text)}</p>`;
  if (block.type === 'h3') return `<h3 id="${escapeHTML(block.id)}">${escapeHTML(block.text)}</h3>`;
  if (block.type === 'ul')
    return `<ul>${block.items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</ul>`;
  if (block.type === 'ol')
    return `<ol>${block.items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</ol>`;
  if (block.type === 'code') return `<pre><code>${escapeHTML(block.code)}</code></pre>`;
  const { caption, headers, rows } = block.table;
  return `<table><caption>${escapeHTML(caption)}</caption><thead><tr>${headers
    .map((header) => `<th>${escapeHTML(header)}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

function labSummaryHTML() {
  const cpu = captureBundle.captures['work-stealing'];
  const pool = captureBundle.captures['worker-pool'];
  return [
    '<h2 id="see-gomaxprocs-in-action">See GOMAXPROCS in action</h2>',
    `<p>Recorded captures, not a live run. ${escapeHTML(captureBundle.goVersion)} on a ${escapeHTML(captureBundle.machine)}, captured ${escapeHTML(captureBundle.captured)}. Results vary by machine.</p>`,
    '<p>Prediction: eight goroutines do CPU work. What changes when GOMAXPROCS goes from 1 to 4? More processors can run Go code at the same time, so this CPU-bound program usually finishes sooner. Adding processors helps much less when the work is mostly waiting.</p>',
    '<table><caption>Recorded trace elapsed time from the bundled captures</caption><thead><tr><th>Program</th><th>GOMAXPROCS</th><th>Processors observed</th><th>Trace elapsed</th></tr></thead><tbody>',
    ...(['1', '2', '4'] as const).flatMap((n) => [
      `<tr><td>Scheduler Distribution, CPU loops</td><td>${n}</td><td>${cpu[n].processorCount}</td><td>${escapeHTML(formatMs(cpu[n].durationNs))}</td></tr>`,
      `<tr><td>Worker Pool, 8 ms sleep</td><td>${n}</td><td>${pool[n].processorCount}</td><td>${escapeHTML(formatMs(pool[n].durationNs))}</td></tr>`,
    ]),
    '</tbody></table>',
    '<p>The interactive lab below needs JavaScript. Processor rows show running intervals. Runnable intervals and idle processor time are marked in text as well as color. A live rerun needs the local gofunc CLI through <a href="/local">gofunc serve</a>, or an invited hosted runner. The lab changes GOMAXPROCS directly and does not simulate cgroup CPU throttling.</p>',
    '<p><a href="/labs/work-stealing">Open the full Scheduler Distribution lab</a>.</p>',
  ].join('');
}

export function guideArticleHTML(guide: Guide) {
  const parts = [
    '<nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="/guides">Guides</a> &gt; GOMAXPROCS</nav>',
    `<h1>${escapeHTML(guide.h1)}</h1>`,
    `<p>${escapeHTML(guide.answer)}</p>`,
    `<p>By ${escapeHTML(guide.author)}. Updated <time datetime="${escapeHTML(guide.dateModified)}">${escapeHTML(guide.dateModified)}</time>. Checked with ${escapeHTML(guide.goVersionChecked)}.</p>`,
    labSummaryHTML(),
    '<nav aria-label="On this page"><h2>On this page</h2><ol>',
    ...guide.sections.map(
      (section) => `<li><a href="#${escapeHTML(section.id)}">${escapeHTML(section.title)}</a></li>`,
    ),
    '<li><a href="#frequently-asked-questions">Frequently asked questions</a></li>',
    '<li><a href="#sources-and-related-guides">Sources and related guides</a></li>',
    '</ol></nav>',
  ];
  for (const section of guide.sections) {
    if (section.id === 'see-gomaxprocs-in-action') {
      parts.push(...section.blocks.map(blockHTML));
      continue;
    }
    parts.push(`<h2 id="${escapeHTML(section.id)}">${escapeHTML(section.title)}</h2>`);
    parts.push(...section.blocks.map(blockHTML));
  }
  parts.push('<h2 id="frequently-asked-questions">Frequently asked questions</h2>');
  for (const item of guide.faq)
    parts.push(`<h3>${escapeHTML(item.question)}</h3><p>${renderInline(item.answer)}</p>`);
  parts.push('<h2 id="sources-and-related-guides">Sources and related guides</h2><ul>');
  for (const source of guide.sources)
    parts.push(`<li><a href="${escapeHTML(source.href)}">${escapeHTML(source.label)}</a></li>`);
  for (const link of guide.related)
    parts.push(`<li><a href="${escapeHTML(link.href)}">${escapeHTML(link.label)}</a></li>`);
  parts.push('</ul>');
  return parts.join('');
}

export function guidesIndexHTML() {
  return [
    `<h1>${escapeHTML(guidesIndex.h1)}</h1>`,
    `<p>${escapeHTML(guidesIndex.description)}</p>`,
    '<ul>',
    ...guideLinks.map(
      (guide) =>
        `<li><a href="${escapeHTML(guide.path)}">${escapeHTML(guide.h1)}</a>: ${escapeHTML(guide.summary)}</li>`,
    ),
    '</ul>',
  ].join('');
}

export function guideMarkdown(guide: Guide) {
  const cpu = captureBundle.captures['work-stealing'];
  const pool = captureBundle.captures['worker-pool'];
  const lines = [
    `# ${guide.h1}`,
    '',
    `Canonical: https://gofunc.xyz${guide.path}`,
    '',
    guide.answer,
    '',
    `Author: ${guide.author}`,
    `Updated: ${guide.dateModified}`,
    `Go version checked: ${guide.goVersionChecked}`,
    '',
    '## See GOMAXPROCS in action',
    '',
    `The embedded lab shows recorded captures of the Scheduler Distribution program and the Worker Pool program. These are recorded traces, not a live run. Captures used ${captureBundle.goVersion} on a ${captureBundle.machine} on ${captureBundle.captured}. Results vary by machine.`,
    '',
    'Prediction: Eight goroutines do CPU work. What changes when GOMAXPROCS goes from 1 to 4? More processors can run Go code at the same time, so the CPU program usually finishes sooner. The worker pool spends most of its time sleeping, so extra processors help much less.',
    '',
    '| Program | GOMAXPROCS | Processors observed | Trace elapsed |',
    '| --- | --- | --- | --- |',
  ];
  for (const n of ['1', '2', '4'] as const) {
    lines.push(
      `| Scheduler Distribution | ${n} | ${cpu[n].processorCount} | ${formatMs(cpu[n].durationNs)} |`,
    );
    lines.push(
      `| Worker Pool | ${n} | ${pool[n].processorCount} | ${formatMs(pool[n].durationNs)} |`,
    );
  }
  lines.push(
    '',
    'The lab draws one row per observed processor. Running intervals are labeled with goroutine IDs. Runnable intervals and idle processor time are named in the caption. A live rerun needs a connected gofunc runner. The lab changes GOMAXPROCS directly and does not simulate cgroup CPU throttling.',
    '',
  );
  for (const section of guide.sections) {
    if (section.id === 'see-gomaxprocs-in-action') {
      for (const block of section.blocks) lines.push(...blockMarkdown(block), '');
      continue;
    }
    lines.push(`## ${section.title}`, '');
    for (const block of section.blocks) lines.push(...blockMarkdown(block), '');
  }
  lines.push('## Frequently asked questions', '');
  for (const item of guide.faq) lines.push(`### ${item.question}`, '', item.answer, '');
  lines.push('## Sources and related guides', '');
  for (const source of guide.sources) lines.push(`- [${source.label}](${source.href})`);
  for (const link of guide.related) lines.push(`- [${link.label}](https://gofunc.xyz${link.href})`);
  lines.push('');
  return lines.join('\n');
}

function blockMarkdown(block: GuideBlock) {
  if (block.type === 'p' || block.type === 'note') return [block.text];
  if (block.type === 'h3') return [`### ${block.text}`];
  if (block.type === 'ul') return block.items.map((item) => `- ${item}`);
  if (block.type === 'ol') return block.items.map((item, index) => `${index + 1}. ${item}`);
  if (block.type === 'code') return [`\`\`\`${block.lang}`, block.code.trimEnd(), '```'];
  const { caption, headers, rows } = block.table;
  return [
    caption,
    '',
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
  ];
}

export function guidesIndexMarkdown() {
  return [
    `# ${guidesIndex.h1}`,
    '',
    'Canonical: https://gofunc.xyz/guides',
    '',
    guidesIndex.description,
    '',
    ...guideLinks.map(
      (guide) => `- [${guide.h1}](https://gofunc.xyz${guide.path}): ${guide.summary}`,
    ),
    '',
  ].join('\n');
}

export { gomaxprocsGuide };
