import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const RETRIEVAL_BOTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Bingbot',
];
const TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

function parseGroups(text) {
  const groups = new Map();
  let current = null;
  let lastWasAgent = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [key, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    if (key.toLowerCase() === 'user-agent') {
      if (!lastWasAgent) current = [];
      groups.set(value, current);
      lastWasAgent = true;
    } else if (/^(allow|disallow)$/i.test(key)) {
      current.push(`${key}: ${value}`);
      lastWasAgent = false;
    } else lastWasAgent = false;
  }
  return groups;
}

describe('robots.txt', () => {
  const text = readFileSync('public/robots.txt', 'utf8');
  const groups = parseGroups(text);

  it('keeps the wildcard rules', () => {
    expect(groups.get('*')).toContain('Disallow: /api/');
    expect(groups.get('*')).toContain('Allow: /api/ai-tools$');
  });

  it('allows the embeddable badge images under /api/', () => {
    expect(groups.get('*')).toContain('Allow: /api/badge/');
  });

  it.each(RETRIEVAL_BOTS)(
    'gives retrieval bot %s its own group repeating the wildcard rules',
    bot => {
      expect(groups.has(bot)).toBe(true);
      expect(groups.get(bot)).toEqual(groups.get('*'));
    }
  );

  it.each(TRAINING_BOTS)('blocks training crawler %s', bot => {
    expect(groups.get(bot)).toEqual(['Disallow: /']);
  });

  it('points crawlers at llms.txt and lists the sitemaps', () => {
    expect(text).toMatch(/^#.*https:\/\/collectiveai\.tools\/llms\.txt/m);
    expect(text).toContain('Sitemap: https://collectiveai.tools/sitemap.xml');
    expect(text).toContain(
      'Sitemap: https://collectiveai.tools/sitemap-pages.xml'
    );
  });
});

describe('static sitemap for pages absent from the generated sitemap', () => {
  it('lists /about and /faq', () => {
    const xml = readFileSync('public/sitemap-pages.xml', 'utf8');
    expect(xml).toContain('<loc>https://collectiveai.tools/about</loc>');
    expect(xml).toContain('<loc>https://collectiveai.tools/faq</loc>');
  });
});

describe('vercel routing', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const sourceIndex = source =>
    config.rewrites.findIndex(rewrite => rewrite.source === source);

  it.each([
    ['/llms.txt', 'kind=llms'],
    ['/llms-full.txt', 'kind=llms-full'],
    ['/sitemap.xml', 'kind=sitemap'],
    ['/ai-data.json', 'kind=ai-data'],
    ['/ai-manifest.json', 'kind=ai-manifest'],
  ])(
    'routes %s to the text function before the SPA fallback',
    (source, query) => {
      const index = sourceIndex(source);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(sourceIndex('/(.*)'));
      expect(config.rewrites[index].destination).toContain('/api/render-text');
      expect(config.rewrites[index].destination).toContain(query);
    }
  );

  it.each(['/about', '/faq'])('renders %s on the server', path => {
    const rewrite = config.rewrites.find(r => r.source === path);
    expect(rewrite.destination).toBe(`/api/render-public?pagePath=${path}`);
  });

  it('bundles the text function files', () => {
    expect(config.functions['api/render-text.mjs']).toBeDefined();
  });

  it('redirects the nonexistent /features page to /about', () => {
    expect(config.redirects).toContainEqual({
      source: '/features',
      destination: '/about',
      permanent: true,
    });
  });
});
