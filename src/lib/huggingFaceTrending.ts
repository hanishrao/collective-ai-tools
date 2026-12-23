export type HuggingFaceKind = 'models' | 'datasets';

export interface HuggingFaceItem {
  rank: number;
  id: string;
  url: string;
  downloads_30d?: number;
  downloads_all_time?: number;
  likes?: number;
  trending_score?: number;
  created_at?: string;
  last_modified?: string;
  licenses?: string[];
  tags?: string[];
  task?: string | null;
  library?: string | null;
  parameters?: string | number | null;
  task_categories?: string[];
}

export interface HuggingFacePayload {
  title: string;
  source: string;
  updated_at: string;
  ranking?: string;
  download_window_days?: number;
  items: HuggingFaceItem[];
}

export const HUGGING_FACE_URLS: Record<HuggingFaceKind, string> = {
  models:
    'https://cdn.jsdelivr.net/gh/hanishrao/trending-collection@main/api/huggingface/daily/models.json',
  datasets:
    'https://cdn.jsdelivr.net/gh/hanishrao/trending-collection@main/api/huggingface/daily/datasets.json',
};

export const TRENDING_COLLECTION_URL =
  'https://github.com/hanishrao/trending-collection';

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<
  HuggingFaceKind,
  { expiresAt: number; promise: Promise<HuggingFacePayload> }
>();

function normalizePayload(value: unknown): HuggingFacePayload {
  const payload = value as Partial<HuggingFacePayload>;
  const items = Array.isArray(payload.items)
    ? payload.items.filter(
        (item): item is HuggingFaceItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.url === 'string',
      )
    : [];
  return {
    title: typeof payload.title === 'string' ? payload.title : 'Hugging Face Trending',
    source:
      typeof payload.source === 'string'
        ? payload.source
        : 'https://huggingface.co',
    updated_at:
      typeof payload.updated_at === 'string' ? payload.updated_at : '',
    ranking: payload.ranking,
    download_window_days: payload.download_window_days,
    items: [...items].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)),
  };
}

/**
 * Client-only by design: callers invoke this from effects/event handlers, so
 * SSR never waits on (or fails because of) the CDN. Successful and in-flight
 * requests are shared for ten minutes; failures are evicted for retry.
 */
export function fetchHuggingFaceTrending(
  // Abort is handled by callers ignoring stale results; tying the shared
  // cached request to one caller would cancel it for every other caller.
  kind: HuggingFaceKind,
  _signal?: AbortSignal,
): Promise<HuggingFacePayload> {
  const cached = cache.get(kind);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;

  const promise = fetch(HUGGING_FACE_URLS[kind])
    .then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return normalizePayload(await response.json());
    })
    .catch((error) => {
      if (cache.get(kind)?.promise === promise) cache.delete(kind);
      throw error;
    });
  cache.set(kind, { expiresAt: Date.now() + CACHE_MS, promise });
  return promise;
}

export function clearHuggingFaceCacheForTests() {
  cache.clear();
}

export function huggingFaceTask(item: HuggingFaceItem): string | undefined {
  return item.task || item.task_categories?.[0] || undefined;
}

export function huggingFaceStats(item: HuggingFaceItem): string {
  const parts: string[] = [];
  if (typeof item.downloads_30d === 'number')
    parts.push(`${item.downloads_30d.toLocaleString()} downloads (30d)`);
  if (typeof item.likes === 'number')
    parts.push(`${item.likes.toLocaleString()} likes`);
  if (typeof item.trending_score === 'number')
    parts.push(`trending ${item.trending_score.toLocaleString()}`);
  return parts.join(' · ');
}

export function formatParameters(value: string | number | null | undefined): string | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) return `${value} params`;
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [divisor, suffix] of units) {
    if (Math.abs(number) >= divisor)
      return `${(number / divisor).toFixed(1).replace(/\.0$/, '')}${suffix} params`;
  }
  return `${number.toLocaleString()} params`;
}
