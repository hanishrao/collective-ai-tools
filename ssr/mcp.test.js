import { describe, it, expect, vi } from 'vitest';
import { createMcpHandler, MCP_TOOL_DEFINITIONS } from './mcp.mjs';

const tool = {
  _id: 'a'.repeat(24),
  name: 'Alpha Writer',
  description: 'AI writing assistant',
  url: 'https://alpha.example',
  categories: [{ name: 'Writing', slug: 'writing' }],
  pricing: [{ name: 'Free', slug: 'free' }],
  pricingCheckedAt: '2026-12-20',
  tags: ['writing'],
  views: 9999,
  voteScore: 7,
};

function mockFetch() {
  const calls = [];
  const fetchImpl = vi.fn(async url => {
    calls.push(String(url));
    const u = new URL(url);
    let body;
    if (u.pathname === '/api/ai-tools/leaderboard')
      body = { data: [{ ...tool, rank: 1 }] };
    else if (u.pathname.startsWith('/api/ai-tools/')) body = { data: tool };
    else if (u.pathname === '/api/ai-tools')
      body = { data: [tool], pagination: { total: 1, page: 1 } };
    else if (u.pathname === '/api/mcp')
      body = {
        data: [{ id: 'pg-mcp', name: 'Postgres MCP', description: 'Query Postgres', author: 'acme', githubUrl: 'https://github.com/acme/pg', categories: [], tags: [], stars: 42 }],
        pagination: { total: 1, page: 1 },
      };
    else if (u.pathname === '/api/prompts')
      body = { prompts: [{ _id: 'b'.repeat(24), title: 'Summarize', description: 'Summarize', content: 'Summarize {{text}}', source: 'fabric', tags: [] }], total: 1 };
    else if (u.pathname === '/api/skills')
      body = { data: [{ id: 'c'.repeat(24), name: 'Code Review', description: 'Review', author: 'acme', category: 'coding', tags: [], stars: 10, installCommand: 'npx skill', compatibleAgents: ['Claude Code'], repo: 'https://github.com/acme/skill' }], total: 1 };
    else throw new Error(`unexpected ${url}`);
    return { ok: true, status: 200, json: async () => body };
  });
  return { fetchImpl, calls };
}

function mockRes() {
  return {
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.code = code; return this; },
    send(body) { this.body = body; return this; },
    end(body) { this.body = body; return this; },
  };
}

const rpc = async (handler, method, params, id = 1) => {
  const res = mockRes();
  await handler({ method: 'POST', body: { jsonrpc: '2.0', id, method, params } }, res);
  return { res, json: res.body ? JSON.parse(res.body) : null };
};

describe('Collective MCP function', () => {
  it('initializes, lists tools, and answers GET discovery without upstream calls', async () => {
    const { fetchImpl, calls } = mockFetch();
    const handler = createMcpHandler({ fetchImpl });
    const init = await rpc(handler, 'initialize', { protocolVersion: '2025-03-26' });
    expect(init.json.result.serverInfo.name).toBe('collective-ai-tools');
    const list = await rpc(handler, 'tools/list', {});
    expect(list.json.result.tools.map(t => t.name)).toEqual(MCP_TOOL_DEFINITIONS.map(t => t.name));
    const res = mockRes();
    await handler({ method: 'GET' }, res);
    expect(JSON.parse(res.body).endpoint).toBe('https://collectiveai.tools/mcp');
    expect(res.headers['Cache-Control']).toContain('s-maxage');
    expect(calls).toHaveLength(0);
  });

  it('tool definitions carry titles, annotations, output schemas, and rich descriptions', () => {
    for (const tool of MCP_TOOL_DEFINITIONS) {
      expect(tool.title, tool.name).toBeTruthy();
      expect(tool.description.length, tool.name).toBeGreaterThan(300);
      expect(tool.description, tool.name).toMatch(/Use /);
      expect(tool.description, tool.name).toMatch(/Do not use/);
      expect(tool.annotations, tool.name).toMatchObject({
        readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true,
      });
      expect(tool.outputSchema?.type, tool.name).toBe('object');
      for (const [param, schema] of Object.entries(tool.inputSchema.properties))
        expect(schema.description, `${tool.name}.${param}`).toBeTruthy();
    }
  });

  it('search_tools caps limit, cites listings, and hides seeded counters', async () => {
    const { fetchImpl, calls } = mockFetch();
    const handler = createMcpHandler({ fetchImpl });
    const out = await rpc(handler, 'tools/call', {
      name: 'search_tools',
      arguments: { query: 'writer', pricing: 'free', limit: 999, page: 999 },
    });
    const structured = out.json.result.structuredContent;
    expect(structured.results[0]).toMatchObject({ name: 'Alpha Writer', pricing: ['Free'] });
    expect(structured.results[0].listing_url).toBe(`https://collectiveai.tools/tools/${'a'.repeat(24)}`);
    expect(JSON.stringify(structured)).not.toContain('9999');
    expect(JSON.stringify(structured)).not.toContain('voteScore');
    expect(calls[0]).toContain('limit=10');
    expect(calls[0]).toContain('page=50');
    // Second identical call is served from the warm cache: no new upstream hit.
    await rpc(handler, 'tools/call', {
      name: 'search_tools',
      arguments: { query: 'writer', pricing: 'free', limit: 999, page: 999 },
    });
    expect(calls).toHaveLength(1);
  });

  it('compare, leaderboard, mcp, prompts, and skills work over public APIs', async () => {
    const { fetchImpl } = mockFetch();
    const handler = createMcpHandler({ fetchImpl });
    const call = async (name, args) =>
      (await rpc(handler, 'tools/call', { name, arguments: args })).json.result.structuredContent;
    expect((await call('get_tool', { name: 'Alpha Writer' })).tool.name).toBe('Alpha Writer');
    expect((await call('compare_tools', { tools: ['Alpha Writer', 'Nope'] })).not_found).toEqual(['Nope']);
    const board = await call('get_leaderboard', { limit: 5 });
    expect(board.results[0].rank).toBe(1);
    expect(JSON.stringify(board)).not.toContain('voteScore');
    expect((await call('find_mcp_server', { query: 'postgres' })).results[0].listing_url)
      .toBe('https://collectiveai.tools/mcp-catalog/pg-mcp');
    expect((await call('search_prompts', { query: 'summarize', source: 'fabric' })).results[0].title).toBe('Summarize');
    expect((await call('search_skills', { query: 'review' })).results[0].install_command).toBe('npx skill');
    expect((await call('nope', {})).error).toMatch(/Unknown tool/);
  });
});
