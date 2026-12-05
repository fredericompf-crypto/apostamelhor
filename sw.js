// Service worker do apostamelhor.pt: deixa instalar o site como app e abre as páginas sem rede com a última versão guardada.
const CACHE = 'am-v4';
const SHELL = ['/instalar', '/privacidade', '/', '/app', '/bonus', '/casas', '/casinos', '/ferramentas', '/escola', '/sobre', '/icons/icon-192.png', '/icons/icon-512.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Dados (/api): sempre da rede; sem rede, a última resposta guardada
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; }).catch(() => caches.match(req)));
    return;
  }
  // Páginas: rede primeiro (para ver sempre a versão nova), cache se estiver offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, cp)); return r; }).catch(() => caches.match(url.pathname).then((m) => m || caches.match('/'))));
    return;
  }
  // Ícones e restantes ficheiros: cache primeiro
  e.respondWith(caches.match(req).then((m) => m || fetch(req)));
});
// Notificações: golos, início, intervalo e fim dos jogos que a pessoa segue
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'apostamelhor.pt', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'apostamelhor.pt', { body: d.body || '', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs.find((x) => new URL(x.url).origin === self.location.origin); if (c) { c.navigate(url); return c.focus(); } return self.clients.openWindow(url); }));
});
