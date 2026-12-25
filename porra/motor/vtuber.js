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
/* pega a un hueso un objeto medido en la pose de reposo: usa la matriz de reposo del hueso (la que guarda el
   esqueleto), no la de este cuadro, así queda igual aunque ella esté respirando o volteando cuando se arma */
let reposo = null;
const pegar = (obj, hueso) => { obj.updateMatrixWorld(true); const inv = reposo?.get(hueso);
  if (inv) obj.applyMatrix4(inv); else { hueso.updateMatrixWorld(true); obj.applyMatrix4(hueso.matrixWorld.clone().invert()); } hueso.add(obj); };
const medirReposo = (escena) => { reposo = new Map(); escena.traverse((o) => { const sk = o.isSkinnedMesh && o.skeleton; if (sk) sk.bones.forEach((b, i) => { if (!reposo.has(b)) reposo.set(b, sk.boneInverses[i].clone().premultiply(o.bindMatrix.clone()).invert().invert()); }); }); };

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
    this.camBase = [this.camara.position.clone(), this.camara.quaternion.clone()];
    this.nombre = vrm.meta?.name || 'VRM';
    /* hacia dónde mira: un punto cerca de la cámara que se mueve a saltitos, como ojos de verdad */
    this.mira = new THREE.Object3D(); this.escena.add(this.mira); if (vrm.lookAt) { vrm.lookAt.target = this.mira; vrm.lookAt.autoUpdate = true; }
    this.proxMirada = 0; this.miraOff = new THREE.Vector3();
    medirReposo(vrm.scene);
    try { this.formas(); } catch (e) { console.warn('Porra: sin formas', e); this.morfos = null; }
    if (this.nombre === 'Mazi') try { this.adornos(); } catch (e) { console.warn('Porra: sin adornos', e); }
    this.forma({ busto: this.nivelCurvas ?? 0, ...(this.fInicial || {}) });
    return this;
  }
  /** LA FORMA DEL CUERPO (Carlos, 17 dic): busto («Curvas»), cintura y cadera, cada una con su control. Va como
      formas de malla (morph targets) que mueven los puntos del cuerpo Y de la ropa a la vez, así la playera sigue el
      cuerpo en vez de que un hueso inflado la estire. Las medidas salen de los huesos del propio modelo. */
  formas() {
    const v = this.vrm, h = v.humanoid, y = (n) => h.getRawBoneNode(n)?.getWorldPosition(new THREE.Vector3()).y;
    const esc = (y('head') || 1.386) / 1.386, yPecho = (y('upperChest') ?? y('chest') ?? 1.18 * esc) - .016 * esc;
    const yCint = ((y('chest') ?? 1.07 * esc) + (y('hips') ?? .91 * esc)) / 2, yCad = (y('leftUpperLeg') ?? .868 * esc) - .028 * esc;
    const g = (d, s) => Math.exp(-(d * d) / (2 * s * s)), paso = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    /* cuánto se mueve un punto (x, y, z) con cada forma al 100 %; «tela» = la playera, que cuelga del busto */
    this.despl = {
      busto: (x, y, z, tela) => { if (Math.abs(x) > .17 * esc) return [0, 0, 0];
        const f = paso(-.02 * esc, .08 * esc, z), b = g(Math.abs(x) - .065 * esc, .045 * esc) * g(y - yPecho, .05 * esc);
        /* la playera suelta cae desde el busto: abajo de él también se va hacia adelante, cada vez menos */
        const cae = tela && y < yPecho ? g(Math.abs(x) - .05 * esc, .07 * esc) * (1 - paso(yPecho, yPecho - .3 * esc, y) * .55) : 0;
        const k = Math.max(b, cae) * f * (1 - paso(.085 * esc, .135 * esc, Math.abs(x))) * .05 * esc; return [Math.sign(x) * k * .22, -k * .18, k]; },
      cintura: (x, y, z, tela) => { if (Math.abs(x) > .22 * esc) return [0, 0, 0]; const k = g(y - yCint, .065 * esc) * .3; return [x * k, 0, z * k * (z < 0 ? .3 : .1)]; },
      /* el rebote: el busto sube y baja un poquito (lo mueve un resorte en paso()) */
      rebote: (x, y, z) => { if (Math.abs(x) > .17 * esc) return [0, 0, 0]; const k = g(Math.abs(x) - .065 * esc, .05 * esc) * g(y - yPecho, .055 * esc) * paso(-.02 * esc, .08 * esc, z) * (1 - paso(.085 * esc, .135 * esc, Math.abs(x))) * .018 * esc; return [0, k, k * .3]; },
      cadera: (x, y, z) => { if (Math.abs(x) > .26 * esc) return [0, 0, 0]; const k = g(y - yCad, (y > yCad ? .07 : .13) * esc) * .26; return [x * k, 0, z < 0 ? z * k * .9 : z * k * .25]; },
    };
    this.morfos = []; const nombres = ['busto', 'cintura', 'cadera', 'rebote'], W = new THREE.Vector3();
    const brazos = new Set(); for (const l of ['left', 'right']) for (const n of ['Shoulder', 'UpperArm', 'LowerArm', 'Hand']) { const b = h.getRawBoneNode(l + n); if (b) b.traverse((x) => brazos.add(x)); }
    v.scene.traverse((o) => {
      if (!o.isSkinnedMesh || !o.geometry?.attributes?.position) return;
      const mats = [].concat(o.material).map((m) => m.name || '').join(' ');
      if (/face|eye|hair/i.test(mats + ' ' + o.name) || o.geometry.morphAttributes.position?.length) return;
      const geo = o.geometry, pa = geo.attributes.position, tela = /tops|shirt|jacket|coat|hoodie/i.test(mats);
      /* lo que se mueve con los brazos no se toca: si no, la manga se abre al doblar el brazo */
      const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, huesos = o.skeleton?.bones || [], esBrazo = huesos.map((b) => brazos.has(b));
      const libre = (i) => { if (!si || !sw) return 1; let w = 0; for (let k = 0; k < 4; k++) if (esBrazo[si.getComponent(i, k)]) w += sw.getComponent(i, k); return 1 - cl(w * 1.5); };
      geo.morphTargetsRelative = true; const posM = [];
      for (const n of nombres) {
        const d = new Float32Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) { W.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); const r = this.despl[n](W.x, W.y, W.z, tela), l = libre(i); d[i * 3] = r[0] * l; d[i * 3 + 1] = r[1] * l; d[i * 3 + 2] = r[2] * l; }
        const at = new THREE.Float32BufferAttribute(d, 3); at.name = n; posM.push(at);
      }
      /* sólo posiciones: con normales calculadas aparte, la manga se pintaba abierta (el sombreado de caricatura no
         necesita más) */
      geo.morphAttributes.position = posM;
      o.updateMorphTargets(); o.morphTargetInfluences.fill(0); this.morfos.push({ o, tela });
    });
  }
  /** Busto, cintura y cadera, de 0 a 1 (cintura y cadera: .5 es como viene). Mueve la malla y vuelve a acomodar el
      collar sobre el pecho nuevo para que no se meta en la playera. */
  forma({ busto = this.f?.busto ?? 0, cintura = this.f?.cintura ?? .5, cadera = this.f?.cadera ?? .5 } = {}) {
    this.f = { busto: cl(busto), cintura: cl(cintura), cadera: cl(cadera) }; if (!this.morfos) return;
    const inf = [this.f.busto, (this.f.cintura - .5) * 2, (this.f.cadera - .5) * 2];
    for (const { o } of this.morfos) inf.forEach((x, i) => { o.morphTargetInfluences[i] = x; });
    if (this.nombre === 'Mazi') try { this.collar(); } catch (e) { console.warn('Porra: sin collar', e); }
  }
  /** «Curvas» de antes: el busto. */
  curvas(c = 0) { this.nivelCurvas = cl(c); this.forma({ busto: c }); }
  /** LOS ADORNOS DE LA DE LA CASA (Carlos, 17 dic): un pelito parado arriba (ahoge) y cristales de la casa flotando
      alrededor; el collar va aparte porque se vuelve a acomodar cuando cambia el cuerpo. */
  adornos() {
    const v = this.vrm, raw = (n) => v.humanoid.getRawBoneNode(n), W = new THREE.Vector3(), pelo = [];
    v.scene.updateMatrixWorld(true);
    v.scene.traverse((o) => { if (!o.isMesh || !/hair/i.test(o.name + (o.parent?.name || '')) || !o.geometry?.attributes?.position) return; const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i += 2) { W.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pelo.push(W.x, W.y, W.z); } });
    /* el pelito parado: sale de lo más alto del pelo y se enrosca hacia adelante */
    let top = null; for (let i = 0; i < pelo.length; i += 3) if (Math.abs(pelo[i]) < .03 && (!top || pelo[i + 1] > top.y)) top = new THREE.Vector3(pelo[i], pelo[i + 1], pelo[i + 2]);
    if (top) { const cur = new THREE.CatmullRomCurve3([top.clone().add(new THREE.Vector3(0, -.012, 0)), top.clone().add(new THREE.Vector3(.004, .035, -.01)), top.clone().add(new THREE.Vector3(.018, .07, .005)), top.clone().add(new THREE.Vector3(.04, .075, .035)), top.clone().add(new THREE.Vector3(.05, .06, .05))]);
      const geo = new THREE.TubeGeometry(cur, 32, .0055, 8, false), pa = geo.attributes.position, cen = new THREE.Vector3(), P = new THREE.Vector3();
      for (let i = 0; i < pa.count; i++) { const u = Math.floor(i / 9) / 32; P.fromBufferAttribute(pa, i); cen.copy(cur.getPointAt(Math.min(1, u))); P.sub(cen).multiplyScalar(1 - u * .8).add(cen); pa.setXYZ(i, P.x, P.y, P.z); }
      geo.computeVertexNormals(); const ah = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: 0xb4b4c2 }));
      this.ahoge = new THREE.Group(); this.ahoge.position.copy(top); ah.position.sub(top); this.ahoge.add(ah); pegar(this.ahoge, raw('head')); }
    /* los cristales de la casa, flotando alrededor */
    this.cristales = []; const mat = new THREE.MeshStandardMaterial({ color: 0xAC27FF, emissive: 0x6A12C9, emissiveIntensity: .7, roughness: .15, metalness: .3, transparent: true, opacity: .92 });
    [[-.26, .1], [.28, .14], [-.32, -.08], [.33, -.04], [-.22, -.26], [.24, -.22]].forEach(([x, y], i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.014 + (i % 3) * .004), mat); m.scale.y = 1.6; this.escena.add(m); this.cristales.push({ m, f: i * 1.7, x, y }); });
  }
  /** EL COLLAR (Carlos, 17 dic: «solo 1 pluma al collar y que no se estampe con la camisa»): una cadena de
      eslabones que cae sobre el pecho y una sola pluma. Se mide contra el cuerpo YA con su forma (busto, cintura) y
      la pluma se inclina sobre el pecho lo que haga falta para quedar siempre por fuera de la playera. */
  collar() {
    const v = this.vrm, h = v.humanoid, raw = (n) => h.getRawBoneNode(n), W = new THREE.Vector3(), pecho = raw('upperChest') || raw('chest');
    if (this.collarObj) { for (const o of this.collarObj) { o.parent?.remove(o); o.geometry?.dispose(); o.traverse?.((x) => x.geometry?.dispose()); } }
    this.collarObj = []; this.plumas = [];
    /* los puntos del cuerpo y la ropa en reposo, con la forma de ahorita encima */
    const inf = this.f ? [this.f.busto, (this.f.cintura - .5) * 2, (this.f.cadera - .5) * 2] : [0, 0, 0], pts = [];
    v.scene.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position || /hair|face/i.test(o.name + (o.parent?.name || '')) || this.collarObj.includes(o)) return;
      if (!o.isSkinnedMesh) return; const pa = o.geometry.attributes.position, mp = o.geometry.morphAttributes.position, propio = this.morfos?.some((m) => m.o === o);
      for (let i = 0; i < pa.count; i++) { W.fromBufferAttribute(pa, i); if (propio && mp) for (let k = 0; k < 3; k++) if (inf[k]) { W.x += mp[k].getX(i) * inf[k]; W.y += mp[k].getY(i) * inf[k]; W.z += mp[k].getZ(i) * inf[k]; }
        W.applyMatrix4(o.matrixWorld); if (W.y > .95 && W.y < 1.45 && Math.abs(W.x) < .12) pts.push(W.x, W.y, W.z); } });
    const frente = (y, x = 0, tol = .03) => { let z = -1; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - y) < .012 && Math.abs(pts[i] - x) < tol) z = Math.max(z, pts[i + 2]); return z; };
    const cuelloY = raw('neck').getWorldPosition(new THREE.Vector3()).y, cabY = raw('head').getWorldPosition(new THREE.Vector3()).y, yC = cuelloY + (cabY - cuelloY) * .35;
    /* el ancho y el centro del cuello, para que la cadena salga de ahí */
    let cx = 0, cz = 0, n = 0, rz = 0; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - yC) < .008 && Math.abs(pts[i]) < .09) { cx += pts[i]; cz += pts[i + 2]; n++; } cx /= n || 1; cz /= n || 1;
    for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - yC) < .008 && Math.abs(pts[i]) < .09) rz = Math.max(rz, Math.abs(pts[i + 2] - cz));
    const metal = new THREE.MeshStandardMaterial({ color: 0xbfc0cc, roughness: .25, metalness: .9 });
    const caida = .08, ancho = .06, largo = .085, MAX = .5;
    /* la cadena sobre el pecho; si con el busto la pluma no cabe colgando casi derecha, la cadena se despega un poco
       al centro (como pasa de verdad) y la pluma se inclina a lo más 30° */
    const armar = (sale = 0) => { const pts2 = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = cx + (u - .5) * 2 * ancho, y = yC - .01 - Math.sin(u * Math.PI) * caida;
      pts2.push(new THREE.Vector3(x, y, Math.max(frente(y, x, .015) + .005, cz + rz * Math.cos((u - .5) * 2.2) + .004) + sale * Math.sin(u * Math.PI) ** 3)); } return new THREE.CatmullRomCurve3(pts2); };
    let curva = armar(); const f0 = curva.getPointAt(.5); let zNec = f0.z, incl = 0;
    for (let k = .2; k <= 1.001; k += .2) zNec = Math.max(zNec, frente(f0.y - .004 - largo * k, f0.x, .035) + .012 - largo * k * Math.tan(MAX));
    if (zNec > f0.z + .001) curva = armar(zNec - f0.z);
    const eslabon = new THREE.TorusGeometry(.0034, .0009, 6, 12); eslabon.scale(1.5, 1, 1);
    const cuantos = Math.round(curva.getLength() / .0058), links = new THREE.InstancedMesh(eslabon, metal, cuantos), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < cuantos; i++) { const u = i / (cuantos - 1), P = curva.getPointAt(u), T = curva.getTangentAt(u); q.setFromUnitVectors(X, T); q2.setFromAxisAngle(X, i % 2 ? Math.PI / 2 : 0); q.multiply(q2); M.compose(P, q, new THREE.Vector3(1, 1, 1)); links.setMatrixAt(i, M); }
    pegar(links, pecho); this.collarObj.push(links);
    /* la pluma: blanca lila que se hace morada hacia la punta, para que se vea sobre la playera oscura */
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(largo * .36, -largo * .3, 0, -largo); s.quadraticCurveTo(-largo * .36, -largo * .3, 0, 0);
    const g = new THREE.ShapeGeometry(s, 12), pa = g.attributes.position, col = [], A = new THREE.Color(0xF3E8FF), B = new THREE.Color(0xAC27FF);
    for (let i = 0; i < pa.count; i++) { const k = Math.min(1, -pa.getY(i) / largo), C = A.clone().lerp(B, k * k); col.push(C.r, C.g, C.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const pl = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x2a0a40, roughness: .55, side: THREE.DoubleSide }));
    const astil = new THREE.Mesh(new THREE.CylinderGeometry(.0006, .0006, largo * .95, 4), metal); astil.position.y = -largo * .47; pl.add(astil);
    const argolla = new THREE.Mesh(new THREE.TorusGeometry(.004, .001, 6, 14), metal); argolla.position.y = .002; pl.add(argolla);
    /* dónde cuelga y cuánto se tiene que inclinar: a lo largo de la pluma, siempre 1 cm por fuera del pecho */
    const fin = curva.getPointAt(.5), z0 = Math.max(fin.z, frente(fin.y - .004, fin.x, .02) + .01);
    for (let k = .2; k <= 1.001; k += .2) { const yy = fin.y - .004 - largo * k, zz = frente(yy, fin.x, .035) + .012; incl = Math.min(MAX, Math.max(incl, Math.atan2(zz - z0, largo * k))); }
    const piv = new THREE.Group(); piv.position.set(fin.x, fin.y - .004, z0); piv.rotation.x = -incl; const meneo = new THREE.Group(); meneo.add(pl); piv.add(meneo);
    pegar(piv, pecho); this.collarObj.push(piv); this.plumas.push(meneo);
  }
  /** De dónde lee la cara: el vigía de Porra (su estado trae gestos, giro y la matriz de la cabeza). */
  seguir(vigia, { espejo = true } = {}) { this.vigia = vigia; this.espejo = espejo; return this; }
  /** Un cuadro: lee la cara, suaviza, mueve huesos y gestos, y pinta. */
  paso() {
    const dt = Math.min(.1, this.reloj.getDelta()), t = this.reloj.elapsedTime, v = this.vrm; if (!v) return;
    const st = this.vigia?.estado || {}, gs = st.gestos || {}, hay = !!st.cara, e = this.e, k = 1 - Math.pow(.0006, dt), kc = 1 - Math.pow(.004, dt);
    /* el giro de la cabeza: de la matriz de MediaPipe si viene, si no del cálculo de la nariz */
    let yaw = 0, pitch = 0, roll = 0;
    if (hay && st.matriz) { const m = new THREE.Matrix4().fromArray(st.matriz), r = new THREE.Euler().setFromRotationMatrix(m, 'YXZ'); yaw = r.y; pitch = r.x; roll = r.z; }
    else if (hay) yaw = -(st.yaw || 0) * 1.2;
    if (this.espejo) { yaw = -yaw; roll = -roll; }
    e.yaw = suave(e.yaw, cl(yaw, -.8, .8), kc); e.pitch = suave(e.pitch, cl(pitch, -.6, .6), kc); e.roll = suave(e.roll, cl(roll, -.6, .6), kc);
    /* los gestos; sin cara, parpadea solo y respira */
    let parp = gs.parp || 0; if (!hay) { if (t > this.proxParpadeo) { this.parpadeo = t; this.proxParpadeo = t + 2 + Math.random() * 4; } parp = t - (this.parpadeo || -9) < .12 ? 1 : 0; }
    e.parp = suave(e.parp, parp > .45 ? 1 : parp * 1.4, 1 - Math.pow(.00001, dt)); e.boca = suave(e.boca, hay ? cl((gs.jaw || 0) * 1.6) : 0, k);
    e.risa = suave(e.risa, hay ? cl(((gs.smile || 0) - .15) * 1.5) : 0, k); e.cejas = suave(e.cejas, hay ? cl(((gs.cejas || 0) - .2) * 1.6) : 0, k);
    const h = v.humanoid, hueso = (n) => h.getNormalizedBoneNode(n);
    const cuello = hueso('neck'), cab = hueso('head'), pecho = hueso('chest') || hueso('spine');
    /* VIDA (Carlos, 17 dic: «dale más vida a sus ojos, parece que está muerta»): la cabeza nunca queda quieta del
       todo, y la mirada salta a puntitos cerca de la cámara, a veces se va de lado y regresa */
    /* más calmada (Carlos, 17 dic): vaivén lento y corto */
    const vy = Math.sin(t * .23) * .035 + Math.sin(t * .61) * .01, vx = Math.sin(t * .31 + 1) * .018, vz = Math.sin(t * .19 + 2) * .02;
    if (cuello) cuello.rotation.set((e.pitch + vx) * .4, (e.yaw + vy) * .4, (e.roll + vz) * .4);
    if (cab) cab.rotation.set((e.pitch + vx) * .6, (e.yaw + vy) * .6, (e.roll + vz) * .6);
    if (this.mira) { if (t > this.proxMirada) { const lejos = Math.random() < .1; this.miraOff.set((Math.random() - .5) * (lejos ? .4 : .08), (Math.random() - .5) * (lejos ? .18 : .05), 0); this.proxMirada = t + (lejos ? 1.1 : 1.8 + Math.random() * 3); }
      this.mira.position.copy(this.camara.position).add(this.miraOff); }
    /* LA FÍSICA (Carlos, 17 dic: «las físicas de la ropa, cabello, bouncing, cadena»): el pelo y la ropa ya traen sus
       resortes en el modelo (spring bones, vrm.update); aquí van los de lo que agregamos. Cada uno es un resorte con
       freno que empuja el movimiento de la cabeza y el pecho: se mece, rebota y se calma solo. */
    const dP = (e.pitch - (this.pPrev ?? e.pitch)) / Math.max(dt, 1e-3), dY = (e.yaw - (this.yPrev ?? e.yaw)) / Math.max(dt, 1e-3), dR = (e.roll - (this.rPrev ?? e.roll)) / Math.max(dt, 1e-3);
    this.pPrev = e.pitch; this.yPrev = e.yaw; this.rPrev = e.roll;
    const resorte = (s, rigidez, freno, empuje) => { const n = Math.max(1, Math.ceil(dt / .016)), h2 = dt / n; for (let i = 0; i < n; i++) { s.v += (-rigidez * s.x - freno * s.v + empuje) * h2; s.x += s.v * h2; } s.x = cl(s.x, -1.2, 1.2); return s.x; };
    const R = this.res ||= { ah: { x: 0, v: 0 }, ah2: { x: 0, v: 0 }, pl: { x: 0, v: 0 }, bu: { x: 0, v: 0 } };
    const resp = Math.cos(t * 1.1) * 1.1 * .02;   /* lo que sube y baja el pecho al respirar (más lento: calmada) */
    if (this.ahoge) this.ahoge.rotation.set(resorte(R.ah, 70, 5, -dP * 9) * .35 + Math.sin(t * 1.4) * .025, 0, resorte(R.ah2, 60, 4.5, -dY * 9 - dR * 5) * .4 + Math.sin(t * 1.1) * .03);
    const pl = resorte(R.pl, 28, 2.2, dY * 6 + dR * 8);
    for (const p of this.plumas || []) p.rotation.z = pl * .5 + Math.sin(t * .9) * .04 - e.roll * .3;
    if (this.morfos && (this.f?.busto || 0) > .02) { const b = resorte(R.bu, 160, 7, -dP * 45 + Math.abs(dY) * 14 - resp * 60) * this.f.busto;
      for (const { o } of this.morfos) if (o.morphTargetInfluences.length > 3) o.morphTargetInfluences[3] = b; }
    if (this.cristales && cab) { const c0 = h.getRawBoneNode('head').getWorldPosition(new THREE.Vector3());
      for (const c of this.cristales) { c.m.position.set(c0.x + c.x + Math.cos(t * .5 + c.f) * .012, c0.y + c.y + Math.sin(t * .8 + c.f) * .018, c0.z - .04 + Math.sin(t * .5 + c.f) * .012); c.m.rotation.y = t * .8 + c.f; } }
    /* respirar y mecerse un poquito, como VTuber de verdad */
    if (pecho) pecho.rotation.set(Math.sin(t * 1.1) * .02, e.yaw * .15, Math.sin(t * .45) * .015 + e.roll * .1);
    const ex = v.expressionManager;
    if (ex) { ex.setValue('blink', cl(e.parp)); ex.setValue('aa', cl(e.boca)); ex.setValue('happy', cl(e.risa * .9)); ex.setValue('surprised', cl(e.cejas * (1 - e.risa))); }
    /* una cara puesta a mano (la receta del PNGTuber la usa para sacar sus caras) */
    if (ex && this.exprExtra) for (const k in this.exprExtra) ex.setValue(k, this.exprExtra[k]);
    if (this.camFija) { this.camara.position.set(...this.camFija.slice(0, 3)); this.camara.lookAt(...this.camFija.slice(3)); } else if (this.camBase) { this.camara.position.copy(this.camBase[0]); this.camara.quaternion.copy(this.camBase[1]); }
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
