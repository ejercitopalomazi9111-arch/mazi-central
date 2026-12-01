/* VITALIA 360 · SleepCare: escuchar la noche con el micrófono del teléfono.
   Nada se graba: cada décima de segundo se mide cuánto sonido hay en tres bandas (grave, media y aguda) y se tira.
   Sólo queda una lista de «eventos» (cuándo, cuánto duró, de qué tipo) y con ella se estiman las etapas del sueño.

   Qué es y qué no: es una ESTIMACIÓN por sonido, como la de las apps de sueño del teléfono (lo que se mueve suena:
   las sábanas, la cama, la almohada). No es un estudio de sueño ni sirve para diagnosticar.

   Las cuentas de abajo (clasificar, reclasificar, estimarEtapas, calidad) son funciones puras: se prueban sin
   micrófono en vitalia/pruebas-sueno.mjs. */

export const ETAPAS = {
  despierto: { nombre: 'Despierto', color: '#F2A65A' },
  rem: { nombre: 'REM', color: '#A99CFF' },
  ligero: { nombre: 'Ligero', color: '#5FB4F0' },
  profundo: { nombre: 'Profundo', color: '#3F48CC' },
};
export const ORDEN_ETAPAS = ['despierto', 'rem', 'ligero', 'profundo'];
export const TIPOS = { movimiento: 'Movimiento', ronquido: 'Ronquidos', habla: 'Habló dormido', ruido: 'Ruido' };

/* ── qué fue cada sonido ──
   ev: { t (s desde que empezó), dur (s), bajo, medio, alto (energía en cada banda), vaiven (cuánto sube y baja) } */
export function clasificar(ev){
  const tot = (ev.bajo + ev.medio + ev.alto) || 1, b = ev.bajo / tot, m = ev.medio / tot;
  if(b > .55 && ev.dur >= .35 && ev.dur <= 3.5) return 'grave';                    /* candidato a ronquido */
  if(m > .45 && ev.dur >= .8 && ev.vaiven > .3) return 'habla';                      /* la voz sube y baja por sílabas */
  if(ev.dur <= 4) return 'movimiento';                                                /* golpe corto: sábanas, cama */
  return 'ruido';                                                                      /* largo y parejo: un coche, un ventilador */
}
/* un ronquido se reconoce por el RITMO: graves que se repiten cada 1.5–8 s, al menos tres seguidos.
   Los graves sueltos son movimiento (darse la vuelta también suena grave). */
export function reclasificar(eventos){
  const out = eventos.map((e) => ({ ...e, tipo: e.tipo || clasificar(e) }));
  const graves = out.filter((e) => e.tipo === 'grave');
  let tira = [];
  const cerrar = () => { for(const e of tira) e.tipo = tira.length >= 3 ? 'ronquido' : 'movimiento'; tira = []; };
  for(const e of graves){
    const ant = tira[tira.length - 1];
    if(ant && e.t - ant.t >= 1.5 && e.t - ant.t <= 8) tira.push(e); else { cerrar(); tira = [e]; }
  }
  cerrar();
  return out;
}

/* ── las etapas, por bloques de 5 minutos ──
   Mucho movimiento = despierto; algo = ligero; quieto = profundo o REM según dónde va del ciclo de ~90 min
   (lo profundo pesa en la primera mitad de la noche y el REM en la segunda, como en cualquier noche). */
export function estimarEtapas(eventosCrudos, durSeg, { bloque = 300 } = {}){
  const eventos = reclasificar(eventosCrudos);
  const n = Math.max(1, Math.ceil(durSeg / bloque));
  const B = Array.from({ length: n }, () => ({ mov: 0, ronquido: 0, habla: 0, ruido: 0 }));
  for(const e of eventos){
    const i = Math.min(n - 1, Math.floor(e.t / bloque)); const b = B[i];
    if(e.tipo === 'movimiento') b.mov += 1; else if(e.tipo === 'ronquido') b.ronquido += 1; else if(e.tipo === 'habla') b.habla += 1; else b.ruido += 1;
  }
  const puntos = B.map((b) => b.mov + b.habla * 1.5 + b.ruido * .3);
  /* cuándo se durmió: el primer par de bloques tranquilos */
  let dormir = puntos.findIndex((p, i) => p <= 1 && (puntos[i + 1] ?? 0) <= 1);
  if(dormir < 0) dormir = n;
  /* cuándo despertó del todo: desde el final hacia atrás, mientras haya mucho movimiento */
  let despertar = n;
  while(despertar - 1 > dormir && puntos[despertar - 1] >= 4) despertar--;
  const etapas = B.map((b, i) => {
    if(i < dormir || i >= despertar) return 'despierto';
    const p = puntos[i], minutos = (i - dormir) * bloque / 60, fase = (minutos % 90) / 90, f = i / n;
    if(p >= 4) return 'despierto';
    if(p >= 2 || b.habla) return 'ligero';
    if(b.ronquido) return fase < .6 && f < .65 ? 'profundo' : 'ligero';
    if(fase > .8 - .15 * f && minutos >= 60) return 'rem';
    if(fase > .12 && fase < .5 - .3 * f) return 'profundo';
    return 'ligero';
  });
  /* el último bloque puede ser incompleto: cuenta sólo lo que duró */
  const minBloque = etapas.map((_, i) => Math.min(bloque, durSeg - i * bloque) / 60);
  const totales = Object.fromEntries(ORDEN_ETAPAS.map((k) => [k, 0]));
  etapas.forEach((e, i) => { totales[e] += minBloque[i]; });
  /* las tiras seguidas, para dibujar el hipnograma */
  const tiras = [];
  etapas.forEach((e, i) => { const ult = tiras[tiras.length - 1]; if(ult && ult.e === e) ult.min += minBloque[i]; else tiras.push({ e, min: minBloque[i] }); });
  const despertares = tiras.filter((x, i) => x.e === 'despierto' && i > 0 && i < tiras.length - 1).length;
  const cuenta = { movimiento: 0, ronquido: 0, habla: 0, ruido: 0 };
  for(const e of eventos) if(cuenta[e.tipo] != null) cuenta[e.tipo] += 1;
  /* los ronquidos se cuentan en MINUTOS (son cientos de eventos): tramos seguidos con huecos de menos de 8 s */
  let ronquidoSeg = 0, desde = null, hasta = null;
  for(const e of eventos.filter((x) => x.tipo === 'ronquido')){
    if(desde != null && e.t - hasta <= 8) hasta = e.t + e.dur; else { if(desde != null) ronquidoSeg += hasta - desde; desde = e.t; hasta = e.t + e.dur; }
  }
  if(desde != null) ronquidoSeg += hasta - desde;
  const dormido = totales.rem + totales.ligero + totales.profundo;
  return { etapas, tiras, totales, despertares, cuenta, ronquidoMin: Math.round(ronquidoSeg / 60), dormidoMin: dormido, latenciaMin: Math.min(dormir, n) * bloque / 60, eventos };
}

/* de 0 a 100: horas contra la meta, qué tanto del tiempo en cama fue dormido, sueño profundo y despertares */
export function calidad(r, durSeg, metaHoras){
  const horas = r.dormidoMin / 60, enCama = durSeg / 60 || 1;
  const p = 40 * Math.min(1, horas / metaHoras) + 30 * Math.min(1, r.dormidoMin / enCama / .9)
    + 15 * Math.min(1, (r.totales.profundo / (r.dormidoMin || 1)) / .18) + 15 * Math.max(0, 1 - r.despertares / 6);
  return Math.round(Math.max(0, Math.min(100, p)));
}

/* ── una noche de ejemplo, para enseñar la pantalla sin haber dormido con la app ──
   Se arma con eventos inventados y pasa por las MISMAS cuentas; la pantalla la marca como «Ejemplo» y no se guarda. */
export function nocheDeEjemplo(){
  let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dur = 7 * 3600 + 45 * 60, ev = [];
  const golpe = (t) => ev.push({ t, dur: .4 + az() * 1.2, bajo: .3, medio: .4, alto: .3, vaiven: .1 });
  for(let t = 60; t < 1200; t += 90 + az() * 120) golpe(t);                    /* tardó en dormirse */
  for(let c = 0; c < 5; c++){ const fin = 1500 + (c + 1) * 5400;               /* al cambiar de ciclo, se da la vuelta */
    for(let k = 0; k < 2 + Math.round(az() * 2); k++) golpe(fin - 300 + az() * 280); }
  for(let t = 2700; t < 4300; t += 3 + az() * 2) ev.push({ t, dur: .8 + az() * .6, bajo: .7, medio: .2, alto: .1, vaiven: .1 });   /* ronquidos */
  ev.push({ t: 17000, dur: 2.2, bajo: .2, medio: .65, alto: .15, vaiven: .5 });                                                      /* habló dormido */
  for(let t = dur - 1500; t < dur; t += 100 + az() * 200) golpe(t);             /* se despierta */
  ev.sort((a, b) => a.t - b.t);
  const fin = new Date(); fin.setHours(6, 55, 0, 0); const inicio = new Date(+fin - dur * 1000);
  return { inicio: +inicio, fin: +fin, eventos: ev, ejemplo: true };
}

/* ── el oído: micrófono → eventos ──
   Mide 10 veces por segundo. El «piso» de ruido se aprende solo (el cuarto nunca está en silencio) y un evento es
   cuando el sonido pasa 9 dB arriba del piso. */
export class Oido {
  constructor({ alEvento, alNivel } = {}){ this.alEvento = alEvento; this.alNivel = alNivel; this.eventos = []; }
  async empezar(){
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx(); await this.ctx.resume?.();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0;
    src.connect(this.an);
    this.f = new Float32Array(this.an.frequencyBinCount);
    const hz = this.ctx.sampleRate / this.an.fftSize, bin = (x) => Math.max(1, Math.round(x / hz));
    this.bandas = [[bin(60), bin(300)], [bin(300), bin(3000)], [bin(3000), Math.min(this.f.length, bin(8000))]];
    this.t0 = performance.now(); this.piso = null; this.ev = null; this.ultimoDb = null;
    this.hilo = setInterval(() => this.medir(), 100);
  }
  medir(){
    this.an.getFloatFrequencyData(this.f);
    const e = this.bandas.map(([a, b]) => { let s = 0; for(let i = a; i < b; i++) s += 10 ** (this.f[i] / 10); return s; });
    const db = 10 * Math.log10(e[0] + e[1] + e[2] + 1e-12), t = (performance.now() - this.t0) / 1000;
    if(!Number.isFinite(db)) return;
    /* el piso baja rápido (silencio) y sube muy despacio (que un ruido largo no lo engañe) */
    this.piso = this.piso == null ? db : db < this.piso ? this.piso * .7 + db * .3 : this.piso + .02;
    const sobre = db - this.piso;
    this.alNivel?.(Math.max(0, Math.min(1, sobre / 30)), t);
    if(sobre > 9){
      if(!this.ev) this.ev = { t, fin: t, bajo: 0, medio: 0, alto: 0, salto: 0, n: 0 };
      const v = this.ev; v.fin = t; v.bajo += e[0]; v.medio += e[1]; v.alto += e[2]; v.n++;
      if(this.ultimoDb != null) v.salto += Math.abs(db - this.ultimoDb);
    } else if(this.ev && t - this.ev.fin > .4){
      const v = this.ev; this.ev = null;
      const ev = { t: v.t, dur: Math.max(.1, v.fin - v.t + .1), bajo: v.bajo, medio: v.medio, alto: v.alto, vaiven: v.n > 1 ? v.salto / (v.n - 1) / 10 : 0 };
      ev.tipo = clasificar(ev);
      this.eventos.push(ev); this.alEvento?.(ev);
    }
    this.ultimoDb = db;
  }
  parar(){
    clearInterval(this.hilo);
    this.stream?.getTracks().forEach((x) => x.stop());
    this.ctx?.close?.().catch(() => {});
    return this.eventos;
  }
}
