const escapeHTML = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const safeHref = (href: string) =>
  href.startsWith('/') || href.startsWith('https://') ? href : '#';

export function renderInline(text: string) {
  let html = '';
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    html += escapeHTML(text.slice(last, match.index));
    if (match[1] && match[2]) {
      html += `<a href="${escapeHTML(safeHref(match[2]))}">${escapeHTML(match[1])}</a>`;
    } else if (match[3]) {
      html += `<code>${escapeHTML(match[3])}</code>`;
    }
    last = (match.index ?? 0) + match[0].length;
  }
  html += escapeHTML(text.slice(last));
  return html;
}

export function inlineToMarkdown(text: string) {
  return text;
}

export function stripInline(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`([^`]+)`/g, '$1');
}
