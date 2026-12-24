/* AIRE · el escritorio flotante. Ves tu cuarto por la cámara de atrás y encima flotan ventanas que agarras, mueves,
   agrandas y cierras pellizcando el aire. Con visor de celular (vista doble) o sin él (vista normal, con el dedo o el ratón).
   Las ventanas viven en el mundo, no en la pantalla: el giroscopio sabe hacia dónde ves y se quedan donde las dejaste.
   La cámara nunca sale del teléfono: no se manda ni se guarda un solo cuadro.

   Cómo está armado:
     · cabeza    — un Object3D que gira con el giroscopio (o con el dedo en la vista normal); de ella cuelgan los ojos y la
                   imagen de la cámara (que se mueve con tu cabeza, como en la vida real);
     · ventanas  — cada una en coordenadas de esfera (rumbo, altura, distancia), así moverlas y la inercia son sumas;
     · punteros  — la mano (manos.js) o el ratón/dedo; un pellizco agarra lo que la mano lleva apuntando de corrido. */
import * as THREE from 'three';
import { prepararApps, PAL, redondo } from './apps.js';
import { crearManos } from './manos.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const AJ_LLAVE = 'aire-ajustes-v1';
const AJ = Object.assign({ sep: 0, zoom: 1, fovCam: 68 }, (() => { try{ return JSON.parse(localStorage.getItem(AJ_LLAVE) || '{}'); }catch{ return {}; } })());
const guardarAj = () => { try{ localStorage.setItem(AJ_LLAVE, JSON.stringify(AJ)); }catch{} };

/* ── el sonido: corto y bajito, uno por evento ── */
let AC = null; const SON = {};
async function despertarAudio(){
  if(!AC){ AC = new (window.AudioContext || window.webkitAudioContext)();
    await Promise.all(['toque', 'whoosh', 'ding'].map(async n => { try{ SON[n] = await AC.decodeAudioData(await (await fetch(`sonidos/${n}.wav`)).arrayBuffer()); }catch{} })); }
  if(AC.state === 'suspended') AC.resume().catch(() => {});
}
function sonar(n, vol = .25, tono = 1){ if(!AC || !SON[n]) return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = SON[n]; s.playbackRate.value = tono; g.gain.value = vol; s.connect(g); g.connect(AC.destination); s.start(); }

/* ── la escena ── */
const lienzo = $('#gl');
const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
R.outputColorSpace = THREE.SRGBColorSpace;
const escena = new THREE.Scene();
const cabeza = new THREE.Object3D(); escena.add(cabeza);
const ojoM = new THREE.PerspectiveCamera(60, 1, .05, 100), ojoI = ojoM.clone(), ojoD = ojoM.clone();
ojoI.position.x = -.031; ojoD.position.x = .031; cabeza.add(ojoM, ojoI, ojoD);
escena.add(new THREE.AmbientLight('#ffffff', 1));

/* la cámara de atrás, de fondo, pegada a la cabeza */
const video = $('#cam');
const DFONDO = 30;
const texCam = new THREE.VideoTexture(video); texCam.colorSpace = THREE.SRGBColorSpace;
const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texCam, depthWrite: false, toneMapped: false }));
fondo.position.z = -DFONDO; fondo.renderOrder = -10; fondo.visible = false; cabeza.add(fondo);
let camAspecto = 16 / 9;
function medirFondo(aspectoVista){
  /* sin cámara, la «imagen» imaginaria tiene la forma de la vista: así se ve todo el campo y se maneja igual */
  camAspecto = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : (aspectoVista || camAspecto);
  const t = tangentes(); fondo.scale.set(2 * DFONDO * t.h, 2 * DFONDO * t.v, 1);
}
/* AJ.fovCam es el campo de la cámara por su lado LARGO (un teléfono ve ~68°): acostado es el ancho, parado es el alto */
function tangentes(){
  const l = Math.tan(THREE.MathUtils.degToRad(AJ.fovCam) / 2) / AJ.zoom;
  return camAspecto >= 1 ? { h: l, v: l / camAspecto } : { h: l * camAspecto, v: l };
}
/* el campo de visión del ojo virtual se ajusta para que la imagen de la cámara llene la vista: así lo que ves por la
   cámara y lo que el puntero toca son el mismo lugar */
function ajustarOjo(ojo, aspecto){
  const { h: tH, v: tV } = tangentes();
  const v = aspecto > camAspecto ? Math.atan(tH / aspecto) : Math.atan(tV);
  ojo.fov = THREE.MathUtils.radToDeg(v * 2); ojo.aspect = aspecto; ojo.updateProjectionMatrix();
}

/* ── la cabeza: giroscopio, o el dedo cuando no hay ── */
const cabezaQ = new THREE.Quaternion(), giroOff = new THREE.Quaternion();
let hayGiro = false, mirada = { yaw: 0, pitch: 0 };
const _e = new THREE.Euler(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)), _z = new THREE.Vector3(0, 0, 1);
let giroCrudo = null;
addEventListener('deviceorientation', (e) => {
  if(e.alpha == null) return; hayGiro = true;
  const D = THREE.MathUtils.DEG2RAD, orient = (screen.orientation?.angle ?? window.orientation ?? 0) * D;
  _e.set(e.beta * D, e.alpha * D, -e.gamma * D, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(_e).multiply(_q1).multiply(_q0.setFromAxisAngle(_z, -orient));
  giroCrudo = q;
});
function rumboDe(q){ const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); return Math.atan2(f.x, -f.z); }
function recentrar(){
  if(giroCrudo){ giroOff.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rumboDe(giroCrudo)); }
  mirada = { yaw: 0, pitch: 0 };
  ventanas.forEach((v, i) => { v.yaw = (i - (ventanas.length - 1) / 2) * .62; v.pitch = .05; v.vel.set(0, 0); });
  sonar('whoosh', .2);
}
function actualizarCabeza(){
  if(hayGiro && giroCrudo) cabezaQ.copy(giroOff).multiply(giroCrudo);
  else cabezaQ.setFromEuler(new THREE.Euler(mirada.pitch, mirada.yaw, 0, 'YXZ'));
  cabeza.quaternion.copy(cabezaQ); cabeza.updateMatrixWorld(true);
}

/* ── texturas de lienzo ── */
function texLienzo(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { c, x: c.getContext('2d'), t }; }
/* la sombra: un rectángulo difuminado, igual para todas (se hace una vez) */
const texSombra = (() => { const L = texLienzo(256, 256); L.x.filter = 'blur(22px)'; L.x.fillStyle = 'rgba(0,0,0,.85)'; redondo(L.x, 40, 44, 176, 176, 30); L.x.fill(); L.t.needsUpdate = true; return L.t; })();

/* ── las ventanas ── */
const BARRA = 92, ANCHO_M = .78;   // alto de la barra de arriba (px) y ancho de una ventana de 1024 px (metros)
const ventanas = [];
let A = null, orden = 0;
function posEsfera(yaw, pitch, d, v = new THREE.Vector3()){ return v.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, -Math.cos(yaw) * Math.cos(pitch) * d); }
function abrir(id, { yaw, pitch } = {}){
  const ya = ventanas.find(v => v.def.id === id && !v.cerrando);
  if(ya){ enfocar(ya); sonar('toque', .2, 1.2); return ya; }
  const def = A.lista.find(a => a.id === id); if(!def) return null;
  const app = def.crear(), W = def.w, H = def.h + BARRA, L = texLienzo(W, H);
  const mW = ANCHO_M * W / 1024, mH = mW * H / W;
  const g = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(mW, mH), new THREE.MeshBasicMaterial({ map: L.t, transparent: true, toneMapped: false }));
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(mW * 1.25, mH * 1.25), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, opacity: .55, depthWrite: false }));
  sombra.position.set(.015, -.035, -.05); g.add(sombra, panel); escena.add(g);
  /* donde caen: frente a donde ves, un poco corridas para que no se encimen */
  const r = rumboDe(cabezaQ), n = ventanas.filter(v => !v.cerrando).length;
  const v = { def, app, L, g, panel, sombra, mW, mH, W, H, yaw: yaw ?? r + [0, .5, -.5, 1, -1, .25, -.25, .75][n % 8], pitch: pitch ?? .05 + (n % 2) * .02,
    d: 1.45, escala: 1, vel: new THREE.Vector2(), nace: performance.now(), cerrando: 0, orden: ++orden, hover: '', sucio: true };
  panel.userData.v = v; ventanas.push(v); sonar('whoosh', .22, 1.1);
  return v;
}
function enfocar(v){ v.orden = ++orden; }
function cerrar(v){ if(v.cerrando) return; v.cerrando = performance.now(); v.app.cerrar?.(); sonar('ding', .18, .9); }
function pintarVentana(v){
  const { x, c } = v.L, W = c.width, H = c.height;
  x.clearRect(0, 0, W, H);
  redondo(x, 0, 0, W, H, 34); x.fillStyle = PAL.fondo; x.fill();
  x.save(); redondo(x, 0, 0, W, H, 34); x.clip();
  x.fillStyle = v.hover === 'barra' || v.agarrada ? '#4A3628' : PAL.barra; x.fillRect(0, 0, W, BARRA);
  x.drawImage(A.icono(v.def.icono, PAL.naranja), 28, 22, 48, 48);
  x.fillStyle = PAL.tinta; x.font = '800 38px system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(v.def.titulo, 92, BARRA / 2 + 2);
  x.drawImage(A.icono('grip-horizontal', PAL.tenue), W / 2 - 28, 20, 56, 56);
  /* cerrar: un círculo que se pone naranja cuando lo apuntas */
  x.beginPath(); x.arc(W - 52, BARRA / 2, 30, 0, 7); x.fillStyle = v.hover === 'cerrar' ? PAL.naranja : 'rgba(247,240,228,.12)'; x.fill();
  x.drawImage(A.icono('x'), W - 72, BARRA / 2 - 20, 40, 40);
  x.translate(0, BARRA); v.app.dibujar(x, W, H - BARRA, performance.now()); x.setTransform(1, 0, 0, 1, 0, 0);
  /* la esquina para agrandar */
  x.strokeStyle = v.hover === 'esquina' || v.estirando ? PAL.naranja : 'rgba(247,240,228,.45)'; x.lineWidth = 6; x.lineCap = 'round';
  for(const k of [0, 1, 2]){ x.beginPath(); x.moveTo(W - 22 - k * 16, H - 14); x.lineTo(W - 14, H - 22 - k * 16); x.stroke(); }
  x.restore();
  redondo(x, 2, 2, W - 4, H - 4, 32); x.strokeStyle = v.orden === orden ? 'rgba(226,102,26,.7)' : 'rgba(247,240,228,.14)'; x.lineWidth = 4; x.stroke();
  v.L.t.needsUpdate = true;
}
/* en qué parte de la ventana cae un punto (px del lienzo) */
function zona(v, px, py){
  if(py < BARRA) return Math.hypot(px - (v.W - 52), py - BARRA / 2) < 44 ? 'cerrar' : 'barra';
  if(px > v.W - 90 && py > v.H - 90) return 'esquina';
  return 'contenido';
}

/* ── el muelle: la barra de apps, abajo; sigue tu rumbo con calma ── */
const MUELLE = { yaw: 0, pitch: -.42, d: 1.2 };
let muelle = null;
function crearMuelle(){
  const n = A.lista.length, W = 150 * n + 40, H = 190, L = texLienzo(W, H), mW = .11 * n + .03;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(mW, mW * H / W), new THREE.MeshBasicMaterial({ map: L.t, transparent: true, toneMapped: false }));
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(mW * 1.15, mW * H / W * 1.6), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, opacity: .5, depthWrite: false }));
  sombra.position.set(0, -.02, -.04);
  const g = new THREE.Group(); g.add(sombra, panel); escena.add(g);
  muelle = { g, panel, L, W, H, n, hover: -1, firma: '' }; panel.userData.muelle = true;
}
function pintarMuelle(){
  const { x, c } = muelle.L, firma = muelle.hover + '|' + ventanas.filter(v => !v.cerrando).map(v => v.def.id).join();
  if(firma === muelle.firma) return; muelle.firma = firma;
  x.clearRect(0, 0, c.width, c.height);
  redondo(x, 4, 4, c.width - 8, c.height - 8, 60); x.fillStyle = PAL.fondo; x.fill(); x.strokeStyle = 'rgba(247,240,228,.14)'; x.lineWidth = 4; x.stroke();
  A.lista.forEach((a, i) => {
    const cx = 20 + 150 * i + 75, abierta = ventanas.some(v => v.def.id === a.id && !v.cerrando), h = muelle.hover === i;
    redondo(x, cx - 58, 30 - (h ? 8 : 0), 116, 116, 34); x.fillStyle = h ? PAL.naranja : abierta ? '#4A3628' : 'rgba(247,240,228,.08)'; x.fill();
    x.drawImage(A.icono(a.icono, h ? PAL.tinta : abierta ? PAL.naranja : PAL.tinta), cx - 32, 56 - (h ? 8 : 0), 64, 64);
    if(abierta){ x.beginPath(); x.arc(cx, 166, 7, 0, 7); x.fillStyle = PAL.naranja; x.fill(); }
  });
  muelle.L.t.needsUpdate = true;
}

/* ── los punteros ── */
const ray = new THREE.Raycaster(), _o = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3();
const punteros = new Map();   // id → { objetivo, desde, previo, previoHasta, accion, ... , aro }
function aro(){ const m = new THREE.Mesh(new THREE.RingGeometry(.007, .011, 32), new THREE.MeshBasicMaterial({ color: '#F7F0E4', depthTest: false, transparent: true })); m.renderOrder = 20; escena.add(m); return m; }
/* lo que hay bajo un rayo: el muelle o la ventana de más adelante */
function bajoRayo(o, d){
  ray.set(o, d);
  const mallas = ventanas.filter(v => !v.cerrando).map(v => v.panel); if(muelle) mallas.push(muelle.panel);
  const hits = ray.intersectObjects(mallas, false);
  if(!hits.length) return null;
  const h = hits[0], uv = h.uv;
  if(h.object.userData.muelle){ const i = Math.floor((uv.x * muelle.W - 20) / 150); return { tipo: 'muelle', i: Math.max(0, Math.min(muelle.n - 1, i)), punto: h.point, clave: 'm' + i }; }
  const v = h.object.userData.v, px = uv.x * v.W, py = (1 - uv.y) * v.H, z = zona(v, px, py);
  return { tipo: 'ventana', v, px, py, z, punto: h.point, clave: v.def.id + ':' + (z === 'contenido' ? 'c' : z) };
}
const ang = (d) => ({ yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) });

function rayoDeMano(p){
  /* el punto de la mano en la imagen de la cámara → el mismo punto en el plano de fondo → rayo desde los ojos */
  _p.set((p.x - .5) * fondo.scale.x, (.5 - p.y) * fondo.scale.y, -DFONDO); cabeza.localToWorld(_p);
  cabeza.getWorldPosition(_o); return { o: _o.clone(), d: _p.sub(_o).normalize().clone() };
}
let raton = null;   // { x, y (px), abajo, id }
function rayoDeRaton(){
  const r = lienzo.getBoundingClientRect(); let nx = (raton.x - r.left) / r.width, ny = (raton.y - r.top) / r.height, ojo = ojoM;
  if(doble){ ojo = nx < .5 ? ojoI : ojoD; nx = (nx % .5) * 2; }
  ray.setFromCamera(new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1)), ojo); return { o: ray.ray.origin.clone(), d: ray.ray.direction.clone() };
}

function procesarPuntero(id, rayo, pellizco, ahora, esRaton){
  let P = punteros.get(id);
  if(!P){ P = { objetivo: null, clave: '', desde: ahora, previo: null, previoHasta: 0, accion: null, pellizco: false, aro: aro(), ultYaw: 0, ultPitch: 0, ultT: ahora }; punteros.set(id, P); }
  P.visto = ahora;
  const b = bajoRayo(rayo.o, rayo.d);
  const clave = b?.clave || '';
  if(clave !== P.clave){
    /* lo que tenía apuntado de corrido queda como «previo» un ratito: si el pellizco lo movió un poco, aún cuenta */
    if(P.objetivo && ahora - P.desde > 300){ P.previo = P.objetivo; P.previoHasta = ahora + 260; }
    P.objetivo = b; P.clave = clave; P.desde = ahora;
  } else P.objetivo = b;
  const a = ang(rayo.d);
  /* el aro: donde apunta la mano */
  P.aro.position.copy(b ? b.punto : rayo.o.clone().addScaledVector(rayo.d, 1.4)); P.aro.quaternion.copy(cabezaQ);
  P.aro.material.color.set(pellizco ? PAL.naranja : '#F7F0E4'); P.aro.scale.setScalar(pellizco ? .75 : 1);
  P.aro.visible = !esRaton || doble;

  if(pellizco && !P.pellizco){
    /* empieza el pellizco: se agarra lo que lleva apuntado de corrido (250 ms), o lo previo si se resbaló */
    let t = null;
    if(esRaton || (b && ahora - P.desde >= 200)) t = b;
    else if(P.previo && ahora < P.previoHasta) t = P.previo;
    P.accion = empezar(t, a, ahora, esRaton);
  } else if(pellizco && P.accion) seguir(P.accion, a, ahora);
  else if(!pellizco && P.pellizco && P.accion){ terminar(P.accion, ahora); P.accion = null; }
  P.pellizco = pellizco;
  return b;
}
function empezar(t, a, ahora, esRaton){
  if(!t) return esRaton ? { tipo: 'mirar', a0: a, m0: { ...mirada } } : null;
  if(t.tipo === 'muelle'){ sonar('toque', .25); abrir(A.lista[t.i].id); return { tipo: 'nada' }; }
  const v = t.v; enfocar(v); v.sucio = true;
  if(t.z === 'cerrar'){ cerrar(v); return { tipo: 'nada' }; }
  if(t.z === 'barra'){ sonar('toque', .18, .9); v.agarrada = true; v.vel.set(0, 0); return { tipo: 'mover', v, dy: v.yaw - a.yaw, dp: v.pitch - a.pitch, ult: a, t: ahora }; }
  if(t.z === 'esquina'){ sonar('toque', .18, 1.3); v.estirando = true; const c = { yaw: v.yaw, pitch: v.pitch };
    return { tipo: 'estirar', v, c, s0: v.escala, r0: Math.max(.05, Math.hypot((a.yaw - c.yaw) * Math.cos(c.pitch), a.pitch - c.pitch)) }; }
  v.app.apretado = null;
  const tocó = v.app.tocar(t.px, t.py - BARRA); if(tocó) sonar('toque', .14, 1.5);
  return { tipo: 'contenido', v, ult: a };
}
function seguir(ac, a, ahora){
  if(ac.tipo === 'mover'){
    const v = ac.v, dt = Math.max(.001, (ahora - ac.t) / 1000);
    const ny = a.yaw + ac.dy, np = THREE.MathUtils.clamp(a.pitch + ac.dp, -1.1, 1.1);
    /* la velocidad suavizada es la que se lleva al soltar: la inercia */
    v.vel.x = v.vel.x * .6 + (ny - v.yaw) / dt * .4; v.vel.y = v.vel.y * .6 + (np - v.pitch) / dt * .4;
    v.yaw = ny; v.pitch = np; ac.t = ahora;
  } else if(ac.tipo === 'estirar'){
    const r = Math.hypot((a.yaw - ac.c.yaw) * Math.cos(ac.c.pitch), a.pitch - ac.c.pitch);
    ac.v.escala = THREE.MathUtils.clamp(ac.s0 * r / ac.r0, .55, 2.2);
  } else if(ac.tipo === 'contenido'){
    /* deslizar dentro de la ventana (leer, pasar fotos): el ángulo se vuelve pixeles del lienzo */
    const v = ac.v, k = v.W / (2 * Math.atan(v.mW * v.escala / 2 / v.d));
    const dx = (a.yaw - ac.ult.yaw) * k, dy = -(a.pitch - ac.ult.pitch) * k;
    if(Math.abs(dx) + Math.abs(dy) > .5){ v.app.arrastrar(dx, dy); ac.ult = a; }
  } else if(ac.tipo === 'mirar'){
    mirada.yaw = ac.m0.yaw - (a.yaw - ac.a0.yaw) * .9; mirada.pitch = THREE.MathUtils.clamp(ac.m0.pitch - (a.pitch - ac.a0.pitch) * .9, -1.2, 1.2);
  }
}
function terminar(ac){
  if(ac.tipo === 'mover'){ ac.v.agarrada = false; ac.v.sucio = true; const s = Math.hypot(ac.v.vel.x, ac.v.vel.y); if(s > 2.5) ac.v.vel.multiplyScalar(2.5 / s); if(s > .6) sonar('whoosh', .12, 1.3); }
  if(ac.tipo === 'estirar'){ ac.v.estirando = false; ac.v.sucio = true; }
}

/* ── el cuadro ── */
let doble = false, corriendo = false, manos = null, ultT = performance.now();
const diag = { cps: 0, cuadros: 0, desde: performance.now(), manos: 0, mp: 0, hz: 0 };
window.__aire = { abrir: (id) => abrir(id), ventanas: () => ventanas.filter(v => !v.cerrando).map(v => ({ id: v.def.id, yaw: v.yaw, pitch: v.pitch, escala: v.escala, enfocada: v.orden === orden })), diag, recentrar };

/* para las pruebas (la persona simulada): dónde cae en pantalla un punto de una ventana o del muelle, y qué punto de la
   imagen de la cámara corresponde a un punto de la pantalla (para mandar una mano falsa ahí) */
window.__aire.enPantalla = (id, u, v) => {
  const p = new THREE.Vector3();
  if(id === 'muelle'){ muelle.panel.updateMatrixWorld(true); const g = muelle.panel.geometry.parameters; p.set((u - .5) * g.width, (.5 - v) * g.height, 0); muelle.panel.localToWorld(p); }
  else { const w = ventanas.find(x => x.def.id === id && !x.cerrando); if(!w) return null; w.panel.updateMatrixWorld(true); p.set((u - .5) * w.mW, (.5 - v) * w.mH, 0); w.panel.localToWorld(p); }
  p.project(ojoM); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
};
window.__aire.aImagen = (sx, sy) => {
  ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight * 2 - 1)), ojoM);
  const o = cabeza.worldToLocal(ray.ray.origin.clone()), d = ray.ray.direction.clone().transformDirection(cabeza.matrixWorld.clone().invert());
  const k = (-DFONDO - o.z) / d.z, X = o.x + d.x * k, Y = o.y + d.y * k;
  return { x: X / fondo.scale.x + .5, y: .5 - Y / fondo.scale.y };
};
const _pos = new THREE.Vector3();
function cuadro(){
  if(!corriendo) return; requestAnimationFrame(cuadro);
  const ahora = performance.now(), dt = Math.min(.05, (ahora - ultT) / 1000); ultT = ahora;
  actualizarCabeza();
  /* el muelle te sigue con calma cuando giras mucho */
  const rumbo = rumboDe(cabezaQ); let dif = rumbo - MUELLE.yaw; dif = Math.atan2(Math.sin(dif), Math.cos(dif));
  if(Math.abs(dif) > .55 || MUELLE.sigue){ MUELLE.sigue = Math.abs(dif) > .05; MUELLE.yaw += dif * Math.min(1, dt * 3); }
  muelle.g.position.copy(posEsfera(MUELLE.yaw, MUELLE.pitch, MUELLE.d)); muelle.g.lookAt(0, 0, 0);
  /* los punteros: manos, y si no hay, el ratón o el dedo */
  const vistos = new Set();
  const ps = window.__manosFalsas ? window.__manosFalsas.map((m, i) => ({ id: 'f' + i, ...m })) : manos?.leer(ahora) || [];
  for(const p of ps){ vistos.add(p.id); procesarPuntero(p.id, rayoDeMano(p), p.pellizco, ahora, false); }
  /* un toque rapidísimo (bajar y subir entre dos cuadros) cuenta igual: se recuerda hasta que un cuadro lo vea */
  if(raton && raton.x != null){ vistos.add('raton'); procesarPuntero('raton', rayoDeRaton(), raton.abajo || raton.pend, ahora, true); raton.pend = false; }
  for(const [id, P] of punteros) if(!vistos.has(id)){ if(P.accion) terminar(P.accion); escena.remove(P.aro); punteros.delete(id); }
  diag.manos = ps.length; diag.mp = manos?.ms || 0; diag.hz = manos?.hz || 0;
  /* lo que apunta cada puntero se ilumina */
  const hov = new Map(); let hm = -1;
  for(const P of punteros.values()){ const b = P.objetivo; if(b?.tipo === 'ventana') hov.set(b.v, b.z); if(b?.tipo === 'muelle') hm = b.i; }
  if(muelle.hover !== hm){ if(hm >= 0) sonar('toque', .05, 2); muelle.hover = hm; }
  pintarMuelle();
  /* las ventanas: inercia, orden, nacer y cerrar, y su dibujo sólo si algo cambió */
  const vivas = ventanas.filter(v => !v.cerrando).sort((a, b) => a.orden - b.orden);
  for(let i = ventanas.length - 1; i >= 0; i--){
    const v = ventanas[i];
    const hv = hov.get(v) || ''; if(hv !== v.hover){ v.hover = hv; v.sucio = true; }
    if(!v.agarrada && (v.vel.x || v.vel.y)){ v.yaw += v.vel.x * dt; v.pitch = THREE.MathUtils.clamp(v.pitch + v.vel.y * dt, -1.1, 1.1); const f = Math.exp(-dt * 4); v.vel.multiplyScalar(f); if(v.vel.length() < .01) v.vel.set(0, 0); }
    const rango = vivas.indexOf(v), dMeta = v.cerrando ? v.d : 1.5 - (rango === vivas.length - 1 ? .08 : 0) - rango * .012;
    v.d += (dMeta - v.d) * Math.min(1, dt * 8);
    /* nace con un resorte corto; al cerrar se encoge y se va */
    const u = Math.min(1, (ahora - v.nace) / 380), nace = u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 2.2) * Math.exp(-u * 5.5);
    const c = v.cerrando ? Math.max(0, 1 - (ahora - v.cerrando) / 220) : 1;
    if(v.cerrando && c <= 0){ escena.remove(v.g); v.L.t.dispose(); v.panel.geometry.dispose(); ventanas.splice(i, 1); continue; }
    const s = v.escala * (.6 + .4 * nace) * (.7 + .3 * c) * (v.agarrada ? 1.03 : 1);
    v.g.position.copy(posEsfera(v.yaw, v.pitch, v.d, _pos)); v.g.lookAt(0, 0, 0); v.g.scale.setScalar(s);
    v.panel.material.opacity = Math.min(1, u * 2) * c; v.sombra.material.opacity = .55 * Math.min(1, u * 2) * c * (v.agarrada ? .7 : 1);
    v.sombra.position.set(.015, v.agarrada ? -.05 : -.035, v.agarrada ? -.08 : -.05);
    if(v.app.tick(ahora)) v.sucio = true;
    if(v.sucio){ v.sucio = false; pintarVentana(v); }
  }
  pintar();
  diag.cuadros++; if(ahora - diag.desde > 1000){ diag.cps = Math.round(diag.cuadros * 1000 / (ahora - diag.desde)); diag.cuadros = 0; diag.desde = ahora; if(Q.has('diag')) $('#diag').textContent = `${diag.cps} cps · manos ${diag.manos} · ${diag.hz.toFixed(0)} lect/s · ${diag.mp.toFixed(0)} ms`; }
}
function pintar(){
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if(lienzo.width !== Math.round(w * R.getPixelRatio()) || lienzo.height !== Math.round(h * R.getPixelRatio())) R.setSize(w, h, false);
  medirFondo(doble ? w / 2 / h : w / h);
  if(!doble){ R.setScissorTest(false); R.setViewport(0, 0, w, h); ajustarOjo(ojoM, w / h); R.render(escena, ojoM); return; }
  /* vista doble: un ojo por mitad; la separación corre cada imagen hacia afuera (o hacia adentro) para que cuadre con
     los lentes de tu visor */
  const m = w / 2, s = AJ.sep;
  R.setScissorTest(true); R.clear();
  ajustarOjo(ojoI, m / h); ajustarOjo(ojoD, m / h);
  R.setScissor(0, 0, m, h); R.setViewport(-s, 0, m, h); R.render(escena, ojoI);
  R.setScissor(m, 0, m, h); R.setViewport(m + s, 0, m, h); R.render(escena, ojoD);
  R.setScissorTest(false);
}

/* ── el dedo / el ratón ── */
lienzo.addEventListener('pointerdown', (e) => { despertarAudio(); raton = { x: e.clientX, y: e.clientY, abajo: true, pend: true }; lienzo.setPointerCapture?.(e.pointerId); });
lienzo.addEventListener('pointermove', (e) => { if(!raton) raton = { abajo: false }; raton.x = e.clientX; raton.y = e.clientY; });
const soltar = () => { if(raton) raton.abajo = false; };
lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
lienzo.addEventListener('pointerleave', (e) => { if(e.pointerType !== 'mouse' || !raton?.abajo) raton = null; });

/* ── arrancar ── */
async function camara(){
  try{
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
    video.srcObject = s; await video.play(); fondo.visible = true; document.body.classList.add('con-cam');
    video.addEventListener('resize', medirFondo);
    return true;
  }catch(e){ $('#aviso').textContent = 'Sin cámara: se ve el fondo oscuro y se maneja con el dedo.'; return false; }
}
async function entrar(modo){
  doble = modo === 'doble';
  document.body.classList.toggle('doble', doble);
  $('#inicio').hidden = true; $('#sesion').hidden = false;
  despertarAudio();
  R.setPixelRatio(Math.min(devicePixelRatio, doble ? 1.25 : 1.5));
  try{ if(doble){ await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('landscape'); } }catch{}
  try{ if(typeof DeviceOrientationEvent?.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); }catch{}
  try{ await navigator.wakeLock?.request('screen'); }catch{}
  if(!corriendo){ corriendo = true; ultT = performance.now(); requestAnimationFrame(cuadro); }
  if(!Q.has('sincam') && await camara()){ manos = await crearManos(video); if(manos.error) $('#aviso').textContent = 'Las manos no cargaron: usa el dedo.'; }
  setTimeout(() => { if(giroCrudo) recentrar(); }, 400);
}
function salir(){ doble = false; document.body.classList.remove('doble'); $('#inicio').hidden = false; $('#sesion').hidden = true; try{ document.exitFullscreen?.(); }catch{} }

A = await prepararApps({ base: './', audio: () => AC, ajustes: {
  sep: (d) => { if(d){ AJ.sep = THREE.MathUtils.clamp(AJ.sep + d, -80, 80); guardarAj(); $('#sep').value = AJ.sep; } return AJ.sep; },
  zoom: (d) => { if(d){ AJ.zoom = THREE.MathUtils.clamp(Math.round((AJ.zoom + d) * 100) / 100, .6, 1.6); guardarAj(); } return AJ.zoom; },
  recentrar,
} });
crearMuelle();
$('#sep').value = AJ.sep; $('#sepv').textContent = AJ.sep;
$('#sep').addEventListener('input', (e) => { AJ.sep = +e.target.value; $('#sepv').textContent = AJ.sep; guardarAj(); });
$('#b-doble').addEventListener('click', () => entrar('doble'));
$('#b-normal').addEventListener('click', () => entrar('normal'));
$('#b-salir').addEventListener('click', salir);
$('#b-centro').addEventListener('click', recentrar);
/* las tres de arranque, para que el cuarto no esté vacío */
for(const id of (Q.get('abrir') || 'reloj,notas,musica').split(',').filter(Boolean)) abrir(id);
if(Q.has('entrar')) entrar(Q.get('entrar') === 'doble' ? 'doble' : 'normal');
window.__aire.listo = true;
if('serviceWorker' in navigator && !Q.has('sinsw')) navigator.serviceWorker.register('sw.js').catch(() => {});
