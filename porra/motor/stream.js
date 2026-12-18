/* COMO UN STREAM COMPLETO (Carlos, 16 dic: «que donen bits… que alguien canjee Clip God y salga un clip God… que todo
   eso sean reacciones que se compran con puntos del canal… memes en la pantalla relacionados con lo que pasa o al azar…
   emojis y stickers… que de repente el fondo se encienda en fuego, desaparezca o esté en el espacio»).
   Alertas (seguir, sub, regalo de subs, bits con su mensaje leído en voz alta), canjes con puntos del canal que de
   verdad hacen algo, memes del banco (porra/memes/banco.json: descritos y con sus contextos), el muro de emojis y los
   créditos del stream. */
import { azar, uno } from './memes.js';
import { FONDOS } from './fondo.js';

const ahora = () => performance.now() / 1000, entre = (a, b) => a + azar() * (b - a);
const STICKERS = ['1f602', '1f923', '1f480', '1f525', '1f62d', '1f633', '1f921', '1f44f', '1f4af', '2764', '1f47b', '1f440', '1f60e', '1f971', '1f92f', '1f97a', '1f60f', '1f624', '1f389', '1f3c6', '1f4b8', '1f48e', '1f9e0', '1f4a6', '1f680', '1f37f', '1f40c', '1f410', '1f986', '1f438'];
export const sticker = (base, c) => `${base}arte/stickers/${c || uno(STICKERS)}.svg`;
const BITS_MSG = [['¡Sigue así, crack!', 'Keep it up, legend!'], ['Para el refresco', 'For a soda'], ['Saluda a mi mamá', 'Say hi to my mom'], ['Esto es por el clip de hace rato', "This is for that clip earlier"], ['¿Ya comiste?', 'Did you eat yet?'], ['El mejor stream de la vida', 'Best stream of my life'], ['Bonk al streamer', 'Bonk the streamer'], ['Lee esto en voz alta: pato', 'Read this out loud: duck']];

export class Stream {
  constructor({ escena, comunidad, director, base }) {
    Object.assign(this, { escena, comunidad, director, base });
    this.memes = []; this.usados = new Set(); this.prox = { alerta: ahora() + entre(25, 60), canje: ahora() + entre(30, 70), meme: ahora() + entre(40, 90), muro: ahora() + entre(60, 140), creditos: ahora() + entre(900, 1500) };
    this.seguidores = []; this.subs = []; this.bitsTop = new Map();
    fetch(base + 'memes/banco.json').then((r) => r.ok ? r.json() : []).then((l) => { this.memes = l; }).catch(() => {});
    /* LOS CANJES con puntos del canal: cada uno hace algo de verdad */
    this.CANJES = [
      { n: 'Clip God', c: 5000, hace: () => this.director.hacer({ tipo: 'cualquiera', t: ahora() - 4, forzar: true, sinIA: true, ia: { titulo: 'CLIP GOD', plantilla: uno(['edit5', 'drama', 'replay', 'anime', 'rebobina']) } }) },
      { n: 'Meme en pantalla', c: 1000, hace: () => this.meme('random') },
      { n: 'Fondo en llamas', c: 3000, hace: () => this.escena.fondo('fuego', 15) },
      { n: 'Mándalo al espacio', c: 3000, hace: () => this.escena.fondo('espacio', 15) },
      { n: 'Desaparece el fondo', c: 2500, hace: () => this.escena.fondo('nada', 12) },
      { n: 'Modo Matrix', c: 2500, hace: () => this.escena.fondo('matrix', 12) },
      { n: 'Fiesta', c: 2000, hace: () => this.escena.fondo('disco', 10) },
      { n: 'Bonk', c: 500, hace: () => this.escena.bonk() },
      { n: 'Pat pat', c: 300, hace: () => this.escena.pat() },
      { n: 'Algo en la cara', c: 800, hace: () => this.escena.gagCara() },
      { n: 'Muro de emojis', c: 600, hace: () => this.muro() },
      { n: 'Hidrátate', c: 200, hace: () => this.comunidad.decir(uno(this.comunidad.regulares), ['¡TOMA AGUA!', 'DRINK WATER!'], { sticker: sticker(this.base, '1f4a6') }) },
      { n: 'Cámara de cabeza', c: 1500, hace: () => this.escena.deCabeza(10) },
      { n: 'Créditos', c: 4000, hace: () => this.creditos() },
    ];
  }

  tic() {
    const t = ahora();
    /* sin gente inventada («Nada»): ni alertas ni canjes de mentira; sólo memes y muros */
    if ((this.conAlertas || this.conDinero) && t >= this.prox.alerta) { this.prox.alerta = t + entre(30, 95); this.alertaAzar(); }
    if (this.conAlertas && t >= this.prox.canje) { this.prox.canje = t + entre(35, 110); this.canje(); }
    if (t >= this.prox.meme && !this.escena.memeVisible) { this.prox.meme = t + entre(55, 150); this.meme('random'); }
    if (this.escena.memesFallidos === 5 && !this.avisoMemes) { this.avisoMemes = true; this.comunidad.sistema('Los memes no cargan en este navegador (vienen de Reddit e Imgur)', "Memes aren't loading in this browser"); }
    if (t >= this.prox.muro) { this.prox.muro = t + entre(90, 220); this.muro(); }
    if (t >= this.prox.creditos) { this.prox.creditos = t + entre(1500, 2400); this.creditos(); }
  }

  /* ── ALERTAS ── */
  alertaAzar() {
    const p = this.comunidad.alguien(), c = this.comunidad, al = this.conAlertas !== false, di = this.conDinero !== false; if (!al && !di) return;
    /* sin dinero inventado sólo seguidores; sin alertas, sólo lo de dinero (subs, regalos, bits) */
    let r = azar(); if (!di) r = .1; else if (!al) r = .35 + r * .65;
    /* de vez en cuando el top inventado «vuelve» y entra como realeza */
    const top = c.topSim(1)[0], tp = top && c.regulares.find((x) => x.nombre === top[0]);
    if (tp && r < .07 && di) { this.escena.alerta({ tipo: 'vip', vip: true, etiqueta: 'TOP 1 DONADOR', arriba: `Volvió ${tp.nombre}`, abajo: 'el que más ha apoyado hoy', ingles: 'top supporter is back', sonido: 'sub' });
      for (let i = 0; i < 3; i++) setTimeout(() => c.decir(c.alguien(), uno([[`LLEGÓ LA REALEZA @${tp.nombre}`, `ROYALTY @${tp.nombre}`], [`@${tp.nombre} leyenda`, `@${tp.nombre} legend`], ['todos de pie', 'everyone stand up']])), 1400 + i * 800); return; }
    if (r < .35) { this.seguidores.push(p.nombre); this.escena.alerta({ arriba: `${p.nombre}`, abajo: 'te empezó a seguir', ingles: 'just followed', sonido: 'seguir', sticker: sticker(this.base, '2764') }); }
    else if (r < .6) { const m = 1 + Math.floor(azar() * 24); this.subs.push(p.nombre); if (/^TOP/.test(p.insignia || '')) p.subIns = `SUB ${m}m`; else p.insignia = `SUB ${m}m`; this.escena.alerta({ tipo: 'sub', vip: !!c.lugarSim(p), arriba: p.nombre, abajo: m > 1 ? `se suscribió ${m} meses seguidos` : 'se suscribió', ingles: m > 1 ? `subscribed for ${m} months` : 'just subscribed', sonido: 'sub', sticker: sticker(this.base, '1f389') }); this.comunidad.decir(p, uno([['¡ya soy sub!', "I'm a sub now!"], ['vale cada peso', 'worth every peso']])); }
    else if (r < .72) { const n = uno([1, 5, 5, 10, 20, 50]); this.subs.push(p.nombre); const tp2 = c.aportarSim(p, n * 60); this.escena.alerta({ tipo: 'regalo', vip: !!tp2.lugar && tp2.total >= 300, etiqueta: tp2.lugar && tp2.total >= 300 ? `TOP ${tp2.lugar} DONADOR` : '', arriba: p.nombre, abajo: `regaló ${n} sub${n > 1 ? 's' : ''}`, ingles: `gifted ${n} sub${n > 1 ? 's' : ''}`, sonido: 'regalo', sticker: sticker(this.base, '1f48e') });
      for (let i = 0; i < Math.min(5, n); i++) setTimeout(() => this.comunidad.decir(this.comunidad.alguien(), uno([[`gracias @${p.nombre}`, `thanks @${p.nombre}`], ['GRACIAS POR EL SUB', 'THANKS FOR THE SUB'], ['¡me tocó!', 'I got one!']])), 900 + i * 700); }
    else this.bits(p);
  }
  bits(p, n) {
    n = n || uno([100, 100, 200, 500, 1000, 2500, 5000]); const [es, en] = uno(BITS_MSG);
    this.bitsTop.set(p.nombre, (this.bitsTop.get(p.nombre) || 0) + n);
    const tp = this.comunidad.aportarSim?.(p, n * .18) || {}, vip = !!tp.lugar && tp.total >= 90;
    this.escena.alerta({ tipo: 'dinero', vip, etiqueta: vip ? (tp.subio && tp.lugar === 1 ? '¡NUEVO TOP 1!' : `TOP ${tp.lugar} DONADOR`) : '', arriba: `${p.nombre} donó ${n.toLocaleString('es-MX')} bits`, abajo: es, ingles: en, sonido: 'bits', sticker: sticker(this.base, n >= 1000 ? '1f48e' : '1f4b8'), leer: es });
    setTimeout(() => this.comunidad.decir(this.comunidad.alguien(), uno([['qué rico', 'rich guy'], [`W @${p.nombre}`, `W @${p.nombre}`], ['el millonario del chat', 'chat millionaire']])), 2500);
  }
  /* ── CANJES ── */
  canje(nombre) {
    const c = nombre ? this.CANJES.find((x) => x.n === nombre) : uno(this.CANJES), p = this.comunidad.alguien();
    this.escena.alerta({ arriba: `${p.nombre} canjeó «${c.n}»`, abajo: `${c.c.toLocaleString('es-MX')} puntos del canal`, ingles: `redeemed "${c.n}"`, sonido: 'canje', chico: true });
    setTimeout(() => { try { c.hace(); } catch {} }, 1200); return c.n;
  }
  /** Un canje de alguien de verdad (con sus Migajas Z). */
  canjeDe(p, nombre, costo, unidad = 'Migajas Z') {
    const c = this.CANJES.find((x) => x.n === nombre); if (!c) return;
    this.escena.alerta({ arriba: `${p.nombre} canjeó «${c.n}»`, abajo: `${Number(costo || 0).toLocaleString('es-MX')} ${unidad}`, ingles: `redeemed "${c.n}"`, sonido: 'canje', chico: true });
    setTimeout(() => { try { c.hace(); } catch {} }, 1200);
  }
  /* ── MEMES del banco: uno que vaya con lo que pasa; si no hay, uno al azar ── */
  meme(contexto = 'random') {
    if (!this.memes.length || this.escena.memeVisible) return null;
    let pool = this.memes.filter((m) => m.c?.includes(contexto) && !this.usados.has(m.u)); if (!pool.length) pool = this.memes.filter((m) => !this.usados.has(m.u)); if (!pool.length) { this.usados.clear(); pool = this.memes; }
    const m = uno(pool); this.usados.add(m.u);
    this.escena.meme(m.u);
    if (azar() < .6) this.comunidad.mod('puso un meme en pantalla', 'put a meme on screen');
    if (!this.soloReal) setTimeout(() => this.comunidad.decir(this.comunidad.alguien(), uno([['JAJAJAJA', 'LMAOOO'], ['el mod se la rifó', 'the mod went off'], ['me muero', "I'm dead"], ['ese meme es viejo', "that meme is old"], ['¿quién puso eso? jajaja', 'who put that lol']]), { sticker: azar() < .4 ? sticker(this.base, uno(['1f602', '1f923', '1f480'])) : null }), 1600);
    return m;
  }
  /* lo que pasa → un meme que le quede (no siempre: que no se vuelva predecible) */
  alEvento(tipo) {
    const mapa = { risa: 'risa', sorpresa: 'sorpresa', se_fue: 'se_fue', regreso: 'regreso', dormido: 'dormido', ruido: 'hype', izq: 'random', der: 'random' };
    if (mapa[tipo] && azar() < .25) setTimeout(() => this.meme(mapa[tipo]), 1500);
  }
  /* ── «VUELVO EN 5 MINUTOS»: un meme distinto cada 15 s mientras no estés ── */
  brb(si) {
    clearInterval(this.brbCambio);
    if (!si) { if (this.enBrb) { this.enBrb = false; this.escena.brb(null); } return; }
    this.enBrb = true; const FR = ['Fue por unas papas', 'Fue a pelearse con el microondas', '5 minutos (de streamer, o sea 20)', 'El chat se queda a cargo, no rompan nada', 'Fue por agua… según él', 'Está atendiendo una llamada muy importante (su mamá)', 'Se fue a buscar el control', 'Pausa técnica patrocinada por nadie'];
    const otro = () => { const pool = this.memes.filter((m) => m.c?.some((c) => ['se_fue', 'dormido', 'aburrido', 'random', 'risa'].includes(c))); const m = uno(pool.length ? pool : this.memes); this.escena.brb(m?.u || '', uno(FR)); };
    otro(); this.brbCambio = setInterval(otro, 15000);
  }
  /* ── MURO DE EMOJIS ── */
  muro() { const c = uno(STICKERS); this.escena.muroEmojis(Array.from({ length: 22 }, () => sticker(this.base, azar() < .7 ? c : uno(STICKERS)))); }
  /* ── LOS CRÉDITOS del stream, como al final de una película ── */
  creditos() {
    const top = [...this.bitsTop.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, b]) => `${n} · ${b} bits`);
    this.escena.creditos([
      ['Top donadores', this.comunidad.mezcla?.creditosTop()?.length ? this.comunidad.mezcla.creditosTop() : this.conDinero === false ? [] : this.comunidad.topSim().map(([n], i) => `${i + 1}. ${n}`)], ['Gente de verdad que apoyó', this.comunidad.mezcla?.creditos() || []], ['Mods', this.soloReal ? ['MaziBot'] : ['MaziBot', 'Moderadora_Luz']], ['Nuevos seguidores', this.seguidores.slice(-12)], ['Subs', this.subs.slice(-12)], ['Los que donaron bits', top],
      ['Baneados (descansen en paz)', [...this.comunidad.baneados].slice(-8)], ['Los de siempre', this.comunidad.regulares.slice(0, 10).map((p) => p.nombre)],
    ].filter(([, l]) => l.length));
  }
}
export { FONDOS };
