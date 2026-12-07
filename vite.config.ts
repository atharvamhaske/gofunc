import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { pageMeta, pagePaths } from './web/src/route-meta.ts';

function pageHTML(template: string, path: string) {
  const { title, description, url } = pageMeta(path);
  const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  return template.replaceAll('__PAGE_TITLE__', escape(title))
    .replaceAll('__PAGE_DESCRIPTION__', escape(description))
    .replaceAll('__PAGE_URL__', escape(url));
}

function routePages(): Plugin {
  return {
    name: 'gofunc-route-pages',
    enforce: 'post',
    configurePreviewServer(server) {
      server.middlewares.use((request, _, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        const path = url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
        if (path && pagePaths.includes(path)) request.url = path + '/index.html' + url.search;
        next();
      });
    },
    transformIndexHtml(html, context) {
      return context.server ? pageHTML(html, (context.originalUrl ?? '/').split('?')[0]) : html;
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset' || typeof index.source !== 'string') throw new Error('Missing HTML entry');
        const template = index.source;
        for (const path of pagePaths) {
          const source = pageHTML(template, path);
          if (path === '/') index.source = source;
          else this.emitFile({ type: 'asset', fileName: path.slice(1) + '/index.html', source });
        }
        const urls = pagePaths
          .filter((path) => path !== '/footer')
          .map((path) => `  <url><loc>${pageMeta(path).url}</loc></url>`);
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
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
