/* APUNTADOR · EFECTOS DE GESTOS (los pinta armar() encima del video, pegados a las manos de la pista de gestos.js).
   Todo es dibujo 2D y sonido sintetizado: no hay archivos ni nada sale del aparato.
     anime()    — «filtro anime» dentro de una forma: pocos colores, más saturado y contornos negros (como caricatura)
     telarana() — hilos entre los dedos de las dos manos, con la parte de adentro en anime
     fuego()    — partículas de fuego que salen de la palma
     circulo()  — círculo mágico que gira (anillos, runas y estrella) en la mano
     marco()    — esquinas de cámara alrededor del rectángulo que hacen las manos en «L»
     lineas()   — líneas de velocidad tipo anime (golpe rápido, giro)
     onda()     — onda expansiva (aplauso)
     crearChispas() — chispas o emojis que salen de un punto y caen (paz, pulgar arriba)
   y los sonidos: cuac, funk (bajo), beat (808 + platillos), fuego, magia, swish, impacto, moneda, brillo, boing. */

/* ── ANIME: se reduce, se cuantiza el color, se sacan bordes (Sobel) y se vuelve a pintar ── */
const tmp = document.createElement('canvas'), gt = tmp.getContext('2d', { willReadFrequently: true });
export function anime(g, x, y, w, h, recorte){
  if(w < 8 || h < 8) return;
  const W = Math.max(16, Math.min(200, Math.round(w / 3))), H = Math.max(16, Math.round(W * h / w));
  tmp.width = W; tmp.height = H;
  gt.filter = 'saturate(1.7) contrast(1.25) brightness(1.06)'; gt.drawImage(g.canvas, x, y, w, h, 0, 0, W, H); gt.filter = 'none';
  const im = gt.getImageData(0, 0, W, H), d = im.data, lum = new Float32Array(W * H);
  for(let i = 0, p = 0; i < d.length; i += 4, p++) lum[p] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  const N = 5, paso = 255 / (N - 1);
  for(let yy = 0; yy < H; yy++) for(let xx = 0; xx < W; xx++){
    const p = yy * W + xx, i = p * 4;
    for(let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] / paso) * paso;
    if(xx > 0 && yy > 0 && xx < W - 1 && yy < H - 1){
      const gx = lum[p - W + 1] + 2 * lum[p + 1] + lum[p + W + 1] - lum[p - W - 1] - 2 * lum[p - 1] - lum[p + W - 1];
      const gy = lum[p + W - 1] + 2 * lum[p + W] + lum[p + W + 1] - lum[p - W - 1] - 2 * lum[p - W] - lum[p - W + 1];
      if(gx * gx + gy * gy > 9000){ d[i] = d[i + 1] = d[i + 2] = 20; }
    }
  }
  gt.putImageData(im, 0, 0);
  g.save();
  if(recorte){ g.beginPath(); recorte(g); g.clip(); }
  g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, W, H, x, y, w, h);
  g.restore();
}

/* envolvente convexa (para la telaraña) */
function envolvente(ps){
  const p = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if(p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for(const q of p){ while(lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for(const q of p.slice().reverse()){ while(hi.length >= 2 && cr(hi.at(-2), hi.at(-1), q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

const PUNTAS = [4, 8, 12, 16, 20];
/* m = manos ya en pixeles del lienzo: [[x,y] × 21] */
export function telarana(g, m, vida, t){
  if(m.length < 2) return;
  const pts = m.flatMap((l) => PUNTAS.map((i) => l[i]).concat([l[0]]));
  const env = envolvente(pts); if(env.length < 3) return;
  const xs = env.map((p) => p[0]), ys = env.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  anime(g, x0, y0, x1 - x0, y1 - y0, (c) => { c.moveTo(...env[0]); for(const p of env.slice(1)) c.lineTo(...p); c.closePath(); });
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = Math.min(1, vida * 3);
  g.save(); g.globalAlpha = a; g.strokeStyle = '#fff'; g.shadowColor = '#9be7ff'; g.shadowBlur = 10; g.lineWidth = Math.max(1.5, (x1 - x0) / 220);
  const tips = m.flatMap((l) => PUNTAS.map((i) => l[i]));
  /* radios del centro a cada punta y hilos entre las puntas de una mano y la otra */
  g.beginPath(); for(const p of tips){ g.moveTo(cx, cy); g.lineTo(...p); }
  for(let i = 0; i < 5; i++){ g.moveTo(...m[0][PUNTAS[i]]); g.lineTo(...m[1][PUNTAS[4 - i]]); }
  g.stroke();
  /* anillos que tiemblan un poco */
  const orden = tips.slice().sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
  for(const k of [.33, .6, .85]){ g.beginPath();
    orden.forEach((p, i) => { const kk = k + Math.sin(t * 5 + i) * .02, x = cx + (p[0] - cx) * kk, y = cy + (p[1] - cy) * kk; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.stroke(); }
  g.restore();
}

export function marco(g, m, vida){
  if(m.length < 2) return null;
  const pts = m.flatMap((l) => [l[4], l[8], l[3], l[7]]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  if(w < 20 || h < 20) return null;
  anime(g, x0, y0, w, h);
  const a = Math.min(1, vida * 4), L = Math.min(w, h) * .22;
  g.save(); g.globalAlpha = a; g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, w / 90); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.lineCap = 'round';
  g.beginPath();
  for(const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]){ g.moveTo(cx + sx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * L); }
  g.stroke();
  /* el puntito rojo de «grabando» */
  g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(x0 + L * .7, y0 + L * .7, Math.max(3, w / 70), 0, 7); g.fill();
  g.restore();
  return { x: x0, y: y0, w, h };
}

/* FUEGO: partículas que viven en el lienzo (se van soltando desde la palma) */
export function crearFuego(){
  const ps = [];
  return function(g, p, escala, activo, dt){
    if(activo && p) for(let i = 0; i < 6; i++) ps.push({ x: p[0] + (Math.random() - .5) * escala * .5, y: p[1] + (Math.random() - .5) * escala * .3,
      vx: (Math.random() - .5) * escala * .6, vy: -escala * (1.2 + Math.random() * 1.4), r: escala * (.18 + Math.random() * .22), v: 1 });
    g.save(); g.globalCompositeOperation = 'lighter';
    for(let i = ps.length - 1; i >= 0; i--){ const q = ps[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.v -= dt * 1.6; q.r *= 1 - dt * .9;
      if(q.v <= 0 || q.r < .5){ ps.splice(i, 1); continue; }
      const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
      gr.addColorStop(0, `rgba(255,${180 + 60 * q.v | 0},80,${.55 * q.v})`); gr.addColorStop(.5, `rgba(255,${70 + 80 * q.v | 0},0,${.35 * q.v})`); gr.addColorStop(1, 'rgba(180,20,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); }
    g.restore();
    return ps.length;
  };
}

/* CÍRCULO MÁGICO: anillos con marcas, estrella de 6 picos y runas que giran, visto un poco de lado */
export function circulo(g, p, R, vida, t){
  if(!p) return;
  const a = Math.min(1, vida * 2.5), cr = Math.min(1, vida * 1.8);
  g.save(); g.translate(p[0], p[1]); g.scale(1, .78); g.globalAlpha = a;
  /* se ve sobre fondo claro u oscuro: trazo cian con un halo azul fuerte */
  g.shadowColor = '#0066ff'; g.shadowBlur = R * .15;
  g.strokeStyle = '#3ff0ff'; g.fillStyle = '#9ffcff'; g.lineWidth = Math.max(2.5, R * .04);
  const r = R * cr;
  g.save(); g.rotate(t * .9);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r * .86, 0, 7); g.stroke();
  for(let i = 0; i < 36; i++){ const an = i / 36 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(an) * r * .86, Math.sin(an) * r * .86); g.lineTo(Math.cos(an) * r * (i % 3 ? .9 : .97), Math.sin(an) * r * (i % 3 ? .9 : .97)); g.stroke(); }
  g.font = `${Math.round(r * .1)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const RUNAS = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒ';
  for(let i = 0; i < 18; i++){ const an = i / 18 * Math.PI * 2; g.save(); g.rotate(an); g.fillText(RUNAS[i], 0, -r * .93); g.restore(); }
  g.restore();
  g.save(); g.rotate(-t * 1.4);
  for(const off of [0, Math.PI / 6 * 2]){ g.beginPath(); for(let i = 0; i < 4; i++){ const an = off + i * Math.PI * 2 / 3 - Math.PI / 2; i ? g.lineTo(Math.cos(an) * r * .7, Math.sin(an) * r * .7) : g.moveTo(Math.cos(an) * r * .7, Math.sin(an) * r * .7); } g.stroke(); }
  g.beginPath(); g.arc(0, 0, r * .35, 0, 7); g.stroke();
  g.restore();
  g.restore();
}

/* ── sonidos ── */
function nodoRuido(ac){
  const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let ruido = null;
/* ── LÍNEAS DE VELOCIDAD: rayas blancas desde los bordes hacia (cx, cy); duran ~0.5 s ── */
export function lineas(g, cx, cy, vida, semilla = 1){
  if(vida < 0 || vida > .55) return;
  const W = g.canvas.width, H = g.canvas.height, R = Math.hypot(W, H), a = vida < .1 ? vida / .1 : 1 - (vida - .1) / .45;
  g.save(); g.globalAlpha = Math.max(0, a) * .85; g.fillStyle = '#fff';
  for(let i = 0; i < 46; i++){
    const r1 = Math.sin(i * 12.9898 + semilla * 78.233) * 43758.5453, rr = r1 - Math.floor(r1);
    const ang = i / 46 * Math.PI * 2 + rr * .12, ini = R * (.34 + rr * .18), an = R * .006 * (1 + rr * 2);
    const x1 = cx + Math.cos(ang) * ini, y1 = cy + Math.sin(ang) * ini, x2 = cx + Math.cos(ang) * R, y2 = cy + Math.sin(ang) * R;
    const nx = -Math.sin(ang) * an, ny = Math.cos(ang) * an;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 + nx, y2 + ny); g.lineTo(x2 - nx, y2 - ny); g.closePath(); g.fill();
  }
  g.restore();
}
/* ── ONDA EXPANSIVA: dos anillos que crecen y se desvanecen (0.7 s) ── */
export function onda(g, p, R, vida){
  if(!p || vida < 0 || vida > .7) return;
  g.save();
  for(const [ret, col] of [[0, '#fff'], [.12, '#7CF7FF']]){ const v = vida - ret; if(v < 0) continue; const k = v / .58; if(k > 1) continue;
    g.globalAlpha = (1 - k) * .9; g.strokeStyle = col; g.lineWidth = R * .12 * (1 - k) + 2; g.shadowColor = col; g.shadowBlur = R * .2;
    g.beginPath(); g.arc(p[0], p[1], R * (.2 + k * 2.2), 0, 7); g.stroke(); }
  g.restore();
}
/* ── CHISPAS / EMOJIS: partículas que salen de un punto. emitir(p, n, emoji) y luego pintar(g, dt) cada cuadro ── */
export function crearChispas(){
  const ps = [];
  return {
    emitir(p, n = 6, emoji = '', esc = 40){ if(!p) return; for(let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, v = esc * (1.5 + Math.random() * 3);
      ps.push({ x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - esc * 2.5, vida: 0, max: emoji ? 1.3 : .7 + Math.random() * .5, emoji, t: esc * (emoji ? .9 + Math.random() * .6 : .22 + Math.random() * .15), giro: (Math.random() - .5) * 4 }); } },
    pintar(g, dt){
      g.save();
      for(let i = ps.length - 1; i >= 0; i--){ const q = ps[i]; q.vida += dt; if(q.vida > q.max){ ps.splice(i, 1); continue; }
        q.vy += q.t * (q.emoji ? 9 : 4) * dt; q.x += q.vx * dt; q.y += q.vy * dt; const k = q.vida / q.max;
        g.globalAlpha = Math.max(0, 1 - k * k);
        if(q.emoji){ g.save(); g.translate(q.x, q.y); g.rotate(q.giro * q.vida); g.font = `${Math.round(q.t)}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.emoji, 0, 0); g.restore(); }
        else { const r = q.t * (1 - k * .5); g.fillStyle = k < .3 ? '#fff' : '#FFE27A'; g.shadowColor = '#FFD60A'; g.shadowBlur = r * 3;
          g.beginPath(); for(let j = 0; j < 8; j++){ const a = j * Math.PI / 4 + q.vida * 3, rr = j % 2 ? r * .35 : r; g.lineTo(q.x + Math.cos(a) * rr, q.y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.shadowBlur = 0; }
      }
      g.restore();
    }
  };
}

export function sonarEf(ac, dst, tipo, dur = 1, vol = .22, retraso = 0){
  const t0 = ac.currentTime + .02 + retraso, sal = ac.createGain(); sal.gain.value = vol; sal.connect(dst);
  if(!ruido || ruido.sampleRate !== ac.sampleRate) ruido = nodoRuido(ac);
  const tono = (tp, f, t, d, v = 1, f2) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = tp; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + .008); gg.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(gg).connect(sal); o.start(t); o.stop(t + d + .03); return o; };
  const golpe = (t, d, v, tipoF, f) => { const s = ac.createBufferSource(); s.buffer = ruido; const fi = ac.createBiquadFilter(); fi.type = tipoF; fi.frequency.value = f;
    const gg = ac.createGain(); gg.gain.setValueAtTime(v, t); gg.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fi).connect(gg).connect(sal); s.start(t); s.stop(t + d + .02); };
  if(tipo === 'cuac'){
    /* cua: diente de sierra que baja, pasado por dos «formantes» (suena a pato) */
    for(let k = 0; k < 4; k++){ const t = t0 + k * .26, o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(560, t); o.frequency.exponentialRampToValueAtTime(330, t + .16);
      const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1100; f1.Q.value = 4; const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 2300; f2.Q.value = 5;
      const gg = ac.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(2.2, t + .02); gg.gain.exponentialRampToValueAtTime(.0001, t + .19);
      o.connect(f1).connect(gg); o.connect(f2).connect(gg); gg.connect(sal); o.start(t); o.stop(t + .22); }
  } else if(tipo === 'funk'){
    /* línea de bajo funky (slap) en mi menor, 112 bpm, lo que dure el momento */
    const n = 60 / 112 / 2, notas = [41.2, 0, 82.4, 41.2, 0, 49, 55, 61.7, 41.2, 0, 82.4, 0, 73.4, 61.7, 55, 49];
    for(let i = 0, t = t0; t < t0 + dur; i++, t += n){ const f = notas[i % notas.length]; if(!f) continue;
      const o = tono('sawtooth', f * 2, t, n * .9, .9); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(300, t + n * .8); lp.Q.value = 6;
      o.disconnect(); const gg = ac.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(1, t + .006); gg.gain.exponentialRampToValueAtTime(.0001, t + n * .9); o.connect(lp).connect(gg).connect(sal);
      if(i % 4 === 2) golpe(t, .12, .6, 'highpass', 1800); }
  } else if(tipo === 'beat'){
    /* trap: 808 que baja, aplauso en 2 y 4, platillos en corcheas (y redobles al final) — 140 bpm */
    const b = 60 / 140;
    for(let i = 0, t = t0; t < t0 + dur; i++, t += b / 2){
      const paso = i % 16;
      if([0, 3, 6, 10, 11].includes(paso)) tono('sine', 72, t, b * 1.4, 1.6, 38);
      if(paso % 8 === 4) golpe(t, .18, 1.2, 'bandpass', 1500);
      golpe(t, .04, .35, 'highpass', 7000);
      if(paso >= 13) golpe(t + b / 4, .03, .3, 'highpass', 7000);
    }
  } else if(tipo === 'fuego'){
    golpe(t0, .7, .9, 'lowpass', 900); golpe(t0 + .05, .5, .5, 'bandpass', 2600); tono('sine', 90, t0, .5, .8, 50);
  } else if(tipo === 'swish'){
    /* swish: ruido que barre de agudo a grave, rápido */
    const s = ac.createBufferSource(); s.buffer = ruido; const fi = ac.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = 1.6;
    fi.frequency.setValueAtTime(5200, t0); fi.frequency.exponentialRampToValueAtTime(420, t0 + .28);
    const gg = ac.createGain(); gg.gain.setValueAtTime(.0001, t0); gg.gain.exponentialRampToValueAtTime(1.8, t0 + .05); gg.gain.exponentialRampToValueAtTime(.0001, t0 + .32);
    s.connect(fi).connect(gg).connect(sal); s.start(t0); s.stop(t0 + .35);
  } else if(tipo === 'impacto'){
    tono('sine', 110, t0, .7, 2.2, 34); golpe(t0, .25, 1.6, 'lowpass', 2400); golpe(t0, .08, 1, 'highpass', 3000);
  } else if(tipo === 'moneda'){
    tono('square', 988, t0, .09, .35); tono('square', 1319, t0 + .08, .45, .35);
  } else if(tipo === 'brillo'){
    [1568, 2093, 2637, 3136, 2637, 3520].forEach((f, i) => tono('triangle', f, t0 + i * .045, .5, .3));
  } else if(tipo === 'boing'){
    const o = tono('sine', 180, t0, .55, 1.2); o.frequency.setValueAtTime(180, t0); for(let i = 1; i < 8; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 420 - i * 25 : 160, t0 + i * .06);
  } else if(tipo === 'magia'){
    [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => tono('sine', f, t0 + i * .07, .9, .5));
    golpe(t0, 1.2, .15, 'highpass', 6000);
  }
}
