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
   · Los subtítulos se pueden corregir a mano, exportar como .srt (CapCut, Premiere, o mandármelos para arreglarlos) y
     volver a importar; armar() se vuelve a correr con ellos. */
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
/* la caja de la cara (0 a 1, en coordenadas del video), o null */
function buscarCara(lienzo){
  const r = seg.segment(lienzo);
  try{
    const m = r.confidenceMasks?.[3]; if(!m) return null;
    const f = m.getAsFloat32Array(), w = m.width, h = m.height; let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
    for(let y = 0; y < h; y += 2) for(let x = 0; x < w; x += 2) if(f[y * w + x] > .5){ n++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
    if(n < 10) return null;
    return { x: x0 / w, y: y0 / h, w: (x1 - x0 + 2) / w, h: (y1 - y0 + 2) / h };
  } finally { try{ r.close?.(); }catch{} }
}

/* ── los sonidos (sintetizados) ── */
let ruidoBuf = null;
function sonar(ac, dst, tipo, vol = .2){
  const t = ac.currentTime + .01, g = ac.createGain(); g.connect(dst);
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
    for(const [a, b] of frases){
      if(b < p0 || a > pMax) continue;
      let ta = a <= p0 ? 0 : cuando(a); if(ta == null) continue;
      let tb = cuando(b + 1); const n = b - a + 1;
      if(tb == null || tb > fin) tb = Math.min(fin, ta + n * .5 + .8);
      tb = Math.min(tb, ta + n * .65 + 1.4);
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

/* ── ARMAR: las tomas → un video 9:16 editado ──
   op: { subs, cara, sonidos, cajas, logo } (verdadero/falso); logoImg: <img> ya cargada. */
export async function armar({ clips, subs = [], eventos = [], op = {}, logoImg = null, tipo = '', alAvance }){
  const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', '');
  const ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
  const dst = ac.createMediaStreamDestination(), fuente = ac.createMediaElementSource(v); fuente.connect(dst);
  const an = ac.createAnalyser(); an.fftSize = 512; fuente.connect(an); const onda = new Float32Array(512);
  const carga = (blob) => new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('No se pudo leer la toma')); v.src = URL.createObjectURL(blob); });
  await carga(clips[0].blob);
  const sw = v.videoWidth || 1080, sh = v.videoHeight || 1920;
  /* salida vertical 9:16, sin agrandar de más (máx. 1080 × 1920) */
  const OW = Math.min(1080, sh >= sw ? sw : Math.round(sh * 9 / 16)) & ~1, OH = Math.round(OW * 16 / 9) & ~1;
  const c = document.createElement('canvas'); c.width = OW; c.height = OH; const g = c.getContext('2d');
  const chico = document.createElement('canvas'); chico.width = 32; chico.height = 32; const gc = chico.getContext('2d', { willReadFrequently: true });
  const cc = document.createElement('canvas'); cc.width = 192; cc.height = Math.max(64, Math.round(192 * sh / sw)); const gcc = cc.getContext('2d');
  let usaCara = !!op.cara;
  if(usaCara) try{ await cargarCara(); }catch{ usaCara = false; }
  const s = c.captureStream(30); dst.stream.getAudioTracks().forEach((t) => s.addTrack(t));
  const r = new MediaRecorder(s, tipo ? { mimeType: tipo, videoBitsPerSecond: 8e6 } : undefined), partes = [];
  r.ondataavailable = (e) => { if(e.data.size) partes.push(e.data); };

  /* estado de la «cámara» */
  const asp = OW / OH; let bw = sw, bh = sw / asp; if(bh > sh){ bh = sh; bw = sh * asp; }
  let cara = null, ultCara = -1, camX = sw / 2, camY = sh / 2, zoom = usaCara ? 1.06 : 1, golpe = 0, habla = 0, nivel = 0;
  let prevPix = null, movProm = 4, ultMov = -9, ultSon = -9, k = 0, offset = 0, total = 0, capY = OH * .70;
  const vivos = []; let logoQ = null;   /* cuadritos y emojis en pantalla: { t0, tipo, val, x, y, w, h } */
  const FS = Math.round(OW * .072);

  const choca = (a, b) => a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const zonaIG = { x: OW * .87, y: OH * .11, w: OW * .13, h: OH * .67 };
  function lugar(w, h, evitar){
    const cands = [[.06, .30], [.06, .48], [.06, .16], [.5 - w / OW / 2, .14], [.06, .60], [.5 - w / OW / 2, .58], [.81 - w / OW, .30]];
    for(const [fx, fy] of cands){ const q = { x: fx * OW, y: fy * OH, w, h }; if(!evitar.some((e) => e && choca(q, e)) && !choca(q, zonaIG)) return q; }
    return { x: OW * .06, y: OH * .14, w, h };
  }
  function disparar(e, T){
    const sonido = (n) => { if(op.sonidos && T - ultSon > .35){ sonar(ac, dst, n); ultSon = T; } };
    if(e.tipo === 'enfasis'){ if(usaCara) golpe = .1; sonido('pop'); }
    else if(e.tipo === 'zoom'){ golpe = .14; sonido('whoosh'); }
    else if(e.tipo === 'seccion'){ sonido('whoosh'); if(usaCara) golpe = .06; }
    else if(e.tipo === 'sonido'){ if(op.sonidos){ sonar(ac, dst, SONIDOS.includes(e.val) ? e.val : 'pop'); ultSon = T; } }
    else if((e.tipo === 'caja' || e.tipo === 'emoji') && op.cajas && e.val){ vivos.push({ t0: T, tipo: e.tipo, val: String(e.val).slice(0, 60) }); sonido(e.tipo === 'caja' ? 'ding' : 'pop'); }
  }

  let corriendo = true, T = 0;
  const dibuja = () => {
    if(!corriendo) return;
    if(v.readyState >= 2){
      T = offset + v.currentTime;
      while(k < eventos.length && eventos[k].t <= T){ disparar(eventos[k], T); k++; }
      /* movimiento brusco */
      gc.drawImage(v, 0, 0, 32, 32); const px = gc.getImageData(0, 0, 32, 32).data;
      if(prevPix){ let d = 0; for(let i = 0; i < px.length; i += 4) d += Math.abs(px[i] - prevPix[i]) + Math.abs(px[i + 1] - prevPix[i + 1]); d /= 2048;
        if(d > Math.max(14, movProm * 3.2) && T - ultMov > 2 && T > 1){ ultMov = T; if(op.sonidos && T - ultSon > .6){ sonar(ac, dst, 'whoosh', .16); ultSon = T; } if(usaCara) golpe = Math.max(golpe, .05); }
        movProm = movProm * .95 + d * .05; }
      prevPix = px;
      /* la cara, 3 veces por segundo */
      if(usaCara && T - ultCara > .33){ ultCara = T; gcc.drawImage(v, 0, 0, cc.width, cc.height); try{ const q = buscarCara(cc); if(q) cara = q; }catch{} }
      /* la voz: el encuadre «respira» un poco mientras hablas */
      an.getFloatTimeDomainData(onda); let e2 = 0; for(const x of onda) e2 += x * x; nivel = nivel * .9 + Math.sqrt(e2 / onda.length) * .1;
      habla += ((nivel > .02 ? .035 : 0) - habla) * .03; golpe *= .93;
      const z = usaCara ? Math.max(1, zoom + habla + golpe) : 1 + golpe * .6;
      const ww = bw / z, wh = bh / z;
      const tx = cara && usaCara ? (cara.x + cara.w / 2) * sw : sw / 2, ty = cara && usaCara ? (cara.y + cara.h / 2) * sh + wh * .1 : sh / 2;
      camX += (tx - camX) * .07; camY += (ty - camY) * .07;
      const x0 = Math.max(0, Math.min(sw - ww, camX - ww / 2)), y0 = Math.max(0, Math.min(sh - wh, camY - wh / 2));
      g.drawImage(v, x0, y0, ww, wh, 0, 0, OW, OH);
      /* la cara en la salida (con aire), para no taparla */
      const fc = cara ? { x: (cara.x * sw - x0) / ww * OW, y: (cara.y * sh - y0) / wh * OH, w: cara.w * sw / ww * OW, h: cara.h * sh / wh * OH } : null;
      const fe = fc ? { x: fc.x - fc.w * .4, y: fc.y - fc.h * .75, w: fc.w * 1.8, h: fc.h * 2.05 } : { x: OW * .25, y: OH * .2, w: OW * .5, h: OH * .3 };
      /* subtítulos: abajo; si la cara está abajo, arriba */
      const sub = op.subs ? subs.find((x) => T >= x.a && T < x.b) : null;
      capY += ((fe.y + fe.h > OH * .62 ? OH * .25 : OH * .70) - capY) * .1;
      const rCap = { x: OW * .06, y: capY - FS * 1.3, w: OW * .88, h: FS * 2.6 };
      /* logo */
      if(op.logo && logoImg?.naturalWidth){ const lw = OW * .28, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
        /* se queda quieto; sólo se mueve si la cara o los subtítulos le caen encima */
        if(!logoQ || choca(logoQ, fe) || choca(logoQ, rCap)) logoQ = lugar(lw, lh, [fe, rCap]);
        g.save(); g.globalAlpha = .9; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = OW * .015; g.drawImage(logoImg, logoQ.x, logoQ.y, lw, lh); g.restore(); }
      /* cuadritos y emojis */
      for(let i = vivos.length - 1; i >= 0; i--){
        const o = vivos[i], dt = T - o.t0; if(dt > 2.8 || dt < 0){ vivos.splice(i, 1); continue; }
        const esc = dt < .25 ? .6 + .4 * Math.sin(dt / .25 * Math.PI / 2) * 1.08 : 1, alfa = dt > 2.5 ? (2.8 - dt) / .3 : 1;
        if(o.w && choca(o, fe)) Object.assign(o, lugar(o.w, o.h, [fe, rCap, logoQ, ...vivos.filter((x) => x !== o && x.w)]));
        g.save(); g.globalAlpha = Math.max(0, alfa);
        if(o.tipo === 'emoji'){ const t = Math.round(OW * .16); if(!o.w){ o.w = o.h = t * 1.2; Object.assign(o, lugar(o.w, o.h, [fe, rCap, logoQ, ...vivos.filter((x) => x !== o && x.w)])); }
          g.font = `${t}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.translate(o.x + o.w / 2, o.y + o.h / 2); g.scale(esc, esc); g.rotate(Math.sin(dt * 6) * .06); g.fillText(o.val, 0, 0); }
        else { const t = Math.round(OW * .058); g.font = `800 ${t}px system-ui,-apple-system,"Segoe UI",sans-serif`;
          if(!o.w){ o.w = Math.min(OW * .62, g.measureText(o.val).width + t * 1.3); o.h = t * 1.9; Object.assign(o, lugar(o.w, o.h, [fe, rCap, logoQ, ...vivos.filter((x) => x !== o && x.w)])); }
          g.translate(o.x + o.w / 2, o.y + o.h / 2); g.scale(esc, esc);
          g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = t * .5; g.shadowOffsetY = t * .15; g.fillStyle = '#fff';
          g.beginPath(); g.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, t * .45); g.fill(); g.shadowColor = 'transparent';
          g.fillStyle = '#B44CFF'; g.fillRect(-o.w / 2, -o.h / 2 + t * .45, t * .16, o.h - t * .9);
          g.fillStyle = '#141018'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.val, t * .06, t * .04, o.w - t * .8); }
        g.restore();
      }
      /* subtítulos: la palabra que va, en amarillo (el tiempo de la frase se reparte entre sus palabras) */
      if(sub){
        const pal = sub.texto.split(/\s+/).filter(Boolean), act = Math.min(pal.length - 1, Math.floor((T - sub.a) / Math.max(.01, sub.b - sub.a) * pal.length));
        g.save(); g.font = `800 ${FS}px system-ui,-apple-system,"Segoe UI",sans-serif`; g.textBaseline = 'middle'; g.lineJoin = 'round';
        const esp = g.measureText(' ').width, ren = [[]]; let ancho = 0;
        pal.forEach((t, i) => { const w = g.measureText(t).width; if(ancho + w > OW * .84 && ren.at(-1).length){ ren.push([]); ancho = 0; } ren.at(-1).push({ t, w, i }); ancho += w + esp; });
        ren.forEach((rr, j) => { const tot = rr.reduce((s2, x) => s2 + x.w, 0) + esp * (rr.length - 1); let x = (OW - tot) / 2; const y = capY + (j - (ren.length - 1) / 2) * FS * 1.2;
          for(const p of rr){ g.lineWidth = FS * .2; g.strokeStyle = '#000'; g.strokeText(p.t, x, y); g.fillStyle = p.i === act ? '#FFD60A' : '#fff'; g.fillText(p.t, x, y); x += p.w + esp; } });
        g.restore();
      }
      alAvance?.(T, total);
    }
    requestAnimationFrame(dibuja);
  };

  /* la duración total, para la barra de avance */
  for(const cl of clips) total += cl.dur || 0;
  dibuja();
  try{
    for(let i = 0; i < clips.length; i++){
      if(i){ r.pause(); await carga(clips[i].blob); prevPix = null; }
      offset = clips.slice(0, i).reduce((s2, x) => s2 + (x.dur || 0), 0);
      const fin = new Promise((ok) => { v.onended = ok; });
      if(r.state === 'inactive') r.start(1000); else r.resume();
      await v.play(); await fin;
    }
  } finally {
    corriendo = false;
  }
  const listo = new Promise((ok) => { r.onstop = ok; }); r.stop(); await listo; try{ ac.close(); }catch{}
  return new Blob(partes, { type: r.mimeType || tipo || 'video/mp4' });
}
