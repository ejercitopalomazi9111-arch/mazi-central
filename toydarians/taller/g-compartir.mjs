// Icono del sitio y tarjeta para compartir · Godines
//
// Pendiente 19 de Sylcred: «cuando alguien mande el link por WhatsApp hoy no
// sale nada». Sale de aquí, con las piezas de la propia marca —el logo, la «T»
// de la intro, las figuras recortadas de la portada— y sus tipografías
// empotradas. Nada se dibuja a mano ni se trae de fuera.
//
//   node toydarians/taller/g-compartir.mjs
//
// Escribe en marca/: compartir.jpg (1200×630), icono-32.png, icono-180.png e
// icono-512.png. Se corre una vez; los HTML sólo los enlazan.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

let pw;
try { pw = await import('playwright'); }
catch { pw = await import('/opt/node22/lib/node_modules/playwright/index.js'); }
const chromium = pw.chromium ?? pw.default.chromium;

const RAIZ = new URL('..', import.meta.url).pathname;
const TIPOS = { '.webp': 'image/webp', '.woff2': 'font/woff2', '.html': 'text/html' };
// La pagina que se fotografia se sirve desde el mismo servidor que las
// imagenes y las fuentes: un `setContent` sobre otro documento se quedaba
// colgado esperando el «load» y no hay origen comun para las tipografias.
let lienzo = '';
const srv = http.createServer(async (req, res) => {
  if (req.url.startsWith('/lienzo')) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(lienzo);
  }
  try {
    const cuerpo = await readFile(join(RAIZ, decodeURIComponent(req.url.split('?')[0])));
    res.writeHead(200, { 'content-type': TIPOS[extname(req.url)] || 'application/octet-stream' });
    res.end(cuerpo);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const B = `http://127.0.0.1:${srv.address().port}/`;

const FUENTES = `
@font-face{font-family:Bungee;src:url(${B}marca/bungee-latin.woff2) format('woff2')}
@font-face{font-family:Mono;src:url(${B}marca/jetbrains-latin.woff2) format('woff2')}
*{margin:0;box-sizing:border-box}`;

let nav;
try { nav = await chromium.launch(); }
catch { nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
const p = await nav.newPage();
let vuelta = 0;
const pintar = async html => { lienzo = html; await p.goto(B + 'lienzo?' + (++vuelta)); };
// Espera a que imágenes y tipografías estén de verdad, no un tiempo fijo.
const listo = () => p.waitForFunction(() =>
  [...document.images].every(i => i.complete && i.naturalWidth > 0) &&
  document.fonts.status === 'loaded', null, { timeout: 15000 });

// ── La tarjeta. El texto es el titular de la portada, no uno nuevo.
await p.setViewportSize({ width: 1200, height: 630 });
await pintar(`<style>${FUENTES}
body{width:1200px;height:630px;background:#0A0A0B;position:relative;overflow:hidden;
  font-family:Mono,monospace;color:#F2F2F0}
.luz{position:absolute;right:-120px;top:-60px;width:760px;height:760px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(250,247,0,.16),rgba(250,247,0,0))}
.fig{position:absolute;right:-20px;bottom:-70px;height:660px;filter:drop-shadow(0 24px 30px rgba(0,0,0,.75))}
.izq{position:absolute;left:72px;top:96px;width:520px}
.logo{width:470px;display:block}
h1{font:400 48px/1.04 Bungee;text-transform:uppercase;margin-top:44px;color:#F2F2F0}
p{font-size:20px;letter-spacing:.14em;text-transform:uppercase;color:#FAF700;margin-top:28px}
.reg{position:absolute;left:72px;width:470px;bottom:96px;height:2px;background:#FAF700}
</style>
<div class="luz"></div><img class="fig" src="${B}marca/heroe.webp">
<div class="izq"><img class="logo" src="${B}marca/logo.webp">
<h1>Para verdaderos<br>coleccionistas</h1>
<p>Star Wars · Funko · 3D Print</p></div><div class="reg"></div>`);
await listo();
await p.waitForTimeout(300);
await p.screenshot({ path: RAIZ + 'marca/compartir.jpg', type: 'jpeg', quality: 86 });

// ── El icono: la «T» de la intro sobre tinta. A 32 px un logotipo entero no
//    se lee; una letra sí.
for (const lado of [32, 180, 512]) {
  await p.setViewportSize({ width: lado, height: lado });
  await pintar(`<style>${FUENTES}
  body{width:${lado}px;height:${lado}px;background:#0A0A0B;display:grid;place-items:center}
  img{height:${Math.round(lado * .74)}px}</style><img src="${B}marca/letras/l0.webp">`);
  await listo();
  await p.screenshot({ path: RAIZ + `marca/icono-${lado}.png` });
}
await nav.close();
srv.close();
console.log('marca/compartir.jpg · marca/icono-32.png · icono-180.png · icono-512.png');
