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
  sameAs: [GITHUB_URL],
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
    sameAs: safeHttpUrl(tool.website || tool.url),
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

export const homeStructuredData = () => [websiteJsonLd()];

export const listStructuredData = (name, path) => [
  breadcrumbJsonLd([{ name, path }]),
];

export const toolStructuredData = (tool, path) => [
  softwareApplicationJsonLd(tool, path),
  breadcrumbJsonLd([
    { name: 'Tools', path: '/tools' },
    { name: tool.name, path },
  ]),
];

export const mcpStructuredData = (server, path) => [
  softwareApplicationJsonLd(server, path),
  breadcrumbJsonLd([
    { name: 'MCP Catalog', path: '/mcp-catalog' },
    { name: server.name, path },
  ]),
];
