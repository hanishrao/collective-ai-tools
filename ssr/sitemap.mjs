import { SITE } from './site-content.mjs';
import { LOCALES, alternateLinks, localizePath } from './i18n.mjs';

export const SITEMAP_STATIC_PATHS = [
  '/',
  '/tools',
  '/mcp-catalog',
  '/leaderboard',
  '/prompts',
  '/skills',
  '/trending',
  '/about',
  '/faq',
  '/agents',
  '/submit',
];

const escapeXml = value =>
  String(value).replace(/[<>&'"]/g, char =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]
  );

const validDate = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

// Static + category pages exist in every locale (phase 1 UI/meta), so each
// locale URL is listed with hreflang alternates. Listing detail pages stay
// English-only in the sitemap until descriptions are translated (phase 2);
// localized detail URLs still work and carry hreflang in-page.
export function buildSitemapXml({ tools = [], mcpServers = [], blogPosts = [] } = {}) {
  const categories = [...new Set(tools.flatMap(tool =>
    (tool?.categories ?? []).map(c => (typeof c === 'string' ? c : c?.name)).filter(Boolean)))].sort();
  const localizedBasePaths = [
    ...SITEMAP_STATIC_PATHS,
    ...categories.map(name => `/tools?category=${encodeURIComponent(name)}`),
  ];
  const entries = [
    ...localizedBasePaths.flatMap(basePath => LOCALES.map(locale => ({
      loc: SITE + localizePath(locale.code, basePath),
      alternates: alternateLinks(SITE, basePath),
    }))),
    ...tools
      .filter(tool => tool?._id)
      .map(tool => ({
        loc: `${SITE}/tools/${encodeURIComponent(tool._id)}`,
        lastmod: validDate(tool.updatedAt),
      })),
    // Blog is English-only: list canonical URLs without locale alternates.
    { loc: `${SITE}/blog`, lastmod: validDate(blogPosts[0]?.date) },
    // Legal/sponsor pages are English-only, like the blog.
    { loc: `${SITE}/terms` },
    { loc: `${SITE}/privacy` },
    { loc: `${SITE}/sponsor` },
    ...blogPosts.map(post => ({
      loc: `${SITE}/blog/${encodeURIComponent(post.slug)}`,
      lastmod: validDate(post.date),
    })),
    ...mcpServers
      .filter(server => server?.id || server?._id)
      .map(server => ({
        loc: `${SITE}/mcp-catalog/${encodeURIComponent(server.id || server._id)}`,
        lastmod: validDate(server.updatedAt),
      })),
  ];
  const seen = new Set();
  const urls = entries
    .filter(entry => !seen.has(entry.loc) && seen.add(entry.loc))
    .map(entry => {
      const alternates = (entry.alternates ?? []).map(([hreflang, href]) =>
        `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(href)}"/>`).join('');
      return `  <url><loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}${alternates}</url>`;
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
