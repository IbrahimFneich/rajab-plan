const CACHE = 'rajab-8c6100e77b';
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-32.png", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/fonts.css", "fonts/Amiri-arabic-400.woff2", "fonts/Amiri-arabic-700.woff2", "fonts/Amiri-latin-400.woff2", "fonts/Amiri-latin-700.woff2", "fonts/AmiriQuran-arabic-400.woff2", "fonts/AmiriQuran-latin-400.woff2", "fonts/ArefRuqaa-arabic-400.woff2", "fonts/ArefRuqaa-arabic-700.woff2", "fonts/ArefRuqaa-latin-400.woff2", "fonts/ArefRuqaa-latin-700.woff2", "fonts/ReadexPro-arabic-var.woff2", "fonts/ReadexPro-latin-var.woff2"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // the page itself: from the network first, so an update arrives; the saved copy when there is no internet
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); } return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
