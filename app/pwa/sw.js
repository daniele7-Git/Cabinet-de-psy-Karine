// Service worker : l'application s'ouvre même sans réseau.
// Réseau d'abord (pour recevoir les mises à jour), sinon la dernière copie gardée dans l'iPhone.
// Les données des patients ne passent jamais par ici : elles restent dans la base chiffrée de la page.
const VERSION = '__VERSION__';
const FICHIERS = ['__FICHIERS__'];
const CACHE = 'cabinet-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('cabinet-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const rep = await fetch(req, { cache: 'no-cache' });
      if (rep.ok && !req.url.endsWith('/version.json')) { const c = await caches.open(CACHE); c.put(req, rep.clone()); }
      return rep;
    } catch {
      const c = await caches.open(CACHE);
      return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? c.match('./') : Response.error());
    }
  })());
});
