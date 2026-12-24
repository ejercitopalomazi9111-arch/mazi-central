/* ══════════════════════════════════════════════════════════════════════════
   LOS OJOS · MediaPipe corriendo EN EL TELÉFONO (nada sale del aparato)
   ──────────────────────────────────────────────────────────────────────────
   Cuerpo (Pose, 33 puntos en metros y en la imagen), manos (21 puntos por mano) y cara (gestos). El cuerpo se lee
   en cada cuadro; manos y cara se turnan un cuadro sí y uno no, para que un teléfono normal aguante.
   El motor y los modelos se sirven desde la misma página: no se pide nada a un servidor ajeno y el video de la
   cámara nunca se manda a ningún lado (la página además lo prohíbe con su Content-Security-Policy).
   ═════════════════════════════════════════════════════════════════════════ */
const RAIZ = new URL('../../../../', import.meta.url).href;
const MP = RAIZ + 'presentaciones/vendor/mediapipe/';
const MODELOS = {
  cuerpo: new URL('../modelos/pose_landmarker_full.task', import.meta.url).href,
  cuerpoLigero: new URL('../modelos/pose_landmarker_lite.task', import.meta.url).href,
  cara: RAIZ + 'porra/vendor/face_landmarker.task',
  manos: RAIZ + 'vr/modelos/hand_landmarker.task',
};

/* qué tan doblado está cada dedo (0 estirado, 1 puño), con los puntos de la mano en metros */
function curvas(m) {
  const ang = (a, b, c) => { const u = [m[b].x - m[a].x, m[b].y - m[a].y, m[b].z - m[a].z], v = [m[c].x - m[b].x, m[c].y - m[b].y, m[c].z - m[b].z];
    const d = Math.hypot(...u) * Math.hypot(...v); return d ? Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / d))) : 0; };
  const dedo = (a, b, c, d, e) => (ang(a, b, c) + ang(b, c, d) + ang(c, d, e)) / 3.4;
  return [ (ang(1, 2, 3) + ang(2, 3, 4)) / 1.6, dedo(0, 5, 6, 7, 8), dedo(0, 9, 10, 11, 12), dedo(0, 13, 14, 15, 16), dedo(0, 17, 18, 19, 20) ].map((x) => Math.max(0, Math.min(1, x)));
}

/* MediaPipe intenta mandar a Google un registro de uso (odml.pa.googleapis.com) cada minuto. No lleva el video,
   pero aquí NADA sale del teléfono: se contesta en casa, vacío, antes de que salga (y la CSP lo bloquearía igual). */
if (!globalThis.__dobleSinRegistro) {
  globalThis.__dobleSinRegistro = true;
  const fetchOriginal = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (u, o) => /^https:\/\/[^/]*googleapis\.com\//.test(typeof u === 'string' ? u : u?.url || '') ? Promise.resolve(new Response(null, { status: 204 })) : fetchOriginal(u, o);
}

export class Ojos {
  constructor({ manos = true, cara = true, ligero = false } = {}) { this.quiere = { manos, cara }; this.ligero = ligero; this.n = 0; this.tUlt = -1; }
  async iniciar(alAvanzar = () => {}) {
    const vision = await import(MP + 'vision_bundle.mjs');
    const archivos = await vision.FilesetResolver.forVisionTasks(MP + 'wasm');
    const crear = async (Clase, modelo, extra) => {
      for (const delegate of ['GPU', 'CPU']) {
        try { return await Clase.createFromOptions(archivos, { baseOptions: { modelAssetPath: modelo, delegate }, runningMode: 'VIDEO', ...extra }); }
        catch (e) { if (delegate === 'CPU') throw e; }
      }
    };
    alAvanzar('cuerpo');
    this.pose = await crear(vision.PoseLandmarker, this.ligero ? MODELOS.cuerpoLigero : MODELOS.cuerpo,
      { numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
    if (this.quiere.manos) { alAvanzar('manos'); try { this.manos = await crear(vision.HandLandmarker, MODELOS.manos, { numHands: 2, minHandDetectionConfidence: .5 }); } catch (e) { console.warn('sin manos', e); } }
    if (this.quiere.cara) { alAvanzar('cara'); try { this.cara = await crear(vision.FaceLandmarker, MODELOS.cara, { numFaces: 1, outputFaceBlendshapes: true }); } catch (e) { console.warn('sin cara', e); } }
    return this;
  }
  /** Lee un cuadro. `fuente`: <video>, <canvas> o imagen. `t`: milisegundos, siempre crecientes. */
  leer(fuente, t) {
    if (!this.pose) return null;
    if (t <= this.tUlt) t = this.tUlt + 1; this.tUlt = t; this.n++;
    const r = this.pose.detectForVideo(fuente, t);
    const sal = { t, mundo: r.worldLandmarks?.[0] || null, imagen: r.landmarks?.[0] || null, manos: this.manosPrev || null, cara: this.caraPrev || null };
    if (!sal.imagen) { sal.mundo = null; }
    /* manos y cara se turnan */
    if (this.manos && this.n % 2 === 0 && sal.imagen) {
      const h = this.manos.detectForVideo(fuente, t), out = {};
      (h.landmarks || []).forEach((lm, i) => {
        /* de qué lado es cada mano: la que quede más cerca de la muñeca izquierda o derecha del cuerpo */
        const w = lm[0], dI = Math.hypot(w.x - sal.imagen[15].x, w.y - sal.imagen[15].y), dD = Math.hypot(w.x - sal.imagen[16].x, w.y - sal.imagen[16].y);
        const lado = dI < dD ? 'l' : 'r'; if (Math.min(dI, dD) < .12) out[lado] = curvas(h.worldLandmarks?.[i] || lm);
      });
      sal.manos = this.manosPrev = out;
    }
    if (this.cara && this.n % 2 === 1 && sal.imagen) {
      const f = this.cara.detectForVideo(fuente, t), bs = f.faceBlendshapes?.[0]?.categories;
      if (bs) { const g = Object.fromEntries(bs.map((c) => [c.categoryName, c.score]));
        sal.cara = this.caraPrev = { parp: Math.max(g.eyeBlinkLeft || 0, g.eyeBlinkRight || 0), boca: g.jawOpen || 0, risa: ((g.mouthSmileLeft || 0) + (g.mouthSmileRight || 0)) / 2 }; }
      else sal.cara = this.caraPrev = null;
    }
    return sal;
  }
  cerrar() { this.pose?.close(); this.manos?.close(); this.cara?.close(); }
}
