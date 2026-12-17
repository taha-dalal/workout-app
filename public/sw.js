// Network first, cache as fallback: always fresh when online, still opens offline after one visit.
// shortcut: old hashed bundles stay in the cache after updates (a few hundred KB each); prune by name if it grows.
const CACHE = 'workout-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  // leave the camera model / CDN alone
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () =>
        (await caches.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' && (await caches.match(new URL('./', location).href))) ||
        Response.error(),
      ),
  );
});
