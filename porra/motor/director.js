/* EL DIRECTOR: oye al vigía y decide cuándo sale un clip y de qué. Cuando algo pasa: el escáner te sigue la cara,
   la IA (si hay llave) ve qué hiciste y escoge el meme, y sale el clip. Entre clip y clip hay un descanso según la
   frecuencia; lo que pase en el descanso lo comenta el chat. De vez en cuando, sin aviso: pat pat o bonk.
   Si nada pasa en mucho rato, sale un clip de un momento cualquiera. */
import { Rollo, grabarVideo, grabarHub, abrirCamara, abrirPantallaNavegador, ahora } from './captura.js';
import { Vigia } from './vigia.js';
import { armarClip } from './editor.js';
import { Escena } from './escena.js';
import { analizar, analizarCambio, chatConOjos, chatResponde, llave } from './ia.js';
import { Subtitulos } from './subtitulos.js';
import { planCancion } from './canciones.js';
import { Comunidad } from './comunidad.js';
import { Apuntador } from './apuntador.js';
import { Stream, sticker } from './stream.js';
import { comentario, reaccionChat, reaccionDicho, azar, uno } from './memes.js';
import { Conexiones, hayConexiones } from './conexiones.js';
import { Mezcla } from './mezcla.js';
import { Remoto } from './remoto.js';
import { Salida, codigoSalida } from './salida.js';
import { Marcos } from './marcos.js';

export const AJUSTES = { avatar: 'cara', camara: '', npc: 'normal', ingles: true, camTel: false, marcos: true, fuente: 'camara', frecuencia: 'normal', chat: true, vivo: true, gags: true, ia: true, mic: true, volumen: .7, musica: 'mezcla', guardar: true, ligero: false, fondo: 'oscuro', subs: true, completa: false, licencia: 'canciones', perfil: 'twitch', fChat: true, fCuanto: 'normal', fAviso: true, fAlertas: false, fDinero: false, fGente: false, v: 2 };
export const DESCANSO = { seguido: 22, normal: 70, poco: 200 };
/* los clips al azar (Carlos: «que los clips los haga aleatorios»): plantilla y vista distintas cada vez */
const AZAR = ['cualquiera', 'cualquiera', 'replay', 'drama', 'glitch', 'edit5', 'reaccionan', 'circulo', 'reaccion', 'diabolico', 'volteos', 'anime', 'bass', 'rebobina'];
export function leerAjustes() {
  try {
    const g = JSON.parse(localStorage.getItem('porra.ajustes') || '{}');
    /* v2: la música de la casa entra de fábrica; lo guardado antes traía «stream» sólo porque era lo de fábrica */
    if (!(g.v >= 2)) { if (g.licencia !== undefined) g.licencia = 'canciones'; g.v = 2; }
    if (g.licencia === 'mia') g.licencia = 'canciones';
    /* LOS TRES MODOS (Carlos, 17 dic): «Todo» = con todo, para mí; «Twitch» (el de fábrica) = el overlay y lo de
       verdad, nada inventado (Twitch prohíbe la interacción falsa) y sólo música nuestra (lo demás se cae por DMCA);
       «Mío» = cada cosa con su switch. De aquí salen npc, alertas, dinero, gente, aviso y licencia. */
    if (g.twitch !== undefined) { if (g.twitch) g.perfil = 'twitch'; delete g.twitch; }
    const a = { ...AJUSTES, ...g };
    if (a.perfil === 'todo') Object.assign(a, { npc: a.fCuanto || 'normal', alertas: true, dinero: true, gente: true, aviso: a.fAviso !== false });
    else if (a.perfil === 'mio') Object.assign(a, { npc: a.fChat ? a.fCuanto || 'normal' : 'nada', alertas: !!a.fAlertas, dinero: !!a.fDinero, gente: !!a.fGente, aviso: a.fAviso !== false });
    else Object.assign(a, { perfil: 'twitch', npc: 'nada', alertas: false, dinero: false, gente: false, aviso: false, licencia: 'stream' });
    return a;
  } catch { return { ...AJUSTES }; }
}
export function guardarAjustes(a) { try { localStorage.setItem('porra.ajustes', JSON.stringify(a)); } catch {} }

export class Director {
  constructor({ base, invoke = null, raiz = document.body }) {
    Object.assign(this, { base, invoke, aj: leerAjustes(), vigia: new Vigia(), escena: new Escena(raiz), rollos: {}, ultimoClip: ahora() - 60, pendiente: null, paradas: [] });
    this.vigia.al((e) => this.alEvento(e));
    this.apuntador = new Apuntador({ escena: this.escena, director: this });
    this.subs = new Subtitulos(); this.subs.al((es, en, prov) => { this.escena.subtitulo(es, en, prov); this.apuntador.oir(es); });
    /* el chat te contesta lo que dices (no a todo: que no parezca máquina) */
    this.subs.alFrase((f) => {
      this.comunidad?.alFrase(f);
      if (!this.aj.chat || this.aj.npc === 'nada') return;
      /* con llave: la IA contesta (siempre a las preguntas, a veces a los comentarios); sin llave, el chat de siempre */
      const pregunta = /\?|(^|\s)(qué|cómo|como|por qué|porque|dónde|cuándo|cuál|quién|ustedes|chat)(\s|$)/i.test(f);
      if (this.aj.ia && llave() && f.split(' ').length > 2 && (pregunta || azar() < .5) && ahora() - (this.ultRespuesta || 0) > 5) {
        this.ultRespuesta = ahora(); const antes = this.subs.lista.slice(-3, -1).map((x) => x.texto).join(' ');
        chatResponde(f, antes).then((l) => { if (l?.length) l.forEach((m, i) => setTimeout(() => this.escena.comentar(m), 400 + i * (1200 + azar() * 1200))); else this.escena.comentar(reaccionDicho(f)); });
      } else if (azar() < .55) setTimeout(() => this.escena.comentar(reaccionDicho(f)), 600 + azar() * 1800);
    });
    addEventListener('storage', (e) => { if (e.key === 'porra.ajustes') this.ponerAjustes(leerAjustes()); });
    /* el teléfono la maneja aunque no esté prendida (remoto.js) */
    this.remoto = new Remoto(this);
  }
  ponerAjustes(a) {
    /* lo inventado se decide ANTES de pintar el live: si no, los espectadores de mentira se asomaban 2 segundos en el modo Twitch */
    this.escena.conGente = a.gente !== false; this.escena.avisoShow = a.npc !== 'nada' && a.aviso !== false;
    const reinicia = a.fuente !== this.aj.fuente || a.ligero !== this.aj.ligero || a.mic !== this.aj.mic || a.completa !== this.aj.completa; this.aj = a;
    Object.assign(this.escena, { volumen: a.volumen, chat: a.chat, guardar: a.guardar });
    /* modo Twitch («Nada» de gente inventada) desde el primer segundo: antes se ponía hasta el primer tic y en ese
       ratito alcanzaba a colarse alguien inventado en el chat */
    const nada = a.npc === 'nada'; this.escena.callados = nada; if (this.comunidad) this.comunidad.callados = nada; if (this.stream) this.stream.soloReal = nada;
    this.subs.ingles = a.ingles !== false; this.escena.ponerVivo(a.vivo);
    if (reinicia && this.encendido) { this.apagar(); this.encender(); }
  }
  async encender() {
    /* con alguna red conectada, el chat va prendido aunque se haya apagado (ahí cae la gente de verdad) */
    if (hayConexiones()) this.aj.chat = true;
    this.encendido = true; this.ponerAjustes(this.aj);
    this.conectar();
    const quiere = (f) => this.aj.fuente === f || this.aj.fuente === 'ambas', fps = this.aj.ligero ? 10 : 15;
    if (quiere('camara')) {
      try {
        /* «Cámara del teléfono»: aquí no se abre la webcam (ni se gasta en ella); la imagen llega por remoto.js */
        if (this.aj.camTel) {
          if (!this.vigia.cara) this.vigia.cargarCara(this.base).catch((e) => console.warn('Porra: sin lector de caras', e));
          if (this.telStream?.active) this.camaraTelefono(this.telStream, this.telInfo);
          else { this.escena.avisoCam = 'Esperando la cámara del teléfono'; this.escena.montarVivo(null, this.vigia, { completa: !!this.aj.completa }); }
        } else {
          const v = await abrirCamara(this.aj.camara).catch(() => abrirCamara());
          if (!this.vigia.cara) await this.vigia.cargarCara(this.base).catch((e) => console.warn('Porra: sin lector de caras', e));
          this.ponerCamara(v, { espejo: true });
        }
      } catch (e) { console.warn('Porra: sin cámara', e); this.sinCamara = String(e?.message || e); }
    }
    /* el PNGTuber no necesita cámara: sin ella (o grabando sólo la pantalla) sale igual, nada más con el micrófono */
    if (this.aj.avatar === 'png' && !this.video && !this.aj.camTel) this.ponerPNG(null, false);
    /* Porra completa en el teléfono: lo hecho se le manda a la compu de OBS (salida.js) */
    if (codigoSalida()) { if (this.salida?.vivo) this.salida.refrescar(); else { this.salida = new Salida(this); this.salida.alEstado = (s) => this.alEstadoSalida?.(s); } }
    /* el PNGTuber abre la boca con tu micrófono: con él, el micrófono va aunque esté apagado en Extras */
    if (this.aj.mic || this.aj.avatar === 'png') {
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
      if (!this.subs.iniciar()) this.escena.subtitulo('Subtítulos: ábreme en Edge o Chrome', 'Subtitles: open me in Edge or Chrome');
      setTimeout(() => { if (this.subs.apagado) this.escena.subtitulo('Subtítulos: este navegador no los deja (usa Edge o Chrome)', 'Subtitles: this browser blocks them (use Edge or Chrome)'); }, 4000);
      this.paradas.push(() => this.subs.parar()); }
    clearInterval(this.reloj); this.reloj = setInterval(() => this.tic(), 1000);
    this.proximoChat = ahora() + 3; this.proximoGag = ahora() + 60 + azar() * 90; this.proximoAzar = ahora() + 15 + azar() * 10; this.proximoLook = ahora() + 40;
  }
  /** Pone una cámara (la de la compu o la del teléfono) y suelta la anterior: rollo, vigía y el cuadro del live. */
  ponerCamara(v, { espejo = true, ajena = false } = {}) {
    for (const p of this.paradasCam || []) try { p(); } catch {}
    this.paradasCam = [];
    this.video = v; this.rollos.cam = new Rollo({ nombre: 'cam', fps: this.aj.ligero ? 10 : 15, segundos: 25 });
    const avatar = this.aj.avatar === 'vtuber' || this.aj.avatar === 'png';
    if (!avatar) this.paradasCam.push(grabarVideo(v, this.rollos.cam, { espejo }));
    /* la webcam de la compu se apaga al soltarla; la del teléfono NO (se reusa si vuelves a empezar) */
    if (!ajena) this.paradasCam.push(() => v.srcObject?.getTracks().forEach((t) => t.stop()));
    this.vigia.mirarCamara(v, { cada: this.aj.ligero ? 250 : 125, espejo });
    /* el rectángulo con las manos: un filtro distinto cada vez (marcos.js) */
    if (this.aj.marcos !== false) {
      this.marcos ||= new Marcos(); this.escena.marcos = this.marcos; this.marcos.mirar(v, { cada: this.aj.ligero ? 240 : 140 });
      this.marcos.alNuevo = (n) => { this.escena.sonido('whoosh'); const c = this.comunidad; if (!c) return;
        setTimeout(() => c.decir(c.alguien(), uno([[`MODO ${n.toUpperCase()}`, `${n.toUpperCase()} MODE`], [`ese filtro ${n} está bien chido`, `that ${n} filter is sick`], [`hazlo otra vez, quiero ver otro`, 'do it again, I want another one'], ['¿cómo le haces eso con las manos?', 'how do you do that with your hands?']])), 700); };
      this.paradasCam.push(() => this.marcos.parar());
    }
    /* app VTuber por la cámara virtual: se quita el fondo verde */
    this.escena.croma = this.aj.avatar === 'croma'; this.escena.panel?.classList.toggle('croma', this.escena.croma);
    if (avatar) { if (this.aj.avatar === 'png') this.ponerPNG(v, espejo); else this.ponerAvatar(v, espejo); return; }
    this.escena.espejo = espejo; this.escena.avisoCam = ''; this.escena.montarVivo(v, this.vigia, { completa: !!this.aj.completa });
    this.escena.panel?.classList.toggle('croma', this.escena.croma);
  }
  /** EL MODO VTUBER (vtuber.js): tu webcam la sigue leyendo el vigía; lo que se ve, se graba y se clipea es el avatar. */
  async ponerAvatar(real, espejo) {
    const gen = (this.genAvatar = (this.genAvatar || 0) + 1), completa = !!this.aj.completa;
    this.paradasCam.push(() => { this.escena.sinMarco = false; this.escena.panel?.classList.remove('sinmarco'); });
    this.escena.espejo = false; this.escena.avisoCam = 'Cargando tu avatar'; this.escena.montarVivo(null, this.vigia, { completa });
    try {
      const { VTuber, leerModelo } = await import('./vtuber.js');
      const vt = new VTuber({ ancho: 360, alto: 480, fondo: 'suelta' }).seguir(this.vigia, { espejo }); vt.nivelCurvas = (Number(this.aj.curvas) || 0) / 100; vt.fInicial = { cintura: (this.aj.cintura ?? 50) / 100, cadera: (this.aj.cadera ?? 50) / 100 };
      const propio = await leerModelo();
      try { await vt.cargar(propio); } catch (e) { if (!propio) throw e; console.warn('Porra: tu VRM no cargó, va el de fábrica', e); this.comunidad?.sistema('Tu avatar no cargó; puse el de fábrica', 'Your avatar failed; using the default one'); await vt.cargar(); }
      if (gen !== this.genAvatar || this.video !== real) { vt.parar(); return; }
      const av = vt.fuente();
      this.avatar = vt; this.paradasCam.push(() => { vt.parar(); if (this.avatar === vt) this.avatar = null; });
      this.paradasCam.push(grabarVideo(av, this.rollos.cam, { espejo: false }));
      this.escena.avisoCam = ''; this.escena.sinMarco = true; this.escena.montarVivo(av, this.vigia, { completa }); this.escena.panel?.classList.add('sinmarco');
    } catch (e) {
      /* sin WebGL o sin modelo: se queda tu cámara, para que el live no se caiga */
      console.warn('Porra: sin modo VTuber', e); if (gen !== this.genAvatar) return;
      this.paradasCam.push(grabarVideo(real, this.rollos.cam, { espejo })); this.escena.espejo = espejo; this.escena.avisoCam = ''; this.escena.montarVivo(real, this.vigia, { completa });
    }
  }
  /** EL MODO PNGTUBER (pngtuber.js): tu micrófono le abre la boca; con cámara, además parpadea y se ladea contigo.
      Sin cámara (`real` null) también sale: el vigía no ve cara y parpadea solo. */
  async ponerPNG(real, espejo) {
    const gen = (this.genAvatar = (this.genAvatar || 0) + 1), completa = !!this.aj.completa;
    if (!real) { for (const p of this.paradasCam || []) try { p(); } catch {} this.paradasCam = []; this.rollos.cam = new Rollo({ nombre: 'cam', fps: this.aj.ligero ? 10 : 15, segundos: 25 }); }
    this.paradasCam.push(() => { this.escena.sinMarco = false; this.escena.panel?.classList.remove('sinmarco'); });
    this.escena.espejo = false; this.escena.avisoCam = 'Cargando tu PNGTuber'; this.escena.montarVivo(null, this.vigia, { completa });
    try {
      const { PNGTuber, leerPaquete } = await import('./pngtuber.js');
      const pt = new PNGTuber({ ancho: 360, alto: 480 }).seguir(this.vigia);
      const propio = await leerPaquete();
      try { await pt.cargar(propio); } catch (e) { if (!propio) throw e; console.warn('Porra: tu PNGTuber no cargó, va el de fábrica', e); await pt.cargar(); }
      if (gen !== this.genAvatar || (real && this.video !== real)) { pt.parar(); return; }
      const av = pt.fuente();
      this.avatar = pt; this.paradasCam.push(() => { pt.parar(); if (this.avatar === pt) this.avatar = null; });
      this.paradasCam.push(grabarVideo(av, this.rollos.cam, { espejo: false }));
      this.escena.avisoCam = ''; this.escena.sinMarco = true; this.escena.montarVivo(av, this.vigia, { completa }); this.escena.panel?.classList.add('sinmarco');
    } catch (e) {
      console.warn('Porra: sin PNGTuber', e); if (gen !== this.genAvatar) return;
      if (real) { this.paradasCam.push(grabarVideo(real, this.rollos.cam, { espejo })); this.escena.espejo = espejo; this.escena.avisoCam = ''; this.escena.montarVivo(real, this.vigia, { completa }); }
      else this.escena.avisoCam = 'Sin PNGTuber';
    }
  }
  /** La cámara del teléfono (Carlos, 17 dic: «que pueda usar mi teléfono como la cámara directamente, en horizontal o
      vertical»): llega por WebRTC desde control.html. Con null, el teléfono la apagó. */
  async camaraTelefono(stream, info = {}) {
    this.telStream = stream; this.telInfo = info;
    if (!stream) {
      if (!this.encendido) return;
      /* con «Cámara del teléfono» se espera a que vuelva; sin ella, se regresa a la webcam de la compu */
      if (this.aj.camTel) { this.escena.avisoCam = 'El teléfono apagó la cámara'; this.escena.videoVivo = null; }
      else if (this.aj.fuente !== 'pantalla') { try { this.ponerCamara(await abrirCamara(this.aj.camara).catch(() => abrirCamara()), { espejo: true }); } catch { this.escena.avisoCam = 'Sin cámara'; this.escena.videoVivo = null; } }
      return;
    }
    if (!this.encendido) return;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream; await v.play().catch(() => {});
    /* sin «Cámara del teléfono» prendida, la del teléfono gana igual: si la mandas es porque la quieres */
    this.ponerCamara(v, { espejo: !!info.frente, ajena: true });
  }
  /** La comunidad y el stream: se arman una vez y los usan el chat inventado y el de verdad. */
  crearComunidad() {
    if (this.comunidad) return;
    this.comunidad = new Comunidad(this.escena); this.stream = new Stream({ escena: this.escena, comunidad: this.comunidad, director: this, base: new URL('../', import.meta.url).href });
    this.comunidad.callados = this.stream.soloReal = this.aj.npc === 'nada';
    this.comunidad.alMeme = (c) => this.stream.meme(c); this.comunidad.alBits = () => this.stream.bits(this.comunidad.alguien()); this.comunidad.alMuro = () => this.stream.muro(); this.comunidad.sticker = () => sticker(this.stream.base);
    /* te fuiste: el letrero de «vuelvo» y, si OBS está conectado, su escena de «vuelvo» */
    this.comunidad.alBrb = (si) => { this.stream.brb(si); this.conexiones?.obs?.brb(si); };
  }
  /** Las redes de verdad (conexiones.js) y la mezcla con la gente inventada (mezcla.js). Se puede volver a llamar al cambiar algo. */
  conectar() {
    this.conexiones?.apagar();
    if (!hayConexiones()) { this.conexiones = null; return; }
    this.crearComunidad();
    this.mezcla ||= new Mezcla({ comunidad: this.comunidad, stream: this.stream, escena: this.escena, director: this });
    this.conexiones = new Conexiones((e) => this.mezcla.recibir(e)); this.conexiones.alEstado = (s) => this.alEstadoRedes?.(s);
    this.conexiones.encender();
    this.escena.alClipGuardado = (b, clip) => this.conexiones?.clip(b, clip.titulo || clip.ia?.titulo || clip.tipo);
  }
  apagar() { this.video = null; this.salida?.cerrar(); this.salida = null; for (const p of this.paradasCam || []) try { p(); } catch {} this.paradasCam = []; this.conexiones?.apagar(); this.conexiones = null; this.encendido = false; for (const p of this.paradas) try { p(); } catch {} this.paradas = []; clearInterval(this.reloj); this.escena.quitarVivo(); }

  /** Pura cámara, pura pantalla o mezclado (la pantalla grande y tu cámara abajo a la izquierda). */
  elegirVista(ev) {
    const cam = (this.rollos.cam?.cuadros.length || 0) > 10, pan = (this.rollos.pan?.cuadros.length || 0) > 5;
    if (!(cam && pan)) return cam ? 'cam' : 'pan';
    const deCara = ['look', 'izq', 'der', 'centro', 'volteos', 'risa', 'sorpresa', 'sonrie', 'boca', 'dormido', 'regreso', 'se_fue', 'ruido', 'movimiento'].includes(ev.tipo);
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
    /* el chat reacciona en el momento a lo que de verdad pasó (uno o dos mensajes, con su tiempito) */
    this.comunidad?.alEvento(e.tipo); this.stream?.alEvento(e.tipo);
    if (this.aj.chat) { const n = azar() < .4 ? 2 : 1; for (let i = 0; i < n; i++) { const m = reaccionChat(e.tipo); if (m) setTimeout(() => this.escena.comentar(m), 350 + i * 900 + azar() * 600); } }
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
    /* cada minuto y medio, la IA compara cómo estabas con cómo estás (gorra, sudadera, la silla…) */
    if (this.aj.ia && llave() && this.rollos.cam && t >= this.proximoLook && !this.mirandoLook) {
      this.proximoLook = t + 80 + azar() * 40; const ahoraB = this.rollos.cam.cuadros.at(-1)?.blob;
      if (this.fotoAntes && ahoraB) { this.mirandoLook = true;
        analizarCambio(this.fotoAntes, ahoraB).then((r) => { if (r?.cambio) { this.escena.comentar({ texto: r.que_es, ingles: r.que_en });
          if (!this.escena.ocupado && !this.armando) this.hacer({ tipo: 'look', t: ahora() - 1.5, ia: r, sinIA: true }); } }).finally(() => { this.mirandoLook = false; }); }
      this.fotoAntes = ahoraB;
    }
    /* el chat con ojos: la IA ve una foto y lo último que dijiste, y escribe lo que el chat diría */
    if (this.aj.chat && this.aj.npc !== 'nada' && this.aj.ia && llave() && this.rollos.cam && t >= (this.proximoOjos || 0) && !this.mirandoOjos) {
      this.proximoOjos = t + 45 + azar() * 30; this.mirandoOjos = true;
      const foto = this.rollos.cam.cuadros.at(-1)?.blob, dicho = this.subs.lista.slice(-2).map((x) => x.texto).join(' ');
      chatConOjos(foto, dicho).then((l) => (l || []).forEach((m, i) => setTimeout(() => this.escena.comentar(m), i * (1500 + azar() * 1500)))).finally(() => { this.mirandoOjos = false; });
    }
    /* la comunidad: gente con personalidad, lo que se ve, encuestas, apuestas, sorteos, raids y trolls */
    if (this.aj.chat) { this.crearComunidad();
      /* cuánta gente inventada: la elige Carlos, y se hace a un lado cuando el chat de verdad está movido */
      const npc = this.aj.npc || 'normal', real = this.mezcla?.porMinuto() || 0;
      this.comunidad.ritmo = ({ mucho: .6, normal: 1, poco: 2.6 }[npc] || 1) * (1 + real / 6); this.stream.soloReal = this.comunidad.callados = this.escena.callados = npc === 'nada';
      /* cada cosa inventada con su switch (los tres modos de leerAjustes) */
      const A = this.aj; this.stream.conAlertas = this.comunidad.conAlertas = A.alertas !== false; this.stream.conDinero = this.comunidad.conDinero = A.dinero !== false;
      this.comunidad.conGente = this.escena.conGente = A.gente !== false; this.escena.avisoShow = npc !== 'nada' && A.aviso !== false;
      if (npc !== 'nada') this.comunidad.tic(this.vigia); this.stream.tic(); this.mezcla?.tic(); }
    if (this.aj.chat && this.aj.npc !== 'nada' && t >= this.proximoChat) { this.escena.comentar(comentario(uno(['cualquiera', 'quieto', 'sonrie', 'cualquiera']))); this.proximoChat = t + 14 + azar() * 20; }
    if (this.aj.gags && t >= this.proximoGag && !this.escena.ocupado) { this.proximoGag = t + 45 + azar() * 90; const r = azar(); if (r < .45 && this.escena.gagCara()) {} else (r < .72 ? this.escena.pat() : this.escena.bonk()).catch(() => {}); }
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
      const iaFinal = ev.ia || ia;
      /* «Canciones»: un pedazo de una canción real (las de la casa y las tuyas); «Para stream»: la hecha al momento */
      const planDado = this.aj.licencia !== 'stream' ? await planCancion(9.5).catch(() => null) : null;
      const clip = await armarClip({ ev, vigia: this.vigia, rollos: this.rollos, estiloMusica: musica, ia: ev._pl ? { ...(iaFinal || {}), plantilla: ev._pl } : iaFinal, vista: this.elegirVista(ev), subs: this.subs, plan: planDado, avatar: this.aj.avatar === 'vtuber' || this.aj.avatar === 'png' });
      /* si le dieron «Apagar» mientras se armaba, ya no sale */
      if (!clip || !this.encendido) return false;
      this.ultimoClip = ahora(); this.ultimo = clip; this.armando = false;
      /* «Clip de Fulano» sólo con gente inventada prendida: en modo Twitch no se inventa quién lo clipeó */
      if (this.comunidad && !this.comunidad.callados) { const q = this.comunidad.clipero(); clip.clipero = q.nombre; clip.cliperoColor = q.color; }
      await this.escena.mostrar(clip);
      this.ultimoClip = ahora();
      return true;
    } catch (e) { console.warn('Porra: el clip no salió', e);
      /* que se vea en pantalla qué falló (Carlos lo usa en el teléfono, sin consola): un aviso cada minuto como mucho */
      if (ahora() - (this.avisoError || 0) > 60) { this.avisoError = ahora(); this.escena.comentar({ texto: 'No salió el clip: ' + String(e?.message || e).slice(0, 120), ingles: '', de: { nombre: 'Porra', color: '#ff6b6b' }, clase: 'sis' }); }
      return false; }
    finally { this.armando = false; }
  }
}
