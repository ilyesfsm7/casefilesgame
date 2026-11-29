// Minimal service worker for Case Files.
// A registered service worker with a fetch handler is one of the browser's
// installability requirements (alongside the manifest + HTTPS) — this is what
// unlocks the "Install App" prompt and lets the app open without the address bar.
// It also caches the app shell so the game still opens if you're offline
// (handy mid-game if you lose signal).

const CACHE_NAME = 'case-files-v5';
const APP_SHELL = [
  './index.html',
  './secure-room.js',
  './confidentiality-bridge.js',
  './save-manager.js',
  './localization-manager.js',
  './assets/avatar.svg',
  './assets/scene.svg',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/favicon.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first for navigations so you get updates when online; static assets
// use the cache first so an offline launch never waits on a dead network.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const isNavigation = event.request.mode === 'navigate';
  if (!isNavigation) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      }))
    );
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
