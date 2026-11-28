// Entrada do pré-render (vite build --ssr). Não vai para o navegador.
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App';

export { getAllRoutes, getRouteMeta, renderHead, NOT_FOUND_META } from './seo/routes';

export function render(url: string): string {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </React.StrictMode>,
  );
}
