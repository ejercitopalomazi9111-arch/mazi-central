/* ══════════════════════════════════════════════════════════════════════════
   EL MODO PNGTUBER (Carlos, 17 dic: «suma espacio para pngtubers: los que parpadean, abren la boca con tu micrófono y
   tienen otros elementos editables y animados como burbujas, fuego, pelo que se agita… eso lo configura el usuario»)
   ──────────────────────────────────────────────────────────────────────────
   Lo mejor de veadotube, PNGTuber Plus y PNGTuber Remix, metido en Porra:
   · 4 imágenes base: callado, hablando, parpadeo y hablando con parpadeo. La boca la abre TU micrófono.
   · rebote al empezar a hablar, respiración en reposo y, con cámara, parpadea cuando tú parpadeas y se ladea contigo.
   · partes sueltas (pelo, orejas, lentes, lo que sea) que flotan, rebotan, giran, tiemblan, laten o se mecen con física.
   · efectos que no necesitan imagen: burbujas, fuego, chispas y cristales de la casa.
   · trajes: cada parte o efecto puede ser de un traje (1 a 9) y las teclas 1–9 los cambian en vivo.
   Sale como un lienzo transparente vestido de video, igual que la VTuber: el live, los clips y la compu que repite lo
   usan sin saber que no es una cámara. Todo vive en esta compu (IndexedDB); se exporta e importa en un archivo.
   ═════════════════════════════════════════════════════════════════════════ */

const BASE = new URL('../arte/pngtuber/mazi/', import.meta.url).href;
export const ESTADOS = { callado: 'Callado', hablando: 'Habla', parpadeo: 'Parpadea', hablandoParpadeo: 'Ambos' };
export const ANIMS = { nada: 'Quieta', flota: 'Flota', rebota: 'Rebota', gira: 'Gira', tiembla: 'Tiembla', late: 'Late', pelo: 'Pelo' };
export const CUANDO = { siempre: 'Siempre', hablando: 'Hablando', callado: 'Callado', parpadeo: 'Parpadeo' };
export const EFECTOS = { burbujas: 'Burbujas', fuego: 'Fuego', chispas: 'Chispas', cristales: 'Cristales' };
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const azar = (a, b) => a + Math.random() * (b - a);

/** El de fábrica: la VTuber de la casa en 5 imágenes (arte/pngtuber/receta.mjs), con el pelito parado aparte para que
    se meza y cristales de la casa flotando. */
export function paqueteCasa() {
  return {
    v: 1, nombre: 'Mazi', sensib: .55, rebote: .55, ancho: 720, alto: 960, traje: 1,
    base: cara('callado', 'hablando', 'parpadeo', 'hablando-parpadeo'),
    /* las caras: con las teclas 2 a 5 en el live (1 regresa a la normal) */
    caras: { 2: cara('feliz'), 3: cara('enojada'), 4: cara('triste'), 5: cara('sorprendida') },
    partes: [{ id: 'ahoge', nombre: 'Pelito', img: BASE + 'ahoge.webp', x: .5, y: .5, escala: 1, delante: true, cuando: 'siempre', anim: 'pelo', fuerza: .75, traje: 0, px: .4966, py: .0803 }],
    efectos: [{ id: 'cris', tipo: 'cristales', x: .5, y: .3, fuerza: .55, cuando: 'siempre', traje: 0 }],
  };
}
/* las 4 imágenes de una cara; con un nombre (feliz, enojada…) usa feliz-callado.webp, etc. */
function cara(a, b, c, d) { const n = b ? null : a; const q = (e) => BASE + (n ? `${n}-${e}` : e) + '.webp';
  return n ? { callado: q('callado'), hablando: q('hablando'), parpadeo: q('parpadeo'), hablandoParpadeo: q('hablando-parpadeo') }
    : { callado: BASE + a + '.webp', hablando: BASE + b + '.webp', parpadeo: BASE + c + '.webp', hablandoParpadeo: BASE + d + '.webp' }; }

/* ── lo guardado en la compu: el paquete (JSON) y sus imágenes (Blob) ── */
function base() { return new Promise((ok, mal) => { const r = indexedDB.open('porra-png', 1); r.onupgradeneeded = () => { r.result.createObjectStore('imgs'); r.result.createObjectStore('paquete'); }; r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
const pedir = (db, almacen, modo, fn) => new Promise((ok, mal) => { const t = db.transaction(almacen, modo), q = fn(t.objectStore(almacen)); t.oncomplete = () => ok(q?.result); t.onerror = () => mal(t.error); });
export async function leerPaquete() { try { const db = await base(); return (await pedir(db, 'paquete', 'readonly', (s) => s.get('actual'))) || null; } catch { return null; } }
/* lo que empieza con «_» es de la pantalla (cajas, contadores), no se guarda */
const limpio = (p) => JSON.parse(JSON.stringify(p, (k, v) => (k.startsWith('_') ? undefined : v)));
export async function guardarPaquete(p) { const db = await base(); await pedir(db, 'paquete', 'readwrite', (s) => s.put(limpio(p), 'actual')); }
export async function borrarPaquete() { try { const db = await base(); await pedir(db, 'paquete', 'readwrite', (s) => s.delete('actual')); } catch {} }
/** Guarda una imagen y regresa su referencia («idb:…»), que es lo que va en el paquete. */
export async function guardarImagen(blob) { const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); const db = await base(); await pedir(db, 'imgs', 'readwrite', (s) => s.put(blob, id)); return 'idb:' + id; }
async function blobDe(ref) { if (!/^idb:/.test(ref || '')) return null; const db = await base(); return pedir(db, 'imgs', 'readonly', (s) => s.get(ref.slice(4))); }
const urls = new Map();
/** La dirección con la que se pinta una referencia (las de la compu se vuelven object URL una sola vez). */
export async function urlDe(ref) {
  if (!ref) return null; if (!/^idb:/.test(ref)) return ref; if (urls.has(ref)) return urls.get(ref);
  const b = await blobDe(ref).catch(() => null); if (!b) return null; const u = URL.createObjectURL(b); urls.set(ref, u); return u;
}
const aDatos = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
/** Un archivo con todo adentro (imágenes incluidas) para llevarlo a otra compu o respaldarlo. */
export async function exportarPaquete(p) {
  const copia = limpio(p), ref = async (r) => { if (!r) return r; if (/^idb:/.test(r)) { const b = await blobDe(r); return b ? aDatos(b) : null; }
    if (/^data:/.test(r)) return r; try { const b = await (await fetch(r)).blob(); return aDatos(b); } catch { return r; } };
  for (const k of Object.keys(copia.base || {})) copia.base[k] = await ref(copia.base[k]);
  for (const c of Object.values(copia.caras || {})) for (const k of Object.keys(c)) c[k] = await ref(c[k]);
  for (const x of copia.partes || []) x.img = await ref(x.img);
  return JSON.stringify({ porraPngtuber: 1, ...copia });
}
/** Lee un archivo exportado; sus imágenes se guardan en esta compu. */
export async function importarPaquete(texto) {
  const j = JSON.parse(texto); if (!j || !j.porraPngtuber || !j.base) throw new Error('Ese archivo no es un PNGTuber de Porra');
  delete j.porraPngtuber; const guarda = async (r) => (/^data:/.test(r || '') ? guardarImagen(await (await fetch(r)).blob()) : r);
  for (const k of Object.keys(j.base)) j.base[k] = await guarda(j.base[k]);
  for (const c of Object.values(j.caras || {})) for (const k of Object.keys(c)) c[k] = await guarda(c[k]);
  for (const x of j.partes || []) x.img = await guarda(x.img);
  j.partes ||= []; j.efectos ||= []; return j;
}

export class PNGTuber {
  constructor({ ancho = 360, alto = 480 } = {}) {
    this.lienzo = document.createElement('canvas'); this.lienzo.width = ancho; this.lienzo.height = alto;
    this.g = this.lienzo.getContext('2d');
    this.img = new Map(); this.estadoParte = new Map(); this.particulas = []; this.traje = 1;
    this.e = { habla: false, nivel: 0, ultimaVoz: -9, parp: false, proxParp: 1.5, parpHasta: 0, y: 0, vy: 0, giro: 0, giroV: 0 };
    this.t0 = performance.now() / 1000; this.prev = this.t0;
  }
  /** Carga un paquete (y sus imágenes). Sin nada, el de fábrica. */
  async cargar(p = null) {
    p = p || paqueteCasa(); this.p = p; this.traje = p.traje || 1;
    const refs = [...Object.values(p.base || {}), ...Object.values(p.caras || {}).flatMap((c) => Object.values(c)), ...(p.partes || []).map((x) => x.img)].filter(Boolean);
    await Promise.all(refs.map((r) => this.imagen(r)));
    const b = this.img.get(p.base?.callado);
    if (b && (!p.ancho || !p.alto)) { p.ancho = b.naturalWidth; p.alto = b.naturalHeight; }
    return this;
  }
  async imagen(ref) {
    if (!ref || this.img.has(ref)) return this.img.get(ref);
    const u = await urlDe(ref); if (!u) return null;
    const im = new Image(); im.decoding = 'async'; im.src = u;
    try { await im.decode(); } catch { return null; }
    this.img.set(ref, im); return im;
  }
  seguir(vigia) { this.vigia = vigia; return this; }
  ponerTraje(n) { this.traje = n; }
  /** El acomodo: el cuadro del paquete cabe en el lienzo, pegado abajo y con aire arriba para el rebote. */
  marco() {
    const W = this.lienzo.width, H = this.lienzo.height, pw = this.p?.ancho || 720, ph = this.p?.alto || 960;
    const k = Math.min(W / pw, (H * .93) / ph); return { k, x0: (W - pw * k) / 2, y0: H - ph * k, pw, ph };
  }
  /** De un punto del lienzo a coordenadas del cuadro (0 a 1), sin rebote ni giro: para el editor. */
  aCuadro(x, y) { const m = this.marco(); return [(x - m.x0) / (m.pw * m.k), (y - m.y0) / (m.ph * m.k)]; }
  visible(x) {
    if (x.traje && x.traje !== this.traje) return false;
    const c = x.cuando || 'siempre', e = this.e;
    return c === 'siempre' || (c === 'hablando' && e.habla) || (c === 'callado' && !e.habla) || (c === 'parpadeo' && e.parp);
  }
  /** Lee el micrófono y la cara, y mueve los resortes. */
  leer(t, dt) {
    const e = this.e, p = this.p, st = this.vigia?.estado || {};
    /* el micrófono: vigía mide decibeles cada 50 ms; la sensibilidad mueve el umbral de −20 a −62 dB */
    const umbral = -20 - (p.sensib ?? .55) * 42, db = this.dbForzado ?? (Number.isFinite(st.db) ? st.db : -90);
    e.nivel = cl((db - umbral) / 18);
    if (db > umbral) e.ultimaVoz = t;
    const antes = e.habla; e.habla = t - e.ultimaVoz < .16;
    /* parpadeo: con cara a la vista, el tuyo; si no, uno solo cada 2 a 6 segundos */
    if (st.cara && st.gestos && Number.isFinite(st.gestos.parp)) e.parp = st.gestos.parp > .5;
    else { if (t > e.proxParp) { e.parpHasta = t + .12; e.proxParp = t + azar(2, 6); } e.parp = t < e.parpHasta; }
    /* el rebote al empezar a hablar (veadotube) y un poquito más mientras suena fuerte */
    const reb = p.rebote ?? .55;
    if (e.habla && !antes) e.vy = -620 * reb - 180 * e.nivel * reb;
    e.vy += 2600 * dt; e.y += e.vy * dt; if (e.y > 0) { e.y = 0; e.vy = e.habla && e.nivel > .55 ? -160 * reb * e.nivel : 0; }
    /* se ladea contigo si hay cara; si no, se mece apenitas */
    let objetivo = Math.sin(t * .6) * .025;
    if (st.cara && st.matriz) { const m = st.matriz, roll = Math.atan2(m[1], m[0]); objetivo = cl(-roll, -.35, .35); }
    const giroAntes = e.giro; e.giro += (objetivo - e.giro) * (1 - Math.pow(.004, dt)); e.giroV = (e.giro - giroAntes) / Math.max(dt, 1e-3);
  }
  /** Un cuadro. */
  paso() {
    const ahora = performance.now() / 1000, dt = Math.min(.05, ahora - this.prev), t = ahora - this.t0; this.prev = ahora;
    const g = this.g, W = this.lienzo.width, H = this.lienzo.height; g.clearRect(0, 0, W, H);
    if (!this.p) return;
    this.leer(t, dt);
    const e = this.e, m = this.marco(), base = (this.p.caras && this.p.caras[this.traje]) || this.p.base || {};
    const ref = e.habla && e.parp ? (base.hablandoParpadeo || base.hablando || base.parpadeo || base.callado)
      : e.habla ? (base.hablando || base.callado) : e.parp ? (base.parpadeo || base.callado) : base.callado;
    const img = this.img.get(ref) || this.img.get(base.callado);
    this.ultimo = img === this.img.get(ref) ? ref : base.callado;
    /* todo el avatar: rebote, respiración y ladeo, con el pivote abajo al centro */
    const resp = 1 + Math.sin(t * 2.1) * .012, apla = e.y < -1 ? 1 + cl(-e.vy / 4000, -.04, .05) : 1;
    g.save(); g.translate(W / 2, H + e.y); g.rotate(e.giro); g.scale(1 / Math.sqrt(apla), resp * apla); g.translate(-W / 2, -H);
    const partes = this.p.partes || [];
    for (const x of partes) if (!x.delante && this.visible(x)) this.pintarParte(x, t, dt, m);
    if (img) g.drawImage(img, m.x0, m.y0, m.pw * m.k, m.ph * m.k);
    for (const x of partes) if (x.delante !== false && this.visible(x)) this.pintarParte(x, t, dt, m);
    for (const x of this.p.efectos || []) this.efecto(x, t, dt, m, this.visible(x));
    this.pintarParticulas(dt);
    if (this.elegido) this.marcarElegido(m);
    g.restore();
  }
  pintarParte(x, t, dt, m) {
    const im = this.img.get(x.img); if (!im) return;
    const g = this.g, f = x.fuerza ?? .5, s = this.estadoParte.get(x.id) || { a: 0, v: 0, fase: Math.random() * 6 }; this.estadoParte.set(x.id, s);
    let dx = 0, dy = 0, rot = 0, esc = 1;
    if (x.anim === 'flota') dy = Math.sin(t * 1.6 + s.fase) * 16 * f;
    else if (x.anim === 'rebota') dy = -Math.abs(Math.sin(t * 3 + s.fase)) * 22 * f;
    else if (x.anim === 'gira') rot = t * (.5 + 2.5 * f);
    else if (x.anim === 'tiembla') { const a = (this.e.habla ? 7 : 1.5) * f; dx = azar(-a, a); dy = azar(-a, a); }
    else if (x.anim === 'late') esc = 1 + (.03 + .22 * this.e.nivel) * f * (.6 + .4 * Math.sin(t * 7));
    else if (x.anim === 'pelo') {
      /* un resorte con freno: lo empujan el rebote y el ladeo, y un viento suavecito; se agita y se calma solo */
      const empuje = this.e.vy * .045 + this.e.giroV * 8 + Math.sin(t * 1.3 + s.fase) * 1.2;
      const n = Math.max(1, Math.ceil(dt / .016)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-60 * s.a - 5 * s.v + empuje * (1 + 2 * f)) * h; s.a += s.v * h; }
      s.a = cl(s.a, -1.1, 1.1); rot = s.a * (.4 + .6 * f);
    }
    const w = im.naturalWidth * m.k * (x.escala ?? 1), h = im.naturalHeight * m.k * (x.escala ?? 1);
    const cx = m.x0 + (x.x ?? .5) * m.pw * m.k + dx * m.k, cy = m.y0 + (x.y ?? .5) * m.ph * m.k + dy * m.k;
    const px = x.px ?? .5, py = x.py ?? (x.anim === 'pelo' ? 0 : .5);
    /* el pivote (de donde gira o se mece) es un punto de la imagen; el centro va en (x, y) */
    const ox = cx - w / 2 + px * w, oy = cy - h / 2 + py * h;
    g.save(); g.translate(ox, oy); g.rotate(rot + (x.giro || 0)); g.scale(esc, esc); g.drawImage(im, -px * w, -py * h, w, h); g.restore();
    x._caja = [cx - w / 2, cy - h / 2, w, h];
  }
  /* ── los efectos: partículas pintadas, no imágenes ── */
  efecto(x, t, dt, m, vivo) {
    const cx = m.x0 + (x.x ?? .5) * m.pw * m.k, cy = m.y0 + (x.y ?? .5) * m.ph * m.k, f = x.fuerza ?? .5, k = m.k / .5;
    x._caja = [cx - 24, cy - 24, 48, 48];
    if (x.tipo === 'cristales') { this.cristales(x, t, cx, cy, f, k, vivo); return; }
    if (!vivo) return;
    const tasa = { burbujas: 3 + 6 * f, fuego: 30 + 60 * f, chispas: 8 + 30 * f }[x.tipo] || 0;
    x._acum = (x._acum || 0) + tasa * dt * (this.e.habla && x.tipo !== 'fuego' ? 1.6 : 1);
    while (x._acum >= 1) { x._acum--; this.particulas.push(this.nueva(x.tipo, cx, cy, f, k)); }
    if (this.particulas.length > 600) this.particulas.splice(0, this.particulas.length - 600);
  }
  nueva(tipo, cx, cy, f, k) {
    if (tipo === 'burbujas') return { tipo, x: cx + azar(-30, 30) * k, y: cy, vx: azar(-8, 8) * k, vy: azar(-70, -35) * k, r: azar(4, 11) * k * (.7 + f * .6), vida: azar(2.4, 4), t: 0, fase: Math.random() * 6 };
    if (tipo === 'fuego') return { tipo, x: cx + azar(-14, 14) * k * (.6 + f), y: cy, vx: azar(-12, 12) * k, vy: azar(-130, -60) * k * (.6 + f * .8), r: azar(6, 14) * k * (.6 + f * .7), vida: azar(.45, .95), t: 0 };
    const a = Math.random() * Math.PI * 2, v = azar(60, 180) * k; return { tipo, x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * k, r: azar(1.2, 2.6) * k, vida: azar(.3, .8), t: 0, morado: Math.random() < .5 };
  }
  pintarParticulas(dt) {
    const g = this.g, vivas = [];
    for (const q of this.particulas) {
      q.t += dt; if (q.t > q.vida) { if (q.tipo === 'burbujas') this.reventar(q); continue; }
      const u = q.t / q.vida; q.x += q.vx * dt; q.y += q.vy * dt; vivas.push(q);
      if (q.tipo === 'burbujas') {
        const x = q.x + Math.sin(q.t * 3 + q.fase) * 6, a = u < .1 ? u * 10 : 1;
        g.save(); g.globalAlpha = .85 * a; g.fillStyle = 'rgba(190,225,255,.16)'; g.strokeStyle = 'rgba(240,250,255,.8)'; g.lineWidth = Math.max(1, q.r * .12);
        g.beginPath(); g.arc(x, q.y, q.r, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - q.r * .38, q.y - q.r * .38, q.r * .22, 0, Math.PI * 2); g.fill(); g.restore();
      } else if (q.tipo === 'aro') {
        g.save(); g.globalAlpha = 1 - u; g.strokeStyle = 'rgba(240,250,255,.9)'; g.lineWidth = 1.2; g.beginPath(); g.arc(q.x, q.y, q.r * (1 + u * 1.2), 0, Math.PI * 2); g.stroke(); g.restore();
      } else if (q.tipo === 'fuego') {
        q.vx *= .96; const r = q.r * (1 - u * .8), col = u < .25 ? [255, 236, 150] : u < .55 ? [255, 150, 40] : [220, 50, 30];
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - u) * .55;
        const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fill(); g.restore();
      } else if (q.tipo === 'chispas') {
        q.vy += 260 * dt; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - u; g.strokeStyle = q.morado ? '#C77DFF' : '#FFD23F'; g.lineWidth = q.r;
        g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * .035, q.y - q.vy * .035); g.stroke(); g.restore();
      }
    }
    this.particulas = vivas;
  }
  reventar(q) { this.particulas.push({ tipo: 'aro', x: q.x, y: q.y, vx: 0, vy: 0, r: q.r, vida: .25, t: 0 }); }
  /** Los cristales de la casa: seis rombos morados que flotan y giran alrededor del punto. */
  cristales(x, t, cx, cy, f, k, vivo) {
    const g = this.g; x._fade = cl((x._fade ?? 0) + (vivo ? .05 : -.05)); if (!x._fade) return;
    for (let i = 0; i < 6; i++) {
      const a = t * (.35 + .25 * f) + i * Math.PI / 3, rx = (95 + 25 * f) * k, ry = 34 * k;
      const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry + Math.sin(t * 1.4 + i) * 10 * k, delante = Math.sin(a) > 0;
      const s = (7 + (i % 3) * 2.2) * k * (delante ? 1.1 : .8), giro = Math.cos(t * 1.8 + i * 1.3);
      g.save(); g.globalAlpha = x._fade * (delante ? .95 : .55); g.translate(px, py); g.scale(Math.max(.12, Math.abs(giro)), 1);
      const gr = g.createLinearGradient(0, -s * 1.6, 0, s * 1.6); gr.addColorStop(0, '#F3E8FF'); gr.addColorStop(.45, '#C77DFF'); gr.addColorStop(1, '#6A12C9');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -s * 1.6); g.lineTo(s, 0); g.lineTo(0, s * 1.6); g.lineTo(-s, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -s * 1.6); g.lineTo(0, s * 1.6); g.stroke(); g.restore();
    }
  }
  /** En el editor: el elegido lleva un marco amarillo. */
  marcarElegido() {
    const c = this.elegido?._caja; if (!c) return; const g = this.g;
    g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#FFD23F'; g.lineWidth = 2; g.strokeRect(c[0], c[1], c[2], c[3]); g.restore();
  }
  /** ¿Qué parte o efecto está debajo de este punto del lienzo? (para elegir tocando) */
  queHay(x, y) {
    /* primero el que ya está elegido (para poder arrastrarlo aunque haya otro encima), luego las partes de arriba
       hacia abajo y al final los efectos */
    const todos = [this.elegido, ...[...(this.p?.partes || [])].reverse(), ...(this.p?.efectos || [])].filter(Boolean);
    return todos.find((o) => o._caja && x >= o._caja[0] && x <= o._caja[0] + o._caja[2] && y >= o._caja[1] && y <= o._caja[1] + o._caja[3]) || null;
  }
  /** El avatar listo para pintarse con su transparencia: el lienzo mismo, vestido de video (como la VTuber). */
  fuente() {
    const correr = () => { if (this.parado) return; this.paso(); this.hilo = requestAnimationFrame(correr); }; correr();
    const c = this.lienzo; Object.defineProperties(c, { videoWidth: { get: () => c.width, configurable: true }, videoHeight: { get: () => c.height, configurable: true }, readyState: { get: () => 4, configurable: true } });
    return c;
  }
  parar() { this.parado = true; cancelAnimationFrame(this.hilo); }
}
