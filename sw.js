// Network first for the page, so updates arrive right away. The saved copy covers offline use and slow connections.
// For each release, change V here and the same number in index.html (?v= and NEED), motion.js and art.js.
// Files with ?v= are saved as one matching set, so a page never runs with another version's code.
const V = 10, C = 'planner-v' + V, FILES = ['./', 'style.css?v=' + V, 'motion.js?v=' + V, 'art.js?v=' + V, 'caprasimo.woff2', 'schibsted-grotesk.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'], WAIT = 2500;
// 'reload' skips the browser's own cache, which can hold files for 10 minutes.
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('planner-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const nav = e.request.mode === 'navigate';
  const saved = () => caches.open(C).then(c => c.match(nav ? './' : e.request));
  if (!nav) return e.respondWith(saved().then(r => r || fetch(e.request)));
  const net = fetch(e.request.url, { cache: 'no-cache' }).then(r => r.ok ? r : saved().then(s => s || r));
  const slow = new Promise(ok => setTimeout(ok, WAIT)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
  e.waitUntil(net.catch(() => {}));
});
