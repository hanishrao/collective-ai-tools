import { describe, expect, it, vi } from 'vitest';
import { badgeSvg, createBadgeHandler, widgetHtml } from './badge.mjs';

describe('badge v2', () => {
  it('renders cat-only dark and light badges with real meta', () => {
    const dark = badgeSvg({ title: 'Photoroom', subtitle: 'Featured on Collective AI Tools', meta: '#1 · Free' });
    const light = badgeSvg({ title: 'Photoroom', subtitle: 'Featured on Collective AI Tools', theme: 'light' });
    expect(dark).toContain('#100e0a');
    expect(light).toContain('#fff8e6');
    expect(dark).toContain('data:image/webp');
    expect(dark).not.toContain('poster');
  });

  it('escapes listing names', () => {
    expect(badgeSvg({ title: '<script>x</script>', subtitle: 'Featured' })).not.toContain('<script>');
  });

  it('widget links top tools with utm', () => {
    const html = widgetHtml([{ _id: 'abc', name: 'Tool A', pricing: [{ name: 'Free' }] }]);
    expect(html).toContain('/tools/abc?utm_source=widget');
    expect(html).toContain('Free');
  });

  it('handler serves dynamic tool badge with rank and pricing', async () => {
    const fetchImpl = vi.fn(async url => ({
      ok: true,
      json: async () =>
        String(url).includes('leaderboard')
          ? { data: [{ _id: 't1', rank: 2 }] }
          : { data: { _id: 't1', name: 'Tool A', pricing: [{ name: 'Freemium' }], categories: [{ name: 'Writing' }] } },
    }));
    const handler = createBadgeHandler({ fetchImpl });
    const res = {
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      status(c) { this.code = c; return this; },
      send(b) { this.body = b; return this; },
      end() { return this; },
    };
    await handler({ method: 'GET', query: { kind: 'tool', id: 't1', theme: 'light' } }, res);
    expect(res.code).toBe(200);
    expect(res.body).toContain('#2 on leaderboard');
    expect(res.body).toContain('Freemium');
  });
});
