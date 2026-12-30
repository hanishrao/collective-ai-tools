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
  if (text.length <= max) return text;
  const end = max - 1;
  const splitsPair = /[\uD800-\uDBFF]/.test(text[end - 1]) && /[\uDC00-\uDFFF]/.test(text[end]);
  return `${text.slice(0, splitsPair ? end - 1 : end).trimEnd()}…`;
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

const recommendRow = row => ({
  type: row.type === 'mcp' ? 'mcp' : 'tool',
  id: String(row.id ?? row._id),
  name: row.name ?? row.title,
  description: truncate(row.description),
  categories: names(row.categories).length ? names(row.categories) : row.category ? [row.category?.name || row.category] : [],
  pricing: row.pricing ? [row.pricing?.name || row.pricing].flat().filter(Boolean).map(String) : [],
  website: row.url || row.website || null,
  listing_url: row.type === 'mcp' ? `${SITE}/mcp-catalog/${row.id ?? row._id}` : `${SITE}/tools/${row.id ?? row._id}`,
});

/** Broad jobs: /api/recommend returns mode:"stack" with ordered workflow steps. */
export const parseRecommendStack = result => {
  const raw = Array.isArray(result?.stack) ? result.stack : Array.isArray(result?.steps) ? result.steps : [];
  const steps = raw
    .map((entry, index) => {
      if (!entry || typeof entry !== 'object') return null;
      const tool = entry.tool || entry.item || entry.recommendation || entry;
      if (!tool?.name && !tool?.title) return null;
      const category =
        entry.category?.name || entry.category || entry.label || entry.stage ||
        (tool !== entry ? entry.title : undefined) || names(tool.categories)[0] || null;
      const step = Number.isFinite(entry.step ?? entry.order ?? entry.position)
        ? Math.round(entry.step ?? entry.order ?? entry.position) : index + 1;
      return { step, category: category ? String(category) : null, tool: recommendRow(tool) };
    })
    .filter(Boolean)
    .sort((a, b) => a.step - b.step)
    .slice(0, 8)
    .map((entry, index) => ({ ...entry, step: index + 1 }));
  return result?.mode !== 'list' && steps.length >= 2 ? steps : [];
};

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

  const recommendCache = new Map();
  const handlers = {
    async recommend_tools({ query = '', lang = 'en', limit } = {}) {
      const q = String(query ?? '').trim().slice(0, 300);
      if (!q) return { error: 'Pass a natural-language job in "query", e.g. "free tool to make faceless videos".' };
      const language = ['en', 'zh', 'es', 'hi', 'ja'].includes(lang) ? lang : 'en';
      const capped = clampLimit(limit, 5);
      const key = `${language}:${q.toLowerCase()}`;
      let pending = recommendCache.get(key);
      if (!pending || pending.expires < Date.now()) {
        pending = {
          expires: Date.now() + 300000,
          promise: (async () => {
            const response = await fetchImpl(new URL('/api/recommend', apiOrigin).href, {
              method: 'POST',
              headers: { Accept: 'application/json', 'Content-Type': 'application/json', Origin: SITE },
              body: JSON.stringify({ query: q, lang: language }),
              signal: AbortSignal.timeout(15000),
              redirect: 'error',
            });
            if (!response.ok) throw new Error(`recommend upstream ${response.status}`);
            return response.json();
          })(),
        };
        pending.promise.catch(() => recommendCache.delete(key));
        recommendCache.set(key, pending);
      }
      const result = await pending.promise;
      const rows = Array.isArray(result.results) ? result.results : [];
      const stack = parseRecommendStack(result);
      const mode = stack.length ? 'stack' : 'list';
      return {
        query: q,
        mode,
        intent: result.intent || null,
        results: rows.slice(0, capped).map(recommendRow),
        stack,
        note: mode === 'stack'
          ? 'Broad job: present stack as a numbered workflow in step order — one tool per stage, with its category and checked pricing tier; cite each listing_url and tell users to confirm current plans. Docs: https://collectiveai.tools/agents'
          : 'Recommendations are real index listings ranked for the stated job; pricing tiers are checked during review and can change. Cite listing_url and tell users to confirm current plans. Docs: https://collectiveai.tools/agents',
      };
    },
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

const str = (description, extra = {}) => ({ type: 'string', maxLength: 120, description, ...extra });
const num = (description, def = 8) => ({
  type: 'integer', minimum: 1, maximum: 10, default: def, description,
});
const page = {
  type: 'integer', minimum: 1, maximum: 50, default: 1,
  description: 'Result page for pagination (1-50, default 1). Use with the returned total to page through more matches.',
};
// All tools are read-only lookups over a public index that changes as
// listings are reviewed, so: read-only, non-destructive, idempotent for a
// given index state, and open-world (results come from the live catalog).
const annotations = title => ({
  title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true,
});
const toolSummarySchema = {
  type: 'object',
  description: 'One AI tool listing summary.',
  properties: {
    id: { type: 'string', description: 'Stable listing id; pass to get_tool or compare_tools.' },
    name: { type: 'string', description: 'Tool name.' },
    description: { type: 'string', description: 'What the tool does (truncated to ~600 chars in lists, ~2000 in detail).' },
    categories: { type: 'array', items: { type: 'string' }, description: 'Category names, e.g. ["Writing"].' },
    pricing: { type: 'array', items: { type: 'string' }, description: 'Checked pricing tiers, e.g. ["Freemium"]. Confirm current plans before advising a purchase.' },
    pricing_checked_at: { type: ['string', 'null'], description: 'Date the pricing tier was last checked during review, or null if not recorded.' },
    pricing_url: { type: ['string', 'null'], description: 'Vendor pricing page URL when recorded, else null.' },
    tags: { type: 'array', items: { type: 'string' }, description: 'Free-form tags.' },
    website: { type: 'string', description: 'Vendor website URL.' },
    listing_url: { type: 'string', description: 'Canonical Collective AI Tools listing URL. Cite this to the user.' },
  },
  required: ['id', 'name', 'listing_url'],
};
const toolDetailSchema = {
  ...toolSummarySchema,
  description: 'Full AI tool listing: summary fields plus use cases, limitations, examples, alternatives, pricing details, and GitHub metadata when recorded.',
  properties: {
    ...toolSummarySchema.properties,
    use_cases: { type: 'array', items: { type: 'string' } },
    limitations: { type: 'array', items: { type: 'string' } },
    examples: { type: 'array', items: { type: 'string' } },
    alternatives: { type: 'array', items: { type: 'string' } },
    pricing_details: { type: ['string', 'null'] },
    github_stars: { type: ['integer', 'null'] },
    github_license: { type: ['string', 'null'] },
    github_language: { type: ['string', 'null'] },
  },
};
const listOutput = (itemSchema, extra = {}) => ({
  type: 'object',
  properties: {
    total: { type: ['integer', 'null'], description: 'Total matches in the index, or null when the upstream does not report it.' },
    page: { type: 'integer', description: 'Page returned (echoes the clamped page argument).' },
    results: { type: 'array', items: itemSchema, description: 'Matching listings, best first, capped at the requested limit (max 10).' },
    note: { type: 'string', description: 'Usage guidance for presenting these results.' },
    error: { type: 'string', description: 'Present instead of results when the call cannot be satisfied; follow its recovery hint.' },
    ...extra,
  },
});

export const MCP_TOOL_DEFINITIONS = [
  {
    name: 'recommend_tools',
    title: 'Recommend AI Tools for a Job',
    description:
      'Recommend the best AI tools and MCP servers for a natural-language job: "free tool to make faceless videos", "I need meeting notes in Chinese", "automate spreadsheet cleanup". ' +
      'Use this first when a user describes a job or outcome rather than naming a category or tool, in Claude, ChatGPT, Cursor, Codex, or any MCP client; intent (categories, pricing, keywords) is parsed server-side and matched against real, pricing-checked index listings — tools are never invented. Broad, multi-step jobs ("start a YouTube channel", "launch my SaaS") return mode:"stack": an ordered workflow with one tool per stage instead of a flat list. ' +
      'Do not use it for exact keyword/category browsing (use search_tools), one known tool in depth (get_tool), side-by-side comparison (compare_tools), the global popularity board (get_leaderboard), or prompts/skills (search_prompts, search_skills). ' +
      'Returns {query, mode:"list"|"stack", intent:{categories, pricing, keywords}, results:[{type:"tool"|"mcp", id, name, description, categories, pricing, website, listing_url}], stack:[{step, category, tool:{...same listing fields}}], note}. ' +
      'When mode is "stack", present stack as numbered steps in order (stage category, tool, checked pricing); otherwise present the top 3-5 results. Cite each listing_url, tell users to confirm current plans, and never invent prices, scores, or features beyond returned fields. ' +
      'Example: {query:"free tool to make faceless videos", limit:5}. Docs: https://collectiveai.tools/agents.',
    annotations: annotations('Recommend AI Tools for a Job'),
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string', maxLength: 300, description: 'The job in plain language, including constraints like free/paid, language, or platform, e.g. "free tool to make faceless videos".' },
        lang: { type: 'string', enum: ['en', 'zh', 'es', 'hi', 'ja'], default: 'en', description: 'Language of the query/descriptions: en, zh (Simplified Chinese, full listing descriptions), es, hi, or ja. Default en.' },
        limit: num('Maximum recommendations to return, 1-10, default 5. Present 3-5 to the user.', 5),
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Echo of the job query.' },
        mode: { type: 'string', enum: ['list', 'stack'], description: '"stack" for broad multi-step jobs: present stack as a numbered workflow. "list" for a narrow job: present results ranked.' },
        intent: {
          type: ['object', 'null'],
          description: 'Parsed intent used for matching.',
          properties: {
            categories: { type: 'array', items: { type: 'string' } },
            pricing: { type: 'array', items: { type: 'string' } },
            keywords: { type: 'array', items: { type: 'string' } },
          },
        },
        results: {
          type: 'array',
          items: {
            type: 'object',
            description: 'One recommended listing (AI tool or MCP server).',
            properties: {
              type: { type: 'string', enum: ['tool', 'mcp'] },
              id: { type: 'string', description: 'Stable listing id.' },
              name: { type: 'string' },
              description: { type: 'string', description: 'What it does (truncated ~600 chars); Chinese when lang=zh.' },
              categories: { type: 'array', items: { type: 'string' } },
              pricing: { type: 'array', items: { type: 'string' }, description: 'Checked pricing tier for tools; empty for MCP servers.' },
              website: { type: ['string', 'null'] },
              listing_url: { type: 'string', description: 'Canonical listing URL. Cite this to the user.' },
            },
            required: ['type', 'id', 'name', 'listing_url'],
          },
        },
        stack: {
          type: 'array',
          description: 'Ordered workflow steps when mode is "stack" (empty in list mode): one tool per stage, in step order.',
          items: {
            type: 'object',
            properties: {
              step: { type: 'integer', description: '1-based position in the workflow.' },
              category: { type: ['string', 'null'], description: 'Workflow stage for this step, e.g. "Video editing".' },
              tool: {
                type: 'object',
                description: 'The recommended listing for this stage (same fields as a results item).',
                properties: {
                  type: { type: 'string', enum: ['tool', 'mcp'] },
                  id: { type: 'string' },
                  name: { type: 'string' },
                  description: { type: 'string' },
                  categories: { type: 'array', items: { type: 'string' } },
                  pricing: { type: 'array', items: { type: 'string' }, description: 'Checked pricing tier; empty for MCP servers.' },
                  website: { type: ['string', 'null'] },
                  listing_url: { type: 'string', description: 'Canonical listing URL. Cite this to the user.' },
                },
                required: ['type', 'id', 'name', 'listing_url'],
              },
            },
            required: ['step', 'tool'],
          },
        },
        note: { type: 'string', description: 'Usage guidance for presenting recommendations.' },
        error: { type: 'string', description: 'Present when query is empty; ask the user for the job.' },
      },
    },
  },
  {
    name: 'search_tools',
    title: 'Search AI Tools',
    description:
      'Search the Collective AI Tools index (1,800+ AI tools) by keyword, category, and checked pricing tier. ' +
      'Use this first when a user asks for an AI tool for a job ("video editor", "free image generator", "AI for spreadsheets"), wants alternatives, or asks what exists in a category. ' +
      'Do not use it to fetch one known tool in depth (use get_tool), to rank the most popular tools (use get_leaderboard), or to find MCP servers, prompts, or agent skills (use find_mcp_server, search_prompts, search_skills). ' +
      'Returns total, page, and results[] with id, name, description, categories, pricing tiers, pricing_checked_at, tags, website, and listing_url. ' +
      'Pricing tiers (free/freemium/paid/open-source) are checked during community review but can change: cite each listing_url and tell users to confirm current plans on the vendor site. ' +
      'Example: {query:"video editor", pricing:"free", limit:5}.',
    annotations: annotations('Search AI Tools'),
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Free-text search over tool names and descriptions, e.g. "video editor", "logo maker", "meeting notes". Omit or leave empty to browse by category/pricing only. Max 120 characters.'),
        category: str('Category name or slug to narrow results, e.g. "Writing", "image-generator", "Developer Tools". Omit to search all categories.'),
        pricing: {
          type: 'string', enum: ['free', 'freemium', 'paid', 'open-source'],
          description: 'Only return tools whose checked pricing tier matches: "free" (no paid plan needed), "freemium" (free tier plus paid plans), "paid" (paid only), "open-source". Omit for any pricing.',
        },
        sort: {
          type: 'string', enum: ['popular', 'newest', 'name'], default: 'popular',
          description: 'Result order: "popular" (default, most viewed first), "newest" (recently added first), or "name" (alphabetical).',
        },
        limit: num('Maximum results to return, 1-10, default 8. Keep small (3-5) when presenting options to a user.'),
        page,
      },
    },
    outputSchema: listOutput(toolSummarySchema),
  },
  {
    name: 'get_tool',
    title: 'Get AI Tool Details',
    description:
      'Get the full listing for one AI tool: description, categories, checked pricing tier with pricing_checked_at and pricing_url, tags, use cases, limitations, examples, alternatives, and GitHub stars/license/language when recorded. ' +
      'Use after search_tools when the user picks a tool, asks "tell me more about X", or needs pricing/limitations before recommending. ' +
      'Do not use it for discovery across many tools (use search_tools) or for side-by-side comparison of several tools (use compare_tools). ' +
      'Identify the tool by id (preferred, from search_tools/compare_tools/get_leaderboard results) or by exact name; fuzzy names return an error telling you to search first. ' +
      'Returns {tool:{...}} or {error}. Cite tool.listing_url. Example: {name:"ChatGPT"} or {id:"<24-char id from search_tools>"}.',
    annotations: annotations('Get AI Tool Details'),
    inputSchema: {
      type: 'object',
      properties: {
        id: str('Listing id from a previous search_tools, compare_tools, or get_leaderboard result (24-character hex). Preferred over name.'),
        name: str('Exact tool name as listed, e.g. "ChatGPT". Case-insensitive but must match the full listed name; partial names return an error.'),
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        tool: toolDetailSchema,
        error: { type: 'string', description: 'Present when no listing matches; recover by calling search_tools.' },
      },
    },
  },
  {
    name: 'compare_tools',
    title: 'Compare AI Tools',
    description:
      'Compare 2-5 AI tools side by side in one call: each result carries pricing tier and pricing_checked_at, categories, use cases, limitations, examples, alternatives, and GitHub metadata when recorded. ' +
      'Use when a user asks "X vs Y", is choosing between named tools, or wants a shortlist evaluated on the same fields. ' +
      'Do not use it to discover tools (use search_tools first to get exact names/ids) or for a single tool (use get_tool). ' +
      'Pass listing ids (preferred) or exact names; unknown entries come back in not_found instead of failing the call, so check not_found and tell the user which names were not in the index. ' +
      'Returns {results:[tool details], not_found?:[unmatched refs], note}. Compare only on returned fields, cite each listing_url, and never invent scores, prices, or features. ' +
      'Example: {tools:["ChatGPT","Claude","Gemini"]}.',
    annotations: annotations('Compare AI Tools'),
    inputSchema: {
      type: 'object',
      required: ['tools'],
      properties: {
        tools: {
          type: 'array', items: { type: 'string', maxLength: 120 }, minItems: 2, maxItems: 5,
          description: 'The 2-5 tools to compare, each a listing id from search_tools (preferred) or an exact listed name, e.g. ["ChatGPT","Claude"]. Extra entries beyond 5 are ignored.',
        },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        results: { type: 'array', items: toolDetailSchema, description: 'Full listing for each matched tool, in input order.' },
        not_found: { type: 'array', items: { type: 'string' }, description: 'Input refs with no matching listing; present only when some refs did not match.' },
        note: { type: 'string', description: 'Guidance for presenting the comparison.' },
        error: { type: 'string', description: 'Present when fewer than 2 tools were passed.' },
      },
    },
  },
  {
    name: 'get_leaderboard',
    title: 'AI Tools Leaderboard',
    description:
      'Get the community leaderboard: the top AI tools by community votes, ranked, each with name, description, categories, checked pricing tier, and listing_url. ' +
      'Use when a user asks for the best/most popular/top AI tools overall, or wants a trusted starting shortlist without a specific job in mind. ' +
      'Do not use it for a specific task or category (use search_tools with query/category) — the leaderboard is global, not per-category. ' +
      'Vote totals are intentionally not published: report rank and listing facts only, never invent vote counts or scores. ' +
      'Returns {metric, leaderboard_url, results:[{rank, ...tool summary}]}. Cite listing_url per tool and leaderboard_url for the full board. Example: {limit:5} for a top-5 answer.',
    annotations: annotations('AI Tools Leaderboard'),
    inputSchema: {
      type: 'object',
      properties: {
        limit: num('How many top tools to return, 1-10, default 10. Use 3-5 for a short answer, 10 for a fuller board.', 10),
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        metric: { type: 'string', description: 'What the ranking measures and the no-invented-scores rule.' },
        leaderboard_url: { type: 'string', description: 'Full leaderboard page URL to cite.' },
        results: {
          type: 'array',
          items: {
            ...toolSummarySchema,
            properties: {
              rank: { type: 'integer', description: 'Leaderboard rank, 1 = top.' },
              ...toolSummarySchema.properties,
            },
            required: ['rank', 'id', 'name', 'listing_url'],
          },
          description: 'Top tools in rank order.',
        },
        error: { type: 'string' },
      },
    },
  },
  {
    name: 'find_mcp_server',
    title: 'Find MCP Servers',
    description:
      'Find Model Context Protocol (MCP) servers in the catalog (1,200+ servers) by keyword, category, or implementation language, sorted by GitHub stars. ' +
      'Use when a user wants to connect an AI agent/client (Claude, Cursor, Codex, etc.) to a service or data source — e.g. "MCP server for Postgres", "GitHub MCP", "browser automation MCP" — or asks what MCP servers exist for a category. ' +
      'Do not use it for end-user AI apps (use search_tools), prompt templates (search_prompts), or installable agent skills (search_skills). ' +
      'Returns total, page, and results[] with id, name, description, author, categories, tags, language, stars, is_official, license, github_url, and listing_url. ' +
      'Prefer is_official servers and higher stars when recommending, cite listing_url, and point users to github_url/listing for install instructions — this tool does not install anything. ' +
      'Example: {query:"postgres", language:"TypeScript", limit:5}.',
    annotations: annotations('Find MCP Servers'),
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Free-text search over server names and descriptions, e.g. "postgres", "github", "web search". Omit to browse by category/language. Max 120 characters.'),
        category: str('Category name or slug to narrow results, e.g. "Databases", "Developer Tools". Omit for all categories.'),
        language: str('Implementation language filter, e.g. "TypeScript", "Python", "Go". Omit for any language.'),
        limit: num('Maximum results to return, 1-10, default 8.'),
        page,
      },
    },
    outputSchema: listOutput({
      type: 'object',
      description: 'One MCP server listing.',
      properties: {
        id: { type: 'string', description: 'Listing id.' },
        name: { type: 'string' },
        description: { type: 'string', description: 'What the server exposes to agents (truncated ~600 chars).' },
        author: { type: ['string', 'null'], description: 'Publisher/author when recorded.' },
        categories: { type: 'array', items: { type: 'string' } },
        tags: { type: 'array', items: { type: 'string' } },
        language: { type: ['string', 'null'], description: 'Implementation language, or null if not recorded.' },
        stars: { type: 'integer', description: 'GitHub stars at last enrichment; 0 may mean not yet enriched, not necessarily unpopular.' },
        is_official: { type: 'boolean', description: 'True when published by the service/vendor itself.' },
        license: { type: ['string', 'null'], description: 'Open-source license when recorded.' },
        github_url: { type: ['string', 'null'], description: 'Source repository URL; install instructions live there or on the listing.' },
        listing_url: { type: 'string', description: 'Canonical catalog listing URL. Cite this to the user.' },
      },
      required: ['id', 'name', 'listing_url'],
    }),
  },
  {
    name: 'search_prompts',
    title: 'Search Prompt Library',
    description:
      'Search the prompt library (330+ reusable prompts from Fabric, Anthropic, and the community) and return the full prompt text ready to use or adapt. ' +
      'Use when a user wants a ready-made prompt template for a task — e.g. "prompt to summarize a paper", "Fabric pattern for extracting wisdom", "code review prompt" — or asks what prompts exist for a topic. ' +
      'Do not use it to find AI tools/apps (search_tools), MCP servers (find_mcp_server), or agent skills with install commands (search_skills); prompts are text templates, not software. ' +
      'Returns total and results[] with id, title, description, source (fabric = Daniel Miessler Fabric patterns, anthropic = Anthropic prompt library, user = community submissions), tags, content (the prompt template itself, truncated at 4000 chars — placeholders like {{input}} are meant to be filled by the user), and listing_url deep link. ' +
      'Present the content as a template the user can copy, name its source, and cite listing_url. When filtering by source, total counts only the filtered page, so treat it as a lower bound. ' +
      'Example: {query:"summarize", source:"fabric", limit:3}.',
    annotations: annotations('Search Prompt Library'),
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Free-text search over prompt titles and descriptions, e.g. "summarize", "extract wisdom", "write essay". Omit to browse top-rated prompts. Max 120 characters.'),
        source: {
          type: 'string', enum: ['fabric', 'anthropic', 'user'],
          description: 'Restrict to one collection: "fabric" (Daniel Miessler Fabric patterns), "anthropic" (Anthropic prompt library), or "user" (community submissions). Omit to search all sources.',
        },
        limit: num('Maximum prompts to return, 1-10, default 8. Prompt content is long; use 1-3 when you will show full text.'),
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        total: { type: ['integer', 'null'], description: 'Total matches; when source is set this counts the filtered page only (lower bound).' },
        results: {
          type: 'array',
          items: {
            type: 'object',
            description: 'One prompt template.',
            properties: {
              id: { type: 'string', description: 'Prompt id; also the ?prompt= deep-link value.' },
              title: { type: 'string' },
              description: { type: 'string', description: 'What the prompt does (truncated ~600 chars).' },
              source: { type: 'string', enum: ['fabric', 'anthropic', 'user'], description: 'Collection the prompt comes from.' },
              tags: { type: 'array', items: { type: 'string' } },
              content: { type: 'string', description: 'The prompt template text, truncated at 4000 chars. Placeholders such as {{input}} are filled in by the user.' },
              listing_url: { type: 'string', description: 'Deep link to this prompt in the library. Cite this to the user.' },
            },
            required: ['id', 'title', 'content', 'listing_url'],
          },
        },
        error: { type: 'string' },
      },
    },
  },
  {
    name: 'search_skills',
    title: 'Search Agent Skills',
    description:
      'Search installable agent skills (reusable instruction packs for coding agents) with install commands and compatible agents. ' +
      'Use when a user wants to add a capability to Claude Code, Cursor, Codex, or a similar agent — e.g. "skill for code review", "security audit skill" — or asks what skills exist for a category. ' +
      'Do not use it for prompt templates without install steps (search_prompts), MCP servers (find_mcp_server), or end-user AI tools (search_tools). ' +
      'Returns total and results[] with id, name, description, author, category, tags, stars, install_command, compatible_agents, repo, and listing_url. ' +
      'Show install_command verbatim and name compatible_agents before suggesting installation; this tool only searches, it does not install. Cite listing_url. ' +
      'Example: {query:"code review", category:"coding", limit:5}.',
    annotations: annotations('Search Agent Skills'),
    inputSchema: {
      type: 'object',
      properties: {
        query: str('Free-text search over skill names and descriptions, e.g. "code review", "testing", "security". Omit to browse by category. Max 120 characters.'),
        category: {
          type: 'string',
          enum: ['coding', 'security', 'design', 'automation', 'productivity', 'infrastructure', 'performance'],
          description: 'Skill category filter. Omit to search all categories.',
        },
        limit: num('Maximum results to return, 1-10, default 8.'),
      },
    },
    outputSchema: listOutput({
      type: 'object',
      description: 'One agent skill listing.',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string', description: 'What the skill teaches the agent to do (truncated ~600 chars).' },
        author: { type: ['string', 'null'] },
        category: { type: ['string', 'null'] },
        tags: { type: 'array', items: { type: 'string' } },
        stars: { type: 'integer', description: 'GitHub stars when recorded.' },
        install_command: { type: ['string', 'null'], description: 'Exact command to install the skill; show verbatim, do not paraphrase.' },
        compatible_agents: { type: 'array', items: { type: 'string' }, description: 'Agents the skill supports, e.g. ["Claude Code","Cursor"].' },
        repo: { type: ['string', 'null'], description: 'Source repository URL.' },
        listing_url: { type: 'string', description: 'Skills library URL. Cite this to the user.' },
      },
      required: ['id', 'name', 'listing_url'],
    }),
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
          'Collective MCP server: recommend AI tools for a job, search with checked pricing, compare tools, find MCP servers, prompts, and skills. Cite listing_url in results.',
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
