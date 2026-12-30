// GERALDMED Central — service worker. Primero la red; si falla, lo guardado.
const V = 'geraldmed-v2';
const ARCHIVOS = ['./','./index.html','./app.js','./datos.js','./iconos.js','./manifest.webmanifest'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const u = new URL(e.request.url);
  if(e.request.method!=='GET' || u.origin!==location.origin) return;
  e.respondWith(
    fetch(e.request).then(r=>{
      const cp=r.clone(); caches.open(V).then(c=>c.put(e.request,cp)); return r;
    }).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html')))
  );
});
