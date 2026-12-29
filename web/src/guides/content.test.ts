import { expect, test } from 'bun:test';
import { gomaxprocsGuide, guidesIndex, guideWordCount } from './content';
import { guideArticleHTML, guideMarkdown } from './html';

test('GOMAXPROCS guide copy stays in range and has no em dashes', () => {
  const words = guideWordCount(gomaxprocsGuide);
  expect(words).toBeGreaterThanOrEqual(1100);
  expect(words).toBeLessThanOrEqual(1500);
  const blob = JSON.stringify(gomaxprocsGuide) + guideMarkdown(gomaxprocsGuide);
  expect(blob.includes('\u2014') || blob.includes('\u2013')).toBe(false);
  expect(gomaxprocsGuide.title.length).toBeGreaterThanOrEqual(50);
  expect(gomaxprocsGuide.title.length).toBeLessThanOrEqual(60);
  expect(gomaxprocsGuide.description.length).toBeGreaterThanOrEqual(140);
  expect(gomaxprocsGuide.description.length).toBeLessThanOrEqual(155);
});

test('markdown and HTML copies include the article sections', () => {
  const markdown = guideMarkdown(gomaxprocsGuide);
  const html = guideArticleHTML(gomaxprocsGuide);
  for (const section of gomaxprocsGuide.sections) {
    expect(markdown).toContain(section.title);
    expect(html).toContain(section.title);
  }
  for (const item of gomaxprocsGuide.faq) {
    expect(markdown).toContain(item.question);
    expect(html).toContain(item.question);
  }
  expect(markdown).toContain('Canonical: https://gofunc.xyz/guides/gomaxprocs');
  expect(markdown).toContain('Recorded capture');
  expect(html).toContain('What Is GOMAXPROCS in Go?');
  expect(guidesIndex.title).not.toBe(gomaxprocsGuide.title);
});
