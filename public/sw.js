/*
 * Food Diary service worker (ADR-005).
 * - Navigations: network first, falling back to the cached app shell (offline).
 * - Same-origin static files: cache first, cached as they are fetched.
 * Never touches IndexedDB or diary data. Bump CACHE_VERSION on each release.
 *
 * The app shell is stored under './' (not './index.html'), because hosts such as
 * Cloudflare Pages redirect /index.html to /, and browsers refuse to use a
 * redirected response for a navigation.
 */
const CACHE_VERSION = 'food-diary-v0.1.0';
const SHELL_KEY = './';
const PRECACHE = [SHELL_KEY, './manifest.webmanifest', './icons/icon.svg'];

/** Copies a response so it carries no "redirected" flag. */
async function withoutRedirect(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

async function precache() {
  const cache = await caches.open(CACHE_VERSION);
  await Promise.all(
    PRECACHE.map(async (path) => {
      const response = await fetch(path, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`Precache failed: ${path}`);
      await cache.put(path, await withoutRedirect(response));
    }),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const copy = await withoutRedirect(response.clone());
            const cache = await caches.open(CACHE_VERSION);
            await cache.put(SHELL_KEY, copy);
          }
          return response;
        })
        .catch(() => caches.match(SHELL_KEY).then((cached) => cached || Response.error())),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && !response.redirected) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
