/* VITALIA 360 · trabajador de fondo: primero la red (siempre la versión nueva), y lo guardado sólo si no hay internet.
   Así nunca se mezclan archivos de dos versiones. */
const V = 'vitalia2-v2';
const APP = ['./', './app.js', './iconos.js', './alimentos.js', './sueno.js', './emergencia.js', './mas.js', './ia.js', './menus.js', './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css', '../sala/acceso.js', '../sala/json-ia.js', '../presentaciones/ia.js', './letra/nunito-latin-700-normal.woff2', './letra/nunito-latin-800-normal.woff2', './letra/inter.woff2', './manifest.webmanifest', './icono-192.png', './icono-512.png', './fotos/plato-ejemplo.jpg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil((async () => { for(const k of await caches.keys()) if(k !== V) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V), pagina = req.mode === 'navigate';
    try{
      const r = await fetch(req, { cache: 'no-cache' });
      if(r.ok && !r.redirected) c.put(pagina ? './' : req, r.clone());
      return r;
    }catch{
      return (await c.match(pagina ? './' : req, { ignoreSearch: pagina })) || Response.error();
    }
  })());
});
