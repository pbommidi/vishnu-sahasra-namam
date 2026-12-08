// Offline reading: cache the app shell and data on first visit, then serve
// cache-first with a background refresh (stale-while-revalidate).
const CACHE = 'vsn-v1';
const SHELL = ['./', 'index.html', 'assets/styles/main.css', 'assets/styles/fonts.css', 'src/app.js', 'src/search.js',
  'src/lib/util.js', 'src/lib/translit.js', 'locales/en.json', 'locales/te.json', 'data/namas.json', 'data/shlokas.json',
  'data/stotram.json', 'data/stats.json', 'data/content-manifest.json', 'content/pages/intro.en.md', 'content/pages/intro.te.md',
  'assets/images/seshanarayana-ravi-varma.jpg', 'assets/images/icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
