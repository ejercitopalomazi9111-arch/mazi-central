/* SIMULADOR DE FÍSICA · trabajador de fondo: que la app instalada abra sin internet.
   PRIMERO LA RED (lo guardado sólo si no hay red): así nunca se queda congelada en una versión vieja (lo que le pasó
   a INKWELL con «lo guardado primero»). Cloudflare le quita el .html a la dirección (307): las páginas se guardan con
   su dirección limpia y nada se guarda «redirigido», que el navegador rechaza al navegar (inkwell/sw.js, 11 nov). */
const C = 'fisica-v5';
const APP = ['./', './app.js', './escena3d.js', './cohete.js', './sonido.js', '../vr/vendor/three.module.min.js', '../vr/vendor/three.core.min.js', '../vr/vendor/loaders/GLTFLoader.js', '../vr/vendor/utils/SkeletonUtils.js', '../vr/fisica/sistema.js', './manifest.webmanifest', '../vr/fisica/motor.js', '../marca/paloma-2026/icono-512.png', './icono-192.png', '../vr/fisica/solar.js', ...['sol', 'mercurio', 'venus', 'tierra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'anillo'].map((k) => `./medios/planetas/${k}.webp`)];
const sano = async (r) => r && r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r;
const clave = (u) => { const url = new URL(u, self.location.href); if(url.pathname.endsWith('/index.html')) url.pathname = url.pathname.slice(0, -10); url.search = ''; return url.href; };
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(C);
  for(const u of APP){ try{ const r = await fetch(u, { cache: 'no-cache' }); if(r.ok) await c.put(clave(u), await sano(r)); }catch{} }
  self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(k.startsWith('fisica-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.origin !== self.location.origin) return;
  const nav = req.mode === 'navigate', k = nav ? clave('./') : clave(req.url);
  if(!nav && !APP.some((u) => clave(u) === k)) return;
  e.respondWith((async () => {
    try{ const r = await fetch(req); if(r.ok){ const c = await caches.open(C); await c.put(k, await sano(r.clone())); } return nav ? sano(r) : r; }
    catch{ const g = await caches.match(k); if(g) return g; throw new Error('sin red'); }
  })());
});
