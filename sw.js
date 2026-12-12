const scope = self.registration.scope;
const entry = new URL('index.html', scope).href;
const digest = '36347f5c8778488f468d5b5d1c823177f2b0043feafa632ad7dabc6ed89d3a1a';
const prefix = 'tageskontrollblatt-offline:' + encodeURIComponent(scope) + ':';
const cacheName = prefix + digest;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(entry, {cache: 'reload', credentials: 'omit', redirect: 'error'});
    if (!response.ok) throw new Error('App-Datei fehlt');
    const hash = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
    const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
    if (actual !== digest) throw new Error('App-Datei und Offline-Version passen nicht zusammen');
    const cache = await caches.open(cacheName);
    await cache.put(entry, response);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  url.search = '';
  if (url.href !== scope && url.href !== entry) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(entry) || fetch(request);
  })());
});
