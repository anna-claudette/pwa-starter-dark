/**
 * PWA Starter Dark — Service Worker
 *
 * Strategies:
 *   - Cache-first for static assets (HTML, CSS, JS, images, fonts)
 *   - Network-first for API calls (anything with /api/ in the path)
 *   - Offline fallback page when network is unavailable
 *
 * Cache versioning: bump CACHE_VERSION when you deploy new static assets.
 */

const CACHE_VERSION = 'v1';
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `dynamic-${CACHE_VERSION}`;

/** Files to pre-cache on install */
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/manifest.json',
  '/offline.html',
  '/icons/icon.svg',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
];

/* --------------------------------------------------------------------------
   Install — Pre-cache static shell
   -------------------------------------------------------------------------- */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(cache => cache.addAll(PRECACHE_URLS))
  );
  // Activate new SW immediately (paired with SKIP_WAITING message below)
  self.skipWaiting();
});

/* --------------------------------------------------------------------------
   Activate — Clean up old caches
   -------------------------------------------------------------------------- */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== STATIC_CACHE && key !== DYNAMIC_CACHE)
          .map(key => caches.delete(key))
      )
    )
  );
  // Take control of all open tabs immediately
  self.clients.claim();
});

/* --------------------------------------------------------------------------
   Fetch — Routing strategies
   -------------------------------------------------------------------------- */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // API calls: network-first
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Everything else: cache-first
  event.respondWith(cacheFirst(request));
});

/* --------------------------------------------------------------------------
   Strategy: Cache-First
   Return cached response if available, otherwise fetch from network,
   cache the response, and return it. Falls back to offline page for
   navigation requests.
   -------------------------------------------------------------------------- */
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    // Only cache successful, same-origin, non-opaque responses
    if (response.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Offline — serve fallback for navigation requests
    if (request.mode === 'navigate') {
      return caches.match('/offline.html');
    }
    // For non-navigation requests, just fail
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

/* --------------------------------------------------------------------------
   Strategy: Network-First
   Try the network first; on failure, return cached version if available.
   -------------------------------------------------------------------------- */
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    // Cache successful API responses for offline use
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ error: 'Offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

/* --------------------------------------------------------------------------
   Message handler — Skip waiting when prompted by the app
   -------------------------------------------------------------------------- */
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
