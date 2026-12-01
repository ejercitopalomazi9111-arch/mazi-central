/* VITALIA 360 · la alerta de emergencia: además de la ubicación, ABRE EL MICRÓFONO y graba lo que se oye para
   mandarlo (Carlos, 1 dic: «que la alerta de emergencia también dé micrófono abierto»), y da la ruta al hospital en
   Google Maps o en Waze. El audio se queda en el teléfono hasta que la persona lo manda; no sube a ningún servidor.
   El mismo archivo vive en vitalia/ y en vitalia2/. */

/* la grabadora: MediaRecorder con el formato que entienda el teléfono (el iPhone graba en mp4/aac, Chrome en webm) */
export function nuevaGrabadora(){
  let rec = null, flujo = null, trozos = [], inicio = 0, analizador = null, ctx = null, datos = null;
  return {
    async empezar(){
      if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Este teléfono no deja grabar audio desde el navegador.');
      flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      const tipo = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
      rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : {}); trozos = [];
      rec.ondataavailable = (e) => { if(e.data?.size) trozos.push(e.data); };
      rec.start(1000); inicio = Date.now();
      try{ ctx = new (window.AudioContext || window.webkitAudioContext)(); analizador = ctx.createAnalyser(); analizador.fftSize = 256; datos = new Uint8Array(analizador.fftSize); ctx.createMediaStreamSource(flujo).connect(analizador); }catch{ analizador = null; }
    },
    get grabando(){ return rec?.state === 'recording'; },
    get segundos(){ return inicio ? Math.floor((Date.now() - inicio) / 1000) : 0; },
    /* qué tan fuerte se oye ahora, de 0 a 1 (para las barritas) */
    nivel(){ if(!analizador) return 0; analizador.getByteTimeDomainData(datos); let s = 0; for(const x of datos){ const d = (x - 128) / 128; s += d * d; } return Math.min(1, Math.sqrt(s / datos.length) * 4); },
    detener(){
      return new Promise((listo) => {
        if(!rec || rec.state === 'inactive'){ listo(null); return; }
        rec.onstop = () => {
          flujo?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {});
          const tipo = rec.mimeType || trozos[0]?.type || 'audio/webm', ext = /mp4|aac/.test(tipo) ? 'm4a' : 'webm';
          const d = new Date(), sello = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
          listo(new File(trozos, `vitalia-emergencia-${sello}.${ext}`, { type: tipo.split(';')[0] }));
        };
        rec.stop();
      });
    },
  };
}

export const reloj = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/* rutas: a un punto exacto, o «el hospital más cercano» buscándolo desde donde estás */
export const rutaA = (lat, lon) => ({
  maps: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`,
  waze: `https://waze.com/ul?ll=${lat},${lon}&navigate=yes`,
});
export const rutaHospital = (lat, lon) => ({
  maps: `https://www.google.com/maps/search/hospital/@${lat},${lon},14z`,
  waze: `https://waze.com/ul?q=hospital&ll=${lat},${lon}&navigate=yes`,
});
