const CACHE_NAME = 'nan-ai-mobile-v1';
const ASSETS = [
  '/mobile-ai/',
  '/mobile-ai/index.html',
  '/mobile-ai/styles.css',
  '/mobile-ai/app.js',
  '/mobile-ai/manifest.json',
  '/mobile-ai/icon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/v1/') || url.pathname.startsWith('/pt-api/')) {
    return;
  }
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});
