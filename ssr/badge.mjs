import { createApiClient } from './api-client.mjs';
import { CAT_DATA_URI } from './badge-cat.mjs';

const SITE = 'https://collectiveai.tools';
const esc = (v = '') =>
  String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clip = (v = '', n = 26) => (String(v).length > n ? `${String(v).slice(0, n - 1)}…` : String(v));
const names = v => (Array.isArray(v) ? v.map(x => x?.name).filter(Boolean) : []);

export function badgeSvg({ title, subtitle, meta = '', theme = 'dark' }) {
  const dark = theme !== 'light';
  const bg = dark ? '#100e0a' : '#fff8e6';
  const fg = dark ? '#fff8e6' : '#17130a';
  const sub = dark ? '#d6c9a8' : '#6b5b2e';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="64" viewBox="0 0 280 64" role="img" aria-label="${esc(title)} on Collective AI Tools">
<rect width="280" height="64" rx="10" fill="${bg}"/>
<rect x="1" y="1" width="278" height="62" rx="9" fill="none" stroke="#ffb020" stroke-width="2"/>
<rect x="8" y="8" width="48" height="48" rx="8" fill="#ffb020"/>
<image x="10" y="10" width="44" height="44" href="${CAT_DATA_URI}"/>
<text x="66" y="24" font-family="Arial,Helvetica,sans-serif" font-size="13" font-weight="800" fill="${fg}">${esc(clip(title, 30))}</text>
<text x="66" y="42" font-family="Arial,Helvetica,sans-serif" font-size="11" font-weight="700" fill="#ffb020">${esc(clip(subtitle, 34))}</text>
${meta ? `<text x="66" y="56" font-family="Arial,Helvetica,sans-serif" font-size="9" fill="${sub}">${esc(clip(meta, 42))}</text>` : ''}
</svg>`;
}

export function widgetHtml(tools, theme = 'dark') {
  const dark = theme !== 'light';
  const rows = tools
    .slice(0, 5)
    .map(
      (t, i) =>
        `<li><span>${i + 1}</span><a href="${SITE}/tools/${encodeURIComponent(t._id)}?utm_source=widget" target="_blank" rel="noopener">${esc(clip(t.name, 34))}</a><em>${esc(names(t.pricing)[0] || '')}</em></li>`
    )
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Top tools · Collective AI Tools</title><style>
body{margin:0;font-family:Arial,Helvetica,sans-serif;background:${dark ? '#100e0a' : '#fff8e6'};color:${dark ? '#fff8e6' : '#17130a'}}
main{border:2px solid #ffb020;border-radius:12px;padding:14px}h1{font-size:15px;margin:0 0 10px}h1 b{color:#ffb020}
ol{list-style:none;margin:0;padding:0}li{display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid ${dark ? '#ffffff22' : '#00000018'}}
li span{color:#ffb020;font-weight:800}li a{color:inherit;font-weight:700;text-decoration:none;flex:1}li em{font-style:normal;font-size:11px;opacity:.75}
footer{margin-top:10px;font-size:11px}footer a{color:#ffb020;font-weight:700;text-decoration:none}</style></head>
<body><main><h1>Top tools on <b>Collective AI Tools</b></h1><ol>${rows}</ol><footer><a href="${SITE}/leaderboard?utm_source=widget" target="_blank" rel="noopener">See the full leaderboard →</a></footer></main></body></html>`;
}

function send(res, code, body) {
  if (typeof res.status === 'function') return body === undefined ? res.status(code).end() : res.status(code).send(body);
  res.writeHead(code);
  return res.end(body);
}

export function createBadgeHandler({ fetchImpl = globalThis.fetch, apiOrigin = 'https://app.collectiveai.tools' } = {}) {
  const getJson = createApiClient({ fetchImpl, apiOrigin, timeoutMs: 8000, cacheTtlMs: 300000 });
  return async function handler(req, res) {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      return send(res, 405, 'Method not allowed');
    }
    const { kind, id, theme = 'dark' } = req.query ?? {};
    const safeTheme = theme === 'light' ? 'light' : 'dark';
    try {
      let body;
      let type = 'image/svg+xml; charset=utf-8';
      if (kind === 'widget') {
        const result = await getJson('/api/ai-tools/leaderboard');
        body = widgetHtml(Array.isArray(result.data) ? result.data : [], safeTheme);
        type = 'text/html; charset=utf-8';
      } else if (kind === 'tool' && id) {
        const [result, board] = await Promise.all([
          getJson(`/api/ai-tools/${encodeURIComponent(id)}`),
          getJson('/api/ai-tools/leaderboard').catch(() => null),
        ]);
        const tool = result.data;
        if (!tool?.name) return send(res, 404, 'Not found');
        const ranked = (board?.data || []).find(t => t._id === tool._id);
        const meta = [ranked?.rank ? `#${ranked.rank} on leaderboard` : '', names(tool.pricing).join(' · '), names(tool.categories)[0]]
          .filter(Boolean)
          .join(' · ');
        body = badgeSvg({ title: tool.name, subtitle: 'Featured on Collective AI Tools', meta, theme: safeTheme });
      } else if (kind === 'mcp' && id) {
        const result = await getJson(`/api/mcp?id=${encodeURIComponent(id)}&limit=1`);
        const server = result.data?.[0];
        if (!server?.name) return send(res, 404, 'Not found');
        const meta = [server.stars ? `★ ${server.stars}` : '', server.license, names(server.categories)[0]].filter(Boolean).join(' · ');
        body = badgeSvg({ title: server.name, subtitle: 'MCP on Collective AI Tools', meta, theme: safeTheme });
      } else if (kind === 'category' && id) {
        const result = await getJson(`/api/ai-tools?limit=1&category=${encodeURIComponent(id)}`);
        const total = result.pagination?.total;
        const label = String(id).replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        body = badgeSvg({
          title: `Top ${label}`,
          subtitle: 'Collective AI Tools',
          meta: typeof total === 'number' ? `${total} tools indexed · pricing checked` : 'Pricing checked · no pay-to-rank',
          theme: safeTheme,
        });
      } else {
        return send(res, 404, 'Not found');
      }
      res.setHeader('Content-Type', type);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
      return req.method === 'HEAD' ? send(res, 200) : send(res, 200, body);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 503, 'Temporarily unavailable');
    }
  };
}
