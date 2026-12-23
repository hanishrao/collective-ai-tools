import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './api-client.mjs';

describe('public API client cache', () => {
  it('serves repeat endpoints from the warm-instance TTL cache', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: [1] }),
    }));
    const seen = [];
    const getJson = createApiClient({
      fetchImpl,
      cacheTtlMs: 60_000,
      onData: endpoint => seen.push(endpoint),
    });
    await getJson('/api/ai-tools?limit=48');
    await getJson('/api/ai-tools?limit=48');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([
      '/api/ai-tools?limit=48',
      '/api/ai-tools?limit=48',
    ]);
  });

  it('does not cache failures', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: 1 }) });
    const getJson = createApiClient({ fetchImpl, cacheTtlMs: 60_000 });
    await expect(getJson('/api/stats')).rejects.toMatchObject({
      status: 503,
    });
    await expect(getJson('/api/stats')).resolves.toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('serves stale data when upstream rate-limits after TTL expiry', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [1] }) })
      .mockResolvedValueOnce({ ok: false, status: 429 });
    const getJson = createApiClient({ fetchImpl, cacheTtlMs: 1 });
    await expect(getJson('/api/stats')).resolves.toEqual({ data: [1] });
    await new Promise(resolve => setTimeout(resolve, 5));
    await expect(getJson('/api/stats')).resolves.toEqual({ data: [1] });
  });
});
