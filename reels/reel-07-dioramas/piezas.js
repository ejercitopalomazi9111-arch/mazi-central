/* LAS PIEZAS DEL REEL 07 · materiales de verdad (texturas CC0 de ambientCG y Poly Haven, ver texturas/CREDITOS.md)
   y los muñecos de plastilina, hechos por piezas para poder posarlos cuadro por cuadro.
     · paloma()   PICO, la mascota de Grupo Mazi (opción A, la elegida)
     · cubi()     opción B · el cubo M con patas (sólo para la hoja de opciones)
     · tlaco()    opción C · un tlacuache vendedor (sólo para la hoja de opciones)
     · bloque()   el narrador, muñeco de bloques
     · palito()   la gente del pueblo, de palitos con cabeza de plastilina
   Cada muñeco regresa un Group con sus partes nombradas (cabeza, alaI, brazoD…) y su pivote donde gira. */
import * as THREE from 'three';

const carga = new THREE.TextureLoader();
const cache = {};
export function tex(ruta, { rep = 1, color = false } = {}){
  const k = ruta + rep + color;
  if(cache[k]) return cache[k];
  const t = carga.load(new URL(ruta, import.meta.url).href);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8;
  if(color) t.colorSpace = THREE.SRGBColorSpace;
  return (cache[k] = t);
}
/* cuántas texturas faltan de cargar: la página espera a que sea 0 antes de decir «listo» */
export const cargadas = () => new Promise((ok) => { THREE.DefaultLoadingManager.onLoad = ok; setTimeout(ok, 15000); });

/* PLASTILINA: color liso + el relieve de espátula de Clay 008, un poco de brillo de grasa */
const matsPl = {};
export function plastilina(color, { rep = 1.4, relieve = .45 } = {}){
  const k = color + rep + relieve;
  if(matsPl[k]) return matsPl[k];
  return (matsPl[k] = new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: 0,
    normalMap: tex('texturas/plastilina/normal.jpg', { rep }), normalScale: new THREE.Vector2(relieve, relieve),
    roughnessMap: tex('texturas/plastilina/aspereza.jpg', { rep }) }));
}
export function papel(tipo = 'papel', { rep = 1, tinte = 0xffffff } = {}){
  return new THREE.MeshStandardMaterial({ color: tinte, roughness: .92, map: tex(`texturas/${tipo}/color.jpg`, { rep, color: true }),
    normalMap: tex(`texturas/${tipo}/normal.jpg`, { rep }), normalScale: new THREE.Vector2(.8, .8) });
}

const esf = (r, m, seg = 28) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .7)), m);
const caja = (x, y, z, m) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z, 2, 2, 2), m);
/* las cajas de plastilina no tienen aristas de navaja: se redondean un poco */
function cajaR(x, y, z, m, r = .04){
  const g = new THREE.BoxGeometry(x, y, z, 6, 6, 6), p = g.attributes.position, v = new THREE.Vector3();
  const h = new THREE.Vector3(x / 2 - r, y / 2 - r, z / 2 - r);
  for(let i = 0; i < p.count; i++){
    v.fromBufferAttribute(p, i);
    const c = v.clone().clamp(h.clone().negate(), h), d = v.clone().sub(c);
    if(d.lengthSq() > 0) v.copy(c.add(d.normalize().multiplyScalar(r)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, m);
}
/* un pivote: el grupo gira en su origen y la pieza cuelga de él */
function pivote(padre, x, y, z, nombre){ const g = new THREE.Group(); g.position.set(x, y, z); g.name = nombre; padre.add(g); return g; }
const sombras = (g) => g.traverse((o) => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
function ojo(r, padre, x, y, z){
  const b = esf(r, plastilina(0xfaf6ee, { relieve: .15 }), 20); b.position.set(x, y, z); padre.add(b);
  const n = esf(r * .55, plastilina(0x1b1412, { relieve: .1 }), 16); n.position.set(0, 0, r * .62); n.name = 'pupila'; b.add(n);
  return b;
}

/* ── PICO · opción A ─────────────────────────────────────────────────────────────
   Una paloma gordita de plastilina gris lavanda (el color del logo, apagado), con casco de obra amarillo:
   «si no existe la herramienta, se construye». Mide ~0.36 de alto. */
export function paloma(){
  const P = new THREE.Group(); P.name = 'pico';
  const pluma = plastilina(0x9C93B8), panza = plastilina(0xD9D2E6), pico_ = plastilina(0xE88A2A), pata = plastilina(0xE0703A);
  const cuerpo = pivote(P, 0, .13, 0, 'cuerpo');
  const c = esf(.12, pluma); c.scale.set(1, .95, 1.15); cuerpo.add(c);
  const p = esf(.085, panza); p.scale.set(.95, 1, .55); p.position.set(0, -.02, .1); cuerpo.add(p);
  /* el cuello tornasol: una franja verde-morada como las palomas de verdad */
  const cu = new THREE.Mesh(new THREE.TorusGeometry(.068, .026, 12, 28), plastilina(0x5F8F86)); cu.rotation.x = Math.PI / 2; cu.position.set(0, .09, .02); cuerpo.add(cu);
  const cabeza = pivote(cuerpo, 0, .13, .03, 'cabeza');
  const h = esf(.075, pluma); cabeza.add(h);
  const pc = new THREE.Mesh(new THREE.ConeGeometry(.024, .07, 14), pico_); pc.rotation.x = Math.PI / 2; pc.position.set(0, -.01, .095); cabeza.add(pc);
  ojo(.022, cabeza, -.036, .018, .058); ojo(.022, cabeza, .036, .018, .058);
  /* el casco de obra */
  const casco = pivote(cabeza, 0, .035, 0, 'casco');
  const cc = new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), plastilina(0xF2C230, { relieve: .25 })); casco.add(cc);
  const ala_ = new THREE.Mesh(new THREE.CylinderGeometry(.088, .088, .012, 28), plastilina(0xF2C230, { relieve: .25 })); ala_.position.set(0, .002, .012); casco.add(ala_);
  const cresta = cajaR(.02, .03, .12, plastilina(0xE0AA1C), .008); cresta.position.set(0, .06, 0); casco.add(cresta);
  casco.rotation.x = -.18;
  for(const s of [-1, 1]){
    const a = pivote(cuerpo, s * .1, .04, -.01, s < 0 ? 'alaI' : 'alaD');
    const am = esf(.075, plastilina(0x857CA3)); am.scale.set(.22, .62, 1.25); am.position.set(0, -.035, -.03); am.rotation.x = .35; a.add(am);
    const pt = pivote(P, s * .045, .03, .02, s < 0 ? 'pataI' : 'pataD');
    const pp = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .05, 8), pata); pp.position.y = -.005; pt.add(pp);
    for(const d of [-.4, 0, .4]){ const de = cajaR(.012, .008, .04, pata, .004); de.position.set(Math.sin(d) * .014, -.03, .02); de.rotation.y = d; pt.add(de); }
  }
  const cola = new THREE.Mesh(new THREE.ConeGeometry(.06, .13, 4), pluma); cola.scale.set(1.3, 1, .35); cola.rotation.x = -Math.PI / 2 + .35; cola.position.set(0, .0, -.17); cuerpo.add(cola);
  sombras(P); return P;
}

/* ── CUBI · opción B ── el cubo M del logo, de plastilina, con patitas y ojos grandes */
export function cubi(){
  const P = new THREE.Group(); P.name = 'cubi';
  const cuerpo = pivote(P, 0, .2, 0, 'cuerpo');
  const c = cajaR(.26, .26, .26, plastilina(0xE2661A), .05); cuerpo.add(c);
  const techo = cajaR(.27, .05, .27, plastilina(0x6E4426), .03); techo.position.y = .15; cuerpo.add(techo);
  for(const s of [-1, 1]){ const l = cajaR(.028, .12, .02, plastilina(0xF7F0E4), .01); l.position.set(s * .065, -.05, .135); cuerpo.add(l);
    const d = cajaR(.024, .08, .02, plastilina(0xF7F0E4), .01); d.position.set(s * .032, -.03, .136); d.rotation.z = s * .7; cuerpo.add(d); }
  const cabeza = pivote(cuerpo, 0, .075, .13, 'cabeza'); ojo(.035, cabeza, -.05, 0, 0); ojo(.035, cabeza, .05, 0, 0);
  for(const s of [-1, 1]){
    const pt = pivote(P, s * .07, .08, 0, s < 0 ? 'pataI' : 'pataD');
    const pp = cajaR(.05, .1, .06, plastilina(0x6E4426), .015); pp.position.y = -.04; pt.add(pp);
    const br = pivote(cuerpo, s * .14, .02, 0, s < 0 ? 'alaI' : 'alaD');
    const b = cajaR(.04, .12, .04, plastilina(0xE2661A), .015); b.position.y = -.05; br.add(b);
  }
  sombras(P); return P;
}

/* ── TLACO · opción C ── un tlacuache con mandil de vendedor */
export function tlaco(){
  const P = new THREE.Group(); P.name = 'tlaco';
  const gris = plastilina(0xA7A3A0), blanco = plastilina(0xEDE7DD), rosa = plastilina(0xE9A0A6);
  const cuerpo = pivote(P, 0, .15, 0, 'cuerpo');
  const c = esf(.13, gris); c.scale.set(.95, 1.1, .9); cuerpo.add(c);
  const man = cajaR(.18, .17, .03, plastilina(0x2F6F8F, { relieve: .2 }), .02); man.position.set(0, -.02, .11); cuerpo.add(man);
  const cabeza = pivote(cuerpo, 0, .16, .02, 'cabeza');
  const h = esf(.085, blanco); h.scale.set(1, .9, 1.15); cabeza.add(h);
  const ho = new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 16), blanco); ho.rotation.x = Math.PI / 2; ho.position.set(0, -.015, .1); cabeza.add(ho);
  const na = esf(.02, rosa); na.position.set(0, -.015, .15); cabeza.add(na);
  ojo(.018, cabeza, -.035, .02, .07); ojo(.018, cabeza, .035, .02, .07);
  for(const s of [-1, 1]){ const o = esf(.035, plastilina(0x2B2522)); o.scale.set(1, 1, .4); o.position.set(s * .06, .075, -.01); cabeza.add(o); }
  const cola = new THREE.Mesh(new THREE.TorusGeometry(.12, .015, 8, 24, Math.PI * 1.3), rosa); cola.position.set(0, -.02, -.16); cola.rotation.y = Math.PI / 2; cuerpo.add(cola);
  for(const s of [-1, 1]){ const pt = pivote(P, s * .06, .05, 0, s < 0 ? 'pataI' : 'pataD'); const pp = esf(.035, plastilina(0x3A3431)); pp.scale.set(1, .7, 1.3); pp.position.y = -.025; pt.add(pp); }
  sombras(P); return P;
}

/* ── EL NARRADOR · muñeco de bloques, nuestro (camisa naranja de la casa, mandil café) ── alto ~0.62 */
export function bloque(){
  const P = new THREE.Group(); P.name = 'narrador';
  const piel = plastilina(0xE7B48A, { relieve: .3 }), camisa = plastilina(0xE2661A), pant = plastilina(0x35506B), zap = plastilina(0x3B2618), pelo = plastilina(0x3B2618);
  const cadera = pivote(P, 0, .25, 0, 'cadera');
  const torso = pivote(cadera, 0, 0, 0, 'torso');
  const t = cajaR(.2, .22, .12, camisa, .03); t.position.y = .12; torso.add(t);
  const cin = cajaR(.205, .03, .125, plastilina(0x6E4426), .01); cin.position.y = .015; torso.add(cin);
  const cabeza = pivote(torso, 0, .245, 0, 'cabeza');
  const h = cajaR(.18, .17, .16, piel, .035); h.position.y = .085; cabeza.add(h);
  const pl = cajaR(.19, .05, .17, pelo, .02); pl.position.set(0, .17, -.005); cabeza.add(pl);
  const fl = cajaR(.19, .07, .04, pelo, .015); fl.position.set(0, .14, -.07); cabeza.add(fl);
  for(const s of [-1, 1]){
    const o = cajaR(.032, .04, .02, plastilina(0x1b1412, { relieve: .1 }), .008); o.position.set(s * .042, .1, .08); o.name = s < 0 ? 'ojoI' : 'ojoD'; cabeza.add(o);
    const ce = cajaR(.045, .012, .02, pelo, .004); ce.position.set(s * .042, .135, .081); ce.name = s < 0 ? 'cejaI' : 'cejaD'; cabeza.add(ce);
  }
  const boca = cajaR(.06, .016, .02, plastilina(0x6A2A22, { relieve: .1 }), .006); boca.position.set(0, .045, .08); boca.name = 'boca'; cabeza.add(boca);
  for(const s of [-1, 1]){
    const b = pivote(torso, s * .13, .21, 0, s < 0 ? 'brazoI' : 'brazoD');
    const bm = cajaR(.06, .2, .07, camisa, .02); bm.position.y = -.09; b.add(bm);
    const ma = cajaR(.055, .05, .06, piel, .02); ma.position.y = -.21; ma.name = 'mano'; b.add(ma);
    const p = pivote(cadera, s * .052, 0, 0, s < 0 ? 'piernaI' : 'piernaD');
    const pm = cajaR(.085, .2, .1, pant, .02); pm.position.y = -.1; p.add(pm);
    const z = cajaR(.09, .05, .13, zap, .02); z.position.set(0, -.225, .015); p.add(z);
  }
  sombras(P); return P;
}

/* ── LA GENTE DEL PUEBLO · palitos de madera con cabeza de plastilina ── alto ~0.5 */
const palo = new THREE.MeshStandardMaterial({ color: 0x8A5A36, roughness: .8 });
export function palito(colorCabeza = 0xE7B48A, colorPlayera = null){
  const P = new THREE.Group(); P.name = 'palito';
  const cil = (l, r = .012) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), palo); m.position.y = -l / 2; return m; };
  const cadera = pivote(P, 0, .2, 0, 'cadera');
  const torso = pivote(cadera, 0, 0, 0, 'torso');
  const tr = cil(.17, .014); tr.position.y = .085; torso.add(tr);
  if(colorPlayera != null){ const pl = cajaR(.08, .1, .05, plastilina(colorPlayera, { relieve: .3 }), .02); pl.position.y = .11; torso.add(pl); }
  const cabeza = pivote(torso, 0, .2, 0, 'cabeza');
  const h = esf(.055, plastilina(colorCabeza)); h.position.y = .03; cabeza.add(h);
  ojo(.012, cabeza, -.02, .04, .045); ojo(.012, cabeza, .02, .04, .045);
  const boca = cajaR(.024, .008, .01, plastilina(0x3a1a14, { relieve: .1 }), .003); boca.position.set(0, .012, .052); boca.name = 'boca'; cabeza.add(boca);
  for(const s of [-1, 1]){
    const b = pivote(torso, s * .016, .16, 0, s < 0 ? 'brazoI' : 'brazoD'); const bm = cil(.14); bm.rotation.z = 0; b.add(bm); b.rotation.z = s * .25;
    const p = pivote(cadera, s * .012, 0, 0, s < 0 ? 'piernaI' : 'piernaD'); p.add(cil(.2, .013)); p.rotation.z = s * .12;
  }
  sombras(P); return P;
}

/* el busca-partes: P.parte('cabeza') */
THREE.Object3D.prototype.parte = function(n){ return this.getObjectByName(n); };
export { cajaR, esf, caja, sombras };
