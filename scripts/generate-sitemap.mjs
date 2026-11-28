// Gera public/sitemap.xml a partir da mesma fonte de rotas do pré-render (seo/routes.ts).
import { build } from 'esbuild';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

async function loadRoutes() {
  const tmpDir = await mkdtemp(path.join(tmpdir(), 'sitemap-'));
  const outfile = path.join(tmpDir, 'routes.mjs');

  await build({
    entryPoints: [path.join(ROOT, 'scripts/_sitemap-entry.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'error',
  });

  const mod = await import(`file://${outfile}`);
  await rm(tmpDir, { recursive: true, force: true });
  return mod;
}

function xmlUrl(loc, priority) {
  return `  <url>\n    <loc>${loc}</loc>\n    <priority>${priority}</priority>\n  </url>`;
}

async function main() {
  const { getAllRoutes } = await loadRoutes();
  const entries = getAllRoutes().map((r) => xmlUrl(r.canonical, r.priority));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;

  await writeFile(path.join(ROOT, 'public/sitemap.xml'), xml, 'utf-8');
  console.log(`sitemap.xml gerado com ${entries.length} URLs`);
}

main();
