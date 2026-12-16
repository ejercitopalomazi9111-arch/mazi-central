/* MÚSICA REAL (Carlos, 16 dic: «usa música real y pon un modo con y sin música de licencia, por si hago stream»).
   · «Para stream»: la música hecha al momento por código (es nuestra, no le cae ningún reclamo de derechos).
   · «Mi música»: las canciones que TÚ agregas (tu funk de siempre). Se guardan en esta computadora (IndexedDB) y a
     cada una se le saca el ritmo una vez: el tempo y dónde cae cada golpe, para que los cortes caigan en el «pum».
     Ojo: en un stream público, una canción con derechos puede traer reclamos; para eso está el otro modo.
   Cada clip toma un pedazo distinto de una canción al azar, empezando en un compás. */
import { azar, uno } from './memes.js';

function db() { return new Promise((r, x) => { const q = indexedDB.open('porra-musica', 1); q.onupgradeneeded = () => q.result.createObjectStore('canciones', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => x(q.error); }); }
const tx = async (modo, f) => { const d = await db(); return new Promise((r, x) => { const t = d.transaction('canciones', modo); const out = f(t.objectStore('canciones')); t.oncomplete = () => r(out?.result ?? out); t.onerror = () => x(t.error); }); };
export async function listarCanciones() { const d = await db(); return new Promise((r) => { const q = d.transaction('canciones').objectStore('canciones').getAll(); q.onsuccess = () => r(q.result); }); }
export async function borrarCancion(id) { return tx('readwrite', (s) => s.delete(id)); }

/** Agrega canciones (File de un <input type=file>): decodifica, saca el ritmo y la guarda. */
export async function agregarCanciones(archivos, alAvance = () => {}) {
  const ac = new OfflineAudioContext(1, 1, 44100); let n = 0;
  for (const f of archivos) {
    alAvance(`Escuchando ${f.name}…`);
    try {
      const buf = await ac.decodeAudioData(await f.arrayBuffer());
      const ritmo = sacarRitmo(buf);
      await tx('readwrite', (s) => s.put({ id: Date.now() + '-' + n, nombre: f.name.replace(/\.[^.]+$/, ''), blob: f, ...ritmo, dur: buf.duration }));
      n++;
    } catch (e) { alAvance(`No pude leer ${f.name}`); }
  }
  alAvance(n ? `${n} agregada${n > 1 ? 's' : ''}` : ''); return n;
}

/** El ritmo: envolvente de energía → arranques (onsets) → autocorrelación para el tempo → fase del primer golpe. */
export function sacarRitmo(buf) {
  const sr = buf.sampleRate, d = buf.getChannelData(0), hop = 512, n = Math.floor(d.length / hop), fps = sr / hop;
  const env = new Float32Array(n);
  /* paso bajo sencillo (el bombo manda en el funk) y energía por ventana */
  let lp = 0; for (let i = 0; i < n; i++) { let e = 0; for (let k = i * hop; k < (i + 1) * hop; k++) { lp += (d[k] - lp) * .08; e += lp * lp; } env[i] = Math.log(1e-6 + e); }
  const on = new Float32Array(n); for (let i = 1; i < n; i++) on[i] = Math.max(0, env[i] - env[i - 1]);
  /* tempo: el retraso con más parecido entre 90 y 170 golpes por minuto */
  let mejor = 0, lag = Math.round(fps * 60 / 128);
  const desde = Math.floor(n * .1), hasta = Math.min(n, desde + Math.floor(fps * 60));
  for (let L = Math.round(fps * 60 / 170); L <= Math.round(fps * 60 / 90); L++) {
    let s = 0; for (let i = desde; i < hasta - L; i++) s += on[i] * on[i + L];
    if (s > mejor) { mejor = s; lag = L; }
  }
  const periodo = lag / fps, bpm = 60 / periodo;
  /* fase: dónde empiezan los golpes */
  let fase = 0, mf = -1; for (let o = 0; o < lag; o++) { let s = 0; for (let i = desde + o; i < hasta; i += lag) s += on[i]; if (s > mf) { mf = s; fase = o; } }
  return { bpm: Math.round(bpm * 10) / 10, periodo, primero: fase / fps };
}

/** Plan de clip con una canción al azar de la biblioteca: un pedazo de `duracion` que empieza en un compás. */
export async function planCancion(duracion = 9) {
  const lista = await listarCanciones(); if (!lista.length) return null;
  const c = uno(lista), negra = c.periodo, compas = negra * 4;
  const compases = Math.ceil(duracion / compas), largo = compases * compas;
  const total = Math.floor((c.dur - c.primero - largo - 2) / compas); if (total < 1) return null;
  /* del 15 % al 85 % de la canción (el intro y el final casi nunca tienen el golpe) */
  const k = Math.floor(total * (.15 + azar() * .7)), desdeS = c.primero + k * compas;
  const ac = new OfflineAudioContext(2, 1, 44100), buffer = await ac.decodeAudioData(await c.blob.arrayBuffer());
  const beats = []; for (let i = 0; i < compases * 4; i++) beats.push(i * negra);
  return { nombre: 'cancion', titulo: c.nombre, bpm: c.bpm, negra, paso: negra / 4, compas, compases, beats, golpes: beats.slice(), duracion: largo, cancion: { buffer, desde: desdeS } };
}
