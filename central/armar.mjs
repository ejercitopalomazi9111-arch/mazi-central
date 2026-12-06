/* Arma la central (Nido) → index.html en la raíz, a partir de `proyectos.mjs` y `extraido.json`.
     node central/armar.mjs           → sólo la página
     node central/armar.mjs --logos   → además vuelve a sacar las miniaturas de los logos de verdad
   La página sale estática: sin datos que cargar, nada que parpadee al abrir. */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { SECCIONES, P, NUEVOS, JUNTAR } from './proyectos.mjs';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const LUCIDE = JSON.parse(fs.readFileSync(path.join(RAIZ, 'presentaciones/vendor/lucide-1.48.0.json'), 'utf8')).iconos;
const viejo = JSON.parse(fs.readFileSync(path.join(RAIZ, 'central/extraido.json'), 'utf8'));
const porHref = Object.fromEntries(viejo.map((o) => [o.href, o]));

const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const limpiaDetalle = (h) => (h || '').replace(/ style="color:var\(--violeta\)"/g, '').trim();
const ico = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[n]}</svg>`;

/* ── los proyectos, con lo de antes ── */
const proyectos = [];
for (const [href, p] of Object.entries(P)) {
  const v = porHref[href] || {}, nv = NUEVOS[href] || {};
  let detalle = limpiaDetalle(nv.detalle ?? v.detalle);
  const resumen = (nv.resumen ?? v.resumen ?? '').replace(/:$/, '.');
  if (detalle.replace(/<[^>]+>/g, '').trim() === resumen.replace(/<[^>]+>/g, '').trim()) detalle = '';
  for (const [otro, a] of Object.entries(JUNTAR)) if (a === href && porHref[otro]) {
    const o = porHref[otro];
    detalle += `${detalle ? ' ' : ''}<a href="${esc(otro)}">${esc(o.nombre)}</a>${o.detalle && o.detalle !== o.resumen ? ': ' + limpiaDetalle(o.detalle) : ''}`;
  }
  proyectos.push({ href, ...p, id: slug(p.n), resumen, detalle, desde: nv.desde ?? v.desde ?? '', idA: v.id || '', fuera: /^https?:/.test(href) });
}
const ids = new Set();
for (const p of proyectos) { let i = p.id, k = 2; while (ids.has(i)) i = p.id + '-' + k++; p.id = i; ids.add(i); }

/* ── los logos ── */
const MINI = 'marca/central/logos';
const esCuadro = (img) => /icon|icono|apple-touch|sello|nido|mariposa|circulo_magico/i.test(img);
function logoCompuesto(p) {
  const h = p.h ?? 25, g = `lg-${p.id}`;
  const claro = h >= 40 && h <= 75 ? 48 : 58, oscuro = h >= 40 && h <= 75 ? 34 : 40;
  return `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 78% ${claro}%)"/><stop offset="1" stop-color="hsl(${(h + 10) % 360} 82% ${oscuro}%)"/></linearGradient></defs>`
    + `<rect width="48" height="48" rx="13" fill="url(#${g})"/><rect x="1" y="1" width="46" height="23" rx="12" fill="#fff" opacity=".14"/>`
    + `<g transform="translate(11 11) scale(1.08)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[p.ico]}</g></svg>`;
}
const logo = (p) => p.img ? `<img class="logo" src="${MINI}/${p.id}.png" width="48" height="48" alt="" loading="lazy" decoding="async">` : logoCompuesto(p);

if (process.argv.includes('--logos')) {
  let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
  fs.mkdirSync(path.join(RAIZ, MINI), { recursive: true });
  const b = await pw.chromium.launch();
  const pg = await b.newPage({ viewport: { width: 96, height: 96 } });
  for (const p of proyectos.filter((x) => x.img)) {
    const fuente = path.join(RAIZ, p.img.replace(/^m-41ea842b/, 'smileys'));
    const tipo = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' }[path.extname(fuente)];
    const datos = `data:${tipo};base64,${fs.readFileSync(fuente).toString('base64')}`;
    const cuadro = esCuadro(p.img);
    await pg.setContent(`<body style="margin:0"><div style="width:96px;height:96px;border-radius:26px;overflow:hidden;background:${cuadro ? 'transparent' : (p.fondo || '#FFF8EE')};display:grid;place-items:center">
      <img src="${datos}" style="${cuadro ? 'width:96px;height:96px;object-fit:cover' : 'width:80px;height:80px;object-fit:contain'}"></div></body>`);
    await pg.waitForFunction(() => document.images[0].complete);
    await pg.screenshot({ path: path.join(RAIZ, MINI, p.id + '.png'), omitBackground: true });
  }
  await b.close();
}

/* ── la página ── */
const total = proyectos.length;
const hoy = new Date().toISOString().slice(0, 10);
const fila = (p) => `
      <div class="fila${p.dest ? ' destacada' : ''}"${p.desde ? ` data-desde="${p.desde}"` : ''}>
        <a class="ir" href="${esc(p.href)}"${p.idA ? ` id="${p.idA}"` : ''}${p.fuera ? ' target="_blank" rel="noopener"' : ''}>
          ${logo(p)}
          <span class="texto">
            <span class="nombre">${esc(p.n)}<span class="sello-nuevo" hidden>nuevo</span></span>
            <span class="que">${esc(p.q)}</span>
            ${p.resumen ? `<span class="resumen">${p.resumen}</span>` : ''}
          </span>
          ${ico('chevron-right', 'flecha')}
        </a>${p.detalle ? `
        <div class="detalle" hidden>${p.detalle}</div>` : ''}
      </div>`;

const secciones = SECCIONES.map(([k, t]) => {
  const de = proyectos.filter((p) => p.s === k);
  if (!de.length) return '';
  return `
  <section class="grupo" id="sec-${k}" data-seccion="${esc(t)}">
    <h2 class="rotulo-sec">${esc(t)} <span class="cuantos">${de.length}</span></h2>
    <div class="filas">${de.map(fila).join('')}
    </div>
  </section>`;
}).join('\n');

const indice = SECCIONES.filter(([k]) => proyectos.some((p) => p.s === k)).map(([k, t]) => `<a href="#sec-${k}">${esc(t)}</a>`).join('');

const html = `<!doctype html>
<html lang="es-MX">
<!-- ⚠ ESTE ARCHIVO SE ARMA SOLO: se edita central/proyectos.mjs y se corre «node central/armar.mjs».
     Lo que se escriba aquí a mano se pierde en la siguiente armada. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Nido · Grupo Mazi</title>
<meta name="description" content="Nido, la central de Grupo Mazi: todos los proyectos, cada uno con su nombre y su logo.">
<meta name="theme-color" content="#F7F0E4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#17100B" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Nido">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="marca/central/nido.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="marca/central/nido-180.png">
<link rel="preload" href="tintero/letra/gloock.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:'Gloock';src:url('tintero/letra/gloock.woff2') format('woff2');font-display:swap}
:root{
  --fondo:#F7F0E4;--sup:#FFFFFF;--sup2:#FFF8EE;--linea:rgba(46,30,18,.12);--tinta:#2E1E12;--tenue:#735A46;
  --acento:#D9601A;--acento-txt:#B44F0E;--sombra:rgba(46,30,18,.18);
  --display:'Gloock',Georgia,serif;--ui:-apple-system,'Segoe UI',system-ui,Roboto,sans-serif;
  color-scheme:light;
}
@media (prefers-color-scheme:dark){:root:not([data-tema="claro"]){
  --fondo:#17100B;--sup:#241811;--sup2:#2D1F15;--linea:rgba(243,233,220,.12);--tinta:#F3E9DC;--tenue:#BFAA94;
  --acento:#F08A3C;--acento-txt:#F5A262;--sombra:rgba(0,0,0,.5);color-scheme:dark}}
:root[data-tema="oscuro"]{--fondo:#17100B;--sup:#241811;--sup2:#2D1F15;--linea:rgba(243,233,220,.12);--tinta:#F3E9DC;--tenue:#BFAA94;
  --acento:#F08A3C;--acento-txt:#F5A262;--sombra:rgba(0,0,0,.5);color-scheme:dark}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:120px}
body{margin:0;min-height:100vh;background:var(--fondo);color:var(--tinta);font:400 16px/1.5 var(--ui);-webkit-font-smoothing:antialiased;overflow-x:clip;overflow-wrap:anywhere}
body::before{content:"";position:fixed;inset:-10%;z-index:-1;pointer-events:none;
  background:radial-gradient(45% 30% at 90% 0%,rgba(240,138,60,.18),transparent 70%),radial-gradient(50% 35% at 0% 100%,rgba(140,90,50,.12),transparent 70%)}
.ico{width:20px;height:20px;flex:none}
.wrap{max-width:760px;margin:0 auto;padding:0 16px 80px}

/* portada */
header{display:flex;align-items:center;gap:16px;padding:calc(26px + env(safe-area-inset-top,0px)) 0 18px}
header .nido{width:72px;height:72px;flex:none;border-radius:20px;box-shadow:0 14px 28px -14px var(--sombra)}
header h1{margin:0;font:400 44px/1 var(--display);letter-spacing:.01em}
header p{margin:4px 0 0;color:var(--tenue);font-size:15px}
header p b{color:var(--acento-txt)}

/* buscar e índice */
.buscador{position:sticky;top:0;z-index:20;padding:10px 0 8px;background:linear-gradient(var(--fondo) 80%,transparent)}
.campo{display:flex;align-items:center;gap:10px;background:var(--sup);border:1px solid var(--linea);border-radius:16px;padding:0 6px 0 14px;min-height:52px;box-shadow:0 8px 20px -16px var(--sombra)}
.campo:focus-within{border-color:var(--acento)}
.campo .ico{color:var(--tenue)}
#q{flex:1;min-width:0;background:none;border:0;outline:none;color:var(--tinta);font:400 16px/1.3 var(--ui);padding:14px 0}
#q::placeholder{color:var(--tenue)}
#q::-webkit-search-cancel-button{display:none}
.web{display:flex;align-items:center;gap:10px;margin:8px 0 0;padding:10px 16px;border-radius:14px;background:var(--tarjeta,rgba(127,127,127,.08));color:var(--tinta);text-decoration:none;font:500 15px/1.3 var(--ui);min-height:44px;box-sizing:border-box}
.web[hidden]{display:none}
.web b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.web .tecla{margin-left:auto;flex:none;font-size:12px;color:var(--tenue);border:1px solid currentColor;border-radius:6px;padding:1px 6px}
#limpiar{background:none;border:0;color:var(--tenue);min-width:44px;min-height:44px;display:grid;place-items:center;cursor:pointer;border-radius:12px}
#limpiar[hidden]{display:none}
.indice{display:flex;gap:8px;overflow-x:auto;padding:10px 2px 4px;scrollbar-width:none}
.indice::-webkit-scrollbar{display:none}
.indice a{flex:none;min-height:36px;display:inline-flex;align-items:center;padding:0 14px;border-radius:99px;background:var(--sup);border:1px solid var(--linea);color:var(--tinta);text-decoration:none;font-weight:650;font-size:14px}
.indice a:active{transform:scale(.96)}
.sin-nada{margin:14px 2px 0;color:var(--tenue)}
.sin-nada[hidden]{display:none}

/* secciones */
.grupo{margin:26px 0 0;animation:sube .45s cubic-bezier(.2,.8,.2,1) both}
.grupo[hidden]{display:none}
@keyframes sube{from{opacity:0;transform:translateY(14px)}}
.rotulo-sec{display:flex;align-items:center;gap:10px;margin:0 0 10px 2px;font:400 24px/1.1 var(--display)}
.rotulo-sec .cuantos{font:700 12px/1 var(--ui);color:var(--tenue);background:var(--sup);border:1px solid var(--linea);border-radius:99px;padding:4px 8px}
.filas{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}

/* la fila */
.fila{position:relative;background:var(--sup);border:1px solid var(--linea);border-radius:18px;box-shadow:0 10px 22px -20px var(--sombra);transition:border-color .15s,transform .15s}
.fila[hidden]{display:none}
.fila:has(.ir:active){transform:scale(.985)}
.fila:has(.ir:focus-visible),.fila:has(.ir:hover){border-color:var(--acento)}
.ir{display:flex;align-items:center;gap:14px;padding:12px 12px 12px 12px;min-height:72px;text-decoration:none;color:inherit;border-radius:18px;outline:none}
.logo{width:48px;height:48px;flex:none;border-radius:13px;display:block;box-shadow:0 6px 14px -8px var(--sombra)}
.texto{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.nombre{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:750 17px/1.2 var(--ui);letter-spacing:-.01em}
.que{font:700 11.5px/1.3 var(--ui);letter-spacing:.08em;text-transform:uppercase;color:var(--acento-txt)}
.resumen{margin-top:2px;font-size:14px;line-height:1.4;color:var(--tenue);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.flecha{width:20px;height:20px;flex:none;color:var(--tenue)}
.sello-nuevo{font:800 9.5px/1 var(--ui);letter-spacing:.14em;text-transform:uppercase;color:#fff;background:var(--acento);border-radius:99px;padding:4px 7px 3px}
.sello-nuevo[hidden]{display:none}
.fila.destacada{background:linear-gradient(160deg,var(--sup2),var(--sup) 70%);border-color:color-mix(in srgb,var(--acento) 40%,var(--linea))}
.fila.destacada .ir{min-height:96px;padding:16px 14px}
.fila.destacada .logo{width:64px;height:64px;border-radius:17px}
.fila.destacada .nombre{font-size:21px}

/* qué es */
.pedir{flex:none;width:36px;height:36px;border-radius:50%;background:var(--sup2);border:1px solid var(--linea);color:var(--tenue);font:800 15px/1 var(--ui);display:grid;place-items:center;cursor:pointer;position:relative;padding:0}
.pedir::before{content:"?"}
.pedir::after{content:"";position:absolute;inset:-5px}
.fila.abierta .pedir{color:#fff;background:var(--acento);border-color:var(--acento)}
.fila.abierta .pedir::before{content:"\\2212"}
.detalle{margin:0;padding:12px 16px 14px 76px;border-top:1px solid var(--linea);color:var(--tenue);font-size:14.5px;line-height:1.55}
.fila.destacada .detalle{padding-left:92px}
.detalle[hidden]{display:none}
.detalle a{color:var(--acento-txt);font-weight:650}
.detalle b{color:var(--tinta)}
.detalle code{background:var(--sup2);border-radius:6px;padding:1px 5px;font-size:13px}

footer{margin-top:44px;padding-top:16px;border-top:1px solid var(--linea);display:flex;align-items:center;gap:12px;color:var(--tenue);font-size:13px}
footer .sep{flex:1}
#tema{min-height:44px;padding:0 14px;display:inline-flex;align-items:center;gap:8px;background:var(--sup);color:var(--tinta);border:1px solid var(--linea);border-radius:14px;font:650 14px var(--ui);cursor:pointer}

@media (min-width:720px){
  .wrap{max-width:1120px;padding:0 28px 90px}
  .filas{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
  .filas>.destacada{grid-column:1/-1}
  header .nido{width:88px;height:88px;border-radius:24px}
  header h1{font-size:56px}
}
@media (min-width:1180px){.wrap{max-width:1320px}.filas{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <img class="nido" src="marca/central/nido.svg" alt="" width="72" height="72">
    <div>
      <h1>Nido</h1>
      <p>La central de Grupo Mazi · <b>${total} proyectos</b></p>
    </div>
  </header>

  <div class="buscador">
    <label class="campo">
      ${ico('search')}
      <input id="q" type="search" inputmode="search" autocomplete="off" placeholder="Proyecto, página o búsqueda" aria-label="Buscar o escribir dirección" enterkeyhint="go">
      <button id="limpiar" type="button" hidden aria-label="Limpiar">${ico('x')}</button>
    </label>
    <a id="web" class="web" hidden></a>
    <nav class="indice" aria-label="Secciones">${indice}</nav>
    <p id="sinnada" class="sin-nada" hidden>Nada con ese nombre.</p>
  </div>

  <section class="grupo" id="siempre" hidden data-seccion="Lo de siempre">
    <h2 class="rotulo-sec">Lo de siempre</h2>
    <div class="filas" id="filas-siempre"></div>
  </section>
${secciones}

  <footer>
    <span>Grupo Mazi · armado el ${hoy}</span>
    <span class="sep"></span>
    <button id="tema" type="button">${ico('sun-moon')}Tema</button>
  </footer>
</div>

<script>
(() => {
  const $ = (q, d = document) => d.querySelector(q), $$ = (q, d = document) => [...d.querySelectorAll(q)];
  const raiz = document.documentElement;
  const leer = (k, def) => { try { return localStorage.getItem(k) ?? def; } catch { return def; } };
  const poner = (k, v) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };

  /* tema: parte del que se ve */
  const t0 = leer('mazi.central.tema', null); if (t0) raiz.dataset.tema = t0;
  $('#tema').onclick = () => {
    const ahora = raiz.dataset.tema || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
    raiz.dataset.tema = ahora === 'oscuro' ? 'claro' : 'oscuro'; poner('mazi.central.tema', raiz.dataset.tema);
  };

  const filas = $$('.fila');

  /* «nuevo» que se apaga solo a los 14 días */
  for (const f of filas) {
    const d = f.dataset.desde; if (!d) continue;
    const dias = (Date.now() - new Date(d + 'T12:00:00').getTime()) / 864e5;
    if (dias >= -1 && dias <= 14) $('.sello-nuevo', f).hidden = false;
  }

  /* qué es: botón al lado de la flecha */
  for (const f of filas) {
    const det = $('.detalle', f); if (!det) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pedir'; b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', 'Qué es ' + $('.nombre', f).firstChild.textContent.trim());
    $('.flecha', f).before(b);
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const abre = det.hidden; det.hidden = !abre; f.classList.toggle('abierta', abre); b.setAttribute('aria-expanded', String(abre));
    });
  }

  /* buscar: nombre, qué es, resumen, detalle y sección, sin acentos */
  const norma = (t) => t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
  const heno = filas.map((f) => ({ f, t: norma(f.textContent + ' ' + (f.closest('.grupo')?.dataset.seccion || '')) }));
  const q = $('#q'), limpiar = $('#limpiar'), sinNada = $('#sinnada');
  function filtrar() {
    const t = norma(q.value.trim()); limpiar.hidden = !t; let n = 0;
    for (const { f, t: txt } of heno) { const si = !t || txt.includes(t); f.hidden = !si; if (si) n++; }
    for (const g of $$('.grupo')) g.hidden = g.id === 'siempre' ? (!!t || !g.dataset.lleno) : !$$('.fila:not([hidden])', g).length;
    sinNada.hidden = n > 0;
    pintarWeb();
  }
  /* también es navegador: una dirección se abre, lo demás se busca en internet (Brave Search) */
  const web = $('#web');
  const esDireccion = (t) => /^(https?:\\/\\/|localhost(:\\d+)?(\\/|$))/i.test(t) || (/^[^\\s]+\\.[a-z]{2,}(:\\d+)?(\\/\\S*)?$/i.test(t) && !/\\s/.test(t));
  const destino = (t) => esDireccion(t) ? (/^https?:\\/\\//i.test(t) ? t : 'https://' + t) : 'https://search.brave.com/search?q=' + encodeURIComponent(t);
  function pintarWeb() {
    const t = q.value.trim(); web.hidden = !t; if (!t) return;
    web.href = destino(t);
    web.innerHTML = (esDireccion(t) ? 'Ir a ' : 'Buscar en internet ') + '<b></b><span class="tecla">' + (heno.some(({ f }) => !f.hidden) ? 'Shift + Enter' : 'Enter') + '</span>';
    web.querySelector('b').textContent = esDireccion(t) ? t : '«' + t + '»';
  }
  q.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const t = q.value.trim(); if (!t) return; e.preventDefault();
    const primero = filas.find((f) => !f.hidden && !f.closest('#siempre'));
    if (!e.shiftKey && !esDireccion(t) && primero) { $('.ir', primero).click(); return; }
    location.href = destino(t);
  });
  if (matchMedia('(pointer: fine)').matches) q.focus();
  q.addEventListener('input', filtrar);
  q.addEventListener('keydown', (e) => { if (e.key === 'Escape' && q.value) { q.value = ''; filtrar(); } });
  limpiar.addEventListener('click', () => { q.value = ''; filtrar(); q.focus(); });

  /* lo de siempre: lo que más abres en ESTE aparato */
  const LLAVE = 'mazi.central.usos';
  const usos = () => { try { return JSON.parse(leer(LLAVE, '{}')) || {}; } catch { return {}; } };
  for (const f of filas) $('.ir', f).addEventListener('click', () => { const u = usos(), h = $('.ir', f).getAttribute('href'); u[h] = (u[h] || 0) + 1; poner(LLAVE, JSON.stringify(u)); });
  const top = Object.entries(usos()).sort((a, b) => b[1] - a[1]).filter(([, n]) => n >= 2).slice(0, 4);
  const caja = $('#filas-siempre'), sec = $('#siempre');
  for (const [href] of top) {
    const o = filas.find((f) => $('.ir', f).getAttribute('href') === href); if (!o) continue;
    const c = o.cloneNode(true); c.classList.remove('destacada', 'abierta'); c.removeAttribute('data-desde');
    $('.detalle', c)?.remove(); $('.pedir', c)?.remove(); $('.ir', c).removeAttribute('id'); caja.append(c);
  }
  if (caja.children.length) { sec.hidden = false; sec.dataset.lleno = '1'; }

  /* La Sala: entra a la última sala en la que estuviste */
  try { const s = JSON.parse(leer('sala', 'null')); const a = document.getElementById('irALaSala'); if (s?.codigo && a) a.href = 'sala/?sala=' + encodeURIComponent(s.codigo); } catch { /* nada */ }
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(RAIZ, 'index.html'), html);
console.log(`index.html · ${total} proyectos · ${proyectos.filter((p) => p.img).length} con logo propio, ${proyectos.filter((p) => !p.img).length} con logo compuesto`);
