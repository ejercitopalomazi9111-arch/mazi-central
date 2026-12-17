/* EL QUE TE VE: mira la cámara unas 8 veces por segundo y apunta lo que pasa — volteaste a la izquierda, a la
   derecha, regresaste al centro, te reíste, sonreíste, abriste la boca, pusiste cara de sorpresa, cerraste los
   ojos un rato, te fuiste, regresaste, te moviste mucho — y en la pantalla: cambiaste de ventana, hay acción,
   llevas rato quieto. Cada cosa queda en una lista con su hora, y el director escoge de ahí.
   La cara la lee MediaPipe (Face Landmarker, Apache 2.0) aquí mismo, sin mandar nada a ningún lado. */
import { ahora } from './captura.js';

export class Vigia {
  constructor() { this.eventos = []; this.cara = null; this.estado = { giro: 'centro', cara: false, ojos: 0, sinCaraDesde: null, conCaraDesde: null }; this.oyentes = []; this.cajas = []; }
  /** Dónde estaba la cara en el instante t (o null). */
  cajaEn(t) { let mejor = null, d = 1; for (const c of this.cajas) { const x = Math.abs(c.t - t); if (x < d) { d = x; mejor = c; } } return mejor; }
  al(f) { this.oyentes.push(f); }
  emitir(tipo, extra = {}) {
    const ev = { tipo, t: ahora(), ...extra }; this.eventos.push(ev);
    const corte = ahora() - 60; while (this.eventos.length && this.eventos[0].t < corte) this.eventos.shift();
    for (const f of this.oyentes) f(ev);
  }
  recientes(seg) { const d = ahora() - seg; return this.eventos.filter((e) => e.t >= d); }

  async cargarCara(base) {
    const { FaceLandmarker, FilesetResolver } = await import(base + '../presentaciones/vendor/mediapipe/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(base + '../presentaciones/vendor/mediapipe/wasm');
    const opciones = (delegate) => ({ baseOptions: { modelAssetPath: base + 'vendor/face_landmarker.task', delegate }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
    try { this.cara = await FaceLandmarker.createFromOptions(fs, opciones('GPU')); }
    catch { this.cara = await FaceLandmarker.createFromOptions(fs, opciones('CPU')); }
  }

  /** Mira la cámara (un <video>) cada `cada` ms. `espejo`: la imagen se ve como en un espejo, así «izquierda» es tu izquierda en pantalla. */
  mirarCamara(video, { cada = 125, espejo = true } = {}) {
    /* si se cambia de cámara (la del teléfono), el ciclo de la anterior se detiene solo */
    const gen = this.genCam = (this.genCam || 0) + 1;
    let ultimoT = -1, prev = null; const chico = document.createElement('canvas'); chico.width = 32; chico.height = 18; const gc = chico.getContext('2d', { willReadFrequently: true });
    const sonrisa = { desde: null }, risa = { desde: null }, boca = { desde: null }, sorpresa = { desde: null }, ojos = { desde: null };
    const sostenido = (o, si, seg, tipo, cool = 6) => {
      if (!si) { o.desde = null; return; }
      if (o.desde == null) o.desde = ahora();
      if (ahora() - o.desde >= seg && (!o.ultimo || ahora() - o.ultimo > cool)) { o.ultimo = ahora(); this.emitir(tipo); }
    };
    const tic = () => {
      if (this.genCam !== gen) return;
      if (video.readyState >= 2 && this.cara) {
        const ts = performance.now(); if (ts <= ultimoT) { setTimeout(tic, cada); return; } ultimoT = ts;
        let r = null; try { r = this.cara.detectForVideo(video, ts); } catch {}
        const L = r?.faceLandmarks?.[0];
        if (L) {
          if (!this.estado.cara) { const fuera = this.estado.sinCaraDesde ? ahora() - this.estado.sinCaraDesde : 0; this.estado.cara = true; this.estado.conCaraDesde = ahora(); if (fuera > 4) this.emitir('regreso', { fuera }); }
          this.estado.sinCaraDesde = null;
          /* la caja de la cara (en la imagen ya volteada como espejo, igual que el rollo): para el escáner y los zooms */
          let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const p of L) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
          if (espejo) [x0, x1] = [1 - x1, 1 - x0];
          this.estado.caja = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, t: ahora() };
          this.cajas.push(this.estado.caja); while (this.cajas.length && this.cajas[0].t < ahora() - 30) this.cajas.shift();
          /* el giro de la cabeza: dónde cae la nariz entre las dos orillas de la cara */
          const nariz = L[1], izq = L[234], der = L[454];
          let giro = (nariz.x - (izq.x + der.x) / 2) / Math.max(.01, Math.abs(der.x - izq.x));
          if (espejo) giro = -giro;
          const prevG = this.estado.giro; let g = prevG;
          if (giro > .17) g = 'der'; else if (giro < -.17) g = 'izq'; else if (Math.abs(giro) < .07) g = 'centro';
          this.estado.yaw = giro;
          if (g !== prevG) { this.estado.giro = g; this.emitir(g, { yaw: giro }); }
          const B = Object.fromEntries((r.faceBlendshapes?.[0]?.categories || []).map((c) => [c.categoryName, c.score]));
          const smile = ((B.mouthSmileLeft || 0) + (B.mouthSmileRight || 0)) / 2, jaw = B.jawOpen || 0, cejas = B.browInnerUp || 0, parp = ((B.eyeBlinkLeft || 0) + (B.eyeBlinkRight || 0)) / 2;
          this.estado.gestos = { smile, jaw, cejas, parp };
          /* el giro completo de la cabeza (para el avatar del modo VTuber) */
          this.estado.matriz = r.facialTransformationMatrixes?.[0]?.data || null;
          sostenido(risa, smile > .45 && jaw > .3, .35, 'risa', 8);
          sostenido(sonrisa, smile > .6 && jaw <= .3, .6, 'sonrie', 15);
          sostenido(sorpresa, jaw > .45 && cejas > .35 && smile < .3, .25, 'sorpresa', 8);
          sostenido(boca, jaw > .6 && cejas <= .35 && smile < .3, .5, 'boca', 12);
          sostenido(ojos, parp > .6, 2.5, 'dormido', 30);
        } else if (this.cara) {
          this.estado.caja = null;
          if (this.estado.cara) { this.estado.cara = false; this.estado.sinCaraDesde = ahora(); }
          else if (this.estado.sinCaraDesde && ahora() - this.estado.sinCaraDesde > 3 && !this.estado.avisoFuera) { this.estado.avisoFuera = true; this.emitir('se_fue'); }
        }
        if (L) this.estado.avisoFuera = false;
        /* movimiento grande de la cámara (bailar, brincar, aventar algo) */
        gc.drawImage(video, 0, 0, 32, 18); const d = gc.getImageData(0, 0, 32, 18).data;
        if (prev) { let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]); const m = s / (32 * 18 * 2);
          this.estado.mov = (this.estado.mov || 0) * .7 + m * .3;
          if (this.estado.mov > 28 && (!this.ultMov || ahora() - this.ultMov > 20)) { this.ultMov = ahora(); this.emitir('movimiento', { cuanto: this.estado.mov }); } }
        prev = d;
      }
      setTimeout(tic, cada);
    };
    tic();
  }

  /** La pantalla: recibe cada cuadro (imagen) y compara con el anterior en chiquito. */
  pantalla() {
    const cv = document.createElement('canvas'); cv.width = 48; cv.height = 27; const g = cv.getContext('2d', { willReadFrequently: true });
    let prev = null, mov = 0, quietoDesde = ahora();
    return (img) => {
      g.drawImage(img, 0, 0, 48, 27); const d = g.getImageData(0, 0, 48, 27).data;
      if (prev) {
        let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]);
        const m = s / (48 * 27 * 3); mov = mov * .8 + m * .2;
        if (m > 45 && (!this.ultCambio || ahora() - this.ultCambio > 25)) { this.ultCambio = ahora(); this.emitir('cambio', { cuanto: m }); }
        if (mov > 12 && (!this.ultAccion || ahora() - this.ultAccion > 40)) { this.ultAccion = ahora(); this.emitir('accion', { cuanto: mov }); }
        if (m > 3) quietoDesde = ahora();
        else if (ahora() - quietoDesde > 240 && (!this.ultQuieto || ahora() - this.ultQuieto > 300)) { this.ultQuieto = ahora(); this.emitir('quieto'); }
      }
      prev = d;
    };
  }

  /** El micrófono: sólo mide qué tan fuerte suena (no se graba). Un golpe de ruido corto (estornudo, tos, grito, risa
   *  fuerte) avisa como «ruido». El nivel de fondo se va ajustando solo. */
  oirMicrofono(stream, ac) {
    const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
    const d = new Float32Array(an.fftSize); let fondo = -55, desde = null;
    const tic = () => {
      an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; const db = 10 * Math.log10(s / d.length + 1e-10);
      this.estado.db = db;
      if (db > fondo + 20 && db > -32) { if (desde == null) desde = ahora(); }
      else { if (desde != null) { const dur = ahora() - desde; if (dur > .08 && dur < 1.4 && (!this.ultRuido || ahora() - this.ultRuido > 12)) { this.ultRuido = ahora(); this.emitir('ruido', { dur }); } desde = null; }
        fondo = fondo * .98 + db * .02; }
      setTimeout(tic, 50);
    };
    tic();
  }
}
