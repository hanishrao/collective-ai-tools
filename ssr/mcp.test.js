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
  const fetchImpl = vi.fn(async (url, opts) => {
    calls.push(String(url));
    const u = new URL(url);
    let body;
    if (u.pathname === '/api/recommend') {
      expect(opts.method).toBe('POST');
      expect(JSON.parse(opts.body)).toEqual({ query: 'make videos', lang: 'en' });
      body = { intent: { categories: ['video'], pricing: ['free'], keywords: ['video'] },
        results: [{ type: 'tool', id: 'a'.repeat(24), name: 'Alpha Writer', url: 'https://alpha.example', description: 'Makes videos', pricing: 'free', categories: ['video'] },
                  { type: 'mcp', id: 'pg-mcp', name: 'Video MCP', url: 'https://example.com', description: 'Video server', pricing: '', categories: ['video'] }] };
    }
    else if (u.pathname === '/api/ai-tools/leaderboard')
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

  it('truncates descriptions without splitting supplementary characters', async () => {
    const cases = [
      ['a'.repeat(598) + '😀tail', 'a'.repeat(598) + '…'],
      ['a'.repeat(597) + '😀tail', 'a'.repeat(597) + '😀…'],
      ['a'.repeat(599) + '😀tail', 'a'.repeat(599) + '…'],
      ['a'.repeat(598) + '😀', 'a'.repeat(598) + '😀'],
      ['😀'.repeat(301), '😀'.repeat(299) + '…'],
      ['a'.repeat(8000), 'a'.repeat(599) + '…'],
      ['  plain \n text  ', 'plain text'],
      ['', ''],
      [1000000, '1000000'],
      [-1000000, '-1000000'],
    ];
    const fetchImpl = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({ data: cases.map(([description]) => ({ ...tool, description })) }),
    }));
    const handler = createMcpHandler({ fetchImpl });
    const out = await rpc(handler, 'tools/call', { name: 'search_tools', arguments: { limit: 10 } });
    expect(out.json.result.structuredContent.results.map(row => row.description))
      .toEqual(cases.map(([, expected]) => expected));
  });

  it('keeps supplementary characters intact at detail and prompt limits', async () => {
    const fetchImpl = vi.fn(async url => ({
      ok: true, status: 200,
      json: async () => new URL(url).pathname === '/api/prompts'
        ? { prompts: [{ _id: 'p', content: 'c'.repeat(3998) + '😀tail' }] }
        : { data: { ...tool, description: 'b'.repeat(1998) + '😀tail' } },
    }));
    const handler = createMcpHandler({ fetchImpl });
    const detail = await rpc(handler, 'tools/call', { name: 'get_tool', arguments: { id: tool._id } });
    expect(detail.json.result.structuredContent.tool.description).toBe('b'.repeat(1998) + '…');
    const prompts = await rpc(handler, 'tools/call', { name: 'search_prompts', arguments: {} });
    expect(prompts.json.result.structuredContent.results[0].content).toBe('c'.repeat(3998) + '…');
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
    const rec = await call('recommend_tools', { query: 'make videos', limit: 5 });
    expect(rec.mode).toBe('list');
    expect(rec.stack).toEqual([]);
    expect(rec.intent.categories).toEqual(['video']);
    expect(rec.results[0]).toMatchObject({ type: 'tool', pricing: ['free'] });
    expect(rec.results[0].listing_url).toBe(`https://collectiveai.tools/tools/${'a'.repeat(24)}`);
    expect(rec.results[1].listing_url).toBe('https://collectiveai.tools/mcp-catalog/pg-mcp');
    expect((await call('recommend_tools', {})).error).toMatch(/query/);
    expect((await call('nope', {})).error).toMatch(/Unknown tool/);
  });
});

describe('recommend_tools stack mode', () => {
  it('passes through ordered stack steps and declares them in the schema', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({
        mode: 'stack',
        intent: { categories: [], pricing: [], keywords: ['channel'] },
        results: [{ type: 'tool', id: 'r1', name: 'Ranked', pricing: 'free', categories: ['video'] }],
        stack: [
          { step: 2, category: 'Video editing', tool: { type: 'tool', id: 'b', name: 'Editor', url: 'https://e.example', description: 'Cut', pricing: 'freemium', categories: ['video'] } },
          { step: 1, label: 'Script writing', id: 'a', name: 'Writer', description: 'Write', pricing: 'free', categories: ['writing'] },
        ],
      }),
    }));
    const handler = createMcpHandler({ fetchImpl });
    const rec = (await rpc(handler, 'tools/call', { name: 'recommend_tools', arguments: { query: 'start a youtube channel' } })).json.result.structuredContent;
    expect(rec.mode).toBe('stack');
    expect(rec.stack.map(s => [s.step, s.category, s.tool.name, s.tool.pricing])).toEqual([
      [1, 'Script writing', 'Writer', ['free']],
      [2, 'Video editing', 'Editor', ['freemium']],
    ]);
    expect(rec.stack[0].tool.listing_url).toBe('https://collectiveai.tools/tools/a');
    expect(rec.note).toMatch(/numbered workflow/);
    const def = MCP_TOOL_DEFINITIONS.find(t => t.name === 'recommend_tools');
    expect(def.description).toMatch(/stack/);
    expect(def.outputSchema.properties.mode.enum).toEqual(['list', 'stack']);
    expect(def.outputSchema.properties.stack.items.properties.tool.required).toContain('listing_url');
  });
});
