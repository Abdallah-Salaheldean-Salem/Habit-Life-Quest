// Network-first service worker.
//
// The previous version was a no-op that cached nothing but still registered a
// worker, so there was nothing to force a client onto a fresh deploy — a
// redeploy could look like "nothing changed". This one always prefers the
// network when online (so the latest deploy wins), falls back to cache when
// offline, and takes control immediately via skipWaiting + clients.claim.
const CACHE = 'hlq-cache-v2';

// Focus an open tab (or open one) when a reminder notification is tapped,
// and pass along where it should go (e.g. /?view=recap for the weekly recap).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of all) {
        if ('focus' in client) {
          await client.focus();
          if (url !== '/') client.postMessage({ type: 'hq-open', url });
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })(),
  );
});


// Closed-app reminders sent by the hq-push edge function.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Habit Quest', {
      body: data.body || 'Your quests are waiting.',
      tag: data.tag || 'hq-push',
      icon: '/logo-192.png',
      badge: '/logo-192.png',
      data: { url: data.url || '/' },
    }),
  );
});


self.addEventListener('install', () => {
  // Activate this version as soon as it is installed, without waiting for all
  // tabs to close.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop any caches from older versions.
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      // Take control of open pages right away.
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Only handle same-origin GETs; let everything else (POSTs, cross-origin) go
  // straight to the network.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Video is fetched in byte ranges (206 responses can't be cached): let the
  // browser handle those itself.
  if (req.headers.has('range')) return;

  event.respondWith(
    (async () => {
      try {
        const fresh = await fetch(req);
        // Cache a copy of complete responses for offline use.
        if (fresh.status === 200) {
          const cache = await caches.open(CACHE);
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        // Offline: serve whatever we cached; for navigations fall back to the
        // app shell.
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const shell = await caches.match('/index.html');
          if (shell) return shell;
        }
        return Response.error();
      }
    })(),
  );
});
