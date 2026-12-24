/* AIRE · trabajador de fondo. PRIMERO LA RED (si no, la app se congela en la versión del primer día) y, sin red, lo guardado.
   Las páginas se guardan con su dirección limpia ('./'): Cloudflare le quita el .html y una respuesta redirigida no
   sirve para abrir la app (CLAUDE.md §3, lo de INKWELL). Lo de otro sitio (Wikipedia) no se toca. */
const CAJA = 'aire-v1';
const BASE = ['./', 'escritorio.js', 'apps.js', 'manos.js', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'iconos/lucide.json', 'galeria/lista.json', 'musica/lista.json',
  'sonidos/toque.wav', 'sonidos/whoosh.wav', 'sonidos/ding.wav', 'logo.svg', 'icono-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CAJA).then(c => Promise.all(BASE.map(u => fetch(u, { cache: 'no-store' }).then(r => r.ok && !r.redirected && c.put(u, r)).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('aire-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  e.respondWith(fetch(e.request).then(r => { if(r.ok && !r.redirected && r.type === 'basic'){ const c = r.clone(); caches.open(CAJA).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
