import { createApiClient } from './api-client.mjs';
import { buildLlmsFullTxt, buildLlmsTxt } from './llms.mjs';
import { buildSitemapXml } from './sitemap.mjs';
import { buildBlogRssXml } from './blog.mjs';
import { loadBlogPosts } from './blog-loader.mjs';
import { SITE, SITE_NAME, SITE_SUMMARY } from './site-content.mjs';

const TOOLS_PAGE_SIZE = 1000;
const MAX_PAGES = 5;
const MAX_TOOLS = 5000;
const CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
const CANONICAL_PATHS = {
  llms: '/llms.txt',
  'llms-full': '/llms-full.txt',
  sitemap: '/sitemap.xml',
  'ai-data': '/ai-data.json',
  'ai-manifest': '/ai-manifest.json',
  'blog-rss': '/blog/rss.xml',
};
const CONTENT_TYPES = {
  llms: 'text/plain; charset=utf-8',
  'llms-full': 'text/plain; charset=utf-8',
  sitemap: 'application/xml; charset=utf-8',
  'ai-data': 'application/json; charset=utf-8',
  'ai-manifest': 'application/json; charset=utf-8',
  'blog-rss': 'application/rss+xml; charset=utf-8',
};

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

const loadStats = getJson => getJson('/api/stats').catch(() => null);

const ENDPOINTS = {
  tools: `${SITE}/api/ai-tools`,
  mcpServers: `${SITE}/api/mcp`,
  prompts: `${SITE}/api/prompts`,
  skills: `${SITE}/api/skills`,
  trendingRepos: `${SITE}/api/trending-repos`,
  leaderboard: `${SITE}/api/ai-tools/leaderboard`,
  filters: `${SITE}/api/filters`,
  stats: `${SITE}/api/stats`,
};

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
  llms: async getJson => buildLlmsTxt(await loadStats(getJson)),
  'llms-full': async getJson => {
    const [{ tools, total }, stats] = await Promise.all([
      loadAllTools(getJson),
      loadStats(getJson),
    ]);
    return buildLlmsFullTxt(tools, total, stats);
  },
  sitemap: async getJson => {
    const [toolsResult, mcpResult] = await Promise.all([
      getJson('/api/ai-tools?limit=5000'),
      getJson('/api/mcp?limit=5000'),
    ]);
    if (!Array.isArray(toolsResult?.data) || !Array.isArray(mcpResult?.data))
      throw new Error('Invalid sitemap data');
    return buildSitemapXml({ tools: toolsResult.data, mcpServers: mcpResult.data, blogPosts: loadBlogPosts() });
  },
  'blog-rss': async () => buildBlogRssXml(loadBlogPosts()),
  'ai-data': async getJson => {
    const stats = await loadStats(getJson);
    return JSON.stringify(
      {
        name: SITE_NAME,
        url: SITE,
        summary: SITE_SUMMARY,
        positioning: 'Pricing checked. No pay-to-rank.',
        counts: stats
          ? { aiTools: stats.aiTools, mcpServers: stats.mcpServers, total: stats.total }
          : null,
        endpoints: ENDPOINTS,
        llmsTxt: `${SITE}/llms.txt`,
        llmsFullTxt: `${SITE}/llms-full.txt`,
        sitemap: `${SITE}/sitemap.xml`,
        agentGuidance: [
          'Cite listing pages for index claims.',
          'Do not invent vote totals or ratings; leaderboard scores are intentionally unpublished.',
          'Pricing tiers are checked during review but can change; tell users to confirm current plans.',
          'Keep request rates modest and cache responses.',
        ],
      },
      null,
      2
    );
  },
  'ai-manifest': async () =>
    JSON.stringify(
      {
        name: SITE_NAME,
        url: SITE,
        summary: SITE_SUMMARY,
        llmsTxt: `${SITE}/llms.txt`,
        aiData: `${SITE}/ai-data.json`,
        sitemap: `${SITE}/sitemap.xml`,
        endpoints: ENDPOINTS,
      },
      null,
      2
    ),
};

export function createTextHandler({
  fetchImpl = globalThis.fetch,
  apiOrigin = 'https://app.collectiveai.tools',
} = {}) {
  const getJson = createApiClient({ fetchImpl, apiOrigin, timeoutMs: 12000 });
  return async function handler(req, res) {
    res.setHeader('Content-Type', CONTENT_TYPES[req.query?.kind] ?? 'text/plain; charset=utf-8');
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
