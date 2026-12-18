/* LA MEZCLA: la gente de verdad (Twitch, YouTube, Kick, TikTok y las donaciones) entra al mismo chat que la inventada.
   Los de verdad llevan la marca de su red (TW, YT, KICK, TT) y juntan «Migajas Z» con los que mueven la pantalla
   (!bonk, !fuego, !meme…); votan en las encuestas, entran a los sorteos, apuestan, y los inventados los saludan, les
   contestan y los arroban. Lo que un mod de verdad borra, se borra aquí también. A los de verdad nadie inventado los
   castiga: los time outs de mentira son sólo entre inventados. */
import { MARCA, dinero } from './conexiones.js';
import { chatAlEspectador, llave } from './ia.js';
import { azar, uno } from './memes.js';
import { sticker } from './stream.js';

const P = (es, en) => [es, en];
const ahora = () => performance.now() / 1000;
const CLAVE = 'porra.puntos';
/* los comandos que la gente de verdad puede usar: el canje que dispara y lo que cuesta en Migajas Z */
export const COMANDOS = {
  bonk: ['Bonk', 50], pat: ['Pat pat', 30], cara: ['Algo en la cara', 80], meme: ['Meme en pantalla', 100], fuego: ['Fondo en llamas', 300],
  espacio: ['Mándalo al espacio', 300], nada: ['Desaparece el fondo', 250], matrix: ['Modo Matrix', 250], fiesta: ['Fiesta', 200],
  cabeza: ['Cámara de cabeza', 150], emojis: ['Muro de emojis', 60], agua: ['Hidrátate', 20], clip: ['Clip God', 500], creditos: ['Créditos', 400],
};
const SALUDO = [P('@{a} bienvenid@ al stream', '@{a} welcome to the stream'), P('hola @{a}!!', 'hi @{a}!!'), P('@{a} llegó la persona que faltaba', '@{a} the missing person arrived'), P('@{a} ponte cómod@, aquí no mordemos (casi)', "@{a} get comfy, we don't bite (much)"), P('un saludo para @{a}', 'shoutout to @{a}'), P('@{a} primera vez? escribe !comandos', '@{a} first time? type !comandos')];
const CONTESTA = [P('@{a} jajaja x2', '@{a} lol x2'), P('@{a} literal', '@{a} literally'), P('@{a} eso mero', '@{a} exactly'), P('@{a} nadie te pregunt… bueno sí, sí te pregunté', '@{a} nobody asked… ok I did'), P('@{a} no estoy de acuerdo pero te respeto', "@{a} I disagree but respect"), P('+1 a lo que dijo @{a}', '+1 to what @{a} said'), P('@{a} es cierto eso?', '@{a} is that true?'), P('@{a} W', '@{a} W'), P('@{a} el más sabio del chat', '@{a} wisest in chat')];
const MENCION = [P('@{a} tú qué opinas?', '@{a} what do you think?'), P('@{a} sigues ahí?', '@{a} still there?'), P('@{a} ya canjeaste algo? tienes puntos', '@{a} redeemed anything yet? you have points'), P('@{a} échale un !bonk', '@{a} throw a !bonk'), P('@{a} de dónde nos ves?', '@{a} where are you watching from?'), P('@{a} me caes bien', '@{a} I like you')];
const GRACIAS = [P('GRACIAS @{a}', 'THANK YOU @{a}'), P('W @{a}', 'W @{a}'), P('@{a} el patrocinador oficial', '@{a} the official sponsor'), P('qué rico @{a}', 'rich @{a}'), P('@{a} leyenda', '@{a} legend'), P('el millonario del chat: @{a}', 'chat millionaire: @{a}')];
const con = (m, a) => m.map((x) => x.replaceAll('{a}', a));
const norma = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
/* LAS PETICIONES de Carlos (Carlos, 17 dic: «comandos con puntos del canal para que los usuarios reales puedan activar
   clips, memes, alertas, peticiones que yo haga»): una por renglón, «Sentadillas = 500». Se piden con !sentadillas
   (la primera palabra) o con un canje de Twitch que se llame igual. */
export function leerPeticiones() {
  try { return (localStorage.getItem('porra.peticiones') || '').split('\n').map((l) => l.split('=')).filter(([n]) => norma(n))
    .map(([n, c]) => ({ n: n.trim().slice(0, 40), c: Math.max(0, parseInt(c) || 300), k: norma(n).split(' ')[0] })).slice(0, 30); } catch { return []; }
}
/** El canje de Twitch o el comando que hace algo en pantalla (por nombre: «Bonk», «Meme en pantalla», «Clip»…). */
export function accionDe(titulo) {
  const t = norma(titulo); if (!t) return null;
  for (const [k, [canje]] of Object.entries(COMANDOS)) if (t === k || t.includes(norma(canje)) || t.split(' ').includes(k)) return canje;
  return null;
}

/* EL TRATO ESPECIAL (Carlos, 17 dic: «recuerda dar trato especial a suscriptores y top donadores»): lo que cada
   quien ha donado se guarda en el aparato (en pesos, aproximado) y de ahí sale el top 3, sesión tras sesión.
   Top donadores: insignia «TOP 1/2/3», burbuja dorada, entrada con alerta propia, alertas con TODO (cristales,
   más láseres, más tiempo), la mitad de precio en los comandos y espera corta. Suscriptores: burbuja morada que
   brilla, la mitad de precio, puntos dobles y el chat los recibe con más ganas. */
/* El bot de avisos (Carlos, 17 dic: «un bot que cada cierto tiempo avise de los comandos disponibles y un !? … y el
   link al discord»). Cada 10 min dice uno, turnándose; !? los da todos. */
const DISCORD = 'https://discord.gg/RmssbPEDUU', AVISO_CADA = 600;
/* el spam de siempre: «Best viewers on streamboo .com», «Cheap followers, primes and viewers on …», «vendo views».
   Un sitio conocido basta; si no, tiene que ofrecer (comprar/barato/vendo…) views o seguidores Y traer una página. */
const SITIOS_BOTS = /stre?amboo|dogehype|smmfollows|bigfollows|twitchviewers?\b|viewerboost|followerz|streamrise|socialboost/i;
const OFRECE = /\b(cheap|best|buy|get|boost|promot\w*|grow|vendo|compra\w*|barat\w*|consigue|gratis|free)\b[\s\S]{0,60}\b(view(er)?s|follow(er)?s|primes?|seguidores|espectadores|vistas)\b|\b(view|viewer|follow)[\s-]?bots?\b|\bbots? de (views|vistas|viewers|seguidores)\b/i;
const PAGINA = /\b[\w-]{3,}\s?\.\s?(com|net|org|ru|xyz|shop|store|top|io|pro|online|site|club|me|gg|cc)\b|remove (the )?space|https?:\/\//i;
export const esVendeBots = (txt = '') => { const s = String(txt); return SITIOS_BOTS.test(s) || (OFRECE.test(s) && PAGINA.test(s)); };
const DISCORD_TXT = `Únete al Discord de Grupo Mazi: ${DISCORD} (clips, anuncios y pide música)`;
const AYUDA_TXT = `Comandos: !sr nombre de canción (música) · !siguiente !pausa !play !subir !bajar !cola · !s texto (te leo en voz) · !migajas · !top · !bonk !fuego !meme · !comandos (todos) · Discord: ${DISCORD}`;
const AVISOS = [
  'Pide tu canción con !sr y el nombre, ejemplo: !sr despacito. Con !siguiente, !pausa, !subir y !bajar la controlan todos',
  'Escribe !s y tu mensaje para que lo lea en voz alta mientras juego',
  `¿Ya estás en el Discord? ${DISCORD}`,
  'Juntas Migajas Z por estar en el chat: revisa las tuyas con !migajas y gástalas en !bonk, !fuego o !meme',
  'Escribe !? para ver todos los comandos',
];
const CLAVE_VIP = 'porra.vip';
const A_PESOS = { MXN: 1, USD: 18, EUR: 20, GBP: 23, CAD: 13, ARS: .02, COP: .0045, CLP: .019, PEN: 4.8, BRL: 3.3 };
const pesosDe = (monto, moneda) => (Number(monto) || 0) * (A_PESOS[String(moneda || 'MXN').toUpperCase()] ?? 1);
const BIENVENIDA_VIP = [P('LLEGÓ LA REALEZA @{a}', 'ROYALTY HAS ARRIVED @{a}'), P('@{a} el patrocinador oficial del stream', '@{a} the official sponsor'), P('todos de pie que llegó @{a}', 'everyone stand up, @{a} is here'), P('@{a} leyenda', '@{a} legend'), P('@{a} rey/reina del chat', '@{a} chat royalty')];
const BIENVENIDA_SUB = [P('@{a} sub de oro presente', '@{a} golden sub is here'), P('llegó @{a}, de los nuestros', '@{a} arrived, one of us'), P('@{a} gracias por el sub, crack', '@{a} thanks for the sub, legend')];

export class Mezcla {
  constructor({ comunidad, stream, escena, director }) {
    Object.assign(this, { comunidad, stream, escena, director });
    this.pedidos = []; this.reales = new Map(); this.porId = new Map(); this.apoyos = new Map(); this.likes = 0; this.ritmoReal = []; this.ultIA = -1e9; this.ultEfecto = -1e9; this.prox = ahora() + 40;
    try { this.puntos = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch { this.puntos = {}; }
    try { this.vip = JSON.parse(localStorage.getItem(CLAVE_VIP) || '{}'); } catch { this.vip = {}; }
    /* la comunidad le pregunta a la mezcla: votos, sorteo y apuestas de la gente de verdad */
    comunidad.mezcla = this;
  }
  guardar() { clearTimeout(this.tg); this.tg = setTimeout(() => { try { localStorage.setItem(CLAVE, JSON.stringify(this.puntos)); } catch {} }, 1500); }
  llave(p) { return `${p.red}:${p.nombre.toLowerCase()}`; }
  sumar(p, n) { const k = this.llave(p); this.puntos[k] = Math.max(0, (this.puntos[k] || 0) + Math.round(n)); this.guardar(); return this.puntos[k]; }
  saldo(p) { return this.puntos[this.llave(p)] || 0; }
  guardarVip() { try { localStorage.setItem(CLAVE_VIP, JSON.stringify(this.vip)); } catch {} }
  /** Suma lo que donó (en pesos) y dice en qué lugar del top quedó (0 = fuera del top 3). */
  aportar(p, pesos) { const k = this.llave(p), v = (this.vip[k] ||= { n: p.nombre, pesos: 0 }); const antes = this.lugar(p); v.pesos += Math.max(0, pesos); v.n = p.nombre; this.guardarVip(); this.vestir(p); const ahora = this.lugar(p); return { lugar: ahora, subio: ahora && (!antes || ahora < antes) }; }
  hacerSub(p, meses = 1) { const v = (this.vip[this.llave(p)] ||= { n: p.nombre, pesos: 0 }); v.sub = Date.now(); v.meses = Math.max(v.meses || 0, meses); this.guardarVip(); this.vestir(p); }
  topDonadores(n = 3) { return Object.entries(this.vip).filter(([, v]) => v.pesos > 0).sort((a, b) => b[1].pesos - a[1].pesos).slice(0, n); }
  lugar(p) { const k = this.llave(p); return this.topDonadores().findIndex(([x]) => x === k) + 1; }
  esSub(p) { const v = this.vip[this.llave(p)]; return /^(SUB|MIEMBRO)/.test(p.subIns || p.insignia || '') || !!(v?.sub && Date.now() - v.sub < 35 * 864e5); }
  /** Le pone su insignia y su burbuja según quién es. */
  vestir(p) { const l = this.lugar(p), s = this.esSub(p); if (/^(SUB|MIEMBRO)/.test(p.insignia || '')) p.subIns = p.insignia;
    p.insignia = l ? `TOP ${l}` : (p.subIns || (s ? 'SUB' : p.insignia)); p.vip = l ? `vip-top vip-${l}` : s ? 'vip-sub' : ''; return p; }
  descuento(p) { return p.vip ? .5 : 1; }
  /** La persona de verdad (se queda la misma toda la sesión, con su marca de red). */
  real(ev) {
    const q = ev.quien || {}, nombre = String(q.nombre || 'anónimo').slice(0, 40), k = `${ev.red}:${nombre.toLowerCase()}`;
    let p = this.reales.get(k);
    if (!p) { p = { nombre, color: q.color, red: ev.red, real: true, marca: MARCA[ev.red] || ['LIVE', '#888'], insignia: (q.insignias || [])[0] || '', msgs: [], nuevo: true }; this.reales.set(k, p); }
    p.color = q.color || p.color; p.mod = (q.insignias || []).some((x) => /^(moderator|broadcaster)$/.test(x)); if (q.insignias?.length) { p.insignia = q.insignias.find((x) => /SUB|MIEMBRO/.test(x)) || q.insignias[0]; }
    return this.vestir(p);
  }
  /** Los de verdad que han hablado en los últimos 5 minutos. */
  activos() { const t = ahora(); return [...this.reales.values()].filter((p) => t - (p.ult || 0) < 300); }
  decirReal(p, texto, extra = {}) { const el = this.comunidad.decir(p, [texto, ''], { clase: 'real' + (p.vip ? ' ' + p.vip : ''), ...extra }); p.msgs.push(el); if (p.msgs.length > 20) p.msgs.shift(); return el; }
  alguienQueContesta() { return this.comunidad.alguien(); }

  recibir(ev) {
    const c = this.comunidad, e = this.escena;
    if (ev.tipo === 'estado') {
      const n = { twitch: 'Twitch', youtube: 'YouTube', kick: 'Kick', tiktok: 'TikTok', streamlabs: 'Streamlabs', streamelements: 'StreamElements', obs: 'OBS', discord: 'Discord' }[ev.red] || ev.red;
      /* no repetir el mismo aviso cada vez que se reintenta */
      const clave = n + (ev.bien ? '1' : '0') + ev.texto; if (this.ultEstado?.[ev.red] === clave) return; (this.ultEstado ||= {})[ev.red] = clave;
      c.sistema(ev.bien ? `Conectado a ${n}${ev.texto ? ' · ' + ev.texto : ''}` : `${n}: ${ev.texto || 'sin conexión'}`, ev.bien ? `Connected to ${n}` : `${n}: offline`); return;
    }
    if (ev.tipo === 'borrar') { const el = this.porId.get(`${ev.red}:${ev.id}`); if (el) e.tachar(el); return; }
    if (ev.tipo === 'borrarUsuario') { const p = this.reales.get(`${ev.red}:${String(ev.nombre || '').toLowerCase()}`); if (p) p.msgs.forEach((el) => e.tachar(el)); return; }
    /* los que venden bots de views/seguidores: ni se enseñan ni cuentan, y si Porra entró con Twitch, ban (Carlos, 17 dic) */
    if (ev.tipo === 'chat' && esVendeBots(ev.texto)) {
      if (ev.red === 'twitch' && ev.quien?.id) this.director.conexiones?.banearTwitch(ev.quien.id, 'Vende bots de views/seguidores (automático)');
      return;
    }
    const p = this.real(ev), t = ahora();
    if (ev.tipo === 'chat') return this.chat(p, ev);
    /* lo que da dinero o apoyo: alerta grande, el chat agradece y suma puntos */
    const apoyo = (txt) => { const l = this.apoyos.get(p.nombre) || []; l.push(txt); this.apoyos.set(p.nombre, l); };
    const agradecen = (n = 3) => { for (let i = 0; i < n; i++) setTimeout(() => c.decir(this.alguienQueContesta(), con(uno(GRACIAS), p.nombre)), 1800 + i * 900); };
    if (ev.tipo === 'dinero') {
      const cuanto = ev.cuanto || dinero(ev.monto, ev.moneda), grande = Number(ev.monto) >= 100 || (/USD|EUR/.test(ev.moneda || '') && Number(ev.monto) >= 5);
      const top = this.aportar(p, pesosDe(ev.monto, ev.moneda));
      e.alerta({ tipo: 'dinero', vip: !!top.lugar, etiqueta: top.lugar ? (top.subio && top.lugar === 1 ? '¡NUEVO TOP 1!' : `TOP ${top.lugar} DONADOR`) : '', arriba: `${p.nombre} donó ${cuanto}`, abajo: ev.texto || ev.que || '¡Gracias!', ingles: `${p.nombre} donated ${cuanto}`, sonido: 'bits', sticker: sticker(this.stream.base, grande ? '1f48e' : '1f4b8'), leer: `${p.nombre} donó ${cuanto}. ${ev.texto || ''}` });
      if (top.subio) setTimeout(() => c.mod(`${p.nombre} ahora es TOP ${top.lugar} de donadores`, `${p.nombre} is now TOP ${top.lugar} donor`), 2500);
      apoyo(cuanto); this.sumar(p, 500 + (Number(ev.monto) || 0) * 10); agradecen(grande ? 5 : 3); if (grande) { this.stream.muro(); c.alMeme?.('hype'); }
      return;
    }
    if (ev.tipo === 'bits') {
      const top = this.aportar(p, (+ev.cantidad || 0) * .18);
      e.alerta({ tipo: 'dinero', vip: !!top.lugar, etiqueta: top.lugar ? `TOP ${top.lugar} DONADOR` : '', arriba: `${p.nombre} donó ${Number(ev.cantidad).toLocaleString('es-MX')} bits`, abajo: ev.texto || '¡Gracias!', ingles: `${p.nombre} cheered ${ev.cantidad} bits`, sonido: 'bits', sticker: sticker(this.stream.base, ev.cantidad >= 1000 ? '1f48e' : '1f4b8'), leer: ev.texto || '' });
      this.stream.bitsTop.set(p.nombre, (this.stream.bitsTop.get(p.nombre) || 0) + (+ev.cantidad || 0)); this.sumar(p, +ev.cantidad || 0); agradecen(2); return;
    }
    if (ev.tipo === 'sub') {
      const m = ev.meses || 1, miembro = ev.que === 'miembro';
      e.alerta({ tipo: 'sub', vip: !!this.lugar(p), arriba: p.nombre, abajo: miembro ? (m > 1 ? `lleva ${m} meses de miembro` : 'se hizo miembro') : m > 1 ? `se suscribió ${m} meses seguidos` : 'se suscribió', ingles: miembro ? 'became a member' : 'subscribed', sonido: 'sub', sticker: sticker(this.stream.base, '1f451'), leer: ev.texto || '' });
      this.stream.subs.push(p.nombre); p.subIns = miembro ? 'MIEMBRO' : `SUB ${m}m`; p.insignia = p.subIns; this.hacerSub(p, m); this.sumar(p, 1000); apoyo(miembro ? 'miembro' : 'sub'); agradecen(3); return;
    }
    if (ev.tipo === 'regalo') {
      const n = ev.cantidad || 1, que = ev.que || 'sub';
      const top = this.aportar(p, n * 60);
      e.alerta({ tipo: 'regalo', vip: !!top.lugar, etiqueta: top.lugar ? `TOP ${top.lugar} DONADOR` : '', arriba: p.nombre, abajo: `regaló ${n} ${que}${n > 1 ? 's' : ''}${ev.para ? ' a ' + ev.para : ''}`, ingles: `gifted ${n} ${que}${n > 1 ? 's' : ''}`, sonido: 'regalo', sticker: sticker(this.stream.base, '1f381') });
      this.sumar(p, 1000 * n); apoyo(`${n} regalo${n > 1 ? 's' : ''}`); agradecen(Math.min(6, 2 + n)); if (n >= 5) c.alMuro?.(); return;
    }
    if (ev.tipo === 'regaloTT') {
      this.aportar(p, (ev.diamantes || 1) * (ev.cantidad || 1) * .1);
      e.alerta({ arriba: p.nombre, abajo: `mandó ${ev.cantidad > 1 ? ev.cantidad + ' × ' : ''}${ev.que}`, ingles: `sent ${ev.que}`, sonido: 'regalo', sticker: sticker(this.stream.base, ev.diamantes >= 100 ? '1f48e' : '1f381'), chico: ev.diamantes < 20 });
      this.sumar(p, 20 * (ev.diamantes || 1)); if (ev.diamantes >= 20) { apoyo(ev.que); agradecen(2); } return;
    }
    if (ev.tipo === 'seguir') {
      e.alerta({ arriba: p.nombre, abajo: 'te empezó a seguir', ingles: 'just followed', sonido: 'seguir', sticker: sticker(this.stream.base, '2764'), chico: true });
      this.stream.seguidores.push(p.nombre); this.sumar(p, 200); if (azar() < .7) setTimeout(() => c.decir(this.alguienQueContesta(), con(uno(SALUDO), p.nombre)), 1500); return;
    }
    if (ev.tipo === 'raid') {
      const n = ev.cantidad || 0; c.gente += n; e.alerta({ tipo: 'raid', arriba: p.nombre, abajo: n ? `llegó con ${n.toLocaleString('es-MX')} personas` : 'llegó con su gente' });
      c.sistema(`¡RAID de ${p.nombre}${n ? ` con ${n} personas` : ''}!`, `RAID from ${p.nombre}${n ? ` with ${n} viewers` : ''}!`); c.alMeme?.('raid'); c.alMuro?.(); this.sumar(p, 1000); apoyo('raid');
      for (let i = 0; i < 4; i++) setTimeout(() => c.decir(this.alguienQueContesta(), uno([P(`bienvenidos los de ${p.nombre}`, `welcome ${p.nombre}'s raiders`), P('RAID RAID RAID', 'RAID RAID RAID'), P('se llenó esto', "it's packed now"), P(`gracias por el raid @${p.nombre}`, `thanks for the raid @${p.nombre}`)])), 600 + i * 700);
      return;
    }
    /* un canje de puntos del canal de Twitch: si se llama como algo de Porra, lo hace; si no, es una petición para Carlos */
    if (ev.tipo === 'canje') {
      const accion = accionDe(ev.que), pet = leerPeticiones().find((x) => norma(ev.que).includes(x.k));
      if (accion && !pet) this.stream.canjeDe(p, accion, ev.costo, 'puntos del canal');
      else this.pedido(p, pet?.n || ev.que, ev.texto, `${Number(ev.costo || 0).toLocaleString('es-MX')} puntos del canal`);
      return;
    }
    if (ev.tipo === 'compartir') { c.sistema(`${p.nombre} compartió el live`, `${p.nombre} shared the live`); this.sumar(p, 100); return; }
    if (ev.tipo === 'likes') {
      const antes = Math.floor(this.likes / 500); this.likes += ev.cantidad || 1;
      if (Math.floor(this.likes / 500) > antes) { c.sistema(`¡${(Math.floor(this.likes / 500) * 500).toLocaleString('es-MX')} likes!`, `${this.likes} likes!`); this.stream.muro(); }
      return;
    }
    void t;
  }

  chat(p, ev) {
    const c = this.comunidad, t = ahora(), txt = ev.texto || ''; if (!txt) return;
    p.ult = t; this.ritmoReal.push(t);
    const el = this.decirReal(p, txt); if (ev.id) this.porId.set(`${p.red}:${ev.id}`, el);
    if (this.porId.size > 400) this.porId.delete(this.porId.keys().next().value);
    /* puntos: 200 al llegar y 10 cada 15 s que platica */
    if (p.nuevo) { p.nuevo = false; p.punto = t; if (!this.saldo(p)) this.sumar(p, 200);
      const l = this.lugar(p);
      /* un top donador no entra como cualquiera: alerta propia y el chat se para */
      if (l) { this.escena.alerta({ tipo: 'vip', vip: true, etiqueta: `TOP ${l} DONADOR`, arriba: `Llegó ${p.nombre}`, abajo: l === 1 ? 'el que más ha apoyado este canal' : `top ${l} de los que más apoyan`, ingles: `top ${l} supporter arrived`, sonido: 'sub' });
        for (let i = 0; i < 4; i++) setTimeout(() => c.decir(this.alguienQueContesta(), con(uno(BIENVENIDA_VIP), p.nombre)), 1400 + i * 800); }
      else if (this.esSub(p)) for (let i = 0; i < 2; i++) setTimeout(() => c.decir(this.alguienQueContesta(), con(uno(BIENVENIDA_SUB), p.nombre)), 1200 + i * 900);
      else if (azar() < (ev.primero ? .95 : .6)) setTimeout(() => c.decir(this.alguienQueContesta(), con(uno(SALUDO), p.nombre)), 1200 + azar() * 1500); }
    else if (t - (p.punto || 0) > 15) { p.punto = t; this.sumar(p, p.vip ? 20 : 10); }
    if (txt[0] === '!') return this.comando(p, txt);
    /* encuesta abierta: «1», «2» o el nombre de la opción */
    const enc = c.encuestaViva; if (enc && !enc.votaron.has(p.nombre)) { const i = /^\s*([1-9])\s*$/.test(txt) ? +txt.trim() - 1 : enc.ops.findIndex((o) => txt.toLowerCase().includes(String(o).toLowerCase())); if (i >= 0 && i < enc.ops.length) { enc.votos[i] += Math.max(1, Math.round(c.gente / 400)); enc.votaron.add(p.nombre); return; } }
    /* los inventados le contestan: una IA si hay llave y le preguntó algo, o alguien del chat con @ */
    const prisa = this.porMinuto(), pregunta = /\?|(^|\s)(qué|que|cómo|como|por qué|cuál|cual|dónde|alguien|chat)(\s|$)/i.test(txt);
    const nombrado = c.regulares.find((x) => txt.toLowerCase().includes('@' + x.nombre.toLowerCase()));
    if (this.director.aj.ia && llave() && (pregunta || nombrado) && t - this.ultIA > 12 && this.director.aj.npc !== 'nada') {
      this.ultIA = t;
      chatAlEspectador(p.nombre, txt).then((l) => (l || []).slice(0, 2).forEach((m, i) => setTimeout(() => c.decir(i === 0 && nombrado ? nombrado : this.alguienQueContesta(), [m.texto, m.ingles || '']), 900 + i * 1500))).catch(() => {});
    } else if (this.director.aj.npc !== 'nada' && (nombrado || azar() < .35 / (1 + prisa / 8))) {
      setTimeout(() => c.decir(nombrado || this.alguienQueContesta(), con(uno(CONTESTA), p.nombre)), 1000 + azar() * 2000);
    }
  }
  porMinuto() { const t = ahora(); this.ritmoReal = this.ritmoReal.filter((x) => t - x < 60); return this.ritmoReal.length; }

  comando(p, txt) {
    const c = this.comunidad, [cmd, arg] = txt.slice(1).toLowerCase().split(/\s+/), bot = (es, en) => c.mod(es, en);
    /* !s (Carlos, 17 dic: «un texto a voz con !s para que se pueda escuchar la voz del chat mientras se juega») */
    if (cmd === 's' || cmd === 'tts') return this.leerEnVoz(p, txt.replace(/^!\S+\s*/, ''));
    if (cmd === 'callar' && p.mod) { try { speechSynthesis.cancel(); } catch {} this.enVoz = 0; return; }
    /* !? (Carlos, 17 dic): todos los comandos y el Discord, en pantalla y en el chat de verdad si hay cuenta */
    if (cmd === '?' || cmd === 'discord') { const t = ahora(); if (t - (this.ultAyuda || -1e9) < 20) return; this.ultAyuda = t; return this.anunciar(cmd === 'discord' ? DISCORD_TXT : AYUDA_TXT); }
    if (cmd === 'puntos' || cmd === 'migajas') return bot(`@${p.nombre} tienes ${this.saldo(p).toLocaleString('es-MX')} Migajas Z`, `@${p.nombre} you have ${this.saldo(p)} Z Crumbs`);
    if (cmd === 'comandos' || cmd === 'ayuda') return bot(`Comandos: ${Object.entries(COMANDOS).map(([k, [, n]]) => `!${k} (${n})`).join(' · ')} ${leerPeticiones().map((x) => ` · !${x.k} (${x.c})`).join('')} · !s texto (voz) · !sr canción (música) · !siguiente · !pausa · !play · !subir · !bajar · !migajas · !top · !donadores · !sorteo · !si/!no 100 · !bots · !? · Discord: ${DISCORD}`, 'Commands: ' + Object.keys(COMANDOS).map((k) => '!' + k).join(' '));
    if (cmd === 'top') { const top = Object.entries(this.puntos).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v], i) => `${i + 1}. ${k.split(':').slice(1).join(':')} ${v.toLocaleString('es-MX')}`); return bot(top.length ? 'Top de Migajas Z: ' + top.join(' · ') : 'Nadie tiene Migajas Z todavía', 'Points leaderboard'); }
    if (cmd === 'donadores' || cmd === 'vip') { const l = this.topDonadores().map(([, v], i) => `${i + 1}. ${v.n}`); return bot(l.length ? 'Top donadores: ' + l.join(' · ') + ' · los subs y el top pagan la mitad en los comandos' : 'Todavía no hay top donadores', 'Top donors: ' + l.join(' · ')); }
    /* con la gente de verdad no se finge: quien pregunte, sabe quién es inventado */
    if (cmd === 'bots' || cmd === 'npc') return bot('Los que traen marca (TW, YT, KICK, TT) son gente de verdad; los demás son el chat de Porra, inventado', 'Tagged users (TW, YT, KICK, TT) are real; the rest is Porra\'s simulated chat');
    if (cmd === 'sorteo') { if (c.ronda === 'sorteo') (c.entrantesReales ||= []).push(p); return; }
    if ((cmd === 'si' || cmd === 'sí' || cmd === 'no') && c.apuesta) {
      const n = Math.min(this.saldo(p), Math.max(10, parseInt(arg) || 100)); if (n < 10) return bot(`@${p.nombre} no te alcanzan las Migajas Z`, `@${p.nombre} not enough points`);
      this.sumar(p, -n); const lado = cmd === 'no' ? 'no' : 'si'; c.apuesta[lado] += n; (c.apuesta.reales ||= []).push({ p, lado, n }); return;
    }
    /* las peticiones de Carlos: !sentadillas, o !pedir sentadillas */
    const pets = leerPeticiones(), pet = pets.find((x) => x.k === cmd) || (cmd === 'pedir' && pets.find((x) => x.k === norma(arg)));
    if (pet) {
      const t = ahora(), cuesta = Math.round(pet.c * this.descuento(p)); if (t - (p.ultCmd ?? -1e9) < (p.vip ? 10 : 20)) return;
      if (this.saldo(p) < cuesta) return bot(`@${p.nombre} te faltan ${cuesta - this.saldo(p)} Migajas Z (tienes ${this.saldo(p)})`, `@${p.nombre} you need ${cuesta - this.saldo(p)} more points`);
      p.ultCmd = t; this.sumar(p, -cuesta); this.pedido(p, pet.n, txt.split(/\s+/).slice(cmd === 'pedir' ? 2 : 1).join(' ').slice(0, 140), `${cuesta} Migajas Z`); return;
    }
    const def = COMANDOS[cmd]; if (!def) return;
    const [canje, base] = def, t = ahora(), costo = Math.round(base * this.descuento(p));
    if (t - (p.ultCmd ?? -1e9) < (p.vip ? 10 : 20)) return;   /* cada quien, un comando cada 20 s */
    if (this.saldo(p) < costo) return bot(`@${p.nombre} te faltan ${costo - this.saldo(p)} Migajas Z (tienes ${this.saldo(p)})`, `@${p.nombre} you need ${costo - this.saldo(p)} more points`);
    if (t - this.ultEfecto < (p.vip ? 3 : 6) || (cmd === 'clip' && (this.escena.ocupado || this.director.armando))) return bot(`@${p.nombre} espérate tantito, va otro`, `@${p.nombre} hold on, one at a time`);
    p.ultCmd = t; this.ultEfecto = t; this.sumar(p, -costo);
    this.stream.canjeDe(p, canje, costo);
  }
  /** !s: lee en voz alta lo que escribe la gente de verdad. Sin ligas, 150 letras, cada quien cada 15 s (subs y mods 8),
      y a lo mucho 4 en fila para que no tape el juego. Un mod lo calla con !callar. */
  leerEnVoz(p, texto) {
    const e = this.escena; if (!('speechSynthesis' in window) || e?.sinVoz || !(e?.volumen > 0)) return;
    let t = String(texto || '').replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|net|tv|gg|ly|mx)\S*/gi, ' ').replace(/(.)\1{3,}/g, '$1$1$1').replace(/\s+/g, ' ').trim().slice(0, 150);
    if (t.length < 2) return;
    const ya = ahora(), espera = p.mod || p.vip ? 8 : 15; if (ya - (p.ultVoz ?? -1e9) < espera) return; if ((this.enVoz || 0) >= 4) return;
    p.ultVoz = ya; this.enVoz = (this.enVoz || 0) + 1;
    try {
      const u = new SpeechSynthesisUtterance(`${p.nombre} dice: ${t}`); u.lang = 'es-MX'; u.volume = Math.min(1, e.volumen); u.rate = 1.05;
      const v = speechSynthesis.getVoices().find((x) => /^es[-_]MX/i.test(x.lang)) || speechSynthesis.getVoices().find((x) => /^es/i.test(x.lang)); if (v) u.voice = v;
      u.onend = u.onerror = () => { this.enVoz = Math.max(0, (this.enVoz || 1) - 1); };
      speechSynthesis.speak(u);
    } catch { this.enVoz = Math.max(0, this.enVoz - 1); }
  }
  /** Una petición para Carlos: alerta grande, se lee en voz alta y le llega al teléfono como pendiente. */
  pedido(p, que, texto = '', costo = '') {
    this.escena.alerta({ tipo: 'pedido', arriba: `${p.nombre} pidió: ${que}`, abajo: texto || costo || '¡Te toca!', ingles: `${p.nombre} requested: ${que}`, sonido: 'canje', sticker: sticker(this.stream.base, '1f514'), leer: `${p.nombre} pidió ${que}. ${texto}` });
    this.comunidad.sistema(`${p.nombre} pidió «${que}»${texto ? ': ' + texto : ''}`, `${p.nombre} requested "${que}"`);
    this.pedidos.push({ id: Date.now() + Math.random(), quien: p.nombre, red: p.red, que, texto: String(texto || '').slice(0, 140) }); if (this.pedidos.length > 20) this.pedidos.shift();
    setTimeout(() => this.comunidad.decir(this.alguienQueContesta(), uno([P(`a ver si lo hace jajaja`, 'lets see if he does it lol'), P(`@${p.nombre} buena petición`, `@${p.nombre} good one`), P('HAZLO HAZLO HAZLO', 'DO IT DO IT DO IT')])), 1800);
  }
  /** La apuesta se cerró: los que le atinaron se llevan el doble. */
  pagarApuesta(lado, l = []) {
    let ganan = 0;
    for (const x of l) if (x.lado === lado) { this.sumar(x.p, x.n * 2); ganan++; }
    if (ganan) this.comunidad.mod(`${ganan} de verdad le atinaron y se llevaron el doble`, `${ganan} real viewers won double`);
  }
  /** Cada segundo: si hay gente de verdad, de vez en cuando un inventado los arroba. */
  /** El bot: lo dice en pantalla y, si Carlos entró con su cuenta de Twitch, también en el chat de verdad. */
  anunciar(texto) { this.comunidad.mod(texto, texto); this.director.conexiones?.decirTwitch(texto); }
  tic() {
    const t = ahora();
    /* cada 10 min, si hubo gente de verdad en el chat, el bot recuerda los comandos (se van turnando los avisos) */
    if (!this.proxAviso) this.proxAviso = t + 120;
    if (t >= this.proxAviso) { this.proxAviso = t + AVISO_CADA; if (this.activos().length) this.anunciar(AVISOS[(this.nAviso = ((this.nAviso ?? -1) + 1) % AVISOS.length)]); }
    if (t < this.prox || this.director.aj.npc === 'nada') return;
    this.prox = t + 50 + azar() * 70; const a = this.activos(); if (!a.length) return;
    this.comunidad.decir(this.alguienQueContesta(), con(uno(MENCION), uno(a).nombre));
  }
  /** Para los créditos: los de verdad que apoyaron. */
  creditos() { return [...this.apoyos.entries()].slice(-12).map(([n, l]) => `${n} · ${l.slice(-2).join(', ')}`); }
  /** Para los créditos: el top 3 de siempre, sin cantidades (lo que cada quien dio no se enseña). */
  creditosTop() { return this.topDonadores().map(([, v], i) => `${i + 1}. ${v.n}`); }
}
