/* ══════════════════════════════════════════════════════════════════════════
   EL PLANETARIO MECÁNICO · Grupo Mazi
   ──────────────────────────────────────────────────────────────────────────
   Un planetario (orrery) de latón: el Sol fijo en el centro y seis planetas más la Luna, cada uno en su brazo,
   movidos por engranes que EMBONAN DE VERDAD:
     · Cada diente es una curva de evolvente (perfil estándar de 20°), con su número de dientes y su módulo.
     · Cada par se pone a la distancia exacta m·(z1+z2)/2 y su giro sale de z1/z2, con el desfase de medio diente
       para que los dientes de uno caigan en los huecos del otro.
     · Una vuelta de la manivela = un año: la Tierra da una vuelta, Mercurio 4.17 (real 4.15), Venus 1.63 (1.63),
       Marte 0.53 (0.53), Júpiter 0.085 (0.084), Saturno 0.034 (0.034) y la Luna 13.4 (13.37) alrededor de la Tierra.

   La transmisión (como los de relojero):
     · Eje A, junto al centro, con la manivela arriba: mueve los tubos de Tierra, Mercurio, Venus y Marte.
     · Eje B, a 60° del A: lo mueve el A con un tren 8 → 16 (loco) → 32, y mueve Júpiter y Saturno.
     · Los tubos van uno dentro de otro (Tierra adentro, Saturno afuera); cada uno lleva su engrane abajo y su brazo
       arriba. El eje del Sol, quieto, pasa por en medio.
     · La Luna: un engrane fijo al eje del Sol, sobre el brazo de la Tierra, y un tren a lo largo del brazo
       40 → 42 → 10|31 → 10: 12.4 vueltas relativas, más la del brazo = 13.4 al año.

     import { crearPlanetario } from './mecanismo.js';
     const P = await crearPlanetario(THREE, { base: './tex/' });
     escena.add(P.grupo);
     P.poner({ anio, desarme, dibujo, solido, t });   // cada cuadro
   ═════════════════════════════════════════════════════════════════════════ */

const TAU = Math.PI * 2;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = u => u * u * (3 - 2 * u);
const sale = u => 1 - Math.pow(1 - u, 3);

/* números del mecanismo, en metros de escena (la base mide ~2.6 de ancho) */
const D = 0.40;                                   // distancia de los ejes A y B al centro
const ANG_B = Math.PI / 3;                        // el eje B, a 60° del A
const NIVEL = { tren: 0.285, tierra: 0.335, mercurio: 0.385, venus: 0.435, marte: 0.485, jupiter: 0.535, saturno: 0.585 };
const ANCHO = 0.026;                              // grueso de los engranes del tren principal

/* los pares de cada planeta: dientes del eje (z1) y del tubo (z2). El módulo sale solo: m = 2D/(z1+z2) */
const PARES = {
  tierra:   { eje: 'A', z1: 30, z2: 30 },
  mercurio: { eje: 'A', z1: 50, z2: 12 },
  venus:    { eje: 'A', z1: 39, z2: 24 },
  marte:    { eje: 'A', z1: 17, z2: 32 },
  jupiter:  { eje: 'B', z1: 20, z2: 59 },
  saturno:  { eje: 'B', z1: 11, z2: 81 },
};
/* los brazos, de arriba (tubo de adentro) a abajo (tubo de afuera) */
const PLANETAS = [
  { k: 'tierra',   brazo: 1.140, largo: 0.700, alto: 0.135, radio: 0.062, tex: 'tierra.jpg',   giro: 6 },
  { k: 'mercurio', brazo: 1.020, largo: 0.380, alto: 0.030, radio: 0.034, tex: 'mercurio.jpg', giro: 1 },
  { k: 'venus',    brazo: 0.940, largo: 0.540, alto: 0.070, radio: 0.054, tex: 'venus.jpg',    giro: -.4 },
  { k: 'marte',    brazo: 0.880, largo: 0.880, alto: 0.190, radio: 0.044, tex: 'marte.jpg',    giro: 5 },
  { k: 'jupiter',  brazo: 0.830, largo: 1.060, alto: 0.250, radio: 0.112, tex: 'jupiter.jpg',  giro: 12 },
  { k: 'saturno',  brazo: 0.780, largo: 1.240, alto: 0.300, radio: 0.092, tex: 'saturno.jpg',  giro: 11 },
];
const TUBO_R0 = 0.016, TUBO_PASO = 0.0085;        // radios de los tubos anidados (el eje del Sol mide 0.011)

/* ── la forma de un engrane: evolvente de 20°, cubo, barreno y rayos ── */
function formaEngrane(THREE, { z, m, barreno, rayos = 0, cubo = 0 }){
  const r = m * z / 2, ra = r + m, rf = Math.max(r - 1.25 * m, barreno + m * .6), rb = r * Math.cos(20 * Math.PI / 180);
  const inv = a => Math.tan(a) - a;
  const ap = Math.acos(rb / r), medio = Math.PI / (2 * z) + inv(ap);   // medio grueso angular en el círculo base
  const desfase = rho => rho <= rb ? medio : medio - inv(Math.acos(rb / rho));
  const pts = [], N = 7;
  for(let i = 0; i < z; i++){
    const c = i * TAU / z;
    const r0 = Math.max(rf, Math.min(rb, ra));
    /* raíz hasta el flanco derecho */
    pts.push([c - desfase(rf) - (Math.PI / z - medio) * .0, rf]);
    for(let j = 0; j <= N; j++){ const rho = r0 + (ra - r0) * j / N; pts.push([c - desfase(rho), rho]); }
    for(let j = N; j >= 0; j--){ const rho = r0 + (ra - r0) * j / N; pts.push([c + desfase(rho), rho]); }
    pts.push([c + desfase(rf), rf]);
  }
  const s = new THREE.Shape();
  pts.forEach(([a, rr], i) => { const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); });
  s.closePath();
  /* barreno */
  const h = new THREE.Path(); h.absarc(0, 0, barreno, 0, TAU, true); s.holes.push(h);
  /* ventanas entre los rayos: sólo en engranes grandes */
  const rin = Math.max(cubo, barreno + m * 2.2), rout = rf - m * 1.6;
  if(rayos && rout - rin > m * 3){
    const anchoRayo = Math.max(m * 1.6, (rout - rin) * .22);
    for(let k = 0; k < rayos; k++){
      const a0 = k * TAU / rayos, a1 = (k + 1) * TAU / rayos;
      const dIn = anchoRayo / rin, dOut = anchoRayo / rout;
      const p = new THREE.Path();
      p.moveTo(Math.cos(a0 + dIn) * rin, Math.sin(a0 + dIn) * rin);
      p.absarc(0, 0, rin, a0 + dIn, a1 - dIn, false);
      p.lineTo(Math.cos(a1 - dOut) * rout, Math.sin(a1 - dOut) * rout);
      p.absarc(0, 0, rout, a1 - dOut, a0 + dOut, true);
      p.closePath();
      s.holes.push(p);
    }
  }
  return { s, r, ra };
}

function geoEngrane(THREE, opts, ancho){
  const { s, r, ra } = formaEngrane(THREE, opts);
  const g = new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: true, bevelThickness: opts.m * .12, bevelSize: opts.m * .1, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -ancho / 2); g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  g.userData = { r, ra };
  return g;
}

/* el desfase para que dos engranes embonen: a gira θa, su compañero b (en la dirección α vista en el plano del engrane) */
const embona = (ta, za, zb, alfa) => -(za / zb) * (ta - alfa) + alfa + Math.PI + Math.PI / zb;
/* ángulo en el plano del engrane (x, -z) del punto (x, z) visto desde (x0, z0) */
const angulo = (x0, z0, x, z) => Math.atan2(-(z - z0), x - x0);

export async function crearPlanetario(THREE, { base = './tex/', ligero = false } = {}){
  const carga = new THREE.TextureLoader();
  const tex = (f, srgb = true, rep = 1) => new Promise(res => carga.load(base + f, t => {
    if(srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; res(t);
  }, undefined, () => res(null)));
  const [wDiff, wRough] = await Promise.all([tex('madera_diff.jpg', true, 1.4), tex('madera_rough.jpg', false, 1.4)]);
  const texPlaneta = {};
  await Promise.all([...PLANETAS.map(p => p.tex), 'sol.jpg', 'luna.jpg', 'anillo.png'].map(async f => { texPlaneta[f] = await tex(f); if(texPlaneta[f]) texPlaneta[f].repeat.set(1, 1); }));

  /* ── materiales: latón pulido, latón viejo (brazos), acero (ejes), oro (postes), madera ── */
  const metal = (color, rough, extra = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 1, ...extra });
  const MAT = {
    laton:  metal('#E3BF6A', .34),
    latonV: metal('#B8873A', .46),
    acero:  metal('#C9CDD3', .3),
    oro:    metal('#F1CF7C', .24),
    cobre:  metal('#D08A55', .36),
    madera: new THREE.MeshPhysicalMaterial({ map: wDiff, roughnessMap: wRough, roughness: .9, clearcoat: .6, clearcoatRoughness: .25, color: '#B98A68' }),
  };
  const todos = Object.values(MAT);

  /* ── las piezas: cada una es una malla suelta con su pose armada, que el planetario calcula cada cuadro ── */
  const grupo = new THREE.Group(); grupo.name = 'planetario';
  const piezas = [];
  function pieza(geo, mat, nombre, pose){
    const malla = new THREE.Mesh(geo, mat); malla.castShadow = true; malla.receiveShadow = true; malla.name = nombre;
    malla.matrixAutoUpdate = false;
    grupo.add(malla);
    const p = { malla, nombre, pose, i: piezas.length };
    piezas.push(p); return p;
  }
  const cil = (r, h, seg = 32) => new THREE.CylinderGeometry(r, r, h, seg);
  const tubo = (r1, r0, h, seg = 32) => {           // tubo con hueco: un anillo extruido
    const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, TAU, false); const p = new THREE.Path(); p.absarc(0, 0, r0, 0, TAU, true); s.holes.push(p);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg }); g.rotateX(-Math.PI / 2); return g;
  };
  const tornillo = (() => { const g = new THREE.CylinderGeometry(.0075, .0075, .009, 6); g.translate(0, .0045, 0); return g; })();
  const remache = (() => { const g = new THREE.SphereGeometry(.009, 12, 6, 0, TAU, 0, Math.PI / 2); return g; })();

  /* estado común que las poses leen */
  const E = { anio: 0, ang: {}, brazo: {} };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), EJE_Y = new THREE.Vector3(0, 1, 0);
  /* pose de algo en el plano, girado th sobre su eje, y montado en un brazo que gira br */
  const fija = (x, y, z, th = 0) => () => ({ x, y, z, th });
  const enBrazo = (k, x, y, z, thFn = () => 0) => () => { const b = E.brazo[k]; const c = Math.cos(b), s = Math.sin(b);
    return { x: x * c + z * s, y, z: -x * s + z * c, th: b + thFn() }; };

  /* ── la base: zócalo de madera, patas y el anillo del calendario ── */
  const ZOC_R = 1.36, ZOC_H = .15;
  pieza(cil(ZOC_R, ZOC_H, 96).translate(0, ZOC_H / 2 + .05, 0), MAT.madera, 'zócalo', fija(0, 0, 0));
  const pataG = new THREE.SphereGeometry(.07, 24, 12); pataG.scale(1, .7, 1); pataG.translate(0, .045, 0);
  for(let k = 0; k < 4; k++){ const a = Math.PI / 4 + k * TAU / 4; pieza(pataG, MAT.latonV, 'pata ' + (k + 1), fija(Math.cos(a) * 1.12, 0, Math.sin(a) * 1.12)); }
  /* el anillo del calendario: 36 placas de latón, cada una con su remache y, cada tres, una estrella */
  const ANI_R0 = 1.08, ANI_R1 = 1.30, ANI_Y = ZOC_H + .05;
  for(let k = 0; k < 36; k++){
    const a0 = k * TAU / 36 + .004, a1 = (k + 1) * TAU / 36 - .004, s = new THREE.Shape();
    s.absarc(0, 0, ANI_R1, a0, a1, false); s.lineTo(Math.cos(a1) * ANI_R0, Math.sin(a1) * ANI_R0); s.absarc(0, 0, ANI_R0, a1, a0, true); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 1, curveSegments: 6 }); g.rotateX(-Math.PI / 2);
    pieza(g, k % 2 ? MAT.laton : MAT.latonV, 'placa ' + (k + 1), fija(0, ANI_Y, 0));
    const am = (a0 + a1) / 2;
    pieza(remache, MAT.oro, 'remache ' + (k + 1), fija(Math.cos(am) * (ANI_R1 - .025), ANI_Y + .014, -Math.sin(am) * (ANI_R1 - .025)));
    if(k % 3 === 0){
      const est = new THREE.Shape();
      for(let j = 0; j < 10; j++){ const rr = j % 2 ? .011 : .026, aa = j * Math.PI / 5 + Math.PI / 2; j ? est.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr) : est.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
      const eg = new THREE.ExtrudeGeometry(est, { depth: .006, bevelEnabled: false }); eg.rotateX(-Math.PI / 2);
      pieza(eg, MAT.oro, 'estrella ' + (k / 3 + 1), fija(Math.cos(am) * (ANI_R0 + .06), ANI_Y + .014, -Math.sin(am) * (ANI_R0 + .06)));
    }
  }

  /* ── la caja del tren: dos platinas y seis pilares con sus tuercas ── */
  const PLA_R = .80, PLA_Y0 = .245, PLA_Y1 = .632, PLA_H = .016;
  pieza(tubo(PLA_R, .013, PLA_H, 96), MAT.latonV, 'platina de abajo', fija(0, PLA_Y0, 0));
  /* la de arriba con hueco para los tubos y los ejes */
  { const s = new THREE.Shape(); s.absarc(0, 0, PLA_R, 0, TAU, false);
    const hc = new THREE.Path(); hc.absarc(0, 0, TUBO_R0 + TUBO_PASO * 6 + .004, 0, TAU, true); s.holes.push(hc);
    for(const a of [0, ANG_B]){ const hh = new THREE.Path(); hh.absarc(Math.cos(a) * D, Math.sin(a) * D, .012, 0, TAU, true); s.holes.push(hh); }
    /* ventanas para que se vea el tren desde arriba (lejos de los ejes A y B) */
    for(const [g0, g1] of [[92, 152], [168, 228], [244, 304], [320, 340]]){ const a0 = g0 * Math.PI / 180, a1 = g1 * Math.PI / 180, ri = .13, ro = .66, w = new THREE.Path();
      w.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri); w.absarc(0, 0, ri, a0, a1, false); w.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro); w.absarc(0, 0, ro, a1, a0, true); w.closePath(); s.holes.push(w); }
    const g = new THREE.ExtrudeGeometry(s, { depth: PLA_H, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 1, curveSegments: 64 }); g.rotateX(-Math.PI / 2);
    pieza(g, MAT.latonV, 'platina de arriba', fija(0, PLA_Y1, 0)); }
  const pilarG = cil(.016, PLA_Y1 - PLA_Y0 - PLA_H, 20).translate(0, (PLA_Y1 - PLA_Y0 - PLA_H) / 2, 0);
  const tuercaG = new THREE.CylinderGeometry(.022, .022, .012, 6).translate(0, .006, 0);
  for(let k = 0; k < 6; k++){
    const a = Math.PI / 6 + k * TAU / 6 + .08, x = Math.cos(a) * .74, z = -Math.sin(a) * .74;
    pieza(pilarG, MAT.oro, 'pilar ' + (k + 1), fija(x, PLA_Y0 + PLA_H, z));
    pieza(tuercaG, MAT.acero, 'tuerca ' + (2 * k + 1), fija(x, PLA_Y1 + PLA_H, z));
    pieza(tuercaG, MAT.acero, 'tuerca ' + (2 * k + 2), fija(x, PLA_Y0 - .012, z));
  }
  /* los bujes donde salen los ejes por la platina, y sus arandelas */
  const bujeG = tubo(.026, .0105, .02, 20);
  for(const [n, a] of [['buje del eje A', 0], ['buje del eje B', ANG_B]]) pieza(bujeG, MAT.oro, n, fija(Math.cos(a) * D, PLA_Y1 + PLA_H, -Math.sin(a) * D));
  pieza(tubo(.082, TUBO_R0 + TUBO_PASO * 5 + .001, .018, 48), MAT.oro, 'buje central', fija(0, PLA_Y1 + PLA_H, 0));
  const arandelaG = tubo(.02, .0105, .004, 20);
  for(const [n, a, y] of [['arandela A1', 0, PLA_Y0 + PLA_H], ['arandela B1', ANG_B, PLA_Y0 + PLA_H], ['arandela A2', 0, PLA_Y1 - .004], ['arandela B2', ANG_B, PLA_Y1 - .004]])
    pieza(arandelaG, MAT.acero, n, fija(Math.cos(a) * D, y, -Math.sin(a) * D));
  /* las patas cortas que paran la caja sobre el zócalo */
  const columnaG = cil(.03, PLA_Y0 - ZOC_H - .05, 20).translate(0, (PLA_Y0 - ZOC_H - .05) / 2, 0);
  for(let k = 0; k < 4; k++){ const a = k * TAU / 4 + Math.PI / 4; pieza(columnaG, MAT.laton, 'columna ' + (k + 1), fija(Math.cos(a) * .55, ZOC_H + .05, Math.sin(a) * .55)); }

  /* ── los ejes ── */
  const ejeA = { x: D, z: 0 }, ejeB = { x: Math.cos(ANG_B) * D, z: -Math.sin(ANG_B) * D };
  const SOL_Y = 1.48;
  pieza(cil(.011, SOL_Y - PLA_Y0, 20).translate(0, (SOL_Y - PLA_Y0) / 2, 0), MAT.acero, 'eje del Sol', fija(0, PLA_Y0, 0));
  pieza(cil(.010, .42, 16).translate(0, .21, 0), MAT.acero, 'eje A', () => ({ x: ejeA.x, y: PLA_Y0 + .005, z: ejeA.z, th: E.ang.A }));
  pieza(cil(.010, PLA_Y1 - PLA_Y0 + .03, 16).translate(0, (PLA_Y1 - PLA_Y0 + .03) / 2, 0), MAT.acero, 'eje B', () => ({ x: ejeB.x, y: PLA_Y0 + .005, z: ejeB.z, th: E.ang.B }));

  /* ── los engranes del tren principal ── */
  const engranes = [];
  function engrane(nombre, z, m, x, y, zc, angFn, { mat = MAT.laton, ancho = ANCHO, barreno = .011, rayos } = {}){
    const r = m * z / 2;
    const g = geoEngrane(THREE, { z, m, barreno, rayos: rayos ?? (r > .12 ? 6 : r > .07 ? 4 : 0), cubo: Math.min(r * .32, .04) }, ancho);
    const p = pieza(g, mat, nombre, () => ({ x, y, z: zc, th: angFn() }));
    p.engrane = { z, m, r }; engranes.push(p);
    /* el cubo (la maza) que lo amarra al eje, con su tornillo */
    if(r > .05){ const cg = tubo(Math.min(r * .3, .034), barreno, ancho * 1.6, 24); cg.translate(0, -ancho * .8, 0);
      pieza(cg, MAT.latonV, 'maza de ' + nombre, () => ({ x, y, z: zc, th: angFn() })); }
    return p;
  }

  /* el tren del eje A al B: 8 → 16 (loco) → 32. El loco va donde las dos distancias cuadran, del lado de afuera */
  const mT = .012, dAL = mT * (8 + 16) / 2, dLB = mT * (16 + 32) / 2;
  const loco = (() => { const ax = ejeA.x, az = ejeA.z, bx = ejeB.x, bz = ejeB.z, dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    const a = (dAL * dAL - dLB * dLB + d * d) / (2 * d), h = Math.sqrt(Math.max(0, dAL * dAL - a * a));
    const px = ax + a * dx / d, pz = az + a * dz / d, c1 = { x: px + h * -dz / d, z: pz + h * dx / d }, c2 = { x: px - h * -dz / d, z: pz - h * dx / d };
    return Math.hypot(c1.x, c1.z) > Math.hypot(c2.x, c2.z) ? c1 : c2; })();
  pieza(cil(.009, .06, 12).translate(0, .03, 0), MAT.acero, 'perno del loco', fija(loco.x, PLA_Y0 + .005, loco.z));

  /* los ángulos: el eje A manda (una vuelta = un año, hacia atrás para que la Tierra vaya hacia adelante) */
  function calcular(){
    const A = -TAU * E.anio; E.ang.A = A;
    const aAL = angulo(ejeA.x, ejeA.z, loco.x, loco.z), aLB = angulo(loco.x, loco.z, ejeB.x, ejeB.z);
    E.ang.loco = embona(A, 8, 16, aAL);
    E.ang.B32 = embona(E.ang.loco, 16, 32, aLB);
    E.ang.B = E.ang.B32;                                         // el 32 va fijo al eje B
    for(const [k, p] of Object.entries(PARES)){
      const ej = p.eje === 'A' ? ejeA : ejeB, base = p.eje === 'A' ? E.ang.A : E.ang.B;
      const a = angulo(ej.x, ej.z, 0, 0);
      E.ang['eje-' + k] = base;
      E.ang['tubo-' + k] = embona(base, p.z1, p.z2, a);
      E.brazo[k] = E.ang['tubo-' + k] - E.ang0['tubo-' + k];     // el brazo arranca en su lugar del año 0
    }
    /* la Luna: el 40 fijo, visto desde el brazo, gira −brazo; de ahí 42, 10|31 y 10 */
    const b = E.brazo.tierra;
    E.ang.fijo = -b;
    E.ang.l42 = embona(E.ang.fijo, 40, 42, 0);
    E.ang.l10 = embona(E.ang.l42, 42, 10, 0); E.ang.l31 = E.ang.l10;
    E.ang.luna = embona(E.ang.l31, 31, 10, 0);
    E.lunaBrazo = E.ang.luna - E.ang0.luna;
  }
  E.ang0 = {}; { const guarda = E.anio; E.anio = 0; E.brazo = {}; E.ang0 = { 'tubo-tierra': 0 };
    /* primera pasada para saber dónde arranca cada tubo, y así el año 0 deja los brazos repartidos a mano */
    const ini = {}; for(const k of Object.keys(PARES)) ini['tubo-' + k] = 0; ini.luna = 0; E.ang0 = ini; calcular();
    const ARRANQUE = { tierra: 0, mercurio: 2.2, venus: 4.1, marte: 1.2, jupiter: 3.3, saturno: 5.2 };
    const fin = {}; for(const k of Object.keys(PARES)) fin['tubo-' + k] = E.ang['tubo-' + k] - ARRANQUE[k]; fin.luna = E.ang.luna - .8; E.ang0 = fin; E.anio = guarda; }

  engrane('engrane de 8', 8, mT, ejeA.x, NIVEL.tren, ejeA.z, () => E.ang.A, { mat: MAT.acero, barreno: .010 });
  engrane('engrane loco', 16, mT, loco.x, NIVEL.tren, loco.z, () => E.ang.loco, { mat: MAT.cobre, barreno: .009 });
  engrane('engrane de 32', 32, mT, ejeB.x, NIVEL.tren, ejeB.z, () => E.ang.B32, { barreno: .010 });
  for(const [k, p] of Object.entries(PARES)){
    const m = 2 * D / (p.z1 + p.z2), ej = p.eje === 'A' ? ejeA : ejeB, i = Object.keys(PARES).indexOf(k);
    const rT = TUBO_R0 + TUBO_PASO * i;
    engrane(`engrane del eje (${k}, ${p.z1})`, p.z1, m, ej.x, NIVEL[k], ej.z, () => E.ang['eje-' + k], { mat: i % 2 ? MAT.cobre : MAT.laton, barreno: .010 });
    engrane(`engrane de ${k} (${p.z2})`, p.z2, m, 0, NIVEL[k], 0, () => E.ang['tubo-' + k], { barreno: rT });
  }

  /* ── los tubos, los brazos y los planetas ── */
  const TUBO_TOP = {};
  PLANETAS.forEach((pl, i) => {
    const r1 = TUBO_R0 + TUBO_PASO * i, r0 = r1 - .0052, y0 = NIVEL[pl.k] - ANCHO / 2, y1 = pl.brazo;
    TUBO_TOP[pl.k] = y1;
    pieza(tubo(r1, r0, y1 - y0, 28), i % 2 ? MAT.latonV : MAT.laton, 'tubo de ' + pl.k, () => ({ x: 0, y: y0, z: 0, th: E.brazo[pl.k] }));
    /* el collarín donde nace el brazo */
    pieza(tubo(r1 + .012, r1, .03, 28).translate(0, -.012, 0), MAT.oro, 'collarín de ' + pl.k, () => ({ x: 0, y: y1, z: 0, th: E.brazo[pl.k] }));
    /* el brazo: una barra que se adelgaza hacia la punta */
    const s = new THREE.Shape(), a0 = .02, a1 = .011;
    s.moveTo(0, -a0); s.lineTo(pl.largo, -a1); s.absarc(pl.largo, 0, a1, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, a0); s.absarc(0, 0, a0, Math.PI / 2, Math.PI * 1.5, false);
    const bg = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 1, curveSegments: 12 });
    bg.rotateX(-Math.PI / 2);
    pieza(bg, i % 2 ? MAT.laton : MAT.latonV, 'brazo de ' + pl.k, () => ({ x: 0, y: y1, z: 0, th: E.brazo[pl.k] }));
    /* dos tornillos que amarran el brazo al collarín */
    for(const d of [.032, .055]) pieza(tornillo, MAT.acero, `tornillo ${d === .032 ? 1 : 2} del brazo de ${pl.k}`, enBrazo(pl.k, d, y1 + .016, 0));
    /* el poste y el planeta */
    if(pl.k !== 'tierra'){
      pieza(cil(.0065, pl.alto, 12).translate(0, pl.alto / 2, 0), MAT.oro, 'poste de ' + pl.k, enBrazo(pl.k, pl.largo, y1 + .016, 0));
      pieza(new THREE.SphereGeometry(pl.radio, 48, 24), new THREE.MeshStandardMaterial({ map: texPlaneta[pl.tex], roughness: .85, metalness: 0 }), pl.k,
        enBrazo(pl.k, pl.largo, y1 + .016 + pl.alto + pl.radio * .8, 0, () => E.anio * pl.giro * TAU * .02 + E.t * .25));
      if(pl.k === 'saturno'){
        const rg = new THREE.RingGeometry(pl.radio * 1.25, pl.radio * 2.2, 96, 1);
        /* la textura del anillo va de adentro hacia afuera: se reacomodan las UV por radio */
        const pos = rg.attributes.position, uv = rg.attributes.uv, v3 = new THREE.Vector3();
        for(let j = 0; j < pos.count; j++){ v3.fromBufferAttribute(pos, j); uv.setXY(j, (v3.length() - pl.radio * 1.25) / (pl.radio * .95), .5); }
        rg.rotateX(-Math.PI / 2);
        const am = new THREE.MeshStandardMaterial({ map: texPlaneta['anillo.png'], transparent: true, side: THREE.DoubleSide, roughness: .9, alphaTest: .05 });
        if(am.map){ am.map.wrapS = THREE.ClampToEdgeWrapping; }
        const p = pieza(rg, am, 'anillo de Saturno', enBrazo(pl.k, pl.largo, y1 + .016 + pl.alto + pl.radio * .8, 0));
        p.inclina = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .45);
      }
    }
  });

  /* ── la Tierra y su Luna, con el tren sobre el brazo ── */
  const mL = .008, YL = TUBO_TOP.tierra + .016 + .002, AL = .018;
  const pos42 = mL * (40 + 42) / 2, pos10 = pos42 + mL * (42 + 10) / 2, posT = pos10 + mL * (31 + 10) / 2;   // = 0.700
  const engLuna = (nombre, z, x, y, angFn, mat, barreno = .007) => {
    const r = mL * z / 2;
    const g = geoEngrane(THREE, { z, m: mL, barreno, rayos: r > .1 ? 5 : r > .06 ? 4 : 0, cubo: Math.min(r * .3, .03) }, AL);
    const p = pieza(g, mat, nombre, enBrazo('tierra', x, y, 0, angFn)); p.engrane = { z, m: mL, r }; engranes.push(p); return p;
  };
  /* el 40 está fijo al eje del Sol: no gira con el brazo (su ángulo en el mundo es 0) */
  { const g = geoEngrane(THREE, { z: 40, m: mL, barreno: .011, rayos: 5, cubo: .03 }, AL);
    const p = pieza(g, MAT.acero, 'engrane fijo de la Luna (40)', fija(0, YL + AL / 2, 0, 0)); p.engrane = { z: 40, m: mL }; engranes.push(p); }
  engLuna('engrane loco de la Luna (42)', 42, pos42, YL + AL / 2, () => E.ang.l42, MAT.cobre);
  engLuna('piñón de la Luna (10)', 10, pos10, YL + AL / 2, () => E.ang.l10, MAT.acero, .005);
  engLuna('rueda de la Luna (31)', 31, pos10, YL + AL * 1.5 + .002, () => E.ang.l31, MAT.laton, .006);
  engLuna('engrane de la Luna (10)', 10, posT, YL + AL * 1.5 + .002, () => E.ang.luna, MAT.oro, .006);
  for(const [n, x, h] of [['perno del loco de la Luna', pos42, AL + .01], ['perno de la rueda de la Luna', pos10, AL * 2 + .012]])
    pieza(cil(.005, h, 10).translate(0, h / 2, 0), MAT.acero, n, enBrazo('tierra', x, YL - .002, 0));
  /* el poste de la Tierra; la Luna gira en su propio tubo alrededor de él */
  const tierra = PLANETAS[0], YTop = YL + AL * 2 + .004;
  pieza(cil(.006, tierra.alto + .03, 12).translate(0, (tierra.alto + .03) / 2, 0), MAT.oro, 'poste de la Tierra', enBrazo('tierra', posT, YL - .002, 0));
  const lunaPose = (dy, r, extra = 0) => () => { const b = E.brazo.tierra, c = Math.cos(b), s = Math.sin(b), cx = posT * c, cz = -posT * s;
    const lb = E.lunaBrazo + b, cc = Math.cos(lb), ss = Math.sin(lb);
    return { x: cx + r * cc, y: YTop + dy, z: cz - r * ss, th: lb + extra }; };
  pieza(tubo(.011, .0068, .05, 16), MAT.laton, 'tubo de la Luna', lunaPose(0, 0));
  { const s = new THREE.Shape(), a0 = .009, a1 = .006, L = .13;
    s.moveTo(0, -a0); s.lineTo(L, -a1); s.absarc(L, 0, a1, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, a0); s.absarc(0, 0, a0, Math.PI / 2, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2);
    pieza(g, MAT.oro, 'brazo de la Luna', lunaPose(.05, 0)); }
  pieza(cil(.004, .05, 8).translate(0, .025, 0), MAT.oro, 'poste de la Luna', lunaPose(.058, .13));
  pieza(new THREE.SphereGeometry(.02, 32, 16), new THREE.MeshStandardMaterial({ map: texPlaneta['luna.jpg'], roughness: .95 }), 'Luna', lunaPose(.12, .13));
  pieza(new THREE.SphereGeometry(tierra.radio, 64, 32), new THREE.MeshStandardMaterial({ map: texPlaneta[tierra.tex], roughness: .7 }), 'Tierra',
    () => { const b = E.brazo.tierra, c = Math.cos(b), s = Math.sin(b); return { x: posT * c, y: YL - .002 + tierra.alto + .03 + tierra.radio * .85, z: -posT * s, th: E.anio * TAU * 3 + E.t * .3 }; });
  { const p = piezas[piezas.length - 1]; p.inclina = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), .41); }

  /* ── el Sol, quieto en la punta de su eje, y la manivela en el eje A ── */
  const solMat = new THREE.MeshStandardMaterial({ map: texPlaneta['sol.jpg'], emissive: '#ffffff', emissiveMap: texPlaneta['sol.jpg'], emissiveIntensity: 2.2, roughness: 1 });
  pieza(new THREE.SphereGeometry(.15, 64, 32), solMat, 'Sol', () => ({ x: 0, y: SOL_Y + .13, z: 0, th: E.t * .05 }));
  pieza(new THREE.ConeGeometry(.05, .06, 24).translate(0, .03, 0), MAT.oro, 'copa del Sol', fija(0, SOL_Y - .02, 0));
  const MANI_Y = PLA_Y0 + .005 + .41;
  { const s = new THREE.Shape(); s.moveTo(0, -.016); s.lineTo(.16, -.011); s.absarc(.16, 0, .011, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, .016); s.absarc(0, 0, .016, Math.PI / 2, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 1 }); g.rotateX(-Math.PI / 2);
    pieza(g, MAT.latonV, 'manivela', () => ({ x: ejeA.x, y: MANI_Y, z: ejeA.z, th: E.ang.A }));
    pieza(cil(.012, .055, 16).translate(0, .0275, 0), MAT.madera, 'mango de la manivela', () => { const a = E.ang.A; return { x: ejeA.x + Math.cos(a) * .16, y: MANI_Y + .012, z: ejeA.z - Math.sin(a) * .16, th: 0 }; });
    pieza(new THREE.SphereGeometry(.018, 16, 10), MAT.oro, 'perilla', () => { const a = E.ang.A; return { x: ejeA.x + Math.cos(a) * .16, y: MANI_Y + .078, z: ejeA.z - Math.sin(a) * .16, th: 0 }; }); }

  /* ── el dibujo a línea: la orilla de cada pieza, que se va trazando ── */
  const matLinea = new THREE.LineBasicMaterial({ color: '#F7E7C6', transparent: true, opacity: .95 });
  const planoSolido = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);      // lo sólido: abajo de la altura del escaneo
  const planoLinea = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);        // la línea: arriba
  matLinea.clippingPlanes = [planoLinea];
  const solidos = new Set(piezas.map(p => p.malla.material));
  solidos.forEach(m => { m.clippingPlanes = [planoSolido]; });
  for(const p of piezas){
    const eg = new THREE.EdgesGeometry(p.malla.geometry, 28);
    const ln = new THREE.LineSegments(eg, matLinea); ln.matrixAutoUpdate = false; ln.frustumCulled = false;
    p.linea = ln; p.nLinea = eg.attributes.position.count; grupo.add(ln);
  }

  /* ── el desarme: cada pieza tiene a dónde volar, un giro propio y su turno ── */
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const alturas = piezas.map(p => p.pose().y);
  const ymin = Math.min(...alturas), ymax = Math.max(...alturas);
  for(const p of piezas){
    const q = p.pose(), rr = Math.hypot(q.x, q.z) || 1e-6, nx = q.x / rr, nz = q.z / rr;
    const h = (q.y - ymin) / (ymax - ymin);
    /* vista explotada: se separa hacia arriba por capas (lo de arriba sube más) y hacia afuera */
    const fuera = .25 + rnd() * .55 + (rr < .05 ? 0 : rr * .35);
    p.vuelo = { dx: (rr < .05 ? (rnd() - .5) * .4 : nx * fuera), dy: .15 + h * 1.35 + rnd() * .25, dz: (rr < .05 ? (rnd() - .5) * .4 : nz * fuera),
      eje: new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), giro: (rnd() - .5) * 2.4, fase: rnd() * TAU,
      turno: 1 - h * .8 - rnd() * .2, vuelta: h * .75 + rnd() * .25 };
  }

  /* ── cada cuadro ── */
  const Qx = new THREE.Quaternion(), P0 = new THREE.Vector3();
  function poner({ anio = 0, desarme = 0, armando = false, dibujo = 1, solido = 1, t = 0 } = {}){
    E.anio = anio; E.t = t; calcular();
    /* el escaneo de línea a sólido, de abajo hacia arriba */
    const alto = -0.05 + solido * 1.9;
    planoSolido.constant = alto; planoLinea.constant = -alto + .004;
    matLinea.opacity = .95 * (1 - suave(cl((solido - .85) / .15)));
    for(const p of piezas){
      const q = p.pose();
      Q.setFromAxisAngle(EJE_Y, q.th); if(p.inclina) Q.multiply(p.inclina);
      V.set(q.x, q.y, q.z);
      /* el desarme por turnos: al soltarse sube primero lo de arriba; al armarse llega primero lo de abajo */
      if(desarme > 0){
        const v = p.vuelo, w = 0.55, inicio = (armando ? v.vuelta : v.turno) * (1 - w);
        const u = cl((desarme - inicio) / w), e = armando ? suave(u) : sale(u);
        if(e > 0){
          V.x += v.dx * e; V.y += v.dy * e + Math.sin(t * 1.3 + v.fase) * .025 * e; V.z += v.dz * e;
          Qx.setFromAxisAngle(v.eje, v.giro * e + Math.sin(t * .7 + v.fase) * .25 * e); Q.premultiply(Qx);
        }
      }
      M4.compose(V, Q, S1);
      p.malla.matrix.copy(M4); p.malla.matrixWorldNeedsUpdate = true;
      p.linea.matrix.copy(M4); p.linea.matrixWorldNeedsUpdate = true;
      /* el trazo: cada pieza se dibuja en su turno */
      const tr = cl((dibujo - p.i / piezas.length * .7) / .3);
      p.linea.geometry.setDrawRange(0, Math.floor(p.nLinea * tr / 2) * 2);
      p.linea.visible = tr > 0 && solido < 1;
      p.malla.visible = solido > 0;
    }
  }

  /* comprobación: dos engranes que se tocan tienen el mismo módulo y su distancia es m(z1+z2)/2 */
  function revisar(){
    const fallas = []; poner({ anio: .37 });
    const centro = p => { const q = p.pose(); return { x: q.x, y: q.y, z: q.z }; };
    for(let i = 0; i < engranes.length; i++) for(let j = i + 1; j < engranes.length; j++){
      const a = engranes[i], b = engranes[j], ca = centro(a), cb = centro(b);
      if(Math.abs(ca.y - cb.y) > .004) continue;
      const d = Math.hypot(ca.x - cb.x, ca.z - cb.z), tope = a.engrane.r + b.engrane.r;
      if(d < 1e-4) continue;
      if(d < tope + a.engrane.m * 1.05 && Math.abs(a.engrane.m - b.engrane.m) < 1e-9 && Math.abs(d - tope) < 1e-4) continue;   // embonan
      if(d < tope + Math.max(a.engrane.m, b.engrane.m) * 2.2) fallas.push(`${a.nombre} choca con ${b.nombre} (d=${d.toFixed(4)}, suma=${tope.toFixed(4)})`);
    }
    return fallas;
  }

  const relaciones = { mercurio: PARES.mercurio.z1 / PARES.mercurio.z2, venus: PARES.venus.z1 / PARES.venus.z2, tierra: 1, marte: PARES.marte.z1 / PARES.marte.z2,
    jupiter: (8 / 32) * PARES.jupiter.z1 / PARES.jupiter.z2, saturno: (8 / 32) * PARES.saturno.z1 / PARES.saturno.z2, luna: 1 + (40 / 10) * (31 / 10) };

  poner({});
  return { grupo, piezas, poner, revisar, materiales: MAT, relaciones, centro: new THREE.Vector3(0, .8, 0), engranes, alto: SOL_Y + .3 };
}
