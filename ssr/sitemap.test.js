import { describe, expect, it } from 'vitest';
import { buildSitemapXml } from './sitemap.mjs';

describe('sitemap', () => {
  it('includes static pages, tool details, and MCP details once', () => {
    const xml = buildSitemapXml({
      tools: [
        { _id: 'abc', updatedAt: '2026-12-24T00:00:00.000Z' },
        { _id: 'abc' },
      ],
      mcpServers: [{ id: 'server-1' }, { _id: 'server-2' }],
    });
    expect(xml).toContain('<loc>https://collectiveai.tools/tools</loc>');
    expect(xml).toContain('<loc>https://collectiveai.tools/about</loc>');
    expect(xml).toContain('<loc>https://collectiveai.tools/tools/abc</loc>');
    expect(xml).toContain('<lastmod>2026-12-24T00:00:00.000Z</lastmod>');
    expect(xml).toContain('<loc>https://collectiveai.tools/mcp-catalog/server-1</loc>');
    expect(xml).toContain('<loc>https://collectiveai.tools/mcp-catalog/server-2</loc>');
    expect(xml.match(/tools\/abc/g)).toHaveLength(1);
  });
});
