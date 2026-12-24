/* ══════════════════════════════════════════════════════════════════════════
   LOS AVATARES · cargar cada modelo y decir qué hueso es qué
   ──────────────────────────────────────────────────────────────────────────
   Tres de la casa (modelos libres, con crédito en ../CREDITOS.md, recoloreados a la paleta de la app):
   - Mazi   · el VRM de la casa (pelo gris, ojos morados, playera con la paloma). Trae cara y dedos.
   - Robo   · el robot de Quaternius (CC0), pintado naranja y crema. Codos, rodillas y pies.
   - Bloque · el muñeco de bloques de Kenney (CC0), pintado a la paleta. Brazos y piernas de una pieza.
   Cualquier .vrm propio (VRoid Studio, Booth) también se puede abrir: se queda en el teléfono.
   Todos se normalizan a 1.65 de alto y mirando a la cámara (+z), que es lo que espera cuerpo.js.
   ═════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { GLTFLoader } from '../../../../vr/vendor/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../../../../porra/vendor/three-vrm-3.4.4.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const aqui = (r) => new URL('../avatares/' + r, import.meta.url).href;

export const AVATARES = [
  { id: 'robo', n: 'Robo', archivo: 'robo.glb', tipo: 'glb' },
  { id: 'mazi', n: 'Mazi', archivo: 'mazi.vrm', tipo: 'vrm' },
  { id: 'bloque', n: 'Bloque', archivo: 'bloque.glb', tipo: 'glb' },
];

/* nombres de VRM → roles de cuerpo.js */
const VRM_ROLES = { hips: 'hips', spine: 'spine', chest: 'chest', upperChest: 'upperChest', neck: 'neck', head: 'head',
  lUpperArm: 'leftUpperArm', lLowerArm: 'leftLowerArm', lHand: 'leftHand', rUpperArm: 'rightUpperArm', rLowerArm: 'rightLowerArm', rHand: 'rightHand',
  lUpperLeg: 'leftUpperLeg', lLowerLeg: 'leftLowerLeg', lFoot: 'leftFoot', rUpperLeg: 'rightUpperLeg', rLowerLeg: 'rightLowerLeg', rFoot: 'rightFoot' };
const VRM_HIJOS = { lUpperArm: 'leftLowerArm', lLowerArm: 'leftHand', lHand: 'leftMiddleProximal', rUpperArm: 'rightLowerArm', rLowerArm: 'rightHand', rHand: 'rightMiddleProximal',
  lUpperLeg: 'leftLowerLeg', lLowerLeg: 'leftFoot', lFoot: 'leftToes', rUpperLeg: 'rightLowerLeg', rLowerLeg: 'rightFoot', rFoot: 'rightToes' };
const DEDOS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'], FALANGES = { Thumb: ['Metacarpal', 'Proximal', 'Distal'], otro: ['Proximal', 'Intermediate', 'Distal'] };

/* GLTFLoader limpia los nombres (quita «.», «:», «/», «[» y «]»): «LowerLeg.L» llega como «LowerLegL» */
function huesoPorNombre(raiz, n) { const k = n.replace(/[[\].:/]/g, ''); let r = null;
  raiz.traverse((o) => { if (!r && (o.name === n || o.name === k) && (o.isBone || !o.isMesh)) r = o; }); return r; }
function caja(obj) { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj, true); }

/* pinta los materiales a la paleta de la app (naranja, crema, café). Cambia colores, no dibuja nada */
const PALETA = { naranja: 0xFF7A1A, crema: 0xF4E9D8, cafe: 0x3A2618, tinta: 0x1B1410 };
function recolorearRobo(escena) {
  escena.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) {
    if (m.name === 'Main') m.color.setHex(PALETA.naranja); else if (m.name === 'Grey') m.color.setHex(PALETA.crema); else if (m.name === 'Black') m.color.setHex(PALETA.tinta);
    m.roughness = .45; m.metalness = .15; } });
}
/* el muñeco de Kenney usa una textura-paleta (cuadritos de color): se giran sus verdes y grises a la paleta */
async function recolorearBloque(escena) {
  const mats = []; escena.traverse((o) => { if (o.isMesh) mats.push(...[].concat(o.material)); });
  const tex = mats.find((m) => m.map)?.map; if (!tex?.image) return;
  const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] / 255, gg = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, s = mx - mn;
    let h = 0; if (s > 1e-3) h = mx === r ? ((gg - b) / s) % 6 : mx === gg ? (b - r) / s + 2 : (r - gg) / s + 4; h *= 60; if (h < 0) h += 360;
    let nuevo = null;
    if (s > .12 && h > 60 && h < 170) nuevo = [255 * Math.min(1, .55 + l * .7), 122 * (.55 + l * .9), 26 * (.6 + l)];      // verdes → naranja
    else if (s < .1 && l > .25 && l < .8) nuevo = [244 * (l + .25), 233 * (l + .25), 216 * (l + .25)];                     // grises → crema
    if (nuevo) { p[i] = Math.min(255, nuevo[0]); p[i + 1] = Math.min(255, nuevo[1]); p[i + 2] = Math.min(255, nuevo[2]); }
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = tex.flipY; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  for (const m of mats) if (m.map) { m.map = t; m.needsUpdate = true; }
}

/**
 * Carga un avatar. `fuente`: una de AVATARES (por id) o un archivo .vrm propio (Blob).
 * Regresa { def, raiz, huesos, hijos, torso, centroCadera(v), pie(lado, v), despuesDePose(), actualizar(dt), gestos(e), dedos(lado, curvas) }
 */
export async function cargarAvatar(fuente) {
  const def = typeof fuente === 'string' ? AVATARES.find((a) => a.id === fuente) : { id: 'propio', n: 'Tuyo', tipo: 'vrm', blob: fuente };
  const lector = new GLTFLoader(); if (def.tipo === 'vrm') lector.register((p) => new VRMLoaderPlugin(p));
  let gltf;
  if (def.blob) { const buf = await def.blob.arrayBuffer(); gltf = await new Promise((ok, mal) => lector.parse(buf, '', ok, mal)); }
  else gltf = await lector.loadAsync(aqui(def.archivo));
  const raiz = new THREE.Group(), ajuste = new THREE.Group(); raiz.add(ajuste); raiz.name = 'avatar-' + def.id;
  const av = { def, raiz, huesos: {}, hijos: {}, gltf };
  let escena;

  if (def.tipo === 'vrm') {
    const vrm = gltf.userData.vrm; if (!vrm) throw new Error('Ese archivo no es un VRM');
    try { VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons?.(gltf.scene); } catch {}
    VRMUtils.rotateVRM0(vrm); escena = vrm.scene; av.vrm = vrm;
    const h = vrm.humanoid, nodo = (n) => h.getNormalizedBoneNode(n);
    for (const [rol, n] of Object.entries(VRM_ROLES)) av.huesos[rol] = nodo(n) || null;
    for (const [rol, n] of Object.entries(VRM_HIJOS)) av.hijos[rol] = nodo(n) || null;
    if (!av.hijos.lFoot) av.hijos.lFoot = new THREE.Vector3(0, -.4, 1); if (!av.hijos.rFoot) av.hijos.rFoot = new THREE.Vector3(0, -.4, 1);
    if (!av.hijos.lHand) av.hijos.lHand = new THREE.Vector3(1, 0, 0); if (!av.hijos.rHand) av.hijos.rHand = new THREE.Vector3(-1, 0, 0);
    av.dedosN = {}; for (const l of ['left', 'right']) for (const d of DEDOS) av.dedosN[l + d] = (FALANGES[d] || FALANGES.otro).map((f) => nodo(l + d + f)).filter(Boolean);
    av.actualizar = (dt) => vrm.update(dt);
    av.gestos = ({ parp = 0, boca = 0, risa = 0 } = {}) => { const ex = vrm.expressionManager; if (!ex) return;
      ex.setValue('blink', parp); ex.setValue('aa', boca); ex.setValue('happy', risa * .9); };
    /* curvas: [pulgar, índice, medio, anular, meñique], 0 = estirado, 1 = puño. En el VRM normalizado la mano está en T:
       los dedos de la izquierda apuntan a +x y se doblan girando sobre z hacia abajo */
    av.dedos = (lado, curvas) => { const L = lado === 'l' ? 'left' : 'right', s = lado === 'l' ? -1 : 1;
      DEDOS.forEach((d, i) => { const c = Math.min(1, Math.max(0, curvas[i] ?? 0));
        av.dedosN[L + d].forEach((b, k) => { if (d === 'Thumb') b.rotation.set(0, -s * c * (k ? .7 : .35), 0); else b.rotation.set(0, 0, s * c * (k === 0 ? 1.2 : 1.45)); }); }); };
    av.cara = true; av.manos = true;
  } else {
    escena = gltf.scene;
    if (def.id === 'robo') {
      recolorearRobo(escena);
      const b = (n) => huesoPorNombre(escena, n);
      Object.assign(av.huesos, { hips: b('Body'), spine: b('Abdomen'), chest: null, neck: b('Neck'), head: b('Head'),
        lUpperArm: b('UpperArm.L'), lLowerArm: b('LowerArm.L'), rUpperArm: b('UpperArm.R'), rLowerArm: b('LowerArm.R'),
        lUpperLeg: b('UpperLeg.L'), lLowerLeg: b('LowerLeg.L'), rUpperLeg: b('UpperLeg.R'), rLowerLeg: b('LowerLeg.R') });
      /* el pecho del robot se llama «Torso», igual que una malla: se busca el hueso hijo de Abdomen */
      av.huesos.chest = av.huesos.spine?.children.find((o) => o.isBone && o.name === 'Torso') || null;
      /* la pierna no trae hueso final: se pone una marca dentro de cada espinilla, donde el pie está en reposo */
      escena.updateMatrixWorld(true);
      const finPierna = (lado) => { const pie = b('Foot.' + lado), pierna = b('LowerLeg.' + lado), m = new THREE.Object3D();
        m.name = 'LowerLeg.' + lado + '_end'; pierna.add(m); const W0 = pie.getWorldPosition(V()); pierna.worldToLocal(W0); m.position.copy(W0); m.updateMatrixWorld(true); return m; };
      const finL = finPierna('L'), finR = finPierna('R');
      Object.assign(av.hijos, { lUpperArm: b('LowerArm.L'), lLowerArm: b('Palm2.L'), rUpperArm: b('LowerArm.R'), rLowerArm: b('Palm2.R'),
        lUpperLeg: b('LowerLeg.L'), lLowerLeg: finL, rUpperLeg: b('LowerLeg.R'), rLowerLeg: finR });
      /* los pies del robot son «objetivos» sueltos (venían de Blender con IK): se pegan al final de cada pierna */
      const pies = { l: [b('Foot.L'), finL], r: [b('Foot.R'), finR] }, W = V(), Wq = new THREE.Quaternion();
      av.despuesDePose = () => { for (const [pie, fin] of Object.values(pies)) { if (!pie || !fin) continue;
        fin.getWorldPosition(W); pie.parent.worldToLocal(W); pie.position.copy(W); pie.updateMatrixWorld(true); } };
      av.pieNodo = { l: finL, r: finR };
      const caraM = []; escena.traverse((o) => { if (o.morphTargetDictionary) caraM.push(o); });
      av.gestos = ({ boca = 0 } = {}) => { for (const m of caraM) { const i = m.morphTargetDictionary.Surprised; if (i !== undefined) m.morphTargetInfluences[i] = boca; } };
    } else if (def.id === 'bloque') {
      await recolorearBloque(escena);
      const b = (n) => huesoPorNombre(escena, n);
      Object.assign(av.huesos, { chest: b('torso'), head: b('head'), lUpperArm: b('arm-left'), rUpperArm: b('arm-right'), lUpperLeg: b('leg-left'), rUpperLeg: b('leg-right') });
      const abajo = new THREE.Vector3(0, -1, 0);
      Object.assign(av.hijos, { lUpperArm: abajo, rUpperArm: abajo, lUpperLeg: abajo, rUpperLeg: abajo });
      /* brazos y piernas de una sola pieza: el brazo apunta del hombro a la muñeca, la pierna de la cadera al tobillo */
      av.finDe = { lUpperArm: 15, rUpperArm: 16, lUpperLeg: 27, rUpperLeg: 28 };
      av.ajusteTam = .8;
    }
    av.mixer = new THREE.AnimationMixer(escena);
    av.actualizar = (dt) => av.mixer.update(dt);
  }
  escena.traverse((o) => { o.frustumCulled = false; if (o.isMesh) { o.castShadow = true; } });
  ajuste.add(escena);
  /* a 1.65 de alto, parado en y = 0 */
  const bb = caja(ajuste), alto = bb.max.y - bb.min.y || 1; ajuste.scale.setScalar(1.65 / alto); ajuste.updateMatrixWorld(true);
  const bb2 = caja(ajuste); ajuste.position.y -= bb2.min.y; raiz.updateMatrixWorld(true);
  /* las medidas que usa cuerpo.js */
  const H = av.huesos, pos = (o) => o.getWorldPosition(V());
  av.centroCadera = (v = V()) => { const a = H.lUpperLeg, b = H.rUpperLeg; return a && b ? v.copy(pos(a)).add(pos(b)).multiplyScalar(.5) : v.copy(pos(H.hips || H.chest)); };
  const hombros = () => pos(H.lUpperArm).add(pos(H.rUpperArm)).multiplyScalar(.5);
  /* para el tamaño se usa el torso de una persona de 1.65 (29 % del alto), no el del muñeco: así el avatar mide lo
     mismo que tú aunque tenga cabezota o piernas cortas. El torso real queda en torsoReal */
  av.torsoReal = hombros().distanceTo(av.centroCadera()); av.torso = .29 * 1.65;
  av.pie = (lado, v = V()) => { const n = av.pieNodo?.[lado] || H[lado + 'Foot'] || H[lado + 'LowerLeg'] || H[lado + 'UpperLeg']; if (!n) return null;
    n.getWorldPosition(v); if (!H[lado + 'Foot'] && !av.pieNodo && !H[lado + 'LowerLeg']) v.y -= 0; return v; };
  if (def.id === 'bloque') { const piernaL = .176 * ajuste.scale.x; av.pie = (lado, v = V()) => { const n = H[lado + 'UpperLeg']; n.getWorldPosition(v);
    const d = new THREE.Vector3(0, -piernaL * raiz.scale.x, 0).applyQuaternion(n.getWorldQuaternion(new THREE.Quaternion())); return v.add(d); }; }
  av.gestos ||= () => {}; av.dedos ||= () => {};
  return av;
}

/** Quita un avatar de la escena y suelta su memoria. */
export function soltarAvatar(av) {
  if (!av) return; av.raiz.parent?.remove(av.raiz);
  try { if (av.vrm) VRMUtils.deepDispose(av.vrm.scene); else av.raiz.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); } catch {}
}
