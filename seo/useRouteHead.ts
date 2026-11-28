import { useEffect } from 'react';
import { getRouteMeta } from './routes';

function setMeta(selector: string, attr: 'name' | 'property', key: string, value: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (value === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Mantém o <head> coerente com a rota durante a navegação no cliente.
 * O HTML pré-renderizado já chega com esses valores; aqui só se atualiza
 * quando o leitor troca de página sem recarregar.
 */
export function useRouteHead(pathname: string) {
  useEffect(() => {
    const meta = getRouteMeta(pathname);
    document.title = meta.title;
    setMeta('meta[name="description"]', 'name', 'description', meta.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', meta.noindex ? null : meta.canonical);
    setMeta('meta[name="robots"]', 'name', 'robots', meta.noindex ? 'noindex' : null);
    setCanonical(meta.noindex ? null : meta.canonical);
  }, [pathname]);
}
