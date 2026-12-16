/* EL DIRECTOR: oye al vigía y decide cuándo sale un clip y de qué. Cuando algo pasa: el escáner te sigue la cara,
   la IA (si hay llave) ve qué hiciste y escoge el meme, y sale el clip. Entre clip y clip hay un descanso según la
   frecuencia; lo que pase en el descanso lo comenta el chat. De vez en cuando, sin aviso: pat pat o bonk.
   Si nada pasa en mucho rato, sale un clip de un momento cualquiera. */
import { Rollo, grabarVideo, grabarHub, abrirCamara, abrirPantallaNavegador, ahora } from './captura.js';
import { Vigia } from './vigia.js';
import { armarClip } from './editor.js';
import { Escena } from './escena.js';
import { analizar } from './ia.js';
import { Subtitulos } from './subtitulos.js';
import { comentario, azar, uno } from './memes.js';

export const AJUSTES = { fuente: 'camara', frecuencia: 'normal', chat: true, vivo: true, gags: true, ia: true, mic: true, volumen: .7, musica: 'mezcla', guardar: true, ligero: false, fondo: 'oscuro', subs: true };
export const DESCANSO = { seguido: 22, normal: 70, poco: 200 };
/* los clips al azar (Carlos: «que los clips los haga aleatorios»): plantilla y vista distintas cada vez */
const AZAR = ['cualquiera', 'cualquiera', 'replay', 'drama', 'glitch', 'edit5', 'reaccionan', 'circulo', 'reaccion', 'diabolico', 'volteos'];
export function leerAjustes() { try { return { ...AJUSTES, ...JSON.parse(localStorage.getItem('porra.ajustes') || '{}') }; } catch { return { ...AJUSTES }; } }
export function guardarAjustes(a) { try { localStorage.setItem('porra.ajustes', JSON.stringify(a)); } catch {} }

export class Director {
  constructor({ base, invoke = null, raiz = document.body }) {
    Object.assign(this, { base, invoke, aj: leerAjustes(), vigia: new Vigia(), escena: new Escena(raiz), rollos: {}, ultimoClip: ahora() - 60, pendiente: null, paradas: [] });
    this.vigia.al((e) => this.alEvento(e));
    this.subs = new Subtitulos(); this.subs.al((t) => this.escena.subtitulo(t));
    addEventListener('storage', (e) => { if (e.key === 'porra.ajustes') this.ponerAjustes(leerAjustes()); });
  }
  ponerAjustes(a) {
    const reinicia = a.fuente !== this.aj.fuente || a.ligero !== this.aj.ligero || a.mic !== this.aj.mic; this.aj = a;
    Object.assign(this.escena, { volumen: a.volumen, chat: a.chat, guardar: a.guardar }); this.escena.ponerVivo(a.vivo);
    if (reinicia && this.encendido) { this.apagar(); this.encender(); }
  }
  async encender() {
    this.encendido = true; this.ponerAjustes(this.aj);
    const quiere = (f) => this.aj.fuente === f || this.aj.fuente === 'ambas', fps = this.aj.ligero ? 10 : 15;
    if (quiere('camara')) {
      try {
        const v = await abrirCamara(); this.video = v;
        this.rollos.cam = new Rollo({ nombre: 'cam', fps, segundos: 25 });
        this.paradas.push(grabarVideo(v, this.rollos.cam, { espejo: true }), () => v.srcObject?.getTracks().forEach((t) => t.stop()));
        if (!this.vigia.cara) await this.vigia.cargarCara(this.base).catch((e) => console.warn('Porra: sin lector de caras', e));
        this.vigia.mirarCamara(v, { cada: this.aj.ligero ? 250 : 125 });
        this.escena.montarVivo(v, this.vigia);
      } catch (e) { console.warn('Porra: sin cámara', e); this.sinCamara = String(e?.message || e); }
    }
    if (this.aj.mic) {
      try { const m = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
        this.vigia.oirMicrofono(m, this.escena.ctx()); this.paradas.push(() => m.getTracks().forEach((t) => t.stop())); } catch (e) { console.warn('Porra: sin micrófono', e); }
    }
    if (quiere('pantalla')) {
      this.rollos.pan = new Rollo({ nombre: 'pan', fps: this.aj.ligero ? 5 : 8, segundos: 25 });
      const mira = this.vigia.pantalla();
      try {
        if (this.invoke) this.paradas.push(grabarHub(this.invoke, this.rollos.pan, { alCuadro: (img) => mira(img) }));
        else { const v = await abrirPantallaNavegador(); let n = 0;
          this.paradas.push(grabarVideo(v, this.rollos.pan, { alCuadro: (g) => { if (++n % 2 === 0) mira(g.canvas); } }), () => v.srcObject?.getTracks().forEach((t) => t.stop())); }
      } catch (e) { console.warn('Porra: sin pantalla', e); this.sinPantalla = String(e?.message || e); }
    }
    if (this.aj.subs) { this.subs.parado = false; this.subs.apagado = false;
      if (!this.subs.iniciar()) this.escena.subtitulo('Subtítulos: ábreme en Edge o Chrome');
      setTimeout(() => { if (this.subs.apagado) this.escena.subtitulo('Subtítulos: este navegador no los deja (usa Edge o Chrome)'); }, 4000);
      this.paradas.push(() => this.subs.parar()); }
    clearInterval(this.reloj); this.reloj = setInterval(() => this.tic(), 1000);
    this.proximoChat = ahora() + 3; this.proximoGag = ahora() + 60 + azar() * 90; this.proximoAzar = ahora() + 15 + azar() * 10;
  }
  apagar() { this.encendido = false; for (const p of this.paradas) try { p(); } catch {} this.paradas = []; clearInterval(this.reloj); this.escena.quitarVivo(); }

  /** Pura cámara, pura pantalla o mezclado (la pantalla grande y tu cámara abajo a la izquierda). */
  elegirVista(ev) {
    const cam = (this.rollos.cam?.cuadros.length || 0) > 10, pan = (this.rollos.pan?.cuadros.length || 0) > 5;
    if (!(cam && pan)) return cam ? 'cam' : 'pan';
    const deCara = ['izq', 'der', 'centro', 'volteos', 'risa', 'sorpresa', 'sonrie', 'boca', 'dormido', 'regreso', 'se_fue', 'ruido', 'movimiento'].includes(ev.tipo);
    const deTele = ['cambio', 'accion', 'quieto'].includes(ev.tipo);
    const r = azar();
    if (deCara) return r < .6 ? 'cam' : r < .92 ? 'mixto' : 'pan';
    if (deTele) return r < .5 ? 'pan' : 'mixto';
    return r < .34 ? 'cam' : r < .67 ? 'pan' : 'mixto';
  }
  get descanso() { return DESCANSO[this.aj.frecuencia] || 90; }
  libre() { return !this.escena.ocupado && !this.armando && ahora() - this.ultimoClip >= this.descanso; }

  alEvento(e) {
    if (!this.encendido) return;
    if (['izq', 'der', 'centro'].includes(e.tipo)) {
      const giros = this.vigia.recientes(8).filter((x) => ['izq', 'der', 'centro'].includes(x.tipo));
      const lados = new Set(giros.map((x) => x.tipo));
      if (giros.length >= 3 && lados.has('izq') && lados.has('der')) this.programar({ tipo: 'volteos', t: e.t }, 2.2, 3);
      return;
    }
    const peso = { ruido: 3, risa: 3, sorpresa: 3, movimiento: 3, regreso: 2, sonrie: 2, boca: 1, dormido: 2, se_fue: 1, cambio: 1, accion: 1, quieto: 1 }[e.tipo] || 1;
    this.programar(e, e.tipo === 'se_fue' ? .2 : 1.8, peso);
  }
  programar(ev, espera, peso) {
    if (!this.libre()) { if (this.aj.chat && azar() < .6) this.escena.comentar(comentario(ev.tipo)); return; }
    if (this.pendiente && this.pendiente.peso > peso) return;
    this.pendiente = { ev, cuando: ahora() + espera, peso };
  }
  async tic() {
    if (!this.encendido) return;
    const t = ahora();
    if (this.pendiente && t >= this.pendiente.cuando && this.libre()) { const p = this.pendiente; this.pendiente = null; await this.hacer(p.ev); }
    else if (!this.pendiente && !this.escena.ocupado && !this.armando && t >= this.proximoAzar) {
      this.proximoAzar = t + this.descanso * (.8 + azar() * .9);
      await this.hacer({ tipo: 'cualquiera', t: t - 2 - azar() * 8, _pl: uno(AZAR), sinIA: true });
    }
    /* el chat nunca se calla del todo */
    if (this.aj.chat && t >= this.proximoChat) { this.escena.comentar(comentario(uno(['cualquiera', 'quieto', 'sonrie', 'cualquiera']))); this.proximoChat = t + 4 + azar() * 9; }
    if (this.aj.gags && t >= this.proximoGag && !this.escena.ocupado) { this.proximoGag = t + 70 + azar() * 150; (azar() < .55 ? this.escena.pat() : this.escena.bonk()).catch(() => {}); }
  }
  /** Arma y enseña un clip (también lo usa el botón «Probar»). */
  async hacer(ev) {
    if (this.escena.ocupado || this.armando) return false;
    this.armando = true;
    try {
      /* el escáner y la IA van al mismo tiempo: mientras te escanea, la IA ve los cuadros */
      const r = ev.pantalla ? this.rollos.pan : this.rollos.cam || this.rollos.pan;
      const cuadros = r ? [-1.5, -.8, -.2, .4].map((d) => r.cuadros.find((c) => c.t >= (ev.t ?? ahora()) + d) || r.cuadros.at(-1)).filter(Boolean).map((c) => c.blob) : [];
      const [ia] = await Promise.all([
        this.aj.ia && ev.tipo !== 'volteos' && !ev.sinIA ? analizar(cuadros, { contexto: ev.tipo }).catch(() => null) : null,
        this.rollos.cam && this.aj.vivo ? this.escena.escanear() : null,
      ]);
      if (ia?.plantilla === 'ninguna' && ev.tipo !== 'cualquiera' && !ev.forzar) { (ia.comentarios || []).slice(0, 2).forEach((m) => this.escena.comentar(m)); return false; }
      const musica = this.aj.musica === 'mezcla' ? undefined : this.aj.musica;
      const clip = await armarClip({ ev, vigia: this.vigia, rollos: this.rollos, estiloMusica: musica, ia: ev._pl ? { ...(ia || {}), plantilla: ev._pl } : ia, vista: this.elegirVista(ev), subs: this.subs });
      if (!clip) return false;
      this.ultimoClip = ahora(); this.ultimo = clip; this.armando = false;
      await this.escena.mostrar(clip);
      this.ultimoClip = ahora();
      return true;
    } catch (e) { console.warn('Porra: el clip no salió', e); return false; }
    finally { this.armando = false; }
  }
}
