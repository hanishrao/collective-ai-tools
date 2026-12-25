/**
 * Collective MCP server — stateless Vercel function, NOT backend load.
 *
 * The backend is tiny, so this never touches the DB directly. It proxies
 * the existing public read-only JSON APIs through a warm-instance cache
 * (5 min TTL, stale-if-error, in-flight coalescing), with strict result
 * caps, so repeated agent calls mostly never reach the backend at all.
 * Public endpoint: https://collectiveai.tools/mcp (rewrite to /api/mcp-server; /api/mcp stays the backend MCP-list proxy).
 */
import { createApiClient } from './api-client.mjs';

export const SITE = 'https://collectiveai.tools';
export const SERVER_INFO = { name: 'collective-ai-tools', version: '1.0.0' };
const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const clampLimit = (value, fallback = 8) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), 10) : fallback;
};
const clampPage = value => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), 50) : 1;
};
const cleanQuery = value => String(value ?? '').trim().slice(0, 120);
const names = value =>
  Array.isArray(value)
    ? value.map(item => (typeof item === 'string' ? item : item?.name)).filter(Boolean)
    : [];
const truncate = (value, max = 600) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};
const qs = params => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const toolSummary = tool => ({
  id: String(tool._id),
  name: tool.name,
  description: truncate(tool.description),
  categories: names(tool.categories),
  pricing: names(tool.pricing),
  pricing_checked_at: tool.pricingCheckedAt || null,
  pricing_url: tool.pricingUrl || null,
  tags: tool.tags || [],
  website: tool.website || tool.url,
  listing_url: `${SITE}/tools/${tool._id}`,
});

const toolDetail = tool => ({
  ...toolSummary(tool),
  description: truncate(tool.description, 2000),
  use_cases: tool.useCases || [],
  limitations: tool.limitations || [],
  examples: tool.examples || [],
  alternatives: tool.alternatives || [],
  pricing_details: tool.pricingDetails || null,
  github_stars: tool.githubStars ?? null,
  github_license: tool.githubLicense || null,
  github_language: tool.githubLanguage || null,
});

export function createMcpTools({ fetchImpl = globalThis.fetch, apiOrigin = 'https://app.collectiveai.tools' } = {}) {
  const cached = createApiClient({ fetchImpl, apiOrigin, timeoutMs: 8000, cacheTtlMs: 300000 });
  // Coalesce concurrent identical upstream calls into one backend request.
  const inFlight = new Map();
  const getJson = endpoint => {
    if (!inFlight.has(endpoint)) {
      inFlight.set(
        endpoint,
        cached(endpoint).finally(() => inFlight.delete(endpoint))
      );
    }
    return inFlight.get(endpoint);
  };

  const findTool = async ref => {
    const value = cleanQuery(ref);
    if (!value) return null;
    if (/^[a-fA-F0-9]{24}$/.test(value)) {
      const result = await getJson(`/api/ai-tools/${value}`).catch(() => null);
      return result?.data || null;
    }
    const result = await getJson(`/api/ai-tools${qs({ search: value, limit: 5 })}`);
    const rows = Array.isArray(result.data) ? result.data : [];
    const exact = rows.find(tool => tool.name?.toLowerCase() === value.toLowerCase());
    if (!exact) return null;
    // List endpoint omits detail fields; one cached detail fetch fills them.
    const detail = await getJson(`/api/ai-tools/${exact._id}`).catch(() => null);
    return detail?.data || exact;
  };

  const handlers = {
    async search_tools({ query = '', category, pricing, limit, page, sort = 'popular' } = {}) {
      const capped = clampLimit(limit);
      const result = await getJson(
        `/api/ai-tools${qs({
          search: cleanQuery(query),
          category: cleanQuery(category),
          pricing: cleanQuery(pricing).toLowerCase().replace(/[\s_]+/g, '-'),
          sort: ['popular', 'newest', 'name'].includes(sort) ? sort : 'popular',
          limit: capped,
          page: clampPage(page),
        })}`
      );
      return {
        total: result.pagination?.total ?? null,
        page: result.pagination?.page ?? clampPage(page),
        results: (Array.isArray(result.data) ? result.data : []).slice(0, capped).map(toolSummary),
        note: 'Pricing tiers are checked during community review and can change; cite listing_url and tell users to confirm current plans.',
      };
    },
    async get_tool({ id, name } = {}) {
      const tool = await findTool(id || name);
      if (!tool) return { error: `No tool found for "${id || name || ''}". Try search_tools first.` };
      return { tool: toolDetail(tool) };
    },
    async compare_tools({ tools = [] } = {}) {
      const refs = Array.isArray(tools) ? tools.slice(0, 5) : [];
      if (refs.length < 2) return { error: 'Pass 2–5 tool ids or exact names in "tools".' };
      const found = await Promise.all(refs.map(findTool));
      return {
        results: found.filter(Boolean).map(toolDetail),
        ...(found.some(tool => !tool)
          ? { not_found: refs.filter((_, index) => !found[index]) }
          : {}),
        note: 'Compare on pricing tier, categories, use cases, and limitations. Cite each listing_url; do not invent scores.',
      };
    },
    async get_leaderboard({ limit } = {}) {
      const capped = Math.min(clampLimit(limit, 10), 10);
      const result = await getJson('/api/ai-tools/leaderboard');
      const rows = Array.isArray(result.data) ? result.data : [];
      return {
        metric: 'community votes (totals intentionally not published — do not invent scores)',
        leaderboard_url: `${SITE}/leaderboard`,
        results: rows.slice(0, capped).map((tool, index) => ({
          rank: tool.rank ?? index + 1,
          ...toolSummary(tool),
        })),
      };
    },
    async find_mcp_server({ query = '', category, language, limit, page } = {}) {
      const capped = clampLimit(limit);
      const result = await getJson(
        `/api/mcp${qs({
          search: cleanQuery(query),
          category: cleanQuery(category),
          language: cleanQuery(language),
          sort: 'stars',
          limit: capped,
          page: clampPage(page),
        })}`
      );
      return {
        total: result.pagination?.total ?? null,
        page: result.pagination?.page ?? clampPage(page),
        results: (Array.isArray(result.data) ? result.data : []).slice(0, capped).map(server => ({
          id: server.id || String(server._id),
          name: server.name,
          description: truncate(server.description),
          author: server.author,
          categories: names(server.categories),
          tags: server.tags || [],
          language: typeof server.language === 'object' ? server.language?.name || null : null,
          stars: server.stars ?? 0,
          is_official: Boolean(server.isOfficial),
          license: server.license || null,
          github_url: server.githubUrl,
          listing_url: `${SITE}/mcp-catalog/${server.id || server._id}`,
        })),
      };
    },
    async search_prompts({ query = '', source, limit } = {}) {
      const capped = clampLimit(limit);
      const wanted = ['fabric', 'anthropic', 'user'].includes(String(source).toLowerCase())
        ? String(source).toLowerCase()
        : null;
      // Upstream has no source filter: fetch one capped page, filter here.
      const result = await getJson(
        `/api/prompts${qs({ search: cleanQuery(query), sort: 'rating', limit: wanted ? 50 : capped, page: 1 })}`
      );
      const rows = (Array.isArray(result.prompts) ? result.prompts : []).filter(
        prompt => !wanted || prompt.source === wanted
      );
      return {
        total: wanted ? rows.length : result.total ?? null,
        results: rows.slice(0, capped).map(prompt => ({
          id: String(prompt._id),
          title: prompt.title,
          description: truncate(prompt.description),
          source: prompt.source,
          tags: prompt.tags || [],
          content: truncate(prompt.content, 4000),
          listing_url: `${SITE}/prompts?prompt=${prompt._id}`,
        })),
      };
    },
    async search_skills({ query = '', category, limit } = {}) {
      const capped = clampLimit(limit);
      // Upstream returns all approved skills; the 5-min cache absorbs it.
      const result = await getJson(
        `/api/skills${qs({ q: cleanQuery(query), category: cleanQuery(category).toLowerCase() })}`
      );
      const rows = Array.isArray(result.data) ? result.data : [];
      return {
        total: result.total ?? rows.length,
        results: rows.slice(0, capped).map(skill => ({
          id: String(skill.id || skill._id),
          name: skill.name,
          description: truncate(skill.description),
          author: skill.author,
          category: skill.category,
          tags: skill.tags || [],
          stars: skill.stars ?? 0,
          install_command: skill.installCommand,
          compatible_agents: skill.compatibleAgents || [],
          repo: skill.repo,
          listing_url: `${SITE}/skills`,
        })),
      };
    },
  };

  return {
    handlers,
    async call(name, args = {}) {
      const handler = handlers[name];
      if (!handler)
        return { error: `Unknown tool "${name}". Available: ${Object.keys(handlers).join(', ')}` };
      return handler(args && typeof args === 'object' ? args : {});
    },
  };
}

const str = description => ({ type: 'string', description });
const num = description => ({ type: 'integer', minimum: 1, maximum: 10, description });

export const MCP_TOOL_DEFINITIONS = [
  {
    name: 'search_tools',
    description:
      'Search the Collective AI Tools index. Pricing tiers (free/freemium/paid/open source) are checked during community review. Cite each result listing_url.',
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Search text, e.g. "video editor"'),
        category: str('Category name or slug, e.g. "Writing"'),
        pricing: { type: 'string', enum: ['free', 'freemium', 'paid', 'open-source'] },
        sort: { type: 'string', enum: ['popular', 'newest', 'name'] },
        limit: num('Max results, default 8, max 10'),
        page: { type: 'integer', minimum: 1, maximum: 50, description: 'Page, default 1' },
      },
    },
  },
  {
    name: 'get_tool',
    description: 'Get the full listing for one AI tool by id or exact name, including pricing tier and pricing_checked_at when recorded.',
    inputSchema: { type: 'object', properties: { id: str('Tool id from search_tools'), name: str('Exact tool name') } },
  },
  {
    name: 'compare_tools',
    description: 'Compare 2–5 AI tools side by side (pricing, categories, use cases, limitations). Pass ids or exact names.',
    inputSchema: {
      type: 'object',
      required: ['tools'],
      properties: { tools: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 5 } },
    },
  },
  {
    name: 'get_leaderboard',
    description: 'Community-voted top AI tools. Vote totals are intentionally not published — report rank only, never invent scores.',
    inputSchema: { type: 'object', properties: { limit: num('Max results, default 10, max 10') } },
  },
  {
    name: 'find_mcp_server',
    description: 'Find MCP servers in the catalog by query, category, or language, with GitHub stars and listing links.',
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Search text, e.g. "postgres"'),
        category: str('Category name or slug'),
        language: str('Implementation language, e.g. "TypeScript"'),
        limit: num('Max results, default 8, max 10'),
        page: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: 'search_prompts',
    description: 'Search the prompts library (Fabric, Anthropic, and community prompts) with deep links to each prompt.',
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Search text, e.g. "summarize"'),
        source: { type: 'string', enum: ['fabric', 'anthropic', 'user'] },
        limit: num('Max results, default 8, max 10'),
      },
    },
  },
  {
    name: 'search_skills',
    description: 'Search agent skills with install commands and compatible agents (Claude Code, Cursor, Codex, …).',
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Search text, e.g. "code review"'),
        category: str('coding, security, design, automation, productivity, infrastructure, performance'),
        limit: num('Max results, default 8, max 10'),
      },
    },
  },
];

const rpcResult = (id, value) => ({ jsonrpc: '2.0', id, result: value });
const rpcError = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

export function createMcpHandler(options = {}) {
  const tools = createMcpTools(options);
  async function handleMessage(message) {
    if (!message || typeof message !== 'object' || Array.isArray(message))
      return rpcError(null, -32600, 'Invalid Request: expected a single JSON-RPC object');
    const { id, method, params } = message;
    const isNotification = id === undefined || id === null;
    switch (method) {
      case 'initialize':
        return rpcResult(id, {
          protocolVersion: SUPPORTED_PROTOCOLS.includes(params?.protocolVersion)
            ? params.protocolVersion
            : SUPPORTED_PROTOCOLS[1],
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions:
            'Search the Collective AI Tools index. Pricing tiers are checked during community review and can change — cite each result listing_url and tell users to confirm current plans. Leaderboard vote totals are intentionally unpublished; never invent scores.',
        });
      case 'notifications/initialized':
      case 'notifications/cancelled':
        return null;
      case 'ping':
        return rpcResult(id, {});
      case 'tools/list':
        return rpcResult(id, { tools: MCP_TOOL_DEFINITIONS });
      case 'tools/call': {
        const name = params?.name;
        if (!name || typeof name !== 'string')
          return rpcError(id, -32602, 'Invalid params: tools/call requires a tool name');
        try {
          const output = await tools.call(name, params.arguments || {});
          return rpcResult(id, {
            content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
            structuredContent: output,
            isError: Boolean(output?.error),
          });
        } catch {
          return rpcResult(id, {
            content: [{ type: 'text', text: JSON.stringify({ error: 'Upstream index temporarily unavailable. Please try again shortly.' }) }],
            isError: true,
          });
        }
      }
      default:
        return isNotification ? null : rpcError(id, -32601, `Method not found: ${method}`);
    }
  }

  return async function handler(req, res) {
    const sendJson = (code, body) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      if (typeof res.status === 'function') return res.status(code).send(body === undefined ? undefined : JSON.stringify(body));
      res.writeHead(code);
      return res.end(body === undefined ? undefined : JSON.stringify(body));
    };
    if (req.method === 'GET' || req.method === 'HEAD') {
      // Human/agent discovery; CDN-cacheable, never hits the backend.
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
      return sendJson(200, {
        name: SERVER_INFO.name,
        version: SERVER_INFO.version,
        description:
          'Collective MCP server: search AI tools with checked pricing, compare tools, find MCP servers, prompts, and skills. Cite listing_url in results.',
        endpoint: `${SITE}/mcp`,
        transport: 'streamable-http (stateless Vercel function over cached public APIs; no direct DB access)',
        docs: `${SITE}/agents`,
        tools: MCP_TOOL_DEFINITIONS.map(tool => tool.name),
        connect: {
          claude_code: `claude mcp add --transport http collective-ai-tools ${SITE}/mcp`,
          cursor: { mcpServers: { 'collective-ai-tools': { type: 'http', url: `${SITE}/mcp` } } },
          codex: `[mcp_servers.collective-ai-tools]\nurl = "${SITE}/mcp"`,
        },
      });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, HEAD, POST');
      return sendJson(405, rpcError(null, -32000, 'Method not allowed'));
    }
    res.setHeader('Cache-Control', 'no-store');
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { return sendJson(400, rpcError(null, -32700, 'Parse error')); }
    }
    const response = await handleMessage(body);
    if (response === null) return sendJson(202, undefined);
    return sendJson(200, response);
  };
}
