/* LOS PERSONAJES DE BLOQUES. El narrador (Tacho) es nuestro: cabeza enorme y redonda, cuerpo chiquito, piernas cortas
   y manos de mitón — proporciones de juguete de vinil, nada que ver con los muñecos de pixeles. La cara se arma con
   piezas (ojos, cejas, boca, cachetes) para poder actuar: cejas que suben, ojos que se abren, boca que habla con la voz.
   Se puede reusar en otros reels: crearMuneco(PALETAS.tacho). */
import * as THREE from 'three';
import { caja, cl, lerp } from './mundo.js';

const mat = (c, r = .55, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
export const PALETAS = {
  tacho:   { piel: 0xf3dcc0, ropa: 0xe2661a, ropa2: 0x8a4a22, gorro: 0x6e4426, banda: 0xf7f0e4, mejilla: 0xf2a07a, cabeza: [1, .9, .86], cuerpo: [.66, .52, .46], pierna: .34, gorroTipo: 'gorra' },
  vecina:  { piel: 0xbfe3d2, ropa: 0x3f8f86, ropa2: 0x2a5e58, gorro: 0xf7f0e4, banda: 0xe2661a, mejilla: 0xe8a3a0, cabeza: [.86, 1.02, .8], cuerpo: [.56, .62, .42], pierna: .42, gorroTipo: 'moño' },
  panadero:{ piel: 0xf6c9b0, ropa: 0xf7f0e4, ropa2: 0xd9c8b0, gorro: 0xffffff, banda: 0xffffff, mejilla: 0xec9a86, cabeza: [1.06, .84, .9], cuerpo: [.8, .5, .56], pierna: .28, gorroTipo: 'chef' },
};

export function crearMuneco(P){
  const raiz = new THREE.Group(), cuerpo = new THREE.Group(); raiz.add(cuerpo);
  const M = { piel: mat(P.piel, .6), ropa: mat(P.ropa, .7), ropa2: mat(P.ropa2, .7), gorro: mat(P.gorro, .75), banda: mat(P.banda, .7),
    ojo: mat(0x1d140e, .25), brillo: mat(0xffffff, .3, { emissive: 0xffffff, emissiveIntensity: .6 }), boca: mat(0x5a2418, .5), mejilla: mat(P.mejilla, .8, { transparent: true, opacity: .8 }), ceja: mat(0x4a2c18, .6) };
  const [cw, ch, cd] = P.cuerpo, [hw, hh, hd] = P.cabeza, pl = P.pierna;
  cuerpo.position.y = pl;
  const torso = new THREE.Mesh(caja(cw, ch, cd, .12), M.ropa); torso.position.y = ch / 2; cuerpo.add(torso);
  const cinto = new THREE.Mesh(caja(cw * 1.02, .08, cd * 1.02, .03), M.ropa2); cinto.position.y = .1; cuerpo.add(cinto);
  /* cabeza: pivote en el cuello */
  const cuello = new THREE.Group(); cuello.position.y = ch; cuerpo.add(cuello);
  const cab = new THREE.Group(); cuello.add(cab);
  const craneo = new THREE.Mesh(caja(hw, hh, hd, .2, 5), M.piel); craneo.position.y = hh / 2 + .02; cab.add(craneo);
  /* gorro */
  if(P.gorroTipo === 'gorra'){
    const g = new THREE.Mesh(caja(hw * 1.04, .26, hd * 1.04, .1), M.gorro); g.position.y = hh + .1; cab.add(g);
    const v = new THREE.Mesh(caja(hw * .7, .07, .34, .03), M.gorro); v.position.set(0, hh - .0, hd / 2 + .12); cab.add(v);
    const b = new THREE.Mesh(caja(hw * 1.06, .07, hd * 1.06, .03), M.banda); b.position.y = hh - .01; cab.add(b);
    const bot = new THREE.Mesh(caja(.14, .1, .14, .05), M.banda); bot.position.y = hh + .25; cab.add(bot);
  } else if(P.gorroTipo === 'chef'){
    const g = new THREE.Mesh(caja(hw * .9, .5, hd * .9, .2), M.gorro); g.position.y = hh + .25; cab.add(g);
    const b = new THREE.Mesh(caja(hw * .92, .12, hd * .92, .04), M.banda); b.position.y = hh + .03; cab.add(b);
  } else {
    const g = new THREE.Mesh(caja(.4, .3, .3, .12), M.banda); g.position.set(0, hh + .12, -hd * .2); cab.add(g);
  }
  /* cara (al frente, +z) */
  const cara = new THREE.Group(); cara.position.set(0, hh * .5, hd / 2 + .005); cab.add(cara);
  const ojos = [-1, 1].map(s => {
    const o = new THREE.Group(); o.position.set(s * hw * .2, .06, 0); cara.add(o);
    const pupila = new THREE.Mesh(caja(.13, .21, .05, .06, 3), M.ojo); o.add(pupila);
    const br = new THREE.Mesh(caja(.045, .06, .02, .02, 2), M.brillo); br.position.set(.025, .05, .03); o.add(br);
    return o;
  });
  const cejas = [-1, 1].map(s => { const c = new THREE.Mesh(caja(.17, .045, .03, .02, 2), M.ceja); c.position.set(s * hw * .2, .22, .01); cara.add(c); return c; });
  const boca = new THREE.Mesh(caja(.17, .1, .04, .045, 3), M.boca); boca.position.set(0, -.17, 0); cara.add(boca);
  const comisuras = [-1, 1].map(s => { const c = new THREE.Mesh(caja(.06, .035, .03, .015, 2), M.boca); c.position.set(s * .1, -.15, .005); cara.add(c); return c; });
  const mejillas = [-1, 1].map(s => { const m = new THREE.Mesh(caja(.13, .07, .02, .03, 2), M.mejilla); m.position.set(s * hw * .33, -.08, 0); cara.add(m); return m; });
  /* brazos de mitón: pivote en el hombro */
  const brazos = [-1, 1].map(s => {
    const h = new THREE.Group(); h.position.set(s * (cw / 2 + .07), ch * .82, 0); cuerpo.add(h);
    const b = new THREE.Mesh(caja(.17, .38, .2, .07), M.ropa); b.position.y = -.17; h.add(b);
    const mano = new THREE.Mesh(caja(.19, .16, .21, .07), M.piel); mano.position.y = -.4; h.add(mano);
    return h;
  });
  /* piernas: pivote en la cadera */
  const piernas = [-1, 1].map(s => {
    const h = new THREE.Group(); h.position.set(s * cw * .22, pl, 0); raiz.add(h);
    const p = new THREE.Mesh(caja(.2, pl, .24, .07), M.ropa2); p.position.y = -pl / 2; h.add(p);
    const z = new THREE.Mesh(caja(.24, .12, .32, .05), M.gorro); z.position.set(0, -pl + .06, .04); h.add(z);
    return h;
  });
  raiz.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  const alto = pl + ch + hh;
  return { raiz, cuerpo, cuello, cab, cara, ojos, cejas, boca, comisuras, mejillas, brazos, piernas, M, alto, P };
}

/* ── actuación ─────────────────────────────────────────────────────────
   pose: { x, z, giro, salto, aplasta (−1 estira … +1 aplasta), inclina, cabezaGiro, cabezaInclina, cabezaLado,
           brazos: [[adelante, lado], [adelante, lado]], piernas: [a, b], paso (fase de caminar 0..), anda (0..1 cuánto camina),
           cara: { cejas, cejaAng, ojos (escala), parpadeo, boca (abre 0..1), sonrisa (−1 triste … 1), mejillas } } */
export function posar(m, p){
  const anda = p.anda || 0, f = (p.paso || 0) * Math.PI * 2;
  m.raiz.position.set(p.x || 0, (p.salto || 0) + Math.abs(Math.sin(f)) * .07 * anda, p.z || 0);
  m.raiz.rotation.set(0, p.giro || 0, 0);
  const a = p.aplasta || 0;
  m.cuerpo.scale.set(1 + a * .35, 1 - a * .45, 1 + a * .35);
  m.cuerpo.rotation.set(p.inclina || 0, 0, (p.ladea || 0) + Math.sin(f) * .05 * anda);
  m.cab.rotation.set(p.cabezaInclina || 0, p.cabezaGiro || 0, (p.cabezaLado || 0) + Math.sin(f) * .04 * anda);
  const sq = p.cabezaAplasta || 0; m.cab.scale.set(1 + sq * .45, 1 - sq * .62, 1 + sq * .35);
  const br = p.brazos || [[0, 0], [0, 0]];
  m.brazos.forEach((b, i) => { const s = i ? 1 : -1, w = Math.sin(f + (i ? 0 : Math.PI)) * .7 * anda;
    b.rotation.set(-(br[i][0] || 0) + w, 0, s * (.08 + (br[i][1] || 0))); });
  const pi = p.piernas || [0, 0];
  m.piernas.forEach((g, i) => { g.rotation.set((pi[i] || 0) + Math.sin(f + (i ? Math.PI : 0)) * .75 * anda, 0, 0); });
  /* las piernas siguen al cuerpo si se aplasta */
  m.piernas.forEach(g => { g.position.y = m.P.pierna * (1 - Math.max(0, a) * .3); g.scale.y = 1 - Math.max(0, a) * .3; });
  const c = Object.assign({ cejas: 0, cejaAng: 0, ojos: 1, parpadeo: 0, boca: 0, sonrisa: 0, mejillas: .8, mira: [0, 0] }, p.cara || {});
  m.ojos.forEach((o, i) => { const s = i ? 1 : -1; o.scale.set(c.ojos, c.ojos * Math.max(.08, 1 - c.parpadeo), 1); o.position.x = s * m.P.cabeza[0] * .2 + c.mira[0] * .05; o.position.y = .06 + c.mira[1] * .04; });
  m.cejas.forEach((e, i) => { const s = i ? 1 : -1; e.position.y = .22 + c.cejas * .07; e.rotation.z = -s * c.cejaAng * .5; });
  const abre = cl(c.boca, 0, 1);
  m.boca.scale.set(lerp(.8, 1.15, abre) + Math.max(0, c.sonrisa) * .5, lerp(.35, 1.6, abre), 1);
  m.comisuras.forEach((k, i) => { const s = i ? 1 : -1; k.visible = Math.abs(c.sonrisa) > .1; k.position.set(s * (.1 + Math.max(0, c.sonrisa) * .04), -.15 + c.sonrisa * .035 * (1 - abre), .005); k.rotation.z = s * c.sonrisa * .7; });
  m.mejillas.forEach(k => { k.material.opacity = c.mejillas; });
}
/* cuánto abre la boca según la voz (envolvente a 30/s) */
export function bocaVoz(env, t, t0){ const i = Math.floor((t - t0) * 30); if(!env || i < 0 || i >= env.length) return 0; return cl((env[i] * .7 + (env[i + 1] || 0) * .3) * 1.25 - .08, 0, 1); }
/* parpadeo cada tanto, repetible */
export function parpadea(t, semilla = 0){ const per = 2.7 + (semilla % 3) * .6, u = ((t + semilla * .37) % per) / per; return u > .95 ? Math.sin((u - .95) / .05 * Math.PI) : 0; }

/* ── la mascota del pueblo: Cubín, un bloquecito con orejas que mira todo ── */
export function crearCubin(){
  const raiz = new THREE.Group(), cuerpo = new THREE.Group(); raiz.add(cuerpo);
  const piel = mat(0xffd27a, .7), panza = mat(0xfff1d6, .8), ojo = mat(0x1d140e, .25), brillo = mat(0xffffff, .3, { emissive: 0xffffff, emissiveIntensity: .6 });
  const b = new THREE.Mesh(caja(.6, .48, .55, .16), piel); b.position.y = .3; cuerpo.add(b);
  const p = new THREE.Mesh(caja(.4, .2, .02, .06), panza); p.position.set(0, .2, .28); cuerpo.add(p);
  const orejas = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .18, .52, 0); cuerpo.add(o);
    const m = new THREE.Mesh(caja(.12, .3, .1, .05), piel); m.position.y = .13; o.add(m); return o; });
  const ojos = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .13, .36, .28); cuerpo.add(o);
    o.add(new THREE.Mesh(caja(.09, .13, .03, .04, 2), ojo)); const br = new THREE.Mesh(caja(.03, .04, .02, .01, 1), brillo); br.position.set(.015, .03, .02); o.add(br); return o; });
  const boca = new THREE.Mesh(caja(.1, .05, .02, .02, 2), mat(0x5a2418, .5)); boca.position.set(0, .24, .285); cuerpo.add(boca);
  const cola = new THREE.Mesh(caja(.1, .1, .2, .04), piel); cola.position.set(0, .32, -.32); cuerpo.add(cola);
  raiz.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  return { raiz, cuerpo, orejas, ojos, boca, cola };
}
export function posarCubin(c, { x = 0, z = 0, giro = 0, salto = 0, aplasta = 0, orejas = 0, risa = 0, t = 0 } = {}){
  c.raiz.position.set(x, salto, z); c.raiz.rotation.y = giro;
  const sacude = risa * Math.sin(t * 40) * .08;
  c.cuerpo.scale.set(1 + aplasta * .3, 1 - aplasta * .4 + sacude, 1 + aplasta * .3);
  c.cuerpo.rotation.z = risa * Math.sin(t * 22) * .12;
  c.orejas.forEach((o, i) => o.rotation.z = (i ? -1 : 1) * (.15 + orejas * .5 + Math.sin(t * 9 + i) * .05));
  c.ojos.forEach(o => o.scale.y = risa > .3 ? .25 : 1);
  c.boca.scale.set(1 + risa * .8, 1 + risa * 3, 1);
  c.cola.rotation.y = Math.sin(t * 14) * .5;
}

/* ── LA CONSTRUCTORA: la máquina que se arma Tacho. Bloques de madera y piedra, ojos de foco y un cañón ── */
export function crearMaquina(M){
  const raiz = new THREE.Group(), cuerpo = new THREE.Group(); raiz.add(cuerpo);
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8742e, roughness: .35, metalness: .7 });
  const foco = new THREE.MeshStandardMaterial({ color: 0x3a2a10, roughness: .2, emissive: 0xffc060, emissiveIntensity: 0 });
  const partes = [];
  const pon = (geo, m, x, y, z, padre = cuerpo) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); padre.add(o); partes.push(o); o.userData.fin = o.position.clone(); return o; };
  // patas y orugas
  pon(caja(.5, .5, 1.3, .12), M.piedra, -.55, .25, 0); pon(caja(.5, .5, 1.3, .12), M.piedra, .55, .25, 0);
  // cuerpo de dos bloques
  pon(caja(1.5, 1, 1.1, .12), M.madera, 0, 1.0, 0);
  pon(caja(1.3, .9, 1, .12), M.madera, 0, 1.95, 0);
  // cabeza con dos focos
  const cab = new THREE.Group(); cab.position.set(0, 2.85, 0); cuerpo.add(cab);
  pon(caja(1.1, .8, .9, .14), M.piedra, 0, 0, 0, cab);
  const ojos = [-1, 1].map(s => pon(caja(.26, .26, .1, .1), foco, s * .25, .05, .46, cab));
  pon(caja(.5, .08, .06, .03), metal, 0, -.2, .46, cab);
  // chimenea
  pon(caja(.25, .6, .25, .06), metal, .3, .6, -.1, cab);
  // brazo cañón al lado derecho
  const hombro = new THREE.Group(); hombro.position.set(.85, 2.0, 0); cuerpo.add(hombro);
  pon(caja(.4, .4, .4, .1), metal, .15, 0, 0, hombro);
  const canon = pon(caja(.42, .42, 1.2, .12), M.maderaO, .25, 0, .55, hombro);
  pon(caja(.5, .5, .2, .08), metal, .25, 0, 1.15, hombro);
  // brazo izquierdo: una pala
  const hombroI = new THREE.Group(); hombroI.position.set(-.85, 2.0, 0); cuerpo.add(hombroI);
  pon(caja(.3, .9, .3, .1), metal, -.12, -.35, 0, hombroI); pon(caja(.5, .12, .5, .05), metal, -.12, -.85, .1, hombroI);
  raiz.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  return { raiz, cuerpo, cab, ojos, foco, hombro, hombroI, canon, partes };
}
