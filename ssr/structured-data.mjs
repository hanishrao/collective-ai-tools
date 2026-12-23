import {
  ABOUT,
  FAQ_ITEMS,
  GITHUB_URL,
  HOME_DESCRIPTION,
  LOGO_URL,
  SITE,
  SITE_NAME,
} from './site-content.mjs';
import { clean } from './text.mjs';

const CONTEXT = 'https://schema.org';

const safeHttpUrl = value => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
};

const categoryNames = categories =>
  Array.isArray(categories)
    ? categories
        .map(item => (typeof item === 'string' ? item : item?.name))
        .filter(Boolean)
        .join(', ')
    : '';

const isFree = pricing =>
  Array.isArray(pricing) &&
  pricing.some(
    item => (item?.slug ?? item?.name ?? '').toString().toLowerCase() === 'free'
  );

export const organizationJsonLd = () => ({
  '@context': CONTEXT,
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE,
  logo: LOGO_URL,
  sameAs: [GITHUB_URL, 'https://t.me/collectiveaitools'],
  description: HOME_DESCRIPTION,
});

export const websiteJsonLd = () => ({
  '@context': CONTEXT,
  '@type': 'WebSite',
  name: SITE_NAME,
  url: `${SITE}/`,
  description: HOME_DESCRIPTION,
  inLanguage: 'en-US',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE}/?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
});

export const breadcrumbJsonLd = crumbs => ({
  '@context': CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map(({ name, path }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: SITE + path,
  })),
});

const omitEmpty = entity =>
  Object.fromEntries(
    Object.entries(entity).filter(
      ([, value]) => value !== undefined && value !== ''
    )
  );

export const softwareApplicationJsonLd = (tool, path) =>
  omitEmpty({
    '@context': CONTEXT,
    '@type': 'SoftwareApplication',
    name: tool.name,
    description: clean(tool.description),
    url: SITE + path,
    applicationCategory: categoryNames(tool.categories),
    image: safeHttpUrl(tool.logoUrl || tool.ogImageUrl),
    sameAs: safeHttpUrl(tool.website || tool.githubUrl || tool.url),
    isAccessibleForFree: isFree(tool.pricing) ? true : undefined,
    offers: isFree(tool.pricing)
      ? { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
      : undefined,
  });

export const faqPageJsonLd = () => ({
  '@context': CONTEXT,
  '@type': 'FAQPage',
  mainEntity: FAQ_ITEMS.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

export const aboutPageJsonLd = () => ({
  '@context': CONTEXT,
  '@type': 'AboutPage',
  name: ABOUT.title,
  url: `${SITE}/about`,
  description: ABOUT.lead,
  mainEntity: organizationJsonLd(),
});

export const itemListJsonLd = (name, path, items = []) =>
  omitEmpty({
    '@context': CONTEXT,
    '@type': 'CollectionPage',
    name,
    url: SITE + path,
    mainEntity: items.length
      ? {
          '@type': 'ItemList',
          numberOfItems: items.length,
          itemListElement: items.slice(0, 100).map((item, index) =>
            omitEmpty({
              '@type': 'ListItem',
              position: item.rank ?? index + 1,
              name: item.name ?? item.title,
              url: item.path ? SITE + item.path : safeHttpUrl(item.url),
            })
          ),
        }
      : undefined,
  });

// Organization is appended by the renderer/client SEO shell on every page.
export const homeStructuredData = () => [websiteJsonLd()];

export const listStructuredData = (name, path, items = []) => [
  itemListJsonLd(name, path, items),
  breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name, path },
  ]),
];

export const toolStructuredData = (tool, path) => [
  softwareApplicationJsonLd(tool, path),
  breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Tools', path: '/tools' },
    { name: tool.name, path },
  ]),
];

export const mcpStructuredData = (server, path) => [
  softwareApplicationJsonLd(server, path),
  breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'MCP Catalog', path: '/mcp-catalog' },
    { name: server.name, path },
  ]),
];
