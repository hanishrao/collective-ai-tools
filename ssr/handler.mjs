import { createApiClient } from './api-client.mjs';
import { loadPublicPage, renderDocument, trimPromptsSnapshot } from './public-pages.mjs';

export function createPublicHandler({
  readTemplate,
  fetchImpl = globalThis.fetch,
  apiOrigin = 'https://app.collectiveai.tools',
  renderApp,
}) {
  return async function handler(req, res) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(405).send('Method not allowed');
    }
    const path =
      typeof req.query?.pagePath === 'string' ? req.query.pagePath : '';
    const publicData = {};
    const getJson = createApiClient({
      fetchImpl,
      apiOrigin,
      cacheTtlMs: 300_000,
      onData: (endpoint, data) => {
        publicData[endpoint] = trimPromptsSnapshot(endpoint, data);
      },
    });
    try {
      const [template, page] = await Promise.all([
        readTemplate(),
        loadPublicPage(path, getJson, req.query ?? {}),
      ]);
      if (renderApp && page.status === 200) {
        const search = new URLSearchParams();
        // These URL parameters influence the React tree before effects run.
        // Keep them identical on the server and browser without changing canonical.
        for (const key of ['q', 'category', 'type', 'prompt']) {
          if (typeof req.query?.[key] === 'string')
            search.set(key, req.query[key]);
        }
        const location = search.size ? `${path}?${search}` : path;
        try {
          page.reactHtml = await renderApp(location, publicData);
          page.snapshot = { path: page.basePath ?? path, data: publicData };
        } catch {
          // React SSR failure must not 503 the page: serve the public HTML
          // content and let the client bundle take over.
          page.degraded = true;
        }
      }
      res.setHeader(
        'Cache-Control',
        page.status === 200
          ? page.degraded
            ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'
            : 'public, max-age=0, s-maxage=300, stale-while-revalidate=600'
          : 'no-store'
      );
      if (page.status === 503) res.setHeader('Retry-After', '60');
      res.status(page.status);
      return req.method === 'HEAD'
        ? res.end()
        : res.send(renderDocument(template, page));
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Retry-After', '60');
      return res
        .status(503)
        .send('Temporarily unavailable. Please try again shortly.');
    }
  };
}
