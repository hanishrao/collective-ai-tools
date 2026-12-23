import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadPublicPage, renderDocument } from './public-pages.mjs';
import { createPublicHandler } from './handler.mjs';
import * as homeContent from './site-content.mjs';

const template = readFileSync('index.html', 'utf8').replace(
  /<link[^>]*rel="stylesheet"[^>]*>/g,
  ''
);
const id = '695933dedece1dcb62245752';
it('embeds matching React HTML and an inert, script-safe hydration snapshot', () => {
  const html = renderDocument(template, {
    path: '/',
    status: 200,
    title: 'Example',
    description: 'Example',
    reactHtml: '<main><h1>Existing layout</h1></main>',
    snapshot: {
      path: '/',
      data: { value: '</script><script>alert(1)</script>' },
    },
  });
  const doc = new DOMParser().parseFromString(html, 'text/html');
  expect(doc.querySelector('#root').dataset.rendered).toBe('react');
  expect(doc.querySelector('#root').innerHTML).toBe(
    '<main><h1>Existing layout</h1></main>'
  );
  expect(doc.querySelector('.public-ssr')).toBeNull();
  const state = doc.querySelector('#public-page-data');
  expect(state.type).toBe('application/json');
  expect(JSON.parse(state.textContent).data.value).toBe(
    '</script><script>alert(1)</script>'
  );
  expect(html).not.toContain('<script>alert(1)</script>');
});
const tool = {
  _id: id,
  name: 'Example Tool',
  description: 'Useful existing description',
  url: 'https://example.com',
  categories: [{ name: 'Writing' }],
  pricing: [{ name: 'Free' }],
  useCases: ['Draft a report'],
  limitations: ['Requires review'],
  examples: ['Summarize a document'],
  alternatives: ['Other Tool'],
  pricingDetails: 'Example pricing',
  pricingCheckedAt: '2026-09-01',
  pricingUrl: 'https://example.com/pricing',
};
const getJson = vi.fn(async path => {
  if (path === `/api/ai-tools/${id}`)
    return { data: tool, related: [{ ...tool, _id: 'related' }] };
  if (path.startsWith('/api/ai-tools/leaderboard'))
    return {
      data: [{ ...tool, rank: 1 }],
      metric: 'votes',
    };
  if (path.startsWith('/api/ai-tools'))
    return { data: [tool], pagination: { total: 1, totalPages: 1 } };
  if (path.startsWith('/api/mcp'))
    return {
      data: [
        {
          id: 'example-server',
          name: 'Example MCP',
          description: 'MCP description',
          githubUrl: 'https://github.com/example/mcp',
          features: ['Read documents'],
        },
      ],
      pagination: { total: 1, totalPages: 1 },
    };
  if (path.startsWith('/api/prompts'))
    return {
      prompts: [
        { title: 'Example Prompt', content: 'Explain this code clearly' },
      ],
    };
  if (path.startsWith('/api/skills'))
    return {
      data: [
        {
          name: 'Example Skill',
          description: 'Review code',
          repo: 'https://github.com/example/skill',
        },
      ],
    };
  if (path.startsWith('/api/trending-repos'))
    return {
      data: [
        {
          title: 'Example Repo',
          description: 'Trending example',
          link: 'https://github.com/example/repo',
        },
      ],
    };
  throw new Error(`Unexpected path ${path}`);
});

describe('public HTML', () => {
  it.each([
    ['/', 'Example Tool'],
    ['/tools', 'Example Tool'],
    [`/tools/${id}`, 'Draft a report'],
    ['/mcp-catalog', 'Example MCP'],
    ['/mcp-catalog/example-server', 'Read documents'],
    ['/prompts', 'Explain this code clearly'],
    ['/skills', 'Example Skill'],
    ['/trending', 'Example Repo'],
    ['/leaderboard', 'Rank 1'],
    ['/prompt-studio', 'Prompt Studio'],
  ])(
    'delivers real content and exactly one self canonical for %s without JavaScript',
    async (path, content) => {
      const page = await loadPublicPage(path, getJson);
      const html = renderDocument(template, page);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      expect(page.status).toBe(200);
      expect(doc.querySelector('#root').textContent).toContain(content);
      expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
      expect(
        doc.querySelector('link[rel="canonical"]').getAttribute('href')
      ).toBe(`https://collectiveai.tools${path}`);
      expect(doc.querySelector('meta[property="og:url"]').content).toBe(
        `https://collectiveai.tools${path}`
      );
      expect(doc.querySelector('title').textContent).toBe(page.title);
    }
  );

  it('includes all existing rich tool data without inventing a verification date', async () => {
    const page = await loadPublicPage(`/tools/${id}`, getJson);
    expect(page.content).toContain('Requires review');
    expect(page.content).toContain('2026-09-01');
    const legacy = await loadPublicPage(`/tools/${id}`, async () => ({
      data: { ...tool, pricingCheckedAt: undefined },
      related: [],
    }));
    expect(legacy.content).toContain('No pricing verification date provided');
  });

  it('escapes untrusted text, scripts, attribute breaks and unsafe URLs', async () => {
    const name = '</script><script>alert(1)</script>" &';
    const page = await loadPublicPage(`/tools/${id}`, async () => ({
      data: {
        ...tool,
        name,
        url: 'javascript:alert(1)',
        pricingUrl: 'data:text/html,bad',
      },
      related: [],
    }));
    const doc = new DOMParser().parseFromString(
      renderDocument(template, page),
      'text/html'
    );
    expect(doc.querySelector('h1').textContent).toBe(name);
    expect(
      [...doc.querySelectorAll('a')].some(a =>
        /^(javascript|data):/.test(a.getAttribute('href'))
      )
    ).toBe(false);
    expect(
      [...doc.querySelectorAll('script')].some(
        s => s.textContent === 'alert(1)'
      )
    ).toBe(false);
    expect(
      JSON.parse(
        doc.querySelector('script[type="application/ld+json"]').textContent
      ).name
    ).toBe(name);
  });

  it.each([
    '/admin',
    '/collections/shared/secret',
    '/tools/invalid',
    '/mcp-catalog/../../api/admin',
    '//evil.com',
    '/tools/%2fadmin',
  ])('never fetches arbitrary/private route %s', async path => {
    const fetcher = vi.fn();
    const page = await loadPublicPage(path, fetcher);
    expect(page.status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('treats missing tools as 404 and upstream failures as degraded 200', async () => {
    expect(
      (
        await loadPublicPage(`/tools/${id}`, async () => {
          throw Object.assign(new Error(), { status: 404 });
        })
      ).status
    ).toBe(404);
    const degraded = await loadPublicPage('/skills', async () => {
      throw Object.assign(new Error('rate limited'), { status: 429 });
    });
    expect(degraded.status).toBe(200);
    expect(degraded.degraded).toBe(true);
    expect(degraded.title).toContain('Skills');
    expect(
      (await loadPublicPage('/tools', async () => ({ invalid: true }))).status
    ).toBe(200);
  });

  it.each([
    ['/tools', '/api/ai-tools?limit=48', 'tool'],
    ['/mcp-catalog', '/api/mcp?limit=20', 'server'],
  ])(
    'SSR fetches only the first page on %s, never the whole catalog',
    async (path, endpoint, prefix) => {
      const limit = Number(endpoint.split('limit=')[1]);
      const items = Array.from({ length: limit }, (_, index) => ({
        _id: `${prefix}-${index}`,
        id: `${prefix}-${index}`,
        name: `${prefix} ${index}`,
        description: 'Entry',
        githubUrl: 'https://github.com/example/entry',
      }));
      const requested = [];
      const page = await loadPublicPage(path, async url => {
        requested.push(url);
        return { data: items, pagination: { total: 1725, totalPages: 36 } };
      });
      expect(requested).toEqual([endpoint]);
      expect(page.content).toContain(`${prefix} ${limit - 1}`);
      const itemList = page.structuredData.find(
        entity => entity['@type'] === 'CollectionPage'
      );
      expect(itemList.mainEntity.numberOfItems).toBe(limit);
    }
  );

  it('category pages fetch by slug and report the pagination total', async () => {
    const requested = [];
    const page = await loadPublicPage(
      '/tools',
      async url => {
        requested.push(url);
        return { data: [tool], pagination: { total: 75, totalPages: 2 } };
      },
      { category: 'Writing' }
    );
    expect(requested).toEqual(['/api/ai-tools?limit=48&category=writing']);
    expect(page.description).toContain('Browse 75 Writing AI tools');
    expect(page.path).toBe('/tools?category=Writing');
  });

  it('does not fabricate leaderboard results when no activity exists', async () => {
    const page = await loadPublicPage('/leaderboard', async () => ({
      data: [],
      metric: 'votes',
    }));
    expect(page.content).toContain('warming up');
  });

  it('renders the leaderboard ranked list without view counts', async () => {
    const page = await loadPublicPage('/leaderboard', getJson);
    expect(page.content).toContain('Rank 1');
    expect(page.content).not.toMatch(/\d+ views|recorded/i);
  });

  it('keeps the homepage usable when an optional discovery source fails', async () => {
    const page = await loadPublicPage('/', async path => {
      if (path === '/api/trending-repos') throw new Error('Source unavailable');
      return getJson(path);
    });
    expect(page.status).toBe(200);
    expect(page.content).toContain('Example Tool');
    expect(page.content).toContain('temporarily unavailable');
  });

  it('refuses to silently produce an empty page when the shell template changes', async () => {
    const page = await loadPublicPage('/tools', getJson);
    expect(() =>
      renderDocument('<html><head></head><body></body></html>', page)
    ).toThrow();
  });
});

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
describe('public renderer HTTP boundary', () => {
  it.each([undefined, 'Writing'])(
    'passes only public data and matching query state into React (%s)',
    async category => {
      const renderApp = vi.fn(async () => '<main>Shared React layout</main>');
      const handler = createPublicHandler({
        readTemplate: async () => template,
        fetchImpl: async () => ({
          ok: true,
          json: async () => ({ data: [tool] }),
        }),
        renderApp,
      });
      const res = response();
      await handler(
        {
          method: 'GET',
          query: { pagePath: '/tools', category, private: 'ignore-me' },
          headers: { cookie: 'private-cookie' },
        },
        res
      );
      expect(renderApp).toHaveBeenCalledWith(
        category ? '/tools?category=Writing' : '/tools',
        { [category ? '/api/ai-tools?limit=48&category=writing' : '/api/ai-tools?limit=48']: { data: [tool] } }
      );
      expect(res.statusCode).toBe(200);
      expect(res.body).toContain('data-rendered="react"');
      expect(res.body).toContain(category ? 'href="https://collectiveai.tools/tools?category=Writing"' : 'href="https://collectiveai.tools/tools"');
      expect(res.body).not.toContain('private-cookie');
      expect(res.body).not.toContain('ignore-me');
    }
  );
  it('degrades to public HTML 200 if React rendering fails', async () => {
    const handler = createPublicHandler({
      readTemplate: async () => template,
      renderApp: async () => {
        throw new Error('Render failed');
      },
    });
    const res = response();
    await handler(
      { method: 'GET', query: { pagePath: '/prompt-studio' } },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toContain('s-maxage=60');
    expect(res.body).not.toContain('Render failed');
    expect(res.body).toContain('Prompt Studio');
  });
  it('uses only the configured API origin, never forwards user credentials, and caches public HTML', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: [tool] }),
    }));
    const handler = createPublicHandler({
      readTemplate: async () => template,
      fetchImpl,
    });
    const res = response();
    await handler(
      {
        method: 'GET',
        query: { pagePath: '/tools' },
        headers: {
          cookie: 'private',
          authorization: 'secret',
          host: 'evil.com',
        },
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toContain('s-maxage=');
    expect(fetchImpl.mock.calls[0][0]).toMatch(
      /^https:\/\/app.collectiveai.tools\/api\/ai-tools\?/
    );
    expect(fetchImpl.mock.calls[0][1].headers).toEqual({
      Accept: 'application/json',
    });
    expect(res.body).not.toContain('evil.com');
  });
  it('serves degraded 200 on upstream 429 and refuses mutations', async () => {
    const handler = createPublicHandler({
      readTemplate: async () => template,
      fetchImpl: async () => ({ ok: false, status: 429 }),
    });
    const res = response();
    await handler({ method: 'GET', query: { pagePath: '/tools' } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toContain('s-maxage=60');
    expect(res.body).toContain('AI Tools Directory');
    expect(res.body).not.toContain('Temporarily unavailable');
    const denied = response();
    await handler({ method: 'POST', query: { pagePath: '/tools' } }, denied);
    expect(denied.statusCode).toBe(405);
  });
  it('supports HEAD, rejects invalid route parameters, and safely handles missing build assets', async () => {
    const handler = createPublicHandler({ readTemplate: async () => template });
    const head = response();
    await handler(
      { method: 'HEAD', query: { pagePath: '/prompt-studio' } },
      head
    );
    expect(head.statusCode).toBe(200);
    expect(head.body).toBeUndefined();
    const invalid = response();
    await handler(
      { method: 'GET', query: { pagePath: ['/tools', '/admin'] } },
      invalid
    );
    expect(invalid.statusCode).toBe(404);
    const missing = response();
    await createPublicHandler({
      readTemplate: async () => {
        throw new Error('Missing template');
      },
    })({ method: 'GET', query: { pagePath: '/prompt-studio' } }, missing);
    expect(missing.statusCode).toBe(503);
    expect(missing.headers['Cache-Control']).toBe('no-store');
  });
});

describe('deployment crawl configuration', () => {
  it('allows public rendering data but keeps sensitive APIs disallowed', () => {
    const rules = readFileSync('public/robots.txt', 'utf8');
    expect(rules).toContain('Disallow: /api/');
    for (const endpoint of [
      'ai-tools',
      'mcp',
      'prompts',
      'skills',
      'trending-repos',
      'filters',
    ])
      expect(rules).toContain(`Allow: /api/${endpoint}$`);
    expect(rules).not.toContain('Allow: /api/auth');
    expect(rules).not.toContain('Allow: /api/admin');
    expect(rules).not.toContain('Allow: /api/favorites');
  });
  it('routes public pages through rendering without changing obsolete routes', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(config.rewrites.find(r => r.source === '/').destination).toContain(
      '/api/render-public'
    );
    expect(
      config.rewrites.find(r => r.source === '/tools/:id').destination
    ).toContain('/api/render-public');
    expect(config.rewrites.at(-1).destination).toBe('/app-shell.html');
    expect(config.functions['api/render-public.mjs'].includeFiles).toBe(
      '{dist/app-shell.html,ssr-build/**/*.js}'
    );
  });
});

const jsonLd = doc =>
  [...doc.querySelectorAll('script[type="application/ld+json"]')].map(s =>
    JSON.parse(s.textContent)
  );
const render = async path => {
  const page = await loadPublicPage(path, getJson);
  return {
    page,
    doc: new DOMParser().parseFromString(
      renderDocument(template, page),
      'text/html'
    ),
  };
};

describe('about and faq pages', () => {
  it.each([
    ['/about', 'AboutPage', 'About Collective AI Tools'],
    ['/faq', 'FAQPage', 'Frequently asked questions'],
  ])(
    'server-renders %s with h1, metadata and JSON-LD',
    async (path, type, h1) => {
      const getter = vi.fn();
      const page = await loadPublicPage(path, getter);
      const doc = new DOMParser().parseFromString(
        renderDocument(template, page),
        'text/html'
      );
      expect(getter).not.toHaveBeenCalled();
      expect(page.status).toBe(200);
      expect(doc.querySelector('#root h1').textContent).toBe(h1);
      expect(doc.querySelector('link[rel="canonical"]').href).toBe(
        `https://collectiveai.tools${path}`
      );
      expect(page.title).not.toBe(
        'Discover AI Tools, MCP Servers, Prompts & Skills | Collective AI Tools'
      );
      expect(page.description.length).toBeGreaterThan(40);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(jsonLd(doc).map(d => d['@type'])).toContain(type);
    }
  );

  it('renders every FAQ question and answer as visible HTML', async () => {
    const { doc } = await render('/faq');
    const text = doc.querySelector('#root').textContent;
    expect(text).toContain('What is Collective AI Tools?');
    expect(text).toContain('How do I submit a tool?');
    const faq = jsonLd(doc).find(d => d['@type'] === 'FAQPage');
    for (const item of faq.mainEntity) expect(text).toContain(item.name);
  });

  it('is a public path with sitemap-ready canonical urls', async () => {
    const { isPublicPath } = await import('./public-pages.mjs');
    expect(isPublicPath('/about')).toBe(true);
    expect(isPublicPath('/faq')).toBe(true);
    expect(isPublicPath('/features')).toBe(false);
  });
});

describe('site-wide and detail structured data', () => {
  it('adds Organization JSON-LD to every successful page', async () => {
    for (const path of ['/', '/tools', '/about', '/prompt-studio']) {
      const { doc } = await render(path);
      expect(jsonLd(doc).map(d => d['@type'])).toContain('Organization');
    }
  });

  it('does not add structured data to error pages', () => {
    const page = {
      status: 404,
      path: '/',
      title: 'x',
      description: '',
      content: '',
    };
    const doc = new DOMParser().parseFromString(
      renderDocument(template, page),
      'text/html'
    );
    expect(jsonLd(doc)).toHaveLength(0);
  });

  it('emits WebSite with SearchAction on the homepage', async () => {
    const { doc } = await render('/');
    const site = jsonLd(doc).find(d => d['@type'] === 'WebSite');
    expect(site.potentialAction['@type']).toBe('SearchAction');
  });

  it('emits SoftwareApplication and BreadcrumbList on tool pages, escaping closing tags', async () => {
    const { doc } = await render(`/tools/${id}`);
    const [first, ...rest] = jsonLd(doc);
    expect(first['@type']).toBe('SoftwareApplication');
    expect(first.url).toBe(`https://collectiveai.tools/tools/${id}`);
    expect(first.offers).toEqual({
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    });
    const crumbs = rest.find(d => d['@type'] === 'BreadcrumbList');
    expect(crumbs.itemListElement.at(-1).name).toBe('Example Tool');
  });

  it('emits SoftwareApplication for MCP server pages without invented ratings', async () => {
    const { doc } = await render('/mcp-catalog/example-server');
    const app = jsonLd(doc).find(d => d['@type'] === 'SoftwareApplication');
    expect(app.name).toBe('Example MCP');
    expect(app.aggregateRating).toBeUndefined();
  });
});

describe('homepage metadata', () => {
  it('has a descriptive meta description of at most 160 characters', async () => {
    const { page, doc } = await render('/');
    expect(page.description.length).toBeGreaterThan(100);
    expect(page.description.length).toBeLessThanOrEqual(160);
    for (const selector of [
      'meta[name="description"]',
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
    ])
      expect(doc.querySelector(selector).content).toBe(page.description);
  });

  it('keeps the static shell og/twitter descriptions in sync with the page description', () => {
    const { HOME_DESCRIPTION } = homeContent;
    for (const name of ['og:description', 'twitter:description'])
      expect(template).toContain(
        `property="${name}" content="${HOME_DESCRIPTION}"`
      );
  });
});
