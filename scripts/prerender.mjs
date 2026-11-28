// Pré-render estático: gera um HTML completo por rota a partir do bundle SSR.
// Roda depois de `vite build` (cliente) e `vite build --ssr` (servidor).
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.NODE_ENV ??= 'production';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SERVER = path.join(ROOT, 'dist-server');

const { render, getAllRoutes, renderHead, NOT_FOUND_META } = await import(
  pathToFileURL(path.join(SERVER, 'entry-server.js')).href
);

const template = await readFile(path.join(DIST, 'index.html'), 'utf-8');
if (!template.includes('<!--app-head-->') || !template.includes('<!--app-html-->')) {
  throw new Error('dist/index.html sem os marcadores <!--app-head--> e <!--app-html-->');
}

// "/" -> dist/index.html ; "/document/x" -> dist/document/x.html
// (arquivo .html e não pasta/index.html: a Netlify serve /document/x sem acrescentar barra final)
const fileFor = (p) => (p === '/' ? path.join(DIST, 'index.html') : path.join(DIST, `${p.slice(1)}.html`));

async function writePage(url, meta, outFile) {
  const html = template
    .replace('<!--app-head-->', renderHead(meta))
    .replace('<!--app-html-->', render(url));
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, html, 'utf-8');
}

const routes = getAllRoutes();
for (const r of routes) await writePage(r.path, r, fileFor(r.path));

// Página 404: a Netlify a serve com status 404 para qualquer endereço sem arquivo.
await writePage('/__pagina-inexistente__', NOT_FOUND_META, path.join(DIST, '404.html'));

await rm(SERVER, { recursive: true, force: true });
console.log(`pré-render: ${routes.length} páginas + 404.html`);
