export const SITE_URL = 'https://collectiveai.tools';
export type BadgeKind = 'tool' | 'mcp' | 'category';
export type BadgeTheme = 'dark' | 'light';

export const badgeAlt = (kind: BadgeKind) =>
  kind === 'mcp'
    ? 'MCP on Collective AI Tools'
    : kind === 'category'
      ? 'Top category on Collective AI Tools'
      : 'Featured on Collective AI Tools';

export const badgeV2Path = (kind: BadgeKind, id: string, theme: BadgeTheme = 'dark') =>
  `/badge-v2/${kind}/${encodeURIComponent(id)}.svg?theme=${theme}`;

export const badgeTargetPath = (kind: BadgeKind, id: string) =>
  kind === 'tool'
    ? `/tools/${encodeURIComponent(id)}`
    : kind === 'mcp'
      ? `/mcp-catalog/${encodeURIComponent(id)}`
      : `/tools?category=${encodeURIComponent(id)}`;

export function badgeHtml(kind: BadgeKind, id: string, theme: BadgeTheme = 'dark') {
  return `<a href="${SITE_URL}${badgeTargetPath(kind, id)}?utm_source=badge" target="_blank" rel="noopener"><img src="${SITE_URL}${badgeV2Path(kind, id, theme)}" alt="${badgeAlt(kind)}" width="280" height="64"></a>`;
}

export function badgeMarkdown(kind: BadgeKind, id: string, theme: BadgeTheme = 'dark') {
  return `[![${badgeAlt(kind)}](${SITE_URL}${badgeV2Path(kind, id, theme)})](${SITE_URL}${badgeTargetPath(kind, id)}?utm_source=badge)`;
}

export const widgetPath = (theme: BadgeTheme = 'dark') => `/widget/top-tools.html?theme=${theme}`;

export function widgetHtml(theme: BadgeTheme = 'dark') {
  return `<iframe src="${SITE_URL}${widgetPath(theme)}" title="Top tools on Collective AI Tools" width="360" height="330" style="border:0" loading="lazy"></iframe>`;
}
