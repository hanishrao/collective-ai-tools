import { describe, expect, it } from 'vitest';
import { badgeHtml, badgeMarkdown, widgetHtml } from './badge';

describe('badge embeds', () => {
  it('builds v2 html and markdown for tool, mcp and category', () => {
    expect(badgeHtml('tool', 't1', 'light')).toContain('/badge-v2/tool/t1.svg?theme=light');
    expect(badgeMarkdown('mcp', 'srv')).toContain('/badge-v2/mcp/srv.svg?theme=dark');
    expect(badgeHtml('category', 'writing')).toContain('/tools?category=writing?utm_source=badge');
  });
  it('builds widget iframe', () => {
    expect(widgetHtml('light')).toContain('/widget/top-tools.html?theme=light');
  });
});
