/* ══════════════════════════════════════════════════════════════════════════
   EL MODO VTUBER (Carlos, 17 dic: «si un día prefiero usar un vtuber dale soporte»)
   ──────────────────────────────────────────────────────────────────────────
   Un avatar 3D (.vrm, el formato de VRoid, Booth y VRChat) que se mueve con TU cara: la webcam la sigue leyendo el
   mismo vigía de siempre (MediaPipe), y de ahí salen el giro de la cabeza, los parpadeos, la boca, la sonrisa y las
   cejas. El avatar se pinta en su propio lienzo y sale como un video más, así que el live, los clips, los marcos y la
   compu que repite lo usan igual que si fuera la cámara. Sin programas aparte.

   El de fábrica es la muestra de pixiv (arte/vtuber/CREDITOS.md); el tuyo se sube una vez y vive en la compu
   (IndexedDB), no en ningún servidor.
   ═════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { GLTFLoader } from '../../vr/vendor/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../vendor/three-vrm-3.4.4.module.min.js';

/* el de la casa (Carlos, 17 dic): pelo gris, ojos morados y playera de Grupo Mazi; receta en arte/vtuber/receta/mazi.py */
const MUESTRA = new URL('../arte/vtuber/mazi.vrm', import.meta.url).href;
const suave = (a, b, k) => a + (b - a) * k;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* el modelo propio, guardado en la compu */
function base() { return new Promise((ok, mal) => { const r = indexedDB.open('porra-vtuber', 1); r.onupgradeneeded = () => r.result.createObjectStore('archivos'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
export async function guardarModelo(archivo) { const db = await base(); await new Promise((ok, mal) => { const t = db.transaction('archivos', 'readwrite'); t.objectStore('archivos').put(archivo, 'vrm'); t.oncomplete = ok; t.onerror = () => mal(t.error); }); }
export async function leerModelo() { try { const db = await base(); return await new Promise((ok) => { const q = db.transaction('archivos').objectStore('archivos').get('vrm'); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); } catch { return null; } }
export async function borrarModelo() { try { const db = await base(); db.transaction('archivos', 'readwrite').objectStore('archivos').delete('vrm'); } catch {} }

/* el fondo de la casa: morado oscuro con una luz y cristalitos de colores */
function fondoMazi() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  const r = g.createRadialGradient(256, 190, 20, 256, 256, 380); r.addColorStop(0, '#3a1460'); r.addColorStop(.55, '#1d0b33'); r.addColorStop(1, '#0b0414');
  g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const x = Math.random() * 512, y = Math.random() * 512, s = 3 + Math.random() * 9;
    g.save(); g.translate(x, y); g.rotate(Math.random() * Math.PI); g.globalAlpha = .25 + Math.random() * .35; g.fillStyle = ['#AC27FF', '#C77DFF', '#7E1735', '#FFD23F'][i % 4];
    g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .55, 0); g.lineTo(0, s); g.lineTo(-s * .55, 0); g.closePath(); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class VTuber {
  constructor({ ancho = 640, alto = 480, fondo = 'mazi' } = {}) {
    this.lienzo = document.createElement('canvas'); this.lienzo.width = ancho; this.lienzo.height = alto;
    this.render = new THREE.WebGLRenderer({ canvas: this.lienzo, antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    this.render.setClearColor(0x000000, 0);
    this.render.setPixelRatio(1); this.render.setSize(ancho, alto, false); this.render.outputColorSpace = THREE.SRGBColorSpace;
    this.escena = new THREE.Scene();
    /* «suelta» (Carlos, 17 dic: «quítale el recuadro de la cámara si es el vtuber»): sin fondo, sólo ella */
    this.escena.background = fondo === 'verde' ? new THREE.Color('#00b140') : fondo === 'suelta' ? null : fondoMazi();
    this.camara = new THREE.PerspectiveCamera(26, ancho / alto, .05, 30);
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x4a2a6a, 1.4));
    const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.position.set(.6, 1.4, 1.6); this.escena.add(sol);
    const contra = new THREE.DirectionalLight(0xC77DFF, 1.2); contra.position.set(-1, 1.2, -1.2); this.escena.add(contra);
    this.reloj = new THREE.Clock(); this.e = { yaw: 0, pitch: 0, roll: 0, parp: 0, boca: 0, risa: 0, cejas: 0 }; this.proxParpadeo = 2;
  }
  /** Carga un .vrm (dirección, Blob o ArrayBuffer). Sin nada, el de fábrica. */
  async cargar(fuente = null) {
    const lector = new GLTFLoader(); lector.register((p) => new VRMLoaderPlugin(p));
    let gltf;
    if (fuente && typeof fuente !== 'string') { const buf = fuente instanceof ArrayBuffer ? fuente : await fuente.arrayBuffer(); gltf = await new Promise((ok, mal) => lector.parse(buf, '', ok, mal)); }
    else gltf = await lector.loadAsync(fuente || MUESTRA);
    const vrm = gltf.userData.vrm; if (!vrm) throw new Error('Ese archivo no es un VRM');
    if (this.vrm) { this.escena.remove(this.vrm.scene); VRMUtils.deepDispose(this.vrm.scene); }
    try { VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons?.(gltf.scene); } catch {}
    VRMUtils.rotateVRM0(vrm); vrm.scene.traverse((o) => { o.frustumCulled = false; });
    this.vrm = vrm; this.escena.add(vrm.scene);
    /* los brazos abajo (los modelos vienen en T) */
    const h = vrm.humanoid, hueso = (n) => h.getNormalizedBoneNode(n);
    hueso('leftUpperArm')?.rotation.set(0, 0, -1.2); hueso('rightUpperArm')?.rotation.set(0, 0, 1.2);
    hueso('leftLowerArm')?.rotation.set(0, 0, -.15); hueso('rightLowerArm')?.rotation.set(0, 0, .15);
    vrm.update(0); vrm.scene.updateMatrixWorld(true);
    /* la cámara de medio cuerpo, a la altura de la cara */
    const cabeza = new THREE.Vector3(); (h.getRawBoneNode('head') || vrm.scene).getWorldPosition(cabeza);
    /* de pie (más alto que ancho): cabeza y pecho, con el logo de la playera; acostado: medio cuerpo */
    if (this.lienzo.height > this.lienzo.width) { this.camara.position.set(0, cabeza.y, 1.6); this.camara.lookAt(0, cabeza.y - .1, 0); }
    else { this.camara.position.set(0, cabeza.y + .03, .95); this.camara.lookAt(0, cabeza.y - .03, 0); }
    this.nombre = vrm.meta?.name || 'VRM';
    return this;
  }
  /** De dónde lee la cara: el vigía de Porra (su estado trae gestos, giro y la matriz de la cabeza). */
  seguir(vigia, { espejo = true } = {}) { this.vigia = vigia; this.espejo = espejo; return this; }
  /** Un cuadro: lee la cara, suaviza, mueve huesos y gestos, y pinta. */
  paso() {
    const dt = Math.min(.1, this.reloj.getDelta()), t = this.reloj.elapsedTime, v = this.vrm; if (!v) return;
    const st = this.vigia?.estado || {}, gs = st.gestos || {}, hay = !!st.cara, e = this.e, k = 1 - Math.pow(.0006, dt);
    /* el giro de la cabeza: de la matriz de MediaPipe si viene, si no del cálculo de la nariz */
    let yaw = 0, pitch = 0, roll = 0;
    if (hay && st.matriz) { const m = new THREE.Matrix4().fromArray(st.matriz), r = new THREE.Euler().setFromRotationMatrix(m, 'YXZ'); yaw = r.y; pitch = r.x; roll = r.z; }
    else if (hay) yaw = -(st.yaw || 0) * 1.2;
    if (this.espejo) { yaw = -yaw; roll = -roll; }
    e.yaw = suave(e.yaw, cl(yaw, -.8, .8), k); e.pitch = suave(e.pitch, cl(pitch, -.6, .6), k); e.roll = suave(e.roll, cl(roll, -.6, .6), k);
    /* los gestos; sin cara, parpadea solo y respira */
    let parp = gs.parp || 0; if (!hay) { if (t > this.proxParpadeo) { this.parpadeo = t; this.proxParpadeo = t + 2 + Math.random() * 4; } parp = t - (this.parpadeo || -9) < .12 ? 1 : 0; }
    e.parp = suave(e.parp, parp > .45 ? 1 : parp * 1.4, 1 - Math.pow(.00001, dt)); e.boca = suave(e.boca, hay ? cl((gs.jaw || 0) * 1.6) : 0, k);
    e.risa = suave(e.risa, hay ? cl(((gs.smile || 0) - .15) * 1.5) : 0, k); e.cejas = suave(e.cejas, hay ? cl(((gs.cejas || 0) - .2) * 1.6) : 0, k);
    const h = v.humanoid, hueso = (n) => h.getNormalizedBoneNode(n);
    const cuello = hueso('neck'), cab = hueso('head'), pecho = hueso('chest') || hueso('spine');
    if (cuello) cuello.rotation.set(e.pitch * .4, e.yaw * .4, e.roll * .4);
    if (cab) cab.rotation.set(e.pitch * .6, e.yaw * .6, e.roll * .6);
    /* respirar y mecerse un poquito, como VTuber de verdad */
    if (pecho) pecho.rotation.set(Math.sin(t * 1.6) * .02, e.yaw * .15, Math.sin(t * .7) * .02 + e.roll * .1);
    const ex = v.expressionManager;
    if (ex) { ex.setValue('blink', cl(e.parp)); ex.setValue('aa', cl(e.boca)); ex.setValue('happy', cl(e.risa * .9)); ex.setValue('surprised', cl(e.cejas * (1 - e.risa))); }
    v.update(dt); this.render.render(this.escena, this.camara);
  }
  /** El avatar listo para pintarse tal cual, con su transparencia: el lienzo mismo, vestido de video (el live y los
      clips leen videoWidth, videoHeight y readyState). Así no pasa por un video que perdería la transparencia. */
  fuente() {
    const correr = () => { if (this.parado) return; this.paso(); this.hilo = requestAnimationFrame(correr); }; correr();
    const c = this.lienzo; Object.defineProperties(c, { videoWidth: { get: () => c.width }, videoHeight: { get: () => c.height }, readyState: { get: () => 4 } });
    return c;
  }
  /** El avatar como video (para el live, los clips y la compu que repite). */
  async video(fps = 30) {
    const correr = () => { if (this.parado) return; this.paso(); this.hilo = requestAnimationFrame(correr); }; correr();
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = this.lienzo.captureStream(fps);
    await v.play().catch(() => {}); this.vid = v; return v;
  }
  parar() { this.parado = true; cancelAnimationFrame(this.hilo); this.vid?.srcObject?.getTracks().forEach((t) => t.stop()); try { if (this.vrm) VRMUtils.deepDispose(this.vrm.scene); this.render.dispose(); } catch {} }
}
