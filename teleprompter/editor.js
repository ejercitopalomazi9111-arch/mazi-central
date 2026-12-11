/* APUNTADOR · LA EDICIÓN AUTOMÁTICA (Carlos, 10 dic: «que agilice la edición con cuadritos flotantes, efectos,
   seguimiento de la cara dinámico al hablar, efectos de sonido automáticamente al detectar movimientos bruscos y según el
   guion… que siempre evite poner cosas sobre la cara… subtítulos al ritmo de mi voz y fácilmente editables»).

   Cómo funciona (todo dentro del teléfono, nada sale a internet):
   · Al grabar se guarda el video LIMPIO y una línea de tiempo: en qué milisegundo ibas en cada palabra del guion
     (el apuntador avanza con tu voz, así que eso es tu ritmo).
   · planear() convierte esa línea en SUBTÍTULOS (frases de hasta 4 palabras, con su inicio y fin) y en EVENTOS:
     las marcas del guion ([caja: …] [sonido: …] [emoji: …] [zoom]), el *énfasis* (acercamiento + «pop»), los precios
     ($2,000 → cuadrito) y el cambio de parte (# → «whoosh»).
   · armar() reproduce las tomas en un lienzo vertical 9:16 y graba el resultado (tarda lo que dura el video):
       – sigue tu cara (MediaPipe «selfie multiclass», el modelo de recolor/, clase «piel de la cara») con un encuadre que
         se mueve suave, respira un poco mientras hablas y da un golpe de zoom en el énfasis;
       – un movimiento brusco en el video (diferencia entre cuadros) suelta un «whoosh»;
       – los sonidos se generan aquí mismo (Web Audio), no hay archivos de audio;
       – subtítulos, cuadritos, emojis y el logo se acomodan donde NO tapen la cara ni las zonas de Instagram
         (arriba 11 %, abajo 22 %, los botones a la derecha).
   · GESTOS (gestos.js + efectos.js): manos en «L» → marco anime; manos abiertas → telaraña o cara anime; una mano →
     fuego o círculo mágico; músculo → beat y temblor; de espaldas → «cua cua» y funk. El cuadro vertical se abre
     cuando el gesto no cabe. Lo que dices (transcrito por Matzi) escoge el efecto.
   · Quitar silencios: dos reproductores se turnan (uno ya espera en el siguiente pedazo): el corte es instantáneo y la
     imagen y el audio no se desfasan (antes se pausaba la grabadora y la imagen se adelantaba ~1 s).
   · Los subtítulos se pueden corregir a mano, exportar como .srt (CapCut, Premiere, o mandármelos para arreglarlos) y
     volver a importar; armar() se vuelve a correr con ellos. */
import { anime, telarana, marco, crearFuego, circulo, sonarEf, lineas, onda, crearChispas } from './efectos.js';
import { armarMp4 } from './mp4.js';
const MP = new URL('../presentaciones/vendor/mediapipe/', import.meta.url).href;
const MODELO = new URL('../recolor/vendor/selfie_multiclass_256x256.tflite', import.meta.url).href;
export const SONIDOS = ['pop', 'ding', 'whoosh', 'boom', 'click'];

/* ── la cara ── */
let seg = null, segCargando = null;
export function cargarCara(){
  if(seg) return Promise.resolve(seg);
  if(segCargando) return segCargando;
  segCargando = (async () => {
    const { ImageSegmenter, FilesetResolver } = await import(MP + 'vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(MP + 'wasm');
    const op = (d) => ({ baseOptions: { modelAssetPath: MODELO, delegate: d }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true });
    try{ seg = await ImageSegmenter.createFromOptions(fs, op('GPU')); }catch{ seg = await ImageSegmenter.createFromOptions(fs, op('CPU')); }
    return seg;
  })();
  segCargando.catch(() => { segCargando = null; });
  return segCargando;
}
/* una pasada del modelo: la caja de la cara (0 a 1, en coordenadas del video) y, si se pide, la silueta de la persona
   (alfa = 1 − «fondo») para desenfocar lo de atrás */
function verCuadro(lienzo, mascara){
  const r = seg.segment(lienzo); let cara = null, sil = null;
  try{
    const m = r.confidenceMasks?.[3];
    if(m){ const f = m.getAsFloat32Array(), w = m.width, h = m.height; let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
      for(let y = 0; y < h; y += 2) for(let x = 0; x < w; x += 2) if(f[y * w + x] > .5){ n++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
      if(n >= 10) cara = { x: x0 / w, y: y0 / h, w: (x1 - x0 + 2) / w, h: (y1 - y0 + 2) / h }; }
    const b = r.confidenceMasks?.[0];
    if(mascara && b){ const f = b.getAsFloat32Array(), d = new ImageData(b.width, b.height);
      let n = 0; for(let i = 0; i < f.length; i++){ const al = Math.max(0, Math.min(255, (1 - f[i]) * 320 - 40)); d.data[i * 4 + 3] = al; if(al > 128) n++; }
      /* si casi no ve a nadie (mala luz, sin persona) no se desenfoca nada: mejor sin efecto que todo borroso */
      sil = n > f.length * .03 ? d : 'nadie'; }
  } finally { try{ r.close?.(); }catch{} }
  return { cara, sil };
}

/* ── los sonidos (sintetizados) ── */
let ruidoBuf = null;
function sonar(ac, dst, tipo, vol = .2, en = 0){
  const t = ac.currentTime + .01 + en, g = ac.createGain(); g.connect(dst);
  const osc = (tp, f0, f1, dur, v) => { const o = ac.createOscillator(); o.type = tp; o.frequency.setValueAtTime(f0, t); if(f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .8);
    const gg = ac.createGain(); gg.gain.setValueAtTime(v, t); gg.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(gg).connect(g); o.start(t); o.stop(t + dur + .02); };
  const ruido = (dur) => { if(!ruidoBuf || ruidoBuf.sampleRate !== ac.sampleRate){ ruidoBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruidoBuf.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(); s.buffer = ruidoBuf; s.start(t); s.stop(t + dur); return s; };
  g.gain.value = 1;
  if(tipo === 'ding'){ osc('sine', 1318.5, 0, .9, vol); osc('sine', 1975.5, 0, .7, vol * .45); }
  else if(tipo === 'boom'){ osc('sine', 130, 42, .55, vol * 1.6); }
  else if(tipo === 'click'){ const s = ruido(.03), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; const gg = ac.createGain(); gg.gain.setValueAtTime(vol * 1.2, t); gg.gain.exponentialRampToValueAtTime(.001, t + .03); s.connect(hp).connect(gg).connect(g); }
  else if(tipo === 'whoosh'){ const s = ruido(.5), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(280, t); bp.frequency.exponentialRampToValueAtTime(3800, t + .38);
    const gg = ac.createGain(); gg.gain.setValueAtTime(.001, t); gg.gain.exponentialRampToValueAtTime(vol * 1.5, t + .14); gg.gain.exponentialRampToValueAtTime(.001, t + .46); s.connect(bp).connect(gg).connect(g); }
  else { osc('sine', 520, 1100, .13, vol); }   /* pop */
}

/* ── duración real de un video (los .webm de MediaRecorder dicen «Infinity» hasta que se recorren) ── */
export function duracion(blob){
  return new Promise((ok) => {
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
    const listo = (d) => { URL.revokeObjectURL(v.src); ok(Number.isFinite(d) ? d : 0); };
    v.onloadedmetadata = () => { if(Number.isFinite(v.duration) && v.duration > 0) return listo(v.duration);
      v.ontimeupdate = () => { v.ontimeupdate = null; listo(v.duration); }; v.currentTime = 1e9; };
    v.onerror = () => listo(0); setTimeout(() => listo(v.duration), 6000);
    v.src = URL.createObjectURL(blob);
  });
}

/* emojis que salen solos por palabra clave (máximo uno cada 5 s, y nunca encima de otro cuadrito) */
const CLAVE = [[/^(dinero|pesos|precio|precios|cuesta|cobro|barat|caro)/, '💰'], [/^(rapid|veloz|volando)/, '⚡'], [/^ideas?$/, '💡'],
  [/^(brutal|increible|fuego)/, '🔥'], [/^(telefono|celular)/, '📱'], [/^(computadora|compu|pc)$/, '💻'], [/^(pagina|paginas|web|sitio)$/, '🌐'],
  [/^(video|videos|reel|reels|camara)$/, '🎬'], [/^(dormir|cama|acostado|sueno)/, '😴'], [/^(escuela|estudiante|clase|tarea)/, '📚'],
  [/^(empresa|negocio)/, '🏢'], [/^(gratis|regalo)/, '🎁'], [/^(encanta|amo|feliz)$/, '❤️'], [/^(problema|error)/, '⚠️'], [/^(juego|jugar|gamer)/, '🎮'],
  [/^(musica|cancion)/, '🎵'], [/^(secreto)/, '🤫'], [/^(listo|logre|funciona)$/, '✅']];
const sinAcento = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');

/* ── el plan: subtítulos y eventos desde la línea de tiempo de cada toma ──
   clips: [{ tl: [[ms, p]…], dur }]; palabras: textos; enf: énfasis por palabra; frases: [[a, b]…]; secciones: [ini…];
   marcas: [{ i, tipo, val }]. Todo en segundos desde el inicio del video armado. */
export function planear({ clips, palabras, enf = [], frases, secciones = [], marcas = [] }){
  const subs = [], ev = []; let off = 0;
  for(const c of clips){
    const tl = c.tl && c.tl.length ? c.tl : [[0, 0]], fin = c.dur || (tl.at(-1)[0] / 1000 + 1);
    const cuando = (i) => { for(const [ms, p] of tl) if(p >= i) return ms / 1000; return null; };
    const p0 = tl[0][1], pMax = Math.max(...tl.map((x) => x[1]));
    /* una frase con una pausa en medio se parte en dos (si no, el subtítulo se queda mientras te callas) */
    const partes = [];
    for(const [a, b] of frases){ let ini = a;
      for(let i = a; i < b; i++){ const x = cuando(i), y = cuando(i + 1); if(x != null && y != null && y - x > .9 && i >= p0){ partes.push([ini, i]); ini = i + 1; } }
      partes.push([ini, b]); }
    for(const [a, b] of partes){
      if(b < p0 || a > pMax) continue;
      let ta = a <= p0 ? tl[0][0] / 1000 : cuando(a); if(ta == null) continue;
      let tb = cuando(b + 1); const n = b - a + 1;
      if(tb == null || tb > fin) tb = Math.min(fin, ta + n * .5 + .8);
      tb = Math.min(tb, ta + n * .65 + 1.4);
      { const ub = cuando(b); if(ub != null && ub >= ta) tb = Math.min(tb, ub + .8); }   /* se va poco después de su última palabra */
      if(tb - ta < .25) tb = ta + .25;
      subs.push({ a: +(off + ta).toFixed(2), b: +(off + Math.min(tb, fin)).toFixed(2), texto: palabras.slice(a, b + 1).join(' ').replace(/\s+/g, ' ').trim() });
    }
    if(off > 0) ev.push({ t: off, tipo: 'seccion' });   /* el corte entre tomas lleva «whoosh» */
    const en = (i) => { const t = i <= p0 ? null : cuando(i); return t == null || t > fin ? null : off + t; };
    for(const m of marcas){ if(m.i < p0 || m.i > pMax) continue; const t = m.i === p0 ? off + .3 : en(m.i); if(t != null) ev.push({ t, tipo: m.tipo, val: m.val || '' }); }
    for(let i = p0 + 1; i <= pMax; i++){
      const t = en(i); if(t == null) continue;
      if(enf[i] && !enf[i - 1]) ev.push({ t, tipo: 'enfasis' });
      const precio = /\$\s?\d[\d,.]*/.exec(palabras[i] || '');
      if(precio && !marcas.some((m) => m.tipo === 'caja' && Math.abs(m.i - i) <= 4)) ev.push({ t, tipo: 'caja', val: precio[0].replace(/[.,]$/, ''), auto: true });
      if(secciones.includes(i)) ev.push({ t: Math.max(off, t - .15), tipo: 'seccion' });
    }
    off += fin;
  }
  /* palabras clave → emoji, sin amontonarse con las marcas, precios ni otros emojis */
  const visuales = ev.filter((e) => e.tipo === 'caja' || e.tipo === 'emoji').map((e) => e.t);
  let off2 = 0, ultimo = -9;
  for(const c of clips){
    const tl = c.tl && c.tl.length ? c.tl : [[0, 0]], fin = c.dur || 0, p0 = tl[0][1];
    for(const [ms, pp] of tl){ if(pp <= p0 || ms / 1000 > fin) continue; const t = off2 + ms / 1000, w = sinAcento(palabras[pp] || '');
      const hit = CLAVE.find(([re]) => re.test(w)); if(!hit || t - ultimo < 5 || visuales.some((v) => Math.abs(v - t) < 2.5)) continue;
      ev.push({ t, tipo: 'emoji', val: hit[1], auto: true }); ultimo = t; }
    off2 += fin;
  }
  ev.sort((x, y) => x.t - y.t);
  return { subs, eventos: ev, total: off };
}

/* ── .srt ── */
const hms = (s) => { const ms = Math.round(s * 1000), z = (n, k = 2) => String(n).padStart(k, '0');
  return `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms / 60000) % 60)}:${z(Math.floor(ms / 1000) % 60)},${z(ms % 1000, 3)}`; };
export const aSRT = (subs) => subs.map((s, k) => `${k + 1}\n${hms(s.a)} --> ${hms(s.b)}\n${s.texto}\n`).join('\n');
export function deSRT(t){
  const seg = (x) => { const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(x); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : null; };
  return String(t).replace(/\r/g, '').split(/\n\s*\n/).map((b) => {
    const r = b.trim().split('\n'); const k = r.findIndex((x) => x.includes('-->')); if(k < 0) return null;
    const [x, y] = r[k].split('-->'), a = seg(x), bb = seg(y); if(a == null || bb == null) return null;
    return { a, b: bb, texto: r.slice(k + 1).join(' ').trim() };
  }).filter((s) => s && s.texto);
}

/* ── EL AUDIO de una toma: dónde hablas y qué silencios se pueden cortar ──
   Volumen cada 20 ms; el umbral sale de la propia toma (entre el ruido de fondo y tu voz), así sirve en un cuarto
   callado o en la calle. Silencio de más de 0.6 s → se corta dejando un respiro natural (0.18 s antes, 0.12 s después). */
export async function analizarAudio(blob){
  try{
    const ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100);
    const buf = await ac.decodeAudioData(await blob.arrayBuffer());
    const d = buf.getChannelData(0), tasa = buf.sampleRate, paso = Math.round(tasa * .02), n = Math.floor(d.length / paso), rms = new Float32Array(n);
    for(let k = 0; k < n; k++){ let e = 0; for(let i = k * paso; i < (k + 1) * paso; i++) e += d[i] * d[i]; rms[k] = Math.sqrt(e / paso); }
    const ord = [...rms].sort((a, b) => a - b), piso = ord[Math.floor(n * .1)] || 0, voz = ord[Math.floor(n * .9)] || 0;
    const umbral = Math.max(piso * 2.5, piso + (voz - piso) * .18, .004);
    const quietos = []; let ini = -1;
    for(let k = 0; k <= n; k++){ const q = k < n && rms[k] < umbral; if(q && ini < 0) ini = k; if(!q && ini >= 0){ quietos.push([ini * .02, k * .02]); ini = -1; } }
    const dur = n * .02, cortes = [], habla = []; let t = 0;
    for(const [a, b] of quietos){
      if(b - a >= .25){ if(a > t) habla.push([t, a]); t = b; }
      if(b - a >= .6){ const ca = a === 0 ? 0 : a + .18, cb = b >= dur - .02 ? dur + 1 : b - .12; if(cb - ca > .3) cortes.push([ca, cb]); }
    }
    if(t < dur) habla.push([t, dur]);
    return { cortes, habla, dur };
  }catch{ return { cortes: [], habla: [], dur: 0 }; }
}
/* Video SUBIDO (sin línea de tiempo del apuntador): reparte las palabras del guion en los tramos donde hablas,
   según lo largo de cada palabra. Da una línea de tiempo [[ms, palabra]] como la que se graba aquí. */
export function alinear(palabras, habla){
  if(!palabras.length || !habla.length) return [];
  const peso = palabras.map((w) => w.length + 2 + (/[.,;:?!…]$/.test(w) ? 4 : 0)), tot = peso.reduce((a, b) => a + b, 0);
  const largo = habla.reduce((s, [a, b]) => s + b - a, 0), tl = []; let acum = 0;
  const enTiempo = (x) => { let r = x * largo; for(const [a, b] of habla){ if(r <= b - a) return a + r; r -= b - a; } return habla.at(-1)[1]; };
  palabras.forEach((_, i) => { tl.push([Math.round(enTiempo(acum / tot) * 1000), i]); acum += peso[i]; });
  return tl;
}
/* Toma GRABADA sin seguir palabras (en el teléfono): de la línea del apuntador sólo se toma QUÉ palabras leíste
   (de la primera a la última) y se reparten donde de verdad hablas. Da otra línea [[ms, palabra]]. */
export function reajustar(tl, habla, palabras){
  const p0 = tl[0][1], pF = Math.min(palabras.length - 1, Math.max(...tl.map((x) => x[1])));
  if(pF <= p0 || !habla.length) return tl;
  return alinear(palabras.slice(p0, pF + 1), habla).map(([ms, i]) => [ms, i + p0]);
}
/* TRANSCRIPCIÓN → SUBTÍTULOS. trozos = [{ a, b, texto }] (lo que se dijo en cada pedazo del audio, de Matzi);
   cada palabra se acomoda dentro de los ratos en que de verdad hablas, y se arman frases de hasta 4 palabras
   (se corta antes si hay punto o una pausa). Regresa los subtítulos y la línea de tiempo por palabra. */
export function subsDeTexto(trozos, habla){
  const subs = [], todas = [];
  for(const tr of trozos){
    const pal = String(tr.texto || '').replace(/[{}"]|\\n/g, ' ').split(/\s+/).filter(Boolean); if(!pal.length) continue;
    const h = (habla || []).map(([a, b]) => [Math.max(a, tr.a), Math.min(b, tr.b)]).filter(([a, b]) => b - a > .05);
    const tl = alinear(pal, h.length ? h : [[tr.a, tr.b]]);
    pal.forEach((w, i) => todas.push({ w, t: tl[i][0] / 1000, fin: tr.b }));
  }
  for(let i = 0; i < todas.length;){
    let j = i; while(j + 1 < todas.length && j - i < 3 && !/[.?!…,;:]$/.test(todas[j].w) && todas[j + 1].t - todas[j].t < .9) j++;
    const a = todas[i].t, sig = todas[j + 1]?.t, b = Math.min(sig != null ? sig : a + 2, a + (j - i + 1) * .6 + .8, todas[j].fin);
    subs.push({ a: +a.toFixed(2), b: +Math.max(a + .3, b).toFixed(2), texto: todas.slice(i, j + 1).map((x) => x.w).join(' ') });
    i = j + 1;
  }
  return { subs, palabras: todas };
}
/* PALABRAS CON TIEMPO (de la nube: [{ w, a, b }]) → subtítulos de hasta 4 palabras; se corta en la puntuación o en una
   pausa, y cada subtítulo se va poco después de su última palabra (no se queda mientras te callas) */
export function subsDePalabras(pal){
  pal = pal.filter((x) => x.w && x.b >= x.a).sort((x, y) => x.a - y.a); const subs = [];
  for(let i = 0; i < pal.length;){
    let j = i; while(j + 1 < pal.length && j - i < 3 && !/[.?!…,;:]$/.test(pal[j].w) && pal[j + 1].a - pal[j].b < .5) j++;
    const a = pal[i].a, sig = pal[j + 1]?.a, b = Math.min(sig ?? Infinity, pal[j].b + .35);
    subs.push({ a: +a.toFixed(2), b: +Math.max(a + .3, b).toFixed(2), texto: pal.slice(i, j + 1).map((x) => x.w).join(' ') });
    i = j + 1;
  }
  return subs;
}
/* PORTADA: el cuadro del video que se está viendo + el título grande, en 1080 × 1920 (PNG) */
export async function portada(video, titulo){
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const vw = video.videoWidth || W, vh = video.videoHeight || H, e = Math.max(W / vw, H / vh);
  g.drawImage(video, (W - vw * e) / 2, (H - vh * e) / 2, vw * e, vh * e);
  const gr = g.createLinearGradient(0, H * .5, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, H * .5, W, H * .5);
  const t = String(titulo || '').trim().toUpperCase();
  if(t){ let fs = 120; g.font = `900 ${fs}px system-ui,-apple-system,"Segoe UI",sans-serif`;
    const ren = (f) => { g.font = `900 ${f}px system-ui,-apple-system,"Segoe UI",sans-serif`; const out = [[]]; let an = 0; const esp = g.measureText(' ').width;
      for(const w of t.split(/\s+/)){ const ww = g.measureText(w).width; if(an + ww > W * .86 && out.at(-1).length){ out.push([]); an = 0; } out.at(-1).push(w); an += ww + esp; } return out.map((r) => r.join(' ')); };
    let rr = ren(fs); while(rr.length > 3 && fs > 60){ fs -= 10; rr = ren(fs); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    rr.forEach((r, k) => { const y = H * .74 + (k - (rr.length - 1) / 2) * fs * 1.12; g.lineWidth = fs * .16; g.strokeStyle = '#000'; g.strokeText(r, W / 2, y); g.fillStyle = k === rr.length - 1 ? '#FFD60A' : '#fff'; g.fillText(r, W / 2, y); }); }
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

/* ── ARMAR: las tomas → un video 9:16 editado ──
   op: { subs, cara, sonidos, cajas, logo, silencios, voz, fondo, titulo, barra } (verdadero/falso),
       estilo ('clasico' | 'caja' | 'karaoke' | 'simple'), color ('natural' | 'vivo' | 'calido' | 'frio' | 'cine' | 'bn'),
       textoTitulo, musica (Blob o File), volMusica (0 a 1).
   clips: [{ blob, dur, cortes }] (cortes = silencios de analizarAudio, en segundos de la toma).
   El video se reproduce y se graba (tarda lo que duran las tomas); los silencios se brincan pausando la grabación. */
export const COLORES = { natural: '', vivo: 'saturate(1.28) contrast(1.06)', calido: 'sepia(.16) saturate(1.18) brightness(1.03)',
  frio: 'saturate(.92) brightness(1.04) contrast(1.04)', cine: 'contrast(1.14) saturate(.82) brightness(.97)', bn: 'grayscale(1) contrast(1.12)' };
const TINTES = { frio: 'rgba(70,130,255,.13)', calido: 'rgba(255,150,60,.08)', cine: 'rgba(0,120,140,.10)' };
const LETRA = 'system-ui,-apple-system,"Segoe UI",sans-serif';

export async function armar({ clips, subs = [], eventos = [], op = {}, logoImg = null, tipo = '', alAvance, alLienzo }){
  subs = subs || []; eventos = eventos || [];
  /* DOS reproductores que se turnan: mientras uno suena, el otro ya espera en el siguiente pedazo (corte instantáneo) */
  const nuevoV = () => { const x = document.createElement('video'); x.playsInline = true; x.setAttribute('playsinline', ''); x.preload = 'auto'; return x; };
  const P = [nuevoV(), nuevoV()]; let v = P[0];
  const urls = clips.map((x) => URL.createObjectURL(x.blob));
  const carga = (x, i) => x.dataset.i === String(i) ? Promise.resolve() : new Promise((ok, no) => { x.onloadeddata = () => { x.dataset.i = String(i); ok(); }; x.onerror = () => no(new Error('No se pudo leer la toma')); x.src = urls[i]; });
  const ir = (x, t) => Math.abs(x.currentTime - t) < .02 ? Promise.resolve() : new Promise((ok) => { x.addEventListener('seeked', ok, { once: true }); x.currentTime = t; setTimeout(ok, 4000); });
  await carga(v, 0);
  const sw = v.videoWidth || 1080, sh = v.videoHeight || 1920;
  const OW = Math.min(1080, sh >= sw ? sw : Math.round(sh * 9 / 16)) & ~1, OH = Math.round(OW * 16 / 9) & ~1;
  /* SIN PRISA (Carlos, 10 dic: «pierde muchos fps, se ve lento en relación al audio»): en tiempo real, si el aparato no
     alcanza a dibujar los efectos, se tiran cuadros. Con WebCodecs se arma CUADRO POR CUADRO (el video se reproduce
     más lento si hace falta) y el audio se arma aparte con tiempos exactos: sale a los cuadros del original y en
     sincronía, aunque tarde más. Si el aparato no tiene WebCodecs, se usa el modo de antes (tiempo real). */
  const vcfg = op.tiempoReal ? null : await configVideo(OW, OH);
  const lento = !!vcfg && await aacSirve();
  let ac = null, dst = null, an = null, onda = null, am = null, gm = null; const volM = Math.max(0, Math.min(1, op.volMusica ?? .35));
  if(!lento){
    ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
    dst = ac.createMediaStreamDestination(); const fuente = ac.createGain();
    for(const x of P) ac.createMediaElementSource(x).connect(fuente);
    an = ac.createAnalyser(); an.fftSize = 512; fuente.connect(an); onda = new Float32Array(512);
    cadenaVoz(ac, fuente, dst, op.voz);
    /* MÚSICA de fondo (un archivo tuyo): baja sola cuando hablas */
    if(op.musica){ am = new Audio(URL.createObjectURL(op.musica)); am.loop = true; am.crossOrigin = 'anonymous';
      gm = ac.createGain(); gm.gain.value = volM; ac.createMediaElementSource(am).connect(gm).connect(dst); }
  } else for(const x of P) x.muted = true;
  /* los sonidos: en tiempo real suenan ya; sin prisa se anotan con su tiempo de salida y se mezclan al final */
  const cola = []; let tSal = 0;
  const suena = (clase, ...a) => { if(lento) cola.push({ t: tSal, clase, a }); else if(clase === 'ef') sonarEf(ac, dst, ...a); else sonar(ac, dst, ...a); };
  const c = document.createElement('canvas'); c.width = OW; c.height = OH; const g = c.getContext('2d');
  alLienzo?.(c);
  const chico = document.createElement('canvas'); chico.width = 32; chico.height = 32; const gc = chico.getContext('2d', { willReadFrequently: true });
  const cc = document.createElement('canvas'); cc.width = 192; cc.height = Math.max(64, Math.round(192 * sh / sw)); const gcc = cc.getContext('2d');
  /* GESTOS (gestos.js): cada toma puede traer su pista de manos y sus momentos */
  const conGestos = !!op.gestos && clips.some((x) => x.gestos?.momentos?.length);
  const manosEn = conGestos ? (await import('./gestos.js')).manosEn : null;
  const fuego = crearFuego(), chispas = crearChispas(), yaSono = new Set(), recien = [], SALE = .25;
  /* el seguidor de manos (en coordenadas del video, 0 a 1, para que no se atrase cuando el encuadre se mueve) */
  let segM = [], segT = -9;
  function seguir(raw, t){
    const salto = Math.abs(t - segT) > .15, k = salto ? 1 : 1 - Math.exp(-Math.max(0, t - segT) / .06); segT = t;
    if(salto) segM = [];
    const usadas = new Set();
    for(const l of raw.slice().sort((a, b) => a[0][0] - b[0][0])){
      let mejor = -1, md = .25;
      segM.forEach((h, i) => { if(usadas.has(i)) return; const d = Math.hypot(h.l[9][0] - l[9][0], h.l[9][1] - l[9][1]); if(d < md){ md = d; mejor = i; } });
      if(mejor >= 0){ usadas.add(mejor); const h = segM[mejor]; h.l = h.l.map((p, i) => [p[0] + (l[i][0] - p[0]) * k, p[1] + (l[i][1] - p[1]) * k]); h.visto = t; }
      else { segM.push({ l: l.map((p) => p.slice()), visto: t }); usadas.add(segM.length - 1); }
    }
    segM = segM.filter((h) => t - h.visto < .5).sort((a, b) => b.visto - a.visto).slice(0, 2);
    return segM.map((h) => h.l).sort((a, b) => a[0][0] - b[0][0]);
  } let abrirW = 0, ultR = performance.now();
  let usaCara = !!op.cara, usaFondo = !!op.fondo;
  if(usaCara || usaFondo) try{ await cargarCara(); }catch{ usaCara = usaFondo = false; }
  /* para el fondo borroso: la silueta (chiquita) y una capa para recortar a la persona */
  const sil = document.createElement('canvas'), gs = sil.getContext('2d');
  const capa = usaFondo ? document.createElement('canvas') : null, gp = capa?.getContext('2d'); if(capa){ capa.width = OW; capa.height = OH; }
  let hayMascara = false;
  const filtro = COLORES[op.color] || '', tinte = TINTES[op.color];

  /* los silencios que se brincan, en tiempo del video completo; los efectos que caen en uno se pasan al final del corte */
  const cortes = []; { let off = 0; for(const cl of clips){ if(op.silencios) for(const [a, b] of cl.cortes || []) cortes.push([off + a, off + Math.min(b, cl.dur || b)]); off += cl.dur || 0; } }
  const enCorte = (t) => cortes.find(([a, b]) => t >= a && t < b);
  const salida = (t) => t - cortes.reduce((s2, [a, b]) => s2 + Math.max(0, Math.min(b, t) - a), 0);
  eventos = eventos.map((e) => { const k = enCorte(e.t); return k ? { ...e, t: k[1] + .02 } : e; }).sort((x, y) => x.t - y.t);

  let r = null; const partes = [];
  if(!lento){ const s = c.captureStream(30); dst.stream.getAudioTracks().forEach((t) => s.addTrack(t));
    r = new MediaRecorder(s, tipo ? { mimeType: tipo, videoBitsPerSecond: 8e6 } : undefined);
    r.ondataavailable = (e) => { if(e.data.size) partes.push(e.data); }; }
  /* sin prisa: el audio de cada toma (para el nivel de voz que mueve el encuadre y para la mezcla final) */
  const bufs = lento ? await Promise.all(clips.map((cl) => decodificar(cl.blob))) : [];
  const env = bufs.map((bf) => { if(!bf) return null; const d = bf.getChannelData(0), n = Math.floor(bf.sampleRate * .02), out = new Float32Array(Math.ceil(d.length / n));
    for(let k = 0; k < out.length; k++){ let e = 0; const a0 = k * n, a1 = Math.min(d.length, a0 + n); for(let i = a0; i < a1; i++) e += d[i] * d[i]; out[k] = Math.sqrt(e / Math.max(1, a1 - a0)); } return out; });
  const rmsEn = (i, t) => { const e = env[i]; return e ? e[Math.max(0, Math.min(e.length - 1, Math.floor(t / .02)))] || 0 : 0; };

  const asp = OW / OH; let bw = sw, bh = sw / asp; if(bh > sh){ bh = sh; bw = sh * asp; }
  let cara = null, ultCara = -1, camX = sw / 2, camY = sh / 2, zoom = usaCara ? 1.06 : 1, golpe = 0, habla = 0, nivel = 0, flash = 0;
  let prevPix = null, movProm = 4, ultMov = -9, ultSon = -9, k = 0, offset = 0, total = 0, capY = OH * .70, sonando = false;
  const vivos = []; let logoQ = null, tituloQ = null;
  /* ZOOM ALTERNO EN CORTES: donde se quitó un silencio, el encuadre cambia de cerca a normal (como los editores pro),
     así el brinco se ve a propósito. SUBTÍTULO que entra con rebote. CAJA de las manos para que el texto no las tape */
  let zCorte = 1, subAct = null, subT0 = 0, capMeta = OH * .70, capDesde = -9;
  const FS = Math.round(OW * .072);

  const choca = (a, b) => a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const zonaIG = { x: OW * .87, y: OH * .11, w: OW * .13, h: OH * .67 };
  function lugar(w, h, evitar){
    const cands = [[.06, .30], [.06, .48], [.06, .16], [.5 - w / OW / 2, .14], [.06, .60], [.5 - w / OW / 2, .58], [.81 - w / OW, .30], [.81 - w / OW, .48]];
    for(const [fx, fy] of cands){ const q = { x: fx * OW, y: fy * OH, w, h }; if(!evitar.some((e) => e && choca(q, e)) && !choca(q, zonaIG)) return q; }
    return { x: OW * .06, y: OH * .14, w, h };
  }
  function disparar(e, T){
    const sonido = (n) => { if(op.sonidos && T - ultSon > .35){ suena('s', n); ultSon = T; } };
    if(e.tipo === 'enfasis'){ if(usaCara) golpe = .1; sonido('pop'); }
    else if(e.tipo === 'zoom'){ golpe = .14; sonido('whoosh'); }
    else if(e.tipo === 'seccion'){ sonido('whoosh'); if(usaCara) golpe = .06; }
    else if(e.tipo === 'sonido'){ if(op.sonidos){ suena('s', SONIDOS.includes(e.val) ? e.val : 'pop'); ultSon = T; } }
    else if((e.tipo === 'caja' || e.tipo === 'emoji') && op.cajas && e.val){ vivos.push({ t0: T, tipo: e.tipo, val: String(e.val).slice(0, 60) }); sonido(e.tipo === 'caja' ? 'ding' : 'pop'); }
  }
  /* SUBTÍTULOS en 4 estilos; la palabra que va se marca (el tiempo de la frase se reparte entre sus palabras) */
  function pintarSub(sub, T){
    const est = op.estilo || 'clasico', may = est === 'karaoke';
    const pal = sub.texto.split(/\s+/).filter(Boolean).map((x) => may ? x.toUpperCase() : x);
    const act = Math.min(pal.length - 1, Math.floor((T - sub.a) / Math.max(.01, sub.b - sub.a) * pal.length));
    const fs = Math.round(FS * ({ caja: .88, karaoke: 1.08, simple: .82 }[est] || 1));
    g.save(); g.font = `${est === 'simple' ? 650 : est === 'karaoke' ? 900 : 800} ${fs}px ${LETRA}`; g.textBaseline = 'middle'; g.lineJoin = 'round';
    /* en karaoke la palabra que va crece: más espacio para que no se encime con la de junto */
    const esp = g.measureText(' ').width * (may ? 1.7 : 1), ren = [[]]; let ancho = 0;
    pal.forEach((t, i) => { const w = g.measureText(t).width; if(ancho + w > OW * .82 && ren.at(-1).length){ ren.push([]); ancho = 0; } ren.at(-1).push({ t, w, i }); ancho += w + esp; });
    ren.forEach((rr, j) => {
      const tot = rr.reduce((s2, x) => s2 + x.w, 0) + esp * (rr.length - 1); let x = (OW - tot) / 2; const y = capY + (j - (ren.length - 1) / 2) * fs * (est === 'caja' ? 1.45 : 1.2);
      if(est === 'caja'){ g.fillStyle = 'rgba(10,8,14,.78)'; g.beginPath(); g.roundRect(x - fs * .4, y - fs * .68, tot + fs * .8, fs * 1.36, fs * .3); g.fill(); }
      for(const p of rr){
        const es = p.i === act;
        if(est === 'simple'){ g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = fs * .3; g.fillStyle = '#fff'; g.fillText(p.t, x, y); g.shadowColor = 'transparent'; }
        else if(est === 'caja'){ if(es){ g.fillStyle = '#B44CFF'; g.beginPath(); g.roundRect(x - fs * .12, y - fs * .56, p.w + fs * .24, fs * 1.12, fs * .2); g.fill(); } g.fillStyle = '#fff'; g.fillText(p.t, x, y); }
        else { const e2 = es && est === 'karaoke' ? 1 + Math.min(.14, esp * .8 / p.w) : 1;   /* una palabra larga crece menos: no se pega a la de junto */ g.save(); g.translate(x + p.w / 2, y); g.scale(e2, e2);
          g.lineWidth = fs * .2; g.strokeStyle = '#000'; g.strokeText(p.t, -p.w / 2, 0); g.fillStyle = es ? (est === 'karaoke' ? '#7CFF6B' : '#FFD60A') : '#fff'; g.fillText(p.t, -p.w / 2, 0); g.restore(); }
        x += p.w + esp;
      }
    });
    g.restore();
  }

  let corriendo = true, T = 0, totalSal = 0;
  /* los pedazos que se quedan (sin los silencios), en orden: { i: toma, a, b } en segundos de la toma */
  const pedazos = [];
  clips.forEach((cl, i) => { let t = 0; const d = cl.dur || 0;
    for(const [a, b] of (op.silencios ? cl.cortes || [] : []).slice().sort((x, y) => x[0] - y[0])){ if(a > t + .05) pedazos.push({ i, a: t, b: Math.min(a, d) }); t = Math.max(t, b); }
    if(d - t > .05) pedazos.push({ i, a: t, b: d }); });
  const offs = clips.map((_, i) => clips.slice(0, i).reduce((s2, x) => s2 + (x.dur || 0), 0));
  const aplicar = () => lento || r.state === 'recording';
  let tMedia = 0;
  const tv = () => lento ? tMedia : v.currentTime;
  const cuadro = () => {
    if(v.readyState >= 2){
      T = offs[+v.dataset.i || 0] + tv(); tSal = salida(T);
      const grabar = aplicar();
      while(k < eventos.length && eventos[k].t <= T){ if(!enCorte(T)) disparar(eventos[k], T); k++; }
      gc.drawImage(v, 0, 0, 32, 32); const px = gc.getImageData(0, 0, 32, 32).data;
      if(prevPix){ let d = 0; for(let i = 0; i < px.length; i += 4) d += Math.abs(px[i] - prevPix[i]) + Math.abs(px[i + 1] - prevPix[i + 1]); d /= 2048;
        if(d > Math.max(14, movProm * 3.2) && T - ultMov > 2 && T > 1){ ultMov = T; if(op.sonidos && T - ultSon > .6 && grabar){ suena('s', 'whoosh', .16); ultSon = T; } if(usaCara) golpe = Math.max(golpe, .05); }
        movProm = movProm * .95 + d * .05; }
      prevPix = px;
      /* el modelo: 3 veces por segundo para la cara, 10 si hay que recortar el fondo */
      if((usaCara || usaFondo) && T - ultCara > (usaFondo ? .1 : .33)){ ultCara = T; gcc.drawImage(v, 0, 0, cc.width, cc.height);
        try{ const q = verCuadro(cc, usaFondo); if(q.cara) cara = q.cara; if(q.sil === 'nadie') hayMascara = false; else if(q.sil){ if(sil.width !== q.sil.width){ sil.width = q.sil.width; sil.height = q.sil.height; } gs.putImageData(q.sil, 0, 0); hayMascara = true; } }catch{} }
      if(lento) nivel = nivel * .9 + rmsEn(+v.dataset.i || 0, tv()) * .1;
      else { an.getFloatTimeDomainData(onda); let e2 = 0; for(const x of onda) e2 += x * x; nivel = nivel * .9 + Math.sqrt(e2 / onda.length) * .1; }
      habla += ((nivel > .02 ? .035 : 0) - habla) * .03; golpe *= .93;
      if(gm){ const quiere = nivel > .02 ? volM * .3 : volM; if(Math.abs(gm.gain.value - quiere) > .01) gm.gain.setTargetAtTime(quiere, ac.currentTime, .18); }
      /* los gestos de este instante: qué momentos están vivos y dónde están las manos (0 a 1, en el video) */
      const ci = +v.dataset.i || 0, gsC = conGestos ? clips[ci].gestos : null, tc = tv();
      /* cada efecto entra y sale suave (0.15 s de entrada, 0.25 s de salida) en vez de aparecer y cortarse de golpe */
      const vivosG = gsC ? (gsC.momentos || []).map((mo, j) => ({ ...mo, j })).filter((mo) => tc >= mo.a && tc < mo.b + SALE)
        .map((mo) => ({ ...mo, alfa: Math.min(1, (tc - mo.a) / .15, (mo.b + SALE - tc) / SALE) })) : [];
      const activosG = vivosG.filter((mo) => tc < mo.b);
      const mg0 = vivosG.length ? manosEn(gsC.pista, tc) : { m: [], cara: null };
      /* SEGUIMIENTO: las manos se suavizan y, si el modelo pierde una un momento, se queda donde iba (hasta 0.5 s):
         así el marco anime, la telaraña o el fuego no brincan ni se apagan a medio gesto */
      const mg = { m: seguir(mg0.m, T), cara: mg0.cara }; let cajaM = null;
      const ahoraR = lento ? T * 1000 : performance.now(), dtR = Math.max(0, Math.min(.1, (ahoraR - ultR) / 1000)); ultR = ahoraR;
      for(const mo of activosG){ const key = ci + '_' + mo.j; if(yaSono.has(key) || !grabar) continue; yaSono.add(key);
        const d = mo.b - mo.a;
        if(mo.tipo === 'marco'){ suena('s', 'click', .3); flash = Math.max(flash, .35); }
        else if(mo.tipo === 'fuego') suena('ef', 'fuego', d, .3);
        else if(mo.tipo === 'flex'){ suena('ef', 'beat', d + .8, .32); vivos.push({ t0: T, tipo: 'emoji', val: '💪' }); }
        else if(mo.tipo === 'espalda'){ suena('ef', 'cuac', 1, .3); suena('ef', 'funk', Math.max(1, d - 1), .3, 1.1); vivos.push({ t0: T, tipo: 'emoji', val: '🦆' }); }
        else if(mo.tipo === 'golpe' || mo.tipo === 'giro'){ suena('ef', 'swish', .6, .34); golpe = Math.max(golpe, mo.tipo === 'golpe' ? .12 : .08); }
        else if(mo.tipo === 'aplauso'){ suena('ef', 'impacto', 1, .32); flash = Math.max(flash, .55); golpe = Math.max(golpe, .1); }
        else if(mo.tipo === 'like'){ suena('ef', 'moneda', .6, .3); recien.push(mo); }
        else if(mo.tipo === 'paz'){ suena('ef', 'brillo', 1, .24); recien.push(mo); }
        else suena('ef', 'magia', 1, .22);
      }
      const z = (usaCara ? Math.max(1, zoom + habla + golpe) : 1 + golpe * .6) * zCorte;
      let ww = bw / z, wh = bh / z;
      /* VERTICAL QUE SE ABRE: si las manos no caben en el cuadro 9:16, el encuadre se abre para que se vea el gesto
         completo (arriba y abajo queda el mismo video, borroso) y luego se vuelve a cerrar */
      let quiere = 0, mx = null;
      if(activosG.some((mo) => !['espalda', 'cara', 'golpe', 'aplauso', 'giro'].includes(mo.tipo)) && mg.m.length){
        /* las manos y la cara: que se vean las dos cosas */
        const cq = mg.cara || (cara ? [cara.x, cara.y, cara.w, cara.h] : null);
        const xs = mg.m.flat().map((p) => p[0] * sw).concat(cq ? [cq[0] * sw, (cq[0] + cq[2]) * sw] : []);
        quiere = Math.min(sw, (Math.max(...xs) - Math.min(...xs)) * 1.3 + sw * .06); mx = (Math.max(...xs) + Math.min(...xs)) / 2; }
      abrirW += (quiere - abrirW) * (quiere > abrirW ? .16 : .06);
      if(abrirW > ww){ ww = Math.min(sw, abrirW); wh = ww / asp; }
      const lb = wh > sh + 1, srcH = lb ? sh : wh, dh = lb ? Math.min(OH, OW * sh / ww) : OH, dy = (OH - dh) / 2;
      const tx = mx != null && abrirW > bw / z ? mx : cara && usaCara ? (cara.x + cara.w / 2) * sw : sw / 2, ty = cara && usaCara ? (cara.y + cara.h / 2) * sh + srcH * .1 : sh / 2;
      camX += (tx - camX) * .07; camY += (ty - camY) * .07;
      const x0 = Math.max(0, Math.min(sw - ww, camX - ww / 2)), y0 = lb ? 0 : Math.max(0, Math.min(sh - wh, camY - wh / 2));
      const aX = (xn) => (xn * sw - x0) / ww * OW, aY = (yn) => (yn * sh - y0) / srcH * dh + dy;
      /* temblor con el beat (músculo) */
      const ap = activosG.find((mo) => mo.tipo === 'aplauso');
      const tiembla = activosG.some((mo) => mo.tipo === 'flex') ? OW * .012 * Math.max(0, Math.sin(T * Math.PI * 2 * 140 / 60))
        : ap && tc - ap.a < .35 ? OW * .014 * (1 - (tc - ap.a) / .35) * Math.sin(T * 90) : 0;
      /* la imagen: color, y si va, fondo borroso con la persona nítida encima */
      if(lb){
        g.filter = `${filtro} blur(${Math.round(OW * .03)}px) brightness(.65)`.trim(); const cw = sh * asp; g.drawImage(v, Math.max(0, camX - cw / 2), 0, Math.min(sw, cw), sh, 0, 0, OW, OH);
        g.filter = filtro || 'none'; g.drawImage(v, x0, 0, ww, sh, 0, dy, OW, dh); g.filter = 'none';
      } else if(usaFondo && hayMascara){
        g.filter = `${filtro} blur(${Math.round(OW * .022)}px)`.trim(); g.drawImage(v, x0, y0, ww, wh, -OW * .03, -OH * .03, OW * 1.06, OH * 1.06); g.filter = 'none';
        gp.globalCompositeOperation = 'source-over'; gp.clearRect(0, 0, OW, OH); gp.filter = filtro || 'none'; gp.drawImage(v, x0, y0, ww, wh, 0, 0, OW, OH);
        gp.globalCompositeOperation = 'destination-in'; gp.filter = `blur(${Math.max(1, Math.round(OW * .004))}px)`;
        const ex = sil.width / sw, ey = sil.height / sh; gp.drawImage(sil, x0 * ex, y0 * ey, ww * ex, wh * ey, 0, 0, OW, OH);
        gp.filter = 'none'; gp.globalCompositeOperation = 'source-over'; g.drawImage(capa, 0, 0);
      } else { if(filtro) g.filter = filtro; g.drawImage(v, x0, y0, ww, wh, -tiembla, -tiembla, OW + tiembla * 2, OH + tiembla * 2); g.filter = 'none'; }
      /* EFECTOS DE GESTOS, pegados a las manos */
      if(vivosG.length || conGestos){
        const M = mg.m.map((l) => l.map(([x, y]) => [aX(x), aY(y)]));
        const tam = (l) => Math.hypot(l[0][0] - l[9][0], l[0][1] - l[9][1]) || OW * .05;
        if(M.length && vivosG.some((mo) => ['marco', 'telarana', 'fuego', 'circulo', 'like', 'paz'].includes(mo.tipo))){ const xs = M.flat().map((p) => p[0]), ys = M.flat().map((p) => p[1]), m2 = OW * .08;
          cajaM = { x: Math.min(...xs) - m2, y: Math.min(...ys) - m2, w: Math.max(...xs) - Math.min(...xs) + m2 * 2, h: Math.max(...ys) - Math.min(...ys) + m2 * 2 }; }
        let hayFuego = null, escF = OW * .05;
        for(const mo of vivosG){ const vida = tc - mo.a; g.save(); g.globalAlpha = Math.max(0, mo.alfa);
          if(mo.tipo === 'telarana') telarana(g, M, vida, T);
          else if(mo.tipo === 'marco') marco(g, M, vida);
          else if(mo.tipo === 'fuego' && M.length && tc < mo.b){ const l = M.reduce((a, b) => tam(b) > tam(a) ? b : a); hayFuego = l[9]; escF = tam(l) * 1.6; }
          else if(mo.tipo === 'circulo' && M.length){ const l = M.reduce((a, b) => tam(b) > tam(a) ? b : a); circulo(g, l[9], tam(l) * 2.3, vida, T); }
          else if(mo.tipo === 'cara'){ const cq = mg.cara || (cara ? [cara.x, cara.y, cara.w, cara.h] : null);
            if(cq){ const fx = aX(cq[0]), fy = aY(cq[1]), fw = cq[2] * sw / ww * OW, fh = cq[3] * sh / srcH * dh, m2 = .25;
              anime(g, fx - fw * m2, fy - fh * m2, fw * (1 + 2 * m2), fh * (1 + 2 * m2), (c) => c.ellipse(fx + fw / 2, fy + fh / 2, fw * (.5 + m2), fh * (.5 + m2), 0, 0, 7));
              g.save(); g.globalAlpha = Math.min(1, vida * 3); g.strokeStyle = '#ffd6ff'; g.shadowColor = '#ff7cf0'; g.shadowBlur = fw * .2; g.lineWidth = Math.max(2, fw * .03);
              g.beginPath(); g.ellipse(fx + fw / 2, fy + fh / 2, fw * (.5 + m2), fh * (.5 + m2), 0, 0, 7); g.stroke(); g.restore(); } }
          g.restore();
        }
        fuego(g, hayFuego, escF, !!hayFuego && grabar, dtR);
        /* movimientos y poses nuevas: líneas de velocidad, onda, chispas y emojis que siguen la mano */
        const enLienzo = (p) => p ? [aX(p[0]), aY(p[1])] : [OW / 2, OH * .4];
        for(const mo of vivosG){ const vida = tc - mo.a;
          if(mo.tipo === 'golpe' || mo.tipo === 'giro'){ const [x, y] = enLienzo(mo.p); lineas(g, x, y, vida, mo.a); }
          else if(mo.tipo === 'aplauso') onda(g, enLienzo(mo.p), OW * .14, vida);
          else if(mo.tipo === 'paz' && M.length && grabar && Math.random() < dtR * 9){ const l = M[0]; chispas.emitir([(l[8][0] + l[12][0]) / 2, (l[8][1] + l[12][1]) / 2], 1, '', OW * .045); }
        }
        while(recien.length){ const mo = recien.shift(), l = M[0], p = l ? l[mo.tipo === 'like' ? 4 : 8] : enLienzo(null);
          chispas.emitir(p, mo.tipo === 'like' ? 6 : 4, mo.tipo === 'like' ? '👍' : '✌️', OW * .07); chispas.emitir(p, 8, '', OW * .045); }
        chispas.pintar(g, dtR);
      }
      if(tinte){ g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = tinte; g.fillRect(0, 0, OW, OH); g.restore(); }
      if(op.color === 'cine'){ const vg = g.createRadialGradient(OW / 2, OH / 2, OH * .3, OW / 2, OH / 2, OH * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, OW, OH); }
      if(flash > .02){ g.fillStyle = `rgba(255,255,255,${flash * .7})`; g.fillRect(0, 0, OW, OH); flash *= .82; }
      const fc = cara ? { x: aX(cara.x), y: aY(cara.y), w: cara.w * sw / ww * OW, h: cara.h * sh / srcH * dh } : null;
      const fe = fc ? { x: fc.x - fc.w * .4, y: fc.y - fc.h * .75, w: fc.w * 1.8, h: fc.h * 2.05 } : { x: OW * .25, y: OH * .2, w: OW * .5, h: OH * .3 };
      const sub = op.subs ? subs.find((x) => T >= x.a && T < x.b) : null;
      /* el lugar de los subtítulos: abajo (como siempre), un poco más abajo o arriba, donde no tapen la boca ni las manos.
         Se queda en su lugar al menos 1 s (antes, con la cara cerca de la cámara, brincaban de arriba a abajo) */
      const bocaQ = fc ? { x: fc.x, y: fc.y, w: fc.w, h: fc.h * 1.12 } : null;
      const tapa = (y) => { const q = { x: OW * .06, y: y - FS * 1.3, w: OW * .88, h: FS * 2.6 }; return choca(q, bocaQ) || choca(q, cajaM); };
      if(T - capDesde > 1 || choca({ x: 0, y: capMeta - FS * 1.3, w: OW, h: FS * 2.6 }, cajaM)){
        const n = tapa(capMeta) || capMeta !== OH * .70 ? [OH * .70, OH * .79, OH * .22].find((y) => !tapa(y)) ?? capMeta : capMeta;
        if(n !== capMeta){ capMeta = n; capDesde = T; } }
      capY += (capMeta - capY) * .12;
      const rCap = { x: OW * .06, y: capY - FS * 1.3, w: OW * .88, h: FS * 2.6 };
      if(op.logo && logoImg?.naturalWidth){ const lw = OW * .28, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
        if(!logoQ || choca(logoQ, fe) || choca(logoQ, rCap)) logoQ = lugar(lw, lh, [fe, rCap]);
        g.save(); g.globalAlpha = .9; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = OW * .015; g.drawImage(logoImg, logoQ.x, logoQ.y, lw, lh); g.restore(); }
      /* TÍTULO gancho: los primeros 3 segundos, arriba y fuera de la cara */
      const ts = salida(T);
      if(op.titulo && op.textoTitulo && ts < 3.2){
        const t = Math.round(OW * .066); g.save(); g.font = `900 ${t}px ${LETRA}`;
        const txt = op.textoTitulo.toUpperCase().slice(0, 48), w = Math.min(OW * .86, g.measureText(txt).width + t * 1.2), h = t * 1.8;
        if(!tituloQ || choca(tituloQ, fe)) tituloQ = lugar(w, h, [fe, rCap, logoQ]);
        const dt = ts, esc = dt < .3 ? .7 + .3 * Math.sin(dt / .3 * Math.PI / 2) : 1, alfa = dt > 2.9 ? (3.2 - dt) / .3 : 1;
        g.globalAlpha = Math.max(0, alfa); g.translate(tituloQ.x + w / 2, tituloQ.y + h / 2); g.scale(esc, esc); g.rotate(-.025);
        g.fillStyle = '#FFD60A'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, t * .35); g.fill();
        g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, t * .05, w - t * .6); g.restore();
      }
      for(let i = vivos.length - 1; i >= 0; i--){
        const o = vivos[i], dt = T - o.t0; if(dt > 2.8 || dt < 0){ vivos.splice(i, 1); continue; }
        const esc = dt < .25 ? .6 + .4 * Math.sin(dt / .25 * Math.PI / 2) * 1.08 : 1, alfa = dt > 2.5 ? (2.8 - dt) / .3 : 1;
        const otros = [fe, rCap, logoQ, ts < 3.2 && op.titulo ? tituloQ : null, ...vivos.filter((x) => x !== o && x.w)];
        if(o.w && choca(o, fe)) Object.assign(o, lugar(o.w, o.h, otros));
        g.save(); g.globalAlpha = Math.max(0, alfa);
        if(o.tipo === 'emoji'){ const t = Math.round(OW * .16); if(!o.w){ o.w = o.h = t * 1.2; Object.assign(o, lugar(o.w, o.h, otros)); }
          g.font = `${t}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.translate(o.x + o.w / 2, o.y + o.h / 2); g.scale(esc, esc); g.rotate(Math.sin(dt * 6) * .06); g.fillText(o.val, 0, 0); }
        else { const t = Math.round(OW * .058); g.font = `800 ${t}px ${LETRA}`;
          if(!o.w){ o.w = Math.min(OW * .62, g.measureText(o.val).width + t * 1.3); o.h = t * 1.9; Object.assign(o, lugar(o.w, o.h, otros)); }
          g.translate(o.x + o.w / 2, o.y + o.h / 2); g.scale(esc, esc);
          g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = t * .5; g.shadowOffsetY = t * .15; g.fillStyle = '#fff';
          g.beginPath(); g.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, t * .45); g.fill(); g.shadowColor = 'transparent';
          g.fillStyle = '#B44CFF'; g.fillRect(-o.w / 2, -o.h / 2 + t * .45, t * .16, o.h - t * .9);
          g.fillStyle = '#141018'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.val, t * .06, t * .04, o.w - t * .8); }
        g.restore();
      }
      if(sub !== subAct){ subAct = sub; subT0 = T; }
      if(sub){ const ed = T - subT0, e = ed < .14 ? 1 - Math.pow(1 - ed / .14, 3) : 1, esc = .86 + .14 * e + (ed < .14 ? Math.sin(e * Math.PI) * .04 : 0);
        g.save(); g.globalAlpha = Math.min(1, .35 + e); g.translate(OW / 2, capY); g.scale(esc, esc); g.translate(-OW / 2, -capY); pintarSub(sub, T); g.restore(); }
      /* BARRA de avance arriba (Instagram tapa la de abajo) */
      if(op.barra && totalSal > 0){ g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, OW, OH * .006); g.fillStyle = '#B44CFF'; g.fillRect(0, 0, OW * Math.min(1, ts / totalSal), OH * .006); }
      if(op.depurar){ g.fillStyle = '#000'; g.fillRect(0, OH * .9, OW * .5, OH * .06); g.fillStyle = '#0f0'; g.font = `${OH * .045}px monospace`; g.fillText(T.toFixed(2), 10, OH * .945); }
      alAvance?.(ts, totalSal);
    }
  };
  const dibuja = () => { if(!corriendo) return; cuadro(); requestAnimationFrame(dibuja); };

  for(const cl of clips) total += cl.dur || 0;
  totalSal = salida(total);
  if(!pedazos.length) throw new Error('El video quedó vacío');
  if(lento) return await sinPrisa();
  dibuja();
  try{
    await carga(P[0], pedazos[0].i); await ir(P[0], pedazos[0].a);
    let sig = null;
    for(let j = 0; j < pedazos.length; j++){
      const pz = pedazos[j], x = P[j % 2], otro = P[(j + 1) % 2];
      if(sig) await sig;
      if(j && pedazos[j - 1].i !== pz.i){ flash = 1; prevPix = null; zCorte = 1; }
        else if(j) zCorte = zCorte > 1 ? 1 : 1.1;
      v = x; await x.play().catch(() => {});
      if(r.state === 'inactive'){ r.start(1000); am?.play().catch(() => {}); }
      /* mientras suena, el otro reproductor se adelanta al siguiente pedazo */
      const nx = pedazos[j + 1]; sig = nx ? (async () => { await carga(otro, nx.i); otro.pause(); await ir(otro, nx.a); })() : null;
      await new Promise((ok) => {
        const fin = pz.b - (nx && nx.i === pz.i ? 0 : .03);
        const ver = () => { if(x.ended || x.currentTime >= fin) return ok(); setTimeout(ver, Math.max(4, Math.min(60, (fin - x.currentTime) * 1000 - 8))); };
        x.onended = ok; ver();
      });
      x.pause();
    }
  } finally {
    corriendo = false; am?.pause();
  }
  if(r.state === 'inactive'){ r.start(); await new Promise((ok) => setTimeout(ok, 200)); }
  const listo = new Promise((ok) => { r.onstop = ok; }); r.stop(); await listo; try{ ac.close(); }catch{}
  return new Blob(partes, { type: r.mimeType || tipo || 'video/mp4' });

  /* ── SIN PRISA: cada cuadro del original se dibuja y se codifica con su tiempo exacto ── */
  async function sinPrisa(){
    const mV = []; let desc = null, fallo = null;
    const enc = new VideoEncoder({ output: (ch, md) => { const d = new Uint8Array(ch.byteLength); ch.copyTo(d); mV.push({ datos: d, t: ch.timestamp, clave: ch.type === 'key' });
      if(md?.decoderConfig?.description && !desc) desc = new Uint8Array(md.decoderConfig.description instanceof ArrayBuffer ? md.decoderConfig.description : md.decoderConfig.description.buffer.slice(0)); },
      error: (e) => { fallo = e; } });
    enc.configure(vcfg);
    let vel = .5, nCuadros = 0, base = 0, ultMT = null, sinBrinco = 0, paso = 1 / 30, modoPaso = false;
    const meter = async (x, pz, mt) => {
      v = x; tMedia = mt; cuadro();
      const fr = new VideoFrame(c, { timestamp: Math.round((base + Math.max(0, mt - pz.a)) * 1e6) });
      enc.encode(fr, { keyFrame: nCuadros % 60 === 0 }); fr.close(); nCuadros++;
    };
    const esperaCola = () => enc.encodeQueueSize <= 6 ? null : new Promise((ok) => { const h = () => { if(enc.encodeQueueSize <= 2){ enc.removeEventListener('dequeue', h); ok(); } }; enc.addEventListener('dequeue', h); });
    /* 1) reproduciendo (rápido): cada cuadro que se presenta se dibuja. Si el aparato se brinca cuadros aun lento,
       se pasa al modo 2 desde donde iba. Regresa hasta dónde llegó */
    const reproducir = (x, pz) => new Promise((ok, no) => {
      let hecho = false; ultMT = null;
      const fin = () => { if(!hecho){ hecho = true; x.pause(); ok(ultMT ?? pz.a - 1); } };
      const alCuadro = (_, md) => {
        if(hecho) return; if(fallo) return no(fallo);
        const mt = md.mediaTime;
        if(mt >= pz.b - .004 || x.ended) return fin();
        if(mt >= pz.a - .004 && (ultMT == null || mt > ultMT + .001)){
          if(ultMT != null) paso = Math.min(paso, Math.max(1 / 120, mt - ultMT));
          /* se brincó cuadros: lo que falta de este pedazo va cuadro por cuadro (no se pierde ninguno), y el siguiente
             pedazo se reproduce más lento; si ni así alcanza, todo lo demás va cuadro por cuadro */
          if(ultMT != null && mt - ultMT > paso * 1.6){ vel *= .7; sinBrinco = 0; if(vel < .25) modoPaso = true; return fin(); }
          else if(++sinBrinco > 120 && vel < 1){ vel = Math.min(1, vel * 1.08); x.playbackRate = vel; sinBrinco = 0; }
          ultMT = mt; meter(x, pz, mt);
          const w = esperaCola(); if(w){ x.pause(); w.then(() => { if(!hecho) x.play().catch(() => {}); }); }
        }
        x.requestVideoFrameCallback(alCuadro);
      };
      x.requestVideoFrameCallback(alCuadro); x.onended = fin;
      x.playbackRate = vel; x.play().catch(no);
    });
    /* 2) cuadro por cuadro (seguro): se pone el video en cada tiempo y se espera a que esté listo */
    /* pone el video en t y espera a que ESE cuadro ya se vea antes de dibujarlo. Si la app se va a segundo plano
       (o la pantalla deja de pintarse), el video se congela: entonces se espera y se vuelve a pedir el cuadro,
       en vez de dibujar el cuadro viejo (antes salían segundos con la imagen congelada) */
    let sinVer = 0;
    const visible = () => document.visibilityState === 'visible' ? null : new Promise((ok) => { const h = () => { if(document.visibilityState === 'visible'){ document.removeEventListener('visibilitychange', h); ok(); } }; document.addEventListener('visibilitychange', h); });
    const irVisto = async (x, t) => {
      for(let n = 0; ; n++){
        const w = visible(); if(w) await w;
        const visto = new Promise((ok) => { x.requestVideoFrameCallback(() => ok(true)); setTimeout(() => ok(false), 1500); });
        x.currentTime = t;
        if(await visto){ sinVer = 0; return; }
        /* sin cuadro nuevo: puede ser el mismo cuadro (paso corto) o que no se pinta; varias seguidas = congelado */
        if(document.visibilityState === 'visible' && ++sinVer < 4) return;
        if(n > 120) throw new Error('Deja la app abierta y a la vista mientras se arma el video');
      }
    };
    const pasos = async (x, pz, desde) => {
      x.pause();
      const p2 = Math.max(paso, 1 / 60);
      for(let t = desde < pz.a ? pz.a : desde + p2; t < pz.b - .004; t += p2){
        await irVisto(x, t); if(fallo) throw fallo;
        await meter(x, pz, t); const w = esperaCola(); if(w) await w;
      }
    };
    try{
      await carga(P[0], pedazos[0].i); await ir(P[0], pedazos[0].a);
      let sig = null;
      for(let j = 0; j < pedazos.length; j++){
        const pz = pedazos[j], x = P[j % 2], otro = P[(j + 1) % 2];
        if(sig) await sig;
        if(j && pedazos[j - 1].i !== pz.i){ flash = 1; prevPix = null; zCorte = 1; }
        else if(j) zCorte = zCorte > 1 ? 1 : 1.1;
        v = x;
        const nx = pedazos[j + 1]; sig = nx ? (async () => { await carga(otro, nx.i); otro.pause(); await ir(otro, nx.a); })() : null;
        let hasta = pz.a - 1;
        if(!modoPaso) hasta = await reproducir(x, pz);
        if(hasta < pz.b - paso) await pasos(x, pz, hasta);
        base += pz.b - pz.a;
      }
      await enc.flush();
    } finally { corriendo = false; try{ enc.close(); }catch{} }
    if(fallo) throw fallo;
    if(!mV.length || !desc) throw new Error('No salió ningún cuadro');
    alAvance?.(totalSal * .995, totalSal);
    const audio = await mezclar(base);
    { const ts = mV.map((m) => m.t).sort((p, q) => p - q), gaps = ts.slice(1).map((t, i) => t - ts[i]);
      armar.ultimo = { cuadros: mV.length, dur: base, vel, modoPaso, paso, huecos: gaps.filter((d) => d > paso * 1.5e6).length, maxHueco: Math.max(...gaps) / 1e3 }; }
    return armarMp4({ muestras: mV, desc, w: OW, h: OH }, audio);
  }
  /* la mezcla final del audio, fuera de tiempo real: voz (con su cadena), música que baja cuando hablas y los sonidos */
  async function mezclar(durSal){
    const tasa = 48000, oac = new OfflineAudioContext(2, Math.max(1, Math.ceil(durSal * tasa)), tasa);
    const voz = oac.createGain(); cadenaVoz(oac, voz, oac.destination, op.voz);
    let o = 0; const hablaSal = [];
    for(const pz of pedazos){ const bf = bufs[pz.i], d = pz.b - pz.a;
      if(bf){ const s2 = oac.createBufferSource(); s2.buffer = bf; const gg = oac.createGain();
        gg.gain.setValueAtTime(0, o); gg.gain.linearRampToValueAtTime(1, o + .004); gg.gain.setValueAtTime(1, Math.max(o + .004, o + d - .004)); gg.gain.linearRampToValueAtTime(0, o + d);
        s2.connect(gg).connect(voz); s2.start(o, pz.a, d); }
      for(const [ha, hb] of clips[pz.i].habla || []){ const a1 = Math.max(ha, pz.a), b1 = Math.min(hb, pz.b); if(b1 > a1) hablaSal.push([o + a1 - pz.a, o + b1 - pz.a]); }
      o += d; }
    if(op.musica){ try{ const mb = await oac.decodeAudioData(await op.musica.arrayBuffer()); const s2 = oac.createBufferSource(); s2.buffer = mb; s2.loop = true;
      const gg = oac.createGain(); gg.gain.setValueAtTime(volM, 0);
      for(const [ha, hb] of hablaSal){ gg.gain.setTargetAtTime(volM * .3, ha, .12); gg.gain.setTargetAtTime(volM, hb + .2, .3); }
      s2.connect(gg).connect(oac.destination); s2.start(0); }catch{} }
    for(const q of cola){ if(q.clase === 'ef'){ const [tp, du, vo, re] = q.a; sonarEf(oac, oac.destination, tp, du, vo, (re || 0) + q.t); } else { const [tp, vo] = q.a; sonar(oac, oac.destination, tp, vo, q.t); } }
    const ren = await oac.startRendering();
    const mA = []; let desc = null, fallo = null;
    const ae = new AudioEncoder({ output: (ch, md) => { const d = new Uint8Array(ch.byteLength); ch.copyTo(d); mA.push({ datos: d, t: ch.timestamp });
      if(md?.decoderConfig?.description && !desc) desc = new Uint8Array(md.decoderConfig.description instanceof ArrayBuffer ? md.decoderConfig.description : md.decoderConfig.description.buffer.slice(0)); }, error: (e) => { fallo = e; } });
    ae.configure({ codec: 'mp4a.40.2', sampleRate: tasa, numberOfChannels: 2, bitrate: 160000 });
    const L = ren.getChannelData(0), R = ren.getChannelData(1), N = 4800;
    for(let i = 0; i < ren.length; i += N){ const n = Math.min(N, ren.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n), 0); d.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: tasa, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / tasa * 1e6), data: d }); ae.encode(ad); ad.close(); }
    await ae.flush(); ae.close(); if(fallo) throw fallo;
    if(!desc) desc = Uint8Array.from([0x11, 0x90]);   /* AAC-LC, 48 kHz, estéreo */
    return { muestras: mA, desc, tasa, canales: 2 };
  }
}

/* MEJORAR VOZ: quita el retumbe grave, da presencia, empareja el volumen (compresor) y lo sube */
function cadenaVoz(ac, fuente, dst, si){
  if(!si){ fuente.connect(dst); return; }
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 85;
  const lo = ac.createBiquadFilter(); lo.type = 'peaking'; lo.frequency.value = 250; lo.gain.value = -2.5; lo.Q.value = 1;
  const pr = ac.createBiquadFilter(); pr.type = 'peaking'; pr.frequency.value = 3200; pr.gain.value = 3.5; pr.Q.value = .9;
  const ai = ac.createBiquadFilter(); ai.type = 'highshelf'; ai.frequency.value = 9000; ai.gain.value = 2;
  const co = ac.createDynamicsCompressor(); co.threshold.value = -26; co.ratio.value = 3.5; co.knee.value = 8; co.attack.value = .005; co.release.value = .2;
  const sube = ac.createGain(); sube.gain.value = 1.6;
  fuente.connect(hp).connect(lo).connect(pr).connect(ai).connect(co).connect(sube).connect(dst);
}
async function decodificar(blob){ try{ return await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer()); }catch{ return null; } }
/* ¿este aparato puede codificar H.264 de este tamaño y AAC? (WebCodecs) */
async function configVideo(w, h){
  if(!('VideoEncoder' in window) || !('requestVideoFrameCallback' in HTMLVideoElement.prototype)) return null;
  for(const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42002a']){
    const cfg = { codec, width: w, height: h, bitrate: w > 700 ? 6e6 : 4e6, framerate: 30, avc: { format: 'avc' } };
    try{ if((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; }catch{}
  }
  return null;
}
async function aacSirve(){
  if(!('AudioEncoder' in window)) return false;
  try{ return !!(await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 })).supported; }catch{ return false; }
}
