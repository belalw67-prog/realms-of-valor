const CACHE_NAME = 'realms-of-valor-v8';
const CORE_ASSETS = [
  './',
  './index.html',
  './site.css',
  './site.js',
  './play.html',
  './style.css',
  './sharedGameEngine.js',
  './sfx.js',
  './tutorial.js',
  './client.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon.png',
  './assets/hero-banner.jpg',
  './assets/tavern.jpg',
  './assets/crypt.jpg',
  './assets/forest.jpg',
  './assets/lair.jpg',
  './assets/cairo.jpg',
  './assets/shibuya.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(CORE_ASSETS.map((url) => cache.add(url).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.url.includes('/socket.io/')) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
