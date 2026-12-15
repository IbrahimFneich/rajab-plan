// Keeps the app's files on the phone, so that it opens without internet after a first visit.
// tool/site.py stamps __BUILD__ with the build's own mark: a new build is a new store, and the old one is dropped.
const CACHE = 'app-25c1df541e';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.add('index.html')).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const keep = (req, res) => { if (res.ok && res.status === 200) { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return res; };
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // the page itself: from the network first, so an update arrives; the saved copy when there is no internet
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => keep('index.html', r)).catch(() => caches.match('index.html')));
    return;
  }
  // the rest: the saved copy first; what is fetched once is kept
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => keep(e.request, n))));
});
// A first visit loads its files before this worker is in charge. The page then names them (index.html), and they are
// kept from the browser's own short-lived copy, so the very next opening already works without internet.
const busy = new Set(); // a file is fetched for keeping once, however often it is named
self.addEventListener('message', e => {
  if (!Array.isArray(e.data)) return;
  const names = e.data.filter(u => typeof u === 'string' && u.startsWith(location.origin) && !busy.has(u));
  names.forEach(u => busy.add(u));
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(names.map(u => c.match(u).then(hit => hit || c.add(u)).catch(() => {}).then(() => busy.delete(u))))));
});
