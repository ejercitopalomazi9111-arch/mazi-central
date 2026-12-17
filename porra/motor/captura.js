/* LO QUE SE GRABA: un rollo que siempre guarda los últimos segundos de la cámara y/o de la pantalla, y lo viejo se
   tira solo. Nada sale de la computadora y nada se guarda en disco: es memoria que se recicla.
   Cada cuadro se guarda como JPEG chiquito (480 px de ancho): 25 s de cámara a 15 cuadros pesan ~8 MB.
   La laptop de Carlos es de 2 núcleos: por eso no se graba video continuo (eso cuesta codificar sin parar),
   sólo fotos sueltas que el editor vuelve video cuando hace falta. */

export const ahora = () => performance.now() / 1000;

export class Rollo {
  constructor({ nombre, fps = 15, segundos = 25, ancho = 480 }) {
    Object.assign(this, { nombre, fps, segundos, ancho, cuadros: [], vivo: false, ultimo: 0, alto: Math.round(ancho * 9 / 16) });
  }
  poner(blob, t = ahora()) {
    this.cuadros.push({ t, blob });
    const corte = t - this.segundos;
    while (this.cuadros.length && this.cuadros[0].t < corte) this.cuadros.shift();
  }
  /** Los cuadros entre a y b (segundos del reloj de la página). */
  rango(a, b) { return this.cuadros.filter((c) => c.t >= a && c.t <= b); }
  get desde() { return this.cuadros[0]?.t ?? ahora(); }
  get hasta() { return this.cuadros.at(-1)?.t ?? ahora(); }
}

/** Decodifica los cuadros de un tramo a imágenes listas para dibujar (se sueltan con `soltar`). */
export async function decodificar(cuadros) {
  return Promise.all(cuadros.map(async (c) => ({ t: c.t, img: await createImageBitmap(c.blob) })));
}
export function soltar(lista) { for (const c of lista || []) c.img?.close?.(); }

const lienzo = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const aBlob = (cv, q = .72) => (cv.convertToBlob ? cv.convertToBlob({ type: 'image/jpeg', quality: q }) : new Promise((r) => cv.toBlob(r, 'image/jpeg', q)));

/** Graba de un <video> (cámara o pantalla del navegador) al rollo, a su ritmo. */
export function grabarVideo(video, rollo, { espejo = false, alCuadro } = {}) {
  /* el cuadro guarda la imagen COMPLETA con su forma (la cámara del teléfono es vertical): el lado largo a 480 */
  let cv = null, g = null, ocupado = false; rollo.vivo = true;
  const tic = async () => {
    if (!rollo.vivo) return;
    if (!ocupado && video.readyState >= 2 && video.videoWidth) {
      ocupado = true;
      const vw = video.videoWidth, vh = video.videoHeight, esc = 480 / Math.max(vw, vh), w = Math.round(vw * esc), h = Math.round(vh * esc);
      if (!cv || cv.width !== w || cv.height !== h) { cv = lienzo(w, h); g = cv.getContext('2d'); rollo.ancho = w; rollo.alto = h; }
      g.save(); if (espejo) { g.translate(w, 0); g.scale(-1, 1); }
      g.drawImage(video, 0, 0, w, h); g.restore();
      const t = ahora();
      try { const b = await aBlob(cv); rollo.poner(b, t); alCuadro?.(g, t); } catch {}
      ocupado = false;
    }
    setTimeout(tic, 1000 / rollo.fps);
  };
  tic();
  return () => { rollo.vivo = false; };
}

/** Graba la pantalla desde MAZI HUB (Rust toma la foto, ya en JPEG chiquito): sin el diálogo de «compartir». */
export function grabarHub(invoke, rollo, { alCuadro } = {}) {
  rollo.vivo = true; let fallas = 0;
  const tic = async () => {
    if (!rollo.vivo) return;
    const t0 = ahora();
    try {
      const bytes = await invoke('porra_pantalla', { ancho: rollo.ancho });
      const blob = new Blob([bytes], { type: 'image/jpeg' }); rollo.poner(blob, t0); fallas = 0;
      if (alCuadro) { const bm = await createImageBitmap(blob); alCuadro(bm, t0); bm.close(); }
    } catch (e) { if (++fallas === 3) console.warn('Porra: no pude ver la pantalla', e); }
    setTimeout(tic, Math.max(10, 1000 / rollo.fps - (ahora() - t0) * 1000));
  };
  tic();
  return () => { rollo.vivo = false; };
}

/** La webcam. Con `cual` (un deviceId), esa en especial: la cámara virtual de OBS, la de VTube Studio, otra USB… */
export async function abrirCamara(cual = '') {
  const s = await navigator.mediaDevices.getUserMedia({ video: { ...(cual ? { deviceId: { exact: cual } } : { facingMode: 'user' }), width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 15, max: 20 } }, audio: false });
  return aVideo(s);
}
export async function abrirPantallaNavegador() {
  const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 10, max: 12 }, width: { ideal: 1280 } }, audio: false });
  return aVideo(s);
}
async function aVideo(stream) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream;
  await v.play().catch(() => {}); return v;
}
