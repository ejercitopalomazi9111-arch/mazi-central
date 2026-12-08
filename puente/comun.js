/* PUENTE · lo que comparten la página de la PC y la del teléfono.
   · relevo(): el «espejo» de Mazi VR (sala/servidor/espejo.js) sólo pasa recados entre UN visor (la PC) y hasta
     cuatro operadores (el teléfono). Aquí lo usamos para que los dos se encuentren por WebRTC; la imagen y las órdenes
     ya no pasan por el servidor, van directo por la red de la casa.
   · ayudante(): la PC le pasa las órdenes a MAZI HUB (ws://127.0.0.1:47777), que las convierte en OSC para VRChat y en
     Shift+F1…F8 para los gestos. Una página web no puede mandar teclas ni OSC: por eso existe el ayudante. */
export const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
export const AYUDANTE = 'ws://127.0.0.1:47777/puente';

export function relevo(codigo, rol, { alMensaje, alEstado, alBinario } = {}){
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
    ws.binaryType = 'blob';
    ws.onmessage = (e) => { if(typeof e.data !== 'string'){ alBinario?.(e.data); return; } let m; try{ m = JSON.parse(e.data); }catch{ return; } alMensaje?.(m); };
    ws.onclose = (e) => { alEstado?.(e.code === 4000 ? 'tomado' : 'caido'); if(e.code !== 4000) reintentar(); };
    ws.onerror = () => { try{ ws.close(); }catch{} };
  }
  function reintentar(){ if(!vivo) return; setTimeout(abrir, espera); espera = Math.min(espera * 2, 5000); }
  function mandar(m){ const t = JSON.stringify(m); if(ws && ws.readyState === 1) ws.send(t); else cola.push(m); }
  abrir();
  return { mandar,
    /* un cuadro de imagen (el respaldo por La Sala); si el cuadro anterior no ha salido, éste se salta */
    binario(b){ if(ws && ws.readyState === 1 && ws.bufferedAmount < 150000){ ws.send(b); return true; } return false; },
    get abierto(){ return !!ws && ws.readyState === 1; },
    cerrar(){ vivo = false; try{ ws.close(); }catch{} } };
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

/* ── desde cualquier red (8 dic): los servidores de paso los da La Sala (TURN de Cloudflare, si tiene sus llaves).
   Si no contesta, STUN directo: funciona en casi todas las redes, no en todas. ── */
let iceGuardado = null;
export async function servidoresIce(){
  if(iceGuardado && performance.now() - iceGuardado.t < 3 * 3600e3) return iceGuardado.l;
  try{
    const u = globalThis.PUENTE_ICE || new URL('/api/sala/puente/ice', location.href).href;
    const r = await Promise.race([fetch(u), new Promise((_, no) => setTimeout(() => no(new Error('tarde')), 3500))]);
    const j = await r.json();
    if(Array.isArray(j.iceServers) && j.iceServers.length){ iceGuardado = { t: performance.now(), l: j.iceServers, turn: !!j.turn }; return j.iceServers; }
  }catch{}
  return ICE;
}
export const hayTurn = () => !!iceGuardado?.turn;

/* ── mensajes grandes por el canal (el audio para Matzi, su voz de regreso): en trozos de 48 KB ── */
const TROZO = 48000;
export function mandarGrande(canal, m){
  if(!canal || canal.readyState !== 'open') return false;
  const s = JSON.stringify(m);
  if(s.length <= TROZO){ canal.send(s); return true; }
  const id = Math.random().toString(36).slice(2, 10), n = Math.ceil(s.length / TROZO);
  for(let i = 0; i < n; i++) canal.send(JSON.stringify({ t: 'trozo', id, i, n, s: s.slice(i * TROZO, (i + 1) * TROZO) }));
  return true;
}
/* junta los trozos; regresa el mensaje completo cuando llega el último (o el mismo mensaje si no era trozo) */
export function juntador(){
  const abiertos = new Map();
  return (m) => {
    if(m?.t !== 'trozo') return m;
    if(typeof m.s !== 'string' || !(m.n > 0 && m.n <= 400) || !(m.i >= 0 && m.i < m.n)) return null;
    const a = abiertos.get(m.id) || { partes: [], cuantos: 0, desde: Date.now() };
    if(a.partes[m.i] === undefined){ a.partes[m.i] = m.s; a.cuantos++; }
    abiertos.set(m.id, a);
    for(const [k, x] of abiertos) if(Date.now() - x.desde > 60000) abiertos.delete(k);
    if(a.cuantos < m.n) return null;
    abiertos.delete(m.id);
    try{ return JSON.parse(a.partes.join('')); }catch{ return null; }
  };
}

/* ── la pareja: un código largo que sólo saben la PC y TU teléfono (el de 4 números se puede adivinar) ── */
export const nuevaPareja = () => { const L = 'abcdefghijkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(24)); return [...b].map((x) => L[x % L.length]).join(''); };
export const parejaBuena = (c) => /^[a-z0-9]{24}$/.test(c || '');

/* ── el teclado: una tecla del teléfono (o de un teclado conectado) → lo que entiende el ayudante ── */
const NOMBRES = { Enter: 'Enter', Backspace: 'Backspace', Tab: 'Tab', Escape: 'Esc', Delete: 'Supr', Home: 'Inicio', End: 'Fin', PageUp: 'RePag', PageDown: 'AvPag',
  ArrowUp: 'Arriba', ArrowDown: 'Abajo', ArrowLeft: 'Izquierda', ArrowRight: 'Derecha', ' ': 'Espacio', Insert: 'Insert', PrintScreen: 'ImprPant', CapsLock: 'BloqMayus' };
export function teclaDe(e){
  if(['Control', 'Shift', 'Alt', 'Meta', 'OS'].includes(e.key)) return null;
  const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.metaKey && 'Win', e.shiftKey && 'Shift'].filter(Boolean);
  let k = NOMBRES[e.key] || (/^F\d{1,2}$/.test(e.key) ? e.key : null);
  if(!k && e.key.length === 1){
    /* sin Ctrl/Alt/Win una letra se ESCRIBE tal cual (con acentos, ñ, mayúsculas); con ellos es atajo (Ctrl+C) */
    if(!e.ctrlKey && !e.altKey && !e.metaKey) return { t: 'texto', texto: e.key };
    const c = e.code?.match(/^(Key|Digit)(\w)$/)?.[2] || e.key.toUpperCase();
    if(/^[A-Z0-9]$/i.test(c)) k = c.toUpperCase();
  }
  if(!k) return null;
  if(k === 'Espacio' && !mods.length) return { t: 'texto', texto: ' ' };
  return { t: 'tecla', combo: [...mods.filter((x) => x !== 'Shift' || NOMBRES[e.key] || /^F/.test(k) || e.ctrlKey || e.altKey || e.metaKey), k].join('+') };
}
