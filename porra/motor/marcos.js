/* LOS MARCOS CON LAS MANOS (Carlos, 17 dic: «suma el efecto ese donde si hago un rectángulo con las manos, como en el
   teleprompter, se haga un filtro dentro que altere la imagen, y que haya varios»).
   Las dos manos en «L» (pulgar e índice estirados, los otros tres doblados) hacen un rectángulo; adentro, un filtro.
   Cada vez que vuelves a hacer el marco sale OTRO filtro (anime, térmica, pixel, cómic, glitch, VHS, neón…).
   Las manos las lee MediaPipe en el aparato (el mismo modelo de MAZI VR y del Apuntador), unas 7 veces por segundo.
   El filtro se pinta en el lienzo del live: por eso también le llega a la compu de OBS (salida.js) sin hacer nada más. */
import { leer as leerMano } from '../../vr/gestos.js';

const MP = new URL('../../presentaciones/vendor/mediapipe/', import.meta.url).href;
const MANO = new URL('../../vr/modelos/hand_landmarker.task', import.meta.url).href;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* la «L»: pulgar e índice estirados, medio, anular y meñique doblados (igual que en teleprompter/gestos.js) */
export function esEle(l, asp = 16 / 9) {
  const s = leerMano(l, asp).s, est = (pt, nu) => dist(l[pt], l[0]) > dist(l[nu], l[0]) + .55 * s;
  const pulgar = dist(l[4], l[5]) > .62 * s && dist(l[4], l[0]) > dist(l[3], l[0]);
  return est(8, 5) && pulgar && !est(12, 9) && !est(16, 13) && !est(20, 17);
}
/** El rectángulo que hacen dos manos en «L» (en coordenadas del video, 0 a 1), o null. */
export function rectangulo(manos, asp) {
  if (manos.length < 2 || !manos.every((l) => esEle(l, asp))) return null;
  const pts = manos.flatMap((l) => [l[4], l[8], l[3], l[7]]), xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  return w > .06 && h > .06 ? { x, y, w, h } : null;
}

/* ── LOS FILTROS: cada uno recibe los pixeles chiquitos (máximo 200 de ancho) y los cambia ── */
const lum = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
function bordes(d, W, H) {
  const L = new Float32Array(W * H); for (let p = 0, i = 0; p < L.length; p++, i += 4) L[p] = lum(d, i);
  const E = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x;
    const gx = L[p - W + 1] + 2 * L[p + 1] + L[p + W + 1] - L[p - W - 1] - 2 * L[p - 1] - L[p + W - 1], gy = L[p + W - 1] + 2 * L[p + W] + L[p + W + 1] - L[p - W - 1] - 2 * L[p - W] - L[p - W + 1];
    E[p] = Math.sqrt(gx * gx + gy * gy); }
  return E;
}
const TERMICA = [[0, 0, 40], [60, 0, 120], [180, 0, 140], [255, 60, 0], [255, 180, 0], [255, 255, 160]];
const GAMEBOY = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
const paleta = (pal, v) => { const k = Math.max(0, Math.min(.999, v)) * (pal.length - 1), i = k | 0, f = k - i, a = pal[i], b = pal[i + 1] || a; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
export const FILTROS = [
  { n: 'Anime', f(d, W, H) { const E = bordes(d, W, H), paso = 255 / 4;
    for (let p = 0, i = 0; p < E.length; p++, i += 4) { for (let k = 0; k < 3; k++) { const v = d[i + k], m = (d[i] + d[i + 1] + d[i + 2]) / 3; d[i + k] = Math.round(Math.min(255, m + (v - m) * 1.7) / paso) * paso; }
      if (E[p] > 95) d[i] = d[i + 1] = d[i + 2] = 18; } } },
  { n: 'Térmica', f(d) { for (let i = 0; i < d.length; i += 4) { const [r, g, b] = paleta(TERMICA, lum(d, i) / 255); d[i] = r; d[i + 1] = g; d[i + 2] = b; } } },
  { n: 'Pixel', chico: 26, f() {} },
  { n: 'Cómic', f(d, W) { for (let i = 0, p = 0; i < d.length; i += 4, p++) { const x = p % W, y = (p / W) | 0, v = lum(d, i), punto = ((x % 4) - 1.5) ** 2 + ((y % 4) - 1.5) ** 2 < (1 - v / 255) * 6;
    const c = v > 170 ? [255, 236, 120] : v > 90 ? (punto ? [20, 20, 30] : [255, 236, 120]) : [20, 20, 30]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } } },
  { n: 'Glitch', f(d, W, H, t) { const cp = d.slice(), dx = 3 + ((t * 7) % 4 | 0);
    for (let y = 0; y < H; y++) { const salto = Math.sin(y * .7 + t * 20) > .93 ? (8 + (t * 50 % 12)) | 0 : 0;
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = (y * W + Math.min(W - 1, x + dx + salto)) * 4, b = (y * W + Math.max(0, x - dx + salto)) * 4; d[i] = cp[a]; d[i + 2] = cp[b + 2]; } } } },
  { n: 'Negativo', f(d) { for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } } },
  { n: 'VHS', f(d, W, H, t) { const cp = d.slice();
    for (let y = 0; y < H; y++) { const linea = y % 3 === 0 ? .72 : 1, ola = Math.round(Math.sin(y * .15 + t * 6) * 1.5);
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = (y * W + Math.min(W - 1, Math.max(0, x + ola + 2))) * 4, ruido = (Math.random() - .5) * 26;
        d[i] = (cp[j] * 1.08 + ruido) * linea; d[i + 1] = (cp[i + 1] * .95 + ruido) * linea; d[i + 2] = (cp[i + 2] * 1.1 + ruido) * linea; } } } },
  { n: 'Neón', f(d, W, H, t) { const E = bordes(d, W, H), h = (t * 60) % 360, c1 = hsl(h), c2 = hsl(h + 140);
    for (let p = 0, i = 0; p < E.length; p++, i += 4) { const k = Math.min(1, E[p] / 160), c = (p % W) / W < .5 ? c1 : c2; d[i] = c[0] * k + 8; d[i + 1] = c[1] * k + 4; d[i + 2] = c[2] * k + 18; } } },
  { n: 'Viejita', f(d, W, H) { const cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
    for (let p = 0, i = 0; i < d.length; i += 4, p++) { const v = lum(d, i), vi = 1 - .55 * (Math.hypot(p % W - cx, (p / W | 0) - cy) / R) ** 2, gr = (Math.random() - .5) * 30;
      d[i] = (v * 1.07 + 20 + gr) * vi; d[i + 1] = (v * .9 + 8 + gr) * vi; d[i + 2] = (v * .66 + gr) * vi; } } },
  { n: 'Game Boy', chico: 80, f(d) { for (let i = 0; i < d.length; i += 4) { const c = GAMEBOY[Math.min(3, (lum(d, i) / 64) | 0)]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } } },
  { n: 'Espejo', f(d, W, H) { for (let y = 0; y < H; y++) for (let x = W / 2 | 0; x < W; x++) { const i = (y * W + x) * 4, j = (y * W + (W - 1 - x)) * 4; d[i] = d[j]; d[i + 1] = d[j + 1]; d[i + 2] = d[j + 2]; } } },
  { n: 'Arcoíris', f(d, W, H, t) { for (let p = 0, i = 0; i < d.length; i += 4, p++) { const v = lum(d, i) / 255, c = hsl((p % W) / W * 360 + (p / W | 0) * 2 + t * 120); d[i] = c[0] * (.35 + v * .9); d[i + 1] = c[1] * (.35 + v * .9); d[i + 2] = c[2] * (.35 + v * .9); } } },
];
function hsl(h) { h = ((h % 360) + 360) % 360 / 60; const x = 255 * (1 - Math.abs((h % 2) - 1)); return h < 1 ? [255, x, 0] : h < 2 ? [x, 255, 0] : h < 3 ? [0, 255, x] : h < 4 ? [0, x, 255] : h < 5 ? [x, 0, 255] : [255, 0, x]; }

export class Marcos {
  constructor() { this.rect = null; this.visto = 0; this.ultimoFin = -99; this.orden = []; this.i = -1; this.tmp = document.createElement('canvas'); this.gt = this.tmp.getContext('2d', { willReadFrequently: true }); }
  async cargar() {
    if (this.lm || this.cargando) return this.cargando;
    this.cargando = (async () => {
      const { HandLandmarker, FilesetResolver } = await import(MP + 'vision_bundle.mjs');
      const fs = await FilesetResolver.forVisionTasks(MP + 'wasm');
      const op = (d) => ({ baseOptions: { modelAssetPath: MANO, delegate: d }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .5, minHandPresenceConfidence: .5, minTrackingConfidence: .5 });
      try { this.lm = await HandLandmarker.createFromOptions(fs, op('GPU')); } catch { this.lm = await HandLandmarker.createFromOptions(fs, op('CPU')); }
    })();
    this.cargando.catch(() => { this.cargando = null; });
    return this.cargando;
  }
  /** Mira las manos cada `cada` ms en el video de la cámara. */
  mirar(video, { cada = 140 } = {}) {
    this.parar(); const gen = this.gen = (this.gen || 0) + 1;
    const tic = () => {
      if (this.gen !== gen) return;
      if (this.lm && video.readyState >= 2 && video.videoWidth) {
        const t0 = performance.now(); let r = null; try { r = this.lm.detectForVideo(video, t0); } catch {}
        const l = r?.landmarks || []; this.ver(l, video.videoWidth / video.videoHeight);
        /* ligero (la laptop de Carlos tiene 2 núcleos y el rollo de la cámara se quedaba sin cuadros): sin manos a la
           vista mira despacio; en cuanto ve una, rápido; y si leer cuesta mucho, se espera el doble de lo que tardó */
        const ahora = performance.now(); if (l.length) this.vioManos = ahora;
        this.t = setTimeout(tic, (ahora - (this.vioManos ?? -1e9) < 2500 ? cada : cada * 5) + (ahora - t0) * 2); return;
      }
      this.t = setTimeout(tic, cada * 3);
    };
    /* el modelo de manos se carga unos segundos después de prender la cámara: al arrancar compite con todo lo demás */
    this.t = setTimeout(() => { if (this.gen !== gen) return; this.cargar().catch((e) => console.warn('Porra: sin lector de manos', e)); tic(); }, 5000);
  }
  parar() { this.gen = (this.gen || 0) + 1; clearTimeout(this.t); }
  /** Lo que se vio: si hay marco, se suaviza; si es nuevo (no hubo en 1.2 s), toca el siguiente filtro. */
  ver(manos, asp) {
    const r = rectangulo(manos, asp), t = performance.now() / 1000;
    if (r) {
      if (!this.rect && t - this.ultimoFin > 1.2) this.siguiente(t);
      this.rect = this.rect ? { x: this.rect.x + (r.x - this.rect.x) * .55, y: this.rect.y + (r.y - this.rect.y) * .55, w: this.rect.w + (r.w - this.rect.w) * .55, h: this.rect.h + (r.h - this.rect.h) * .55 } : r;
      this.visto = t;
    } else if (this.rect && t - this.visto > .35) { this.rect = null; this.ultimoFin = t; }
  }
  siguiente(t) {
    if (!this.orden.length || this.i >= this.orden.length - 1) { this.orden = FILTROS.map((_, k) => k).sort(() => Math.random() - .5); this.i = -1; }
    this.i++; this.filtro = FILTROS[this.orden[this.i]]; this.desde = t; this.alNuevo?.(this.filtro.n);
  }
  /** Lo llama el lienzo del live en cada cuadro, después de pintar la cámara. m = cómo se recortó el video. */
  pintar(g, m, espejo, t) {
    const r = this.rect, f = this.filtro; if (!r || !f) return;
    const px = (v) => ((v * m.vw) - m.sx) / m.sw * m.cw, py = (v) => ((v * m.vh) - m.sy) / m.sh * m.ch;
    let x = px(r.x), y = py(r.y), w = px(r.x + r.w) - x, h = py(r.y + r.h) - y;
    if (espejo) x = m.cw - x - w;
    x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y)); w = Math.min(m.cw - x, Math.round(w)); h = Math.min(m.ch - y, Math.round(h));
    if (w < 12 || h < 12) return;
    const W = Math.max(8, Math.min(f.chico || 200, w)), H = Math.max(8, Math.round(W * h / w)), gt = this.gt;
    if (this.tmp.width !== W) this.tmp.width = W; if (this.tmp.height !== H) this.tmp.height = H;
    gt.drawImage(g.canvas, x, y, w, h, 0, 0, W, H);
    const im = gt.getImageData(0, 0, W, H); f.f(im.data, W, H, t); gt.putImageData(im, 0, 0);
    g.save(); g.imageSmoothingEnabled = !f.chico; g.drawImage(this.tmp, 0, 0, W, H, x, y, w, h); g.restore();
    /* las esquinas de cámara, el puntito de grabando y el nombre del filtro (sale 1.6 s al empezar) */
    const L = Math.min(w, h) * .2, k = Math.min(1, (t - this.desde) * 5);
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, w / 80); g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.globalAlpha = k;
    g.beginPath(); for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.moveTo(cx + sx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * L); } g.stroke();
    g.shadowBlur = 0; g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(x + L * .7, y + L * .7, Math.max(3, w / 70), 0, 7); g.fill();
    if (t - this.desde < 1.6) { const tam = Math.max(11, Math.min(20, w / 9)); g.font = `900 ${tam}px "Segoe UI",Arial,sans-serif`; const tw = g.measureText(f.n).width + tam;
      g.globalAlpha = Math.min(1, (1.6 - (t - this.desde)) * 3); g.fillStyle = '#AC27FF'; g.fillRect(x + w / 2 - tw / 2, y + h - tam * 2.1, tw, tam * 1.6);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.n, x + w / 2, y + h - tam * 1.3); }
    g.restore();
  }
}
