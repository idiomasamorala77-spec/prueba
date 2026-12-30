// Mi Lector de Inglés 4.0 alfa 3 — GitHub Pages
const BASE = new URL('./', self.location.href);
const INDEX = new URL('index.html', BASE).href;
const PREFIX = 'mi-lector-' + encodeURIComponent(BASE.pathname) + '-';
const CACHE = PREFIX + '4.0-alpha3-8a4c622083f6';
const LEGACY = 'mi-lector-a0912d7900bb52';
const ASSETS = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'].map(p => new URL(p, BASE).href);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  for (const key of keys) {
    if (key !== CACHE && key.startsWith(PREFIX)) await caches.delete(key);
    else if (key === LEGACY) {
      const old = await caches.open(key);
      if (await old.match(INDEX)) await caches.delete(key);
    }
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  if (req.mode === 'navigate' && (url.pathname === BASE.pathname || url.pathname === new URL(INDEX).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(req, {cache:'no-cache'});
        if (!response.ok) return (await cache.match(INDEX)) || response;
        try { await cache.put(INDEX, response.clone()); } catch (_) { /* sin espacio de caché */ }
        return response;
      } catch (_) {
        return (await cache.match(INDEX)) || new Response('Sin conexión. Abre el lector conectado a Internet una vez.', {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  if (url.pathname.startsWith(new URL('ocr/',BASE).pathname) && /\.(?:js|gz)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const old = await cache.match(req);
      if (old) return old;
      const response = await fetch(req);
      if (response.ok) try { await cache.put(req,response.clone()); } catch (_) {}
      return response;
    })());return;
  }
  if (ASSETS.includes(url.href)) event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(req)) || fetch(req);
  })());
});
