/* LOS SONIDOS DEL SIMULADOR (Carlos, 1 dic: «ponle sonidos al tocar, al esperar, al caer los objetos, del rebote, de la
   caída, del aire, de todo»). Se fabrican en el momento con Web Audio (como los de sala/sonidos/hacer.py: son nuestros, sin
   licencias de nadie y sin bajar nada). En el iPhone el audio sólo arranca después de un toque: `despertar()` va en cada uno.
   · Golpes que dependen del material: pelota (rebota con «boing»), duro (piedra), blando (persona, animal, fruta), metal.
   · Continuos que siguen a la física: el aire suena según la rapidez y la densidad; el motor del cohete según el empuje y el
     aire (en el vacío no se oye: no hay aire que lleve el sonido); el motor del coche sube de tono con la velocidad. */
let ctx = null, master = null, ruido = null, activo = true;
try { activo = localStorage.getItem('fisica-sonido') !== 'no'; } catch {}
const cont = {};

export function despertar(){
  if(!ctx){ try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = activo ? .9 : 0; master.connect(comp);
    /* dos segundos de ruido blanco, reusados por todos */
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruido.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if(ctx.state === 'suspended') ctx.resume().catch(() => {});
}
export const sonando = () => activo;
export function alternar(si = !activo){ activo = si; try { localStorage.setItem('fisica-sonido', si ? 'si' : 'no'); } catch {} if(master) master.gain.setTargetAtTime(si ? .9 : 0, ctx.currentTime, .05); if(!si) callar(); return si; }
const listo = () => ctx && activo && ctx.state === 'running';

/* piezas */
function tono(f0, f1, dur, tipo = 'sine', vol = .3, cuando = 0){
  const t = ctx.currentTime + cuando, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if(f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
function soplo(dur, filtro, f0, f1, vol = .3, cuando = 0, q = 1){
  const t = ctx.currentTime + cuando, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true;
  f.type = filtro; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.03, dur / 4)); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
}

/* ── la interfaz ── */
export const toque = () => { if(!listo()) return; tono(1500, 700, .045, 'triangle', .12); soplo(.025, 'highpass', 3000, 3000, .05); };
export const prende = () => { if(!listo()) return; tono(660, 660, .09, 'sine', .14); tono(990, 990, .12, 'sine', .12, .06); };
export const apaga = () => { if(!listo()) return; tono(800, 800, .08, 'sine', .12); tono(520, 520, .1, 'sine', .1, .05); };
export const niega = () => { if(!listo()) return; tono(150, 130, .09, 'square', .07); tono(150, 120, .11, 'square', .07, .12); };
let ultTic = 0; export const tic = () => { if(!listo()) return; const t = performance.now(); if(t - ultTic < 45) return; ultTic = t; tono(2200, 1800, .02, 'sine', .05); };
export const lanzar = () => { if(!listo()) return; soplo(.45, 'bandpass', 300, 2400, .35, 0, 1.2); tono(180, 420, .3, 'triangle', .08); };
export const cuenta = (ultimo) => { if(!listo()) return; ultimo ? tono(1320, 1320, .5, 'sine', .22) : tono(880, 880, .14, 'sine', .2); };
export const exito = () => { if(!listo()) return; [523, 659, 784, 1046].forEach((f, i) => tono(f, f, .22, 'triangle', .16, i * .08)); };
export const fallo = () => { if(!listo()) return; [392, 330, 262].forEach((f, i) => tono(f, f * .97, .22, 'triangle', .14, i * .1)); };
export const fin = () => { if(!listo()) return; tono(784, 784, .1, 'sine', .1); tono(1175, 1175, .18, 'sine', .1, .07); };

/* ── la física ── */
/* un golpe contra el piso: v en m/s, material según el objeto */
export function golpe(v, material = 'bola'){
  if(!listo()) return; const k = Math.min(1, Math.max(.08, v / 18));
  if(material === 'bola'){ tono(260 + 90 * k, 85, .22, 'sine', .45 * k); soplo(.05, 'lowpass', 1800, 400, .25 * k); }
  else if(material === 'duro'){ soplo(.12, 'lowpass', 900, 120, .55 * k, 0, .8); tono(95, 55, .14, 'sine', .4 * k); soplo(.04, 'highpass', 2500, 2500, .12 * k); }
  else if(material === 'metal'){ soplo(.35, 'bandpass', 700, 300, .45 * k, 0, 3); tono(180, 120, .25, 'sawtooth', .08 * k); soplo(.5, 'highpass', 3000, 1500, .1 * k, .03); }
  else { soplo(.16, 'lowpass', 500, 90, .55 * k, 0, .7); tono(80, 50, .16, 'sine', .35 * k); }
}
export const choque = (v) => { if(!listo()) return; const k = Math.min(1, Math.max(.15, v / 8)); tono(1900, 1200, .06, 'triangle', .3 * k); soplo(.08, 'bandpass', 2500, 1200, .3 * k, 0, 2); };
export const paracaidas = () => { if(!listo()) return; soplo(.35, 'bandpass', 400, 1400, .35, 0, .8); tono(120, 70, .2, 'sine', .2); };
export const explota = () => { if(!listo()) return; soplo(1.6, 'lowpass', 1600, 60, .9, 0, .5); tono(70, 30, 1.2, 'sine', .6); soplo(.5, 'highpass', 4000, 800, .2, .05); };
export const despega = () => { if(!listo()) return; soplo(1.2, 'lowpass', 300, 1200, .6, 0, .7); };

/* continuos: se crean una vez y sólo se les mueve el volumen y el tono (nada se reinicia cada cuadro) */
function continuo(nombre, armar){ if(cont[nombre]) return cont[nombre]; const c = armar(); cont[nombre] = c; return c; }
function hacerRuido(filtro, f, q){ const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; fl.type = filtro; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return { s, fl, g }; }
/* el aire que zumba: nivel 0-1 (rapidez relativa) y la densidad del aire (0 = vacío, nada) */
export function aire(nivel, densidad = 1){
  if(!ctx || !activo){ return; } const c = continuo('aire', () => hacerRuido('bandpass', 400, .9)); const t = ctx.currentTime, k = Math.min(1, nivel) * Math.min(1, densidad);
  c.g.gain.setTargetAtTime(listo() ? k * k * .32 : 0, t, .08); c.fl.frequency.setTargetAtTime(250 + 1800 * Math.min(1, nivel), t, .1);
}
/* el motor del cohete: empuje 0-1; en el vacío casi no se oye */
export function motor(empuje, densidad = 1){
  if(!ctx || !activo) return; const c = continuo('motor', () => { const r = hacerRuido('lowpass', 160, .7), o = ctx.createOscillator(), go = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 42; go.gain.value = 0; o.connect(go); go.connect(master); o.start(); return { ...r, o, go }; });
  const t = ctx.currentTime, k = Math.min(1, empuje) * (.08 + .92 * Math.min(1, densidad)); c.g.gain.setTargetAtTime(listo() ? k * .9 : 0, t, .12); c.go.gain.setTargetAtTime(listo() ? k * .06 : 0, t, .12);
  c.fl.frequency.setTargetAtTime(120 + 260 * k, t, .2);
}
/* el motor de un coche o camión: sube de tono con la velocidad */
export function coche(v, grande = false){
  if(!ctx || !activo) return; const c = continuo('coche', () => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(master); o.start(); return { o, f, g }; });
  const t = ctx.currentTime; c.o.frequency.setTargetAtTime((grande ? 32 : 48) + Math.abs(v) * (grande ? 4 : 7), t, .1); c.g.gain.setTargetAtTime(listo() && v !== null ? .07 + Math.min(.08, Math.abs(v) * .006) : 0, t, .1);
}
export function callar(){ if(!ctx) return; const t = ctx.currentTime; for(const c of Object.values(cont)){ c.g?.gain.setTargetAtTime(0, t, .06); c.go?.gain.setTargetAtTime(0, t, .06); } }
