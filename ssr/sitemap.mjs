import { SITE } from './site-content.mjs';

export const SITEMAP_STATIC_PATHS = [
  '/',
  '/tools',
  '/mcp-catalog',
  '/leaderboard',
  '/prompts',
  '/skills',
  '/trending',
  '/prompt-studio',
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

export function buildSitemapXml({ tools = [], mcpServers = [] } = {}) {
  const entries = [
    ...SITEMAP_STATIC_PATHS.map(path => ({ loc: SITE + path })),
    ...tools
      .filter(tool => tool?._id)
      .map(tool => ({
        loc: `${SITE}/tools/${encodeURIComponent(tool._id)}`,
        lastmod: validDate(tool.updatedAt),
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
    .map(
      entry =>
        `  <url><loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`
    );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
