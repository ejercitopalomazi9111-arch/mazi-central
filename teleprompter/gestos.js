/* APUNTADOR · GESTOS (Carlos, 10 dic, con su video de prueba: «flip de gorra… manos abiertas: que se altere la imagen
   de mi cara… en el rectángulo que hacen mis manos, un filtro tipo anime… si abro las manos, lo mismo pero como
   telaraña… si hago esto, fuego… un círculo mágico tipo anime… si saco músculo, música muy perra… si se ve mi
   espalda, cua cua cua y un sonido de funk»).

   analizarGestos() recorre el video UNA vez (5 cuadros por segundo, todo en el aparato) con dos modelos de MediaPipe:
     · manos (vr/modelos/hand_landmarker.task, el mismo de MAZI VR): 21 puntos por mano;
     · persona (el «selfie multiclass» de recolor/): dónde está la cara y cuánto de la imagen es persona.
   Con eso saca MOMENTOS { tipo, a, b } (segundos) que armar() convierte en efectos:
     marco    — las dos manos en «L» (pulgar e índice): dentro del rectángulo, filtro anime y un marco
     telarana — las dos manos abiertas: telaraña entre los dedos con filtro anime adentro (y la cara, si queda dentro)
     cara     — manos abiertas junto a la cara: la cara se transforma (anime + brillo)
     fuego    — una mano abierta sola: fuego en la palma
     circulo  — una mano en garra/apuntando sola: círculo mágico
     flex     — las dos manos arriba a los lados de la cabeza (sacando músculo): beat + temblor
     espalda  — se ve la persona pero no su cara (de espaldas): «cua cua cua» + funk
     like     — pulgar arriba: lluvia de 👍 + moneda
     paz      — dedos en V: chispas que siguen la mano + brillo
   y MOVIMIENTOS (Carlos, 10 dic: «mejor detección de movimiento y seguimiento»), de la velocidad de manos y cara:
     golpe    — una mano que se mueve muy rápido: líneas de velocidad + zoom + «swish»
     aplauso  — las dos manos que se juntan de golpe: onda expansiva + flash + impacto
     giro     — la cara desaparece (0.4 a 1.5 s, sin manos encima) y vuelve: giro + «swish»
   Si el audio está transcrito, lo que DICES manda: «fuego», «círculo», «anime», «telaraña», «música», «cua»,
   «funk» cerca del gesto escogen el efecto (planearGestos). La lista queda editable y se exporta para CapCut. */
import { leer as leerMano } from '../vr/gestos.js';
import { cargarCara } from './editor.js';

const MP = new URL('../presentaciones/vendor/mediapipe/', import.meta.url).href;
const MANO = new URL('../vr/modelos/hand_landmarker.task', import.meta.url).href;
export const TIPOS = { marco: 'Marco anime', telarana: 'Telaraña', cara: 'Cara anime', fuego: 'Fuego', circulo: 'Círculo mágico',
  flex: 'Músculo + beat', espalda: 'Espalda: cua cua + funk', like: 'Pulgar arriba', paz: 'Amor y paz',
  golpe: 'Golpe rápido', aplauso: 'Aplauso', giro: 'Giro' };
/* los que duran un instante (salen del movimiento, no de una pose) */
export const INSTANTES = ['golpe', 'aplauso', 'giro'];

let manos = null, manosCargando = null;
function cargarManos(){
  if(manos) return Promise.resolve(manos);
  if(manosCargando) return manosCargando;
  manosCargando = (async () => {
    const { HandLandmarker, FilesetResolver } = await import(MP + 'vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(MP + 'wasm');
    const op = (d) => ({ baseOptions: { modelAssetPath: MANO, delegate: d }, runningMode: 'IMAGE', numHands: 2,
      minHandDetectionConfidence: .45, minHandPresenceConfidence: .45, minTrackingConfidence: .45 });
    try{ manos = await HandLandmarker.createFromOptions(fs, op('GPU')); }catch{ manos = await HandLandmarker.createFromOptions(fs, op('CPU')); }
    return manos;
  })();
  manosCargando.catch(() => { manosCargando = null; });
  return manosCargando;
}

/* la forma de una mano (además de lo que ya lee MAZI VR): «L» = pulgar e índice estirados y los otros tres doblados */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function forma(l, asp){
  const p = leerMano(l, asp), s = p.s;
  const est = (pt, nu) => dist(l[pt], l[0]) > dist(l[nu], l[0]) + .55 * s;
  const ind = est(8, 5), med = est(12, 9), anu = est(16, 13), men = est(20, 17);
  const pulgar = dist(l[4], l[5]) > .62 * s && dist(l[4], l[0]) > dist(l[3], l[0]);
  const n = [ind, med, anu, men].filter(Boolean).length;
  const paz = ind && med && !anu && !men;
  /* pulgar arriba: los cuatro dedos doblados y la punta del pulgar bien por encima de los nudillos */
  const like = n === 0 && pulgar && l[4].y < l[3].y && l[4].y < l[5].y - .45 * s;
  return { palma: n === 4, ele: ind && pulgar && !anu && !men && !med, cerrada: n <= 1 && !(ind && pulgar) && !like, apunta: ind && !med && !anu && !men && !pulgar, paz, like };
}

/* recorre el video: regresa la PISTA (lo que vio cada 0.2 s) — sirve para pintar los efectos pegados a las manos */
export async function analizarGestos(blob, { paso = .2, alAvance, tiempos = null, conCara = true } = {}){
  const [lm, seg] = await Promise.all([cargarManos(), conCara ? cargarCara().catch(() => null) : null]);
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const url = URL.createObjectURL(blob); v.src = url;
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('No se pudo leer el video')); });
  let dur = v.duration; if(!isFinite(dur)){ v.currentTime = 1e9; await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 3000); }); dur = v.currentTime || 0; }
  const sw = v.videoWidth, sh = v.videoHeight, W = 384, H = Math.round(W * sh / sw);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  const cs = document.createElement('canvas'); cs.width = 192; cs.height = Math.round(192 * sh / sw); const gs = cs.getContext('2d');
  const pista = [];
  try{
    const lista = tiempos || Array.from({ length: Math.ceil(dur / paso) }, (_, i) => i * paso);
    for(let i = 0; i < lista.length; i++){ const t = lista[i];
      v.currentTime = t; await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 2500); });
      g.drawImage(v, 0, 0, W, H);
      const q = { t: +t.toFixed(2), m: [], cara: null, gente: 0 };
      try{ const r = lm.detect(c); for(const l of r.landmarks || []) q.m.push(l.map((p) => [+p.x.toFixed(4), +p.y.toFixed(4)])); }catch{}
      if(seg){ gs.drawImage(c, 0, 0, cs.width, cs.height);
        const r = seg.segment(cs);
        try{ const fondo = r.confidenceMasks?.[0]?.getAsFloat32Array(), cm = r.confidenceMasks?.[3], cf = cm?.getAsFloat32Array();
          if(fondo){ let n = 0; for(let i = 0; i < fondo.length; i += 3) if(fondo[i] < .5) n++; q.gente = +(n * 3 / fondo.length).toFixed(3); }
          if(cf){ const w = cm.width, h = cm.height; let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
            for(let y = 0; y < h; y += 2) for(let x = 0; x < w; x += 2) if(cf[y * w + x] > .5){ n++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
            if(n >= 12) q.cara = [+(x0 / w).toFixed(3), +(y0 / h).toFixed(3), +((x1 - x0 + 2) / w).toFixed(3), +((y1 - y0 + 2) / h).toFixed(3)]; }
        } finally { try{ r.close?.(); }catch{} }
      }
      pista.push(q); alAvance?.((i + 1) / lista.length);
    }
  } finally { URL.revokeObjectURL(url); }
  return { pista, asp: sw / sh, dur };
}

/* lo que dice cada cuadro de la pista */
function leerCuadro(q, asp){
  const fs = q.m.map((l) => forma(l.map(([x, y]) => ({ x, y })), asp));
  const cara = q.cara ? { x: q.cara[0], y: q.cara[1], w: q.cara[2], h: q.cara[3] } : null;
  const dos = q.m.length >= 2, mu = (l) => l[0], cx = cara ? cara.x + cara.w / 2 : .5;
  const r = { espalda: !cara && q.gente > .12 };
  if(dos){
    const [a, b] = q.m, [fa, fb] = fs;
    if(fa.ele && fb.ele) r.marco = true;
    else if(fa.palma && fb.palma){
      const lejos = Math.abs(mu(a)[0] - mu(b)[0]) * asp;
      const junto = cara && [a, b].every((l) => Math.abs(l[9][0] - cx) * asp < cara.w * asp * 2.2 && Math.abs(l[9][1] - (cara.y + cara.h / 2)) < cara.h * 2);
      if(junto && lejos < cara.w * asp * 4.5) r.cara = true; else r.telarana = true;
    }
    if(!r.marco && !r.telarana && !r.cara && (fa.like || fb.like)) r.like = true;
    else if(!r.marco && !r.telarana && !r.cara && (fa.paz || fb.paz)) r.paz = true;
    /* sacando músculo: las dos muñecas arriba (a la altura de la cara) y a los lados, lejos una de otra */
    if(cara && !r.marco && !r.telarana && !r.cara){
      const arriba = [a, b].every((l) => mu(l)[1] < cara.y + cara.h * 1.6 && Math.abs(mu(l)[0] - cx) > cara.w * 1.1);
      if(arriba && fa.cerrada && fb.cerrada && (mu(a)[0] - cx) * (mu(b)[0] - cx) < 0) r.flex = true;
    }
  } else if(q.m.length === 1){
    const [f] = fs, l = q.m[0];
    const lejosCara = !cara || Math.hypot((l[9][0] - cx) * asp, l[9][1] - (cara.y + cara.h / 2)) > cara.h * 1.4;
    if(f.like) r.like = true;
    else if(f.paz) r.paz = true;
    else if(f.palma && lejosCara) r.fuego = true;
    else if((f.apunta || f.ele) && lejosCara) r.circulo = true;
  }
  return r;
}

/* palabras que dijiste → efecto (lo que dices manda sobre lo que adivina el gesto) */
const DICHO = [[/fuego|flama|lumbre/, 'fuego'], [/circulo|magic|hechizo/, 'circulo'], [/anime|rectangulo|marco|cuadro/, 'marco'],
  [/telarana|arana/, 'telarana'], [/musica|musculo|mamad|perr/, 'flex'], [/cua|pato|espalda|funk/, 'espalda'], [/cara|rostro/, 'cara']];
const MANUALES = ['fuego', 'circulo', 'marco', 'telarana', 'cara', 'like', 'paz'];
/* lo dicho sólo cambia un gesto por otro que se le parece: una mano (fuego ↔ círculo) o dos palmas (telaraña ↔ cara) */
const GRUPOS = [['fuego', 'circulo'], ['telarana', 'cara']];
const MINIMO = { fuego: .8, circulo: .8, flex: 1, cara: .5, marco: .5, telarana: .6, like: .6, paz: .5 };

/* MOVIMIENTOS: velocidad de cada mano (emparejada con la más cercana del cuadro anterior) y de la cara.
   Unidades: «altos de imagen por segundo» (x se multiplica por el ancho/alto para que no cuente doble de lado). */
function movimientos(pista, asp){
  const out = [], ult = { golpe: -9, aplauso: -9, giro: -9 };
  const pon = (tipo, t, p, extra = {}) => { if(t - ult[tipo] < (tipo === 'golpe' ? 1.3 : 1.6)) return; ult[tipo] = t; out.push({ tipo, a: +t.toFixed(2), b: +(t + .6).toFixed(2), p, ...extra }); };
  for(let k = 1; k < pista.length; k++){
    const A = pista[k - 1], B = pista[k], dt = B.t - A.t || .2;
    /* aplauso: dos manos lejos → juntas */
    if(A.m.length >= 2 && B.m.length >= 2){
      const d = (q) => Math.hypot((q.m[0][9][0] - q.m[1][9][0]) * asp, q.m[0][9][1] - q.m[1][9][1]);
      if(d(A) > .22 && d(B) < .1) pon('aplauso', B.t, [(B.m[0][9][0] + B.m[1][9][0]) / 2, (B.m[0][9][1] + B.m[1][9][1]) / 2]);
    }
    /* golpe: la mano más rápida */
    for(const lb of B.m){
      if(!A.m.length) break;
      const la = A.m.reduce((x, y) => Math.abs(y[9][0] - lb[9][0]) + Math.abs(y[9][1] - lb[9][1]) < Math.abs(x[9][0] - lb[9][0]) + Math.abs(x[9][1] - lb[9][1]) ? y : x);
      const dx = (lb[9][0] - la[9][0]) * asp, dy = lb[9][1] - la[9][1], vel = Math.hypot(dx, dy) / dt;
      if(vel > 2.4 && Math.hypot(dx, dy) < .6) pon('golpe', A.t, [lb[9][0], lb[9][1]], { dir: [+(dx / Math.hypot(dx, dy)).toFixed(2), +(dy / Math.hypot(dx, dy)).toFixed(2)] });
    }
    /* giro: la cara se va y vuelve (dando la vuelta). (Carlos, 10 dic: «detecta giros sin que los haya»): antes bastaba
       con que la cara se perdiera UN cuadro (pasa con la luz o al moverte) o se moviera de lado rápido. Ahora tiene que
       desaparecer al menos 0.4 s y volver antes de 1.5 s, sin manos tapándola, y regresar más o menos al mismo lugar */
    if(A.cara && !B.cara){
      let j = k; while(j < pista.length && !pista[j].cara && pista[j].t - A.t < 1.5) j++;
      const C = pista[j], fuera = pista.slice(k, j), cx = (q) => q.cara[0] + q.cara[2] / 2;
      const manos = fuera.some((q) => q.m.length) || A.m.some((m) => Math.abs(m[9][0] - cx(A)) * asp < .25);
      if(C?.cara && C.t - A.t < 1.5 && C.t - A.t >= .4 && fuera.length >= 2 && !manos && Math.abs(cx(C) - cx(A)) * asp < .3)
        pon('giro', A.t, [cx(A), A.cara[1] + A.cara[3] / 2]);
    }
  }
  return out;
}
const sinAc = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* PISTA → MOMENTOS. Junta cuadros seguidos del mismo gesto (aguanta huecos de 0.4 s) y tira los de menos de 0.4 s.
   subs (opcional, con su tiempo) = lo que dijiste: si cerca de un gesto dijiste «fuego», ese gesto es fuego. */
export function planearGestos({ pista, asp }, subs = []){
  pista = pista.filter((q) => !q.f);   /* el plan sale de la pista pareja (cada 0.2 s); los cuadros finos son sólo para seguir */
  const marcas = pista.map((q) => ({ t: q.t, r: leerCuadro(q, asp) }));
  const out = [];
  for(const tipo of Object.keys(TIPOS)){
    if(INSTANTES.includes(tipo)) continue;
    let a = null, ult = null;
    for(const x of marcas){
      if(x.r[tipo]){ if(a == null) a = x.t; ult = x.t; }
      else if(a != null && x.t - ult > .4){ if(ult - a >= .35) out.push({ tipo, a, b: +(ult + .2).toFixed(2) }); a = null; }
    }
    if(a != null && ult - a >= .35) out.push({ tipo, a, b: +(ult + .2).toFixed(2) });
  }
  /* la espalda: se juntan los pedazos cercanos (el modelo a veces ve piel del cuello como cara) y sólo cuenta si duró */
  const esp = []; for(const x of out.filter((y) => y.tipo === 'espalda').sort((p, q) => p.a - q.a)){ const p = esp.at(-1); if(p && x.a - p.b < 3) p.b = x.b; else esp.push({ ...x }); }
  let m = out.filter((x) => x.tipo !== 'espalda').concat(esp.filter((x) => x.b - x.a >= 1.2)).sort((x, y) => x.a - y.a);
  /* lo dicho manda: busca en lo que dijiste 3 s antes o 1.5 s después del gesto */
  if(subs.length) m = m.map((x) => {
    const dicho = subs.filter((s) => s.b > x.a - 3 && s.a < x.b + 1.5).map((s) => sinAc(s.texto)).join(' ');
    const grupo = GRUPOS.find((gr) => gr.includes(x.tipo)); if(!grupo) return x;
    const hit = DICHO.find(([re, t]) => re.test(dicho) && grupo.includes(t));
    return hit && hit[1] !== x.tipo ? { ...x, tipo: hit[1], dicho: true } : x;
  });
  /* y si DIJISTE un efecto («…que aparezca un círculo mágico») y no hubo gesto claro, va donde esté tu mano en los
     3 s siguientes (lo dices y luego lo haces) */
  subs.forEach((s, k) => {
    /* con la frase de antes: «…un círculo mágico» + «tipo anime» sigue siendo círculo («anime» solo no crea marco) */
    const w = sinAc((subs[k - 1]?.texto || '') + ' ' + s.texto).replace(/anime/g, ''), hit = DICHO.find(([re, t]) => MANUALES.includes(t) && re.test(w)); if(!hit) return;
    const tipo = hit[1]; if(m.some((x) => x.tipo === tipo && x.b > s.a - 2 && x.a < s.b + 4)) return;
    const conMano = pista.filter((q) => q.t >= s.a && q.t <= s.b + 3 && q.m.length >= (tipo === 'marco' || tipo === 'telarana' ? 2 : 1));
    if(conMano.length >= 3) m.push({ tipo, a: conMano[0].t, b: +Math.min(conMano[0].t + 2.5, conMano.at(-1).t + .2).toFixed(2), dicho: true });
  });
  m.sort((x, y) => x.a - y.a);
  /* que no se encimen dos del mismo tipo */
  const fin = [];
  for(const x of m){ const p = fin.findLast((y) => y.tipo === x.tipo); if(p && x.a - p.b < 1.6){ p.b = Math.max(p.b, x.b); p.dicho = p.dicho || x.dicho; } else fin.push({ ...x }); }
  /* dos efectos de manos encimados: el que empieza después gana desde que empieza */
  const mano = fin.filter((x) => MANUALES.includes(x.tipo)).sort((x, y) => x.a - y.a);
  for(let i = 1; i < mano.length; i++) for(let j = 0; j < i; j++) if(mano[j].b > mano[i].a) mano[j].b = +mano[i].a.toFixed(2);
  /* los movimientos, salvo dentro de un efecto de manos (ahí mover las manos es parte del gesto) o de espaldas */
  for(const x of movimientos(pista, asp)) if(!fin.some((y) => (MANUALES.includes(y.tipo) || y.tipo === 'espalda' || y.tipo === 'flex') && x.a > y.a - .3 && x.a < y.b + .3)) fin.push(x);
  /* muy cortos no (salvo que lo hayas dicho), y la «espalda» no cuenta si en ese rato las manos hacían otro efecto */
  return fin.filter((x) => x.b - x.a >= .3).filter((x) => x.dicho || x.b - x.a >= (MINIMO[x.tipo] || 0))
    .filter((x) => x.tipo !== 'espalda' || !fin.some((y) => ['marco', 'telarana', 'cara'].includes(y.tipo) && y.a < x.b + .8 && y.b > x.a - .8))
    .sort((x, y) => x.a - y.a);
}

/* AFINAR: en los ratos con efecto de manos se mira 15 veces por segundo (en vez de 5) para que el efecto siga a la
   mano de cerca. Sólo agrega los cuadros que falten (se puede llamar otra vez si cambian los momentos). */
export async function afinarGestos(blob, gestos, { alAvance } = {}){
  const tiene = new Set(gestos.pista.map((q) => Math.round(q.t * 30)));
  const tiempos = [];
  for(const mo of gestos.momentos || []){
    if(!['marco', 'telarana', 'cara', 'fuego', 'circulo', 'flex', 'like', 'paz'].includes(mo.tipo)) continue;
    for(let t = Math.max(0, mo.a - .3); t < mo.b + .3; t += 1 / 15){ const k = Math.round(t * 30); if(!tiene.has(k)){ tiene.add(k); tiempos.push(+t.toFixed(3)); } }
  }
  if(!tiempos.length) return false;
  tiempos.sort((a, b) => a - b);
  const r = await analizarGestos(blob, { tiempos, alAvance, conCara: (gestos.momentos || []).some((mo) => mo.tipo === 'cara') });
  gestos.pista = gestos.pista.concat(r.pista.map((q) => ({ ...q, f: 1 }))).sort((a, b) => a.t - b.t);
  return true;
}

/* la mano (o manos) en el tiempo t, interpolada entre los cuadros de la pista */
export function manosEn(pista, t){
  if(!pista?.length) return { m: [], cara: null };
  let lo = 0, hi = pista.length - 1;
  while(hi - lo > 1){ const mid = (lo + hi) >> 1; if(pista[mid].t <= t) lo = mid; else hi = mid; }
  const A = pista[lo], B = pista[hi], f = B.t > A.t ? Math.max(0, Math.min(1, (t - A.t) / (B.t - A.t))) : 0;
  const cerca = f < .5 ? A : B, otro = f < .5 ? B : A;
  if(!cerca.m.length) return { m: otro.m.length && Math.abs(otro.t - t) < .25 ? otro.m : [], cara: cerca.cara || otro.cara };
  /* cada mano se empareja con la más cercana del otro cuadro (el modelo no siempre las da en el mismo orden);
     si en el otro cuadro esa mano no salió, se queda como está en vez de desaparecer */
  const ff = cerca === A ? f : 1 - f;
  const m = cerca.m.map((la) => { const lb = otro.m.reduce((best, l) => !best || Math.hypot(l[9][0] - la[9][0], l[9][1] - la[9][1]) < Math.hypot(best[9][0] - la[9][0], best[9][1] - la[9][1]) ? l : best, null);
    if(!lb || Math.hypot(lb[9][0] - la[9][0], lb[9][1] - la[9][1]) > .3) return la;
    return la.map((p, i) => [p[0] + (lb[i][0] - p[0]) * ff, p[1] + (lb[i][1] - p[1]) * ff]); });
  /* una mano que sólo está en el otro cuadro y ya casi llegamos a él, también cuenta */
  if(ff > .3) for(const lb of otro.m) if(!m.some((l) => Math.hypot(l[9][0] - lb[9][0], l[9][1] - lb[9][1]) < .3)) m.push(lb);
  return { m, cara: cerca.cara || otro.cara };
}

/* para CapCut: la lista de momentos con su hora, lo que hace Apuntador y lo que conviene retocar a mano */
const RETOQUE = { marco: 'Si quieres más anime: efecto «Anime» de CapCut dentro del recuadro.', telarana: 'Opcional: partículas o «Spider web» de CapCut.',
  cara: 'Para una cara 100 % anime: efecto de IA «Anime» de CapCut sólo en este tramo.', fuego: 'Opcional: sticker de fuego animado encima.',
  circulo: 'Opcional: sticker «magic circle».', flex: 'Cambia el beat por una canción con licencia si lo vas a subir.', espalda: '—', giro: '—',
  like: '—', paz: '—', golpe: '—', aplauso: '—' };
export function paraCapCut(momentos, subs = []){
  const h = (s) => { const m = Math.floor(s / 60), x = (s % 60).toFixed(1).padStart(4, '0'); return `${m}:${x}`; };
  const lin = ['APUNTADOR · lista para CapCut', '', 'Momento | Efecto (ya puesto por Apuntador) | Retoque a mano sugerido', ''];
  for(const x of momentos) lin.push(`${h(x.a)} – ${h(x.b)} | ${TIPOS[x.tipo] || x.tipo} | ${RETOQUE[x.tipo] || '—'}`);
  if(subs.length){ lin.push('', 'Lo que dices (también va como .srt):'); for(const s of subs) lin.push(`${h(s.a)}  ${s.texto}`); }
  return lin.join('\n');
}
