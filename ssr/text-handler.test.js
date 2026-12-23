import { describe, expect, it, vi } from 'vitest';
import { createTextHandler } from './text-handler.mjs';

function response() {
  return {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
    end() {
      return this;
    },
  };
}

const pageOne = {
  data: [{ _id: 'a1', name: 'Alpha', description: 'First', categories: [] }],
  pagination: { total: 2, page: 1, totalPages: 2 },
};
const pageTwo = {
  data: [{ _id: 'b2', name: 'Beta', description: 'Second', categories: [] }],
  pagination: { total: 2, page: 2, totalPages: 2 },
};
const fetchImpl = vi.fn(async url => ({
  ok: true,
  json: async () =>
    new URL(url).searchParams.get('page') === '2' ? pageTwo : pageOne,
}));

describe('text handler', () => {
  it('serves llms.txt as text/plain with live counts when stats respond', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({ aiTools: 1725, mcpServers: 1225, total: 2950 }) }));
    const res = response();
    await createTextHandler({ fetchImpl: fetcher })(
      { method: 'GET', query: { kind: 'llms' } },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Type']).toBe('text/plain; charset=utf-8');
    expect(res.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(res.headers['Cache-Control']).toContain('s-maxage=');
    expect(res.body.startsWith('# Collective AI Tools')).toBe(true);
    expect(res.body).toContain('1,725 AI tools and 1,225 MCP servers');
    expect(fetcher.mock.calls[0][0]).toContain('/api/stats');
  });

  it('serves llms-full.txt with tools gathered from every API page', async () => {
    const res = response();
    await createTextHandler({ fetchImpl })(
      { method: 'GET', query: { kind: 'llms-full' } },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Type']).toBe('text/plain; charset=utf-8');
    expect(res.body).toContain('[Alpha](https://collectiveai.tools/tools/a1)');
    expect(res.body).toContain('[Beta](https://collectiveai.tools/tools/b2)');
    expect(fetchImpl.mock.calls[0][0]).toMatch(
      /^https:\/\/app\.collectiveai\.tools\/api\/ai-tools\?/
    );
    expect(fetchImpl.mock.calls[0][1].headers).toEqual({
      Accept: 'application/json',
    });
  });

  it('does not cache or serve a partial file when the API fails', async () => {
    const res = response();
    await createTextHandler({
      fetchImpl: async () => ({ ok: false, status: 500 }),
    })({ method: 'GET', query: { kind: 'llms-full' } }, res);
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.headers['Retry-After']).toBe('60');
  });

  it('rejects unknown kinds and mutations', async () => {
    const unknown = response();
    await createTextHandler({ fetchImpl })(
      { method: 'GET', query: { kind: 'secrets' } },
      unknown
    );
    expect(unknown.statusCode).toBe(404);
    const post = response();
    await createTextHandler({ fetchImpl })(
      { method: 'POST', query: { kind: 'llms' } },
      post
    );
    expect(post.statusCode).toBe(405);
  });
});

const page = (data, pageNumber, totalPages, total) => ({
  ok: true,
  json: async () => ({
    data,
    pagination: { total, page: pageNumber, totalPages },
  }),
});
const tool = (id, name) => ({ _id: id, name, description: '', categories: [] });
const run = async (fetcher, req) => {
  const res = response();
  await createTextHandler({ fetchImpl: fetcher })(
    { method: 'GET', query: { kind: 'llms-full' }, ...req },
    res
  );
  return res;
};

describe('text handler hardening', () => {
  it('answers HEAD without a body', async () => {
    const res = response();
    await createTextHandler({ fetchImpl })(
      { method: 'HEAD', query: { kind: 'llms' } },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeUndefined();
    expect(res.headers['Content-Type']).toBe('text/plain; charset=utf-8');
  });

  it('caps pages and reports the emitted count against the directory total', async () => {
    const fetcher = vi.fn(async url => {
      const n = Number(new URL(url).searchParams.get('page'));
      return page([tool(`id${n}`, `Tool ${n}`)], n, 50, 50);
    });
    const res = await run(fetcher);
    expect(fetcher.mock.calls.filter(([url]) => url.includes('/api/ai-tools')).length).toBeLessThanOrEqual(5);
    const emitted = res.body
      .split('\n')
      .filter(l => l.includes('/tools/id')).length;
    expect(emitted).toBe(fetcher.mock.calls.filter(([url]) => url.includes('/api/ai-tools')).length);
    expect(res.body).toContain(`${emitted} of 50 tools`);
  });

  it('caps the total number of emitted tools even if a page ignores the limit', async () => {
    const big = Array.from({ length: 6000 }, (_, i) => tool(`t${i}`, `T${i}`));
    const res = await run(async () => page(big, 1, 1, 6000));
    const emitted = res.body
      .split('\n')
      .filter(l => l.includes('/tools/t')).length;
    expect(emitted).toBe(5000);
    expect(res.body).toContain('5000 of 6000 tools');
  });

  it('dedupes by id (then url, then name) and sorts deterministically', async () => {
    const res = await run(async url =>
      new URL(url).searchParams.get('page') === '2'
        ? page(
            [tool('a', 'Alpha'), { name: 'Gamma', url: 'https://g.test' }],
            2,
            2,
            4
          )
        : page(
            [
              tool('b', 'beta'),
              tool('a', 'Alpha'),
              { name: 'Gamma', url: 'https://g.test' },
            ],
            1,
            2,
            4
          )
    );
    const names = res.body
      .split('\n')
      .filter(l => /^- \[(Alpha|beta|Gamma)\]/.test(l))
      .map(l => l.match(/^- \[([^\]]+)\]/)[1]);
    expect(names).toEqual(['Alpha', 'beta', 'Gamma']);
  });

  it('returns 503 when a later page has non-array data', async () => {
    const res = await run(async url =>
      new URL(url).searchParams.get('page') === '2'
        ? { ok: true, json: async () => ({ data: 'nope' }) }
        : page([tool('a', 'A')], 1, 2, 2)
    );
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
  });

  it('returns 503 when a later page responds non-200', async () => {
    const res = await run(async url =>
      new URL(url).searchParams.get('page') === '2'
        ? { ok: false, status: 502 }
        : page([tool('a', 'A')], 1, 2, 2)
    );
    expect(res.statusCode).toBe(503);
  });

  it('neutralizes hostile tool names end to end', async () => {
    const res = await run(async () =>
      page([tool('h', 'Bad]\n# Heading')], 1, 1, 1)
    );
    expect(res.body.split('\n').some(l => l.startsWith('# Heading'))).toBe(
      false
    );
  });

  it('rejects kind given as an array', async () => {
    const fetcher = vi.fn();
    const res = response();
    await createTextHandler({ fetchImpl: fetcher })(
      { method: 'GET', query: { kind: ['llms-full', 'llms'] } },
      res
    );
    expect(res.statusCode).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    ['llms', '/llms.txt'],
    ['llms-full', '/llms-full.txt'],
  ])(
    'redirects %s requests carrying extra params to the canonical path without upstream calls',
    async (kind, location) => {
      const fetcher = vi.fn();
      const res = response();
      await createTextHandler({ fetchImpl: fetcher })(
        { method: 'GET', query: { kind, x: 'random' } },
        res
      );
      expect(res.statusCode).toBe(308);
      expect(res.headers.Location).toBe(location);
      expect(fetcher).not.toHaveBeenCalled();
    }
  );
});
