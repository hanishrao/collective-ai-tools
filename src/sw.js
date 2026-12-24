/* Collective AI Tools service worker (injectManifest, no Workbox runtime).
   Strategy:
   - Precache the app shell + cat/PWA assets injected at build time.
   - Navigations: network-first (SSR stays authoritative), cached page
     fallback, then the offline cat page.
   - Public API GETs: network-first with cache fallback.
   - Static assets: stale-while-revalidate.
   - Never cache auth/admin/private routes or non-GET requests. */

const VERSION = 'v3';
const PRECACHE = `cat-precache-${VERSION}`;
const PAGES = `cat-pages-${VERSION}`;
const API = `cat-api-${VERSION}`;
const STATIC = `cat-static-${VERSION}`;
const KEEP = [PRECACHE, PAGES, API, STATIC];

const manifest = self.__WB_MANIFEST || [];
const precacheUrls = [
  ...new Set([
    ...manifest.map((entry) => (typeof entry === 'string' ? entry : entry.url)),
    '/offline.html',
    '/manifest.webmanifest',
    '/favicon-v2.svg',
    '/icons/cat-any-v2.svg',
    '/icons/cat-maskable-v2.svg',
    '/icons/apple-touch-icon-v2.svg',
    '/icons/cat-screenshot-narrow-v2.svg',
    '/icons/cat-screenshot-wide-v2.svg',
    '/mascot/cat.svg',
  ]),
];

const PRIVATE_PREFIXES = ['/api/auth', '/api/admin', '/api/favorites', '/api/dashboard'];
const PRIVATE_PAGES = ['/login', '/register', '/dashboard', '/admin', '/submit'];

function isPrivatePath(pathname) {
  return (
    PRIVATE_PREFIXES.some((p) => pathname.startsWith(p)) ||
    PRIVATE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE)
      .then((cache) =>
        Promise.allSettled(precacheUrls.map((url) => cache.add(new Request(url, { cache: 'reload' })))),
      ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
    ]);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: false });
    if (cached) return cached;
    throw new Error('offline');
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Google Fonts: SWR so the installed app keeps its type offline.
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (isPrivatePath(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      networkFirst(request, PAGES, 4000).catch(async () => {
        const precache = await caches.open(PRECACHE);
        const offline = await precache.match('/offline.html');
        return offline || Response.error();
      }),
    );
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      networkFirst(request, API, 4000).catch(
        () =>
          new Response(JSON.stringify({ error: 'offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    );
    return;
  }

  if (['script', 'style', 'image', 'font', 'manifest'].includes(request.destination)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
