/* Tintero sin internet. «Primero la red»: con internet siempre sale lo más nuevo y de paso se guarda;
   sin internet sale lo guardado. Nada redirigido se guarda (Cloudflare le quita el .html a las
   páginas y el navegador rechaza una respuesta redirigida para abrir una página). */
const CAJA = 'tintero-v9';
const BASE = ['./', 'app.js', 'motor.js', 'mesa.js', 'mesa/madera.jpg', 'mesa/marmol.jpg', 'mesa/tela.jpg', 'mesa/concreto.jpg', 'iconos.js', 'manifest.webmanifest', 'marca/tintero.svg',
  'marca/icono-180.png', 'marca/icono-192.png', 'letra/gloock.woff2', 'letra/archivo.woff2'];
const sano = (r) => r && r.ok && !r.redirected && r.type === 'basic';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CAJA);
    await Promise.all(BASE.map(async (u) => { try { const r = await fetch(u, { cache: 'reload' }); if (sano(r)) await c.put(u, r); } catch { /* sin red al instalar */ } }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('tintero-') && k !== CAJA) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CAJA);
    try {
      const r = await fetch(q);
      if (sano(r)) c.put(q.mode === 'navigate' ? './' : q, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      const g = (q.mode === 'navigate' ? await c.match('./') : null) || await c.match(q, { ignoreSearch: true });
      if (g) return g;
      throw err;
    }
  })());
});
