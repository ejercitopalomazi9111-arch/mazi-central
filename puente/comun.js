/* PUENTE · lo que comparten la página de la PC y la del teléfono.
   · relevo(): el «espejo» de Mazi VR (sala/servidor/espejo.js) sólo pasa recados entre UN visor (la PC) y hasta
     cuatro operadores (el teléfono). Aquí lo usamos para que los dos se encuentren por WebRTC; la imagen y las órdenes
     ya no pasan por el servidor, van directo por la red de la casa.
   · ayudante(): la PC le pasa las órdenes a MAZI HUB (ws://127.0.0.1:47777), que las convierte en OSC para VRChat y en
     Shift+F1…F8 para los gestos. Una página web no puede mandar teclas ni OSC: por eso existe el ayudante. */
export const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
export const AYUDANTE = 'ws://127.0.0.1:47777/puente';

export function relevo(codigo, rol, { alMensaje, alEstado } = {}){
  let ws = null, vivo = true, espera = 500, cola = [];
  const base = (globalThis.PUENTE_RELEVO || '').replace(/\/$/, '');
  function url(){
    if(base) return `${base}/${codigo}?rol=${rol}`;
    const u = new URL(`/api/sala/vr/espejo/${codigo}?rol=${rol}`, location.href);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    return u.href;
  }
  function abrir(){
    if(!vivo) return;
    alEstado?.('conectando');
    try{ ws = new WebSocket(url()); }catch{ return reintentar(); }
    ws.onopen = () => { espera = 500; alEstado?.('listo'); const c = cola; cola = []; c.forEach(mandar); };
    ws.onmessage = (e) => { if(typeof e.data !== 'string') return; let m; try{ m = JSON.parse(e.data); }catch{ return; } alMensaje?.(m); };
    ws.onclose = (e) => { alEstado?.(e.code === 4000 ? 'tomado' : 'caido'); if(e.code !== 4000) reintentar(); };
    ws.onerror = () => { try{ ws.close(); }catch{} };
  }
  function reintentar(){ if(!vivo) return; setTimeout(abrir, espera); espera = Math.min(espera * 2, 5000); }
  function mandar(m){ const t = JSON.stringify(m); if(ws && ws.readyState === 1) ws.send(t); else cola.push(m); }
  abrir();
  return { mandar, cerrar(){ vivo = false; try{ ws.close(); }catch{} } };
}

/* el ayudante local: se reconecta solo cada 3 s; si no está, la página lo dice y sigue funcionando (sólo video) */
export function ayudante({ alEstado, alMensaje } = {}){
  let ws = null, vivo = true, version = '';
  const url = globalThis.PUENTE_AYUDANTE || AYUDANTE;
  function abrir(){
    if(!vivo) return;
    try{ ws = new WebSocket(url); }catch{ alEstado?.('falta'); return setTimeout(abrir, 3000); }
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'hola' })); };
    ws.onmessage = (e) => { try{ const m = JSON.parse(e.data); if(m.t === 'hola'){ version = m.version || '?'; alEstado?.('listo', version); } else alMensaje?.(m); }catch{} };
    ws.onclose = () => { alEstado?.('falta'); setTimeout(abrir, 3000); };
    ws.onerror = () => { try{ ws.close(); }catch{} };
  }
  abrir();
  return {
    mandar(m){ if(ws && ws.readyState === 1){ ws.send(JSON.stringify(m)); return true; } return false; },
    get listo(){ return !!ws && ws.readyState === 1 && !!version; },
    cerrar(){ vivo = false; try{ ws.close(); }catch{} },
  };
}

/* H.264 primero: la PC lo codifica con la Intel (Quick Sync) y el iPhone lo decodifica por hardware */
export function preferirH264(transceptor){
  try{
    const cods = RTCRtpReceiver.getCapabilities?.('video')?.codecs || RTCRtpSender.getCapabilities?.('video')?.codecs;
    if(!cods || !transceptor.setCodecPreferences) return;
    const h = cods.filter((c) => /h264/i.test(c.mimeType)), resto = cods.filter((c) => !/h264/i.test(c.mimeType));
    if(h.length) transceptor.setCodecPreferences([...h, ...resto]);
  }catch{}
}

export const guardar = (k, v) => { try{ localStorage.setItem('puente.' + k, JSON.stringify(v)); }catch{} };
export const leer = (k, def) => { try{ const v = localStorage.getItem('puente.' + k); return v == null ? def : JSON.parse(v); }catch{ return def; } };
