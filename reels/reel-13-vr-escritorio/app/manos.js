/* LAS MANOS DEL ESCRITORIO: MediaPipe ve tus manos por la cámara de atrás y aquí se vuelven punteros.
   Lo que ya nos costó días en Mazi VR (CLAUDE.md §3 regla 12) va puesto desde el principio:
     · el pellizco se mide con las marcas EN METROS (worldLandmarks), no en la foto plana: el escorzo engaña;
     · se cierra a menos de 2.6 cm y se suelta a más de 4.6 cm, o al separarlos en la imagen (si no, nunca se soltaba);
     · lo que se elige es lo que la mano lleva apuntando DE CORRIDO (eso lo decide escritorio.js), nunca lo último que brilló;
     · una mano que se pierde un instante se sostiene 350 ms con su último lugar (no se te cae la ventana por un parpadeo);
     · MediaPipe corre como mucho 15 veces por segundo: el teléfono no se calienta y la imagen de la cámara no se traba.
   Cada puntero: { id, x, y (0-1 en la imagen de la cámara), pellizco, visto, lado }.
   Para las pruebas: window.__manosFalsas = [{ x, y, pellizco }] manda en lugar de la cámara. */
const MP = new URL('../../../presentaciones/vendor/mediapipe/', import.meta.url).href;
const MODELO = new URL('../../../vr/modelos/hand_landmarker.task', import.meta.url).href;

export async function crearManos(video, { maxHz = 15 } = {}){
  const estado = { listo: false, error: '', ms: 0, hz: 0, punteros: [] };
  let lm = null;
  try{
    const { FilesetResolver, HandLandmarker } = await import(MP + 'vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(MP + 'wasm');
    const op = (delegate) => ({ baseOptions: { modelAssetPath: MODELO, delegate }, runningMode: 'VIDEO', numHands: 2,
      minHandDetectionConfidence: .55, minHandPresenceConfidence: .5, minTrackingConfidence: .5 });
    try{ lm = await HandLandmarker.createFromOptions(fs, op('GPU')); }catch{ lm = await HandLandmarker.createFromOptions(fs, op('CPU')); }
    estado.listo = true;
  }catch(e){ estado.error = String(e?.message || e); }

  let ultimo = 0, ultimoVideo = -1, sig = 1, cuenta = 0, desdeHz = performance.now();
  const vivos = [];   // punteros con memoria: suavizado, pellizco con histéresis y gracia al perderse
  const suave = (p, x, y, dt) => {
    /* filtro de un euro, sencillo: quieto = muy suave (no tiembla), rápido = casi sin retraso (no se arrastra) */
    const v = Math.hypot(x - p.x, y - p.y) / Math.max(dt, .001), a = Math.min(1, .25 + v * 1.6);
    p.x += (x - p.x) * a; p.y += (y - p.y) * a;
  };

  estado.leer = (ahora) => {
    if(window.__manosFalsas){ estado.punteros = window.__manosFalsas.map((m, i) => ({ id: 'f' + i, visto: ahora, lado: i ? 'izq' : 'der', ...m })); return estado.punteros; }
    if(!lm || video.readyState < 2) return estado.punteros;
    if(ahora - ultimo >= 1000 / maxHz && video.currentTime !== ultimoVideo){
      ultimo = ahora; ultimoVideo = video.currentTime;
      const t0 = performance.now(); let r = null;
      try{ r = lm.detectForVideo(video, ahora); }catch{ r = null; }
      estado.ms = performance.now() - t0; cuenta++;
      if(ahora - desdeHz > 1000){ estado.hz = cuenta * 1000 / (ahora - desdeHz); cuenta = 0; desdeHz = ahora; }
      const vistos = [];
      (r?.landmarks || []).forEach((L, k) => {
        const W = r.worldLandmarks?.[k];
        /* la punta del pulgar y la del índice: el puntero va a la mitad, que es donde se juntan al pellizcar */
        const x = (L[4].x + L[8].x) / 2, y = (L[4].y + L[8].y) / 2;
        const m3 = W ? Math.hypot(W[4].x - W[8].x, W[4].y - W[8].y, W[4].z - W[8].z) : 1;
        const palma = Math.hypot(L[0].x - L[9].x, L[0].y - L[9].y) || .1, plano = Math.hypot(L[4].x - L[8].x, L[4].y - L[8].y) / palma;
        vistos.push({ x, y, m3, plano, lado: r.handednesses?.[k]?.[0]?.categoryName === 'Left' ? 'der' : 'izq' });
      });
      /* a cada mano vista se le da el puntero más cercano que ya existía: así un puntero no salta de mano en mano */
      const libres = new Set(vivos);
      for(const v of vistos){
        let mejor = null, d = .25;
        for(const p of libres){ const dd = Math.hypot(p.x - v.x, p.y - v.y); if(dd < d){ d = dd; mejor = p; } }
        if(!mejor){ mejor = { id: 'm' + sig++, x: v.x, y: v.y, pellizco: false, visto: ahora }; vivos.push(mejor); }
        else { libres.delete(mejor); suave(mejor, v.x, v.y, (ahora - mejor.visto) / 1000); }
        mejor.visto = ahora; mejor.lado = v.lado;
        if(!mejor.pellizco && v.m3 < .026) mejor.pellizco = true;
        else if(mejor.pellizco && (v.m3 > .046 || v.plano > .55)) mejor.pellizco = false;
      }
      for(let i = vivos.length - 1; i >= 0; i--) if(ahora - vivos[i].visto > 350) vivos.splice(i, 1);
      estado.punteros = vivos.map(p => ({ ...p }));
    }
    return estado.punteros;
  };
  return estado;
}
