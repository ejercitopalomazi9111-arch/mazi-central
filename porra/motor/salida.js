/* PORRA COMPLETA EN EL TELÉFONO (Carlos, 17 dic: «haz que Porra corra completa en el teléfono»; antes: «si todavía estoy
   haciendo streaming mi pobre CPU va a decir bien gracias»).
   El teléfono hace TODO lo pesado: la cámara, las caras (MediaPipe), los fondos, los clips con su música, el chat y las
   redes. A la compu (porra/salida.html, la que se pone en OBS) sólo le llega lo ya hecho, directo por la red de la casa:
     · la imagen de la cámara YA pintada (con el escaneo, los lentes, el fuego…) — el lienzo del live;
     · la carta del clip mientras sale — otro lienzo;
     · todo el sonido (los clips, los efectos) — el teléfono se queda callado;
     · y por un canal de datos, lo que pasa en pantalla (cada mensaje del chat, alerta, meme, encuesta, subtítulo…),
       que la compu vuelve a dibujar con el mismo código: letras nítidas a la resolución de la compu y casi sin gastar.
   El relevo de La Sala sólo pasa los recados para encontrarse (como el Puente y el control del teléfono). */
import { urlRelevo, codigoBueno } from './pareja.js';
import { servidoresIce } from '../../puente/comun.js';

const CLAVE = 'porra.salida';
/* lo que la compu vuelve a dibujar; lo demás (lo que se pinta en el lienzo de la cámara) ya viaja en la imagen */
export const REPETIR = ['comentar', 'alerta', 'meme', 'muroEmojis', 'creditos', 'tren', 'brb', 'tarjeta', 'subtitulo', 'ponerVivo', 'bonk', 'pat'];
export const codigoSalida = () => { try { const c = localStorage.getItem(CLAVE) || ''; return codigoBueno(c) ? c : ''; } catch { return ''; } };
export function ponerCodigoSalida(c) { try { if (codigoBueno(c)) localStorage.setItem(CLAVE, c); else localStorage.removeItem(CLAVE); } catch {} }

/* un mensaje del chat, sin lo que no viaja (la persona de verdad trae sus mensajes ya pintados, que no se mandan) */
const limpioMsg = (m) => {
  if (!m || typeof m !== 'object') return m;
  const d = m.de; return { texto: m.texto, ingles: m.ingles, clase: m.clase, sticker: m.sticker, rid: m.rid,
    de: d ? { nombre: d.nombre, color: d.color, insignia: d.insignia, red: d.red, marca: d.marca, real: !!d.real } : undefined };
};

export class Salida {
  constructor(director, codigo = codigoSalida()) {
    this.d = director; this.codigo = codigo; this.vivo = true; this.espera = 800; this.visor = false; this.estado = 'conectando';
    this.carta = document.createElement('canvas'); this.carta.width = 640; this.carta.height = 360;
    this.envolver(); this.abrir();
    this.reloj = setInterval(() => this.enviar('gente', [this.d.escena.gente || 0]), 2000);
  }
  aviso(e) { this.estado = e; this.alEstado?.(e); }
  /** Lo que la pantalla del teléfono hace, también se le manda a la compu. Se envuelve UNA vez. */
  envolver() {
    const e = this.d.escena; if (e.__salida) return; e.__salida = this;
    for (const n of REPETIR) {
      const orig = e[n]?.bind(e); if (!orig) continue;
      e[n] = (...a) => { const r = orig(...a); if (n === 'comentar' && !r) return r; e.__salida?.enviar(n, n === 'comentar' ? [limpioMsg(a[0])] : a); return r; };
    }
    const tachar = e.tachar.bind(e); e.tachar = (el) => { const rid = el?.dataset?.rid; tachar(el); if (rid) e.__salida?.enviar('tacharRid', [rid]); };
    e.alCarta = (info) => e.__salida?.enviar('carta', [info]);
    const g = this.carta.getContext('2d');
    e.alCuadroCarta = (cv) => { const s = e.__salida; if (!s?.pc) return; const k = Math.min(1, 720 / Math.max(cv.width, cv.height)), w = Math.round(cv.width * k), h = Math.round(cv.height * k);
      if (this.carta.width !== w) this.carta.width = w; if (this.carta.height !== h) this.carta.height = h; g.drawImage(cv, 0, 0, w, h); };
  }
  enviar(m, a) { if (this.dc?.readyState === 'open') try { this.dc.send(JSON.stringify({ m, a })); } catch {} }
  abrir() {
    if (!this.vivo) return;
    let ws; try { ws = new WebSocket(urlRelevo(this.codigo, 'operador')); } catch { return this.otraVez(); }
    this.ws = ws;
    ws.onopen = () => { this.espera = 800; };
    ws.onmessage = (e) => { if (typeof e.data !== 'string') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.tipo === 'gente') { const antes = this.visor; this.visor = !!m.visores; if (!this.visor) this.aviso('sin-compu'); else if (!antes) this.ofrecer(); return; }
      if (m.t === 'rtc' && this.pc) { if (m.sdp?.type === 'answer' && !this.pc.remoteDescription) this.pc.setRemoteDescription(m.sdp).catch(() => {}); else if (m.ice) this.pc.addIceCandidate(m.ice).catch(() => {}); } };
    ws.onclose = () => { if (this.ws === ws) this.otraVez(); };
    ws.onerror = () => {};
  }
  otraVez() { if (!this.vivo) return; clearTimeout(this.t); this.t = setTimeout(() => this.abrir(), this.espera); this.espera = Math.min(8000, this.espera * 2); }
  mandar(x) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(x)); }
  /** Abre la conexión directa con la compu: la cámara pintada, la carta, el sonido y el canal de lo que pasa. */
  async ofrecer() {
    const e = this.d.escena;
    if (!e.cvVivo) { clearTimeout(this.tCam); this.tCam = setTimeout(() => this.ofrecer(), 1000); return; }
    try { this.pc?.close(); } catch {}
    const pc = this.pc = new RTCPeerConnection({ iceServers: await servidoresIce() });
    const cam = e.cvVivo.captureStream(30), carta = this.carta.captureStream(30);
    const ac = e.ctx(); this.sonido ||= ac.createMediaStreamDestination(); e.salidaAudio = this.sonido; e.sinVoz = true;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    this.camSender = pc.addTrack(cam.getVideoTracks()[0], cam); pc.addTrack(carta.getVideoTracks()[0], carta);
    for (const t of this.sonido.stream.getAudioTracks()) pc.addTrack(t, this.sonido.stream);
    for (const s of pc.getSenders()) if (s.track?.kind === 'video') { try { const p = s.getParameters(); p.encodings = [{ ...(p.encodings?.[0] || {}), maxBitrate: 2_500_000, maxFramerate: 30 }]; s.setParameters(p).catch(() => {}); } catch {} }
    const dc = this.dc = pc.createDataChannel('escena', { ordered: true });
    dc.onopen = () => { this.enviar('hola', [{ cam: cam.id, carta: carta.id, sonido: this.sonido.stream.id, completa: !!this.d.aj.completa, vivo: e.vivo !== false }]); this.aviso('listo'); };
    pc.onicecandidate = (ev) => { if (ev.candidate) this.mandar({ t: 'orden', o: 'rtc', v: { ice: ev.candidate } }); };
    pc.onconnectionstatechange = () => { if (this.pc !== pc) return; const s = pc.connectionState;
      if (s === 'failed') { this.aviso('se-corto'); clearTimeout(this.tRe); this.tRe = setTimeout(() => this.visor && this.ofrecer(), 3000); } };
    await pc.setLocalDescription(await pc.createOffer());
    this.mandar({ t: 'orden', o: 'rtc', v: { sdp: pc.localDescription } }); this.aviso('conectando');
  }
  /** La cámara del live cambió (se apagó y prendió Porra): la compu recibe el lienzo nuevo sin reconectar. */
  refrescar() { const cv = this.d.escena.cvVivo; if (!cv || !this.camSender) return this.visor && this.ofrecer(); this.camSender.replaceTrack(cv.captureStream(30).getVideoTracks()[0]).catch(() => {}); }
  cerrar() {
    this.vivo = false; clearInterval(this.reloj); clearTimeout(this.t); clearTimeout(this.tCam); clearTimeout(this.tRe);
    try { this.pc?.close(); } catch {} try { this.ws?.close(); } catch {}
    const e = this.d.escena; e.salidaAudio = null; e.sinVoz = false; e.__salida = null;
  }
}
