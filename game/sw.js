// Keeps the game playable offline. The page itself always comes from the network when there is one.
const V = '__VERSION__', FILES = __FILES__, CACHE = 'ram-and-pinion-' + V;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll([new Request('./', { cache: 'reload' }), ...FILES])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ram-and-pinion-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.location).pathname; if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(root)) return; const p = u.pathname.slice(root.length);
  if (p.startsWith('v/')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  else if (p === '' || p === 'index.html') e.respondWith(fetch(root, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./', c)); } return r; }).catch(() => caches.match('./')));
});
