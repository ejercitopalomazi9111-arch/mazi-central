/* TINTERO · la app
   Inicio (tu letra y tus apuntes) → editor (la hoja en vivo, tocar para cambiar, arrastrar para mover, una
   fila de herramientas abajo) → PDF (carta o libreta, normal o alta, tinta de pluma o para calcar).
   Todo se guarda en el teléfono (IndexedDB); la letra no sale de él. */
import * as M from './motor.js';
import * as Mesa from './mesa.js';
import { icono } from './iconos.js';

const $ = (id) => document.getElementById(id);
const h = (tag, props = {}, ...hijos) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(e.dataset, v); else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of hijos.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
};
const ico = (n) => { const t = document.createElement('template'); t.innerHTML = icono(n); return t.content.firstElementChild; };
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const hoy = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`; };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
document.querySelectorAll('[data-ico]').forEach((b) => b.prepend(ico(b.dataset.ico)));

/* ── guardado ───────────────────────────────────────────────────────────────────────────────────── */
const DB = (() => {
  let p;
  const abrir = () => p || (p = new Promise((ok, mal) => {
    const r = indexedDB.open('tintero', 2);
    r.onupgradeneeded = () => { const d = r.result, hay = [...d.objectStoreNames];
      if (!hay.includes('apuntes')) d.createObjectStore('apuntes', { keyPath: 'id' }); if (!hay.includes('kv')) d.createObjectStore('kv');
      if (!hay.includes('imagenes')) d.createObjectStore('imagenes'); };     // v2: las fotos pegadas, aparte del apunte (el deshacer no las copia)
    r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
  }));
  const tx = async (st, modo, f) => { const db = await abrir(); return new Promise((ok, mal) => { const t = db.transaction(st, modo), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = () => mal(t.error); }); };
  return { todos: () => tx('apuntes', 'readonly', (s) => s.getAll()), pon: (a) => tx('apuntes', 'readwrite', (s) => s.put(a)), quita: (id) => tx('apuntes', 'readwrite', (s) => s.delete(id)),
    img: (k) => tx('imagenes', 'readonly', (s) => s.get(k)), ponImg: (k, v) => tx('imagenes', 'readwrite', (s) => s.put(v, k)), quitaImg: (k) => tx('imagenes', 'readwrite', (s) => s.delete(k)),
    clavesImg: () => tx('imagenes', 'readonly', (s) => s.getAllKeys()),
    lee: (k) => tx('kv', 'readonly', (s) => s.get(k)), guarda: (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k)), borra: (k) => tx('kv', 'readwrite', (s) => s.delete(k)) };
})();
const AJ_FABRICA = { nombre: '', tinta: 'azul', columnas: 35, renglones: 46, cuadro_mm: 5, carta: true, calidad: 'alta', imperfeccion: 1, pluma: true, calcar: false, cuadricula: true, encabezado: true,
  horizontal: false, llenar: false, margen_mm: 10, color: 'blanco' };
let AJ = { ...AJ_FABRICA };
try { AJ = { ...AJ_FABRICA, ...JSON.parse(localStorage.getItem('tintero-ajustes') || '{}') }; } catch { /* sin almacenamiento */ }
AJ.tam ??= AJ.carta === false ? 'libreta' : 'carta'; AJ.papel ??= AJ.cuadricula === false ? 'liso' : 'cuadro';   // los ajustes de antes
const guardarAjustes = () => { try { localStorage.setItem('tintero-ajustes', JSON.stringify(AJ)); } catch { /* nada */ } };

const E = { letra: null, apuntes: [], ed: null, perfiles: [] };

/* ── las letras (varias: la tuya, la de Sandra, las que vengan) ─────────────────────────────────────
   Cada perfil se guarda en el teléfono; uno es el de fábrica para lo nuevo y cada apunte recuerda con cuál
   se escribió. Lo de antes (un solo «perfil») se muda solo a la lista. */
E.letras = [];                 // [{ id, nombre, perfil }]
E.cargadas = new Map();        // id → letra lista para escribir
E.activa = null;
async function cargada(id) {
  if (!E.cargadas.has(id)) { const l = E.letras.find((x) => x.id === id); if (!l) return null; E.cargadas.set(id, await M.cargarLetra(l.perfil)); }
  return E.cargadas.get(id);
}
const LE = () => letraDe(E.ed?.apunte);   // la letra del apunte que se edita
const letraDe = (a) => (a && a.letra && E.cargadas.get(a.letra)) || E.letra;
async function prepararLetra() {
  try {
    E.letras = (await DB.lee('letras')) || [];
    const viejo = await DB.lee('perfil');
    if (viejo) { const P = viejo.profile || viejo; E.letras.push({ id: nuevoId(), nombre: P.name || 'Mi letra', perfil: viejo }); await DB.guarda('letras', E.letras); await DB.borra('perfil'); }
    E.activa = (await DB.lee('letra')) || E.letras[0]?.id || null;
  } catch { /* sin IndexedDB */ }
  for (const l of E.letras) { try { await cargada(l.id); } catch { /* perfil dañado */ } }
  E.letra = (E.activa && E.cargadas.get(E.activa)) || await M.letraDeMuestra();
  pintarTarjetaLetra();
}
function muestraLetra(cv, texto, cap, letra = E.letra) {
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
  const m = new M.Mano(letra, cap, { imp: AJ.imperfeccion }), lineas = texto.split('\n');
  lineas.forEach((l, i) => m.escribir(x, cap * .6, cap * 1.6 + i * cap * 2.2, l, M.TINTAS[AJ.tinta] || M.TINTAS.azul));
}
const filasLetra = new Map();  // id → fila de «Letras» (se crea una vez: cero parpadeo)
function pintarTarjetaLetra() {
  $('letra-nombre').textContent = E.letra.propia ? E.letra.nombre : 'Letra de muestra';
  $('letra-estado').textContent = E.letra.propia ? (E.letras.length > 1 ? `${E.letras.length} letras guardadas` : `${E.letra.G.size} letras`) : 'Carga la tuya';
  muestraLetra($('letra-muestra'), 'Así escribo yo, sin cansarme.', 48);
  muestraLetra($('letra-grande'), 'Hola, ésta es mi letra.\nÁÉÍÓÚ ñ ¿? 0123456789', 60);
  $('letra-info').textContent = E.letra.propia ? `${E.letra.nombre} · ${E.letra.G.size} letras` : 'Ahorita es una letra de muestra.';
  $('letra-info').className = 'estado' + (E.letra.propia ? ' bien' : '');
  const L = $('letras');
  for (const [id, el] of filasLetra) if (!E.letras.find((l) => l.id === id)) { el.remove(); filasLetra.delete(id); }
  E.letras.forEach((l, i) => {
    let el = filasLetra.get(l.id);
    if (!el) {
      el = h('button', { class: 'letra-fila', dataset: { id: l.id }, onclick: () => activar(l.id) }, h('canvas', { width: 520, height: 90, 'aria-hidden': 'true' }), h('span', {}, h('b'), h('small')));
      filasLetra.set(l.id, el);
      const lt = E.cargadas.get(l.id); if (lt) muestraLetra(el.querySelector('canvas'), l.nombre.replace(/^Letra de /, ''), 34, lt);
    }
    if (L.children[i] !== el) L.insertBefore(el, L.children[i] || null);
    el.querySelector('b').textContent = l.nombre;
    el.querySelector('small').textContent = l.id === E.activa ? 'La que se usa' : 'Tocar para usarla';
    el.setAttribute('aria-pressed', String(l.id === E.activa));
  });
  $('letras').hidden = !E.letras.length;
  /* en el inicio: un toque para cambiar de letra (sale con dos o más) */
  const K = $('cambio-letra'); K.hidden = E.letras.length < 2;
  for (const [id, el] of chipsInicio) if (!E.letras.find((l) => l.id === id)) { el.remove(); chipsInicio.delete(id); }
  E.letras.forEach((l, i) => {
    let el = chipsInicio.get(l.id);
    if (!el) { el = h('button', { class: 'chip', onclick: () => activar(l.id) }, l.nombre.replace(/^Letra de /, '')); chipsInicio.set(l.id, el); }
    if (K.children[i] !== el) K.insertBefore(el, K.children[i] || null);
    el.setAttribute('aria-pressed', String(l.id === E.activa));
  });
}
const chipsInicio = new Map();
/* en el editor: con qué letra va ESTE apunte (sale sólo si hay más de una) */
const chipsLetra = new Map();
function pintarLetraApunte() {
  const C = $('letra-apunte'), a = E.ed?.apunte; if (!C) return;
  C.hidden = !a || E.letras.length < 2;
  if (C.hidden) return;
  const actual = a.letra && E.cargadas.has(a.letra) ? a.letra : E.activa;
  for (const [id, el] of chipsLetra) if (!E.letras.find((l) => l.id === id)) { el.remove(); chipsLetra.delete(id); }
  E.letras.forEach((l, i) => {
    let el = chipsLetra.get(l.id);
    if (!el) { el = h('button', { class: 'chip', onclick: () => { foto(); E.ed.apunte.letra = l.id; reacomodar(E.ed.apunte); pintarLetraApunte(); cambio(); } }, l.nombre.replace(/^Letra de /, '')); chipsLetra.set(l.id, el); }
    if (C.children[i] !== el) C.insertBefore(el, C.children[i] || null);
    el.setAttribute('aria-pressed', String(l.id === actual));
  });
}
async function activar(id) {
  const lt = await cargada(id); if (!lt) return;
  E.activa = id; E.letra = lt; try { await DB.guarda('letra', id); } catch { /* nada */ }
  pintarTarjetaLetra(); pintarLista(true); pintarLetraApunte();
}
async function agregarLetra(perfil, activarla = true) {
  const P = perfil.profile || perfil;
  if (!P.glyphs) throw new Error('Ese archivo no es un perfil de letra.');
  const lt = await M.cargarLetra(perfil), nombre = P.name || 'Mi letra';
  const igual = E.letras.find((l) => l.nombre === nombre);     // el mismo perfil otra vez: se reemplaza, no se duplica
  const id = igual ? igual.id : nuevoId();
  if (igual) igual.perfil = perfil; else E.letras.push({ id, nombre, perfil });
  E.cargadas.set(id, lt); await DB.guarda('letras', E.letras);
  filasLetra.get(id)?.remove(); filasLetra.delete(id);
  if (activarla || !E.activa) await activar(id); else { pintarTarjetaLetra(); pintarLetraApunte(); }
}

/* ── las letras de la casa ─────────────────────────────────────────────────────────────────────────
   `letra/casa.bin` trae las letras de la casa (Carlos, Sandra…) cifradas: el repo es público y sin la
   clave son puro ruido. Se abren una vez con la clave y se guardan en el teléfono; la clave también se
   queda en el teléfono para que, si el archivo cambia (una letra corregida), se ponga al día solo.
   Formato: "TNT1" · sal 16 · iv 12 · AES-GCM( gzip(JSON {version, letras}) ), clave por PBKDF2 600k. */
async function abrirCasa(clave) {
  const r = await fetch('letra/casa.bin', { cache: 'no-cache' }); if (!r.ok) throw new Error('Sin internet: inténtalo con señal.');
  const d = new Uint8Array(await r.arrayBuffer());
  if (new TextDecoder().decode(d.slice(0, 4)) !== 'TNT1') throw new Error('Archivo dañado.');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.trim()), 'PBKDF2', false, ['deriveKey']);
  const llave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: d.slice(4, 20), iterations: 600000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let gz; try { gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(20, 32) }, llave, d.slice(32)); } catch { throw new Error('Clave incorrecta.'); }
  const txt = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return JSON.parse(txt);
}
async function ponerCasa(clave, callado = false) {
  const c = await abrirCasa(clave), antes = await DB.lee('casa').catch(() => null);
  if (callado && antes?.version === c.version) return;
  const nueva = !E.letras.length;
  for (const p of c.letras) await agregarLetra(p, false);
  if (nueva && E.letras[0]) await activar(E.letras[0].id);
  await DB.guarda('casa', { clave: clave.trim(), version: c.version });
  pintarCasa(true);
}
function pintarCasa(abierta) { $('casa').hidden = abierta; }
$('casa').onsubmit = async (ev) => {
  ev.preventDefault(); const b = $('b-casa'), i = $('casa-clave'), m = $('casa-msg');
  b.disabled = true; m.textContent = 'Abriendo…'; m.className = 'estado';
  try { await ponerCasa(i.value); i.value = ''; m.textContent = ''; }
  catch (e) { m.textContent = e.message || 'No se pudo abrir.'; m.className = 'estado mal'; }
  finally { b.disabled = false; }
};
async function revisarCasa() {
  let g = null; try { g = await DB.lee('casa'); } catch { /* nada */ }
  pintarCasa(!!g); if (!g || !navigator.onLine) return;
  try { await ponerCasa(g.clave, true); } catch { /* sin red o archivo nuevo con otra clave: se queda lo guardado */ }
}
$('b-cargar').onclick = () => $('f-letra').click();
$('f-letra').onchange = async (ev) => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try { await agregarLetra(JSON.parse(await f.text())); }
  catch (e) { $('letra-info').textContent = e.message || 'No se pudo leer.'; $('letra-info').className = 'estado mal'; }
};
$('b-quitar').onclick = async (ev) => {
  const b = ev.currentTarget; if (!E.activa) return;
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.lastChild.textContent = '¿Seguro?'; setTimeout(() => { delete b.dataset.seguro; b.lastChild.textContent = 'Quitar'; }, 2500); return; }
  delete b.dataset.seguro; b.lastChild.textContent = 'Quitar';
  E.letras = E.letras.filter((l) => l.id !== E.activa); E.cargadas.delete(E.activa);
  await DB.guarda('letras', E.letras);
  E.activa = E.letras[0]?.id || null; await DB.guarda('letra', E.activa);
  E.letra = (E.activa && E.cargadas.get(E.activa)) || await M.letraDeMuestra();
  pintarTarjetaLetra(); pintarLista(true);
};

/* ── vistas ─────────────────────────────────────────────────────────────────────────────────────── */
const VISTAS = ['inicio', 'editor', 'letra', 'ajustes'];
function ir(v) { location.hash = v; }
function mostrar() {
  const [v, id] = location.hash.slice(1).split('/');
  const vista = VISTAS.includes(v) ? v : 'inicio';
  if (vista === 'editor' && (!E.ed || E.ed.apunte.id !== id)) { const a = E.apuntes.find((x) => x.id === id); if (!a) return ir('inicio'); abrirEditor(a); }
  if (vista !== 'editor' && E.ed) cerrarEditor();
  VISTAS.forEach((n) => $('v-' + n).classList.toggle('activa', n === vista));
  $('herramientas').hidden = vista !== 'editor';
  if (vista === 'editor') requestAnimationFrame(() => pintarHoja(true));
  window.scrollTo(0, 0);
}
addEventListener('hashchange', mostrar);
document.querySelectorAll('[data-volver]').forEach((b) => (b.onclick = () => ir('inicio')));
$('b-ajustes').onclick = () => ir('ajustes'); $('b-letra').onclick = () => ir('letra');

/* ── inicio: mis apuntes ────────────────────────────────────────────────────────────────────────── */
const pintados = new Map();      // id → tarjeta (no se rehace la lista: cero parpadeo)
function pintarLista(rehacerMinis = false) {
  const L = $('lista'), orden = [...E.apuntes].sort((a, b) => b.editado - a.editado);
  $('vacio').hidden = orden.length > 0;
  for (const [id, el] of pintados) if (!orden.find((a) => a.id === id)) { el.remove(); pintados.delete(id); }
  orden.forEach((a, i) => {
    let el = pintados.get(a.id);
    if (!el) {
      el = h('button', { class: 'apunte', onclick: () => ir('editor/' + a.id) }, h('img', { alt: '', width: 156, height: 224 }), h('b'), h('small'));
      el.style.animationDelay = Math.min(i, 8) * 45 + 'ms'; pintados.set(a.id, el);
    }
    if (L.children[i] !== el) L.insertBefore(el, L.children[i] || null);
    el.querySelector('b').textContent = a.titulo || 'Sin título';
    el.querySelector('small').textContent = `${a.paginas.length} ${a.paginas.length === 1 ? 'hoja' : 'hojas'}`;
    const img = el.querySelector('img');
    if ((rehacerMinis || !a.mini) && E.letra) {
      if (imagenesListas(a)) a.mini = miniatura(a);
      else cargarImagenes(a).then(() => { a.mini = miniatura(a); img.src = a.mini; });   // con fotos: primero se cargan
    }
    if (a.mini && img.getAttribute('src') !== a.mini) img.src = a.mini;
  });
}
function miniatura(a) {
  const cfg = cfgHoja(8, {}, a), g = M.geometria(cfg), c = document.createElement('canvas'); c.width = g.W; c.height = g.H;
  try { M.dibujarHoja(c.getContext('2d'), a.paginas[0] || { bloques: [], dibujos: [] }, cfg, letraDe(a), 1); } catch { /* hoja rara */ }
  return c.toDataURL('image/jpeg', .7);
}
async function cargarApuntes() { try { E.apuntes = (await DB.todos()) || []; } catch { E.apuntes = []; } pintarLista(); }
function apunteNuevo(titulo = 'Apunte', paginas = null) {
  const a = { id: nuevoId(), titulo, paginas: paginas || [{ fecha: hoy(), bloques: [], dibujos: [] }], creado: Date.now(), editado: Date.now(), letra: E.activa };
  E.apuntes.push(a); DB.pon(a); return a;
}
$('b-nuevo').onclick = () => { const a = apunteNuevo('Apunte nuevo'); a.paginas[0].bloques.push({ x: 1, y: 0, w: 33, texto: 'Título', grande: 1.5, color: 'azul', subraya: 'azul' }); ir('editor/' + a.id); };
$('b-abrir').onclick = () => $('f-abrir').click();
$('f-abrir').onchange = async (ev) => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if ((d.profile || d).glyphs) { await agregarLetra(d); return; }
    const paginas = (d.paginas || d.apunte?.paginas || []).map((p) => ({ fecha: p.fecha || '', bloques: p.bloques || [], dibujos: (p.dibujos || []).filter((x) => x.tipo) }));
    if (!paginas.length) throw 0;
    const a = apunteNuevo(d.apunte?.titulo || f.name.replace(/\.json$/i, ''), paginas); ir('editor/' + a.id);
  } catch { $('letra-estado').textContent = 'Ese archivo no se pudo abrir.'; }
};

/* ── pegar texto → apuntes acomodados solos ─────────────────────────────────────────────────────── */
$('b-pegar').onclick = () => {
  const ti = h('input', { type: 'text', id: 'p-titulo', placeholder: 'Título' }), tx = h('textarea', { id: 'p-texto', rows: 9, placeholder: 'Pega aquí tu texto.\n# Título\n- punto de una lista' });
  const est = h('p', { class: 'estado' }), arch = h('input', { type: 'file', accept: '.txt,.md,.pdf,.docx,text/plain,application/pdf', hidden: true, onchange: async () => {
    const f = arch.files[0]; arch.value = ''; if (!f) return; est.textContent = 'Leyendo…'; est.className = 'estado';
    try { tx.value = await textoDeArchivo(f); if (!ti.value.trim()) ti.value = f.name.replace(/\.[^.]+$/, ''); est.textContent = ''; }
    catch (e) { est.textContent = 'No se pudo leer: ' + (e.message || e); est.className = 'estado mal'; }
  } });
  abrirSheet('Pegar texto', [h('label', { class: 'campo' }, h('span', {}, 'Título'), ti), h('label', { class: 'campo' }, h('span', {}, 'Texto'), tx),
    arch, boton('Archivo', 'file-up', () => arch.click(), 'suave'), est,
    h('p', { class: 'nota' }, '# título · ## subtítulo · - lista · 1. lista numerada · **negrita** · ==marcatextos==. Un renglón corto que acaba en «?» o «:» sale de subtítulo. Cómo se ve cada cosa, en Estilo.')],
  [boton('Armar', 'sparkles', () => { if (!tx.value.trim()) return tx.focus(); const a = armarDesdeTexto(ti.value.trim() || 'Apunte', tx.value); cerrarSheet(); ir('editor/' + a.id); })]);
  setTimeout(() => tx.focus(), 300);
};
/* ── importar: texto de un .txt, .pdf o .docx, ya con # para títulos y - para listas ─────────────── */
async function textoDeArchivo(f) {
  const n = f.name.toLowerCase();
  if (n.endsWith('.pdf') || f.type === 'application/pdf') return textoDePdf(await f.arrayBuffer());
  if (n.endsWith('.docx')) return textoDeDocx(await f.arrayBuffer());
  return (await f.text()).replace(/\r/g, '');
}
async function textoDePdf(buf) {
  const pdfjs = await cargarPdfjs(), doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise, lineas = [];
  for (let k = 1; k <= doc.numPages; k++) {
    const items = (await (await doc.getPage(k)).getTextContent()).items.filter((it) => it.str !== undefined);
    let act = null;
    for (const it of items) {
      const y = it.transform[5], tam = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10;
      if (act && Math.abs(act.y - y) < tam * .5) { act.t += (act.t.endsWith(' ') || it.str.startsWith(' ') ? '' : ' ') + it.str; act.tam = Math.max(act.tam, tam); }
      else { act = { y, t: it.str, tam, pag: k }; lineas.push(act); }
      if (it.hasEOL) act = null;
    }
  }
  const normal = lineas.map((l) => l.tam).sort((a, b) => a - b)[Math.floor(lineas.length / 2)] || 10, out = [];
  lineas.forEach((l, i) => {
    const t = l.t.replace(/\s+/g, ' ').trim(); if (!t) return;
    const ant = lineas[i - 1], hueco = ant && ant.pag === l.pag ? ant.y - l.y : 0;
    if (hueco > l.tam * 1.9) out.push('');
    if (l.tam > normal * 1.45 && t.length < 90) out.push('', '# ' + t);
    else if (l.tam > normal * 1.15 && t.length < 90) out.push('', '## ' + t);
    else if (/^[•●▪◦‣\-–]\s*/.test(t)) out.push('- ' + t.replace(/^[•●▪◦‣\-–]\s*/, ''));
    else out.push(t);
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
/* un .docx es un zip: se lee su directorio, se descomprime word/document.xml y se recorren sus párrafos */
async function leerZip(buf, nombre) {
  const v = new DataView(buf), u8 = new Uint8Array(buf); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('no es un .docx');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const metodo = v.getUint16(p + 10, true), comp = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const nom = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln));
    if (nom === nombre) {
      const ini = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), datos = u8.subarray(ini, ini + comp);
      if (metodo === 0) return new TextDecoder().decode(datos);
      return await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    p += 46 + ln + le + lc;
  }
  throw new Error('no trae ' + nombre);
}
async function textoDeDocx(buf) {
  const xml = new DOMParser().parseFromString(await leerZip(buf, 'word/document.xml'), 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', out = [];
  for (const p of xml.getElementsByTagNameNS(W, 'p')) {
    let t = ''; for (const r of p.getElementsByTagNameNS(W, '*')) { if (r.localName === 't') t += r.textContent; else if (r.localName === 'tab') t += ' '; else if (r.localName === 'br') t += ' '; }
    t = t.replace(/\s+/g, ' ').trim();
    const estilo = p.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttributeNS(W, 'val') || '', lista = p.getElementsByTagNameNS(W, 'numPr').length > 0;
    if (!t) { out.push(''); continue; }
    if (/^(title|t[ií]tulo$|heading1|ttulo1|t[ií]tulo1)/i.test(estilo)) out.push('', '# ' + t);
    else if (/^(heading|ttulo|t[ií]tulo|subtitle|subt)/i.test(estilo)) out.push('', '## ' + t);
    else if (lista) out.push('- ' + t);
    else out.push(t, '');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
let armando = null;              // el estilo mientras se arma un apunte que todavía no existe
/* Acomoda bloques uno tras otro en las hojas que hagan falta; un párrafo que no cabe se parte. Sirve para armar
   un apunte pegado y para volver a acomodarlo cuando cambia la pluma o el estilo (la letra crece y no se enciman). */
function paginar(bloques, est, pen, a = null) {
  const g = hojaG(a), filas = g.filas - 1, ray = rayasDe(a), paginas = [{ fecha: hoy(), bloques: [], dibujos: [] }]; let y = 0;
  const caja = (b) => M.cajaBloque(LE(), b, est, pen, ray), asienta = () => { if (ray) y = Math.ceil(y / ray - .001) * ray; };
  const ajusta = (b) => (b && (b.lleno || (b.x === 1 && b.w === 33)) ? { ...b, lleno: 1, w: g.cols - 2 } : b);     // los armados ocupan el ancho de la hoja
  for (let i = 0; i < bloques.length; i++) {
    const b = ajusta(bloques[i]);
    asienta();
    const cj = caja(b), partible = b.rol === 'parrafo' && String(b.texto).includes(' ');
    /* un título o subtítulo nunca se queda solo al pie: si lo que sigue no alcanza a empezar (dos renglones de
       párrafo, o la lista entera), se va con él a la hoja siguiente */
    const sig = ajusta(bloques[i + 1]);
    if (y > 0 && sig && (b.rol === 'titulo' || b.rol === 'sub')) {
      const cs = caja(sig), parte = sig.rol === 'parrafo' && String(sig.texto).includes(' ');
      const minimo = parte ? Math.min(cs.h, 2 * (caja({ ...sig, texto: 'a' }).h - .4) + .4) : cs.h;
      if (minimo <= filas && y + cj.h + .6 + minimo > filas) { paginas.push({ fecha: hoy(), bloques: [], dibujos: [] }); y = 0; }
    }
    if (y + cj.h > filas && y > 0 && !(partible && filas - y >= 4)) { paginas.push({ fecha: hoy(), bloques: [], dibujos: [] }); y = 0; }
    if (y + cj.h > filas && partible) {
      const pal = b.texto.split(' '); let ini = 0;
      while (ini < pal.length) {
        let fin = ini + 1;
        while (fin < pal.length && caja({ ...b, texto: pal.slice(ini, fin + 1).join(' ') }).h <= filas - y) fin++;
        const parte = { ...b, texto: pal.slice(ini, fin).join(' '), y }; if (ini) parte.sangria = 0;
        paginas[paginas.length - 1].bloques.push(parte); y += caja(parte).h + .6; asienta(); ini = fin;
        if (ini < pal.length) { paginas.push({ fecha: hoy(), bloques: [], dibujos: [] }); y = 0; }
      }
      continue;
    }
    paginas[paginas.length - 1].bloques.push({ ...b, y }); y += cj.h + .6;
  }
  return paginas;
}
function reacomodar(a) {
  if (!a?.armado) return;
  const viejas = a.paginas, bloques = viejas.flatMap((p) => [...p.bloques].sort((u, v) => u.y - v.y));
  // los párrafos que se partieron entre hojas se vuelven a juntar antes de acomodar
  const juntos = [];
  for (const b of bloques) { const u = juntos[juntos.length - 1]; if (u && b.parte && u.parte === b.parte) u.texto += ' ' + b.texto; else juntos.push({ ...b }); }
  const nuevas = paginar(juntos, EST(a), plumaDe(a), a), esquina = hojaG(a).cols - 1.4;
  const bolita = (k) => ({ tipo: 'bolita', x: esquina, y: .8, r: .45, esquina: 1, color: ['morado', 'rosa', 'naranja', 'turquesa'][k % 4] });
  nuevas.forEach((p, k) => {
    p.fecha = viejas[k]?.fecha ?? viejas[0]?.fecha ?? hoy();
    p.dibujos = (viejas[k]?.dibujos ?? [bolita(k)]).map((d) => (d.esquina || (d.tipo === 'bolita' && d.x === 33.6 && d.y === .8) ? { ...d, esquina: 1, x: esquina } : d));
  });
  a.paginas = nuevas; if (E.ed) { E.ed.pagina = Math.min(E.ed.pagina, nuevas.length - 1); pintarPaginas(); }
}
function armarDesdeTexto(titulo, texto) {
  armando = { ...M.ESTILO };
  const bloques = [{ x: 1, w: 33, texto: titulo, rol: 'titulo' }];
  const grupos = []; let lista = null;
  for (const l of texto.replace(/\r/g, '').split('\n')) {
    const t = l.trim();
    if (!t) { lista = null; grupos.push(null); continue; }
    const num = /^\d+[.)]\s+/.test(t);
    if (/^[-•*]\s+/.test(t) || num) {
      const marca = num ? 'numero' : null;
      if (!lista || lista.marca !== marca) { lista = { items: [], marca }; grupos.push({ lista }); }
      lista.items.push(t.replace(/^([-•*]|\d+[.)])\s+/, '')); continue;
    }
    lista = null;
    if (/^##\s*/.test(t)) grupos.push({ sub: t.replace(/^##+\s*/, '') });
    else if (/^#\s*/.test(t)) grupos.push({ titulo: t.replace(/^#\s*/, '') });
    else if (t.length <= 48 && /[?:]$/.test(t) && t.split(' ').length <= 7) grupos.push({ sub: t.replace(/:$/, '') });
    else { const ult = grupos[grupos.length - 1]; if (ult && ult.par != null) ult.par += ' ' + t; else grupos.push({ par: t }); }
  }
  let n = 0;
  for (const g of grupos.filter(Boolean)) {
    if (g.titulo) bloques.push({ x: 1, w: 33, texto: g.titulo, rol: 'sub', grande: 1.45 });
    else if (g.sub) bloques.push({ x: 1, w: 33, texto: g.sub, rol: 'sub' });
    else if (g.lista) bloques.push({ x: 1, w: 33, texto: g.lista.items.join('\n'), rol: 'lista', ...(g.lista.marca ? { marca: g.lista.marca } : {}) });
    else bloques.push({ x: 1, w: 33, texto: g.par, rol: 'parrafo', parte: 'p' + n++ });
  }
  const paginas = paginar(bloques, armando, plumaDe(null)), esquina = hojaG(null).cols - 1.4;
  paginas.forEach((p, i) => p.dibujos.push({ tipo: 'bolita', x: esquina, y: .8, r: .45, esquina: 1, color: ['morado', 'rosa', 'naranja', 'turquesa'][i % 4] }));
  armando = null;
  const a = apunteNuevo(titulo, paginas); a.estilo = { roles: {}, humano: {} }; a.armado = true; return a;
}

/* ── ajustes ────────────────────────────────────────────────────────────────────────────────────── */
function pintarAjustes() {
  $('a-nombre').value = AJ.nombre; $('a-cols').value = AJ.columnas; $('a-rows').value = AJ.renglones; $('a-mm').value = AJ.cuadro_mm;
  const t = $('a-tinta'); t.replaceChildren(...Object.keys(M.TINTAS).map((n) => chipColor(n, M.TINTAS[n], AJ.tinta === n, () => { AJ.tinta = n; guardarAjustes(); pintarAjustes(); pintarTarjetaLetra(); })));
}
$('a-nombre').oninput = (e) => { AJ.nombre = e.target.value; guardarAjustes(); };
[['a-cols', 'columnas'], ['a-rows', 'renglones'], ['a-mm', 'cuadro_mm']].forEach(([id, k]) => ($(id).onchange = (e) => { const v = +e.target.value; if (v > 0) { AJ[k] = v; guardarAjustes(); } }));

/* ══ EDITOR ═════════════════════════════════════════════════════════════════════════════════════ */
/* La pluma del apunte: la de su letra si el perfil dice cuáles usa (Sandra: 0.5 y 0.7), si no el grosor natural de la foto. */
function plumaDe(a) { const l = letraDe(a); return a?.pen || { tipo: l?.tipoPluma || 'gel', mm: l?.plumas?.[0] ?? null }; }
const EST = (a = E.ed?.apunte) => a?.estilo?.roles || null;
const cfgApunte = (a) => (a ? { pen: plumaDe(a), estilo: EST(a), humano: a.estilo?.humano || null, tinta: a.tinta || AJ.tinta, semilla: a.semilla || 0 } : {});
const cfgHoja = (C, extra = {}, a = E.ed?.apunte) => ({ C, nombre: AJ.nombre, tinta: AJ.tinta, imperfeccion: AJ.imperfeccion, tam: AJ.tam, horizontal: AJ.horizontal, llenar: AJ.llenar, margen_mm: AJ.margen_mm,
  columnas: AJ.columnas, renglones: AJ.renglones, cuadro_mm: AJ.cuadro_mm, papel: a?.papel || AJ.papel, color: a?.color || AJ.color, encabezado: AJ.encabezado, adornos: true, imagenes: IMG, ...cfgApunte(a), ...extra });
/* la hoja en cuadros (cuántas columnas y renglones caben) y la distancia entre rayas si el papel es de renglones */
const hojaG = (a = E.ed?.apunte) => M.geometria(cfgHoja(40, {}, a));
const rayasDe = (a = E.ed?.apunte) => (M.conRayas(a?.papel || AJ.papel) ? letraDe(a)?.renglon || 2 : 0);
function abrirEditor(a) {
  E.ed = { apunte: a, pagina: 0, historial: [], futuro: [], tieneDrag: null };
  $('titulo').value = a.titulo; pintarPaginas(); pintarElementos(); pintarLetraApunte(); botonesHistoria();
  if (!imagenesListas(a)) cargarImagenes(a).then(() => { if (E.ed?.apunte === a) pintarHoja(); });
}
function cerrarEditor() {
  const a = E.ed.apunte; a.mini = miniatura(a); a.editado = Date.now(); DB.pon(a); E.ed = null; pintarLista(); limpiarImagenes();
}
let tGuardar;
function guardar() { const a = E.ed?.apunte; if (!a) return; a.editado = Date.now(); clearTimeout(tGuardar); tGuardar = setTimeout(() => DB.pon(a), 400); }
/* deshacer y rehacer: cada foto guarda las hojas y lo que pinta el apunte entero (papel, pluma, estilo, versión) */
const CAMPOS_FOTO = ['paginas', 'papel', 'color', 'pen', 'tinta', 'estilo', 'semilla', 'perfil'];
const instantanea = (a) => JSON.stringify(Object.fromEntries(CAMPOS_FOTO.map((k) => [k, a[k] ?? null])));
const restaura = (a, txt) => { const o = JSON.parse(txt); for (const k of CAMPOS_FOTO) { if (o[k] == null) delete a[k]; else a[k] = o[k]; } };
function foto() { const ed = E.ed; ed.historial.push(instantanea(ed.apunte)); if (ed.historial.length > 60) ed.historial.shift(); ed.futuro = []; botonesHistoria(); }
function botonesHistoria() { if (!E.ed) return; $('b-deshacer').disabled = !E.ed.historial.length; $('b-rehacer').disabled = !E.ed.futuro.length; }
function viaje(de, a) {
  const ed = E.ed; if (!ed?.[de].length) return;
  const t = ed[de].pop(); ed[a].push(instantanea(ed.apunte)); restaura(ed.apunte, t);
  ed.pagina = Math.min(ed.pagina, ed.apunte.paginas.length - 1); botonesHistoria(); cambio(); pintarPaginas();
}
$('b-deshacer').onclick = () => viaje('historial', 'futuro');
$('b-rehacer').onclick = () => viaje('futuro', 'historial');
$('titulo').oninput = (e) => { E.ed.apunte.titulo = e.target.value; guardar(); };
$('b-volver').onclick = () => ir('inicio');
const pag = () => E.ed.apunte.paginas[E.ed.pagina];

function pintarPaginas() {
  const P = $('paginas'), n = E.ed.apunte.paginas.length, hay = [...P.querySelectorAll('[data-p]')];
  hay.slice(n).forEach((b) => b.remove());
  for (let i = 0; i < n; i++) {
    let b = hay[i];
    if (!b) { b = h('button', { class: 'chip', role: 'tab', dataset: { p: i }, onclick: () => { if (E.ed.pagina === +b.dataset.p) return hojaDeHoja(); E.ed.pagina = +b.dataset.p; pintarPaginas(); pintarElementos(); pintarHoja(); } }, String(i + 1)); P.insertBefore(b, P.querySelector('.mas')); }
    b.setAttribute('aria-pressed', String(i === E.ed.pagina)); b.setAttribute('aria-label', 'Hoja ' + (i + 1));
  }
  if (!P.querySelector('.mas')) P.append(h('button', { class: 'chip mas', 'aria-label': 'Otra hoja', onclick: () => { foto(); E.ed.apunte.paginas.push({ fecha: hoy(), bloques: [], dibujos: [] }); E.ed.pagina = E.ed.apunte.paginas.length - 1; pintarPaginas(); cambio(); } }, ico('plus')));
}

/* Tocar la hoja que ya está elegida abre lo que se le puede hacer: duplicarla, moverla o borrarla. */
function hojaDeHoja() {
  const ed = E.ed, a = ed.apunte, n = a.paginas.length, i = ed.pagina;
  const ir_ = (k) => { ed.pagina = k; pintarPaginas(); pintarElementos(); cambio(); };
  const mueve = (d) => { const j = i + d; if (j < 0 || j >= n) return; foto(); const [x] = a.paginas.splice(i, 1); a.paginas.splice(j, 0, x); cerrarSheet(); ir_(j); };
  const borrar = boton('Borrar', 'trash', (ev) => {
    if (n < 2) return;
    const b = ev.currentTarget; if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.lastChild.textContent = '¿Seguro?'; return; }
    foto(); a.paginas.splice(i, 1); cerrarSheet(); ir_(Math.min(i, a.paginas.length - 1));
  }, 'suave peligro');
  borrar.disabled = n < 2;
  abrirSheet('Hoja ' + (i + 1), [h('div', { class: 'acciones' },
    boton('Duplicar', 'copy', () => { foto(); a.paginas.splice(i + 1, 0, JSON.parse(JSON.stringify(a.paginas[i]))); cerrarSheet(); ir_(i + 1); }, 'suave'),
    Object.assign(boton('Antes', 'arrow-left', () => mueve(-1), 'suave'), { disabled: i === 0 }),
    Object.assign(boton('Después', 'arrow-right', () => mueve(1), 'suave'), { disabled: i === n - 1 }),
    borrar)], [boton('Listo', 'check', cerrarSheet, 'suave')]);
}

/* ── la hoja en vivo ──────────────────────────────────────────────────────────────────────────── */
let tPintar, ocupado = false, pendiente = false;
function cambio() { guardar(); pintarElementos(); clearTimeout(tPintar); tPintar = setTimeout(() => pintarHoja(), 90); }
function pintarHoja(forzar = false) {
  if (!E.ed || !LE()) return;
  if (ocupado) { pendiente = true; return; }
  ocupado = true;
  const cv = $('lienzo'), ancho = $('marco').clientWidth || 360, dpr = Math.min(2, devicePixelRatio || 1);
  const cols = hojaG().W / 40, C = Math.max(6, Math.round(ancho * dpr / cols)), cfg = cfgHoja(C), g = M.geometria(cfg);
  const fuera = M.lienzo(g.W, g.H), x = fuera.getContext('2d');
  try { M.dibujarHoja(x, pag(), cfg, LE(), E.ed.pagina + 1); } catch (e) { console.error(e); }
  if (cv.width !== g.W || cv.height !== g.H) { cv.width = g.W; cv.height = g.H; }
  cv.getContext('2d').drawImage(fuera, 0, 0);                    // se pinta ya hecha: nunca se ve en blanco
  E.ed.g = g; E.ed.escala = ancho / g.W;
  ocupado = false; if (pendiente) { pendiente = false; pintarHoja(); }
  if (E.ed.sel) marcarSel();
}
addEventListener('resize', () => { if (E.ed) { clearTimeout(tPintar); tPintar = setTimeout(() => pintarHoja(), 150); } });

/* qué hay en la hoja y dónde (en cuadros) */
function elementos() { const p = pag(); return [...(p.dibujos || []).map((d, i) => ({ lista: 'dibujos', i, el: d })), ...(p.bloques || []).map((b, i) => ({ lista: 'bloques', i, el: b }))]; }
function cajaDe({ lista, el }) {
  if (lista === 'bloques') { const c = M.cajaBloque(LE(), el, EST(), plumaDe(E.ed?.apunte), rayasDe()); return { x: el.x - .3, y: el.y, w: c.w + .5, h: c.h }; }
  switch (el.tipo) {
    case 'icono': case 'bolita': case 'adorno': { const r = el.tipo === 'icono' ? (el.tam || 1.6) / 2 : (el.r || .5) * 1.4; return { x: el.x - r, y: el.y - r, w: 2 * r, h: 2 * r }; }
    case 'ovalo': return { x: el.x - el.rx, y: el.y - (el.ry ?? el.rx), w: 2 * el.rx, h: 2 * (el.ry ?? el.rx) };
    case 'punto': return { x: el.x - .4, y: el.y - .4, w: .8, h: .8 };
    case 'mapa': return { x: el.x, y: el.y, w: el.w || 30, h: el.h || 14 };
    case 'grafica': return { x: el.x - .6, y: el.y - .8, w: (el.w || 10) + 1.4, h: (el.h || 8) + 1.8 };
    case 'tabla': return { x: el.x, y: el.y, w: (el.anchos || el.filas[0].map(() => 4)).reduce((s, a) => s + a, 0), h: (el.alto_fila || 2) * el.filas.length };
    case 'flecha': { const x0 = Math.min(el.de[0], el.a[0]), y0 = Math.min(el.de[1], el.a[1]); return { x: x0 - .4, y: y0 - .4, w: Math.abs(el.a[0] - el.de[0]) + .8, h: Math.abs(el.a[1] - el.de[1]) + .8 }; }
    case 'onda': return { x: el.x, y: el.y - .5, w: el.w, h: 1 };
    case 'rayas': { const xs = el.trazos.flatMap((t) => [t[0], t[2]]), ys = el.trazos.flatMap((t) => [t[1], t[3]]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + .2, h: Math.max(...ys) - Math.min(...ys) + .2 }; }
    default: return { x: el.x || 0, y: el.y || 0, w: el.w || 2, h: el.h || 2 };
  }
}
function aPantalla(c) { const { g, escala } = E.ed; return { left: (g.x0 + c.x * g.C) * escala, top: (g.y0 + c.y * g.C) * escala, width: c.w * g.C * escala, height: c.h * g.C * escala }; }
function marcarSel(dx = 0, dy = 0) {
  const s = $('sel'), ref = E.ed.sel; if (!ref || !E.ed.g) { s.hidden = true; return; }
  const el = pag()[ref.lista][ref.i]; if (!el) { s.hidden = true; return; }
  const c = cajaDe({ ...ref, el }), p = aPantalla({ ...c, x: c.x + dx, y: c.y + dy });
  Object.assign(s.style, { left: p.left + 'px', top: p.top + 'px', width: p.width + 'px', height: p.height + 'px' }); s.hidden = false;
}
function enPunto(cx, cy) {
  const els = elementos();
  for (let k = els.length - 1; k >= 0; k--) { const c = cajaDe(els[k]); if (cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h) return els[k]; }
  return null;
}
/* tocar = editar; arrastrar = mover (se acomoda a la cuadrícula) */
{
  const marco = $('marco'); let t = null;
  const aCuadros = (ev) => { const r = marco.getBoundingClientRect(), { g, escala } = E.ed; return [((ev.clientX - r.left) / escala - g.x0) / g.C, ((ev.clientY - r.top) / escala - g.y0) / g.C]; };
  marco.addEventListener('pointerdown', (ev) => {
    if (!E.ed?.g) return; const [cx, cy] = aCuadros(ev), hit = enPunto(cx, cy);
    t = { x: ev.clientX, y: ev.clientY, cx, cy, hit, mueve: false, id: ev.pointerId };
    if (hit) { E.ed.sel = { lista: hit.lista, i: hit.i }; marcarSel(); }
  });
  marco.addEventListener('pointermove', (ev) => {
    if (!t || !t.hit || ev.pointerId !== t.id) return;
    if (!t.mueve && Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 8) { t.mueve = true; try { marco.setPointerCapture(ev.pointerId); } catch { /* ya soltó */ } marco.style.touchAction = 'none'; $('pista').textContent = 'Suelta donde va.'; $('pista').className = 'pista fuerte'; }
    if (t.mueve) { ev.preventDefault(); const [cx, cy] = aCuadros(ev); marcarSel(cx - t.cx, cy - t.cy); }
  });
  const suelta = (ev) => {
    if (!t || ev.pointerId !== t.id) return; const tt = t; t = null; marco.style.touchAction = '';
    $('pista').textContent = 'Toca algo para cambiarlo; arrástralo para moverlo.'; $('pista').className = 'pista';
    if (!tt.hit) { E.ed.sel = null; marcarSel(); return; }
    if (tt.mueve) {
      const [cx, cy] = aCuadros(ev), paso = tt.hit.lista === 'bloques' ? 1 : .5;
      const dx = Math.round((cx - tt.cx) / paso) * paso, dy = Math.round((cy - tt.cy) / paso) * paso;
      if (dx || dy) { foto(); mover(tt.hit.el, dx, dy); cambio(); }
      marcarSel();
    } else editar(tt.hit.lista, tt.hit.i);
  };
  marco.addEventListener('pointerup', suelta); marco.addEventListener('pointercancel', (ev) => { if (t && ev.pointerId === t.id) { t = null; marcarSel(); } });
}
function mover(el, dx, dy) {
  if (el.tipo === 'flecha') { el.de = [el.de[0] + dx, el.de[1] + dy]; el.a = [el.a[0] + dx, el.a[1] + dy]; return; }
  if (el.tipo === 'rayas') { el.trazos = el.trazos.map(([a, b, c, d]) => [a + dx, b + dy, c + dx, d + dy]); return; }
  el.x = Math.max(0, +(el.x + dx).toFixed(2)); el.y = Math.max(0, +(el.y + dy).toFixed(2));
}

/* ── lista de lo que hay en la hoja (se actualiza por llave: nada se vuelve a crear) ───────────── */
const NOMBRES = { mapa: ['Mapa', 'network'], texto: ['Texto', 'type'], titulo: ['Título', 'heading'], sub: ['Subtítulo', 'heading'], lista: ['Lista', 'list'], mate: ['Fórmula', 'sigma'], icono: ['Icono', 'star'], grafica: ['Gráfica', 'chart-line'],
  tabla: ['Tabla', 'table'], flecha: ['Flecha', 'arrow-up-right'], ovalo: ['Círculo', 'circle'], adorno: ['Adorno', 'sparkles'], bolita: ['Adorno', 'sparkles'], punto: ['Punto', 'circle'], rayas: ['Rayas', 'minus'], onda: ['Onda', 'minus'], imagen: ['Imagen', 'image'] };
const ROL_TIPO = { titulo: 'titulo', sub: 'sub', lista: 'lista', parrafo: 'texto' };
const tipoDe = (lista, el) => lista === 'bloques' ? (el.mate ? 'mate' : el.rol ? ROL_TIPO[el.rol] : el.vineta ? 'lista' : (el.grande || 1) >= 1.3 ? 'titulo' : 'texto') : el.tipo;
const resumen = (lista, el) => lista === 'bloques' ? String(el.texto || '').replace(/\n/g, ' · ').slice(0, 60)
  : el.tipo === 'mapa' ? `${el.centro || 'Tema'} · ${(el.ramas || []).length} ideas` : el.tipo === 'icono' ? el.nombre : el.tipo === 'grafica' ? (el.funcion ? 'f(x) = ' + el.funcion : el.barras ? 'Barras' : el.pastel ? 'Pastel' : 'Puntos') : el.tipo === 'tabla' ? `${el.filas.length} × ${el.filas[0].length}` : el.tipo === 'imagen' ? ({ sticker: 'Sticker', pegada: 'Pegada' })[el.estilo] || 'Foto' : '';
const filasEl = new Map();
function pintarElementos() {
  if (!E.ed) return;
  const L = $('elementos'), els = elementos(), vivos = new Set();
  els.forEach((e, k) => {
    const llave = e.lista + e.i; vivos.add(llave);
    let f = filasEl.get(llave);
    if (!f) { f = h('button', { class: 'el', onclick: () => editar(f._ref.lista, f._ref.i) }, h('span', { class: 'bola' }), h('span', {}, h('b'), h('small')), ico('chevron-right')); filasEl.set(llave, f); }
    f._ref = { lista: e.lista, i: e.i };
    const t = tipoDe(e.lista, e.el), [nombre, ic] = NOMBRES[t] || ['Dibujo', 'shapes'];
    if (f.dataset.ic !== ic) { f.querySelector('.bola').replaceChildren(ico(ic)); f.dataset.ic = ic; }
    if (f.querySelector('b').textContent !== nombre) f.querySelector('b').textContent = nombre;
    const r = resumen(e.lista, e.el); if (f.querySelector('small').textContent !== r) f.querySelector('small').textContent = r;
    if (L.children[k] !== f) L.insertBefore(f, L.children[k] || null);
  });
  for (const [k, f] of filasEl) if (!vivos.has(k)) { f.remove(); filasEl.delete(k); }
}

/* ── agregar ─────────────────────────────────────────────────────────────────────────────────── */
function libreY() { let y = 0; for (const e of elementos()) { const c = cajaDe(e); y = Math.max(y, c.y + c.h); } return Math.min(Math.round(y + 1), hojaG().filas - 4); }
const NUEVOS = {
  texto: () => ['bloques', { x: 1, y: libreY(), w: 33, texto: 'Escribe aquí', rol: 'parrafo' }],
  titulo: () => ['bloques', { x: 1, y: libreY(), w: 33, texto: 'Título', rol: 'titulo' }],
  sub: () => ['bloques', { x: 1, y: libreY(), w: 33, texto: 'Subtítulo', rol: 'sub' }],
  lista: () => ['bloques', { x: 1, y: libreY(), w: 20, texto: 'Primero\nSegundo\nTercero', rol: 'lista' }],
  mate: () => ['bloques', { x: 1, y: libreY(), w: 16, texto: 'x^{2} + \\frac{a}{b} = \\sqrt{c}', mate: true }],
  icono: () => ['dibujos', { tipo: 'icono', nombre: 'foco', x: 17, y: libreY() + 1, tam: 2, color: 'amarillo' }],
  grafica: () => ['dibujos', { tipo: 'grafica', x: 3, y: libreY() + 1, w: 12, h: 8, funcion: 'x*x', rango: [-3, 3], yrango: [-1, 9], marcas_x: [-2, -1, 1, 2], marcas_y: [2, 4, 6, 8], color: 'azul', relleno: 'mixto' }],
  tabla: () => ['dibujos', { tipo: 'tabla', x: 2, y: libreY(), filas: [['x', 'y'], ['0', '1'], ['1', '2']], anchos: [4, 4], resalta: 'amarillo' }],
  flecha: () => { const y = libreY(); return ['dibujos', { tipo: 'flecha', de: [10, y + 1], a: [16, y + 2], curva: .2 }]; },
  ovalo: () => ['dibujos', { tipo: 'ovalo', x: 17, y: libreY() + 1, rx: 3, ry: 1.2, color: 'rojo' }],
  adorno: () => ['dibujos', { tipo: 'adorno', forma: 'estrella_trazo', x: 33.2, y: 1, r: .55, color: 'morado' }],
  mapa: () => { const g = hojaG(), w = Math.min(30, g.cols - 2); return ['dibujos', { tipo: 'mapa', x: Math.round((g.cols - w) / 2), y: Math.min(libreY(), g.filas - 15), w, h: 14, centro: 'Tema', ramas: ['Idea 1', 'Idea 2', 'Idea 3', 'Idea 4'], color: 'azul' }]; },
};
const HERRAMIENTAS = [['texto', 'Texto', 'type'], ['titulo', 'Título', 'heading'], ['sub', 'Subtítulo', 'heading'], ['lista', 'Lista', 'list'], ['mate', 'Fórmula', 'sigma'], ['icono', 'Icono', 'star'],
  ['grafica', 'Gráfica', 'chart-line'], ['tabla', 'Tabla', 'table'], ['flecha', 'Flecha', 'arrow-up-right'], ['ovalo', 'Círculo', 'circle'], ['adorno', 'Adorno', 'sparkles'], ['mapa', 'Mapa', 'network'], ['imagen', 'Imagen', 'image-plus']];
$('tiles').append(h('button', { class: 'tile', onclick: () => hojaPluma() }, ico('pen-line'), 'Pluma'), h('button', { class: 'tile', onclick: () => hojaEstilo() }, ico('palette'), 'Estilo'),
  h('button', { class: 'tile', onclick: () => hojaPapel() }, ico('notebook'), 'Papel'),
  ...HERRAMIENTAS.map(([k, n, ic]) => h('button', { class: 'tile', onclick: () => agregar(k) }, ico(ic), n)));
function agregar(k) {
  if (k === 'imagen') return elegirFoto((f) => agregarImagen(f));
  foto(); const [lista, el] = NUEVOS[k](), p = pag(); (p[lista] = p[lista] || []).push(el);
  cambio(); editar(lista, p[lista].length - 1, true);
}

/* ══ HOJAS DE ABAJO ══════════════════════════════════════════════════════════════════════════ */
const sheet = $('sheet');
function abrirSheet(titulo, cuerpo, pie) {
  $('sheet-titulo').textContent = titulo; $('sheet-cuerpo').replaceChildren(...cuerpo.filter(Boolean)); /* replaceChildren escribe «null» como texto */ $('sheet-pie').replaceChildren(...pie);
  if (!sheet.open) sheet.showModal(); $('sheet-cuerpo').scrollTop = 0;
}
function cerrarSheet() { if (sheet.open) sheet.close(); }
$('sheet-cerrar').onclick = cerrarSheet;
sheet.addEventListener('click', (e) => { if (e.target === sheet) cerrarSheet(); });
sheet.addEventListener('close', () => { if (E.ed) { E.ed.sel = null; marcarSel(); } });
const vv = () => document.documentElement.style.setProperty('--vvh', (visualViewport?.height || innerHeight) + 'px');
visualViewport?.addEventListener('resize', vv); vv();

function boton(texto, ic, f, clase = '') { return h('button', { class: 'btn ' + clase, onclick: f }, ic ? ico(ic) : null, texto); }
function campo(etiqueta, ...hijos) { return h('div', { class: 'campo' }, h('span', {}, etiqueta), ...hijos); }
function chipColor(nombre, col, activo, f) {
  return h('button', { class: 'chip', 'aria-pressed': String(!!activo), 'aria-label': nom(nombre), onclick: f }, h('span', { class: 'muestra', style: `background:rgb(${col})` }), nom(nombre));
}
/** Chips de una sola opción; al tocar actualiza el elemento sin rehacer los chips (sólo cambia aria-pressed). */
function chips(opciones, actual, f) {
  const c = h('div', { class: 'chips' });
  const marcar = (v) => c.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  for (const [v, texto, col] of opciones) {
    const b = h('button', { class: 'chip', dataset: { v: String(v) }, onclick: () => { marcar(v); f(v); } }, col ? h('span', { class: 'muestra', style: `background:rgb(${col})` }) : null, texto);
    c.append(b);
  }
  marcar(actual ?? ''); return c;
}
function pasos(valor, min, max, paso, f, fmt = (v) => v) {
  const out = h('output', {}, fmt(valor)); let v = valor;
  const pon = (n) => { v = Math.min(max, Math.max(min, +(n).toFixed(2))); out.textContent = fmt(v); f(v); };
  return h('div', { class: 'paso' }, h('button', { class: 'ibtn', 'aria-label': 'Menos', onclick: () => pon(v - paso) }, ico('minus')), out, h('button', { class: 'ibtn', 'aria-label': 'Más', onclick: () => pon(v + paso) }, ico('plus')));
}
const nom = (n) => ({ cafe: 'Café' })[n] || n[0].toUpperCase() + n.slice(1);
const OPC_TINTA = [['', 'Normal'], ...Object.keys(M.TINTAS).map((n) => [n, nom(n), M.TINTAS[n]])];
const OPC_MARCA = [['', 'Nada'], ...Object.keys(M.MARCAS).map((n) => [n, n[0].toUpperCase() + n.slice(1), M.MARCAS[n]])];
const OPC_MARCA_SOLO = Object.keys(M.MARCAS).map((n) => [n, n[0].toUpperCase() + n.slice(1), M.MARCAS[n]]);
const OPC_CAJA = [['', 'Nada'], ...Object.keys(M.TINTAS).map((n) => [n, nom(n), M.TINTAS[n]])];

const MARCAS_LISTA = [['', 'Como el estilo'], ['punto', 'Bolita'], ['guion', 'Guion'], ['numero', 'Número'], ['estrella', 'Estrella'], ['flecha', 'Flecha']];
const mmTexto = (mm) => (mm == null ? 'Natural' : String(mm).replace(/^0/, '0') + ' mm');
function hojaPluma() {
  const a = E.ed.apunte, p = plumaDe(a), suyas = letraDe(a)?.plumas || [];
  const pon = (k, v) => { foto(); a.pen = { ...plumaDe(a), [k]: v }; reacomodar(a); cambio(); };
  const grosores = [[null, 'Natural'], ...M.GROSORES.map((g) => [g, g.toFixed(1) + (suyas.includes(g) ? ' · suya' : '')])];
  abrirSheet('Pluma', [
    campo('Tipo', chips(Object.entries(M.PLUMAS).map(([k, v]) => [k, v.nombre]), p.tipo, (v) => pon('tipo', v))),
    campo('Grosor', chips(grosores.map(([g, t]) => [g == null ? 'n' : g, t]), p.mm == null ? 'n' : p.mm, (v) => pon('mm', v === 'n' ? null : +v))),
    h('p', { class: 'nota' }, suyas.length ? `${letraDe(a).nombre}: escribe con ${suyas.map((g) => g + ' mm').join(' y ')}.` : 'Natural: el grosor que trae la letra de la foto. 0.5 y 0.7 son las de diario; 1.0 y 1.6 marcan más; 2.5 es de plumón.'),
    campo('Tinta', chips(Object.keys(M.TINTAS).map((n) => [n, nom(n), M.TINTAS[n]]), a.tinta || AJ.tinta, (v) => { foto(); a.tinta = v; cambio(); })),
  ], [boton('Listo', 'check', cerrarSheet, 'suave')]);
}
/* El papel es de cada apunte (cuadro, raya, puntos…, y su color); el tamaño de hoja es de la app: carta, A4 o la
   libreta, vertical u horizontal, con la hoja de la libreta pegada arriba o los cuadros llenando todo el papel. */
function hojaPapel() {
  const a = E.ed.apunte;
  const rehacer = () => { reacomodar(a); cambio(); pintarHoja(); };
  const ver = (el, si) => { el.style.display = si ? '' : 'none'; };
  const suelta = h('div', {}), margen = h('div', {});
  const pinta = () => { ver(suelta, AJ.tam !== 'libreta'); ver(margen, AJ.tam !== 'libreta' && (AJ.llenar || AJ.horizontal)); };
  const ajusta = (k, v) => { AJ[k] = v; guardarAjustes(); pinta(); rehacer(); };
  const llenar = chips([['0', 'Libreta'], ['1', 'Toda']], AJ.llenar || AJ.horizontal ? '1' : '0', (v) => ajusta('llenar', v === '1'));
  suelta.append(
    campo('Orientación', chips([['v', 'Vertical'], ['h', 'Horizontal']], AJ.horizontal ? 'h' : 'v', (v) => { if (v === 'h') llenar.querySelector('[data-v="1"]').click(); ajusta('horizontal', v === 'h'); })),
    campo('Cuadros', llenar));
  margen.append(campo('Margen', pasos(AJ.margen_mm, 5, 30, 1, (v) => { AJ.margen_mm = v; guardarAjustes(); rehacer(); }, (v) => v + ' mm')));
  pinta();
  abrirSheet('Papel', [
    campo('Papel', chips(Object.entries(M.PAPELES), a.papel || AJ.papel, (v) => { foto(); a.papel = v; AJ.papel = v; guardarAjustes(); rehacer(); })),
    campo('Color', chips([['blanco', 'Blanco', M.COLOR_PAPEL.blanco], ['marfil', 'Marfil', M.COLOR_PAPEL.marfil], ['reciclado', 'Reciclado', M.COLOR_PAPEL.reciclado]], a.color || AJ.color, (v) => { a.color = v; AJ.color = v; guardarAjustes(); cambio(); })),
    campo('Hoja', chips([['libreta', 'Libreta'], ['carta', 'Carta'], ['a4', 'A4']], AJ.tam, (v) => { AJ.carta = v !== 'libreta'; ajusta('tam', v); })),
    suelta, margen,
  ], [boton('Listo', 'check', cerrarSheet, 'suave')]);
}
function hojaEstilo() {
  const a = E.ed.apunte; a.estilo ??= { roles: {}, humano: {} }; a.estilo.roles ??= {}; a.estilo.humano ??= {};
  const R = a.estilo.roles, Hm = a.estilo.humano;
  const v = (rol, k) => R[rol]?.[k] ?? M.ESTILO[rol][k];
  const pon = (rol, k, val) => { foto(); R[rol] = { ...(R[rol] || {}), [k]: val }; reacomodar(a); cambio(); };
  const colores = Object.keys(M.TINTAS).map((n) => [n, nom(n), M.TINTAS[n]]).concat([['amarillo', 'Amarillo', M.MARCAS.amarillo], ['naranja', 'Naranja', M.MARCAS.naranja], ['turquesa', 'Turquesa', M.MARCAS.turquesa]]);
  const adornos = [['sombra', 'Sombra'], ['linea', 'Raya'], ['subraya', 'Subrayado'], ['doble', 'Doble'], ['resalta', 'Marcatextos'], ['caja', 'Recuadro'], ['ninguno', 'Nada']];
  const humano = (k, titulo, sub) => { const i = h('input', { type: 'checkbox', role: 'switch', onchange: (e) => { foto(); Hm[k] = e.target.checked; cambio(); } }); i.checked = !!Hm[k]; return h('label', { class: 'interruptor' }, h('span', {}, h('b', {}, titulo), h('small', {}, sub)), i); };
  const perfiles = [...M.PERFILES, ...E.perfiles];
  const aplicar = (pf) => {
    foto(); a.perfil = pf.id; a.papel = pf.papel; if (pf.color) a.color = pf.color; a.pen = { ...pf.pen }; a.tinta = pf.tinta;
    a.estilo = { roles: JSON.parse(JSON.stringify(pf.roles || {})), humano: { ...(pf.humano || {}) } };
    if (pf.letra && E.letras.some((l) => l.id === pf.letra)) a.letra = pf.letra;
    reacomodar(a); cambio(); pintarHoja(); hojaEstilo();
  };
  const guardarPerfil = async (nuevo) => {
    const propio = E.perfiles.find((x) => x.id === a.perfil);
    const nombre = nuevo ? (nombrePerfil.value.trim() || 'Mi perfil') : propio.nombre;
    const pf = { id: nuevo ? 'p' + Date.now().toString(36) : propio.id, nombre, papel: a.papel || AJ.papel, color: a.color || AJ.color, pen: { ...plumaDe(a) }, tinta: a.tinta || AJ.tinta,
      roles: JSON.parse(JSON.stringify(a.estilo?.roles || {})), humano: { ...(a.estilo?.humano || {}) }, letra: a.letra || null };
    E.perfiles = [...E.perfiles.filter((x) => x.id !== pf.id), pf]; a.perfil = pf.id;
    try { await DB.guarda('perfiles', E.perfiles); } catch { /* nada */ }
    guardar(); hojaEstilo();
  };
  const propio = E.perfiles.find((x) => x.id === a.perfil);
  const nombrePerfil = h('input', { type: 'text', id: 'perfil-nombre', placeholder: 'Nombre', maxlength: 30, autocomplete: 'off' });
  const borrarPerfil = async () => { E.perfiles = E.perfiles.filter((x) => x.id !== a.perfil); delete a.perfil; try { await DB.guarda('perfiles', E.perfiles); } catch { /* nada */ } guardar(); hojaEstilo(); };
  abrirSheet('Estilo', [
    campo('Perfil', chips(perfiles.map((pf) => [pf.id, pf.nombre]), a.perfil || '', (id) => aplicar(perfiles.find((x) => x.id === id)))),
    h('div', { class: 'guardar-perfil' }, h('label', { class: 'oculto', for: 'perfil-nombre' }, 'Nombre del perfil'), nombrePerfil,
      boton('Guardar', 'copy', () => guardarPerfil(true), 'suave')),
    propio ? h('div', { class: 'acciones' }, boton('Actualizar «' + propio.nombre + '»', 'check', () => guardarPerfil(false), 'suave'), boton('Quitar', 'trash', borrarPerfil, 'suave')) : null,
    campo('Versión', h('div', { class: 'acciones' },
      boton('Otra', 'dices', () => { foto(); a.semilla = 1 + Math.floor(Math.random() * 1e6); cambio(); pintarHoja(); }, 'suave'),
      boton('Primera', 'rotate-ccw', () => { if (!a.semilla) return; foto(); delete a.semilla; cambio(); pintarHoja(); }, 'suave'))),
    h('h3', {}, 'Títulos'),
    campo('Color', chips(colores, v('titulo', 'color'), (x) => pon('titulo', 'color', x))),
    campo('Pluma', chips([['', 'La del apunte'], ['gel', 'Gel'], ['plumon', 'Plumón']], v('titulo', 'pluma') || '', (x) => pon('titulo', 'pluma', x))),
    campo('Adorno', chips(adornos, v('titulo', 'adorno'), (x) => pon('titulo', 'adorno', x))),
    campo('Acomodo', chips([['1', 'Centrado'], ['', 'Izquierda']], v('titulo', 'centrado') ? '1' : '', (x) => pon('titulo', 'centrado', !!x))),
    h('h3', {}, 'Subtítulos'),
    campo('Color', chips(colores, v('sub', 'color'), (x) => pon('sub', 'color', x))),
    campo('Pluma', chips([['', 'La del apunte'], ['gel', 'Gel'], ['plumon', 'Plumón']], v('sub', 'pluma') || '', (x) => pon('sub', 'pluma', x))),
    campo('Adorno', chips(adornos, v('sub', 'adorno'), (x) => pon('sub', 'adorno', x))),
    h('h3', {}, 'Párrafos'),
    campo('Sangría', chips([[0, 'No'], [1, '1 cuadro'], [2, '2'], [3, '3']], v('parrafo', 'sangria'), (x) => pon('parrafo', 'sangria', +x))),
    campo('Inicio', chips([['normal', 'Normal'], ['color', 'En color'], ['grande', 'Grande']], v('parrafo', 'inicial'), (x) => pon('parrafo', 'inicial', x))),
    h('h3', {}, 'Listas'),
    campo('Viñeta', chips(MARCAS_LISTA.slice(1), v('lista', 'marca'), (x) => pon('lista', 'marca', x))),
    campo('Color', chips(OPC_MARCA_SOLO, v('lista', 'color'), (x) => pon('lista', 'color', x))),
    h('h3', {}, 'Como escribe la gente'),
    humano('fina', 'Fina a ratos', 'La pluma no siempre aprieta igual'),
    humano('tamano', 'Cambia de tamaño', 'Renglones más chicos o más grandes'),
    humano('prisa', 'Con prisa', 'Más inclinada y más suelta'),
    humano('cansancio', 'Se cansa', 'Cada hoja un poco menos cuidada'),
    humano('tachones', 'Tachones', 'Se equivoca, tacha y lo vuelve a escribir'),
    humano('chueco', 'Chueco', 'El renglón se le va y las palabras cambian de tamaño'),
    humano('delgada', 'Muy delgada', 'Pluma de punto fino que apenas pinta'),
    h('p', { class: 'nota' }, 'En el texto: **negrita** y ==marcatextos==.'),
  ], [boton('Listo', 'check', cerrarSheet, 'suave')]);
}
function editar(lista, i, nuevo = false) {
  const el = pag()[lista][i]; if (!el) return;
  E.ed.sel = { lista, i }; marcarSel(); if (!nuevo) foto();
  const t = tipoDe(lista, el), [nombre] = NOMBRES[t] || ['Dibujo'], cuerpo = [], set = (k, v) => { if (v === '' || v == null) delete el[k]; else el[k] = v; cambio(); };
  const posicion = () => h('div', { class: 'dos' }, campo('Izquierda', pasos(el.x ?? 0, 0, hojaG().cols, lista === 'bloques' ? 1 : .5, (v) => set('x', v))), campo('Arriba', pasos(el.y ?? 0, 0, hojaG().filas, lista === 'bloques' ? rayasDe() || 1 : .5, (v) => set('y', v))));
  if (lista === 'bloques' && !el.mate) {
    const ta = h('textarea', { rows: 4, oninput: (e) => set('texto', e.target.value) }); ta.value = el.texto || '';
    cuerpo.push(campo(t === 'lista' ? 'Un punto por renglón' : 'Texto', ta),
      campo('Tamaño', chips([[1, 'Normal'], [1.2, 'Mediano'], [1.5, 'Grande'], [2.2, 'Enorme']], el.grande || 1, (v) => set('grande', v === 1 ? '' : v))),
      campo('Tinta', chips(OPC_TINTA, el.color || '', (v) => set('color', v))),
      campo('Marcatextos', chips(OPC_MARCA, el.resaltado || '', (v) => set('resaltado', v))),
      campo('Subrayado', chips(OPC_MARCA, el.subraya || '', (v) => set('subraya', v))),
      campo('Viñetas', chips(OPC_MARCA, el.vineta || '', (v) => set('vineta', v))),
      campo('Recuadro', chips(OPC_CAJA, el.caja || '', (v) => set('caja', v))),
      campo('Acomodo', chips([['', 'Izquierda'], ['1', 'Centrado']], el.centrado ? '1' : '', (v) => set('centrado', v ? true : ''))),
      campo('Pluma', chips([['', 'La del apunte'], ['plumon', 'Plumón'], ['gel', 'Gel'], ['fino', 'Fino'], ['fuente', 'Fuente']], el.plumaTipo || '', (v) => set('plumaTipo', v))),
      ...(t === 'texto' ? [campo('Sangría', chips([['', 'No'], [1, '1'], [2, '2'], [3, '3']], el.sangria || '', (v) => set('sangria', v))),
        campo('Inicio', chips([['', 'Como el estilo'], ['normal', 'Normal'], ['color', 'En color'], ['grande', 'Grande']], el.inicial || '', (v) => set('inicial', v)))] : []),
      ...(t === 'lista' ? [campo('Viñeta', chips(MARCAS_LISTA, el.marca || '', (v) => set('marca', v)))] : []),
      campo('Ancho', pasos(el.w || 10, 2, hojaG().cols - 1, 1, (v) => set('w', v), (v) => v + ' cuadros')), posicion());
  } else if (lista === 'bloques') {
    const ta = h('textarea', { rows: 3, oninput: (e) => set('texto', e.target.value) }); ta.value = el.texto || '';
    const tecla = (txt, ins) => h('button', { type: 'button', onclick: () => { const s = ta.selectionStart, e2 = ta.selectionEnd; ta.setRangeText(ins, s, e2, 'end'); ta.focus(); set('texto', ta.value); } }, txt);
    cuerpo.push(campo('Una fórmula por renglón', ta),
      h('div', { class: 'teclas' }, tecla('a/b', '\\frac{}{}'), tecla('x²', '^{2}'), tecla('xⁿ', '^{}'), tecla('x₁', '_{}'), tecla('√', '\\sqrt{}'), tecla('π', '\\pi '), tecla('×', '\\times '), tecla('÷', '\\div '),
        tecla('±', '\\pm '), tecla('·', '\\cdot '), tecla('≤', '\\le '), tecla('≥', '\\ge '), tecla('≠', '\\neq '), tecla('≈', '\\approx '), tecla('→', '\\to '), tecla('∞', '\\infty '), tecla('∑', '\\sum '), tecla('∫', '\\int '),
        tecla('α', '\\alpha '), tecla('β', '\\beta '), tecla('θ', '\\theta '), tecla('Δ', '\\Delta '), tecla('°', '\\degree ')),
      campo('Tamaño', chips([[1, 'Normal'], [1.3, 'Grande'], [1.7, 'Enorme']], el.grande || 1, (v) => set('grande', v === 1 ? '' : v))),
      campo('Tinta', chips(OPC_TINTA, el.color || '', (v) => set('color', v))), campo('Recuadro', chips(OPC_CAJA, el.caja || '', (v) => set('caja', v))), posicion());
  } else if (el.tipo === 'icono') {
    const rej = h('div', { class: 'iconos' });
    for (const n of Object.keys(M.ICONOS_MANO)) {
      const cv = h('canvas', { width: 96, height: 96 }), b = h('button', { 'aria-label': n, 'aria-pressed': String(n === el.nombre), onclick: () => { rej.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); set('nombre', n); } }, cv);
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 96); M.icono(x, n, 48, 48, 70, M.MARCAS[el.color] || M.TINTAS.azul, 7, 1.4, 40); rej.append(b);
    }
    cuerpo.push(campo('Icono', rej), campo('Color', chips(OPC_MARCA_SOLO.concat([['negro', 'Negro', M.TINTAS.negro], ['azul', 'Azul', M.MARCAS.azul]]).filter((o, k, a) => a.findIndex((z) => z[0] === o[0]) === k), el.color, (v) => set('color', v))),
      campo('Tamaño', pasos(el.tam || 1.6, .8, 8, .2, (v) => set('tam', v), (v) => v.toFixed(1))), posicion());
  } else if (el.tipo === 'grafica') {
    const tipo = el.pastel ? 'pastel' : el.barras ? 'barras' : el.puntos ? 'puntos' : 'funcion', datos = h('div');
    const pintaDatos = (k) => {
      const input = (etq, val, f, ph) => { const i = h('input', { type: 'text', placeholder: ph || '', oninput: (e) => f(e.target.value) }); i.value = val ?? ''; return campo(etq, i); };
      const nums = (s) => s.split(/[,\s]+/).map(Number).filter(Number.isFinite), txts = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
      if (k === 'funcion') datos.replaceChildren(input('f(x) =', el.funcion, (v) => set('funcion', v), 'x*x - 2*x + 1'), h('div', { class: 'dos' }, input('x desde, hasta', (el.rango || [-3, 3]).join(', '), (v) => { const n = nums(v); if (n.length === 2) set('rango', n); }), input('y desde, hasta', (el.yrango || []).join(', '), (v) => { const n = nums(v); set('yrango', n.length === 2 ? n : ''); })),
        input('Marcas en x', (el.marcas_x || []).join(', '), (v) => set('marcas_x', nums(v))), input('Marcas en y', (el.marcas_y || []).join(', '), (v) => set('marcas_y', nums(v))));
      else if (k === 'puntos') datos.replaceChildren(input('Puntos (x y, x y, …)', (el.puntos || []).map((p) => p.join(' ')).join(', '), (v) => set('puntos', v.split(',').map((p) => p.trim().split(/\s+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)))),
        input('x desde, hasta', (el.rango || [0, 10]).join(', '), (v) => { const n = nums(v); if (n.length === 2) set('rango', n); }), campo('Unir', chips([['', 'No'], ['1', 'Sí']], el.unir ? '1' : '', (v) => set('unir', v ? true : ''))));
      else datos.replaceChildren(input(k === 'pastel' ? 'Partes' : 'Valores', (el[k] || []).join(', '), (v) => set(k, nums(v)), '40, 25, 20, 15'), input('Etiquetas', (el.etiquetas || []).join(', '), (v) => set('etiquetas', txts(v)), 'A, B, C'),
        campo('Relleno', chips([['rayas', 'Rayitas'], ['color', 'Plumón'], ['marcatextos', 'Marcatextos'], ['mixto', 'Mezcla']], el.relleno || 'rayas', (v) => set('relleno', v))));
    };
    cuerpo.push(campo('Tipo', chips([['funcion', 'Función'], ['barras', 'Barras'], ['pastel', 'Pastel'], ['puntos', 'Puntos']], tipo, (k) => {
      ['funcion', 'barras', 'pastel', 'puntos'].forEach((z) => delete el[z]);
      if (k === 'funcion') Object.assign(el, { funcion: 'x*x', rango: [-3, 3] }); if (k === 'barras') Object.assign(el, { barras: [3, 7, 5], etiquetas: ['A', 'B', 'C'], rango: undefined, yrango: undefined });
      if (k === 'pastel') Object.assign(el, { pastel: [40, 25, 20, 15], etiquetas: ['A', 'B', 'C', 'D'] }); if (k === 'puntos') Object.assign(el, { puntos: [[1, 2], [3, 5], [5, 4], [7, 8]], rango: [0, 10], yrango: [0, 10], unir: true });
      Object.keys(el).forEach((z) => el[z] === undefined && delete el[z]); pintaDatos(k); cambio();
    })), datos, campo('Color de la línea', chips(OPC_MARCA_SOLO, el.color || 'azul', (v) => set('color', v))),
    h('div', { class: 'dos' }, campo('Ancho', pasos(el.w || 10, 4, hojaG().cols, 1, (v) => set('w', v))), campo('Alto', pasos(el.h || 8, 3, hojaG().filas, 1, (v) => set('h', v)))), posicion());
    pintaDatos(tipo);
  } else if (el.tipo === 'tabla') {
    const ta = h('textarea', { rows: 5, oninput: (e) => { const f = e.target.value.split('\n').filter((l) => l.trim()).map((l) => l.split(',').map((c) => c.trim())); if (!f.length) return; const n = Math.max(...f.map((r) => r.length)); f.forEach((r) => { while (r.length < n) r.push(''); }); set('filas', f); el.anchos = Array.from({ length: n }, (_, k) => (el.anchos || [])[k] || 4); } });
    ta.value = el.filas.map((r) => r.join(', ')).join('\n');
    cuerpo.push(campo('Un renglón por fila; celdas con coma', ta), campo('Primera fila', chips(OPC_MARCA, el.resalta || '', (v) => set('resalta', v))),
      campo('Ancho de columna', pasos((el.anchos || [4])[0], 2, 12, 1, (v) => set('anchos', el.filas[0].map(() => v)))), campo('Alto de fila', pasos(el.alto_fila || 2, 1, 4, .5, (v) => set('alto_fila', v))), posicion());
  } else if (el.tipo === 'flecha') {
    const L = () => Math.hypot(el.a[0] - el.de[0], el.a[1] - el.de[1]), A = () => Math.round(Math.atan2(el.a[1] - el.de[1], el.a[0] - el.de[0]) * 180 / Math.PI);
    const pon = (l, ang) => { const a = ang * Math.PI / 180; el.a = [+(el.de[0] + l * Math.cos(a)).toFixed(2), +(el.de[1] + l * Math.sin(a)).toFixed(2)]; cambio(); };
    const rango = (min, max, v, f) => h('input', { type: 'range', min, max, step: 1, value: v, oninput: (e) => f(+e.target.value) });
    cuerpo.push(campo('Largo', pasos(+L().toFixed(1), 1, 30, .5, (v) => pon(v, A()))), campo('Dirección', rango(-180, 180, A(), (v) => pon(L(), v))),
      campo('Curva', rango(-6, 6, Math.round((el.curva || 0) * 10), (v) => set('curva', v / 10))), campo('Tinta', chips(OPC_TINTA, el.color || '', (v) => set('color', v))));
  } else if (el.tipo === 'ovalo') {
    cuerpo.push(h('div', { class: 'dos' }, campo('Ancho', pasos(el.rx, .3, 17, .1, (v) => set('rx', v), (v) => v.toFixed(1))), campo('Alto', pasos(el.ry ?? el.rx, .3, 17, .1, (v) => set('ry', v), (v) => v.toFixed(1)))),
      campo('Color', chips(OPC_MARCA_SOLO, el.color || 'rojo', (v) => set('color', v))), posicion());
  } else if (el.tipo === 'mapa') {
    const ce = h('input', { type: 'text', value: el.centro || '', maxlength: 60, oninput: (e) => set('centro', e.target.value) });
    const ra = h('textarea', { rows: 5, oninput: (e) => set('ramas', e.target.value.split('\n').map((t) => t.trim()).filter(Boolean)) }); ra.value = (el.ramas || []).join('\n');
    cuerpo.push(campo('Tema', ce), campo('Ideas · una por renglón', ra), campo('Color', chips(OPC_MARCA_SOLO, el.color || 'azul', (v) => set('color', v))),
      h('div', { class: 'dos' }, campo('Ancho', pasos(el.w || 30, 12, hojaG().cols, 1, (v) => set('w', v))), campo('Alto', pasos(el.h || 14, 6, hojaG().filas, 1, (v) => set('h', v)))), posicion());
  } else if (el.tipo === 'imagen') {
    cuerpo.push(...hojaImagen(el, set, posicion));
  } else if (el.tipo === 'adorno' || el.tipo === 'bolita') {
    if (el.tipo === 'bolita') { el.tipo = 'adorno'; el.forma = el.forma || 'estrella_trazo'; }
    cuerpo.push(campo('Forma', chips([['estrella_trazo', 'Estrella de un trazo'], ['estrella', 'Estrella'], ['corazon', 'Corazón'], ['flor', 'Flor'], ['brillo', 'Brillo'], ['espiral', 'Espiral']], el.forma, (v) => set('forma', v))),
      campo('Color', chips(OPC_MARCA_SOLO, el.color || 'morado', (v) => set('color', v))), campo('Tamaño', pasos(el.r || .5, .2, 3, .1, (v) => set('r', v), (v) => v.toFixed(1))), posicion());
  } else cuerpo.push(h('p', { class: 'nota' }, 'Este dibujo viene de otra hoja: se puede mover o borrar.'), posicion());

  const borrar = boton('Borrar', 'trash', (ev) => {
    const b = ev.currentTarget; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.lastChild.textContent = '¿Seguro?'; return; }
    foto(); pag()[lista].splice(i, 1); E.ed.sel = null; filasEl.forEach((f) => f.remove()); filasEl.clear(); cerrarSheet(); cambio();
  }, 'suave');
  const dup = boton('Copiar', 'copy', () => { foto(); const c = JSON.parse(JSON.stringify(el)); mover(c, 1, 1); pag()[lista].push(c); cambio(); editar(lista, pag()[lista].length - 1, true); }, 'suave');
  abrirSheet(nombre, cuerpo, [borrar, dup, boton('Listo', 'check', cerrarSheet)]);
}

/* ══ IMÁGENES ═══════════════════════════════════════════════════════════════════════════════════
   Una foto se pega en la hoja como un dibujo más ({ tipo: 'imagen', img, orig, x, y, w, h, estilo }); el archivo
   vive aparte en IndexedDB («imagenes») y aquí se guarda ya decodificado para pintar sin esperar. Cada arreglo
   (quitar fondo, fondo nuevo, color) guarda una imagen NUEVA: deshacer regresa a la de antes y «Original» a la
   que se pegó. Quitar y cambiar el fondo es la misma pieza de Presentaciones (recorte.js); el color, la app de
   Cambiar color (recolor/) abierta en un marco. Nada sale del teléfono. */
const IMG = new Map();                               // id → ImageBitmap listo para pintar
const MAX_IMG = 2000;                                // lado mayor guardado: de sobra para una hoja carta a 600 ppp
const idsImagen = (a) => a.paginas.flatMap((p) => (p.dibujos || []).filter((d) => d.tipo === 'imagen').map((d) => d.img));
const imagenesListas = (a) => idsImagen(a).every((id) => IMG.has(id));
async function cargarImagenes(a) {
  for (const id of idsImagen(a)) {
    if (IMG.has(id)) continue;
    try { const r = await DB.img(id); if (r?.blob) IMG.set(id, await createImageBitmap(r.blob)); } catch { /* foto dañada: se pinta el marco punteado */ }
  }
}
async function guardarImagen(fuente) {
  /* se pasa por un <img> para que la foto del iPhone salga derecha (orientación de la cámara) */
  const url = URL.createObjectURL(fuente), im = new Image(); im.src = url;
  try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 3000); }
  const k = Math.min(1, MAX_IMG / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
  const transparente = /png|webp|gif/.test(fuente.type || '');
  const blob = await new Promise((ok) => c.toBlob(ok, transparente ? 'image/png' : 'image/jpeg', .9));
  const id = 'img-' + nuevoId(); await DB.ponImg(id, { blob, w, h });
  IMG.set(id, await createImageBitmap(blob)); c.width = c.height = 1;
  return { id, w, h };
}
async function limpiarImagenes() {      // las que ya no usa ningún apunte (ni como original)
  try {
    const usadas = new Set(E.apuntes.flatMap((a) => a.paginas.flatMap((p) => (p.dibujos || []).filter((d) => d.tipo === 'imagen').flatMap((d) => [d.img, d.orig]))));
    for (const k of await DB.clavesImg()) if (!usadas.has(k)) { await DB.quitaImg(k); IMG.delete(k); }
  } catch { /* nada */ }
}
function elegirFoto(f) {
  const i = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { const x = i.files[0]; i.remove(); if (x) f(x); } });
  document.body.append(i); i.click();
}
const altoDe = (w, im) => +(w * im.h / im.w).toFixed(2);
async function agregarImagen(file) {
  let im; try { im = await guardarImagen(file); } catch { $('pista').textContent = 'Esa imagen no se pudo abrir.'; return; }
  foto();
  const gH = hojaG(); let w = 12, alto = altoDe(w, im); const libre = gH.filas - 2;
  if (alto > libre * .7) { w = +(w * libre * .7 / alto).toFixed(1); alto = altoDe(w, im); }
  const el = { tipo: 'imagen', img: im.id, orig: im.id, x: Math.round((gH.cols - w) / 2), y: Math.min(libreY(), Math.max(0, gH.filas - 1 - Math.ceil(alto))), w, h: alto };
  const p = pag(); (p.dibujos = p.dibujos || []).push(el); cambio(); editar('dibujos', p.dibujos.length - 1, true);
}
/* cambiar la foto de un elemento por otra (arreglada o nueva) sin moverlo: el ancho se queda y el alto sigue a la foto */
async function reemplazar(el, blob) {
  const im = await guardarImagen(blob); foto(); el.img = im.id; el.h = altoDe(el.w || 8, im); cambio(); return im;
}
async function blobDe(el) { const r = await DB.img(el.img); if (!r?.blob) throw new Error('No encontré la foto.'); return r.blob; }
let recorte = null;
const cargarRecorte = () => recorte || (recorte = import('../presentaciones/recorte.js'));
/* Cambiar color: la app de recolor en un marco, a pantalla completa, con Cancelar y Listo */
function cambiarColor(blob) {
  return new Promise((ok) => {
    const marco = h('iframe', { src: '../recolor/?incrustado', title: 'Cambiar color' }), est = h('p', { class: 'estado', role: 'status' }, 'Abriendo…');
    const listo = h('button', { class: 'btn', disabled: true }, ico('check'), 'Listo');
    const dlg = h('dialog', { class: 'externo', 'aria-label': 'Cambiar color' }, h('div', { class: 'externo-barra' }, h('button', { class: 'btn suave', onclick: () => fin(null) }, 'Cancelar'), h('b', {}, 'Color'), listo), est, marco);
    const fin = (r) => { dlg.close(); dlg.remove(); ok(r); };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); fin(null); });
    listo.onclick = async () => { listo.disabled = true; est.hidden = false; est.textContent = 'Guardando…'; try { fin(await marco.contentWindow.__color.exportar()); } catch (e) { est.textContent = 'No se pudo: ' + (e.message || e); listo.disabled = false; } };
    marco.addEventListener('load', async () => {
      try {
        for (let k = 0; k < 100 && !marco.contentWindow.__color?.abrir; k++) await pausa(50);
        await marco.contentWindow.__color.abrir(new File([blob], 'foto.' + (blob.type === 'image/png' ? 'png' : 'jpg'), { type: blob.type || 'image/png' }));
        est.hidden = true; listo.disabled = false;
      } catch { est.textContent = 'No abrió. Revisa tu internet.'; }
    });
    document.body.append(dlg); dlg.showModal();
  });
}
function hojaImagen(el, set, posicion) {
  const est = h('p', { class: 'estado', role: 'status' });
  const trabajo = (texto, f) => async (ev) => {
    const b = ev.currentTarget; b.disabled = true; est.className = 'estado'; est.textContent = texto;
    try { const r = await f(); est.textContent = r === false ? '' : 'Listo.'; est.className = r === false ? 'estado' : 'estado bien'; }
    catch (e) { est.textContent = 'No se pudo: ' + (e.message || e); est.className = 'estado mal'; }
    b.disabled = false;
  };
  const conRecorte = (modo, titulo) => trabajo('Abriendo…', async () => {
    const { recortar } = await cargarRecorte(); est.textContent = '';
    const r = await recortar(await blobDe(el), { modo, titulo }); if (!r) return false;
    await reemplazar(el, r.blob);
    if (modo !== 'fondo' && !el.estilo) { set('estilo', 'sticker'); estilos.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === 'sticker'))); marcarSombra(); }
  });
  const sombraDe = () => (el.sombra ?? (el.estilo === 'sticker' || el.estilo === 'pegada')) ? 'si' : 'no';
  const sombras = chips([['si', 'Sí'], ['no', 'No']], sombraDe(), (v) => set('sombra', v === 'si'));
  const marcarSombra = () => sombras.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === sombraDe())));
  const estilos = chips([['', 'Normal'], ['sticker', 'Sticker'], ['pegada', 'Pegada']], el.estilo || '', (v) => { set('estilo', v); marcarSombra(); });
  const acciones = h('div', { class: 'acciones-img' },
    boton('Quitar fondo', 'scissors', conRecorte('auto', 'Quitar el fondo'), 'suave'),
    boton('Fondo', 'image', conRecorte('fondo', 'Cambiar el fondo'), 'suave'),
    boton('Color', 'pipette', trabajo('Abriendo…', async () => { const f = await cambiarColor(await blobDe(el)); if (!f) return false; await reemplazar(el, f); }), 'suave'),
    boton('Otra foto', 'replace', () => elegirFoto((f) => trabajo('Guardando…', async () => { const im = await reemplazar(el, f); el.orig = im.id; })({ currentTarget: est })), 'suave'),
    boton('Original', 'rotate-ccw', trabajo('', async () => { if (el.img === el.orig) return false; const r = await DB.img(el.orig); if (!r) throw new Error('Ya no está.'); foto(); el.img = el.orig; IMG.has(el.orig) || IMG.set(el.orig, await createImageBitmap(r.blob)); el.h = altoDe(el.w, r); cambio(); }), 'suave'));
  const r0 = () => IMG.get(el.img);
  return [acciones, est,
    campo('Estilo', estilos),
    campo('Sombra', sombras),
    campo('Tamaño', pasos(el.w || 8, 2, hojaG().cols, .5, (v) => { const b = r0(); el.w = v; if (b) el.h = altoDe(v, { w: b.width, h: b.height }); cambio(); }, (v) => v + ' cuadros')),
    posicion()];
}

/* ══ JUNTAR PDFs ═════════════════════════════════════════════════════════════════════════════════
   Varios PDFs en uno: de cada uno las hojas que se digan (1, 3-7, 10…), en su tamaño de papel, y si se quiere
   «Escaneado» (Carlos, 3 dic: todos sus trabajos en un solo PDF, sin repetidos y como escaneados). Las hojas se
   leen con pdf.js (el mismo de Pluma, `caligrafia/vendor/`) y no salen del teléfono. */
let pdfjs = null;
async function cargarPdfjs() {
  if (pdfjs) return pdfjs;
  await new Promise((ok, mal) => { const sc = document.createElement('script'); sc.src = '../caligrafia/vendor/pdf.min.js'; sc.onload = ok; sc.onerror = () => mal(new Error('No cargó el lector de PDF.')); document.head.append(sc); });
  pdfjs = window.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = '../caligrafia/vendor/pdf.worker.min.js'; return pdfjs;
}
export function rangoHojas(txt, n) {    // «3-7, 10» → [3,4,5,6,7,10]; vacío = todas
  const t = String(txt || '').trim(); if (!t) return Array.from({ length: n }, (_, i) => i + 1);
  const out = [];
  for (const p of t.split(/[,\s]+/).filter(Boolean)) { const [a, b] = p.split('-').map((v) => parseInt(v, 10)); if (!Number.isFinite(a)) continue; for (let i = a; i <= (Number.isFinite(b) ? b : a); i++) if (i >= 1 && i <= n && !out.includes(i)) out.push(i); }
  return out;
}
$('b-juntar').onclick = () => {
  const lista = h('div', { class: 'juntar' }), est = h('p', { class: 'estado', role: 'status' }), barra = h('div', { class: 'progreso' }, h('i')), resultado = h('div', { class: 'acciones', hidden: true });
  const archivos = [];   // [{ file, doc, n, campo }]
  const fila = (a) => { a.campo = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'Todas', 'aria-label': 'Hojas de ' + a.file.name });
    const q = h('button', { class: 'ibtn', 'aria-label': 'Quitar', onclick: () => { archivos.splice(archivos.indexOf(a), 1); el.remove(); } }, ico('x'));
    const el = h('div', { class: 'jt-fila' }, h('span', {}, h('b', {}, a.file.name), h('small', {}, `${a.n} ${a.n === 1 ? 'hoja' : 'hojas'}`)), a.campo, q); return el; };
  const elegir = h('input', { type: 'file', accept: 'application/pdf', multiple: true, hidden: true, onchange: async (e) => {
    const fs = [...e.target.files]; e.target.value = ''; est.className = 'estado'; est.textContent = 'Abriendo…';
    try { const lib = await cargarPdfjs();
      for (const f of fs) { const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise; const a = { file: f, doc, n: doc.numPages }; archivos.push(a); lista.append(fila(a)); }
      est.textContent = '';
    } catch (er) { est.textContent = 'No se pudo abrir: ' + (er.message || er); est.className = 'estado mal'; }
  } });
  const sucio = h('input', { type: 'checkbox', role: 'switch' }); sucio.checked = AJ.escaneado !== false;
  const hacer = boton('Juntar', 'file-down', async (ev) => {
    const b = ev.currentTarget; if (!archivos.length) { est.textContent = 'Primero elige los PDFs.'; return; }
    b.disabled = true; resultado.hidden = true; est.className = 'estado';
    try {
      const tareas = archivos.flatMap((a) => rangoHojas(a.campo.value, a.n).map((p) => [a, p])), hojas = [];
      for (let k = 0; k < tareas.length; k++) {
        const [a, p] = tareas[k]; est.textContent = `Hoja ${k + 1} de ${tareas.length}…`; barra.firstChild.style.width = Math.round(k / tareas.length * 100) + '%'; await pausa(10);
        const pg = await a.doc.getPage(p), v1 = pg.getViewport({ scale: 1 }), esc = Math.min(200 / 72, 2600 / Math.max(v1.width, v1.height)), v = pg.getViewport({ scale: esc });
        const c = M.lienzo(Math.round(v.width), Math.round(v.height)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: x, viewport: v }).promise;
        if (sucio.checked) M.ensuciar(x, c.width, c.height, 500 + k, .7);
        const blob = c.convertToBlob ? await c.convertToBlob({ type: 'image/jpeg', quality: .85 }) : await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .85));
        hojas.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height, anchoPt: v1.width, altoPt: v1.height, paginaPt: [v1.width, v1.height] });
        c.width = c.height = 1;
      }
      barra.firstChild.style.width = '100%';
      const blob = await M.pdf(hojas), nombre = 'Juntos.pdf', url = URL.createObjectURL(blob), file = new File([blob], nombre, { type: 'application/pdf' });
      est.textContent = `Listo · ${hojas.length} hojas · ${(blob.size / 1048576).toFixed(1)} MB`; est.className = 'estado bien';
      const comparte = navigator.canShare?.({ files: [file] });
      resultado.replaceChildren(...[comparte ? boton('Compartir', 'upload', () => navigator.share({ files: [file], title: nombre }).catch(() => {})) : null,
        h('a', { class: 'btn ' + (comparte ? 'suave' : ''), href: url, download: nombre }, ico('download'), 'Guardar')].filter(Boolean));
      resultado.hidden = false;
    } catch (er) { est.textContent = 'No se pudo: ' + (er.message || er); est.className = 'estado mal'; }
    b.disabled = false;
  });
  abrirSheet('Juntar PDFs', [lista, elegir, boton('Elegir PDFs', 'plus', () => elegir.click(), 'suave'),
    h('p', { class: 'nota' }, 'En cada uno, qué hojas van: 1, 3-7, 10. Vacío = todas. Salen en ese orden.'),
    h('label', { class: 'interruptor' }, h('span', {}, h('b', {}, 'Escaneado'), h('small', {}, 'Papel gris, manchas y la hoja chueca')), sucio),
    barra, est, resultado], [hacer]);
};

/* ══ PDF ════════════════════════════════════════════════════════════════════════════════════════ */
$('b-pdf').onclick = () => {
  const est = h('p', { class: 'estado' }), barra = h('div', { class: 'progreso' }, h('i')), resultado = h('div', { class: 'acciones', hidden: true });
  const interruptor = (k, titulo, sub) => { const i = h('input', { type: 'checkbox', role: 'switch', onchange: (e) => { AJ[k] = e.target.checked; guardarAjustes(); pintarHoja(); } }); i.checked = !!AJ[k]; return h('label', { class: 'interruptor' }, h('span', {}, h('b', {}, titulo), sub ? h('small', {}, sub) : null), i); };
  const humano = h('input', { type: 'range', min: 0, max: 1, step: .1, value: AJ.imperfeccion, oninput: (e) => { AJ.imperfeccion = +e.target.value; guardarAjustes(); clearTimeout(tPintar); tPintar = setTimeout(() => pintarHoja(), 120); } });
  const hacer = boton('Hacer PDF', 'file-down', async (ev) => {
    const b = ev.currentTarget; b.disabled = true; resultado.hidden = true;
    try {
      const blob = await exportar((k, n) => { barra.firstChild.style.width = Math.round(k / n * 100) + '%'; est.textContent = `Hoja ${Math.min(k + 1, n)} de ${n}…`; });
      const nombre = (E.ed.apunte.titulo || 'Apunte').replace(/[\\/:*?"<>|]+/g, '').trim() + '.pdf', url = URL.createObjectURL(blob), file = new File([blob], nombre, { type: 'application/pdf' });
      est.textContent = `Listo · ${(blob.size / 1048576).toFixed(1)} MB`; est.className = 'estado bien';
      const comparte = navigator.canShare?.({ files: [file] });
      resultado.replaceChildren(...[      // replaceChildren escribe «null» como texto: se filtran los que no van
        comparte ? boton('Compartir', 'upload', () => navigator.share({ files: [file], title: nombre }).catch(() => {})) : null,
        h('a', { class: 'btn ' + (comparte ? 'suave' : ''), href: url, download: nombre }, ico('download'), 'Guardar')].filter(Boolean));
      resultado.hidden = false;
    } catch (e) { est.textContent = 'No se pudo: ' + (e.message || e); est.className = 'estado mal'; }
    b.disabled = false;
  });
  abrirSheet('PDF', [
    campo('Hoja', chips([['libreta', 'Libreta'], ['carta', 'Carta'], ['a4', 'A4']], AJ.tam, (v) => { AJ.tam = v; AJ.carta = v !== 'libreta'; guardarAjustes(); reacomodar(E.ed.apunte); cambio(); })),
    h('p', { class: 'nota' }, 'Imprime en «Tamaño real». Papel, orientación y margen, en Papel.'),
    campo('Calidad', chips([['normal', 'Normal'], ['alta', 'Alta']], AJ.calidad, (v) => { AJ.calidad = v; guardarAjustes(); })),
    campo('Letra humana', humano),
    interruptor('pluma', 'Tinta de pluma', 'La presión cambia y la tinta trae su granito'),
    interruptor('calcar', 'Para calcar', 'Todo en gris clarito para repasarlo con tu pluma'),
    interruptor('escaneado', 'Escaneado', 'Papel gris, manchas y la hoja chueca'),
    interruptor('vector', 'Papel vectorial', 'Rayas nítidas a cualquier zoom'),
    interruptor('encabezado', 'Encabezado', 'Días, fecha y tu nombre'),
    barra, est, resultado], [hacer]);
};
/* ══ LA MESA: tus apuntes como foto (hoja en perspectiva sobre una mesa, cuaderno abierto, pila o todas) ══════ */
/* qué hojas hacen falta para cada manera de enseñarlas */
function hojasDeMesa(modo, actual, n) {
  if (modo === 'todas') return [...Array(n).keys()];
  if (modo === 'abierto') { const i = actual % 2 === 0 ? actual : actual - 1; return [i, i + 1].filter((k) => k < n); }
  if (modo === 'pila') return [...[...Array(n).keys()].filter((k) => k !== actual).slice(-4), actual];
  return [actual];
}
/* pinta las hojas que hacen falta, a `ancho` pixeles cada una (con su tinta de pluma, como el PDF) */
async function pintarParaMesa(indices, ancho, cache) {
  const a = E.ed.apunte, cols = hojaG().W / 40, C = Math.max(6, Math.round(ancho / cols)), cfg = cfgHoja(C, { afilar: C > 40 }), g = M.geometria(cfg), out = [];
  for (const k of indices) {
    const llave = k + '|' + C;
    if (!cache.has(llave)) {
      const c = document.createElement('canvas'); c.width = g.W; c.height = g.H; const x = c.getContext('2d', { willReadFrequently: true });
      M.dibujarHoja(x, a.paginas[k], cfg, letraDe(a), k + 1);
      if (AJ.pluma && !AJ.calcar) M.pluma(x, g.W, g.H, 100 + k);
      if (AJ.calcar) M.calcar(x, g.W, g.H);
      cache.set(llave, c); await pausa(0);
    }
    out[k] = cache.get(llave);
  }
  return out;
}
$('b-mesa').onclick = async () => {
  await cargarImagenes(E.ed.apunte);
  const o = AJ.mesa = { modo: 'hoja', superficie: 'madera', sombra: true, angulo: 24, ...(AJ.mesa || {}) }, cache = new Map(), n = E.ed.apunte.paginas.length;
  const cv = h('canvas', { class: 'mesa-foto', role: 'img', 'aria-label': 'Tus apuntes sobre la mesa' }), est = h('p', { class: 'estado', 'aria-live': 'polite' }), resultado = h('div', { class: 'acciones', hidden: true });
  let turno = 0;
  /* se pinta fuera y se copia ya hecha: la foto nunca se ve en blanco al cambiar algo */
  const pinta = async () => {
    const mio = ++turno, r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round((r.width || 358) * dpr), H = Math.round(W * 1.25);
    const ancho = o.modo === 'todas' ? Math.max(160, W / Math.ceil(Math.sqrt(n)) * 1.1) : W * (o.modo === 'abierto' ? .5 : .85);
    const hojas = await pintarParaMesa(hojasDeMesa(o.modo, E.ed.pagina, n), ancho, cache), tex = await Mesa.textura(o.superficie);
    if (mio !== turno) return;
    const f = document.createElement('canvas'); f.width = W; f.height = H; Mesa.pintarMesa(f.getContext('2d'), W, H, hojas, E.ed.pagina, { ...o, superficie: tex });
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cv.getContext('2d').drawImage(f, 0, 0); resultado.hidden = true;
  };
  const cambia = (k) => (v) => { o[k] = v; guardarAjustes(); pinta(); };
  const sombra = h('input', { type: 'checkbox', role: 'switch', onchange: (e) => cambia('sombra')(e.target.checked) }); sombra.checked = o.sombra;
  let tA; const angulo = h('input', { type: 'range', min: 0, max: 45, step: 1, value: o.angulo, 'aria-label': 'Ángulo', oninput: (e) => { o.angulo = +e.target.value; guardarAjustes(); clearTimeout(tA); tA = setTimeout(pinta, 60); } });
  const guardarFoto = boton('Guardar foto', 'image-down', async (ev) => {
    const b = ev.currentTarget; b.disabled = true; est.textContent = 'Armando la foto…'; est.className = 'estado';
    try {
      const W = 1600, H = 2000, ancho = o.modo === 'todas' ? Math.max(320, W / Math.ceil(Math.sqrt(n)) * 1.1) : W * (o.modo === 'abierto' ? .5 : .85);
      const hojas = await pintarParaMesa(hojasDeMesa(o.modo, E.ed.pagina, n), ancho, cache), f = document.createElement('canvas'); f.width = W; f.height = H;
      Mesa.pintarMesa(f.getContext('2d'), W, H, hojas, E.ed.pagina, { ...o, superficie: await Mesa.textura(o.superficie) });
      const blob = await new Promise((ok) => f.toBlob(ok, 'image/jpeg', .9)), nombre = (E.ed.apunte.titulo || 'Apunte').replace(/[\\/:*?"<>|]+/g, '').trim() + ' - mesa.jpg';
      const file = new File([blob], nombre, { type: 'image/jpeg' }), url = URL.createObjectURL(blob), comparte = navigator.canShare?.({ files: [file] });
      resultado.replaceChildren(...[comparte ? boton('Compartir', 'upload', () => navigator.share({ files: [file], title: nombre }).catch(() => {})) : null,
        h('a', { class: 'btn ' + (comparte ? 'suave' : ''), href: url, download: nombre }, ico('download'), 'Descargar')].filter(Boolean));
      resultado.hidden = false; est.textContent = `Listo · ${Math.round(blob.size / 1024)} KB`; est.className = 'estado bien';
    } catch (e) { est.textContent = 'No se pudo: ' + (e.message || e); est.className = 'estado mal'; }
    b.disabled = false;
  });
  abrirSheet('Mesa', [cv,
    campo('Vista', chips(Object.entries(Mesa.MODOS), o.modo, cambia('modo'))),
    campo('Mesa', chips(Object.entries(Mesa.SUPERFICIES), o.superficie, cambia('superficie'))),
    campo('Ángulo', angulo),
    h('label', { class: 'interruptor' }, h('span', {}, h('b', {}, 'Sombra')), sombra),
    est, resultado], [guardarFoto]);
  await pinta();
};

async function exportar(avance) {
  await cargarImagenes(E.ed.apunte);
  const a = E.ed.apunte, C = AJ.calidad === 'alta' ? 80 : 40, cfg = cfgHoja(C, { afilar: C > 40 }), g = M.geometria(cfg), hojas = [];
  const paginaPt = g.paginaPt;
  for (let k = 0; k < a.paginas.length; k++) {
    avance(k, a.paginas.length); await pausa(30);
    const c = M.lienzo(g.W, g.H), x = c.getContext('2d', { willReadFrequently: true });
    const texto = []; cfg.texto = texto;
    /* papel vectorial: el papel en trazos del PDF y aquí sólo la tinta (no aplica a «calcar» ni a «escaneado», que
       cambian la hoja entera) */
    const vector = AJ.vector && !AJ.calcar && !AJ.escaneado; cfg.papelAparte = vector;
    M.dibujarHoja(x, a.paginas[k], cfg, letraDe(a), k + 1);
    if (AJ.pluma && !AJ.calcar) M.pluma(x, g.W, g.H, 100 + k);
    if (AJ.calcar) M.calcar(x, g.W, g.H);
    if (AJ.escaneado) M.ensuciar(x, g.W, g.H, 100 + k);
    const blob = c.convertToBlob ? await c.convertToBlob({ type: 'image/jpeg', quality: .92 }) : await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92));
    hojas.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: g.W, h: g.H, anchoPt: g.W * g.ptPorPx, altoPt: g.H * g.ptPorPx, paginaPt, texto, papel: vector ? M.papelPDF(a.paginas[k], cfg, letraDe(a)) : null });
    c.width = c.height = 1;                                     // suelta la memoria antes de la siguiente hoja
  }
  avance(a.paginas.length, a.paginas.length);
  return M.pdf(hojas);
}

/* ══ ARRANQUE ═══════════════════════════════════════════════════════════════════════════════════ */
async function intro() {
  const I = $('intro'); let visto = false; try { visto = sessionStorage.getItem('tintero-intro') === '1'; } catch { /* nada */ }
  if (visto || matchMedia('(prefers-reduced-motion: reduce)').matches) { I.remove(); return; }
  try { $('intro-logo').innerHTML = await (await fetch('marca/tintero.svg')).text(); } catch { /* sin logo */ }
  const fin = () => { if (!I.isConnected) return; I.classList.add('fuera'); setTimeout(() => I.remove(), 500); try { sessionStorage.setItem('tintero-intro', '1'); } catch { /* nada */ } };
  I.addEventListener('pointerdown', fin); requestAnimationFrame(() => I.classList.add('anda')); setTimeout(fin, 2700);
}
intro();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
pintarAjustes();
await document.fonts?.load('16px Archivo').catch(() => {});
await prepararLetra();
await cargarApuntes();
try { E.perfiles = (await DB.lee('perfiles')) || []; } catch { /* nada */ }
revisarCasa();
mostrar();
