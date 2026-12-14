/* Service Worker — funciona sem internet depois do primeiro acesso */
const CACHE = 'foco-prevencao-web-v8';
const FILES = ['./', 'index.html', 'manifest.json', 'css/app.css', 'js/icons.js', 'js/engine.js', 'js/db.js', 'js/pdf.js', 'js/app.js',
  'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js', 'img/logo.jpg', 'img/banner.jpg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Painel SST e dados do Supabase: sempre direto da internet (nunca do cache)
  if (u.origin !== self.location.origin || u.pathname.startsWith('/painel') || u.pathname.startsWith('/enquadraclt') || u.pathname.startsWith('/mariinha')) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; }).catch(() => caches.match('index.html'))));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : clients.openWindow('./')))); });
