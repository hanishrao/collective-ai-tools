import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './app';
import { AppProviders } from './AppProviders';
import { loadPublicPage, renderDocument } from '../ssr/public-pages.mjs';

vi.mock('@/lib/analytics', () => ({
  captureEvent: vi.fn(),
  capturePageview: vi.fn(),
  recordToolView: vi.fn(async () => undefined),
}));

vi.mock('@react-oauth/google', async importOriginal => ({
  ...(await importOriginal<object>()),
  GoogleOAuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const id = '695933dedece1dcb62245752';
const tool = {
  _id: id,
  name: 'Parity Tool',
  description: 'Compares client and server output `#free`',
  url: 'https://example.com',
  categories: [{ _id: 'c', name: 'Writing', slug: 'writing' }],
  pricing: [{ _id: 'p', name: 'Free', slug: 'free' }],
  tags: [],
  views: 0,
};
const mcp = {
  _id: id,
  id: 'parity-mcp',
  name: 'Parity MCP',
  description: 'Reads public documents',
  categories: [{ _id: 'c', name: 'Data', slug: 'data' }],
  tags: [],
  features: [],
  type: 'MCP Server',
};

const endpoints: Record<string, unknown> = {
  '/api/ai-tools?limit=12&sort=popular': { data: [tool] },
  [`/api/ai-tools/${id}`]: { data: tool, related: [] },
  '/api/mcp?id=parity-mcp&limit=1': { data: [mcp] },
  '/api/ai-tools?limit=1000': { data: [tool] },
  '/api/mcp?limit=1000': { data: [mcp] },
};

const entitiesIn = (root: Document | ParentNode) =>
  [...root.querySelectorAll('script[type="application/ld+json"]')].map(node =>
    JSON.parse(node.textContent ?? '')
  );

async function serverEntities(path: string) {
  const template =
    '<html><head></head><body><div id="root"></div></body></html>';
  const page = await loadPublicPage(path, async (endpoint: string) => {
    if (!(endpoint in endpoints)) throw new Error(`no data for ${endpoint}`);
    return endpoints[endpoint];
  });
  const doc = new DOMParser().parseFromString(
    renderDocument(template, page),
    'text/html'
  );
  return entitiesIn(doc);
}

beforeEach(() => {
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    json: async () => ({}),
  } as Response);
});
afterEach(() => {
  cleanup();
  document.head
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach(node => node.remove());
});

describe('client and server emit identical JSON-LD', () => {
  it.each([
    ['/'],
    [`/tools/${id}`],
    ['/mcp-catalog/parity-mcp'],
    ['/tools'],
    ['/mcp-catalog'],
  ])('for %s', async path => {
    const expected = await serverEntities(path);
    expect(expected.length).toBeGreaterThan(1);
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppProviders snapshot={{ path, data: endpoints }}>
          <App />
        </AppProviders>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(entitiesIn(document).length).toBeGreaterThan(0);
      expect(entitiesIn(document)).toEqual(expected);
    });
  });
});
