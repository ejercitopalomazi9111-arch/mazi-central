/* EL EDITOR: de lo que pasó (eventos del vigía y, si hay llave, lo que vio la IA) y de lo grabado (los rollos) arma
   un clip corto, cortado al ritmo de la música: cada corte, cada slow-mo y cada letrero cae en un golpe. El clip no se
   codifica a video: se pinta al momento en un lienzo (así no le pesa a la laptop); si se quiere guardar, se graba
   ese lienzo.

   Plantillas (Carlos, 16 dic, con el video de referencia):
   · volteos    — izquierda, derecha, centro: cada volteo cae en un golpe, entra rápido y se va frenando
                  (slow-mo de menos a más), con su whoosh
   · edit5      — «Sorprendente: 5 clips antes y durante del…»: cinco cachitos al ritmo del funk, como edit de CapCut
   · reaccionan — gente (caritas) viendo tu clip en la pantallita de abajo a la derecha y muriéndose de risa
   · diabolico  — tos, estornudo, cara rara: todo rojo, «666», zoom a la cara y luego se aleja con «CAM» abajo,
                  la cabra y el diablito señalando y el circulito rojo
   · circulo    — zoom a un detalle con el circulito rojo y los ojos
   · reaccion   — corre normal, CONGELA en el golpe con zoom y la música se cae, y la repetición en cámara lenta
   · pantalla   — lo que pasó en la pantalla, con tu cara en la esquina
   · cualquiera — un momento cualquiera, a puros cortes en el golpe */
import { componer, renderizar } from './musica.js';
import { meme, comentario, estilo as estiloAzar, azar, uno } from './memes.js';
import { decodificar, soltar } from './captura.js';
import { nuevoAccesorio, pintarAccesorio } from './cara.js';

/* el tamaño cambia por clip (horizontal, vertical o cuadrado): sólo se pinta un clip a la vez */
let W = 640, H = 360;
export const FORMATOS = { horizontal: [640, 360], vertical: [360, 640], cuadrado: [480, 480] };
/* los filtros de época (Carlos: «como los edits de 2012 y 2017»): cada clip saca uno */
export const EPOCAS = ['ninguna', 'ninguna', 'ninguna', 'insta2012', 'vhs', 'frito', 'mlg', 'vapor', 'noir'];
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (u) => u * u * (3 - 2 * u);
const BASE = new URL('../arte/', import.meta.url).href;
const CARAS = { risa: '1f602', carcajada: '1f923', llora: '1f62d', calavera: '1f480', cabra: '1f410', diablo: '1f608', fuego: '1f525', ojos: '1f440', aplausos: '1f44f', cien: '1f4af' };
const IMG = {};
export function cargarArte() { for (const [k, c] of Object.entries(CARAS)) if (!IMG[k]) { const i = new Image(); i.src = BASE + `cara-${c}.svg`; IMG[k] = i; } return IMG; }
cargarArte();

const PLANTILLA = { izq: 'volteos', der: 'volteos', centro: 'volteos', volteos: 'volteos', risa: 'reaccionan', sorpresa: 'reaccion', sonrie: 'reaccion', boca: 'reaccion', regreso: 'reaccion', dormido: 'reaccion', se_fue: 'silla', movimiento: 'edit5', ruido: 'diabolico', cambio: 'pantalla', accion: 'pantalla', quieto: 'pantalla', cualquiera: 'cualquiera' };

/* el título tipo YouTube cuando no hay IA */
const ACCION = { volteos: ['head turn', 'voltear'], risa: ['laugh', 'risa'], sorpresa: ['shock', 'susto'], sonrie: ['smile', 'sonrisa'], boca: ['yawn', 'bostezo'], dormido: ['nap', 'siesta'], se_fue: ['empty chair', 'la silla sola'], regreso: ['comeback', 'regreso'], movimiento: ['dance', 'baile'], ruido: ['sneeze', 'estornudo'], cambio: ['tab switch', 'cambio de pestaña'], accion: ['gameplay', 'partida'], quieto: ['lock in', 'concentración'], cualquiera: ['existing', 'existir'] };
const ADJ = ['Mundane', 'Unbelievable', 'Legendary', 'Cursed', 'Historic', 'Peak', 'Wholesome', 'Chaotic', 'Elite', 'Certified', 'Forbidden', 'Iconic'];
const cap = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
/* lo que traes puesto, buscado alrededor de la cara cuando no hay IA (Carlos: «que no sea sólo la cara: el collar, la
   gorra… al azar»). Las posiciones salen de la caja de la cara. */
const OBJETOS = [
  { que: { texto: 'EL COLLAR', ingles: 'the necklace' }, en: (c) => ({ x: c.x + c.w / 2, y: c.y + c.h * 1.32, r: c.w * .32 }) },
  { que: { texto: 'LA GORRA', ingles: 'the cap' }, en: (c) => ({ x: c.x + c.w / 2, y: c.y - c.h * .08, r: c.w * .42 }) },
  { que: { texto: 'EL CABELLO', ingles: 'the hair' }, en: (c) => ({ x: c.x + c.w * .55, y: c.y + c.h * .02, r: c.w * .35 }) },
  { que: { texto: 'LA OREJA', ingles: 'the ear' }, en: (c) => ({ x: c.x + c.w * .02, y: c.y + c.h * .5, r: c.w * .16 }) },
  { que: { texto: 'LA NARIZ', ingles: 'the nose' }, en: (c) => ({ x: c.x + c.w / 2, y: c.y + c.h * .58, r: c.w * .13 }) },
  { que: { texto: 'LA BOCA', ingles: 'the mouth' }, en: (c) => ({ x: c.x + c.w / 2, y: c.y + c.h * .78, r: c.w * .17 }) },
  { que: { texto: 'LA CEJA', ingles: 'the eyebrow' }, en: (c) => ({ x: c.x + c.w * .32, y: c.y + c.h * .36, r: c.w * .13 }) },
  { que: { texto: 'EL HOMBRO', ingles: 'the shoulder' }, en: (c) => ({ x: c.x + c.w * 1.3, y: c.y + c.h * 1.45, r: c.w * .35 }) },
  { que: { texto: 'LA SUDADERA', ingles: 'the hoodie' }, en: (c) => ({ x: c.x + c.w / 2, y: c.y + c.h * 1.75, r: c.w * .5 }) },
];
function objetoAlAzar(caja) { if (!caja) return null; const o = uno(OBJETOS), p = o.en(caja); return { x: cl(p.x, .05, .95), y: cl(p.y, .05, .95), r: cl(p.r, .05, .25), que: o.que }; }
const SILLA = [['la silla lo extraña', 'the chair misses him'], ['la silla: por fin libre', 'the chair: finally free'], ['se fue y la silla se quedó esperando', 'he left and the chair kept waiting'], ['F por la silla', 'F for the chair'],
  ['ahora la silla es la protagonista', 'the chair is the main character now'], ['椅子だけ', 'only the chair'], ['a cadeira ficou sozinha', 'the chair was left alone'], ['la silla tiene más aura que él', 'the chair has more aura than him'], ['el stream ahora es de la silla', 'the stream belongs to the chair now'], ['¿alguien ha visto al dueño de esta silla?', 'has anyone seen the owner of this chair?']];

export function tituloLocal(tipo, plantilla) {
  const [en, es] = ACCION[tipo] || ACCION.cualquiera;
  if (plantilla === 'edit5') return { texto: `Sorprendente: 5 clips antes y durante del ${es}`, ingles: `Amazing: 5 clips before and during the ${en}` };
  return { texto: uno([`${uno(ADJ)} ${cap(en)} Reaction`, `Man ${cap(en)}s, Internet Loses It`, `${uno(ADJ)} ${cap(en)} (Gone Wrong?)`, `World's Most ${uno(ADJ)} ${cap(en)}`]), ingles: '' };
}

/** Arma el clip. `ia` = lo que contestó la IA (o null). */
export async function armarClip({ ev, vigia, rollos, estiloMusica, ia = null, vista: pedida = null, subs = null, plan: planDado = null, avatar = false }) {
  const cam = rollos.cam?.cuadros.length > 10 ? rollos.cam : null, pan = rollos.pan?.cuadros.length > 5 ? rollos.pan : null;
  if (!cam && !pan) return null;
  let plantilla = ia && ia.plantilla !== 'ninguna' ? ia.plantilla : (PLANTILLA[ev.tipo] || 'cualquiera');
  if (plantilla === 'pantalla' && !pan) plantilla = 'cualquiera';
  /* la vista del clip (Carlos, 16 dic): pura cámara, pura pantalla, o mezclado = la pantalla en grande y tu cámara
     abajo a la izquierda (no intercalado) */
  const puede = (v) => (v === 'cam' ? !!cam : v === 'pan' ? !!pan : !!(cam && pan));
  const vista = pedida && puede(pedida) ? pedida : cam ? 'cam' : 'pan';
  const fuente = vista === 'cam' ? 'cam' : 'pan', R = fuente === 'cam' ? cam : pan, pip = vista === 'mixto';
  const plan = planDado || componer({ estilo: plantilla === 'diabolico' ? 'phonk' : estiloMusica, duracion: plantilla === 'volteos' || plantilla === 'edit5' ? 10 : 8.5 });
  const { negra } = plan;
  const segs = [], cortes = [], silencios = [], letreros = [], capas = [];
  const hasta = R.hasta - .05, desde = R.desde + .05, dentro = (s) => cl(s, desde, hasta);
  const e = dentro(ev.t ?? hasta - 2);
  const caraEn = (t) => (fuente === 'cam' ? vigia.cajaEn(t) : null);
  const focoCara = (t) => { const c = caraEn(t); return c ? { x: c.x + c.w / 2, y: c.y + c.h * .45, r: Math.max(c.w, c.h) * .6 } : null; };
  const det = ia?.detalle ? { x: ia.detalle.x, y: ia.detalle.y, r: cl(ia.detalle.r || .08, .04, .25), que: ia.detalle.que_es ? { texto: String(ia.detalle.que_es).toUpperCase(), ingles: ia.detalle.que_en || '' } : null }
    : (fuente === 'cam' && azar() < .7 ? objetoAlAzar(caraEn(e)) : null);
  const titulo = ia?.titulo ? { texto: ia.titulo, ingles: '' } : tituloLocal(ev.tipo === 'izq' || ev.tipo === 'der' || ev.tipo === 'centro' ? 'volteos' : ev.tipo, plantilla);
  const grande = ia?.letrero?.texto ? ia.letrero : null;

  if (plantilla === 'volteos') {
    let giros = vigia.recientes(14).filter((x) => ['izq', 'der', 'centro'].includes(x.tipo) && x.t <= hasta - .6 && x.t >= desde + 1).slice(-5);
    if (!giros.length) giros = [{ tipo: 'centro', t: dentro(hasta - 2) }];
    let B = 2 * negra; const salto = giros.length > 3 ? 2 : 3;
    giros.forEach((g, i) => {
      const ini = i === 0 ? 0 : B - salto * negra * .45;
      segs.push({ fuente, a: ini, b: B + salto * negra * .55, modo: 'rampa', s: g.t, golpe: B, giro: g.tipo });
      cortes.push({ t: B, tipo: 'whoosh' }); if (i % 2) cortes.push({ t: B, tipo: 'pop' });
      B += salto * negra;
    });
    segs.at(-1).b = plan.duracion;
    const ult = segs.at(-1).golpe; cortes.push({ t: ult + negra * 2, tipo: 'boom' }); silencios.push([ult + negra * 2, ult + negra * 3]);
    letreros.push({ a: 0, b: plan.duracion, texto: grande || meme('volteos'), por: 'golpes' });
  } else if (plantilla === 'edit5') {
    /* cinco cachitos: cuatro antes y uno durante, cada uno de dos tiempos, con su número */
    let t = 0;
    for (let i = 0; i < 5; i++) {
      const largo = negra * 2, s0 = dentro(e - (4 - i) * .85 - .6);
      if (i < 4) segs.push({ fuente, a: t, b: t + largo, modo: 'normal', s0, num: i + 1, zoom: 1 + .04 * i });
      else segs.push({ fuente, a: t, b: plan.duracion, modo: 'rampa', s: e, golpe: t + negra * .5, num: 5, foco: focoCara(e) });
      if (i > 0) cortes.push({ t, tipo: i % 2 ? 'whoosh' : 'pop' });
      t += largo;
    }
    cortes.push({ t: negra * 8.5, tipo: 'boom' });
    letreros.push({ a: negra * 8, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'reaccionan') {
    /* la pantallita con tu clip, abajo a la derecha, y las caras viéndola */
    segs.push({ fuente, a: 0, b: negra * 4, modo: 'normal', s0: dentro(e - negra * 4 + .3), inset: true });
    segs.push({ fuente, a: negra * 4, b: plan.duracion, modo: 'lento', s0: dentro(e - .8), vel: .45, inset: true, zoom: 1.15, foco: focoCara(e) });
    cortes.push({ t: negra * 4, tipo: 'boom' }, { t: negra * 4, tipo: 'rayon' });
    capas.push({ tipo: 'reactores', estalla: negra * 4 });
    letreros.push({ a: negra * 4, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes', abajo: true });
  } else if (plantilla === 'diabolico') {
    const f = focoCara(e) || { x: .5, y: .45, r: .15 };
    segs.push({ fuente, a: 0, b: negra * 2, modo: 'normal', s0: dentro(e - negra * 2 + .2) });
    segs.push({ fuente, a: negra * 2, b: negra * 6, modo: 'lento', s0: dentro(e - .1), vel: .35, zoomA: 1, zoomB: 2.3, foco: f, rojo: true });
    segs.push({ fuente, a: negra * 6, b: plan.duracion, modo: 'lento', s0: dentro(e + .3), vel: .55, zoomA: 1.6, zoomB: 1, foco: f, rojo: true, cam: true });
    cortes.push({ t: negra * 2, tipo: 'boom' }, { t: negra * 6, tipo: 'rayon' });
    silencios.push([negra * 2, negra * 2.5]);
    capas.push({ tipo: '666', a: negra * 2, b: negra * 6 }, { tipo: 'cabra', a: negra * 6, b: plan.duracion, punto: det || f, que: det?.que || null });
    letreros.push({ a: negra * 2, b: plan.duracion, texto: grande || uno([{ texto: 'X 666 es el código del diablo', ingles: "X 666 is the devil's code" }, { texto: 'tosió en 4K', ingles: 'coughed in 4K' }, { texto: 'el demonio salió del chat', ingles: 'the demon left the chat' }, { texto: 'ritual satánico detectado', ingles: 'satanic ritual detected' }]), por: 'golpes' });
  } else if (plantilla === 'circulo') {
    const f = det || focoCara(e) || { x: .5, y: .5, r: .1 };
    segs.push({ fuente, a: 0, b: negra * 3, modo: 'normal', s0: dentro(e - negra * 3 + .2) });
    segs.push({ fuente, a: negra * 3, b: plan.duracion, modo: 'congelar', s0: e, zoomA: 1, zoomB: 1.9, foco: f });
    cortes.push({ t: negra * 3, tipo: 'golpe' }, { t: negra * 4, tipo: 'pop' });
    capas.push({ tipo: 'circulo', a: negra * 4, b: plan.duracion, punto: f, que: det?.que || null });
    letreros.push({ a: negra * 4, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'reaccion') {
    const congela = 4 * negra;
    segs.push({ fuente, a: 0, b: congela, modo: 'normal', s0: dentro(e - congela + .15) });
    segs.push({ fuente, a: congela, b: congela + negra * 1.5, modo: 'congelar', s0: dentro(e + .15), zoomA: 1, zoomB: 1.35, foco: focoCara(e), bn: true });
    segs.push({ fuente, a: congela + negra * 1.5, b: plan.duracion, modo: 'lento', s0: dentro(e - .9), vel: .38, zoom: 1.18, foco: focoCara(e) });
    cortes.push({ t: congela, tipo: 'boom' }, { t: congela + negra * 1.5, tipo: 'rayon' }); silencios.push([congela, congela + negra * 1.5]);
    letreros.push({ a: 0, b: congela, texto: comentario(ev.tipo), chico: true }, { a: congela, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'silla') {
    /* te fuiste: la silla sola, normal y luego un zoom lento y dramático hacia ella */
    const desdeSilla = dentro(e + .6), caja = vigia.cajaEn(e - 1.5), foco = caja ? { x: caja.x + caja.w / 2, y: Math.min(.8, caja.y + caja.h * 1.3) } : { x: .5, y: .6 };
    segs.push({ fuente, a: 0, b: negra * 3, modo: 'normal', s0: dentro(desdeSilla - negra * 3 + 1.5) });
    segs.push({ fuente, a: negra * 3, b: plan.duracion, modo: 'lento', s0: desdeSilla, vel: .5, zoomA: 1, zoomB: 1.7, foco, bn: azar() < .5 });
    cortes.push({ t: negra * 3, tipo: 'boom' }); silencios.push([negra * 3, negra * 4]);
    const sil = uno(SILLA); letreros.push({ a: negra * 3, b: plan.duracion, texto: grande || { texto: sil[0], ingles: sil[1] }, por: 'golpes' });
  } else if (plantilla === 'replay') {
    /* la jugada y su repetición tres veces, cada vez más cerca */
    segs.push({ fuente, a: 0, b: negra * 2, modo: 'normal', s0: dentro(e - negra * 2 + .2) });
    for (let i = 0; i < 3; i++) {
      const a = negra * (2 + i * 2);
      segs.push({ fuente, a, b: i === 2 ? plan.duracion : a + negra * 2, modo: 'lento', s0: dentro(e - .7), vel: .55 - i * .1, zoom: 1.08 + i * .22, foco: focoCara(e), etiqueta: `REPLAY x${i + 1}`, bn: i === 2 });
      cortes.push({ t: a, tipo: i === 2 ? 'boom' : 'rayon' });
    }
    letreros.push({ a: negra * 6, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'drama') {
    /* dun dun DUN: tres zooms de golpe al mismo cuadro, y luego en cámara lenta */
    const f = focoCara(e);
    segs.push({ fuente, a: 0, b: negra * 2, modo: 'normal', s0: dentro(e - negra * 2 + .1) });
    [[1, 1.35], [1.35, 1.8], [1.8, 2.4]].forEach(([za, zb], i) => {
      segs.push({ fuente, a: negra * (2 + i), b: negra * (3 + i), modo: 'congelar', s0: dentro(e + .1), zoomA: za, zoomB: zb, foco: f, bn: i === 2, sacude: i === 2 });
      cortes.push({ t: negra * (2 + i), tipo: 'boom' });
    });
    segs.push({ fuente, a: negra * 5, b: plan.duracion, modo: 'lento', s0: dentro(e - .4), vel: .4, zoom: 1.2, foco: f });
    silencios.push([negra * 2, negra * 5]);
    letreros.push({ a: negra * 2, b: negra * 5, texto: { texto: 'DUN DUN DUN', ingles: '' }, por: 'golpes' }, { a: negra * 5, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'glitch') {
    /* cortes de medio tiempo con la imagen rota en cada golpe */
    let t = 0, i = 0;
    while (t < plan.duracion) { const largo = negra * (i % 3 === 2 ? 1 : .5);
      segs.push({ fuente, a: t, b: Math.min(plan.duracion, t + largo), modo: 'normal', s0: dentro(e - 3 + (i % 5) * .5), glitch: true, zoom: 1 + (i % 2) * .12 });
      if (i % 2 === 0) cortes.push({ t, tipo: uno(['pop', 'rayon']) }); t += largo; i++; }
    letreros.push({ a: negra * 2, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'anime') {
    /* (Carlos, 17 dic: «más clips, efectos») el momento se congela con líneas de velocidad de manga y zoom a la cara */
    const f = focoCara(e) || det || { x: .5, y: .45, r: .15 };
    segs.push({ fuente, a: 0, b: negra * 3, modo: 'normal', s0: dentro(e - negra * 3 + .15) });
    segs.push({ fuente, a: negra * 3, b: negra * 5.5, modo: 'congelar', s0: dentro(e + .1), zoomA: 1.15, zoomB: 1.9, foco: f, sacude: true });
    segs.push({ fuente, a: negra * 5.5, b: plan.duracion, modo: 'lento', s0: dentro(e - .3), vel: .45, zoom: 1.2, foco: f });
    cortes.push({ t: negra * 3, tipo: 'boom' }, { t: negra * 5.5, tipo: 'whoosh' }); silencios.push([negra * 3, negra * 3.5]);
    capas.push({ tipo: 'lineas', a: negra * 3, b: negra * 5.5, punto: f });
    letreros.push({ a: negra * 3, b: negra * 5.5, texto: uno([{ texto: '¿¡NANI?!', ingles: 'what?!' }, { texto: 'OMAE WA MOU…', ingles: 'you are already…' }, { texto: 'MODO SERIO', ingles: 'serious mode' }, { texto: 'PODER AL MÁXIMO', ingles: 'full power' }]), por: 'golpes' },
      { a: negra * 5.5, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'bass') {
    /* «BASS BOOSTED»: cada golpe de la música avienta la imagen hacia ti y la sacude, todo frito */
    segs.push({ fuente, a: 0, b: negra * 4, modo: 'normal', s0: dentro(e - negra * 4 + .2), bass: true });
    segs.push({ fuente, a: negra * 4, b: plan.duracion, modo: 'lento', s0: dentro(e - .5), vel: .5, zoom: 1.15, foco: focoCara(e), bass: true });
    for (let k = 1; k * negra < plan.duracion - .1; k++) cortes.push({ t: k * negra, tipo: k % 4 === 0 ? 'boom' : 'golpe' });
    letreros.push({ a: 0, b: negra * 4, texto: { texto: 'BASS BOOSTED', ingles: '' }, chico: true }, { a: negra * 4, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'rebobina') {
    /* se ve, se rebobina como casete y se vuelve a ver en cámara lenta */
    const f = focoCara(e);
    segs.push({ fuente, a: 0, b: negra * 3, modo: 'normal', s0: dentro(e - negra * 3 + .4) });
    segs.push({ fuente, a: negra * 3, b: negra * 4.5, modo: 'atras', s0: dentro(e + .4), vel: 2.2, etiqueta: 'REBOBINANDO', glitch: true });
    segs.push({ fuente, a: negra * 4.5, b: plan.duracion, modo: 'lento', s0: dentro(e - .9), vel: .4, zoom: 1.2, foco: f, etiqueta: 'OTRA VEZ' });
    cortes.push({ t: negra * 3, tipo: 'rayon' }, { t: negra * 4.5, tipo: 'boom' });
    letreros.push({ a: negra * 4.5, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else if (plantilla === 'pantalla') {
    const ps = cl(ev.t ?? pan.hasta - 3, pan.desde + .05, pan.hasta - .05);
    segs.push({ fuente: 'pan', a: 0, b: 4 * negra, modo: 'normal', s0: cl(ps - 4 * negra + .2, pan.desde, pan.hasta), pip, kb: 1.06 });
    segs.push({ fuente: 'pan', a: 4 * negra, b: plan.duracion, modo: 'lento', s0: cl(ps - .3, pan.desde, pan.hasta), vel: .5, zoom: 1.22, pip, sacude: true });
    cortes.push({ t: 4 * negra, tipo: 'golpe' }, { t: 4 * negra, tipo: 'whoosh' });
    letreros.push({ a: 0, b: plan.duracion, texto: grande || meme(ev.tipo), por: 'golpes' });
  } else {
    let t = 0, i = 0; const ventana = Math.min(12, R.hasta - R.desde - 1);
    while (t < plan.duracion) {
      const f = fuente, r = R;
      const s0 = cl(r.hasta - ventana * azar() - 2, r.desde, r.hasta - 1), largo = negra * (i === 0 ? 4 : 2);
      segs.push({ fuente: f, a: t, b: Math.min(plan.duracion, t + largo), modo: azar() < .4 ? 'rampa' : 'normal', s: s0 + 1, s0, golpe: t + largo * .5, zoom: 1 + azar() * .15 });
      if (t > 0) cortes.push({ t, tipo: uno(['whoosh', 'pop', 'rayon', 'golpe']) });
      t += largo; i++;
    }
    letreros.push({ a: 0, b: plan.duracion, texto: grande || meme('cualquiera'), por: 'golpes' });
  }

  /* con la VTuber, la pantalla ya la trae suelta: el recuadro de abajo la repetiría. Carlos (17 dic): «no debería salir
     así, pero se ve cagado, haz que aleatoriamente pueda pasar»: 1 de cada 3 clips mezclados sale con las dos */
  const doble = pip && avatar && Math.random() < .33;
  if (pip && (!avatar || doble)) for (const s of segs) s.pip = true;
  /* los cuadros que hacen falta, ya listos para pintar */
  const img = {};
  for (const src of ['cam', 'pan']) {
    const usan = segs.filter((x) => x.fuente === src || (src === 'cam' && x.pip)); const r = src === 'cam' ? cam : pan;
    if (!usan.length || !r) continue;
    let a = Infinity, b = -Infinity; for (const s of usan) { const [x, y] = rangoFuente(s); a = Math.min(a, x); b = Math.max(b, y); }
    img[src] = await decodificar(r.rango(a - .2, b + .2));
  }
  const audio = await renderizar(plan, cortes, { silencios });
  const formato = uno(['horizontal', 'horizontal', 'horizontal', 'vertical', 'vertical', 'cuadrado']), [ancho, alto] = FORMATOS[formato];
  const epoca = plantilla === 'diabolico' ? uno(['ninguna', 'vhs', 'noir']) : plantilla === 'bass' ? 'frito' : plantilla === 'rebobina' ? 'vhs' : plantilla === 'anime' ? 'ninguna' : uno(EPOCAS);
  const accesorio = fuente === 'cam' && plantilla !== 'silla' && azar() < .4 ? { ...nuevoAccesorio(), a: plan.negra * (azar() < .5 ? 0 : 2) } : null;
  return { doble, subs, accesorio, cajaEn: (t) => vigia.cajaEn(t), plantilla, vista, formato, ancho, alto, epoca, ev, ia, plan, segs, cortes, letreros, capas, titulo, img, audio, estilo: estiloAzar(), duracion: plan.duracion,
    comentarios: ia?.comentarios?.length ? ia.comentarios : null, soltar() { soltar(img.cam); soltar(img.pan); } };
}

/* cuánto avanza lo grabado en cada modo: el «slow-mo de menos a más» va rápido hasta el golpe y luego se frena */
function fuenteEn(s, u) {
  if (s.modo === 'normal') return s.s0 + (u - s.a);
  if (s.modo === 'congelar') return s.s0;
  if (s.modo === 'lento') return s.s0 + (u - s.a) * (s.vel || .4);
  if (s.modo === 'atras') return s.s0 - (u - s.a) * (s.vel || 2);
  const x = u - s.golpe;
  if (x <= 0) return s.s + x * 1.6;
  const k = .48 / 2.2, xm = Math.min(x, 2.2);
  return s.s + (.6 * xm - k * xm * xm / 2) + Math.max(0, x - 2.2) * .12;
}
function rangoFuente(s) { const a = fuenteEn(s, s.a), b = fuenteEn(s, s.b); return [Math.min(a, b), Math.max(a, b)]; }
function cuadroEn(lista, t) {
  if (!lista?.length) return null; let lo = 0, hi = lista.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lista[m].t <= t) lo = m; else hi = m - 1; }
  return lista[lo].img;
}

/* dibuja un cuadro con zoom hacia un punto (0-1), sin dejar huecos */
function dibujarCuadro(g, img, x, y, w, h, zoom, foco, filtro) {
  const z = Math.max(1, zoom), iw = img.width, ih = img.height;
  /* el pedazo de la imagen con la forma del destino (vertical, cuadrado…), sin deformar */
  let sw = iw / z, sh = sw * h / w; if (sh > ih / z) { sh = ih / z; sw = sh * w / h; }
  let cx = .5, cy = .45;
  if (foco) { const k = cl((z - 1) / .7); cx = sw < iw * .8 ? foco.x : .5 + (foco.x - .5) * k; cy = .45 + (foco.y - .45) * k; }
  cx = cl(cx * iw, sw / 2, iw - sw / 2); cy = cl(cy * ih, sh / 2, ih - sh / 2);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (filtro) g.filter = filtro;
  g.drawImage(img, cx - sw / 2, cy - sh / 2, sw, sh, x, y, w, h);
  g.restore();
  return { sx: cx - sw / 2, sy: cy - sh / 2, sw, sh, iw, ih, x, y, w, h };
}
/* el filtro de cada época, para el cuadro */
const FILTRO_EPOCA = { insta2012: 'sepia(.35) saturate(1.45) contrast(1.08) brightness(1.06)', vhs: 'saturate(1.25) contrast(1.1) blur(.4px)', frito: 'saturate(3.2) contrast(1.9) brightness(1.08)', mlg: 'saturate(1.6) contrast(1.25)', vapor: 'hue-rotate(250deg) saturate(1.6) contrast(1.1)', noir: 'grayscale(1) contrast(1.45) brightness(.95)' };
function encima(g, clip, t, desdeGolpe, s) {
  const e = clip.epoca;
  if (e === 'insta2012') {
    g.save(); g.globalCompositeOperation = 'overlay'; g.fillStyle = 'rgba(255,170,80,.28)'; g.fillRect(0, 0, W, H); g.restore();
    g.strokeStyle = '#f4efe6'; g.lineWidth = 12; g.strokeRect(6, 6, W - 12, H - 12);
  } else if (e === 'vhs') {
    g.save(); g.globalAlpha = .25; g.globalCompositeOperation = 'lighter'; g.drawImage(g.canvas, 3, 0); g.restore();
    g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    const banda = ((t * 120) % (H + 60)) - 30; g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, banda, W, 18);
    g.save(); g.font = '700 18px Consolas, "Courier New", monospace'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 3;
    g.fillText('PLAY', 18, 32); g.fillText('DIC 16 2006', 18, H - 18); g.fillText(`0:${String(Math.floor(t)).padStart(2, '0')}`, W - 70, H - 18); g.restore();
  } else if (e === 'frito') {
    /* «deep fried»: se aplasta y se vuelve a estirar (cuadritos), naranja, y destellos */
    const ch = document.createElement('canvas'); ch.width = Math.max(1, W / 4 | 0); ch.height = Math.max(1, H / 4 | 0); const cg = ch.getContext('2d'); cg.drawImage(g.canvas, 0, 0, ch.width, ch.height);
    g.save(); g.globalAlpha = .45; g.imageSmoothingEnabled = false; g.drawImage(ch, 0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,120,40,.35)'; g.fillRect(0, 0, W, H); g.restore();
    for (const [x, y] of [[.42, .38], [.58, .38]]) { const r = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, 40); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.25, 'rgba(255,60,60,.6)'); r.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = r; g.fillRect(x * W - 40, y * H - 40, 80, 80); }
    for (const [k, x, y] of [['risa', .12, .2], ['fuego', .86, .78], ['cien', .84, .16]]) { const im = IMG[k]; if (im?.complete) g.drawImage(im, x * W - 26, y * H - 26, 52, 52); }
  } else if (e === 'mlg') {
    if (desdeGolpe < .25) for (let i = 0; i < 3; i++) { const x = W * (.2 + .6 * ((i * 0.37 + Math.floor(t * 4) * .13) % 1)), y = H * (.25 + .5 * ((i * .61 + Math.floor(t * 4) * .29) % 1));
      g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#000'; g.shadowBlur = 2;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(a * 6, b * 6); g.lineTo(a * 16, b * 16); g.stroke(); } g.restore(); }
    if (Math.floor(t / (clip.plan.negra * 2)) % 2 === 1) texto(g, uno(['WOW', 'OOOH', 'MLG', '360']), W * .78, H * .3, 34 + 10 * Math.exp(-desdeGolpe * 8), 'impacto', .9, '#7CFF4D');
  } else if (e === 'vapor') {
    g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,80,200,.25)'); gr.addColorStop(1, 'rgba(60,220,255,.25)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.strokeStyle = 'rgba(255,110,220,.55)'; g.lineWidth = 1.5; const hz = H * .78;
    for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(W / 2 + i * 12, hz); g.lineTo(W / 2 + i * W * .18, H); g.stroke(); }
    for (let k = 0; k < 6; k++) { const y = hz + (H - hz) * ((k / 6 + t * .4) % 1) ** 2; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.restore();
    texto(g, 'ａ ｅ ｓ ｔ ｈ ｅ ｔ ｉ ｃ', W / 2, H * .66, 22, 'grito', .85, '#ffb3ec');
  } else if (e === 'noir') {
    g.save(); g.globalAlpha = .1; for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < .5 ? '#000' : '#fff'; g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); } g.restore();
  }
}

/** Pinta el clip en el tiempo t (segundos desde que empezó). */
export function pintarClip(g, clip, t) {
  clip._t = t; W = clip.ancho || 640; H = clip.alto || 360;
  const s = clip.segs.find((x) => t >= x.a && t < x.b) || clip.segs.at(-1);
  const { negra, beats } = clip.plan;
  let desdeGolpe = 9; for (const b of beats) { const d = t - b; if (d >= 0 && d < desdeGolpe) desdeGolpe = d; }
  const corte = clip.cortes.find((c) => t >= c.t && t - c.t < .12);
  const u = cl((t - s.a) / Math.max(.1, s.b - s.a));
  let zoom = s.zoomA != null ? s.zoomA + (s.zoomB - s.zoomA) * suave(u) : (s.zoom || 1);
  if (s.modo !== 'congelar') zoom += Math.exp(-desdeGolpe * 9) * .06;
  if (s.modo === 'rampa') zoom += .12 * Math.exp(-Math.max(0, t - s.golpe) * 3) * (t >= s.golpe ? 1 : 0);
  if (s.kb) zoom *= 1 + (s.kb - 1) * u;
  if (s.bass) zoom += Math.exp(-desdeGolpe * 7) * .24;
  const img = cuadroEn(clip.img[s.fuente], fuenteEn(s, t));
  const filtro = s.rojo ? 'sepia(1) saturate(7) hue-rotate(-38deg) contrast(1.25) brightness(.9)' : s.bn ? 'grayscale(1) contrast(1.35)' : (FILTRO_EPOCA[clip.epoca] || null);
  g.save(); g.fillStyle = '#0d0b12'; g.fillRect(0, 0, W, H);
  let sx = 0, sy = 0; if (s.sacude || (corte && corte.tipo === 'boom') || (s.bass && desdeGolpe < .16)) { sx = (Math.random() - .5) * 14; sy = (Math.random() - .5) * 10; }
  g.translate(sx, sy);
  if (s.inset) {
    /* la pantallita de abajo a la derecha (la de «reaccionan») */
    fondoReaccion(g, t, clip);
    const w = W * .52, h = H * .52, x = W - w - 16, y = H - h - 16;
    g.fillStyle = '#000'; g.beginPath(); g.roundRect(x - 6, y - 6, w + 12, h + 12, 12); g.fill();
    if (img) { g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8); g.clip(); clip._map = dibujarCuadro(g, img, x, y, w, h, zoom, s.foco, filtro); g.restore(); }
  } else if (img) clip._map = dibujarCuadro(g, img, 0, 0, W, H, zoom, s.foco, filtro);
  g.restore();
  if (s.rojo) { g.fillStyle = 'rgba(150,0,0,.22)'; g.fillRect(0, 0, W, H); }
  if (s.pip && clip.img.cam) {
    const c = cuadroEn(clip.img.cam, fuenteEn(s, t)); if (c) { const w = 204, h = 115, x = 12, y = H - h - 12;
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); g.drawImage(c, x, y, w, h); g.restore();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, h, 12); g.stroke(); }
  }
  /* lo que te ponen en la cara (lentes, cuernos, láser…), siguiendo tu cara en ese instante */
  if (clip.accesorio && s.fuente === 'cam' && clip._map && t >= clip.accesorio.a) {
    const c = clip.cajaEn?.(fuenteEn(s, t)), m = clip._map;
    if (c) { const px = (v) => m.x + (v * m.iw - m.sx) / m.sw * m.w, py = (v) => m.y + (v * m.ih - m.sy) / m.sh * m.h;
      pintarAccesorio(g, clip.accesorio, { x: px(c.x), y: py(c.y), w: px(c.x + c.w) - px(c.x), h: py(c.y + c.h) - py(c.y) }, cl((t - clip.accesorio.a) / (clip.duracion - clip.accesorio.a)), t, W, H); }
  }
  encima(g, clip, t, desdeGolpe, s);
  /* viñeta y flash */
  const v = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .65); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, s.rojo ? 'rgba(60,0,0,.7)' : clip.epoca === 'insta2012' ? 'rgba(40,20,0,.7)' : 'rgba(0,0,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (corte) { g.fillStyle = `rgba(${s.rojo ? '255,40,40' : '255,255,255'},${(.5 * (1 - (t - corte.t) / .12)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  for (const c of clip.capas) if (c.tipo === 'reactores' || (t >= c.a && t < c.b)) capa(g, c, t, clip, s, zoom);
  if (s.cam) hudCam(g, t);
  if (s.glitch && desdeGolpe < .14) {
    /* la imagen «rota»: tiras corridas de lado y un tinte */
    for (let k = 0; k < 7; k++) { const y = Math.floor(Math.random() * H), h = 8 + Math.random() * 34, dx = (Math.random() - .5) * 60; g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h); }
    g.fillStyle = `rgba(${Math.random() < .5 ? '255,0,90' : '0,220,255'},.16)`; g.fillRect(0, 0, W, H);
  }
  if (s.etiqueta) { g.save(); g.font = '900 26px Impact, "Arial Black", sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.lineJoin = 'round'; g.textAlign = 'right';
    const pul = 1 + .25 * Math.exp(-(t - s.a) * 8); g.translate(W - 18, 38); g.scale(pul, pul); g.strokeText(s.etiqueta, 0, 0); g.fillText(s.etiqueta, 0, 0); g.restore(); }
  if (s.num) { g.save(); g.font = '900 20px Impact, "Arial Black", sans-serif'; g.fillStyle = '#FFD23F'; g.strokeStyle = '#000'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeText(`CLIP ${s.num}/5`, 16, 30); g.fillText(`CLIP ${s.num}/5`, 16, 30); g.restore(); }
  if (s.giro && t >= s.golpe && t - s.golpe < negra * 1.6) {
    const k = (t - s.golpe) / (negra * 1.6), esc = 1.6 - .6 * suave(cl(k * 4));
    if (!s.pal) s.pal = { izq: uno(['IZQUIERDA', '<<<', 'PA ALLÁ']), der: uno(['DERECHA', '>>>', 'PA ACÁ']), centro: uno(['Y AL CENTRO', 'FIRMES', 'DE FRENTE']) }[s.giro] || '';
    texto(g, s.pal, W / 2, H * .5, 64 * esc, 'grito', 1 - Math.max(0, k - .7) / .3);
  }
  /* el título (tipo YouTube) arriba, los primeros tiempos */
  if (clip.titulo && t < negra * 4) tituloYT(g, clip.titulo, t, negra);
  for (const l of clip.letreros) if (t >= l.a && t < l.b) letrero(g, l, t, clip);
  /* lo que dijiste en ese momento, siempre abajo (subtítulos en vivo) */
  const dicho = (typeof clip.subs?.dichoEn === 'function' ? clip.subs.dichoEn(fuenteEn(s, t)) : ''); if (dicho) subtituloClip(g, dicho);
  /* el crédito de la canción (las de la casa son Creative Commons: piden decir de quién son), al final y chiquito */
  if (clip.plan?.credito && t > clip.duracion - 2.6) credito(g, clip.plan.credito, cl((t - clip.duracion + 2.6) / .3) * cl((clip.duracion - t) / .3));
}
function credito(g, txt, a) {
  g.save(); g.globalAlpha = a; g.font = '600 12px "Segoe UI", Arial, sans-serif'; g.textBaseline = 'middle';
  /* arriba al centro (a la izquierda va «CLIP 3/5» y a la derecha «CAM»); en vertical, un renglón más abajo */
  const w = Math.min(W - 28, g.measureText(txt).width + 16), x = (W - w) / 2, y = W < 500 ? 54 : 12;
  g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x, y, w, 22, 6); g.fill();
  g.fillStyle = '#fff'; g.fillText(txt, x + 8, y + 11.5, w - 16); g.restore();
}
function subtituloClip(g, txt) {
  g.save(); g.font = '700 16px "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lineas = []; let ln = ''; for (const p of txt.split(' ')) { const x = ln ? ln + ' ' + p : p; if (g.measureText(x).width > W - 40 && ln) { lineas.push(ln); ln = p; } else ln = x; } if (ln) lineas.push(ln);
  lineas.slice(-2).forEach((l, i, a) => { const y = H - 16 - (a.length - 1 - i) * 22, w = g.measureText(l).width + 14;
    g.fillStyle = 'rgba(0,0,0,.66)'; g.fillRect(W / 2 - w / 2, y - 11, w, 22); g.fillStyle = '#fff'; g.fillText(l, W / 2, y + 1); });
  g.restore();
}

function tituloYT(g, ti, t, negra) {
  const a = cl(t / .25) * (1 - cl((t - negra * 3.5) / (negra * .5)));
  g.save(); g.globalAlpha = a; g.font = '800 21px "Segoe UI", Arial, sans-serif';
  const w = Math.min(W - 30, g.measureText(ti.texto).width + 26), alto = ti.ingles ? 54 : 36;
  g.fillStyle = 'rgba(0,0,0,.72)'; g.beginPath(); g.roundRect(14, 14, w, alto, 8); g.fill();
  g.fillStyle = '#ff2b2b'; g.beginPath(); g.roundRect(14, 14, 6, alto, 3); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(ti.texto, 30, 32, W - 60);
  if (ti.ingles) { g.font = 'italic 600 14px "Segoe UI", Arial, sans-serif'; g.fillStyle = '#d9d2f2'; g.fillText(ti.ingles, 30, 54, W - 60); }
  g.restore();
}

function fondoReaccion(g, t, clip) {
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2b1d3f'); gr.addColorStop(1, '#10131f'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  /* luces de estudio */
  for (let i = 0; i < 5; i++) { const x = (i + .5) * W / 5, a = .06 + .04 * Math.sin(t * 2 + i); const r = g.createRadialGradient(x, 0, 0, x, 0, 220); r.addColorStop(0, `rgba(255,220,160,${a})`); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(x - 220, 0, 440, 220); }
}

function capa(g, c, t, clip, s, zoom) {
  const { negra } = clip.plan;
  if (c.tipo === 'reactores') {
    /* dos «espectadores» viendo la pantallita; en el golpe se mueren de risa y llueven caritas */
    const ya = t >= c.estalla, k = (t - c.estalla);
    const caras = ya ? [IMG.carcajada, IMG.risa] : [IMG.ojos, IMG.ojos];
    [[110, 170, 120], [250, 140, 100]].forEach(([x, y, tam], i) => {
      const brinco = ya ? Math.abs(Math.sin((t * 2 * Math.PI) / negra + i)) * 14 : Math.sin(t * 3 + i) * 3;
      const im = caras[i]; if (im?.complete) { g.save(); g.translate(x, y - brinco); g.rotate((ya ? .12 : .2) * (i ? -1 : 1) + (ya ? Math.sin(t * 9 + i) * .08 : 0)); g.drawImage(im, -tam / 2, -tam / 2, tam, tam); g.restore(); }
    });
    if (ya) for (let i = 0; i < 26; i++) {
      const sem = i * 97.13, x = (sem * 7.31) % W, vel = 60 + (sem % 90), y = H + 30 - ((k * vel + (sem % 140)) % (H + 80));
      const im = [IMG.risa, IMG.carcajada, IMG.llora, IMG.calavera, IMG.cien][i % 5]; const tam = 22 + (i % 4) * 8;
      if (im?.complete) g.drawImage(im, x - tam / 2, y, tam, tam);
    }
  } else if (c.tipo === 'lineas') {
    /* líneas de velocidad de manga: cuñas blancas que apuntan al punto y cambian en cada cuadro */
    const p = aPantalla(c.punto, zoom, s.foco), R = Math.hypot(W, H), hueco = Math.min(W, H) * .2, sem = Math.floor(t * 24);
    g.save(); g.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 70; i++) { const h = Math.sin((i + 1) * 12.9898 + sem * 78.233) * 43758.5453, a = (i / 70) * Math.PI * 2 + (h - Math.floor(h)) * .08, an = .006 + (h - Math.floor(h)) * .012, r0 = hueco * (1 + (h - Math.floor(h)) * 1.4);
      g.beginPath(); g.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); g.lineTo(p.x + Math.cos(a - an) * R, p.y + Math.sin(a - an) * R); g.lineTo(p.x + Math.cos(a + an) * R, p.y + Math.sin(a + an) * R); g.closePath(); g.fill(); }
    g.restore();
  } else if (c.tipo === '666') {
    const k = t - c.a, pul = 1 + .15 * Math.exp(-((k % negra) * 8));
    texto(g, '666', W * .5, H * .5, 120 * pul, 'grito', .35 + .3 * Math.sin(k * 7) ** 2, '#ff1a1a');
  } else if (c.tipo === 'cabra' || c.tipo === 'circulo') {
    /* dónde quedó el punto con el zoom actual */
    const p = aPantalla(c.punto, zoom, s.foco);
    const k = t - c.a, crece = suave(cl(k / (negra * .8)));
    g.save(); g.strokeStyle = '#ff1f1f'; g.lineWidth = 6; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.beginPath();
    const r = Math.max(26, (c.punto.r || .1) * W * zoom * .9);
    /* el circulito hecho a mano: un óvalo que casi cierra */
    g.ellipse(p.x, p.y, r * 1.15, r, -.2, .3, .3 + Math.PI * 2 * .97 * crece); g.stroke(); g.restore();
    if (c.tipo === 'cabra' && c.que && k > .4) { const y = cl(p.y - r - 22, 24, H - 24); texto(g, c.que.texto, cl(p.x, 80, W - 80), y, 20, 'impacto', 1, '#ff3030'); }
    if (c.tipo === 'cabra') {
      for (const [im, dx, dy, gira] of [[IMG.cabra, -1, 1, .4], [IMG.diablo, 1, -1, -.3]]) {
        if (!im?.complete) continue; const tam = 78, x = p.x + dx * (r + 70), y = p.y + dy * (r * .3 + 30);
        const ent = suave(cl((k - .15) / .3)); g.save(); g.translate(cl(x, 50, W - 50), cl(y, 50, H - 50)); g.rotate(gira); g.scale(ent, ent); g.drawImage(im, -tam / 2, -tam / 2, tam, tam); g.restore();
        flecha(g, cl(x, 50, W - 50) - dx * tam * .45, cl(y, 50, H - 50) - dy * tam * .2, p.x + dx * r * .9, p.y + dy * r * .4, ent);
      }
    } else {
      const im = IMG.ojos; if (im?.complete && crece > .9) g.drawImage(im, cl(p.x + r + 10, 10, W - 70), cl(p.y - r - 50, 10, H - 70), 56, 56);
      if (c.que) { const y = cl(p.y + r + 26, 30, H - 46); texto(g, c.que.texto, cl(p.x, 80, W - 80), y, 22, 'impacto', crece); if (c.que.ingles) texto(g, c.que.ingles, cl(p.x, 80, W - 80), y + 20, 13, 'caja', crece); }
    }
  }
}
function aPantalla(pt, zoom, foco) {
  const z = Math.max(1, zoom); let cx = .5, cy = .45;
  if (foco) { const k = cl((z - 1) / .7); cx = .5 + (foco.x - .5) * k; cy = .45 + (foco.y - .45) * k; }
  cx = cl(cx, .5 / z, 1 - .5 / z); cy = cl(cy, .5 / z, 1 - .5 / z);
  return { x: (pt.x - cx) * z * W + W / 2, y: (pt.y - cy) * z * H + H / 2 };
}
function flecha(g, x0, y0, x1, y1, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#ff1f1f'; g.fillStyle = '#ff1f1f'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const an = Math.atan2(y1 - y0, x1 - x0);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 16 * Math.cos(an - .45), y1 - 16 * Math.sin(an - .45)); g.lineTo(x1 - 16 * Math.cos(an + .45), y1 - 16 * Math.sin(an + .45)); g.fill(); g.restore();
}
function hudCam(g, t) {
  g.save(); g.font = '700 16px Consolas, "Courier New", monospace'; g.fillStyle = '#fff'; g.textAlign = 'right';
  g.fillText('CAM 1', W - 18, H - 18);
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ff2020'; g.beginPath(); g.arc(W - 86, H - 23, 6, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; const m = 14, l = 22;
  for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * l); g.lineTo(x, y); g.lineTo(x + dx * l, y); g.stroke(); }
  g.restore();
}

function letrero(g, l, t, clip) {
  const st = l.chico ? 'caja' : l.abajo ? 'subtitulo' : clip.estilo, m = l.texto;
  if (l.por === 'golpes') {
    const pal = m.texto.split(' '); const n = Math.max(1, Math.floor((t - l.a) / (clip.plan.negra / 2)) + 1);
    const vis = pal.slice(0, n).join(' '); const reciente = (t - l.a) % (clip.plan.negra / 2);
    bloque(g, vis, st, 1 + .12 * Math.exp(-reciente * 14), n >= pal.length ? m.ingles : '', m.texto, clip);
  } else bloque(g, m.texto, st, 1, m.ingles, m.texto, clip);
}
/* el texto grande y, debajo, su traducción al inglés en chiquito (Carlos: «siempre con una breve traducción») */
function bloque(g, txt, st, esc, ingles, completo, clip) {
  const may = (x) => (st === 'impacto' || st === 'grito' ? x.toUpperCase() : x);
  const tam = st === 'grito' ? 40 : st === 'caja' ? 26 : 32, tr = 17;
  const lineasTodo = partir(g, may(completo || txt), tam, W - 70, st), lineas = partir(g, may(txt), tam, W - 70, st);
  const abajo = st === 'subtitulo' || st === 'caja' || clip?.plantilla === 'reaccionan';
  const y0 = abajo ? H - 30 - (clip?.subs?.lista?.length ? 40 : 0) - (lineasTodo.length - 1) * tam * 1.15 - (ingles ? tr * 1.6 : 0) : 40 + (clip?.titulo && clip._t < clip.plan.negra * 4 ? 62 : 0);
  lineas.forEach((ln, i) => texto(g, ln, W / 2, y0 + i * tam * 1.15, tam * (i === lineas.length - 1 ? esc : 1), st, 1));
  if (ingles) {
    const y = y0 + (lineasTodo.length - 1) * tam * 1.15 + tam * .62 + tr * .9;
    g.save(); g.font = `italic 600 ${tr}px "Segoe UI", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = Math.min(W - 40, g.measureText(ingles).width + 18); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - tr * .75, w, tr * 1.5, 7); g.fill();
    g.fillStyle = '#e9e4ff'; g.fillText(ingles, W / 2, y + 1, W - 50); g.restore();
  }
}
function fuente(st, tam) { return st === 'impacto' || st === 'grito' ? `900 ${tam}px Impact, Haettenschweiler, "Arial Black", sans-serif` : `800 ${tam}px "Segoe UI", "Yu Gothic UI", "Malgun Gothic", Arial, sans-serif`; }
function partir(g, txt, tam, max, st) {
  g.font = fuente(st, tam); const out = []; let ln = '';
  for (const p of txt.split(' ')) { const prueba = ln ? ln + ' ' + p : p; if (g.measureText(prueba).width > max && ln) { out.push(ln); ln = p; } else ln = prueba; }
  if (ln) out.push(ln); return out.slice(0, 3);
}
export function texto(g, txt, x, y, tam, st, alfa, color) {
  if (alfa <= 0) return;
  g.save(); g.globalAlpha = cl(alfa); g.font = fuente(st, tam); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (st === 'caja') {
    const w = g.measureText(txt).width + 22, h = tam * 1.25; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 8); g.fill(); g.fillStyle = '#111'; g.fillText(txt, x, y + 1);
  } else {
    g.lineJoin = 'round'; g.lineWidth = Math.max(4, tam * .16); g.strokeStyle = '#000'; g.strokeText(txt, x, y);
    g.fillStyle = color || (st === 'subtitulo' ? '#FFE14D' : '#fff'); g.fillText(txt, x, y);
  }
  g.restore();
}
