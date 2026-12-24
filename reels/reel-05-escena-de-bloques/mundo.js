/* EL PUEBLO DE BLOQUES del reel 05. Bloques redondeados (no cubos de pixeles): texturas fotográficas de Poly Haven
   (CC0) y luz de cielos reales del mismo lugar a distintas horas. Todo lo que se mueve se calcula con el tiempo t,
   sin estado: el mismo t da siempre el mismo cuadro. */
import * as THREE from 'three';
import { HDRLoader } from '../../marca/anuncios/vendor/loaders/HDRLoader.js';

export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const tramo = (t, a, b) => cl((t - a) / (b - a));
export const suave = (u) => u * u * (3 - 2 * u);
export const ioCubic = (u) => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
export const oCubic = (u) => 1 - Math.pow(1 - u, 3);
export const iCubic = (u) => u * u * u;
export const oBack = (u, s = 1.9) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2);
export const oElastic = (u) => u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -9 * u) * Math.sin((u * 10 - .75) * (2 * Math.PI) / 3) + 1;
/* azar repetible */
export function azar(semilla){ let s = semilla >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }
const R = (f) => new URL(f, import.meta.url).href;

/* caja con las orillas redondeadas, conservando las UV de cada cara (la textura cubre la cara entera) */
const cacheGeo = new Map();
export function caja(w, h, d, r = .08, seg = 4){
  const k = [w, h, d, r, seg].join(); if(cacheGeo.has(k)) return cacheGeo.get(k);
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
  for(let i = 0; i < p.count; i++){
    v.fromBufferAttribute(p, i);
    c.set(cl(v.x, -hx, hx), cl(v.y, -hy, hy), cl(v.z, -hz, hz));
    const off = v.clone().sub(c);
    if(off.lengthSq() > 1e-9){ off.normalize(); v.copy(c).addScaledVector(off, r); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, off.x, off.y, off.z); }
  }
  p.needsUpdate = true; n.needsUpdate = true; cacheGeo.set(k, g); return g;
}

/* ── materiales ───────────────────────────────────────────────────────── */
const carga = new THREE.TextureLoader();
function tex(nombre, k, rep = 1, color = false){
  const t = carga.load(R(`recursos/tex/${nombre}-${k}.jpg`));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  if(color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function pbr(nombre, { rep = 1, tinte = 0xffffff, rug = 1, normal = 1 } = {}){
  return new THREE.MeshStandardMaterial({ map: tex(nombre, 'color', rep, true), normalMap: tex(nombre, 'normal', rep), roughnessMap: tex(nombre, 'rugoso', rep),
    normalScale: new THREE.Vector2(normal, normal), roughness: rug, color: tinte });
}
export const M = {};
export function materiales(){
  Object.assign(M, {
    pasto: pbr('pasto', { rep: 1, tinte: 0xd9f0a8 }), tierra: pbr('tierra', { rep: 1, tinte: 0xf0d8c0 }), camino: pbr('camino', { rep: 1 }),
    madera: pbr('madera', { rep: .5, tinte: 0xffe2c0 }), maderaO: pbr('madera', { rep: .5, tinte: 0x9a6a48 }), piedra: pbr('piedra', { rep: .5 }),
    teja: pbr('teja', { rep: .5 }), tejaV: pbr('teja', { rep: .5, tinte: 0x9fd0c0 }), aplanado: pbr('aplanado', { rep: .5, tinte: 0xfff1dc }),
    aplanadoR: pbr('aplanado', { rep: .5, tinte: 0xffc0a0 }), hoja: pbr('pasto', { rep: .6, tinte: 0x9ed27a, normal: 2 }),
    vidrio: new THREE.MeshStandardMaterial({ color: 0x223040, roughness: .15, metalness: .2, emissive: 0xffb050, emissiveIntensity: 0 }),
  });
  /* cada material con una copia que se puede desvanecer (escombro y polvo) */
  return M;
}

/* ── cielos: el mismo valle a seis horas ─────────────────────────────── */
export const HORAS = {
  morning:        { sol: [-6, 5, 4],  color: 0xffe1b8, int: 2.6, env: .9,  fondo: 1.0, exp: 1.0 },
  noon:           { sol: [-3, 10, 5], color: 0xfff4e4, int: 3.0, env: .9,  fondo: 1.0, exp: .95 },
  late_afternoon: { sol: [7, 5, 5],   color: 0xffd09a, int: 2.6, env: .85, fondo: 1.0, exp: 1.0 },
  sunset:         { sol: [9, 2.6, 4], color: 0xff9a55, int: 2.8, env: .8,  fondo: 1.0, exp: 1.08 },
  dusk_2:         { sol: [9, 1.4, 3], color: 0xff7a50, int: 1.2, env: .9,  fondo: 1.0, exp: 1.35 },
  night:          { sol: [-4, 8, 6],  color: 0x9fb8ff, int: .55, env: 1.6, fondo: 1.4, exp: 1.6 },
};
export async function cielos(renderer){
  const pm = new THREE.PMREMGenerator(renderer), hl = new HDRLoader(), out = {};
  for(const h of Object.keys(HORAS)){
    const hdr = await hl.loadAsync(R(`recursos/cielo/${h}.hdr`)); hdr.mapping = THREE.EquirectangularReflectionMapping;
    out[h] = { fondo: hdr, env: pm.fromEquirectangular(hdr).texture };
  }
  pm.dispose(); return out;
}

/* ── el suelo: losas de pasto con orilla de tierra, y el camino ──────── */
export function suelo(escena){
  const g = caja(1, .5, 1, .05, 2), mats = [M.tierra, M.tierra, M.pasto, M.tierra, M.tierra, M.tierra];
  const az = azar(7), pos = [];
  for(let x = -18; x <= 24; x++) for(let z = -16; z <= 9; z++) pos.push([x, z]);
  const enCamino = ([x, z]) => z === 1 || z === 2;
  const pasto = pos.filter(p => !enCamino(p)), camino = pos.filter(enCamino);
  const m4 = new THREE.Matrix4();
  const im = new THREE.InstancedMesh(g, mats, pasto.length);
  pasto.forEach(([x, z], i) => { im.setMatrixAt(i, m4.makeTranslation(x, -.25 + (az() * .05), z)); });
  im.receiveShadow = true; escena.add(im);
  const gc = caja(1, .5, 1, .07, 2), ic = new THREE.InstancedMesh(gc, [M.tierra, M.tierra, M.camino, M.tierra, M.tierra, M.tierra], camino.length);
  camino.forEach(([x, z], i) => ic.setMatrixAt(i, m4.makeTranslation(x, -.3, z))); ic.receiveShadow = true; escena.add(ic);
}

/* un árbol de bloques (tronco y copa de hojas a escalones) */
export function arbol(escena, x, z, alto = 2, semilla = 1){
  const az = azar(semilla), gr = new THREE.Group(); gr.position.set(x, 0, z);
  for(let y = 0; y < alto; y++){ const b = new THREE.Mesh(caja(.6, 1, .6, .08), M.maderaO); b.position.y = y + .5; gr.add(b); }
  for(const [dx, dy, dz, s] of [[0, alto + .5, 0, 1.6], [.6, alto + .2, .3, 1.1], [-.5, alto + .3, -.4, 1.2], [0, alto + 1.4, 0, 1.1]]){
    const h = new THREE.Mesh(caja(s, s * .9, s, .14), M.hoja); h.position.set(dx, dy, dz); h.rotation.y = az() * .6; gr.add(h);
  }
  gr.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  escena.add(gr); return gr;
}

/* ── las casas: lista de bloques con su lugar final; se arman volando ── */
/* estilo: { pared, techo, ancho, fondo, alto } · la puerta va al frente (+z) al centro */
export function planoCasa(cx, cz, { pared = 'madera', techo = 'teja', ancho = 4, fondo = 3, alto = 2, base = 'piedra' } = {}){
  const b = [], x0 = cx - (ancho - 1) / 2, z0 = cz - (fondo - 1) / 2, puertaX = Math.floor(ancho / 2), frente = fondo - 1;
  for(let y = 0; y < alto; y++) for(let i = 0; i < ancho; i++) for(let k = 0; k < fondo; k++){
    if(i > 0 && i < ancho - 1 && k > 0 && k < fondo - 1) continue;                 // hueco por dentro
    if(k === frente && i === puertaX && y < 2) continue;                            // la puerta
    const ventana = y === 1 && k === frente && (i === puertaX - 2 || i === puertaX + 1 || (ancho <= 3 && i === 0));
    b.push({ p: [x0 + i, y + .5, z0 + k], m: ventana ? 'vidrio' : (y === 0 ? base : pared), s: [1, 1, 1] });
  }
  /* techo a escalones: dos pisos que se encogen */
  for(let piso = 0; piso < 2; piso++){
    const a = ancho + 1 - piso * 2, f = fondo + 1 - piso * 2;
    for(let i = 0; i < a; i++) for(let k = 0; k < f; k++){
      if(piso === 0 && i > 0 && i < a - 1 && k > 0 && k < f - 1) continue;
      b.push({ p: [cx - (a - 1) / 2 + i, alto + .3 + piso * .6, cz - (f - 1) / 2 + k], m: techo, s: [1, .6, 1] });
    }
  }
  const tapa = ancho - 3; for(let i = 0; i < Math.max(1, tapa); i++) b.push({ p: [cx - (tapa - 1) / 2 + i, alto + 1.5, cz], m: techo, s: [1, .6, fondo - 2] });
  return { bloques: b, puerta: [x0 + puertaX, 0, z0 + frente + .5] };
}
export function casa(escena, plano, semilla = 3){
  const az = azar(semilla), gr = new THREE.Group(); escena.add(gr);
  const piezas = plano.bloques.map((d, i) => {
    const m = new THREE.Mesh(caja(d.s[0], d.s[1], d.s[2], .07), M[d.m]); m.castShadow = true; m.receiveShadow = true; gr.add(m);
    /* orden de armado: de abajo hacia arriba, con un poco de desorden */
    return { m, fin: new THREE.Vector3(...d.p), orden: d.p[1] + az() * .8, giro: [(az() - .5) * 6, (az() - .5) * 6, (az() - .5) * 6],
      desde: new THREE.Vector3(d.p[0] + (az() - .5) * 5, d.p[1] + 7 + az() * 4, d.p[2] + (az() - .5) * 4 + 2), ventana: d.m === 'vidrio' };
  });
  piezas.sort((a, b) => a.orden - b.orden); piezas.forEach((p, i) => p.u = i / piezas.length);
  /* la puerta: tabla con bisagra a la izquierda */
  const bis = new THREE.Group(); bis.position.set(plano.puerta[0] - .45, 0, plano.puerta[2] - .1); gr.add(bis);
  const hoja = new THREE.Mesh(caja(.9, 1.9, .14, .05), M.maderaO); hoja.position.set(.45, .95, 0); hoja.castShadow = true; bis.add(hoja);
  return { gr, piezas, bis, puerta: plano.puerta };
}
/* arma la casa entre ta y tb (s). volar = opcional: de dónde salen (p. ej. el cañón de la máquina) */
export function armarCasa(c, t, ta, tb, { desde = null, prender = 0 } = {}){
  const dura = .32;
  for(const p of c.piezas){
    const a = ta + p.u * (tb - ta - dura), u = tramo(t, a, a + dura);
    p.m.visible = t >= a;
    if(!p.m.visible) continue;
    const o = desde ? desde : p.desde;
    if(desde){ // tiro parabólico desde el cañón
      const e = oCubic(u); p.m.position.lerpVectors(o, p.fin, e); p.m.position.y += Math.sin(Math.PI * e) * 2.2;
      const s = u < 1 ? .6 + .4 * u : 1 + .12 * Math.sin(tramo(t, a + dura, a + dura + .25) * Math.PI); p.m.scale.setScalar(s);
    } else {
      const e = oBack(u, 1.2); p.m.position.lerpVectors(o, p.fin, cl(e, 0, 1.15));
      const sq = tramo(t, a + dura - .05, a + dura + .2), aplasta = Math.sin(sq * Math.PI) * .18;
      p.m.scale.set(1 + aplasta, 1 - aplasta, 1 + aplasta);
    }
    const g = 1 - oCubic(u); p.m.rotation.set(p.giro[0] * g, p.giro[1] * g, p.giro[2] * g);
  }
  c.bis.visible = t >= tb - .2; c.bis.scale.setScalar(oBack(tramo(t, tb - .2, tb + .1), 1.6) || .001);
  return c;
}
export function luzVentanas(c, v){ for(const p of c.piezas) if(p.ventana) p.m.material.emissiveIntensity = v; }

/* ── partículas: tierra y astillas como bloquecitos (nada dibujado) ──── */
export function nubePolvo(escena, n, semilla, mat){
  const az = azar(semilla), gr = new THREE.Group(); escena.add(gr);
  const ps = Array.from({ length: n }, () => {
    const s = .07 + az() * .16, m = new THREE.Mesh(caja(s, s, s, s * .3, 2), mat); m.castShadow = true; gr.add(m);
    const a = az() * Math.PI * 2, v = 1.5 + az() * 3.5;
    return { m, v: new THREE.Vector3(Math.cos(a) * v, 2 + az() * 4, Math.sin(a) * v * .7), w: [(az() - .5) * 12, (az() - .5) * 12], vida: .7 + az() * .7, s };
  });
  return { gr, ps };
}
export function moverPolvo(n, t, t0, origen, { grav = 9, lento = 1 } = {}){
  for(const p of n.ps){
    const d = (t - t0) * lento, u = d / p.vida;
    p.m.visible = d > 0 && u < 1;
    if(!p.m.visible) continue;
    p.m.position.set(origen.x + p.v.x * d, Math.max(p.s / 2, origen.y + p.v.y * d - grav * d * d / 2), origen.z + p.v.z * d);
    p.m.rotation.set(p.w[0] * d, p.w[1] * d, 0); p.m.scale.setScalar(1 - Math.pow(u, 3));
  }
}
