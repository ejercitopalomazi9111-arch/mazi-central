/* EL FONDO QUE CAMBIA (Carlos, 16 dic: «que de repente el fondo se encienda en fuego, que de repente desaparezca, que
   de repente esté en el espacio»). La persona se recorta de la cámara con el modelo de MediaPipe que ya usa Tinte
   (selfie multiclase, Apache 2.0, en recolor/vendor) y detrás se pinta el efecto. Todo en la compu, sin servidor. */
import { azar } from './memes.js';

let seg = null, cargando = null;
async function segmentador(base) {
  if (seg || cargando) return cargando;
  cargando = (async () => {
    const { ImageSegmenter, FilesetResolver } = await import(base + '../presentaciones/vendor/mediapipe/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(base + '../presentaciones/vendor/mediapipe/wasm');
    const op = (delegate) => ({ baseOptions: { modelAssetPath: base + '../recolor/vendor/selfie_multiclass_256x256.tflite', delegate }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false });
    try { seg = await ImageSegmenter.createFromOptions(fs, op('GPU')); } catch { seg = await ImageSegmenter.createFromOptions(fs, op('CPU')); }
    return seg;
  })().catch(() => null);
  return cargando;
}

export const FONDOS = ['fuego', 'espacio', 'nada', 'matrix', 'disco'];
const estrellas = Array.from({ length: 160 }, () => [azar(), azar(), azar() * 1.6 + .3]);
const gotas = Array.from({ length: 40 }, () => [azar(), azar(), .4 + azar()]);
const chispas = Array.from({ length: 70 }, () => [azar(), azar(), .5 + azar()]);

/** Pinta el efecto de fondo en todo el lienzo. */
function pintarFondo(g, tipo, t, w, h) {
  if (tipo === 'fuego') {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffcc33'); gr.addColorStop(.25, '#ff6a00'); gr.addColorStop(.6, '#b3120e'); gr.addColorStop(1, '#2a0303'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const [x, f, s] of chispas) { const k = (f + t * .35 * s) % 1, y = h * (1.05 - k * 1.2), xx = (x + Math.sin(t * 2 + f * 9) * .04) * w, r = (1 - k) * h * .22 * s;
      const c = g.createRadialGradient(xx, y, 0, xx, y, r); c.addColorStop(0, 'rgba(255,220,120,.55)'); c.addColorStop(.5, 'rgba(255,90,0,.25)'); c.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = c; g.fillRect(xx - r, y - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
  } else if (tipo === 'espacio') {
    const gr = g.createRadialGradient(w * .7, h * .3, 0, w * .7, h * .3, w); gr.addColorStop(0, '#3b1d6e'); gr.addColorStop(.4, '#120a2e'); gr.addColorStop(1, '#02010a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (const [x, y, s] of estrellas) { const xx = ((x - t * .02 * s) % 1 + 1) % 1 * w; g.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * s + x * 20)); g.fillRect(xx, y * h, s * 1.6, s * 1.6); } g.globalAlpha = 1;
    const px = w * (.18 + .03 * Math.sin(t * .3)), py = h * .72, pr = h * .22, pg = g.createRadialGradient(px - pr * .4, py - pr * .4, pr * .1, px, py, pr); pg.addColorStop(0, '#7fd3ff'); pg.addColorStop(1, '#1b3a8a'); g.fillStyle = pg; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
  } else if (tipo === 'nada') {
    /* «el fondo desapareció»: el cuadriculado de lo transparente */
    const c = Math.max(12, Math.round(w / 28)); for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) { g.fillStyle = ((x + y) / c) % 2 ? '#cfcfcf' : '#ffffff'; g.fillRect(x, y, c, c); }
  } else if (tipo === 'matrix') {
    g.fillStyle = '#020a03'; g.fillRect(0, 0, w, h); g.font = `700 ${Math.round(h / 22)}px monospace`; g.fillStyle = '#39ff6a';
    for (const [x, f, s] of gotas) { const y = ((f + t * .25 * s) % 1.2) * h; for (let k = 0; k < 8; k++) { g.globalAlpha = 1 - k / 8; g.fillText(String.fromCharCode(0x30a0 + ((x * 97 + k * 7 + Math.floor(t * 8)) % 90 | 0)), x * w, y - k * h / 22); } } g.globalAlpha = 1;
  } else if (tipo === 'disco') {
    const tonos = ['#ff2d95', '#2de2ff', '#ffe12d', '#8a2dff', '#2dff7a'], i = Math.floor(t * 4) % tonos.length; g.fillStyle = tonos[i]; g.fillRect(0, 0, w, h);
    g.globalAlpha = .35; for (let k = 0; k < 8; k++) { g.fillStyle = tonos[(i + k) % tonos.length]; g.beginPath(); g.moveTo(w / 2, -10); const a = t + k * .8; g.lineTo(w / 2 + Math.cos(a) * w, h); g.lineTo(w / 2 + Math.cos(a + .25) * w, h); g.fill(); } g.globalAlpha = 1;
  }
}

/** Dibuja la cámara con el fondo cambiado. `m` es el recorte que ya usa el live (vw, vh, sx, sy, sw, sh, cw, ch). */
export class FondoVivo {
  constructor(base) { this.base = base; this.persona = document.createElement('canvas'); this.mascara = document.createElement('canvas'); this.mascara.width = this.mascara.height = 256; }
  preparar() { return segmentador(this.base); }
  pintar(g, video, m, tipo, t) {
    /* la cámara siempre se pinta primero: si el recorte falla o no te encuentra, NUNCA quedas tapado */
    const camara = () => { g.save(); g.translate(m.cw, 0); g.scale(-1, 1); g.drawImage(video, m.sx, m.sy, m.sw, m.sh, 0, 0, m.cw, m.ch); g.restore(); };
    const alrededor = () => { camara(); g.save(); g.globalAlpha = .55; const c = this.capa || (this.capa = document.createElement('canvas')); if (c.width !== m.cw || c.height !== m.ch) { c.width = m.cw; c.height = m.ch; }
      const cg = c.getContext('2d'); pintarFondo(cg, tipo, t, m.cw, m.ch); cg.globalCompositeOperation = 'destination-out';
      const r = cg.createRadialGradient(m.cw / 2, m.ch / 2, Math.min(m.cw, m.ch) * .25, m.cw / 2, m.ch / 2, Math.max(m.cw, m.ch) * .6); r.addColorStop(0, '#000'); r.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = r; cg.fillRect(0, 0, m.cw, m.ch); cg.globalCompositeOperation = 'source-over';
      g.drawImage(c, 0, 0); g.restore(); };
    if (!seg) { segmentador(this.base); return alrededor(); }
    /* el recorte cada segundo cuadro (es lo que más pesa); entre uno y otro se reusa la máscara */
    this.n = (this.n || 0) + 1;
    if (this.n % 2 || !this.lista) {
      let r; try { r = seg.segmentForVideo(video, performance.now()); } catch (e) { if (!this.avisado) { this.avisado = true; console.warn('Porra: el recorte de fondo falló', e); } return alrededor(); }
      const fondo = r?.confidenceMasks?.[0]; if (!fondo) { r?.close?.(); return alrededor(); }
      const mw = fondo.width, mh = fondo.height, datos = fondo.getAsFloat32Array(), mc = this.mascara; if (mc.width !== mw) { mc.width = mw; mc.height = mh; }
      const mg = mc.getContext('2d'), img = mg.createImageData(mw, mh); let gente = 0;
      for (let i = 0; i < datos.length; i++) { const a = Math.max(0, Math.min(1, (1 - datos[i] - .3) / .3)); img.data[i * 4 + 3] = a * 255; gente += a; }
      mg.putImageData(img, 0, 0); r.close?.();
      this.lista = gente / datos.length > .03;   /* menos de 3 % de persona = no te encontró */
    }
    if (!this.lista) return alrededor();
    pintarFondo(g, tipo, t, m.cw, m.ch);
    const p = this.persona, mc = this.mascara, mw = mc.width, mh = mc.height; if (p.width !== m.cw || p.height !== m.ch) { p.width = m.cw; p.height = m.ch; }
    const pg = p.getContext('2d'); pg.globalCompositeOperation = 'source-over'; pg.clearRect(0, 0, m.cw, m.ch);
    pg.save(); pg.translate(m.cw, 0); pg.scale(-1, 1); pg.drawImage(video, m.sx, m.sy, m.sw, m.sh, 0, 0, m.cw, m.ch);
    /* la máscara viene en la imagen completa: mismo recorte, escalado a la cámara */
    pg.globalCompositeOperation = 'destination-in'; pg.drawImage(mc, m.sx / m.vw * mw, m.sy / m.vh * mh, m.sw / m.vw * mw, m.sh / m.vh * mh, 0, 0, m.cw, m.ch); pg.restore();
    g.drawImage(p, 0, 0);
  }
}
