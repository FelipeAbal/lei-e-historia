// Fonte única de rotas e metadados de <head>.
// Usada pelo pré-render (scripts/prerender.mjs), pelo sitemap
// (scripts/generate-sitemap.mjs) e pelo cliente (atualização do <head> na navegação).
import { documents } from '../data/documents';
import { collections } from '../data/collections';
import type { HistoricalDocument, DocumentCollection } from '../types';

export const SITE_URL = 'https://leiehistoria.com.br';
export const SITE_NAME = 'Lei & História';

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  canonical: string;
  priority: string;
  noindex?: boolean;
}

// Convenção do site: hífen simples, nada de travessão ou traço médio.
const dashes = (s: string) => s.replace(/\s*[—–]\s*/g, ' - ');

const clean = (s: string) =>
  s
    .replace(/\\?\*+/g, '')
    .replace(/\\?#{1,6}\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function truncate(s: string, max = 300): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '...';
}

const withSite = (t: string) => `${t} - ${SITE_NAME}`;

const parentOf = (id: string): DocumentCollection | undefined =>
  collections.find((c) => c.childDocumentIds.includes(id));

// Títulos que se repetem entre páginas (ex.: "Código Visigótico", "Capítulo I")
// recebem o nome da coleção-mãe e/ou o início do subtítulo para não ficarem iguais.
const titleCount = new Map<string, number>();
[...documents, ...collections].forEach((x) =>
  titleCount.set(x.title, (titleCount.get(x.title) ?? 0) + 1),
);

function pageTitle(item: HistoricalDocument | DocumentCollection): string {
  let t = dashes(item.title);
  const shared = (titleCount.get(item.title) ?? 0) > 1;

  // Cadeia de coleções-mãe; se o título não cita nenhuma, recebe a mais externa.
  const ancestors: DocumentCollection[] = [];
  for (let p = parentOf(item.id); p && !ancestors.includes(p); p = parentOf(p.id)) ancestors.push(p);
  const root = ancestors[ancestors.length - 1];
  if (root && !ancestors.some((a) => item.title.includes(a.title) || a.title.includes(item.title))) {
    t = `${dashes(root.title)}, ${t}`;
  }
  // Só documentos recebem o complemento: a coleção fica com o nome simples.
  if (shared && !('childDocumentIds' in item)) {
    const head = item.subtitle.split(/\s+[—–-]\s+/)[0].trim();
    if (head) t = `${t}, ${head}`;
  }
  return withSite(t);
}

const canonical = (p: string) => (p === '/' ? `${SITE_URL}/` : `${SITE_URL}${p}`);

const STATIC_PAGES: RouteMeta[] = [
  {
    path: '/',
    title: withSite('Repositório de Fontes Primárias do Direito'),
    description:
      'Textos legislativos históricos traduzidos e comentados, da Mesopotâmia às revoluções atlânticas. Um acervo digital para pesquisadores, estudantes e professores de história do direito.',
    canonical: canonical('/'),
    priority: '1.0',
  },
  {
    path: '/sobre',
    title: withSite('Sobre o projeto'),
    description:
      'O projeto Lei e História oferece acesso direto às fontes primárias da história do direito, sem projetar sobre o passado o direito estatal e abstrato da modernidade.',
    canonical: canonical('/sobre'),
    priority: '0.5',
  },
  {
    path: '/contato',
    title: withSite('Contato'),
    description:
      'Contato do projeto Lei e História, idealizado e desenvolvido por Felipe Cittolin Abal. Sugestões, correções e colaborações são bem-vindas.',
    canonical: canonical('/contato'),
    priority: '0.5',
  },
];

export const NOT_FOUND_META: RouteMeta = {
  path: '/404',
  title: withSite('Página não encontrada'),
  description: 'A página procurada não existe no acervo do Lei e História.',
  canonical: canonical('/'),
  priority: '0',
  noindex: true,
};

function collectionMeta(c: DocumentCollection): RouteMeta {
  const p = `/colecao/${c.id}`;
  return {
    path: p,
    title: pageTitle(c),
    description: truncate(clean(c.description)),
    canonical: canonical(p),
    priority: '0.8',
  };
}

function documentMeta(d: HistoricalDocument): RouteMeta {
  const p = `/document/${d.id}`;
  return {
    path: p,
    title: pageTitle(d),
    description: truncate(clean(d.description)),
    canonical: canonical(p),
    priority: '0.7',
  };
}

/** Todas as rotas indexáveis, na ordem do sitemap. */
export function getAllRoutes(): RouteMeta[] {
  return [
    ...STATIC_PAGES,
    ...collections.map(collectionMeta),
    ...documents.map(documentMeta),
  ];
}

/** Metadados de uma rota; devolve o da página 404 se a rota não existir. */
export function getRouteMeta(pathname: string): RouteMeta {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const fixed = STATIC_PAGES.find((r) => r.path === p);
  if (fixed) return fixed;
  let m = p.match(/^\/colecao\/([^/]+)$/);
  if (m) {
    const c = collections.find((x) => x.id === decodeURIComponent(m![1]));
    if (c) return collectionMeta(c);
  }
  m = p.match(/^\/document\/([^/]+)$/);
  if (m) {
    const d = documents.find((x) => x.id === decodeURIComponent(m![1]));
    if (d) return documentMeta(d);
  }
  return NOT_FOUND_META;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Bloco de <head> específico da rota, para o HTML pré-renderizado. */
export function renderHead(meta: RouteMeta): string {
  const lines = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    meta.noindex ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${esc(meta.canonical)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
  ];
  if (!meta.noindex) lines.push(`<meta property="og:url" content="${esc(meta.canonical)}" />`);
  return lines.join('\n    ');
}
