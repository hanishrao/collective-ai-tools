export function createApiClient({
  fetchImpl = globalThis.fetch,
  apiOrigin = 'https://app.collectiveai.tools',
  onData,
  timeoutMs = 8000,
}) {
  return async function getJson(endpoint) {
    // Endpoints are constructed by server code, never taken from request URLs.
    // Do not forward cookies, Authorization, Host, or other visitor headers.
    const url = new URL(endpoint, apiOrigin);
    if (url.origin !== new URL(apiOrigin).origin)
      throw Object.assign(new Error('Public API unavailable'), { status: 400 });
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
    onData?.(endpoint, data);
    return data;
  };
}
