import { describe, expect, it } from 'vitest';
import {
  aboutPageJsonLd,
  breadcrumbJsonLd,
  faqPageJsonLd,
  homeStructuredData,
  listStructuredData,
  mcpStructuredData,
  organizationJsonLd,
  toolStructuredData,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from './structured-data.mjs';
import { FAQ_ITEMS } from './site-content.mjs';

const ctx = '@context';

describe('structured data builders', () => {
  it('describes the organization with the repository as sameAs', () => {
    const org = organizationJsonLd();
    expect(org[ctx]).toBe('https://schema.org');
    expect(org['@type']).toBe('Organization');
    expect(org.name).toBe('Collective AI Tools');
    expect(org.url).toBe('https://collectiveai.tools');
    expect(org.logo).toBe('https://collectiveai.tools/mascot/head.webp');
    expect(org.sameAs).toContain(
      'https://github.com/hanishrao/collective-ai-tools'
    );
  });

  it('exposes site search through a SearchAction that the homepage supports', () => {
    const site = websiteJsonLd();
    expect(site['@type']).toBe('WebSite');
    expect(site.potentialAction['@type']).toBe('SearchAction');
    expect(site.potentialAction.target.urlTemplate).toBe(
      'https://collectiveai.tools/?q={search_term_string}'
    );
    expect(site.potentialAction['query-input']).toBe(
      'required name=search_term_string'
    );
  });

  it('builds a BreadcrumbList with absolute, ordered items', () => {
    const crumbs = breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
      { name: 'Example', path: '/tools/abc' },
    ]);
    expect(crumbs['@type']).toBe('BreadcrumbList');
    expect(crumbs.itemListElement.map(i => i.position)).toEqual([1, 2, 3]);
    expect(crumbs.itemListElement[2].item).toBe(
      'https://collectiveai.tools/tools/abc'
    );
    expect(crumbs.itemListElement[0].item).toBe('https://collectiveai.tools/');
  });

  describe('softwareApplicationJsonLd', () => {
    const tool = {
      _id: 'abc',
      name: 'Example',
      description: 'Does things',
      website: 'https://example.com',
      categories: [{ name: 'Writing' }, { name: 'Productivity' }],
      pricing: [{ name: 'Free', slug: 'free' }],
    };

    it('uses the canonical page url and joined categories', () => {
      const app = softwareApplicationJsonLd(tool, '/tools/abc');
      expect(app['@type']).toBe('SoftwareApplication');
      expect(app.url).toBe('https://collectiveai.tools/tools/abc');
      expect(app.applicationCategory).toBe('Writing, Productivity');
      expect(app.sameAs).toBe('https://example.com/');
    });

    it('adds a zero-price offer only for free tools', () => {
      expect(softwareApplicationJsonLd(tool, '/tools/abc').offers).toEqual({
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      });
      const paid = softwareApplicationJsonLd(
        { ...tool, pricing: [{ name: 'Paid', slug: 'paid' }] },
        '/tools/abc'
      );
      expect(paid.offers).toBeUndefined();
      const none = softwareApplicationJsonLd(
        { ...tool, pricing: undefined },
        '/tools/abc'
      );
      expect(none.offers).toBeUndefined();
    });

    it('never emits ratings or unsafe sameAs urls', () => {
      const app = softwareApplicationJsonLd(
        { ...tool, website: 'javascript:alert(1)' },
        '/tools/abc'
      );
      expect(app.aggregateRating).toBeUndefined();
      expect(app.sameAs).toBeUndefined();
    });
  });

  it('builds FAQPage JSON-LD from the same Q&A the page renders', () => {
    const faq = faqPageJsonLd();
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity).toHaveLength(FAQ_ITEMS.length);
    expect(faq.mainEntity[0]).toEqual({
      '@type': 'Question',
      name: FAQ_ITEMS[0].question,
      acceptedAnswer: { '@type': 'Answer', text: FAQ_ITEMS[0].answer },
    });
  });

  it('builds AboutPage JSON-LD that points at the organization', () => {
    const about = aboutPageJsonLd();
    expect(about['@type']).toBe('AboutPage');
    expect(about.url).toBe('https://collectiveai.tools/about');
    expect(about.mainEntity['@type']).toBe('Organization');
  });

  it('omits optional keys that would be empty', () => {
    const app = softwareApplicationJsonLd(
      { _id: 'a', name: 'N', description: '', categories: [] },
      '/tools/a'
    );
    expect(app).not.toHaveProperty('applicationCategory');
    expect(app).not.toHaveProperty('description');
    expect(app).not.toHaveProperty('sameAs');
  });

  it('cleans pricing hashtags out of descriptions', () => {
    const app = softwareApplicationJsonLd(
      { _id: 'a', name: 'N', description: 'Great tool `#free`' },
      '/tools/a'
    );
    expect(app.description).toBe('Great tool');
  });

  describe('route-level builders shared by server and client', () => {
    it('home is WebSite (Organization is appended by the shell)', () => {
      expect(homeStructuredData()).toEqual([websiteJsonLd()]);
    });

    it('tool and mcp pages pair the application with a breadcrumb', () => {
      const tool = { _id: 'a', name: 'T', description: 'd' };
      const [app, crumbs] = toolStructuredData(tool, '/tools/a');
      expect(app['@type']).toBe('SoftwareApplication');
      expect(crumbs.itemListElement.map(i => i.name)).toEqual(['Home', 'Tools', 'T']);
      const [mcp, mcpCrumbs] = mcpStructuredData(
        { id: 's', name: 'S', description: 'd' },
        '/mcp-catalog/s'
      );
      expect(mcp.url).toBe('https://collectiveai.tools/mcp-catalog/s');
      expect(mcpCrumbs.itemListElement.map(i => i.name)).toEqual([
        'Home',
        'MCP Catalog',
        'S',
      ]);
    });

    it('list pages get CollectionPage ItemList plus breadcrumb', () => {
      const [collection, crumbs] = listStructuredData('Tools', '/tools', [
        { name: 'Example', path: '/tools/example' },
      ]);
      expect(collection['@type']).toBe('CollectionPage');
      expect(collection.mainEntity['@type']).toBe('ItemList');
      expect(collection.mainEntity.itemListElement[0].url).toBe(
        'https://collectiveai.tools/tools/example'
      );
      expect(crumbs.itemListElement.map(i => i.name)).toEqual(['Home', 'Tools']);
    });
  });
});
