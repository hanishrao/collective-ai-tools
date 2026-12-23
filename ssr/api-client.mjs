// Warm-instance cache: serverless containers are reused across requests, so a
// short TTL avoids refetching identical public JSON on every SSR render.
// Keyed by fetch implementation so tests with distinct mocks stay isolated.
const caches = new WeakMap();
const MAX_ENTRIES = 100;

export function createApiClient({
  fetchImpl = globalThis.fetch,
  apiOrigin = 'https://app.collectiveai.tools',
  onData,
  timeoutMs = 8000,
  cacheTtlMs = 0,
}) {
  let cache = caches.get(fetchImpl);
  if (!cache) {
    cache = new Map();
    caches.set(fetchImpl, cache);
  }
  return async function getJson(endpoint) {
    // Endpoints are constructed by server code, never taken from request URLs.
    // Do not forward cookies, Authorization, Host, or other visitor headers.
    const url = new URL(endpoint, apiOrigin);
    if (url.origin !== new URL(apiOrigin).origin)
      throw Object.assign(new Error('Public API unavailable'), { status: 400 });
    const key = url.href;
    if (cacheTtlMs > 0) {
      const hit = cache.get(key);
      if (hit && hit.expires > Date.now()) {
        onData?.(endpoint, hit.data);
        return hit.data;
      }
      cache.delete(key);
    }
    const response = await fetchImpl(url.href, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'error',
    });
    if (!response.ok)
      throw Object.assign(new Error('Public API unavailable'), {
        status: response.status,
      });
    const data = await response.json();
    if (cacheTtlMs > 0) {
      if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
      cache.set(key, { data, expires: Date.now() + cacheTtlMs });
    }
    onData?.(endpoint, data);
    return data;
  };
}
