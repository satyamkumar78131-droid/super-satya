/* SUPER SATYA — service worker.
 * Caches ONLY the same-origin app shell (HTML/CSS/JS/manifest/icons)
 * so the app opens offline. Supabase API calls and the Supabase
 * JS CDN are NEVER cached — they always go to the network. */
const CACHE_NAME = 'super-satya-v1';
const APP_SHELL = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-192-maskable.png',
  'icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Only handle same-origin GET requests. Everything else
  // (Supabase API, CDN scripts, POSTs) goes straight to network.
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('supabase') !== -1) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      // Navigation (the page itself): prefer network, fall back to cache.
      if (req.mode === 'navigate') return network.then((res) => res || cached);
      // Static assets: cache first, network in background.
      return cached || network;
    })
  );
});
