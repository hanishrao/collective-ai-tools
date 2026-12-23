import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearHuggingFaceCacheForTests,
  fetchHuggingFaceTrending,
} from './huggingFaceTrending';

const payload = {
  title: 'Hugging Face Trending Models',
  source: 'https://huggingface.co/models?sort=trending',
  updated_at: '2026-12-23T08:09:54.116223+00:00',
  items: [
    { rank: 2, id: 'org/two', url: 'https://huggingface.co/org/two' },
    { rank: 1, id: 'org/one', url: 'https://huggingface.co/org/one' },
    { rank: 3, id: 42, url: 'https://huggingface.co/bad' },
  ],
};

describe('fetchHuggingFaceTrending', () => {
  beforeEach(() => {
    clearHuggingFaceCacheForTests();
    vi.restoreAllMocks();
  });

  it('fetches the trending-collection CDN, sorts by rank, drops malformed rows, and caches', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => payload,
    }));
    vi.stubGlobal('fetch', fetcher);

    const first = await fetchHuggingFaceTrending('models');
    const second = await fetchHuggingFaceTrending('models');

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      'https://cdn.jsdelivr.net/gh/hanishrao/trending-collection@main/api/huggingface/daily/models.json',
    );
    expect(first.items.map((item) => item.id)).toEqual(['org/one', 'org/two']);
    expect(second).toBe(first);
  });

  it('evicts failures so a retry can succeed', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => payload });
    vi.stubGlobal('fetch', fetcher);

    await expect(fetchHuggingFaceTrending('datasets')).rejects.toThrow('HTTP 503');
    await expect(fetchHuggingFaceTrending('datasets')).resolves.toMatchObject({
      items: [{ id: 'org/one' }, { id: 'org/two' }],
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
