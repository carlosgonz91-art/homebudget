// HomeBudget service worker: network first (so new versions arrive as soon as you're online), cached copy when offline.
const CACHE = 'homebudget-shell-214';
const SHELL = ['./', 'index.html', 'manifest.webmanifest?v=7', 'icon7-192.png', 'icon7-512.png', 'icon7-maskable-512.png', 'apple-touch-icon7.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
// When a new version takes over, delete every copy saved by older versions, then start serving the open pages.
// That includes copies saved under older names: any saved copy that holds this app's own pages is removed. (Before, an old
// copy saved under a different name survived, and with no signal the app could open as that months-old version.)
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(async k => {
      if (k.startsWith('homebudget-shell-') || /homebudget|^hb[-_]/i.test(k)) return caches.delete(k);
      try { const c = await caches.open(k), reqs = await c.keys(); if (reqs.some(q => q.url.startsWith(self.registration.scope))) return caches.delete(k); } catch (_) {}
    })))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // bank requests etc. go straight to the network
  e.respondWith(
    fetch(r, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true }).then(m => m || c.match('index.html')))) // offline: only this version's own copy
  );
});
