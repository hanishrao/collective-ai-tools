import { createApiClient } from './api-client.mjs';
import { buildLlmsFullTxt, buildLlmsTxt } from './llms.mjs';

const TOOLS_PAGE_SIZE = 1000;
const MAX_PAGES = 5;
const MAX_TOOLS = 5000;
const CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
const CANONICAL_PATHS = { llms: '/llms.txt', 'llms-full': '/llms-full.txt' };

const identity = tool => tool._id ?? tool.url ?? tool.name;
const byName = (a, b) =>
  String(a.name ?? '')
    .toLowerCase()
    .localeCompare(String(b.name ?? '').toLowerCase()) ||
  String(identity(a)).localeCompare(String(identity(b)));

const uniqueSorted = tools => {
  const seen = new Set();
  return tools
    .filter(tool => {
      const key = identity(tool);
      if (key === undefined || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort(byName);
};

const toolsPage = (getJson, pageNumber) =>
  getJson(`/api/ai-tools?limit=${TOOLS_PAGE_SIZE}&page=${pageNumber}`);

async function loadAllTools(getJson) {
  const first = await toolsPage(getJson, 1);
  const totalPages = Math.min(first.pagination?.totalPages ?? 1, MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(totalPages - 1, 0) }, (_, index) =>
      toolsPage(getJson, index + 2)
    )
  );
  const tools = [first, ...rest].flatMap(result => {
    if (!Array.isArray(result?.data)) throw new Error('Invalid tools data');
    return result.data;
  });
  const emitted = uniqueSorted(tools).slice(0, MAX_TOOLS);
  return {
    tools: emitted,
    total: Math.max(first.pagination?.total ?? 0, emitted.length),
  };
}

const builders = {
  llms: async () => buildLlmsTxt(),
  'llms-full': async getJson => {
    const { tools, total } = await loadAllTools(getJson);
    return buildLlmsFullTxt(tools, total);
  },
};

export function createTextHandler({
  fetchImpl = globalThis.fetch,
  apiOrigin = 'https://app.collectiveai.tools',
} = {}) {
  const getJson = createApiClient({ fetchImpl, apiOrigin });
  return async function handler(req, res) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(405).send('Method not allowed');
    }
    const { kind, ...extra } = req.query ?? {};
    if (typeof kind !== 'string' || !Object.hasOwn(builders, kind)) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(404).send('Not found');
    }
    // Random query strings would each miss the CDN cache and hit the upstream API.
    if (Object.keys(extra).length) {
      res.setHeader('Location', CANONICAL_PATHS[kind]);
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
      return res.status(308).end();
    }
    try {
      const body = await builders[kind](getJson);
      res.setHeader('Cache-Control', CACHE);
      res.status(200);
      return req.method === 'HEAD' ? res.end() : res.send(body);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Retry-After', '60');
      return res
        .status(503)
        .send('Temporarily unavailable. Please try again shortly.');
    }
  };
}
