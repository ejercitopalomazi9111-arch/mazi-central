/* ══════════════════════════════════════════════════════════════════════════
   DOBLE · un avatar que copia todo tu cuerpo con la cámara
   ──────────────────────────────────────────────────────────────────────────
   Cámara (o un video tuyo) → MediaPipe en el teléfono (cuerpo, manos, cara) → cuerpo.js mueve al avatar →
   escena.js lo pinta encima de ti, al lado o solo. Nada sale del teléfono: la página no tiene a quién mandarlo
   (lo prohíbe su Content-Security-Policy) y lo que grabas se guarda con un botón.
   ═════════════════════════════════════════════════════════════════════════ */
import { Ojos } from './motor/pose.js';
import { Escenario } from './motor/escena.js';
import { AVATARES } from './motor/avatares.js';
import { Sensores } from './motor/sensores.js';
import { icono } from './motor/iconos.js';

const $ = (s) => document.querySelector(s);
const VISTAS = [['juntos', 'Juntos'], ['lado', 'Lado'], ['avatar', 'Avatar'], ['tu', 'Tú']];
const guardado = (() => { try { return JSON.parse(localStorage.getItem('doble') || '{}'); } catch { return {}; } })();
const aj = Object.assign({ v: 1, avatar: 'robo', vista: 0, mezcla: .85, manos: true, cara: true, ligero: false, ws: 'ws://localhost:21111' }, guardado);
const guardar = () => { try { localStorage.setItem('doble', JSON.stringify(aj)); } catch {} };

/* íconos (Lucide) en todo lo que diga data-i */
for (const el of document.querySelectorAll('[data-i]')) el.insertAdjacentHTML('afterbegin', icono(el.dataset.i, el.classList.contains('grande') ? 26 : 22));

/* ── la entrada: el logo se arma, una vez por sesión, y se salta con un toque ── */
(() => {
  const e = $('#entrada'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visto = false; try { visto = sessionStorage.getItem('doble-entrada') === '1'; sessionStorage.setItem('doble-entrada', '1'); } catch {}
  const quitar = () => { e.classList.add('fuera'); setTimeout(() => e.remove(), 400); };
  if (visto || quieto) { e.remove(); return; }
  e.addEventListener('pointerdown', quitar, { once: true }); setTimeout(quitar, 1900);
})();

/* ── elegir avatar en el inicio ── */
const elegir = $('#elegir');
for (const a of AVATARES) {
  const b = document.createElement('button'); b.className = 'av'; b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.id = a.id;
  b.innerHTML = icono('avatar', 22) + `<span>${a.n}</span>`; elegir.append(b);
}
const marcarAvatar = () => { for (const b of elegir.children) b.setAttribute('aria-checked', String(b.dataset.id === aj.avatar)); };
elegir.addEventListener('click', (e) => { const b = e.target.closest('.av'); if (!b) return; aj.avatar = b.dataset.id; guardar(); marcarAvatar(); });
marcarAvatar();

/* ── el estado de la sesión en vivo ── */
const video = $('#video'), salida = $('#salida'), g = salida.getContext('2d');
const S = { ojos: null, esc: null, fuente: null, frente: 'user', corriendo: false, tUlt: -1, sinVer: 0, estado: '', espejo: true,
  avatarPropio: null, grab: null, wake: null, sens: new Sensores(), cuadros: 0, vistos: 0 };
window.__doble = S;   // para las pruebas

const ponerEstado = (t, ok = false) => { if (S.estado === t) return; S.estado = t; const c = $('#estado'); c.textContent = t; c.classList.toggle('ok', ok); };
const ponerTexto = (el, t) => { if (el.textContent !== t) el.textContent = t; };

function medirSalida() {
  const r = salida.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); const k = Math.min(1, 1280 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  if (salida.width !== w || salida.height !== h) { salida.width = w; salida.height = h; }
}
addEventListener('resize', medirSalida);

async function abrirCamara() {
  S.fuente?.getTracks?.().forEach((t) => t.stop());
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: S.frente, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
  S.fuente = s; video.srcObject = s; video.removeAttribute('src'); S.espejo = S.frente === 'user'; $('#aEspejo').checked = S.espejo;
  await video.play();
}
async function abrirArchivo(f) {
  S.fuente?.getTracks?.().forEach((t) => t.stop()); S.fuente = null;
  video.srcObject = null; video.src = URL.createObjectURL(f); video.loop = true; S.espejo = false; $('#aEspejo').checked = false;
  await video.play();
}

async function prepararOjos() {
  S.ojos?.cerrar(); S.ojos = null;
  ponerEstado('Cargando');
  S.ojos = await new Ojos({ manos: aj.manos, cara: aj.cara, ligero: aj.ligero }).iniciar((p) => ponerEstado(p === 'cuerpo' ? 'Cargando' : p === 'manos' ? 'Manos' : 'Cara'));
}
async function ponerAvatar() {
  const fuente = aj.avatar === 'propio' && S.avatarPropio ? S.avatarPropio : (AVATARES.find((a) => a.id === aj.avatar) ? aj.avatar : 'robo');
  await S.esc.ponerAvatar(fuente);
  S.esc.cuerpo.sensores = S.sens;
  const nombre = aj.avatar === 'propio' ? 'Tuyo' : AVATARES.find((a) => a.id === aj.avatar)?.n || 'Avatar';
  ponerTexto($('#bAvatar small'), nombre);
}

async function empezar(origen) {
  $('#inicio').hidden = true; $('#vivo').hidden = false; medirSalida(); ponerEstado('Cargando');
  $('#bGirar').hidden = origen !== 'camara';
  ponerTexto($('#bVista small'), VISTAS[aj.vista][1]);
  try {
    await Promise.all([
      origen === 'camara' ? abrirCamara() : abrirArchivo(origen),
      S.ojos ? null : prepararOjos(),
      (async () => { if (!S.esc) S.esc = new Escenario(); await ponerAvatar(); })(),
    ]);
  } catch (e) {
    console.error(e);
    ponerEstado(e?.name === 'NotAllowedError' ? 'Sin permiso de cámara' : e?.name === 'NotFoundError' ? 'No hay cámara' : 'No se pudo abrir');
    return;
  }
  pedirWake(); S.corriendo = true; S.ultimoT = performance.now(); requestAnimationFrame(cuadro);
}

/* el ciclo: lee un cuadro nuevo del video, mueve al avatar y arma la vista */
function cuadro(ahora) {
  if (!S.corriendo) return;
  requestAnimationFrame(cuadro);
  const t = video.srcObject ? ahora : video.currentTime * 1000;
  if (video.readyState < 2 || !S.ojos || !S.esc?.av) return;
  const nuevo = video.srcObject ? true : t !== S.tUlt;
  if (!nuevo) return;
  const dt = Math.min(.25, Math.max(1 / 120, (ahora - S.ultimoT) / 1000)); S.ultimoT = ahora;
  if (!video.srcObject && t < S.tUlt) { S.esc.cuerpo.fMundo?.reiniciar?.(); }   // el video dio la vuelta
  S.tUlt = t;
  S.esc.medir(video.videoWidth, video.videoHeight, 960);
  const r = S.ojos.leer(video, performance.now());
  S.esc.paso(r, dt); S.cuadros++;
  if (r?.imagen) { S.vistos++; S.sinVer = 0; ponerEstado('Te veo', true); }
  else { S.sinVer += dt; if (S.sinVer > .6) ponerEstado('Buscándote'); }
  S.esc.componer(g, video, { modo: VISTAS[aj.vista][0], espejo: S.espejo, opacidad: aj.mezcla });
  if (S.grab) { const s = Math.floor((performance.now() - S.grab.t0) / 1000); ponerTexto($('#rec'), `REC ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); }
}

async function pedirWake() { try { S.wake = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.corriendo) pedirWake(); });

function parar() {
  S.corriendo = false; if (S.grab) pararGrab();
  S.fuente?.getTracks?.().forEach((t) => t.stop()); S.fuente = null; video.pause(); video.srcObject = null;
  if (video.src) { URL.revokeObjectURL(video.src); video.removeAttribute('src'); video.load(); }
  try { S.wake?.release(); } catch {} S.wake = null;
  $('#vivo').hidden = true; $('#inicio').hidden = false;
}

/* ── grabar lo que se ve (el lienzo de salida), sin sonido ── */
function grabar() {
  if (S.grab) return pararGrab();
  const tipos = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const tipo = tipos.find((t) => window.MediaRecorder?.isTypeSupported?.(t));
  if (!tipo) { ponerEstado('No se puede grabar aquí'); return; }
  const rec = new MediaRecorder(salida.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 6e6 }), partes = [];
  rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(partes, { type: tipo.split(';')[0] }), a = $('#bajar');
    a.href = URL.createObjectURL(blob); a.download = `doble-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  rec.start(500); S.grab = { rec, t0: performance.now() };
  $('#bGrabar').classList.add('activo'); ponerTexto($('#bGrabar small'), 'Parar'); $('#rec').hidden = false;
}
function pararGrab() { S.grab?.rec.stop(); S.grab = null; $('#bGrabar').classList.remove('activo'); ponerTexto($('#bGrabar small'), 'Grabar'); $('#rec').hidden = true; }

/* ── botones ── */
$('#bCamara').addEventListener('click', () => empezar('camara'));
$('#archivo').addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) empezar(f); });
$('#bCerrar').addEventListener('click', parar);
$('#bGrabar').addEventListener('click', grabar);
$('#bVista').addEventListener('click', () => { aj.vista = (aj.vista + 1) % VISTAS.length; guardar(); ponerTexto($('#bVista small'), VISTAS[aj.vista][1]); });
$('#bAvatar').addEventListener('click', async () => {
  const ids = AVATARES.map((a) => a.id).concat(S.avatarPropio ? ['propio'] : []);
  aj.avatar = ids[(ids.indexOf(aj.avatar) + 1) % ids.length]; if (aj.avatar !== 'propio') guardar(); marcarAvatar();
  await ponerAvatar();
});
$('#bGirar').addEventListener('click', async () => { S.frente = S.frente === 'user' ? 'environment' : 'user'; try { await abrirCamara(); } catch { ponerEstado('No se pudo girar'); } });

/* ── ajustes ── */
const hoja = $('#hoja');
$('#bAjustes').addEventListener('click', () => hoja.showModal());
$('#hListo').addEventListener('click', () => hoja.close());
hoja.addEventListener('click', (e) => { if (e.target === hoja) hoja.close(); });
$('#aMezcla').value = aj.mezcla; $('#aManos').checked = aj.manos; $('#aCara').checked = aj.cara; $('#aLigero').checked = aj.ligero; $('#aWs').value = aj.ws;
$('#aMezcla').addEventListener('input', (e) => { aj.mezcla = +e.target.value; guardar(); });
$('#aEspejo').addEventListener('change', (e) => { S.espejo = e.target.checked; });
for (const k of ['manos', 'cara', 'ligero']) $('#a' + k[0].toUpperCase() + k.slice(1)).addEventListener('change', async (e) => {
  aj[k] = e.target.checked; guardar(); if (S.ojos) await prepararOjos();
});
$('#aVrm').addEventListener('change', async (e) => {
  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  S.avatarPropio = f; aj.avatar = 'propio'; hoja.close();
  try { await ponerAvatar(); } catch (err) { console.error(err); aj.avatar = 'robo'; await ponerAvatar(); ponerEstado('Ese archivo no sirvió'); }
});
const wsEstado = { apagado: 'Apagado', conectando: 'Conectando', conectado: 'Conectado', error: 'No contestó' };
$('#aConectar').addEventListener('click', () => {
  aj.ws = $('#aWs').value.trim(); guardar();
  if (!/^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(aj.ws)) { ponerTexto($('#aWsEstado'), 'Sólo ws://localhost'); return; }
  S.sens.conectar(aj.ws, (st) => ponerTexto($('#aWsEstado'), wsEstado[st] || st));
});
