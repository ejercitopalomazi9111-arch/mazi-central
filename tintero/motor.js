/* TINTERO · el motor
   Escribe hojas de apuntes con la letra de una persona (su perfil del Taller de letra) sobre la cuadrícula de
   su cuaderno, y dibuja a pulso lo que lleva un apunte: marcatextos, subrayados, recuadros, viñetas, iconos,
   gráficas, tablas, fórmulas y adornos. Nada sale perfecto: la mano no lo es.
   Es el mismo formato de hoja que la herramienta de Python de `palomazi` (bloques + dibujos), así que las hojas
   que ya existen se abren aquí tal cual. Todo corre en el teléfono: la letra nunca sale de él. */

/* ── azar con semilla ──────────────────────────────────────────────────────────────────────────────── */
/* «Otra versión»: la semilla del apunte se mezcla en cada hash mientras se pinta su hoja; la misma semilla da
   siempre la misma hoja. Los huecos entre letras (que deciden dónde se parte un renglón) no la usan, para que
   el acomodo no cambie entre versiones. */
let SAL = '';
export function hash(s) { return hashCrudo(String(s) + SAL); }
function hashCrudo(s) {
  let h = 2166136261 >>> 0; s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export function azar(sem) {
  let a = (typeof sem === 'number' ? sem : hash(sem)) >>> 0 || 1;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, u: (a, b) => a + (b - a) * f(), elige: (l) => l[Math.floor(f() * l.length) % l.length], si: (p) => f() < p };
}
const unid = (h, n = 1000) => (h % n) / (n / 2) - 1;            // de un hash a [-1, 1)
function ruido(r, n = 6) {                                      // curva suave de -1 a 1 a lo largo de t∈[0,1]
  const k = Array.from({ length: n + 1 }, () => r.u(-1, 1));
  return (t) => { const x = Math.min(.9999, Math.max(0, t)) * n, i = Math.floor(x); let u = x - i; u = u * u * (3 - 2 * u); return k[i] * (1 - u) + k[i + 1] * u; };
}
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/* ── colores ───────────────────────────────────────────────────────────────────────────────────────── */
export const TINTAS = { negro: [35, 35, 45], azul: [40, 90, 200], rojo: [200, 40, 50], verde: [30, 130, 70], vino: [125, 25, 55], rosa: [225, 80, 150], cafe: [150, 85, 30], morado: [110, 60, 190] };
export const MARCAS = { rosa: [255, 70, 160], amarillo: [245, 230, 0], naranja: [255, 150, 30], verde: [60, 200, 70], azul: [40, 150, 255], morado: [150, 80, 230], turquesa: [0, 200, 200], rojo: [230, 50, 60] };
/* Las plumas: el tipo cambia cómo se ve la tinta; el grosor es el de la punta, en milímetros de verdad. */
export const PLUMAS = {
  bolita: { nombre: 'Bolígrafo', aa: 1.0 },    // de bolita: la tinta se raspa, el trazo trae granito y a veces se salta
  gel:    { nombre: 'Gel', aa: .9 },           // pareja y brillante, orilla limpia
  fuente: { nombre: 'Fuente', aa: 1.5 },       // pluma fuente: la tinta se encharca en la orilla y se corre tantito
  fino:   { nombre: 'Fino', aa: .8 },          // punto fino (micropunta): línea exacta
  plumon: { nombre: 'Plumón', aa: 1.1 },       // plumón: grueso, plano, un poco transparente
  lapiz:  { nombre: 'Lápiz', aa: 1.2 },        // grafito gris, con el grano del papel
};
/** El color que deja cada tipo de pluma con la tinta elegida. */
const BOLITA = { '40,90,200': [42, 55, 128], '35,35,45': [32, 32, 40], '200,40,50': [178, 42, 52], '30,130,70': [32, 108, 62] };
export function tono(col, tipo) {
  if (tipo === 'lapiz') return [78, 78, 86];
  if (tipo === 'bolita' && BOLITA[String(col)]) return BOLITA[String(col)];   // la tinta de bolita es más apagada (la azul, casi marino)
  if (tipo === 'bolita') return col.map((v) => Math.round(v + (235 - v) * .08));
  if (tipo === 'fuente') return col.map((v) => Math.round(v * .86));
  return col;
}
/* La línea que deja de verdad cada pluma (mm de punta × cuánto marca): una de bolita de 0.7 no hace una raya de
   0.7 mm. Se compara contra la pluma con la que se escribió la hoja del perfil (la de Sandra: punto fino). */
const MARCA = { fino: .75, bolita: .6, gel: .8, fuente: .75, plumon: .95, lapiz: .85 };
export const linea = (p) => (p?.mm ?? .4) * (MARCA[p?.tipo] ?? .8);
export const GROSORES = [0.3, 0.5, 0.7, 1.0, 1.6, 2.5];
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const colorDe = (n, def) => MARCAS[n] || TINTAS[n] || def;

/* ── lienzos ───────────────────────────────────────────────────────────────────────────────────────── */
export function lienzo(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(Math.max(1, w | 0), Math.max(1, h | 0));
  const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c;
}

/* ══ LA LETRA ════════════════════════════════════════════════════════════════════════════════════════
   Perfil del Taller: { format:'taller-caligrafico-perfil', profile:{ name, xh, glyphs:{ ch:[{w,h,base,src}] } } }.
   `base` es dónde cae la línea base dentro del glifo (pixeles desde arriba). */
export async function cargarLetra(perfil) {
  const P = perfil.profile || perfil, G = new Map();
  const leer = (src) => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = src; });
  for (const [ch, vs] of Object.entries(P.glyphs || {})) {
    const lista = [];
    for (const v of vs) {
      if (!v.src) continue;
      const im = await leer(v.src), c = lienzo(im.width, im.height), x = c.getContext('2d');
      x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data;
      const a = new Uint8ClampedArray(im.width * im.height);
      for (let i = 0; i < a.length; i++) { const lum = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; a[i] = d[i * 4 + 3] < 250 ? d[i * 4 + 3] : 255 - lum; }
      lista.push({ w: im.width, h: im.height, base: v.base ?? im.height - 2, a, id: v.id || ch + lista.length });
    }
    if (lista.length) G.set(ch, lista);
  }
  const caps = [...'HEILT'].flatMap((c) => (G.get(c) || []).map((v) => v.base - 1));
  const cap = caps.length ? caps.reduce((s, x) => s + x, 0) / caps.length : (P.xh || 17) * 1.65;
  // el grosor natural de su trazo (px del glifo): 2·área/perímetro, la mediana de sus letras
  const gs = [];
  for (const ch of 'aeonmrsuclidtbhp') for (const v of G.get(ch) || []) {
    let area = 0, borde = 0; const A = v.a, w = v.w;
    for (let y = 1; y < v.h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (A[i] > 110) { area++; if (A[i - 1] <= 110 || A[i + 1] <= 110 || A[i - w] <= 110 || A[i + w] <= 110) borde++; } }
    if (borde > 4) gs.push(2 * area / borde);
  }
  gs.sort((a, b) => a - b);
  const trazo = gs.length ? gs[gs.length >> 1] : cap * .1;
  return { nombre: P.name || 'Mi letra', G, cap, xh: P.xh || cap * .6, trazo, plumas: P.plumas || null, tipoPluma: P.tipoPluma || null,
    plumaHoja: P.plumaHoja || { tipo: 'gel', mm: .5 }, alto: P.alto || .8, renglon: P.renglon || 2,
    espaciado: P.espaciado || .13, palabra: P.palabra || .8, soltura: P.soltura ?? 1, propia: true };
}

/** Una letra de muestra hecha con una fuente del sistema (para probar la app antes de cargar la propia). */
export async function letraDeMuestra(fuente = '"Segoe Print","Bradley Hand","Comic Sans MS",cursive') {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:¿?¡!()-+=/*<>"\'áéíóúÁÉÍÓÚñÑüı%$#@[]{}';
  const glyphs = {};
  for (const ch of chars) {
    const c = lienzo(60, 60), x = c.getContext('2d'); x.font = `38px ${fuente}`; x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
    x.fillText(ch, 10, 42);
    const d = x.getImageData(0, 0, 60, 60).data; let x0 = 60, x1 = -1, y0 = 60, y1 = -1;
    for (let y = 0; y < 60; y++) for (let xx = 0; xx < 60; xx++) if (d[(y * 60 + xx) * 4 + 3] > 20) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) continue;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(59, x1 + 2); y1 = Math.min(59, y1 + 2);
    const o = lienzo(x1 - x0, y1 - y0); o.getContext('2d').drawImage(c, -x0, -y0);
    const src = o.convertToBlob ? await o.convertToBlob().then((b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); })) : o.toDataURL();
    glyphs[ch] = [{ w: x1 - x0, h: y1 - y0, base: 42 - y0, src }];
  }
  const L = await cargarLetra({ profile: { name: 'Letra de muestra', xh: 17, glyphs } }); L.propia = false; return L;
}

/* ── el campo de distancia de cada letra ──────────────────────────────────────────────────────────────
   Con él la letra se agranda sin escalones y se le pone cualquier grosor de pluma: positivo adentro de la tinta,
   negativo afuera, en pixeles del glifo. Se calcula una vez por glifo (transformada de distancia exacta). */
function edt1(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s2 = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s2 <= z[k]) { k--; s2 = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s2; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function edt(es, W, H) {             // distancia al pixel «es» más cercano, para cada pixel
  const INF = 1e12, D = new Float64Array(W * H), n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = es[y * W + x] ? 0 : INF; edt1(f, H, d, v, z); for (let y = 0; y < H; y++) D[y * W + x] = d[y]; }
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = D[y * W + x]; edt1(f, W, d, v, z); for (let x = 0; x < W; x++) D[y * W + x] = Math.sqrt(d[x]); }
  return D;
}
const PAD = 12;
function campoDe(v) {
  if (v.sdf) return v.sdf;
  const W = v.w + 2 * PAD, H = v.h + 2 * PAD, adentro = new Uint8Array(W * H), afuera = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = x - PAD, gy = y - PAD, a = gx >= 0 && gy >= 0 && gx < v.w && gy < v.h ? v.a[gy * v.w + gx] : 0;
    if (a > 100) adentro[y * W + x] = 1; else afuera[y * W + x] = 1;
  }
  const din = edt(afuera, W, H), dout = edt(adentro, W, H), S = new Float32Array(W * H);
  for (let i = 0; i < S.length; i++) S[i] = adentro[i] ? din[i] - .5 : .5 - dout[i];
  return (v.sdf = { S, W, H });
}

/* ── la mano que escribe ──────────────────────────────────────────────────────────────────────────── */
export class Mano {
  /** cap: alto de la mayúscula en pixeles. imp: 0–1, qué tan humana (tamaño, altura, inclinación, espacios). */
  /** pluma: { tipo, mm } y pxmm (pixeles por milímetro de la hoja): con eso el trazo sale del grosor de esa pluma.
      inclina: más inclinada (prisa). */
  constructor(letra, cap, { imp = 0, afilar = false, pluma = null, pxmm = 0, inclina = 0 } = {}) {
    this.pluma = pluma ? pluma : null; this.pxmm = pxmm; this.inclina = inclina;
    // una pluma más gruesa que la de su hoja: primero la letra crece (como cuando uno escribe con plumón) y luego el
    // trazo engorda lo que falta, sin pasar de un trazo/alto que tape los huecos de la letra
    this.f = this.pluma && this.pluma.mm != null ? linea(this.pluma) / linea(letra.plumaHoja) : 1;
    const r0 = letra.trazo / letra.cap, rmax = Math.max(.2, r0 * 1.6);
    const sf = this.f > 1 ? Math.max(1, this.f * r0 / rmax) : 1;      // sólo crece si el trazo ya taparía la letra
    this.trazoBase = letra.trazo * cap / letra.cap;          // el trazo de su hoja a este tamaño
    cap *= sf;
    this.sol = letra.soltura ?? 1;
    this.L = letra; this.cap = cap; this.s = cap / letra.cap; this.imp = imp * this.sol; this.afilar = afilar;
    this.gap = (letra.espaciado || .13) * cap; this.espacio = (letra.palabra || .8) * cap; this.veces = 0;
    this.cache = letra._cache || (letra._cache = new Map());   // las letras ya deformadas se guardan con la letra (cada hoja las reusa)
  }
  _vs(ch) {
    const G = this.L.G;
    if (G.has(ch)) return { vs: G.get(ch), esc: 1 };
    if (ch === 'w' && G.has('W')) return { vs: G.get('W'), esc: (this.L.xh / this.L.cap) * 1.05 };
    const sin = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (G.has(sin)) return { vs: G.get(sin), esc: 1 };
    if (G.has(ch.toLowerCase())) return { vs: G.get(ch.toLowerCase()), esc: 1 };
    return null;
  }
  _ancho(ch) {                                    // ancho fijo por letra (el promedio de sus versiones)
    if (ch === ' ') return this.espacio;
    const r = this._vs(ch); if (!r) return this.espacio * .6;
    return r.vs.reduce((s, v) => s + v.w - 3, 0) / r.vs.length * this.s * r.esc;
  }
  _hueco(txt, i) { return this.gap * (this.imp ? 1 + unid(hashCrudo(`g|${txt}|${i}`)) * .45 * this.imp : 1); }
  medir(txt) { let x = 0; for (let i = 0; i < txt.length; i++) x += this._ancho(txt[i]) + (txt[i] === ' ' ? 0 : this._hueco(txt, i)); return x; }

  /** La letra ya deformada (como sale otra vez de la mano), agrandada a su tamaño y pintada del color.
      Con pluma: se dibuja desde su campo de distancia, del grosor de la punta y con la tinta de esa pluma. */
  _glifo(v, esc, nDef, fuerza, color, gros = 1) {
    const s = this.s * esc, P = this.pluma;
    const key = `${v.id}|${nDef}|${s.toFixed(3)}|${color}|${this.afilar}|${P ? P.tipo + '|' + this.f.toFixed(3) + '|' + this.trazoBase.toFixed(3) + '|' + gros.toFixed(2) : ''}|${this.inclina}${SAL}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const r = azar(hash(key)), extra = P ? Math.ceil(Math.max(0, (this.trazoBase * esc * this.f * gros) / s - this.L.trazo) / 2) + 2 : 0;
    const m = Math.max(2, Math.round(Math.max(v.w, v.h) * .12)) + Math.min(extra, PAD - 1);
    const W0 = v.w + 2 * m, H0 = v.h + 2 * m, W = Math.ceil(W0 * s), H = Math.ceil(H0 * s);
    const ang = r.u(-3.5, 3.5) * fuerza * Math.PI / 180, sx = 1 + r.u(-.08, .08) * fuerza, sy = 1 + r.u(-.07, .07) * fuerza, sh = r.u(-.08, .08) * fuerza + this.inclina;
    const amp = .07 * Math.min(v.w, v.h) * fuerza, n = 4;
    const gx = Array.from({ length: (n + 1) * (n + 1) }, () => r.u(-1, 1) * amp), gy = Array.from({ length: (n + 1) * (n + 1) }, () => r.u(-1, 1) * amp);
    const campo = (g, u, w) => { const x = Math.min(n - 1e-6, Math.max(0, u * n)), y = Math.min(n - 1e-6, Math.max(0, w * n)), i = x | 0, j = y | 0, fx = x - i, fy = y - j;
      return g[j * (n + 1) + i] * (1 - fx) * (1 - fy) + g[j * (n + 1) + i + 1] * fx * (1 - fy) + g[(j + 1) * (n + 1) + i] * (1 - fx) * fy + g[(j + 1) * (n + 1) + i + 1] * fx * fy; };
    const cx = W0 / 2, cy = H0 / 2, co = Math.cos(ang), si = Math.sin(ang), A = v.a;
    const c = lienzo(W, H), x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
    const muestra = (u, w) => {                     // bilineal sobre el glifo original (con su margen)
      u -= m; w -= m; if (u < -1 || w < -1 || u > v.w || w > v.h) return 0;
      const i = Math.floor(u), j = Math.floor(w), fx = u - i, fy = w - j;
      const p = (a, b) => (a < 0 || b < 0 || a >= v.w || b >= v.h ? 0 : A[b * v.w + a]);
      return p(i, j) * (1 - fx) * (1 - fy) + p(i + 1, j) * fx * (1 - fy) + p(i, j + 1) * (1 - fx) * fy + p(i + 1, j + 1) * fx * fy;
    };
    let tinta = null;
    if (P) {
      const F = campoDe(v), S = F.S, FW = F.W, FH = F.H, info = PLUMAS[P.tipo] || PLUMAS.gel, aa = info.aa;
      const natural = this.L.trazo * s, meta = this.trazoBase * esc * this.f * gros;
      const off = Math.max(-(natural / 2 - (gros < .7 ? .25 : .45)), (meta - natural) / 2), medio = Math.max(.6, meta / 2), clara = gros < .45 ? .72 : 1;   // muy delgada: además apenas pinta
      const dist2 = (u, w) => {                     // campo de distancia en (u, w) del glifo, bilineal
        u += PAD - m; w += PAD - m; if (u < 0 || w < 0 || u >= FW - 1 || w >= FH - 1) return -PAD;
        const i = u | 0, j = w | 0, fx = u - i, fy = w - j, k = j * FW + i;
        return S[k] * (1 - fx) * (1 - fy) + S[k + 1] * fx * (1 - fy) + S[k + FW] * (1 - fx) * fy + S[k + FW + 1] * fx * fy;
      };
      const sem = hash(key), gr = azar(sem), q = 6, gruesa = Array.from({ length: (q + 1) * (q + 1) }, () => gr.f());
      const lento = (X, Y) => { const a = Math.min(q - 1e-6, X / W * q), b = Math.min(q - 1e-6, Y / H * q), i = a | 0, j = b | 0, fx = a - i, fy = b - j;
        return gruesa[j * (q + 1) + i] * (1 - fx) * (1 - fy) + gruesa[j * (q + 1) + i + 1] * fx * (1 - fy) + gruesa[(j + 1) * (q + 1) + i] * (1 - fx) * fy + gruesa[(j + 1) * (q + 1) + i + 1] * fx * fy; };
      const fino = (X, Y) => (hash(`${X},${Y},${sem}`) % 1000) / 1000;
      tinta = (u, w, X, Y) => {
        const dd = dist2(u, w) * s + off;            // distancia (en pixeles de la hoja) a la orilla del trazo de esta pluma
        let a = Math.min(1, Math.max(0, dd / aa + .5));
        if (a <= 0) return 0;
        switch (P.tipo) {
          case 'bolita': { const l = lento(X, Y); a *= .8 + .2 * l - .14 * fino(X, Y); if (l < .14) a *= .55; break; }
          case 'gel': a *= .97 + .03 * fino(X, Y); break;
          case 'fuente': { const orilla = 1 - Math.min(1, Math.max(0, dd / medio)); a *= (.82 + .1 * lento(X, Y)) * (1 + .3 * orilla); break; }
          case 'plumon': a = Math.pow(a, .7) * (.86 + .1 * lento(X, Y)); break;
          case 'lapiz': a *= .4 + .42 * lento(X, Y) * (.55 + .45 * fino(X, Y)); break;
          default: break;
        }
        return Math.min(1, a) * clara * 255;
      };
    }
    const afila = this.afilar && s > 1.6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = X / s - cx, py = Y / s - cy;
      let u = (co * px + si * py) / sx + sh * py, w = (-si * px + co * py) / sy;
      u += cx + campo(gx, X / W, Y / H); w += cy + campo(gy, X / W, Y / H);
      let a;
      if (tinta) a = tinta(u, w, X, Y);
      else { a = muestra(u, w); if (afila) a = 255 / (1 + Math.exp(-(a - 118) / 16)); a = Math.min(255, a * 1.1); }
      if (a > 3) { const k = (Y * W + X) * 4; d[k] = color[0]; d[k + 1] = color[1]; d[k + 2] = color[2]; d[k + 3] = a; }
    }
    x.putImageData(img, 0, 0);
    const out = { c, m: m * s, base: (v.base + m) * s, w: W };
    if (this.cache.size > 3000) this.cache.clear();
    this.cache.set(key, out); return out;
  }

  /** Escribe `txt` con la línea base en `base`. Devuelve el ancho. */
  escribir(ctx, x, base, txt, color = TINTAS.azul, lugar = null, gros = 1) {
    lugar = lugar ?? String(++this.veces);
    const incl = this.imp ? unid(hash('i' + lugar + txt)) * .025 * this.imp : 0;
    let cx = 0;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (ch === ' ') { cx += this.espacio; continue; }
      const fijo = this._ancho(ch), r = this._vs(ch);
      if (r) {
        const sem = `${lugar}|${txt}|${i}`, v = r.vs[hash(sem) % r.vs.length], n = hash('d' + sem);
        const fuerza = (n % 3 === 0 ? 1 : .45) * (.35 + .65 * this.sol) * (1 + .6 * this.imp);
        let esc = r.esc; if (this.imp) esc *= 1 + unid(hash('t' + sem)) * .07 * this.imp;
        const g = this._glifo(v, esc, n % 8, fuerza, color, gros);
        const brinco = (unid(hash('b' + sem), 100) * .5) * (.08 * this.sol + .10 * this.imp) * this.cap + incl * cx;
        const tinta = (v.w - 3) * this.s * esc;
        ctx.drawImage(g.c, x + cx + (fijo - tinta) / 2 - g.m, base - g.base + brinco);
      }
      cx += fijo + this._hueco(txt, i);
    }
    return cx;
  }
}

/* ══ TRAZOS A MANO ═══════════════════════════════════════════════════════════════════════════════════
   Unas veces con regla (rectos pero con la presión de la pluma) y otras a pulso: se curvan tantito, tiemblan
   poquito, empiezan con más tinta y se adelgazan al final. El navegador los suaviza solo (sin escalones). */
function denso(pts, paso) {
  const out = [pts[0]];
  for (let k = 1; k < pts.length; k++) {
    const [xa, ya] = pts[k - 1], [xb, yb] = pts[k], n = Math.max(1, Math.floor(dist(pts[k - 1], pts[k]) / paso));
    for (let j = 1; j <= n; j++) out.push([xa + (xb - xa) * j / n, ya + (yb - ya) * j / n]);
  }
  return out;
}
export function trazo(ctx, pts, col, ancho, sem, o = {}) {
  const { opac = 1, curva = 1, tiembla = 1, puntas = true, tapa = 'redonda', modo = 'source-over', C = 40 } = o;
  const r = azar(sem); let regla = o.regla; if (regla == null) regla = r.si(.35);
  pts = denso(pts, Math.max(1, ancho * .5));
  let largo = 0; for (let k = 1; k < pts.length; k++) largo += dist(pts[k - 1], pts[k]); largo = largo || 1;
  const bow = regla ? 0 : r.u(-1, 1) * Math.min(largo * .006, C * .12) * curva;
  const lento = ruido(r, Math.max(2, Math.floor(largo / (C * 2.5)) + 2)), rapido = ruido(r, Math.max(4, Math.floor(largo / (C * .5)) + 4));
  const amp = (regla ? .03 : .22) * ancho * tiembla, out = []; let acum = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) acum += dist(pts[i - 1], pts[i]);
    const t = acum / largo, q = pts[Math.min(i + 1, pts.length - 1)], p0 = pts[Math.max(i - 1, 0)];
    const dx = q[0] - p0[0], dy = q[1] - p0[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const de = bow * Math.sin(Math.PI * t) + amp * (2.2 * lento(t) + .6 * rapido(t));
    out.push([pts[i][0] + nx * de, pts[i][1] + ny * de, t]);
  }
  const presion = ruido(r, 5);
  const w = (t) => { let v = ancho * (.88 + .12 * presion(t)); if (puntas) v *= (t < .04 ? 1.08 : 1) * (1 - .3 * Math.max(0, t - .85) / .15); return Math.max(1, v); };
  const mg = ancho * 1.6 + 4, xs = out.map((p) => p[0]), ys = out.map((p) => p[1]);
  const X0 = Math.floor(Math.min(...xs) - mg), Y0 = Math.floor(Math.min(...ys) - mg), X1 = Math.ceil(Math.max(...xs) + mg), Y1 = Math.ceil(Math.max(...ys) + mg);
  const c = lienzo(X1 - X0, Y1 - Y0), x = c.getContext('2d'); x.fillStyle = x.strokeStyle = rgb(col);
  if (tapa === 'cuadrada') {                  // punta biselada de marcatextos: la tira empieza y acaba en recto
    const izq = [], der = [];
    out.forEach(([px, py, t], i) => {
      const q = out[Math.min(i + 1, out.length - 1)], p0 = out[Math.max(i - 1, 0)], dx = q[0] - p0[0], dy = q[1] - p0[1], L = Math.hypot(dx, dy) || 1, h = w(t) / 2;
      izq.push([px - X0 - dy / L * h, py - Y0 + dx / L * h]); der.push([px - X0 + dy / L * h, py - Y0 - dx / L * h]);
    });
    const sesgo = r.u(.1, .25) * ancho; izq[0][0] += sesgo; der[0][0] -= sesgo * .3; izq[izq.length - 1][0] -= sesgo * .3; der[der.length - 1][0] += sesgo;
    x.beginPath(); [...izq, ...der.reverse()].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill();
  } else {
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 1; i < out.length; i++) { x.lineWidth = w(out[i - 1][2]); x.beginPath(); x.moveTo(out[i - 1][0] - X0, out[i - 1][1] - Y0); x.lineTo(out[i][0] - X0, out[i][1] - Y0); x.stroke(); }
    if (out.length === 1) { x.beginPath(); x.arc(out[0][0] - X0, out[0][1] - Y0, w(0) / 2, 0, 7); x.fill(); }
  }
  ctx.save(); ctx.globalAlpha = opac; ctx.globalCompositeOperation = modo; ctx.drawImage(c, X0, Y0); ctx.restore();
}

/* ── óvalos, puntos y rellenos ────────────────────────────────────────────────────────────────────── */
function rellenar(ctx, poly, col, opac = 1) {
  ctx.save(); ctx.globalAlpha = opac; ctx.fillStyle = rgb(col); ctx.beginPath();
  poly.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); ctx.restore();
}
function contorno(cx, cy, rx, ry, r, forma = 1) {
  const ov = r.u(0, .12) * forma, fi = r.u(0, Math.PI), hueco = r.u(0, 2 * Math.PI), abolla = r.u(.03, .1) * r.elige([1, -1]) * forma;
  const gira = r.u(-.3, .3) * forma, a0 = r.u(0, 2 * Math.PI), signo = r.elige([1, -1]);
  const vuelta = 2 * Math.PI * (1 + (r.si(.7) ? r.u(.02, .12) : -r.u(0, .05))), lento = ruido(r, 6), n = Math.max(24, Math.round((rx + ry) * .6));
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, a = a0 + vuelta * t, d = ((a - hueco + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    let rad = 1 + ov * Math.cos(2 * (a - fi)) + abolla * Math.exp(-((d / .6) ** 2)) + .025 * lento(t);
    rad *= 1 + .04 * t * signo;
    const x = rx * rad * Math.cos(a), y = ry * rad * Math.sin(a);
    pts.push([cx + x * Math.cos(gira) - y * Math.sin(gira), cy + x * Math.sin(gira) + y * Math.cos(gira)]);
  }
  return pts;
}
export function ovalo(ctx, cx, cy, rx, ry, col, ancho, sem, { forma = 1, C = 40 } = {}) {
  const r = azar(sem); if (r.si(.35)) forma *= .25;          // a veces sí sale redondito
  trazo(ctx, contorno(cx, cy, rx, ry, r, forma), col, ancho, sem, { regla: true, curva: 0, tiembla: 0, C });
}
/** Un punto de plumón: un solo toque y aun así sale chueco (ovalado, con un ladito metido, a veces con colita). */
export function punto(ctx, cx, cy, rad, col, sem, C = 40) {
  const r = azar(sem), n = 28, ov = r.u(.05, .28), fi = r.u(0, Math.PI), hueco = r.u(0, 2 * Math.PI), abolla = r.u(.05, .18), lento = ruido(r, 5), pts = [];
  for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * k / n, d = ((a - hueco + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const rr = rad * (1 + ov * Math.cos(2 * (a - fi)) - abolla * Math.exp(-((d / .5) ** 2)) + .06 * lento(k / n));
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a) * (1 - ov * .3)]);
  }
  rellenar(ctx, pts, col);
  if (r.si(.35)) { const a = r.u(0, 2 * Math.PI), L = rad * r.u(.6, 1.2);
    trazo(ctx, [[cx + Math.cos(a) * rad * .5, cy + Math.sin(a) * rad * .5], [cx + Math.cos(a) * (rad + L), cy + Math.sin(a) * (rad + L)]], col, rad * r.u(.45, .7), sem + 1, { regla: true, curva: 0, tiembla: 0, C }); }
}
/** Cruce de una recta con un polígono: los tramos que quedan adentro. */
function tramos(poly, p, d) {
  const ts = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den, s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den;
    if (s >= 0 && s < 1) ts.push(t);
  }
  ts.sort((x, y) => x - y); const out = [];
  for (let i = 0; i + 1 < ts.length; i += 2) out.push([[p[0] + d[0] * ts[i], p[1] + d[1] * ts[i]], [p[0] + d[0] * ts[i + 1], p[1] + d[1] * ts[i + 1]]]);
  return out;
}
/** Rayitas de alumno: nadie raya con regla. Se chuecan, unas se pasan y otras no llegan; a veces van de ida y
 *  vuelta sin levantar la pluma; 1 de cada 5 o 6 sale casi derecha. */
export function rayado(ctx, poly, col, ancho, sem, paso, ang = 45, C = 40) {
  const r = azar(sem), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const segs = []; let s = -diag / 2;
  while (s < diag / 2) {
    const a = (ang + r.u(-4, 4)) * Math.PI / 180, d = [Math.cos(a), Math.sin(a)];
    for (const t of tramos(poly, [cx - d[1] * s, cy + d[0] * s], d)) if (dist(t[0], t[1]) > 3) segs.push(t);
    s += paso * r.u(.7, 1.35);
  }
  const chueca = ([p0, p1]) => {
    const L = dist(p0, p1), ux = (p1[0] - p0[0]) / L, uy = (p1[1] - p0[1]) / L, nx = -uy, ny = ux;
    const e0 = L * r.u(-.1, .06), e1 = L * r.u(-.12, .07), w0 = paso * r.u(-.3, .3), w1 = paso * r.u(-.3, .3);
    return [[p0[0] - ux * e0 + nx * w0, p0[1] - uy * e0 + ny * w0], [p1[0] + ux * e1 + nx * w1, p1[1] + uy * e1 + ny * w1]];
  };
  if (r.si(.3) && segs.length > 2) {
    const pts = []; segs.forEach((sg, k) => { const [q0, q1] = chueca(sg); pts.push(...(k % 2 ? [q1, q0] : [q0, q1])); });
    return trazo(ctx, pts, col, ancho, sem + 3, { regla: false, curva: .3, tiembla: 1.1, C });
  }
  segs.forEach((sg, k) => { const [q0, q1] = chueca(sg), der = r.si(.18);
    trazo(ctx, [q0, q1], col, ancho * r.u(.85, 1.15), sem + 7 * k + 1, { regla: false, curva: der ? .12 : r.u(.5, 1.3), tiembla: der ? .1 : r.u(.8, 1.5), C }); });
}
/** Rellenar una figura: con rayitas, con color (plumón) o con marcatextos (pasadas que se salen tantito). */
export function rellenoFigura(ctx, poly, col, sem, modo = 'rayas', paso = 10, ang = 45, C = 40, K = 1) {
  if (modo === 'rayas') return rayado(ctx, poly, col, 2.6 * K, sem, paso, ang, C);
  const r = azar(sem), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), mg = C * .4;
  const X0 = Math.floor(Math.min(...xs) - mg), Y0 = Math.floor(Math.min(...ys) - mg), X1 = Math.ceil(Math.max(...xs) + mg), Y1 = Math.ceil(Math.max(...ys) + mg);
  const c = lienzo(X1 - X0, Y1 - Y0), x = c.getContext('2d'), marca = modo === 'marcatextos';
  const grueso = C * (marca ? .55 : .32), a = (ang + r.u(-8, 8)) * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], diag = Math.hypot(X1 - X0, Y1 - Y0);
  let s = -diag / 2, k = 0;
  while (s < diag / 2) {
    const o = [(X1 - X0) / 2 - d[1] * s, (Y1 - Y0) / 2 + d[0] * s];
    trazo(x, [[o[0] - d[0] * diag / 2, o[1] - d[1] * diag / 2], [o[0] + d[0] * diag / 2, o[1] + d[1] * diag / 2]], col, grueso * r.u(.85, 1.1), sem + k,
      marca ? { opac: .33, regla: false, curva: .4, tiembla: .3, puntas: false, tapa: 'cuadrada', C } : { opac: .92, regla: false, curva: .6, tiembla: .8, C });
    s += grueso * (marca ? r.u(.62, .85) : r.u(.5, .72)); k++;
  }
  // la figura, engordada tantito (el color se sale poquito de la orilla); fill y stroke en otro lienzo, porque
  // con «destination-in» cada operación vuelve a recortar y el stroke solo borraba el relleno
  const mk = lienzo(X1 - X0, Y1 - Y0), mx = mk.getContext('2d'); mx.lineJoin = 'round'; mx.lineWidth = C * .12; mx.fillStyle = mx.strokeStyle = '#000';
  mx.beginPath(); poly.forEach(([px, py], i) => (i ? mx.lineTo(px - X0, py - Y0) : mx.moveTo(px - X0, py - Y0))); mx.closePath(); mx.fill(); mx.stroke();
  x.globalCompositeOperation = 'destination-in'; x.drawImage(mk, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(c, X0, Y0); ctx.restore();
}
/** Marcatextos: 2 o 3 pasadas que se curvan, no empiezan ni acaban parejas, con punta cuadrada; 1 de cada 5, casi derecha. */
export function resaltar(ctx, x0, y0, x1, y1, col, sem, K = 1, C = 40) {
  const r = azar(sem), alto = y1 - y0, n = r.elige([2, 3, 3]);
  for (let k = 0; k < n; k++) {
    const yc = (y0 + y1) / 2 + alto * (k - (n - 1) / 2) * .3 + r.u(-.06, .06) * alto, der = r.si(.2);
    trazo(ctx, [[x0 + r.u(-6, 8) * K, yc + r.u(-.05, .05) * alto], [x1 + r.u(-8, 6) * K, yc + r.u(-.07, .07) * alto]], col, alto * r.u(.42, .5), sem * 11 + k,
      { opac: .33, regla: false, curva: der ? .12 : .6, tiembla: der ? .08 : .25, puntas: false, tapa: 'cuadrada', modo: 'multiply', C });
  }
}
/** Onda de subrayado con ritmo de mano: las crestas no miden igual ni están a la misma distancia. */
export function onda(ctx, x0, x1, y, col, alto, ancho, sem, C = 40, K = 1) {
  const r = azar(sem), lam = ruido(r, 5), amp = ruido(r, 4), deriva = r.u(-1, 1) * C * .08, pts = [];
  let fase = r.u(0, 6.28), x = x0; const paso = Math.max(1, K * 2);
  while (x <= x1) { const t = (x - x0) / Math.max(1, x1 - x0); fase += paso / (C * .45 * (1 + .28 * lam(t))); pts.push([x, y + alto * (1 + .3 * amp(t)) * Math.sin(fase) + deriva * t]); x += paso; }
  if (pts.length > 1) trazo(ctx, pts, col, ancho, sem, { regla: true, tiembla: 0, curva: 0, C });
}
const arco = (cx, cy, rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, k) => [cx + rx * Math.cos((a0 + (a1 - a0) * k / n) * Math.PI / 180), cy + ry * Math.sin((a0 + (a1 - a0) * k / n) * Math.PI / 180)]);
/** Recuadro redondeado: de un jalón (y se cierra encimándose) o lado por lado (se pasan o no llegan). */
export function caja(ctx, x0, y0, x1, y1, col, ancho, sem, C = 40) {
  const r = azar(sem), rad = Math.min(C * .5, (y1 - y0) / 3);
  const lados = [[[x0 + rad, y0], [x1 - rad, y0]], [[x1, y0 + rad], [x1, y1 - rad]], [[x1 - rad, y1], [x0 + rad, y1]], [[x0, y1 - rad], [x0, y0 + rad]]];
  const esq = [[x1 - rad, y0 + rad, -90], [x1 - rad, y1 - rad, 0], [x0 + rad, y1 - rad, 90], [x0 + rad, y0 + rad, 180]];
  const curvita = ([cx, cy, a0]) => arco(cx, cy, rad, rad, a0, a0 + 90, 6).slice(1);
  const regla = r.si(.35);
  if (regla || r.si(.5)) {
    const pts = []; lados.forEach((l, k) => pts.push(l[0], l[1], ...curvita(esq[k])));
    pts.push(lados[0][0], [lados[0][0][0] + C * r.u(.1, .3), lados[0][0][1] + r.u(-1, 1) * ancho * .6]);
    trazo(ctx, pts, col, ancho, sem, { regla, curva: .5, C });
  } else lados.forEach(([a, b], k) => {
    const sobra = r.u(-.06, .12) * C, L = dist(a, b) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
    trazo(ctx, [[a[0] - dx * sobra * .5, a[1] - dy * sobra * .5], b, ...curvita(esq[k])], col, ancho, sem * 7 + k, { regla: false, curva: .8, C });
  });
}
export function flecha(ctx, a, b, col, ancho, sem, curva = 0, C = 40) {
  const r = azar(sem); let pts = [a, b];
  if (curva) { const c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * curva, (a[1] + b[1]) / 2 + (b[0] - a[0]) * curva];
    pts = Array.from({ length: 31 }, (_, k) => { const t = k / 30; return [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]; }); }
  trazo(ctx, pts, col, ancho, sem, { C });
  const [x0, y0] = pts[pts.length - 2], [x1, y1] = pts[pts.length - 1], ang = Math.atan2(y1 - y0, x1 - x0), L = ancho * r.u(4, 5.5);
  for (const s of [1, -1]) { const e = ang + Math.PI - s * r.u(.4, .6); trazo(ctx, [[x1 + L * Math.cos(e), y1 + L * Math.sin(e)], [x1, y1]], col, ancho, sem + s * 17, { regla: false, curva: 0, tiembla: .4, C }); }
}

/* ── adornos e iconos ─────────────────────────────────────────────────────────────────────────────── */
/** La estrella de 5 picos de un solo trazo: se cruza, un pico sale más largo que otro y al cerrar se pasa un piquito. */
function pentagrama(R, r) {
  const v = Array.from({ length: 5 }, (_, k) => { const rr = R * (1 + r.u(-.12, .18)), a = (-90 + 72 * k + r.u(-5, 5)) * Math.PI / 180; return [rr * Math.cos(a), rr * Math.sin(a)]; });
  const pts = [0, 2, 4, 1, 3, 0].map((k) => [...v[k]]);
  let [xa, ya] = pts[4], [xb, yb] = pts[5], e = r.u(.06, .2); pts[5] = [xb + (xb - xa) * e, yb + (yb - ya) * e];
  [xa, ya] = pts[1]; [xb, yb] = pts[0]; e = r.u(0, .08); pts.unshift([xb + (xb - xa) * e, yb + (yb - ya) * e]);
  return [pts];
}
const estrella5 = (R) => [Array.from({ length: 11 }, (_, k) => { const rr = k % 2 ? R * .45 : R, a = -Math.PI / 2 + k * Math.PI / 5; return [rr * Math.cos(a), rr * Math.sin(a)]; })];
const corazon = (R, n = 80) => [Array.from({ length: n }, (_, k) => { const t = k / (n - 1) * 2 * Math.PI; return [16 * Math.sin(t) ** 3 * R / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * R / 17]; })];
const flor = (R) => [...Array.from({ length: 5 }, (_, j) => { const a = j * 2 * Math.PI / 5 - Math.PI / 2, cx = R * .55 * Math.cos(a), cy = R * .55 * Math.sin(a); return Array.from({ length: 31 }, (_, t) => [cx + R * .42 * Math.cos(t / 30 * 2 * Math.PI), cy + R * .42 * Math.sin(t / 30 * 2 * Math.PI)]); }),
  Array.from({ length: 21 }, (_, t) => [R * .18 * Math.cos(t / 20 * 2 * Math.PI), R * .18 * Math.sin(t / 20 * 2 * Math.PI)])];
const brillo = (R) => [Array.from({ length: 9 }, (_, k) => { const rr = k % 2 ? R * .22 : R, a = -Math.PI / 2 + k * Math.PI / 4; return [rr * Math.cos(a), rr * Math.sin(a)]; })];
const espiral = (R) => [Array.from({ length: 61 }, (_, t) => [R * (t / 60) * Math.cos(t / 60 * 4.2 * Math.PI), R * (t / 60) * Math.sin(t / 60 * 4.2 * Math.PI)])];
export const ADORNOS = ['estrella_trazo', 'estrella', 'corazon', 'flor', 'brillo', 'espiral'];
/** En lugar de la bolita: un adorno de su color. La mitad de sello (limpio) y la mitad a mano (chueco, no cierra exacto). */
export function adorno(ctx, cx, cy, rad, col, sem, k, K = 1, C = 40) {
  const r = azar(sem), col2 = (col[0] + col[1] + col[2]) / 3 > 200 ? col.map((v) => v * .82) : col;
  const tipo = ['estrella_trazo', 'estrella', 'corazon', 'estrella_trazo', 'flor', 'brillo', 'estrella_trazo', 'espiral'][k % 8];
  const R = rad * 1.3, giro = r.u(-.35, .35), aMano = r.si(.5);
  const formas = { estrella_trazo: pentagrama(R, r), estrella: estrella5(R), corazon: corazon(R), flor: flor(R), brillo: brillo(R), espiral: espiral(R) }[tipo];
  for (let tr of formas) {
    tr = tr.map(([x, y]) => [x * Math.cos(giro) - y * Math.sin(giro), x * Math.sin(giro) + y * Math.cos(giro)]);
    if (aMano && !['espiral', 'estrella_trazo'].includes(tipo)) tr = tr.slice(0, Math.max(2, tr.length - Math.max(1, Math.floor(tr.length / 25))));
    trazo(ctx, tr.map(([x, y]) => [cx + x, cy + y]), col2, 4.5 * K, sem * 13 + tr.length, aMano ? { regla: false, curva: .6, tiembla: 1.3, C } : { regla: true, tiembla: 0, curva: 0, C });
  }
}
const punta = (x, y, ang, L = .28) => { const a = ang * Math.PI / 180; return [[[x - L * Math.cos(a - .5), y - L * Math.sin(a - .5)], [x, y], [x - L * Math.cos(a + .5), y - L * Math.sin(a + .5)]]]; };
/* cada icono: trazos en unidades de -1 a 1 (y hacia abajo); ['o', cx, cy, rx, ry] = óvalo; ['p', cx, cy, r] = punto */
export const ICONOS_MANO = {
  estrella_trazo: (r) => pentagrama(1, r), estrella: () => estrella5(1), corazon: () => corazon(1, 48), flor: () => flor(1), brillo: () => brillo(1), espiral: () => espiral(1),
  foco: () => [arco(0, -.25, .55, .55, 140, 400), [[-.28, .22], [-.25, .55]], [[.28, .22], [.25, .55]], [[-.27, .62], [.27, .62]], [[-.22, .75], [.22, .75]], [[-.12, .9], [.12, .9]], [[-.15, -.2], [-.05, -.42], [.05, -.2], [.15, -.42]]],
  libro: () => [[[0, -.6], [-.85, -.75], [-.85, .6], [0, .75], [.85, .6], [.85, -.75], [0, -.6], [0, .75]], [[-.65, -.4], [-.2, -.32]], [[-.65, -.15], [-.2, -.07]], [[.2, -.32], [.65, -.4]], [[.2, -.07], [.65, -.15]]],
  lapiz: () => [[[-.75, .75], [-.6, .3], [.45, -.75], [.75, -.45], [-.3, .6], [-.75, .75]], [[-.6, .3], [-.3, .6]], [[.3, -.6], [.6, -.3]]],
  reloj: () => [['o', 0, 0, .8, .8], [[0, 0], [0, -.5]], [[0, 0], [.35, .2]], [[0, -.72], [0, -.62]], [[.72, 0], [.62, 0]], [[0, .72], [0, .62]], [[-.72, 0], [-.62, 0]]],
  sol: () => [['o', 0, 0, .4, .4], ...Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return [[.55 * Math.cos(a), .55 * Math.sin(a)], [.85 * Math.cos(a), .85 * Math.sin(a)]]; })],
  luna: () => [[...arco(0, 0, .7, .7, 60, 300), ...arco(.35, 0, .5, .62, 250, 110)]],
  nube: () => [[...arco(-.45, .15, .35, .35, 90, 270), ...arco(-.1, -.2, .4, .4, 180, 330), ...arco(.4, 0, .4, .4, 250, 450), [-.45, .5]]],
  rayo: () => [[[.15, -.85], [-.45, .1], [.05, .1], [-.2, .85], [.5, -.2], [0, -.2], [.15, -.85]]],
  ojo: () => [[...arco(0, .55, .95, .9, 215, 325), ...arco(0, -.55, .95, .9, 35, 145)], ['o', 0, 0, .3, .3], ['p', 0, 0, .12]],
  casa: () => [[[-.8, -.05], [0, -.8], [.8, -.05]], [[-.6, -.2], [-.6, .8], [.6, .8], [.6, -.2]], [[-.15, .8], [-.15, .35], [.15, .35], [.15, .8]]],
  persona: () => [['o', 0, -.6, .25, .25], [[0, -.35], [0, .35]], [[-.5, -.1], [0, -.15], [.5, -.1]], [[-.4, .85], [0, .35], [.4, .85]]],
  feliz: () => [['o', 0, 0, .85, .85], ['p', -.3, -.25, .09], ['p', .3, -.25, .09], arco(0, .05, .45, .4, 20, 160)],
  triste: () => [['o', 0, 0, .85, .85], ['p', -.3, -.25, .09], ['p', .3, -.25, .09], arco(0, .6, .4, .3, 200, 340)],
  palomita: () => [[[-.7, 0], [-.2, .55], [.75, -.6]]],
  tache: () => [[[-.6, -.6], [.6, .6]], [[.6, -.6], [-.6, .6]]],
  alerta: () => [[[0, -.85], [.9, .75], [-.9, .75], [0, -.85]], [[0, -.35], [0, .25]], ['p', 0, .48, .08]],
  pregunta: () => [['o', 0, 0, .85, .85], [...arco(0, -.2, .28, .25, 180, 400), [0, .2]], ['p', 0, .45, .07]],
  lupa: () => [['o', -.15, -.15, .5, .5], [[.22, .22], [.8, .8]]],
  llave: () => [['o', -.5, 0, .3, .3], [[-.2, 0], [.85, 0]], [[.55, 0], [.55, .3]], [[.75, 0], [.75, .25]]],
  bandera: () => [[[-.6, .9], [-.6, -.85]], [[-.6, -.8], [-.1, -.9], [.3, -.65], [.75, -.75], [.75, -.1], [.3, 0], [-.1, -.25], [-.6, -.15]]],
  trofeo: () => [[...arco(0, -.4, .5, .65, 0, 180), [-.5, -.4], [.5, -.4]], arco(-.6, -.25, .2, .2, 90, 270), arco(.6, -.25, .2, .2, -90, 90), [[0, .25], [0, .55]], [[-.35, .75], [-.25, .55], [.25, .55], [.35, .75], [-.35, .75]]],
  ubicacion: () => [[...arco(0, -.3, .55, .55, 150, 390), [0, .9], [-.48, -.03]], ['o', 0, -.32, .2, .2]],
  campana: () => [[[-.65, .5], ...arco(0, -.1, .5, .6, 180, 360), [.65, .5], [-.65, .5]], arco(0, .55, .17, .17, 0, 180), [[0, -.7], [0, -.85]]],
  mundo: () => [['o', 0, 0, .85, .85], ['o', 0, 0, .35, .85], [[-.85, 0], [.85, 0]], arco(0, -.9, .75, .55, 45, 135), arco(0, .9, .75, .55, 225, 315)],
  dinero: () => [['o', 0, 0, .85, .85], [...arco(0, -.2, .3, .2, 0, 270), ...arco(0, .2, .3, .2, -90, 180)], [[0, -.6], [0, .6]]],
  grafica: () => [[[-.85, -.85], [-.85, .8], [.85, .8]], [[-.6, .5], [-.25, .1], [.1, .3], [.65, -.45]], ...punta(.65, -.45, -55, .22)],
  flecha: () => [[[-.85, 0], [.8, 0]], ...punta(.8, 0, 0, .35)],
  flecha_curva: () => [arco(0, .5, .8, .9, 200, 330), ...punta(.69, .05, 60, .3)],
  nota: () => [['o', -.35, .55, .28, .2], [[-.08, .5], [-.08, -.8], [.55, -.55]]],
  mensaje: () => [[...arco(0, -.1, .85, .6, 120, 420), [-.55, .75], [-.42, .4]]],
  calendario: () => [[[-.8, -.6], [.8, -.6], [.8, .8], [-.8, .8], [-.8, -.6]], [[-.8, -.25], [.8, -.25]], [[-.4, -.8], [-.4, -.45]], [[.4, -.8], [.4, -.45]], ['p', -.4, .1, .07], ['p', 0, .1, .07], ['p', .4, .1, .07], ['p', -.4, .45, .07], ['p', 0, .45, .07]],
  microfono: () => [['o', 0, -.35, .3, .5], arco(0, -.1, .5, .5, 0, 180), [[0, .4], [0, .8]], [[-.3, .8], [.3, .8]]],
  atomo: () => [['o', 0, 0, .9, .32], ['o', 0, 0, .32, .9], ['p', 0, 0, .12]],
  matraz: () => [[[-.2, -.85], [-.2, -.2], [-.7, .75], [.7, .75], [.2, -.2], [.2, -.85]], [[-.3, -.85], [.3, -.85]], [[-.48, .3], [.48, .3]]],
  cerebro: () => [[...arco(0, 0, .85, .65, 180, 360), ...arco(0, 0, .85, .65, 0, 180)], [[0, -.65], [0, .6]], arco(-.42, -.15, .2, .2, 200, 380), arco(.42, -.15, .2, .2, 160, 340), arco(-.4, .3, .2, .15, 0, 180), arco(.4, .3, .2, .15, 0, 180)],
};
export function icono(ctx, nombre, cx, cy, tam, col, sem, K = 1, C = 40) {
  const f = ICONOS_MANO[nombre]; if (!f) return;
  const r = azar(sem), R = tam / 2, ancho = Math.max(2, 3.6 * K), giro = r.u(-.12, .12), fx = 1 + r.u(-.06, .06), fy = 1 + r.u(-.06, .06);
  const P = (x, y) => { x *= R * fx; y *= R * fy; return [cx + x * Math.cos(giro) - y * Math.sin(giro), cy + x * Math.sin(giro) + y * Math.cos(giro)]; };
  f(r).forEach((t, k) => {
    if (t[0] === 'o') ovalo(ctx, ...P(t[1], t[2]), t[3] * R * fx, t[4] * R * fy, col, ancho, sem * 3 + k, { C });
    else if (t[0] === 'p') punto(ctx, ...P(t[1], t[2]), t[3] * R, col, sem * 5 + k, C);
    else trazo(ctx, t.map(([x, y]) => P(x, y)), col, ancho, sem * 7 + k, { regla: false, curva: .4, tiembla: .7, C });
  });
}

/* ══ MATEMÁTICAS con la letra: \frac{a}{b} x^{2} x_{1} \sqrt{x} \int \sum \pi \times \div \pm \cdot \le \ge \neq
   \approx \infty \to \alpha \beta \theta \Delta \degree ══════════════════════════════════════════════ */
export function mateLeer(s) {
  let i = 0;
  const grupo = () => {
    if (s[i] === '{') { let p = 1, j = i + 1; while (j < s.length && p) { p += s[j] === '{' ? 1 : s[j] === '}' ? -1 : 0; j++; } const g = s.slice(i + 1, j - 1); i = j; return mateLeer(g); }
    return [['t', s[i++] || '']];
  };
  const out = [];
  while (i < s.length) {
    const c = s[i];
    if (c === '\\') { let j = i + 1; while (j < s.length && /[a-zA-Z]/.test(s[j])) j++; const cmd = s.slice(i + 1, j); i = j;
      if (cmd === 'frac') { const a = grupo(), b = grupo(); out.push(['frac', a, b]); } else if (cmd === 'sqrt') out.push(['raiz', grupo()]); else out.push(['sim', cmd]); }
    else if (c === '^' || c === '_') { i++; const g = grupo(), b = out.pop() || ['t', '']; out.push([c === '^' ? 'sup' : 'sub', [b], g]); }
    else { if (out.length && out[out.length - 1][0] === 't') out[out.length - 1] = ['t', out[out.length - 1][1] + c]; else out.push(['t', c]); i++; }
  }
  return out;
}
const SIMBOLOS = {
  pi: [.95, () => [[[-.05, -.78], [.95, -.8]], [[.28, -.78], [.22, 0]], [[.68, -.79], [.7, -.05], [.82, 0]]]],
  times: [.75, () => [[[.1, -.62], [.65, -.12]], [[.65, -.62], [.1, -.12]]]],
  cdot: [.35, () => [['p', .17, -.37, .07]]],
  div: [.8, () => [[[.05, -.37], [.75, -.37]], ['p', .4, -.62, .07], ['p', .4, -.12, .07]]],
  pm: [.8, () => [[[.05, -.45], [.75, -.45]], [[.4, -.8], [.4, -.1]], [[.05, 0], [.75, 0]]]],
  le: [.75, () => [[[.65, -.75], [.1, -.5], [.65, -.25]], [[.1, -.05], [.65, -.05]]]],
  ge: [.75, () => [[[.1, -.75], [.65, -.5], [.1, -.25]], [[.1, -.05], [.65, -.05]]]],
  neq: [.8, () => [[[.05, -.52], [.75, -.52]], [[.05, -.22], [.75, -.22]], [[.55, -.75], [.25, 0]]]],
  approx: [.85, () => [[...arco(.22, -.5, .18, .1, 180, 360), ...arco(.58, -.5, .18, .1, 180, 0)], [...arco(.22, -.22, .18, .1, 180, 360), ...arco(.58, -.22, .18, .1, 180, 0)]]],
  infty: [1.1, () => [[...arco(.3, -.38, .27, .22, 0, 360), ...arco(.8, -.38, .27, .22, 180, 540)]]],
  to: [1, () => [[[.05, -.38], [.9, -.38]], [[.68, -.58], [.9, -.38], [.68, -.18]]]],
  alpha: [.75, () => [[...arco(.3, -.3, .28, .3, 330, 360 + 330 - 30), [.68, 0]]]],
  beta: [.7, () => [[[.1, .35], [.12, -.85], ...arco(.3, -.65, .2, .2, 180, 450), ...arco(.32, -.25, .25, .25, 270, 450), [.12, -.05]]]],
  theta: [.65, () => [['o', .3, -.42, .25, .42], [[.06, -.42], [.55, -.42]]]],
  Delta: [.9, () => [[[.45, -.85], [.85, 0], [.05, 0], [.45, -.85]]]],
  degree: [.35, () => [['o', .15, -.78, .1, .1]]],
  sum: [1, () => [[[.85, -1.05], [.05, -1.05], [.5, -.45], [.05, .2], [.85, .2]]]],
  int: [.6, () => [[...arco(.42, -1, .15, .15, 180, 360).reverse().slice(0, 13), [.3, -.95], [.22, .25], ...arco(.08, .25, .14, .14, 0, 180).slice(0, 13)]]],
};
export function mate(ctx, mano, x, base, texto, col, sem, C = 40) {
  const cap = mano.cap, ancho = Math.max(2, cap * .095);
  const sub = (esc) => { const m = new Mano(mano.L, cap * esc, { imp: mano.imp, afilar: mano.afilar }); m.cache = mano.cache; return m; };
  const medirN = (ns, esc) => { let w = 0, a = cap * esc, b = 0; for (const n of ns) { const [ww, aa, bb] = medir1(n, esc); w += ww; a = Math.max(a, aa); b = Math.max(b, bb); } return [w, a, b]; };
  const medir1 = (n, esc) => {
    if (n[0] === 't') return [sub(esc).medir(n[1]), cap * esc, cap * esc * .3];
    if (n[0] === 'sim') { const w = (SIMBOLOS[n[1]] || [1])[0] * cap * esc, big = ['sum', 'int'].includes(n[1]); return [w + cap * esc * .15, cap * esc * (big ? 1.1 : 1), cap * esc * (big ? .3 : .1)]; }
    if (n[0] === 'frac') { const [wa, sa, ba] = medirN(n[1], esc * .8), [wb, sb, bb] = medirN(n[2], esc * .8); return [Math.max(wa, wb) + cap * esc * .5, cap * esc * .4 + ba + sa + cap * esc * .15, sb + bb + cap * esc * .05]; }
    if (n[0] === 'sup' || n[0] === 'sub') { const [wa, sa, ba] = medirN(n[1], esc), [wb, sb] = medirN(n[2], esc * .62); return [wa + wb + cap * esc * .08, n[0] === 'sup' ? Math.max(sa, sb + cap * esc * .55) : sa, ba + (n[0] === 'sub' ? cap * esc * .3 : 0)]; }
    if (n[0] === 'raiz') { const [wa, sa, ba] = medirN(n[1], esc); return [wa + cap * esc * .7, sa + cap * esc * .3, ba]; }
    return [0, 0, 0];
  };
  let k = 0;
  const pintar = (ns, x, base, esc) => {
    for (const n of ns) {
      k++; const r = azar(sem * 31 + k), e = cap * esc;
      if (n[0] === 't') x += sub(esc).escribir(ctx, x, base, n[1], col, `${sem}|${k}`);
      else if (n[0] === 'sim') {
        const S = SIMBOLOS[n[1]];
        if (S) S[1]().forEach((t) => {
          if (t[0] === 'p') punto(ctx, x + t[1] * e, base + t[2] * e, t[3] * e, col, sem + k, C);
          else if (t[0] === 'o') ovalo(ctx, x + t[1] * e, base + t[2] * e, t[3] * e, t[4] * e, col, ancho * esc, sem + k, { C });
          else trazo(ctx, t.map(([a, b]) => [x + a * e, base + b * e]), col, ancho * esc, sem + k * 7 + t.length, { regla: false, curva: .3, tiembla: .5, C });
        });
        else sub(esc).escribir(ctx, x, base, n[1], col);
        x += (S ? S[0] : 1) * e + e * .15;
      } else if (n[0] === 'frac') {
        const [wa, , ba] = medirN(n[1], esc * .8), [wb, sb] = medirN(n[2], esc * .8), W = Math.max(wa, wb) + e * .3, eje = base - e * .4;
        pintar(n[1], x + (W - wa) / 2 + e * .1, eje - e * .18 - ba, esc * .8);
        pintar(n[2], x + (W - wb) / 2 + e * .1, eje + e * .15 + sb, esc * .8);
        trazo(ctx, [[x + e * .05, eje + r.u(-1, 1) * ancho * .3], [x + W + e * .1, eje + r.u(-1, 1) * ancho]], col, ancho * esc, sem + k, { regla: false, curva: .4, C });
        x += W + e * .45;
      } else if (n[0] === 'sup' || n[0] === 'sub') {
        x = pintar(n[1], x, base, esc);
        const yb = n[0] === 'sup' ? base - e * .55 : base + e * .3;
        x = pintar(n[2], x + e * .05, yb + r.u(-1, 1) * e * .05, esc * .62) + e * .08;
      } else if (n[0] === 'raiz') {
        const [wa, sa] = medirN(n[1], esc), top = base - sa - e * .2;
        trazo(ctx, [[x, base - e * .45], [x + e * .15, base - e * .55], [x + e * .32, base + e * .08], [x + e * .55, top], [x + e * .8 + wa, top + r.u(-1, 1) * ancho]], col, ancho * esc, sem + k, { regla: false, curva: .2, tiembla: .5, C });
        x = pintar(n[1], x + e * .65, base, esc) + e * .2;
      }
    }
    return x;
  };
  return pintar(mateLeer(texto), x, base, 1) - x;
}

/* ══ LA HOJA ════════════════════════════════════════════════════════════════════════════════════════
   cfg: { C (px por cuadro), columnas, renglones, cuadro_mm, nombre, tinta, imperfeccion, carta, cuadricula,
          encabezado, adornos, pluma, calcar, afilar }.  Posiciones en cuadros, como en la herramienta de Python. */
export const PAPEL_PT = { carta: [612, 792], a4: [595.28, 841.89] };
export function geometria(cfg) {
  const C = cfg.C || 40, mm = cfg.cuadro_mm || 5, ptPorPx = (mm / 25.4 * 72) / C, K = C / 40;
  const tam = cfg.tam || (cfg.carta ? 'carta' : 'libreta'), suelta = tam !== 'libreta';
  const hz = suelta && !!cfg.horizontal, llena = suelta && (hz || !!cfg.llenar);
  const papelPt = suelta ? (hz ? [PAPEL_PT[tam][1], PAPEL_PT[tam][0]] : PAPEL_PT[tam]) : null;
  if (llena) {
    /* toda la hoja: los cuadros llenan el papel menos el margen, centrados */
    const W = Math.round(papelPt[0] / ptPorPx), H = Math.round(papelPt[1] / ptPorPx), M = Math.max(C, Math.round((cfg.margen_mm ?? 10) / mm * C));
    const cols = Math.floor((W - 2 * M) / C), x0 = Math.round((W - cols * C) / 2), top = M, y0 = top + 3 * C, filas = Math.floor((H - M - y0) / C);
    return { C, K, cols, rows: filas, filas, M, x0, y0, top, W, H, ptPorPx, mm, paginaPt: papelPt, tam, llena };
  }
  /* la hoja de la libreta a tamaño real; en carta o A4 va pegada arriba a la izquierda */
  const cols = cfg.columnas || 35, rows = cfg.renglones || 46, M = 2 * C;
  const top = M + (suelta ? C : 0), W = cols * C + 2 * M;
  const H = suelta ? Math.round(papelPt[1] / ptPorPx) : rows * C + 2 * M + 3 * C;
  const y0 = top + 3 * C;
  const filas = suelta ? Math.floor((H - Math.round(9.4 / mm * C) - y0) / C) : rows;
  return { C, K, cols, rows, filas, M, x0: M, y0, top, W, H, ptPorPx, mm, paginaPt: papelPt || [W * ptPorPx, H * ptPorPx], tam, llena };
}
/* Papeles: cuadro · raya (renglones con margen rojo) · puntos · profesional (libreta de renglones con marco y
   encabezado) · carpeta (hoja de carpeta: renglones y perforaciones) · liso. En los de renglones el texto se
   asienta en la raya: el paso de cada bloque se redondea a la distancia entre rayas. */
export const PAPELES = { cuadro: 'Cuadro', raya: 'Raya', puntos: 'Puntos', profesional: 'Profesional', carpeta: 'Carpeta', liso: 'Liso' };
export const COLOR_PAPEL = { blanco: [255, 255, 255], marfil: [250, 245, 230], reciclado: [238, 233, 222] };
export const tipoPapel = (cfg) => cfg.papel || (cfg.cuadricula === false ? 'liso' : 'cuadro');
export const conRayas = (papel) => papel === 'raya' || papel === 'profesional' || papel === 'carpeta';
const AZUL_RAYA = [150, 160, 230], ROJO_MARGEN = [240, 120, 120], LILA = [178, 182, 232];
function papel(ctx, g, cfg, REN) {
  const { C, K, x0, y0, W, H, cols, filas } = g, tipo = tipoPapel(cfg), lw = Math.max(1, Math.round(K)), o = lw % 2 ? .5 : 0;
  const xb = x0 + cols * C, yb = y0 + filas * C;
  ctx.fillStyle = rgb(COLOR_PAPEL[cfg.color] || COLOR_PAPEL.blanco); ctx.fillRect(0, 0, W, H);
  const linea = (col, a, b, c, d, ancho = lw) => { ctx.strokeStyle = rgb(col); ctx.lineWidth = ancho; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  if (tipo === 'cuadro') {
    ctx.strokeStyle = rgb(GRIS_CUADRO); ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i <= cols; i++) { ctx.moveTo(x0 + i * C + o, y0); ctx.lineTo(x0 + i * C + o, yb); }
    for (let j = 0; j <= filas; j++) { ctx.moveTo(x0, y0 + j * C + o); ctx.lineTo(xb, y0 + j * C + o); }
    ctx.stroke();
  } else if (tipo === 'puntos') {
    ctx.fillStyle = rgb([165, 160, 205]); ctx.beginPath(); const r = Math.max(.9, 1.5 * K);
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= filas; j++) { const x = x0 + i * C, y = y0 + j * C; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
    ctx.fill();
  } else if (tipo === 'raya' || tipo === 'carpeta') {
    ctx.strokeStyle = rgb(AZUL_RAYA); ctx.lineWidth = lw; ctx.beginPath();
    for (let j = REN; j <= filas; j += REN) { ctx.moveTo(0, y0 + j * C + o); ctx.lineTo(W, y0 + j * C + o); }
    ctx.stroke();
    linea(ROJO_MARGEN, x0 - .35 * C, 0, x0 - .35 * C, H, Math.max(1, 1.4 * K));
    if (tipo === 'carpeta') {
      /* tres perforaciones a 108 mm entre centros, como las hojas de carpeta */
      const paso = 108 / g.mm * C, r = 3 / g.mm * C, cx = Math.max(r * 1.4, x0 * .45);
      for (const k of [-1, 0, 1]) {
        const cy = H / 2 + k * paso; if (cy < r || cy > H - r) continue;
        ctx.fillStyle = 'rgba(70,60,50,.22)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(70,60,50,.18)'; ctx.lineWidth = lw; ctx.stroke();
      }
    }
  } else if (tipo === 'profesional') {
    /* libreta profesional de renglones: marco redondeado, encabezado con su raya y un círculo, raya roja arriba,
       margen rojo a la izquierda y renglones azules */
    const xa = x0 - .5 * C, xz = xb + .3 * C, lw2 = Math.max(1, 2 * K), rr = (a, b, c, d) => { ctx.beginPath(); ctx.roundRect(a, b, c - a, d - b, C * .5); ctx.stroke(); };
    ctx.strokeStyle = rgb(LILA); ctx.lineWidth = lw2;
    rr(xa, g.top - .9 * C, xz, g.top + 2.55 * C); rr(xa, y0 - .3 * C, xz, yb + .5 * C);
    linea(LILA, x0 + 1.2 * C, g.top + C, xz - .5 * C, g.top + .9 * C, lw2);
    ctx.beginPath(); ctx.arc(x0 + .4 * C, g.top + .15 * C, .5 * C, 0, Math.PI * 2); ctx.lineWidth = Math.max(1, 2.2 * K); ctx.stroke();
    ctx.strokeStyle = rgb(AZUL_RAYA); ctx.lineWidth = Math.max(1, 1.6 * K); ctx.beginPath();
    for (let j = REN; j <= filas; j += REN) { ctx.moveTo(xa + .1 * C, y0 + j * C); ctx.lineTo(xz - .1 * C, y0 + j * C); }
    ctx.stroke();
    linea(ROJO_MARGEN, xa + .2 * C, y0 - .3 * C, xz - .2 * C, y0 - .45 * C, Math.max(1, 1.6 * K));
    linea(ROJO_MARGEN, x0 + .45 * C, y0 - .3 * C, x0 + .35 * C, yb + .5 * C, Math.max(1, 1.6 * K));
    linea([200, 205, 240], x0 - .2 * C, y0 - .3 * C, x0 - .25 * C, yb + .5 * C, Math.max(1, 1.2 * K));
  }
  return tipo;
}
/* las cajas de las imágenes pegadas, en pixeles de la hoja */
const cajasImagen = (pagina, g) => (pagina?.dibujos || []).filter((d) => d.tipo === 'imagen').map((d) => [g.x0 + d.x * g.C, g.y0 + d.y * g.C, (d.w || 8) * g.C, (d.h || 6) * g.C]);
/* Un «lienzo» de mentiras que en vez de pintar escribe trazos de PDF: el papel vectorial sale del MISMO código que
   pinta el papel en pantalla (`papel`), así que lo que se ve es lo que se imprime. Lo semitransparente se mezcla con
   el color del papel (en el PDF nada lleva transparencia). Coordenadas en pixeles de la hoja; el PDF las voltea. */
function lapizPDF(fondo) {
  const ops = [], n = (v) => +(+v).toFixed(2); let camino = [], relleno = '0 0 0', linea = '0 0 0', ancho = 1;
  const col = (s) => { const m = String(s).match(/[\d.]+/g).map(Number), a = m[3] ?? 1; return m.slice(0, 3).map((v, i) => ((v * a + fondo[i] * (1 - a)) / 255).toFixed(3)).join(' '); };
  const curva = (x, y, r, k) => { const q = .5523 * r; return `${n(x + r)} ${n(y)} m ${n(x + r)} ${n(y + q)} ${n(x + q)} ${n(y + r)} ${n(x)} ${n(y + r)} c ${n(x - q)} ${n(y + r)} ${n(x - r)} ${n(y + q)} ${n(x - r)} ${n(y)} c ${n(x - r)} ${n(y - q)} ${n(x - q)} ${n(y - r)} ${n(x)} ${n(y - r)} c ${n(x + q)} ${n(y - r)} ${n(x + r)} ${n(y - q)} ${n(x + r)} ${n(y)} c`; };
  return {
    ops, set fillStyle(v) { relleno = col(v); }, set strokeStyle(v) { linea = col(v); }, set lineWidth(v) { ancho = v; }, get lineWidth() { return ancho; },
    beginPath() { camino = []; }, moveTo(x, y) { camino.push(`${n(x)} ${n(y)} m`); }, lineTo(x, y) { camino.push(`${n(x)} ${n(y)} l`); },
    arc(x, y, r) { camino.push(curva(x, y, r)); },        // el papel sólo usa círculos completos
    roundRect(x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2); const q = r * .4477;
      camino.push(`${n(x + r)} ${n(y)} m ${n(x + w - r)} ${n(y)} l ${n(x + w - q)} ${n(y)} ${n(x + w)} ${n(y + q)} ${n(x + w)} ${n(y + r)} c ${n(x + w)} ${n(y + h - r)} l ${n(x + w)} ${n(y + h - q)} ${n(x + w - q)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)} c ${n(x + r)} ${n(y + h)} l ${n(x + q)} ${n(y + h)} ${n(x)} ${n(y + h - q)} ${n(x)} ${n(y + h - r)} c ${n(x)} ${n(y + r)} l ${n(x)} ${n(y + q)} ${n(x + q)} ${n(y)} ${n(x + r)} ${n(y)} c h`);
    },
    rect(x, y, w, h) { camino.push(`${n(x)} ${n(y)} ${n(w)} ${n(h)} re`); },
    fillRect(x, y, w, h) { ops.push(`${relleno} rg ${n(x)} ${n(y)} ${n(w)} ${n(h)} re f`); },
    fill() { if (camino.length) ops.push(`${relleno} rg ${camino.join(' ')} f`); },
    stroke() { if (camino.length) ops.push(`${linea} RG ${n(ancho)} w ${camino.join(' ')} S`); },
  };
}
/** El papel de una hoja como trazos de PDF (en pixeles de la hoja, y hacia abajo), con blanco debajo de las imágenes. */
export function papelPDF(pagina, cfg, letra) {
  const g = geometria(cfg), L = lapizPDF(COLOR_PAPEL[cfg.color] || COLOR_PAPEL.blanco);
  papel(L, g, { ...cfg, papelAparte: false }, letra?.renglon || 2);
  for (const [x, y, w, h] of cajasImagen(pagina, g)) { L.fillStyle = 'rgb(255,255,255)'; L.fillRect(x, y, w, h); }
  return L.ops.join('\n');
}
/** El paso de renglón (en cuadros) asentado en las rayas del papel: múltiplo de la distancia entre rayas. */
export const enRaya = (paso, rayas) => (rayas ? Math.max(1, Math.ceil(paso / rayas - .001)) * rayas : paso);
const MESES = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'];
const GRIS_FORMATO = [190, 180, 225], GRIS_CUADRO = [205, 200, 235];

/** Las marcas dentro del texto: **negritas** y ==marcatextos==. Devuelve palabras con su estilo. */
export function palabras(par) {
  // se parte sólo por espacios: una marca pegada a un signo («corazón==.») no deja el signo suelto
  const out = []; let neg = false, res = false;
  for (const crudo of String(par).split(/ +/)) {
    if (!crudo) continue;
    let k = 0, ini = null;
    for (const pz of crudo.split(/(\*\*|==)/)) {
      if (pz === '**') neg = !neg; else if (pz === '==') res = !res;
      else if (pz && ini === null) ini = { neg, res };
      k++;
    }
    const t = crudo.replace(/\*\*|==/g, '');
    if (t) out.push({ t: t + ' ', neg: ini?.neg ?? neg, res: ini?.res ?? res });
  }
  return out;
}
export const sinMarcas = (t) => String(t || '').replace(/\*\*|==/g, '');
/** Parte un texto en renglones que caben en `ancho` px (respeta los saltos de línea; el primer renglón de cada
    párrafo puede ir con sangría). */
function partir(mano, texto, ancho, sangria = 0) {
  const out = [];
  for (const par of String(texto).split('\n')) {
    let actual = [], w = 0, primero = true;
    for (const pal of palabras(par)) {
      const pw = mano.medir(pal.t), lim = ancho - (primero ? sangria : 0);
      if (actual.length && w + pw > lim) { out.push({ palabras: actual, primero }); actual = []; w = 0; primero = false; }
      actual.push(pal); w += pw;
    }
    out.push({ palabras: actual, primero });
  }
  return out;
}

/* «Abreviar» (2.º análisis, 4 dic): un alumno no escribe «porque» completo cada vez. Se cambia una parte de las
   palabras comunes por su abreviatura de cuaderno, con semilla (la misma hoja sale igual). Sólo letras y punto:
   nada de «/» ni «+», que la letra de la persona puede no traer. Los títulos (renglones con #) no se tocan. */
const ABREV = [
  [/\bporque\b/g, 'xq', .8], [/\bpor qué\b/g, 'x q', .6], [/\btambién\b/g, 'tmb', .7], [/\bpor ejemplo\b/gi, 'p. ej.', .9],
  [/\bejemplo\b/g, 'ej.', .5], [/\baproximadamente\b/g, 'aprox.', .9], [/\bnúmero\b/g, 'núm.', .7], [/\bdefinición\b/g, 'def.', .6],
  [/\binformación\b/g, 'info', .6], [/\bcaracterísticas\b/g, 'caract.', .6], [/\bimportante\b/g, 'imp.', .4],
  [/\bque\b/g, 'q', .55], [/\bpor\b/g, 'x', .35], [/\bcon respecto a\b/g, 'resp. a', .8], [/\betcétera\b/g, 'etc.', 1],
  [/\bmientras\b/g, 'mient.', .3], [/\bpersonas\b/g, 'pers.', .4], [/\bsiguiente\b/g, 'sig.', .6], [/\bgeneralmente\b/g, 'gralmente', .7],
];
export function abreviar(texto, semilla = 1) {
  let n = 0; const tira = (p) => (hashCrudo(semilla + '|' + n++) % 1000) / 1000 < p;
  return String(texto).split('\n').map((l) => {
    if (/^\s*#/.test(l)) return l;
    for (const [re, por, p] of ABREV) l = l.replace(re, (m) => (!tira(p) ? m : m[0] !== m[0].toLowerCase() ? por[0].toUpperCase() + por.slice(1) : por));
    return l.replace(/(\b(?:aprox|ej|núm|def|caract|imp|etc|sig|mient|pers|resp)\.)\./g, '$1');   /* «aproximadamente.» → «aprox.», no «aprox..» */
  }).join('\n');
}

/* ── el estilo del apunte: cómo van títulos, subtítulos, párrafos y listas (cada bloque puede cambiarlo) ── */
export const ESTILO = {
  // de fábrica, como en los apuntes de verdad: título en rojo, subtítulo con pluma de gel más grande y su raya abajo
  titulo: { color: 'rojo', grande: 1.6, pluma: '', adorno: 'ninguno', centrado: true },
  sub: { color: 'negro', grande: 1.3, pluma: 'gel', adorno: 'linea', centrado: false },
  parrafo: { sangria: 0, inicial: 'normal' },
  lista: { marca: 'punto', color: 'verde' },
};
/* Perfiles de escritura: un juego completo de papel, pluma, tinta, estilo de títulos y «como escribe la gente».
   Se aplican al apunte; los que guarda la persona viven en la app (kv «perfiles»). */
export const PERFILES = [
  { id: 'clasico', nombre: 'Clásico', papel: 'cuadro', pen: { tipo: 'gel', mm: 0.7 }, tinta: 'azul', roles: {}, humano: {} },
  { id: 'estudio', nombre: 'Estudio', papel: 'raya', pen: { tipo: 'gel', mm: 0.5 }, tinta: 'azul',
    roles: { titulo: { color: 'morado', adorno: 'resalta', colorAdorno: 'amarillo' }, sub: { color: 'rosa', adorno: 'subraya', colorAdorno: 'azul' }, parrafo: { inicial: 'color' }, lista: { marca: 'estrella', color: 'naranja' } },
    humano: { tamano: true } },
  { id: 'tecnico', nombre: 'Técnico', papel: 'puntos', pen: { tipo: 'fino', mm: 0.3 }, tinta: 'negro',
    roles: { titulo: { color: 'negro', adorno: 'doble', colorAdorno: 'azul', centrado: false, grande: 1.5 }, sub: { color: 'azul', adorno: 'linea' }, lista: { marca: 'numero', color: 'azul' } }, humano: {} },
  { id: 'minimo', nombre: 'Mínimo', papel: 'liso', pen: { tipo: 'gel', mm: 0.5 }, tinta: 'negro',
    roles: { titulo: { color: 'negro', adorno: 'ninguno', centrado: false, grande: 1.8, pluma: 'gel' }, sub: { color: 'negro', adorno: 'ninguno', grande: 1.2, pluma: '' }, lista: { marca: 'guion', color: 'morado' } }, humano: {} },
  { id: 'personal', nombre: 'Personal', papel: 'profesional', pen: { tipo: 'bolita', mm: 0.7 }, tinta: 'azul',
    roles: { titulo: { color: 'rojo', adorno: 'doble', colorAdorno: 'rosa' }, sub: { color: 'vino', adorno: 'sombra', colorAdorno: 'amarillo' }, lista: { marca: 'flecha', color: 'verde' } },
    humano: { fina: true, prisa: true, tachones: true, variado: true } },
];
/* «Títulos variados» (2.º análisis de realismo, 4 dic): en un apunte de verdad no todos los títulos llevan el mismo
   adorno ni el mismo color. Cada uno elige el suyo por su propio texto (repetible) y lo que el bloque trae puesto a mano
   manda. Sólo cambia color, adorno y si va centrado: el tamaño no, así el acomodo de la hoja no se mueve. */
const VARIA = {
  titulo: { ad: ['ninguno', 'resalta', 'doble', 'caja', 'subraya', 'sombra'], col: ['rojo', 'negro', 'azul', 'morado', 'vino', 'verde'] },
  sub: { ad: ['linea', 'subraya', 'resalta', 'caja', 'sombra', 'ninguno', 'doble'], col: ['negro', 'azul', 'rojo', 'verde', 'morado', 'vino', 'cafe'] },
};
const VARIA_MARCA = ['amarillo', 'azul', 'rosa', 'naranja', 'verde', 'turquesa'];
function efectivo(b, est, hm = null) {
  if (!b.rol) return b;
  let e = { ...ESTILO[b.rol], ...(est?.[b.rol] || {}) }; const o = { ...b };
  if (hm?.variado && VARIA[b.rol]) {
    const k = hashCrudo('varia|' + b.rol + '|' + (b.texto || '')), V = VARIA[b.rol];
    e = { ...e, adorno: V.ad[k % V.ad.length], color: V.col[(k >>> 4) % V.col.length], colorAdorno: VARIA_MARCA[(k >>> 8) % VARIA_MARCA.length] };
    if (b.rol === 'titulo') e.centrado = ((k >>> 12) & 3) !== 0;
  }
  if (b.rol === 'titulo' || b.rol === 'sub') {
    o.color ??= e.color; o.grande ??= e.grande; o.centrado ??= e.centrado; o.plumaTipo ??= e.pluma;
    const ad = b.adorno ?? e.adorno, ca = e.colorAdorno || (b.rol === 'titulo' ? 'amarillo' : 'azul');
    if (ad === 'linea') o.subrayaLinea ??= o.color; else if (ad === 'subraya') o.subraya ??= ca; else if (ad === 'resalta') o.resaltado ??= ca; else if (ad === 'caja') o.caja ??= o.color; else if (ad === 'sombra') o.sombra ??= ca;
    else if (ad === 'doble') { o.subraya ??= ca; o.doble = true; }
    if (b.rol === 'sub' && o.plumaTipo === 'gel') o.plumaMm ??= .5;
  } else if (b.rol === 'parrafo') { o.sangria ??= e.sangria; o.inicial ??= e.inicial; }
  else if (b.rol === 'lista') { o.vineta ??= e.color; o.marca ??= e.marca; }
  return o;
}

/** Cuánto ocupa un bloque de texto, en cuadros (para acomodar, tocar y arrastrar). */
export function cajaBloque(letra, b, est = null, pen = null, rayas = 0) {
  b = efectivo(b, est);
  const C = 40, mult = b.grande || 1;
  if (b.mate) { const l = String(b.texto).split('\n'); const paso = Math.max(1, Math.round((b.inter || (b.texto.includes('\\frac') ? 3 : 2)) * mult)); return { w: b.w || 10, h: paso * l.length + .4 }; }
  const p2 = (b.plumaTipo || b.plumaMm != null) && pen ? { tipo: b.plumaTipo || pen.tipo, mm: b.plumaMm ?? (b.plumaTipo === 'plumon' ? 1.0 : pen.mm) } : pen;
  const m = new Mano(letra, (letra.alto || .8) * C * mult, { pluma: p2 }), ancho = Math.round(b.w || 10) * C, sangria = b.vineta ? C * .75 : 0;
  const ren = partir(m, b.texto || ' ', ancho - sangria - C * .2, (b.sangria || 0) * C), paso = enRaya(Math.max(1, Math.round((b.inter || letra.renglon || 2) * mult), Math.ceil(m.cap * 1.3 / C)), rayas);
  return { w: Math.round(b.w || 10), h: paso * ren.length + .4, renglones: ren.length };
}

/** Dibuja una hoja completa sobre `ctx` (del tamaño de geometria(cfg)). */
/* Una imagen pegada en la hoja. `fuente` es un ImageBitmap (o imagen) ya cargado: el dibujo es síncrono y la
   app los carga antes de pintar. Estilos: normal · sticker (orilla blanca y sombrita, como calcomanía; sirve
   sobre todo con el fondo quitado) · pegada (cinta adhesiva en las esquinas, como foto pegada al cuaderno). */
function imagen(ctx, d, [x, y], C, K, fuente) {
  const w = (d.w || 8) * C, h = (d.h || 6) * C;
  if (!fuente) { ctx.save(); ctx.strokeStyle = 'rgba(120,110,140,.5)'; ctx.setLineDash([4 * K, 4 * K]); ctx.lineWidth = 1.5 * K; ctx.strokeRect(x, y, w, h); ctx.restore(); return; }
  ctx.save();
  /* sombra: de fábrica sí en sticker y pegada, no en normal; se prende o apaga por imagen (d.sombra) */
  const sombra = d.sombra ?? (d.estilo === 'sticker' || d.estilo === 'pegada');
  const conSombra = (blur, y, a) => { if (sombra) { ctx.shadowColor = `rgba(40,30,60,${a})`; ctx.shadowBlur = C * blur; ctx.shadowOffsetY = C * y; } };
  if (d.estilo === 'sticker') {
    const o = Math.max(2, Math.round(C * .22)), cv = lienzo(Math.ceil(w + 2 * o), Math.ceil(h + 2 * o)), g = cv.getContext('2d');
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.drawImage(fuente, o + Math.cos(a) * o, o + Math.sin(a) * o, w, h); }
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    conSombra(.35, .12, .28);
    ctx.drawImage(cv, x - o, y - o); ctx.shadowColor = 'transparent';
    ctx.drawImage(fuente, x, y, w, h);
  } else if (d.estilo === 'pegada') {
    conSombra(.25, .08, .22);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); ctx.shadowColor = 'transparent';
    ctx.drawImage(fuente, x, y, w, h);
    ctx.fillStyle = 'rgba(236,226,190,.78)';
    for (const [cx, cy, a] of [[x, y, -.6], [x + w, y + h, -.6]]) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillRect(-C * 1.1, -C * .32, C * 2.2, C * .64); ctx.restore(); }
  } else { conSombra(.3, .1, .3); ctx.drawImage(fuente, x, y, w, h); }
  ctx.restore();
}
export function dibujarHoja(ctx, pagina, cfg, letra, num = 1) {
  const antes = SAL; SAL = cfg.semilla ? '~' + cfg.semilla : '';
  try { pintarHoja(ctx, pagina, cfg, letra, num); } finally { SAL = antes; }
}
function pintarHoja(ctx, pagina, cfg, letra, num) {
  const g = geometria(cfg), { C, K, x0, y0, W, H } = g, imp = cfg.imperfeccion ?? 1;
  const H_ = cfg.humano || {}, PEN = cfg.pen || null, cansa = H_.cansancio ? num - 1 : 0;
  const TINTA = tono(TINTAS[cfg.tinta] || TINTAS.azul, PEN?.tipo), impE = Math.min(1.6, imp * (1 + .14 * cansa) + (H_.prisa ? .35 : 0)), impH = impE * (letra.soltura ?? 1);
  const ALTO = letra.alto || .8, REN = letra.renglon || 2;
  /* el texto que se escribe, con su lugar, para la capa invisible del PDF (se puede buscar y copiar) */
  const anota = cfg.texto ? (t, x, y, w, s, l = Math.random()) => { t = String(t).trim(); if (t) cfg.texto.push({ t, x, y, w, s, l }); } : () => {};
  const manosChueco = new Map();
  const manoDe = (mult = 1, pen = PEN) => new Mano(letra, ALTO * C * mult * Math.min(1.08, 1 + .012 * cansa), { imp: impE, afilar: cfg.afilar ?? C > 40, pluma: pen, pxmm: C / g.mm, inclina: H_.prisa ? .13 : 0 });
  ctx.save(); let tipoP;
  if (cfg.papelAparte) {
    /* papel vectorial: el papel va en trazos del PDF y aquí sólo la tinta, en blanco (el PDF la multiplica encima).
       Debajo de cada imagen el papel sí se pinta aquí, y en el PDF ahí va blanco: las fotos no se transparentan. */
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); tipoP = tipoPapel(cfg);
    const cajas = cajasImagen(pagina, g);
    if (cajas.length) { ctx.save(); ctx.beginPath(); for (const [a, b2, c2, d2] of cajas) ctx.rect(a, b2, c2, d2); ctx.clip(); papel(ctx, g, cfg, REN); ctx.restore(); }
  } else tipoP = papel(ctx, g, cfg, REN);
  const RAY = conRayas(tipoP) ? REN : 0;
  const fe = manoDe(1);
  if (tipoP === 'profesional') {
    if (cfg.nombre && cfg.encabezado !== false) fe.escribir(ctx, x0 + 1.5 * C, g.top + .75 * C, cfg.nombre, TINTA, 'nombre' + num);
    if (pagina.fecha && cfg.encabezado !== false) fe.escribir(ctx, x0 + g.cols * C - 1.5 * C - fe.medir(pagina.fecha), g.top + 2.2 * C, pagina.fecha, TINTA, 'fecha' + num);
  } else if (cfg.encabezado !== false) {
    ctx.strokeStyle = ctx.fillStyle = rgb(GRIS_FORMATO); ctx.lineWidth = 2 * K; ctx.font = `${Math.round(C * .38)}px Archivo, Arial, sans-serif`; ctx.textBaseline = 'middle';
    MESES.forEach((d, k) => { const cx = x0 + k * 2.3 * C; ctx.strokeRect(cx, g.top + .15 * C, .5 * C, .5 * C); ctx.fillText(d, cx + .6 * C, g.top + .4 * C); });
    const rr = (a, b, c, d) => { ctx.beginPath(); ctx.roundRect(a, b, c - a, d - b, C * .3); ctx.stroke(); };
    rr(x0 + g.cols * C * .68, g.top, x0 + g.cols * C, g.top + .85 * C); ctx.fillText('FECHA', x0 + g.cols * C * .69, g.top + .42 * C);
    rr(x0, g.top + C, x0 + g.cols * C, g.top + 2.1 * C);
    if (pagina.fecha) fe.escribir(ctx, x0 + g.cols * C * .8, g.top + .8 * C, pagina.fecha, TINTA, 'fecha' + num);
    if (cfg.nombre) fe.escribir(ctx, x0 + C * .4, g.top + 1.9 * C, cfg.nombre, TINTA, 'nombre' + num);
  }
  ctx.restore();
  const P = (x, y) => [x0 + x * C, y0 + y * C];
  let nAdorno = 0;
  // dibujos de fondo (van antes que el texto)
  for (const d of pagina.dibujos || []) {
    const sem = hash(JSON.stringify(d) + num), col = colorDe(d.color, TINTA);
    switch (d.tipo) {
      case 'rayas': for (const [a, b, c2, e] of d.trazos) trazo(ctx, [P(a, b), P(c2, e)], colorDe(d.color, TINTAS.negro), 4 * K, hash(String([a, b])), { C }); break;
      case 'bolita': if (cfg.adornos === false) { ovalo(ctx, ...P(d.x, d.y), (d.r || .6) * C, (d.r || .6) * C, col, 2 * K, sem, { C }); } else adorno(ctx, ...P(d.x, d.y), (d.r || .6) * C, MARCAS[d.color] || MARCAS.rosa, sem, nAdorno++, K, C); break;
      case 'adorno': adorno(ctx, ...P(d.x, d.y), (d.r || .5) * C, MARCAS[d.color] || MARCAS.rosa, sem, d.forma != null ? ADORNOS.indexOf(d.forma) : nAdorno++, K, C); break;
      case 'onda': onda(ctx, P(d.x, 0)[0], P(d.x + d.w, 0)[0], P(0, d.y)[1], MARCAS[d.color] || MARCAS.azul, (d.alto || .2) * C, (d.ancho || 5) * K, sem, C, K); break;
      case 'icono': icono(ctx, d.nombre, ...P(d.x, d.y), (d.tam || 1.6) * C, col, sem, K, C); break;
      case 'flecha': flecha(ctx, P(...d.de), P(...d.a), colorDe(d.color, TINTA), 3.2 * K, sem, d.curva || 0, C); break;
      case 'ovalo': ovalo(ctx, ...P(d.x, d.y), d.rx * C, (d.ry ?? d.rx) * C, col, 3.2 * K, sem, { C }); break;
      case 'punto': punto(ctx, ...P(d.x, d.y), (d.r || .15) * C, col, sem, C); break;
      case 'grafica': grafica(ctx, d, g, letra, cfg, sem, TINTA); break;
      case 'tabla': tabla(ctx, d, g, letra, cfg, sem, TINTA); break;
      case 'imagen': imagen(ctx, d, P(d.x, d.y), C, K, cfg.imagenes?.get(d.img)); break;
      case 'mapa': mapa(ctx, d, g, letra, cfg, sem, TINTA, anota); break;
      default: break;     // los recuadros «dibuja: …» de la herramienta de Python no se pintan aquí
    }
  }
  // bloques de texto
  for (const b0 of pagina.bloques || []) {
    const b = efectivo(b0, cfg.estilo, H_), mult = b.grande || 1, col = colorDe(b.color, TINTA), sem = hash(b.texto + num);
    const bx = x0 + Math.round(b.x) * C, by = y0 + Math.round(b.y) * C, ancho = Math.round(b.w || 10) * C;
    const pen = (b.plumaTipo || b.plumaMm != null) && PEN ? { tipo: b.plumaTipo || PEN.tipo, mm: b.plumaMm ?? (b.plumaTipo === 'plumon' ? 1.0 : PEN.mm) } : PEN;
    if (b.mate) {
      const m = manoDe(mult), paso = Math.max(1, Math.round((b.inter || (b.texto.includes('\\frac') ? 3 : 2)) * mult)) * C;
      const lineas = b.texto.split('\n'); let mx = 0;
      lineas.forEach((l, k) => { mx = Math.max(mx, mate(ctx, m, bx, by + paso * (k + 1) - C * .18 - (l.includes('\\frac') ? C * .5 : 0), l, col, hash(l) % 100000, C)); });
      if (b.caja) caja(ctx, bx - C * .25, by - C * .1, bx + Math.max(mx, ancho) + C * .3, by + paso * lineas.length + C * .3, colorDe(b.caja, TINTA), 4 * K, sem, C);
      continue;
    }
    const m = manoDe(mult, pen), sangria = b.vineta ? C * .75 : 0, sangria1 = (b.sangria || 0) * C;
    const ren = partir(m, b.texto, ancho - sangria - C * .2, sangria1);
    const paso = enRaya(Math.max(1, Math.round((b.inter || REN) * mult), Math.ceil(m.cap * 1.3 / C)), RAY) * C, fin = by + paso * ren.length;   // si la letra creció, el renglón también
    if (b.caja) {
      /* en títulos y subtítulos el recuadro abraza al texto (Carlos vio uno que cruzaba la hoja casi vacío, 4 dic);
         en un párrafo sigue siendo del ancho del bloque */
      let izq = bx - C * .25, der = bx + ancho + C * .1;
      if (b.rol === 'titulo' || b.rol === 'sub') {
        const xs = ren.map((rn) => { const w = rn.palabras.reduce((s2, w2) => s2 + m.medir(w2.t), 0), libre = ancho - sangria - (rn.primero ? sangria1 : 0), x = bx + sangria + (rn.primero ? sangria1 : 0) + (b.centrado ? Math.max(0, (libre - w) / 2) : 0); return [x, x + w]; });
        izq = Math.min(...xs.map((v) => v[0])) - C * .35; der = Math.max(...xs.map((v) => v[1])) + C * .4;
      }
      caja(ctx, izq, by - C * .1, der, fin + C * .3, colorDe(b.caja, TINTA), 4 * K, sem, C);
    }
    let nLista = b.num || 1, primeraLetra = true;
    ren.forEach((rn, k) => {
      primeraLetra = rn.primero;
      const r = azar(sem * 3 + k), linea = by + paso * (k + 1) - C * .18;
      // a veces la gente escribe un renglón más chico (se le acaba el espacio) o más grande
      let f = 1;
      if (H_.tamano && !b.rol?.match(/titulo|sub/)) f = r.si(.07) ? .86 : r.si(.06) ? 1.1 : 1 + r.u(-.04, .04);
      const mr = f === 1 ? m : manoDe(mult * f, pen);
      const anchoRen = rn.palabras.reduce((s2, w) => s2 + mr.medir(w.t), 0), libre = ancho - sangria - (rn.primero ? sangria1 : 0);
      let x = bx + sangria + (rn.primero ? sangria1 : 0) + (b.centrado ? Math.max(0, (libre - anchoRen) / 2) : 0);
      if (b.resaltado) resaltar(ctx, x - 6 * K, linea - .8 * C * mult - 6 * K, x + anchoRen + 6 * K, linea + 8 * K, MARCAS[b.resaltado] || MARCAS.amarillo, sem + k, K, C);
      if (b.subrayaLinea) {
        const lw = Math.max(1.2, mr.trazoBase * mr.f * 1.05);
        trazo(ctx, [[x - C * .1, linea + C * .2], [x + anchoRen + C * .05, linea + C * .2 + r.u(-1, 1) * K]], colorDe(b.subrayaLinea, TINTA), lw, sem + 31 * k, { C, regla: false });
      }
      if (b.subraya && k === ren.length - 1) {
        onda(ctx, bx + sangria, x + anchoRen + C * .2, linea + C * .3, MARCAS[b.subraya] || MARCAS.azul, C * .12, 4 * K, sem + 99, C, K);
        if (b.doble) onda(ctx, bx + sangria + C * .3, x + anchoRen, linea + C * .55, MARCAS[b.subraya] || MARCAS.azul, C * .08, 3 * K, sem + 98, C, K);
      }
      if (b.vineta && rn.primero && rn.palabras.length) {
        const vc = MARCAS[b.vineta] || TINTAS[b.vineta] || MARCAS.verde, yy = linea - .8 * C * .4;
        if (b.marca === 'guion') trazo(ctx, [[bx + C * .12, yy], [bx + C * .5, yy + r.u(-1, 1)]], vc, 3.2 * K, sem + 7 * k, { C });
        else if (b.marca === 'numero') mr.escribir(ctx, bx, linea, `${nLista++}.`, vc, 'n' + sem + k);
        else if (b.marca === 'estrella') adorno(ctx, bx + C * .32, yy, C * .24, vc, sem + 7 * k, 1, K, C);
        else if (b.marca === 'flecha') flecha(ctx, [bx + C * .05, yy], [bx + C * .55, yy], vc, 2.6 * K, sem + 7 * k, 0, C);
        else punto(ctx, bx + C * .3, yy, C * .15, vc, sem + 7 * k, C);
      }
      let alto = null;
      /* chueco: el renglón se le va hacia arriba (o abajo) y baila, y cada palabra sale de otro tamaño (Carlos, 3 dic) */
      const chueco = H_.chueco && !b.rol?.match(/titulo|sub/), x00 = x, incl = chueco ? (r.si(.7) ? r.u(-.032, .012) : r.u(-.01, .028)) : 0;
      let deriva = chueco ? r.u(-.12, .15) * C : 0;
      for (const w of rn.palabras) {
        let yb = linea;
        if (imp) { if (alto === null || r.si(.35)) alto = r.si(.45) ? 0 : r.u(.08, .26); else alto = Math.min(.3, Math.max(0, alto + r.u(-.07, .07))); yb = linea + C * .18 - C * alto * impH * Math.min(1, imp) - C * .02; }
        let mw_ = mr;
        if (chueco) { deriva = Math.max(-.2 * C, Math.min(.2 * C, deriva + r.u(-.06, .06) * C)); yb += (x - x00) * incl + deriva; const fz = Math.round(r.u(.88, 1.32) * 10) / 10; if (fz !== 1) { const kk = mult * f * fz + '|' + (pen === PEN); mw_ = manosChueco.get(kk) || manosChueco.set(kk, manoDe(mult * f * fz, pen)).get(kk); } }
        /* de fábrica el trazo va delgado, como escribe Carlos (4 dic: «son mucho más delgadas»); «Trazo grueso» regresa al de antes */
        let gros = H_.grueso ? 1 : .6; if (H_.fina) gros *= r.si(.25) ? r.u(.8, .9) : r.u(.95, 1.06);
        if (H_.delgada) gros *= .62;
        if (w.neg) gros *= PEN ? 1.65 : 1;
        const ww = mr.medir(w.t);
        if (w.res) resaltar(ctx, x - 3 * K, yb - .62 * C * mult * f, x + ww - mr.espacio * .7, yb + 5 * K, MARCAS[b.marcatextos] || MARCAS.amarillo, sem + hash(w.t), K, C);
        // tachones: escribe mal, lo tacha y lo vuelve a escribir (sólo en el texto de corrido)
        if (H_.tachones && !b.rol?.match(/titulo|sub/) && w.t.trim().length > 3 && r.si(.018)) {
          const mal = w.t.trim().slice(0, -2) + 'o', mw = mr.medir(mal);
          mr.escribir(ctx, x, yb, mal, col, 'tacha' + sem + x, gros);
          trazo(ctx, [[x - 2 * K, yb - .3 * C], [x + mw + 2 * K, yb - .36 * C]], col, 2.6 * K, sem + x | 0, { C, regla: false });
          x += mw + mr.espacio;
        }
        if (b.sombra) mr.escribir(ctx, x + C * .07, yb + C * .07, w.t, MARCAS[b.sombra] || MARCAS.amarillo, 's' + sem + k, gros);
        let tx = w.t, xi = x;
        if (primeraLetra && rn.primero && b.inicial && b.inicial !== 'normal' && tx.trim()) {
          const ch0 = tx.trim()[0], mi = b.inicial === 'grande' ? manoDe(mult * 1.45, pen) : mr;
          const ci = b.inicial === 'grande' ? col : colorDe(b.colorInicial || 'rojo', TINTA);
          xi += mi.escribir(ctx, xi, yb, ch0, ci, 'ini' + sem, gros * (b.inicial === 'grande' ? 1.2 : 1)) + mr.gap;
          tx = tx.trim().slice(1) + ' ';
        }
        primeraLetra = false;
        mw_.escribir(ctx, xi, yb, tx, col, null, gros); anota(w.t, x, yb, ww, mw_.cap, sem + '|' + k);
        if (w.neg && !PEN) mw_.escribir(ctx, xi + .9 * K, yb, tx, col, null, gros);
        x += Math.max(mw_ === mr ? ww : mw_.medir(w.t), xi - x + mw_.medir(tx)) + (imp ? C * r.u(0, .12) * impH : 0) + (H_.prisa ? C * .06 : 0) + (chueco ? C * r.u(-.05, .14) : 0);
      }
    });
  }
  return g;
}

function grafica(ctx, d, g, letra, cfg, sem, TINTA) {
  const { C, K, x0, y0 } = g, r = azar(sem), X = x0 + d.x * C, Y = y0 + d.y * C, W = (d.w || 10) * C, H = (d.h || 8) * C;
  const tinta = TINTAS[d.tinta] || TINTA, ancho = 3.2 * K, chica = new Mano(letra, .8 * C * .6, { imp: cfg.imperfeccion ?? 1, afilar: C > 40 });
  const color = MARCAS[d.color] || MARCAS.azul, et = d.etiquetas || [], cols = ['rosa', 'azul', 'amarillo', 'verde', 'morado', 'naranja', 'turquesa'].map((c) => MARCAS[c]);
  const modoDe = () => { const m = d.relleno || 'rayas'; return m === 'mixto' ? r.elige(['rayas', 'color', 'marcatextos']) : m; };
  const texto = (s, x, y) => chica.escribir(ctx, x - chica.medir(String(s)) / 2, y, String(s), tinta);
  if (d.pastel) {
    const tot = d.pastel.reduce((s, v) => s + v, 0), cx = X + W / 2, cy = Y + H / 2, R = Math.min(W, H) / 2 * .8; let a = -90;
    d.pastel.forEach((v, i) => {
      const b = a + 360 * v / tot;
      rellenoFigura(ctx, [[cx, cy], ...arco(cx, cy, R * .95, R * .95, a + 1, b - 1, 24)], cols[i % 7], sem + 50 + i, modoDe(), C * .22, 30 + 50 * i, C, K);
      trazo(ctx, [[cx, cy], [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)]], tinta, ancho, sem + i, { C });
      if (i < et.length) { const m = (a + b) / 2 * Math.PI / 180; texto(et[i], cx + (R + C * .7) * Math.cos(m), cy + (R + C * .7) * Math.sin(m) + chica.cap / 2); }
      a = b;
    });
    ovalo(ctx, cx, cy, R, R * r.u(.97, 1.01), tinta, ancho, sem, { forma: .3, C });
    return;
  }
  let [xmin, xmax] = d.rango || [0, (d.barras || []).length || 10], f = null, xs = [], ys = [];
  if (d.funcion) { try { f = new Function('x', `with (Math) { return (${d.funcion}); }`); xs = Array.from({ length: 201 }, (_, k) => xmin + (xmax - xmin) * k / 200); ys = xs.map((x) => { const v = f(x); return Number.isFinite(v) ? v : NaN; }); } catch { f = null; } }
  const vals = d.barras || (d.puntos || []).map((p) => p[1]).concat(ys.filter(Number.isFinite));
  const [ymin, ymax] = d.yrango || [Math.min(0, ...vals), Math.max(...vals, 1) * 1.1];
  const px = (x) => X + (x - xmin) / (xmax - xmin) * W, py = (y) => Y + H - (y - ymin) / (ymax - ymin) * H;
  const ex = xmin <= 0 && 0 <= xmax && !d.barras ? px(0) : X, ey = ymin <= 0 && 0 <= ymax ? py(0) : Y + H;
  if (d.barras) d.barras.forEach((v, i) => {
    const paso = W / d.barras.length, b0 = X + paso * (i + .2), b1 = X + paso * (i + .8), by = py(v), cj = [[b0, ey], [b0, by], [b1, by], [b1, ey]], modo = modoDe();
    rellenoFigura(ctx, cj, cols[(i + 1) % 7], sem + 100 + i, modo, C * .25, modo === 'rayas' ? 40 + 25 * (i % 3) : 90 * (i % 2), C, K);
    trazo(ctx, cj, tinta, ancho, sem + 120 + i, { curva: .3, C });
    texto(v, (b0 + b1) / 2, by - C * .25); if (i < et.length) texto(et[i], (b0 + b1) / 2, ey + C * .85);
  });
  flecha(ctx, [X - C * .3, ey], [X + W + C * .5, ey], tinta, ancho, sem + 1, 0, C);
  flecha(ctx, [ex, Y + H + C * .3], [ex, Y - C * .5], tinta, ancho, sem + 2, 0, C);
  (d.barras ? [] : d.marcas_x || []).forEach((t, k) => { const xx = px(t); trazo(ctx, [[xx, ey - C * .15], [xx, ey + C * .15]], tinta, ancho * .8, sem + 10 + k, { regla: false, C }); texto(t, xx, ey + C * .85); });
  (d.marcas_y || []).forEach((t, k) => { const yy = py(t); trazo(ctx, [[ex - C * .15, yy], [ex + C * .15, yy]], tinta, ancho * .8, sem + 30 + k, { regla: false, C }); chica.escribir(ctx, ex - C * .3 - chica.medir(String(t)), yy + chica.cap / 2, String(t), tinta); });
  if (d.nombre_x !== '') chica.escribir(ctx, X + W + C * .6, ey + C * .5, d.nombre_x || 'x', tinta);
  if (d.nombre_y !== '') chica.escribir(ctx, ex + C * .3, Y - C * .3, d.nombre_y || 'y', tinta);
  if (f) { let seg = [];
    const suelta = () => { if (seg.length > 1) trazo(ctx, seg, color, ancho * 1.1, sem + 3, { regla: false, curva: 0, tiembla: .5, C }); seg = []; };
    xs.forEach((x, k) => { const y = ys[k]; if (Number.isFinite(y) && y >= ymin - (ymax - ymin) * .02 && y <= ymax) seg.push([px(x), py(y)]); else suelta(); }); suelta(); }
  (d.puntos || []).forEach(([x, y], k) => {
    punto(ctx, px(x), py(y), C * .14, color, sem + 60 + k, C);
    if (d.unir && k) trazo(ctx, [[px(d.puntos[k - 1][0]), py(d.puntos[k - 1][1])], [px(x), py(y)]], color, ancho, sem + 80 + k, { regla: false, C });
  });
}

/* Mapa conceptual: el tema al centro en un óvalo, las ideas alrededor (cada una en su óvalo de marcatextos) y
   flechas a mano del centro a cada idea. Ocupa el rectángulo x, y, w, h (en cuadros). */
export function mapa(ctx, d, g, letra, cfg, sem, TINTA, anota = () => {}) {
  const { C, K, x0, y0 } = g, X = x0 + d.x * C, Y = y0 + d.y * C, W = (d.w || 30) * C, H = (d.h || 14) * C;
  const tinta = TINTAS[d.tinta] || TINTA, marca = MARCAS[d.color] || MARCAS.azul, ramas = (d.ramas || []).map(String).filter((t) => t.trim());
  const opc = { imp: cfg.imperfeccion ?? 1, afilar: C > 40, pluma: cfg.pen || null, pxmm: C / g.mm };
  const grande = new Mano(letra, .8 * C * 1.15, opc), chica = new Mano(letra, .8 * C * .85, opc);
  const cx = X + W / 2, cy = Y + H / 2, tc = String(d.centro || 'Tema'), wc = grande.medir(tc);
  const rx0 = wc / 2 + C * .8, ry0 = grande.cap * .5 + C * .75;
  const nodos = ramas.map((t, k) => {
    const n = ramas.length, a = -Math.PI / 2 + (k + .5) * 2 * Math.PI / n, tw = chica.medir(t);
    const rx = tw / 2 + C * .85, ry = chica.cap * .5 + C * .6;
    return { t, tw, rx, ry, x: cx + Math.cos(a) * Math.max(rx0 + rx + C, W / 2 - rx), y: cy + Math.sin(a) * Math.max(ry0 + ry + C * .6, H / 2 - ry) };
  });
  nodos.forEach((nd, k) => {
    const dx = nd.x - cx, dy = nd.y - cy, t0 = 1 / Math.hypot(dx / rx0, dy / ry0), t1 = 1 - 1 / Math.hypot(dx / (nd.rx + C * .2), dy / (nd.ry + C * .2));
    if (t1 > t0 + .05) flecha(ctx, [cx + dx * (t0 + .03), cy + dy * (t0 + .03)], [cx + dx * t1, cy + dy * t1], tinta, 3 * K, sem + 50 + k, (k % 2 ? 1 : -1) * .12, C);
  });
  nodos.forEach((nd, k) => {
    resaltar(ctx, nd.x - nd.rx * .72, nd.y - nd.ry * .55, nd.x + nd.rx * .72, nd.y + nd.ry * .55, marca, sem + 90 + k, K, C);
    ovalo(ctx, nd.x, nd.y, nd.rx, nd.ry, tinta, 2.6 * K, sem + 130 + k, { C });
    const bx = nd.x - nd.tw / 2, by = nd.y + chica.cap * .45; chica.escribir(ctx, bx, by, nd.t, tinta, 'mapa' + sem + k); anota(nd.t, bx, by, nd.tw, chica.cap);
  });
  ovalo(ctx, cx, cy, rx0, ry0, MARCAS.rojo || tinta, 4 * K, sem + 7, { C });
  const bx = cx - wc / 2, by = cy + grande.cap * .45; grande.escribir(ctx, bx, by, tc, tinta, 'mapa' + sem); anota(tc, bx, by, wc, grande.cap);
}
function tabla(ctx, d, g, letra, cfg, sem, TINTA) {
  const { C, K, x0, y0 } = g, r = azar(sem), X = x0 + d.x * C, Y = y0 + d.y * C, filas = d.filas || [[]];
  const anchos = (d.anchos || filas[0].map(() => 4)).map((a) => a * C), alto = (d.alto_fila || 2) * C, tinta = TINTAS[d.color] || TINTA;
  const m = new Mano(letra, .8 * C * (d.letra || .85), { imp: cfg.imperfeccion ?? 1, afilar: C > 40 }), W = anchos.reduce((s, a) => s + a, 0), H = alto * filas.length;
  if (d.resalta) resaltar(ctx, X, Y + alto * .1, X + W, Y + alto * .9, MARCAS[d.resalta], sem + 999, K, C);
  const regla = r.si(.5);
  for (let i = 0; i <= filas.length; i++) trazo(ctx, [[X - C * .05, Y + alto * i], [X + W + C * .05, Y + alto * i]], tinta, 3.2 * K, sem + i, { regla, C });
  let xx = X;
  for (let j = 0; j <= anchos.length; j++) { trazo(ctx, [[xx, Y - C * .05], [xx, Y + H + C * .05]], tinta, 3.2 * K, sem + 100 + j, { regla, C }); if (j < anchos.length) xx += anchos[j]; }
  filas.forEach((f, i) => { let x = X; f.forEach((c, j) => { const s = String(c ?? ''); if (s) m.escribir(ctx, x + (anchos[j] - m.medir(s)) / 2, Y + alto * (i + 1) - (alto - m.cap) / 2, s, TINTAS[d.color_texto] || TINTA); x += anchos[j]; }); });
}

/* ── acabados: tinta de pluma y calcar ─────────────────────────────────────────────────────────────── */
/** Tinta de pluma: la presión cambia a lo largo del trazo y la tinta trae su granito. La cuadrícula no se toca. */
export function pluma(ctx, W, H, sem = 1) {
  const r = azar(sem), chico = lienzo(Math.ceil(W / 24) + 2, Math.ceil(H / 24) + 2), cx = chico.getContext('2d'), cd = cx.createImageData(chico.width, chico.height);
  for (let i = 0; i < cd.data.length; i += 4) { const v = r.f() * 255; cd.data[i] = cd.data[i + 1] = cd.data[i + 2] = v; cd.data[i + 3] = 255; }
  cx.putImageData(cd, 0, 0);
  const grande = lienzo(W, H), gx = grande.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.drawImage(chico, 0, 0, W, H);
  const lento = gx.getImageData(0, 0, W, H).data, img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i], b = d[i + 1], c = d[i + 2], mx = Math.max(a, b, c), mn = Math.min(a, b, c);
    if (mx - mn <= 60 && (a + b + c) / 3 >= 110) continue;
    let N = (.8 + .2 * lento[i] / 255) * (1 + .06 * (r.f() + r.f() + r.f() - 1.5) * 1.4); N = Math.min(1.05, Math.max(.6, N));
    d[i] = 255 - (255 - a) * N; d[i + 1] = 255 - (255 - b) * N; d[i + 2] = 255 - (255 - c) * N;
  }
  ctx.putImageData(img, 0, 0);
}
/** Como escaneada en la copiadora de la escuela (Carlos, 3 dic): papel gris y disparejo, luz que cae de un lado, la tinta
    se corre un poco, manchas de dedo y de goma, polvo, la hoja chueca y la sombra de la orilla. `fuerza` de 0 a 1. */
export function ensuciar(ctx, W, H, sem = 1, fuerza = 1) {
  const r = azar(sem * 7 + 3), k = Math.max(W, H) / 2200;
  const copia = lienzo(W, H), cx = copia.getContext('2d'); cx.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.fillStyle = '#d7d8d6'; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.rotate(r.u(-.9, .9) * fuerza * Math.PI / 180); ctx.translate(-W / 2, -H / 2);
  ctx.drawImage(copia, 0, 0);
  ctx.globalAlpha = .16 * fuerza; ctx.filter = `blur(${(2.2 * k).toFixed(1)}px)`; ctx.drawImage(copia, r.u(1, 3) * k, r.u(-2, 3) * k); ctx.filter = 'none';   // la tinta se corre
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${244 - 4 * fuerza},${244 - 4 * fuerza},${242 - 5 * fuerza})`; ctx.fillRect(0, 0, W, H);   // papel gris
  const lado = r.si(.5), g = ctx.createLinearGradient(lado ? 0 : W, 0, lado ? W : 0, 0);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, `rgb(${Math.round(255 - 26 * fuerza)},${Math.round(255 - 26 * fuerza)},${Math.round(255 - 24 * fuerza)})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);                                              // luz dispareja
  for (let i = 0; i < 3 + 4 * fuerza; i++) {                                                // manchas de dedo, goma y agua
    const x = r.u(0, W), y = r.u(0, H), rad = r.u(25, 120) * k, m = ctx.createRadialGradient(x, y, 0, x, y, rad), t = Math.round(255 - r.u(8, 22) * fuerza);
    m.addColorStop(0, `rgb(${t},${t},${t - 2})`); m.addColorStop(1, '#ffffff'); ctx.fillStyle = m; ctx.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
  }
  for (let i = 0; i < 60 * fuerza; i++) { const s2 = r.u(1, 2.6) * k, t = Math.round(r.u(120, 210)); ctx.fillStyle = `rgb(${t},${t},${t})`; ctx.fillRect(r.u(0, W), r.u(0, H), s2, s2); }   // polvo
  const w = r.u(18, 38) * k, sx = r.si(.5) ? 0 : W - w, so = ctx.createLinearGradient(sx, 0, sx + w, 0);   // sombra de la orilla
  so.addColorStop(sx ? 1 : 0, 'rgb(200,200,198)'); so.addColorStop(sx ? 0 : 1, '#ffffff'); ctx.fillStyle = so; ctx.fillRect(sx, 0, w, H);
  ctx.restore();
  const img = ctx.getImageData(0, 0, W, H), d = img.data, ruido = 3.2 * fuerza + 1;          // grano del escáner
  for (let i = 0; i < d.length; i += 4) { const n = (r.f() + r.f() + r.f() - 1.5) * ruido * 1.6; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}
/** Para calcar: todo lo escrito y dibujado en gris muy clarito, para repasarlo con tu pluma y tus plumones. */
export function calcar(ctx, W, H, fuerza = .32) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i], b = d[i + 1], c = d[i + 2], mx = Math.max(a, b, c), mn = Math.min(a, b, c), m = (a + b + c) / 3;
    if (mx - mn <= 40 && m >= 150) continue;
    d[i] = d[i + 1] = d[i + 2] = 255 - (255 - m) * fuerza;
  }
  ctx.putImageData(img, 0, 0);
}

/* ── PDF: cada hoja como foto JPEG, a tamaño real, en hoja carta (pegada arriba a la izquierda) o del tamaño
   de la hoja de la libreta. Sin librerías. ───────────────────────────────────────────────────────────── */
/* Texto PDF en WinAnsi: los acentos del español caben; lo demás se aproxima. */
const PDF_CAMBIA = { '–': '-', '—': '-', '“': '"', '”': '"', '‘': "'", '’': "'", '…': '...', '•': '-' };
const pdfTexto = (t) => [...t].map((c) => {
  c = PDF_CAMBIA[c] ?? c; if (c.length > 1) return c;
  const n = c.charCodeAt(0);
  if (c === '(' || c === ')' || c === '\\') return '\\' + c;
  if (n < 32) return ''; if (n < 127) return c; if (n >= 160 && n <= 255) return '\\' + n.toString(8).padStart(3, '0');
  return '?';
}).join('');
/* el contenido de cada página va comprimido (zlib, lo que el PDF llama FlateDecode); sin CompressionStream, tal cual */
async function desinflar(texto) {
  if (typeof CompressionStream === 'undefined') return null;
  try { return new Uint8Array(await new Response(new Blob([texto]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch { return null; }
}
export async function pdf(hojas) {   // hojas: [{ jpeg: Uint8Array, w, h, anchoPt, altoPt, paginaPt:[w,h], texto?: [{ t, x, y, w, s }] (px de la imagen), papel?: trazos de papelPDF }]
  const enc = new TextEncoder(), partes = [], offs = [];
  let largo = 0; const pon = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; };
  pon('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'.replace(/[\u0080-ÿ]/g, 'x'));
  let n = 2; const kids = [];
  const obj = (id, cuerpo) => { offs[id] = largo; pon(`${id} 0 obj\n`); cuerpo(); pon('\nendobj\n'); };
  const objs = [];
  const fuente = ++n;
  for (const h of hojas) { const im = ++n, co = ++n, pg = ++n; kids.push(pg); objs.push({ h, im, co, pg }); }
  obj(1, () => pon('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'));
  obj(2, () => pon(`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`));
  obj(fuente, () => pon('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));
  for (const { h, im, co, pg } of objs) {
    obj(im, () => { pon(`<< /Type /XObject /Subtype /Image /Width ${h.w} /Height ${h.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${h.jpeg.length} >>\nstream\n`); pon(h.jpeg); pon('\nendstream'); });
    const [PW, PH] = h.paginaPt, ex = h.anchoPt / h.w, ey = h.altoPt / h.h;
    /* capa de texto invisible (modo 3) encima de la imagen: se puede buscar, seleccionar y copiar */
    /* las palabras de un mismo renglón van juntas, con su espacio: así el texto copiado sale con espacios */
    const renglones = [];
    for (const p of h.texto || []) { const u = renglones[renglones.length - 1]; if (u && u.l === p.l) { u.t += ' ' + p.t; u.w = p.x + p.w - u.x; u.s = Math.max(u.s, p.s); } else renglones.push({ ...p }); }
    const capa = renglones.map((p) => {
      const tam = Math.max(4, p.s * ey / .72), largo = Math.max(1, p.t.length * .52 * tam), tz = Math.min(300, Math.max(30, p.w * ex / largo * 100));
      return `${tam.toFixed(2)} 0 0 ${tam.toFixed(2)} ${(p.x * ex).toFixed(2)} ${(PH - p.y * ey).toFixed(2)} Tm ${tz.toFixed(1)} Tz (${pdfTexto(p.t + ' ')}) Tj`;
    });
    /* papel vectorial: primero el papel en trazos (en pixeles de la hoja, volteados), y la tinta encima MULTIPLICADA:
       el blanco de la tinta deja ver el papel y las rayas se ven a través del marcatextos, como en papel de verdad */
    const fondo = h.papel ? `q ${ex.toFixed(5)} 0 0 ${(-ey).toFixed(5)} 0 ${PH.toFixed(3)} cm\n${h.papel}\nQ\n` : '';
    const c = fondo + `q ${h.papel ? '/M gs ' : ''}${h.anchoPt.toFixed(3)} 0 0 ${h.altoPt.toFixed(3)} 0 ${(PH - h.altoPt).toFixed(3)} cm /I Do Q` + (capa.length ? `\nBT 3 Tr /F1 1 Tf\n${capa.join('\n')}\nET` : '');
    const z = await desinflar(c);
    obj(co, () => { if (z) { pon(`<< /Length ${z.length} /Filter /FlateDecode >>\nstream\n`); pon(z); pon('\nendstream'); } else pon(`<< /Length ${enc.encode(c).length} >>\nstream\n${c}\nendstream`); });
    obj(pg, () => pon(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW.toFixed(2)} ${PH.toFixed(2)}] /Resources << /XObject << /I ${im} 0 R >> /Font << /F1 ${fuente} 0 R >>${h.papel ? ' /ExtGState << /M << /Type /ExtGState /BM /Multiply >> >>' : ''} >> /Contents ${co} 0 R >>`));
  }
  const xr = largo, total = n + 1;
  pon(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({ length: n }, (_, i) => `${String(offs[i + 1]).padStart(10, '0')} 00000 n \n`).join(''));
  pon(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}
