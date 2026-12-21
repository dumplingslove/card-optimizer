// Service Worker for PWA install support
// Network-first: online always gets the freshest page; every successful
// same-origin GET refreshes the offline copy, so an offline open shows the
// last-seen version instead of the install-time snapshot.
const CACHE = 'card-optimizer-v8';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        const key = req.mode === 'navigate' ? './index.html' : req;
        return caches.open(CACHE)
          .then(c => c.put(key, copy))
          .catch(() => {})
          .then(() => res);
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit =>
      hit || (req.mode === 'navigate'
        ? caches.match('./index.html')
        : new Response('', { status: 504, statusText: 'Offline' }))
    ))
  );
});
