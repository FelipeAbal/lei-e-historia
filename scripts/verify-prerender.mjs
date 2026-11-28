// Verificação do pré-render.
//   node scripts/verify-prerender.mjs                 -> faz o build, serve dist/ localmente e testa
//   node scripts/verify-prerender.mjs <URL-base>      -> testa um site já publicado (ex.: Deploy Preview)
// Para cada URL do sitemap.xml confere: status 200, <title> próprio (diferente do genérico),
// meta description, canonical sem barra final e presença de um trecho do texto da página.
import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const GENERIC_TITLE = 'Lei & História — Repositório de Fontes Primárias do Direito';
const UA = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';

async function loadData() {
  const dir = await mkdtemp(path.join(tmpdir(), 'verify-'));
  const entry = path.join(dir, 'entry.ts');
  const out = path.join(dir, 'data.mjs');
  const { writeFile } = await import('node:fs/promises');
  await writeFile(
    entry,
    `export { documents } from ${JSON.stringify(path.join(ROOT, 'data/documents'))};\n` +
      `export { collections } from ${JSON.stringify(path.join(ROOT, 'data/collections'))};\n`,
  );
  await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
  const mod = await import(`file://${out}`);
  await rm(dir, { recursive: true, force: true });
  return mod;
}

const decode = (s) =>
  s
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const norm = (s) => s.replace(/\\?[*#]+/g, '').replace(/\s+/g, ' ').trim();
const bodyText = (html) => {
  const body = html.slice(html.indexOf('<div id="root">'));
  return norm(decode(body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')));
};

// Trecho do conteúdo esperado: primeiro parágrafo de texto do documento (ou da coleção).
function sampleFor(p, documents, collections) {
  const pick = (t) => {
    const w = norm(t).split(' ').filter(Boolean);
    return w.slice(0, 12).join(' ');
  };
  let m = p.match(/^\/document\/(.+)$/);
  if (m) {
    const d = documents.find((x) => x.id === m[1]);
    const art = d?.sections.flatMap((s) => s.articles ?? [])[0];
    const gl = d?.sections.flatMap((s) => s.glossaryEntries ?? [])[0];
    const txt = art?.text ?? d?.sections.find((s) => s.content)?.content ?? gl?.definition;
    return txt ? pick(txt.split('\n\n').find((x) => norm(x).length > 20) ?? txt) : null;
  }
  m = p.match(/^\/colecao\/(.+)$/);
  if (m) {
    const c = collections.find((x) => x.id === m[1]);
    const txt = c?.sections.find((s) => s.content)?.content;
    return txt ? pick(txt.split('\n\n').find((x) => norm(x).length > 20) ?? txt) : null;
  }
  return { '/': 'Lei', '/sobre': 'O projeto Lei e História nasce', '/contato': 'foi idealizado e desenvolvido por' }[p];
}

// Servidor local que imita a Netlify: arquivo exato, depois <rota>.html, depois 404.html com status 404.
async function serveDist() {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain', '.css': 'text/css' };
  const tryFile = async (f) => ((await stat(f).catch(() => null))?.isFile() ? f : null);
  const server = createServer(async (req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const p = u.length > 1 ? u.replace(/\/+$/, '') : u;
    const f =
      (p === '/' && (await tryFile(path.join(DIST, 'index.html')))) ||
      (await tryFile(path.join(DIST, p))) ||
      (await tryFile(path.join(DIST, `${p}.html`)));
    const file = f || path.join(DIST, '404.html');
    res.writeHead(f ? 200 : 404, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

async function main() {
  let base = process.argv[2]?.replace(/\/+$/, '');
  let server;
  if (!base) {
    console.log('build...');
    execSync('npm run build', { cwd: ROOT, stdio: 'ignore' });
    ({ server, base } = await serveDist());
  }
  const { documents, collections } = await loadData();
  const sitemap = await readFile(path.join(ROOT, 'public/sitemap.xml'), 'utf-8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  const failures = [];
  const titles = new Map();
  for (const loc of locs) {
    const p = new URL(loc).pathname;
    const errs = [];
    let res;
    try {
      res = await fetch(base + (p === '/' ? '/' : p), { headers: { 'user-agent': UA }, redirect: 'manual' });
    } catch (e) {
      failures.push({ p, errs: [`erro de rede: ${e.message}`] });
      continue;
    }
    const html = await res.text();
    if (res.status !== 200) errs.push(`status ${res.status}`);
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
    if (!title) errs.push('sem <title>');
    else if (title === GENERIC_TITLE) errs.push('<title> genérico');
    titles.set(title, [...(titles.get(title) ?? []), p]);
    if (!/<meta name="description" content="[^"]{20,}"/.test(html)) errs.push('sem meta description');
    const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (canon !== loc) errs.push(`canonical ${canon ?? 'ausente'} (esperado ${loc})`);
    const sample = sampleFor(p, documents, collections);
    if (!sample) errs.push('sem trecho de referência nos dados');
    else if (!bodyText(html).replace(/\s/g, '').includes(norm(sample).replace(/\s/g, ''))) errs.push(`trecho ausente: "${sample}"`);
    if (errs.length) failures.push({ p, errs });
  }
  for (const [t, ps] of titles) if (t && ps.length > 1) failures.push({ p: ps.join(', '), errs: [`<title> repetido: ${t}`] });

  // Endereços inexistentes devem dar 404 com página coerente.
  for (const p of ['/pagina-que-nao-existe', '/document/documento-que-nao-existe']) {
    const res = await fetch(base + p, { headers: { 'user-agent': UA }, redirect: 'manual' });
    const html = await res.text();
    const errs = [];
    if (res.status !== 404) errs.push(`status ${res.status} (esperado 404)`);
    if (!html.includes('Página não encontrada')) errs.push('página 404 sem o texto esperado');
    if (errs.length) failures.push({ p: `${p} [404]`, errs });
  }

  server?.close();
  const ok = locs.length - failures.filter((f) => !f.p.includes('[404]') && !f.p.includes(',')).length;
  console.log(`\nAlvo: ${base}`);
  console.log(`${ok} de ${locs.length} URLs do sitemap ok`);
  if (failures.length) {
    console.log('\nFalhas:');
    for (const f of failures) console.log(`- ${f.p}: ${f.errs.join('; ')}`);
    process.exitCode = 1;
  } else {
    console.log('Teste de 404: ok');
  }
}

main();
