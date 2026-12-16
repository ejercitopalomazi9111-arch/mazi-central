/* LA MÚSICA DE LOS CLIPS: funk y phonk compuestos al momento, por código (como las entradas del podcast):
   cada clip trae una pista distinta y es nuestra, sin licencias de nadie. Como la pista la armamos nosotros,
   sabemos EXACTO dónde cae cada golpe: los cortes y el slow-mo caen ahí (Carlos: «que caiga justo en la música,
   con cada pum»). Los efectos (whoosh, golpe, pop, rayón) también se hacen aquí, uno por transición. */
import { azar, uno } from './memes.js';

const ESTILOS = {
  funk:  { bpm: [128, 134], kick: [0, 3, 6, 10], tom: [3, 7, 11, 14], clap: [4, 12], hat: 'ochos', bajo: 'kick', campana: false, swing: .0 },
  mandelao: { bpm: [130, 136], kick: [0, 3, 6, 8, 11, 14], tom: [2, 5, 10, 13], clap: [4, 12], hat: 'dieciseis', bajo: 'kick', campana: false, swing: .04 },
  phonk: { bpm: [126, 140], kick: [0, 10], tom: [], clap: [8], hat: 'dieciseis', bajo: 'kick', campana: true, swing: .02 },
};

/** Plan de la pista: tiempos de cada golpe (para que el editor corte ahí). */
export function componer({ estilo, duracion = 10 } = {}) {
  const nombre = estilo && ESTILOS[estilo] ? estilo : uno(Object.keys(ESTILOS));
  const e = ESTILOS[nombre];
  const bpm = Math.round(e.bpm[0] + azar() * (e.bpm[1] - e.bpm[0]));
  const negra = 60 / bpm, paso = negra / 4, compas = negra * 4;
  const compases = Math.ceil((duracion + .5) / compas);
  const raiz = 41 + Math.floor(azar() * 6);                  // nota MIDI del bajo (Fa a Si bemol graves)
  const escala = [0, 3, 5, 7, 10, 12];                       // menor pentatónica
  const melodia = Array.from({ length: 8 }, () => uno(escala) + uno([12, 12, 24]));
  const beats = [], golpes = [];
  for (let c = 0; c < compases; c++) for (let n = 0; n < 4; n++) beats.push(c * compas + n * negra);
  for (let c = 0; c < compases; c++) for (const k of e.kick) golpes.push(c * compas + k * paso);
  golpes.sort((a, b) => a - b);
  return { nombre, e, bpm, negra, paso, compas, compases, raiz, melodia, beats, golpes, duracion: compases * compas, silencioAl: azar() < .5 ? 1 : -1 };
}

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
function ruido(ctx, dur) { const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function sat(ctx, k = 4) { const w = ctx.createWaveShaper(), c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } w.curve = c; return w; }

/* ── los instrumentos ── */
function bombo(ctx, out, t, fuerza = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
  g.gain.setValueAtTime(1.1 * fuerza, t); g.gain.exponentialRampToValueAtTime(.001, t + .42);
  o.connect(g).connect(out); o.start(t); o.stop(t + .45);
}
function bajo808(ctx, out, t, nota, dur) {
  const o = ctx.createOscillator(), g = ctx.createGain(), s = sat(ctx, 3);
  o.frequency.setValueAtTime(midi(nota) * 1.5, t); o.frequency.exponentialRampToValueAtTime(midi(nota), t + .05);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(s).connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
}
function tambor(ctx, out, t, alto = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(230 * alto, t); o.frequency.exponentialRampToValueAtTime(120 * alto, t + .09);
  g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .16);
  o.connect(g).connect(out); o.start(t); o.stop(t + .2);
}
function palmas(ctx, out, t) {
  for (const d of [0, .012, .026]) {
    const s = ctx.createBufferSource(); s.buffer = ruido(ctx, .2);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(.7, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + (d > .02 ? .16 : .03));
    s.connect(f).connect(g).connect(out); s.start(t + d); s.stop(t + d + .2);
  }
}
function plato(ctx, out, t, v = .14) {
  const s = ctx.createBufferSource(); s.buffer = ruido(ctx, .06);
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
  const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .045);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + .06);
}
function campana(ctx, out, t, nota) {
  const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = midi(nota) * 1.4; f.Q.value = 2.5;
  for (const m of [1, 1.48]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = midi(nota) * m; o.connect(f); o.start(t); o.stop(t + .3); }
  g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.001, t + .26); f.connect(g).connect(out);
}

/* ── los efectos de cada transición ── */
export const EFECTOS = ['whoosh', 'golpe', 'pop', 'rayon', 'subida', 'boom'];
function efecto(ctx, out, t, tipo) {
  const g = ctx.createGain(); g.connect(out);
  if (tipo === 'whoosh' || tipo === 'subida') {
    const ini = Math.max(0, t - (tipo === 'subida' ? .9 : .35)), s = ctx.createBufferSource(); s.buffer = ruido(ctx, t - ini + .1);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(300, ini); f.frequency.exponentialRampToValueAtTime(5000, Math.max(ini + .02, t));
    g.gain.setValueAtTime(.0001, ini); g.gain.exponentialRampToValueAtTime(.55, Math.max(ini + .02, t - .03)); g.gain.exponentialRampToValueAtTime(.001, t + .05);
    s.connect(f).connect(g); s.start(ini); s.stop(t + .06);
  } else if (tipo === 'golpe' || tipo === 'boom') {
    const o = ctx.createOscillator(), s = sat(ctx, tipo === 'boom' ? 8 : 3);
    o.frequency.setValueAtTime(tipo === 'boom' ? 110 : 90, t); o.frequency.exponentialRampToValueAtTime(30, t + .6);
    g.gain.setValueAtTime(tipo === 'boom' ? .9 : .7, t); g.gain.exponentialRampToValueAtTime(.001, t + (tipo === 'boom' ? 1.1 : .5));
    o.connect(s).connect(g); o.start(t); o.stop(t + 1.2);
  } else if (tipo === 'pop') {
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + .06);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(g); o.start(t); o.stop(t + .1);
  } else if (tipo === 'rayon') {
    const s = ctx.createBufferSource(); s.buffer = ruido(ctx, .3); s.playbackRate.setValueAtTime(.4, t); s.playbackRate.linearRampToValueAtTime(2.4, t + .12); s.playbackRate.linearRampToValueAtTime(.3, t + .25);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 3;
    g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); s.connect(f).connect(g); s.start(t); s.stop(t + .3);
  }
}

/** Renderiza la pista con sus efectos: devuelve un AudioBuffer de `plan.duracion` segundos. `cortes` = [{t, tipo}]
 *  `silencios` = tramos [a, b] donde la pista se cae (el «drop» de los memes, para que el golpe pegue). */
export async function renderizar(plan, cortes = [], { silencios = [] } = {}) {
  const sr = 32000, ctx = new OfflineAudioContext(2, Math.ceil(plan.duracion * sr) + sr, sr);
  const mezcla = ctx.createGain(); mezcla.gain.value = .8;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  mezcla.connect(comp).connect(ctx.destination);
  const pista = ctx.createGain(); pista.connect(mezcla);
  for (const [a, b] of silencios) { pista.gain.setValueAtTime(1, Math.max(0, a - .01)); pista.gain.linearRampToValueAtTime(.08, a + .02); pista.gain.setValueAtTime(.08, b - .02); pista.gain.linearRampToValueAtTime(1, b); }
  if (plan.cancion) {
    /* una canción de verdad: el pedazo que toca, con su volumen y con los mismos «drops» */
    const src = ctx.createBufferSource(); src.buffer = plan.cancion.buffer; const g = ctx.createGain(); g.gain.value = .85;
    src.connect(g).connect(pista); src.start(0, plan.cancion.desde, plan.duracion + .3);
    g.gain.setValueAtTime(.85, Math.max(0, plan.duracion - .5)); g.gain.linearRampToValueAtTime(0, plan.duracion + .2);
    for (const c of cortes) efecto(ctx, mezcla, c.t, c.tipo);
    return await ctx.startRendering();
  }
  const { e, paso, compas, compases, raiz, melodia } = plan;
  for (let c = 0; c < compases; c++) {
    const t0 = c * compas;
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * paso + (k % 2 ? e.swing * paso : 0);
      if (e.kick.includes(k)) { bombo(ctx, pista, t, k === 0 ? 1 : .85); if (e.bajo) bajo808(ctx, pista, t, raiz + (k === 0 ? 0 : uno([0, 0, 3, -2, 5])), e.campana ? .7 : .35); }
      if (e.tom.includes(k)) tambor(ctx, pista, t, k % 4 === 3 ? 1.25 : 1);
      if (e.clap.includes(k)) palmas(ctx, pista, t);
      if (e.hat === 'ochos' ? k % 2 === 0 : true) plato(ctx, pista, t, k % 4 === 2 ? .18 : .1);
      if (e.campana && k % 2 === 0) campana(ctx, pista, t, raiz + 36 + melodia[(k / 2 + c * 3) % 8] - 24);
    }
  }
  for (const c of cortes) efecto(ctx, mezcla, c.t, c.tipo);
  return await ctx.startRendering();
}
