/* EL CONTROL DESDE EL TELÉFONO (Carlos, 17 dic: «que la controle el teléfono porque si todavía estoy haciendo streaming
   siento que mi pobre CPU va a decir bien gracias»; y poder escoger «si voy o no a ver la pantalla»).
   Porra (en la compu) se cuelga del relevo de La Sala (el «espejo» de Mazi VR, el mismo del Puente) como VISOR, con un
   código de pareja de 24 letras que sólo saben la compu y el teléfono que leyó el QR. El teléfono (porra/control.html)
   entra como OPERADOR y manda órdenes; Porra le contesta su estado y, SÓLO si el teléfono pide ver, una fotito de la
   cámara dos veces por segundo. Sin nadie viendo, Porra no manda nada (cero gasto). */
import { ahora } from './captura.js';
import { miCodigo, urlRelevo } from './pareja.js';
import { servidoresIce } from '../../puente/comun.js';
export { codigoBueno, miCodigo, urlRelevo } from './pareja.js';
import { guardarAjustes, leerAjustes } from './director.js';

export const urlControl = (codigo) => new URL(`control.html#${codigo}`, new URL('../', import.meta.url)).href;

export class Remoto {
  constructor(d) { this.d = d; this.ver = false; this.ops = 0; this.vivo = true; this.espera = 1000; this.codigo = miCodigo();
    /* sólo publicada (o con un relevo de pruebas): en la compu de pruebas no hay La Sala a la cual colgarse */
    if (location.protocol === 'https:' || globalThis.PORRA_RELEVO) this.abrir(); }
  abrir(codigo = miCodigo()) {
    if (!this.vivo) return; this.codigo = codigo;
    let ws; try { ws = new WebSocket(urlRelevo(codigo, 'visor')); } catch { return this.otraVez(); }
    this.ws = ws; ws.binaryType = 'blob';
    ws.onopen = () => { this.espera = 1000; };
    ws.onmessage = (e) => { if (typeof e.data !== 'string') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.tipo === 'gente') { this.ops = m.operadores || 0; if (!this.ops) this.ver = false; else this.estado(); return; }
      if (m.t === 'orden') this.orden(m.o, m.v); };
    ws.onclose = (e) => { if (this.ws !== ws) return; this.ops = 0; if (e.code !== 4000) this.otraVez(); };
    ws.onerror = () => {};
    clearInterval(this.reloj); this.reloj = setInterval(() => this.latido(), 500);
  }
  otraVez() { if (!this.vivo) return; clearTimeout(this.t); this.t = setTimeout(() => this.abrir(this.codigo), this.espera); this.espera = Math.min(30000, this.espera * 2); }
  /** Otro código (el QR viejo deja de servir). */
  cambiar() { const c = miCodigo(true); try { this.ws?.close(); } catch {} this.abrir(c); return c; }
  cerrar() { this.vivo = false; clearInterval(this.reloj); clearTimeout(this.t); try { this.ws?.close(); } catch {} }
  mandar(x) { if (this.ws?.readyState === 1) this.ws.send(typeof x === 'string' ? x : JSON.stringify(x)); }

  latido() {
    if (!this.ops || this.ws?.readyState !== 1) return;
    const t = ahora();
    if (t - (this.ultEstado || 0) > 2) this.estado();
    /* la fotito: sólo si el teléfono la pidió, chiquita y nunca encimando una sobre otra */
    if (this.ver && !this.mandando && this.ws.bufferedAmount < 60000) {
      const fuente = this.d.escena.cvVivo; if (!fuente?.width) return;
      const w = 360, h = Math.round(w * fuente.height / fuente.width), c = this.lienzo ||= document.createElement('canvas');
      if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
      c.getContext('2d').drawImage(fuente, 0, 0, w, h); this.mandando = true;
      c.toBlob((b) => { this.mandando = false; if (b && this.ws?.readyState === 1) this.ws.send(b); }, 'image/jpeg', .55);
    }
  }
  estado() {
    this.ultEstado = ahora(); const d = this.d, c = d.comunidad;
    this.mandar({ t: 'porra', vivo: !!d.encendido, gente: c?.gente || 0, npc: d.aj.npc || 'normal', ver: this.ver, ocupado: !!(d.escena.ocupado || d.armando),
      brb: !!d.stream?.enBrb, cam: d.telStream?.active ? (d.telInfo?.forma || 'horizontal') : '', ronda: c?.ronda || (c?.apuesta ? 'apuesta' : '') || (c?.tren ? 'tren' : ''),
      redes: Object.fromEntries(Object.entries(d.conexiones?.estado || {}).map(([k, v]) => [k, !!v.bien])),
      chat: (d.escena.ultimos || []).slice(-8), pedidos: (d.mezcla?.pedidos || []).slice(-6) });
  }
  /** LA CÁMARA DEL TELÉFONO por WebRTC: el teléfono ofrece, Porra contesta; el relevo sólo pasa los recados (la imagen
      va directo por la red de la casa, como en el Puente). */
  async rtc(v) {
    if (!v || typeof v !== 'object') return;
    if (v.fin) { try { this.pc?.close(); } catch {} this.pc = null; this.d.camaraTelefono?.(null); return; }
    if (v.sdp?.type === 'offer') {
      try { this.pc?.close(); } catch {}
      const pc = this.pc = new RTCPeerConnection({ iceServers: await servidoresIce() }); this.iceEspera = [];
      const info = { frente: !!v.frente, forma: v.forma === 'vertical' ? 'vertical' : 'horizontal' };
      pc.onicecandidate = (e) => { if (e.candidate) this.mandar({ t: 'rtc', ice: e.candidate }); };
      pc.ontrack = (e) => { if (this.pc === pc) this.d.camaraTelefono?.(e.streams[0] || new MediaStream([e.track]), info); };
      pc.onconnectionstatechange = () => { if (this.pc === pc && pc.connectionState === 'failed') this.d.camaraTelefono?.(null); };
      await pc.setRemoteDescription(v.sdp); await pc.setLocalDescription(await pc.createAnswer());
      this.mandar({ t: 'rtc', sdp: pc.localDescription });
      for (const c of this.iceEspera.splice(0)) pc.addIceCandidate(c).catch(() => {});
    } else if (v.ice) { if (this.pc?.remoteDescription) this.pc.addIceCandidate(v.ice).catch(() => {}); else (this.iceEspera ||= []).push(v.ice); }
  }
  /** Lo que manda el teléfono. Sólo nombres conocidos: lo demás se ignora. */
  orden(o, v) {
    const d = this.d, e = d.escena; d.crearComunidad?.(); const c = d.comunidad, s = d.stream;
    const FONDOS = ['fuego', 'espacio', 'nada', 'matrix', 'disco'];
    switch (o) {
      case 'clip': d.hacer({ tipo: 'cualquiera', t: ahora() - 2, forzar: true }); break;
      case 'bonk': e.bonk?.()?.catch?.(() => {}); break;
      case 'pat': e.pat?.()?.catch?.(() => {}); break;
      case 'cara': e.gagCara?.(); break;
      case 'meme': s?.meme('random'); break;
      case 'muro': s?.muro(); break;
      case 'creditos': s?.creditos(); break;
      case 'cabeza': e.deCabeza?.(10); break;
      case 'fondo': if (FONDOS.includes(v)) e.fondo(v, 15); break;
      case 'brb': c?.alBrb?.(!!v); break;
      case 'encuesta': c?.encuesta(); break;
      case 'sorteo': c?.sorteo(); break;
      case 'apuesta': if (!c?.apuesta) c?.abrirApuesta(); break;
      case 'tren': c?.trenHype(); break;
      case 'raid': c?.cambioAudiencia?.(); break;
      case 'aviso': if (typeof v === 'string' && v.trim()) { e.alerta({ arriba: 'Aviso', abajo: v.trim().slice(0, 140), sonido: 'canje', chico: true }); c?.sistema(v.trim().slice(0, 200), ''); } break;
      case 'npc': if (['mucho', 'normal', 'poco', 'nada'].includes(v)) { d.aj = { ...d.aj, npc: v }; guardarAjustes({ ...leerAjustes(), npc: v }); } break;
      case 'empezar': if (!d.encendido) d.alPedirEmpezar?.(); break;
      case 'apagar': if (d.encendido) d.alPedirApagar?.(); break;
      case 'ver': this.ver = !!v; break;
      case 'rtc': this.rtc(v); return;
      case 'hecho': if (d.mezcla) { const i = d.mezcla.pedidos.findIndex((x) => x.id === v); if (i >= 0) { const x = d.mezcla.pedidos.splice(i, 1)[0]; c?.sistema(`¡Hecho! «${x.que}» para ${x.quien}`, `Done: ${x.que} for ${x.quien}`); } } break;
      default: return;
    }
    this.estado();
  }
}
