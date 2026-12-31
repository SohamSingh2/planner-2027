// Network first, so updates arrive right away. The saved copy covers offline use and slow connections.
const C = 'planner-v4', FILES = ['./', 'index.html', 'style.css', 'motion.js', 'art.js', 'caprasimo.woff2', 'schibsted-grotesk.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'], WAIT = 2500;
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('planner-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const nav = e.request.mode === 'navigate';
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (nav ? caches.match('./') : undefined));
  const net = fetch(e.request).then(r => {
    // Skip addresses with a query so shared text is never kept in the cache.
    if (r.ok && !new URL(e.request.url).search) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); }
    return r;
  });
  const slow = new Promise(ok => setTimeout(ok, WAIT)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
  e.waitUntil(net.catch(() => {}));
});
