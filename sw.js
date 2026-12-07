// MyCockpit service worker: stale-while-revalidate for the app shell. Bump CACHE when shipping to drop old files.
// Quotes (raw.githubusercontent.com, api.frankfurter.dev) are never handled here: always network, never cached.
const CACHE = 'mycockpit-v1.1.0';
const SHELL = ['./', 'index.html', 'styles.css?v=1.1.0', 'app.js?v=1.1.0', 'manifest.webmanifest', 'ai-agent.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), own = u.origin === location.origin;
  if (r.method !== 'GET' || (!own && u.hostname !== 'cdn.jsdelivr.net')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r.mode === 'navigate' ? './' : r); // any ?cockpit= link opens the cached shell
    const net = fetch(r).then(res => { if (res.ok) c.put(r.mode === 'navigate' ? './' : r, res.clone()); return res; });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
});
