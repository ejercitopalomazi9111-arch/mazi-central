/* ══════════════════════════════════════════════════════════════════════════
   EL CUERPO · de los 33 puntos de MediaPipe a los huesos del avatar
   ──────────────────────────────────────────────────────────────────────────
   Cómo se mueve cada hueso, en cristiano:
   - La CADERA y el PECHO se orientan con una «base» de tres ejes: la línea de las caderas (o de los hombros) y la
     línea que sube de la cadera a los hombros. Así el avatar se agacha, se tuerce y se ladea contigo.
   - Los BRAZOS, PIERNAS, MANOS y PIES se apuntan: cada hueso gira lo justo para apuntar a donde apunta tu
     segmento (hombro → codo, codo → muñeca…). El hueso nunca se estira: mide lo mismo siempre, así que un brazo
     no se puede «romper» aunque MediaPipe se equivoque.
   - Si un punto deja de verse (te sales de cuadro, te tapas), ese segmento regresa SUAVE a una postura relajada
     en vez de brincar o quedarse torcido. Si dejas de verte entero, el avatar se queda parado tranquilo.
   - Los PIES no patinan: cuando un pie está quieto y apoyado se ancla en su lugar, y el cuerpo se acomoda
     alrededor de él; al levantarlo se suelta despacio.
   Las coordenadas: las de MediaPipe tienen y hacia abajo y z hacia la cámara en negativo; aquí se pasan a las de
   three.js (y arriba, la cámara mira hacia −z). El avatar mira hacia la cámara (+z). Lo que se ve es la copia tal
   cual la ve la cámara; el espejo de la selfie se hace al pintar, no aquí.
   ═════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { FiltroPuntos, UnEuro } from './filtro.js';

/* los índices de MediaPipe Pose. «I» = izquierda DE LA PERSONA (no de la pantalla) */
export const P = { nariz: 0, orejaI: 7, orejaD: 8, hombroI: 11, hombroD: 12, codoI: 13, codoD: 14, munecaI: 15, munecaD: 16,
  menI: 17, menD: 18, indI: 19, indD: 20, caderaI: 23, caderaD: 24, rodI: 25, rodD: 26, tobI: 27, tobD: 28, talI: 29, talD: 30, puntaI: 31, puntaD: 32 };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const paso = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const a3 = (p) => new THREE.Vector3(p.x, -p.y, -(p.z || 0));       // MediaPipe → three.js
const medio = (a, b) => a.clone().add(b).multiplyScalar(.5);

/* qué segmentos se apuntan: [rol del hueso, punto de inicio, punto final, postura relajada (en el marco del padre)] */
const SEGMENTOS = [
  ['lUpperArm', P.hombroI, P.codoI, 'pecho', [.18, -1, .06]],
  ['lLowerArm', P.codoI, P.munecaI, 'pecho', [.06, -1, .3]],
  ['lHand', P.munecaI, 'manoI', 'pecho', [.04, -1, .32]],
  ['rUpperArm', P.hombroD, P.codoD, 'pecho', [-.18, -1, .06]],
  ['rLowerArm', P.codoD, P.munecaD, 'pecho', [-.06, -1, .3]],
  ['rHand', P.munecaD, 'manoD', 'pecho', [-.04, -1, .32]],
  ['lUpperLeg', P.caderaI, P.rodI, 'cadera', [.04, -1, 0]],
  ['lLowerLeg', P.rodI, P.tobI, 'cadera', [.02, -1, -.02]],
  ['lFoot', P.tobI, P.puntaI, 'cadera', [.05, -.35, 1]],
  ['rUpperLeg', P.caderaD, P.rodD, 'cadera', [-.04, -1, 0]],
  ['rLowerLeg', P.rodD, P.tobD, 'cadera', [-.02, -1, -.02]],
  ['rFoot', P.tobD, P.puntaD, 'cadera', [-.05, -.35, 1]],
];
const ROLES_TRONCO = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head'];

/** Una base de tres ejes a partir de «lado» (hacia la izquierda del cuerpo, +x) y «arriba». */
function base(lado, arriba, q = Q()) {
  const x = lado.clone().normalize(), z = V().crossVectors(x, arriba).normalize(), y = V().crossVectors(z, x).normalize();
  if (!isFinite(x.x + y.y + z.z) || z.lengthSq() < .5) return q.identity();
  return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

export class Cuerpo {
  /** @param av el avatar cargado (avatares.js): { raiz, huesos: {rol: Object3D}, hijos: {rol: Object3D|Vector3} } */
  constructor(av) {
    this.av = av; this.reposo = new Map(); this.dirLocal = new Map(); this.dir = new Map(); this.qAntes = new Map();
    this.fMundo = new FiltroPuntos(33, { minimo: 1.0, beta: 1.2 });
    this.fImg = new FiltroPuntos(33, { minimo: 1.4, beta: 2.0 });
    this.fEsc = new UnEuro({ minimo: .25, beta: .02 }); this.fTam = 1;
    this.qCad = Q(); this.qPecho = Q(); this.qCab = Q(); this.visto = 0; this.sinVer = 99;
    this.pies = { l: { anclado: false, punto: V(), corr: V(), quieto: 0 }, r: { anclado: false, punto: V(), corr: V(), quieto: 0 } };
    this.corr = V(); this.prevTob = { l: null, r: null };
    this.medirReposo();
  }
  /** Guarda la pose de reposo de cada hueso (giro local y giro en el mundo) y hacia dónde apunta cada uno. */
  medirReposo() {
    const { raiz, huesos, hijos } = this.av; raiz.updateMatrixWorld(true);
    for (const [rol, h] of Object.entries(huesos)) {
      if (!h) continue;
      const qW = h.getWorldQuaternion(Q()); this.reposo.set(rol, { local: h.quaternion.clone(), mundo: qW });
      const hijo = hijos[rol]; let d = null;
      if (hijo?.isObject3D) d = hijo.getWorldPosition(V()).sub(h.getWorldPosition(V()));
      else if (hijo?.isVector3) d = hijo.clone();
      if (d && d.lengthSq() > 1e-12) this.dirLocal.set(rol, d.normalize().applyQuaternion(qW.clone().invert()));
    }
  }
  /** Pone un hueso con un giro dado EN EL MUNDO (convierte al giro local de su padre). */
  ponerMundo(h, qW) {
    const qp = h.parent ? h.parent.getWorldQuaternion(Q()) : Q();
    h.quaternion.copy(qp.invert().multiply(qW)); h.updateMatrixWorld(true);
  }
  /** Gira un hueso lo mínimo para que apunte a `dir` (en el mundo). */
  apuntar(rol, dir) {
    const h = this.av.huesos[rol], dl = this.dirLocal.get(rol); if (!h || !dl) return;
    const qW = h.getWorldQuaternion(Q()), ahora = dl.clone().applyQuaternion(qW), d = dir.clone().normalize();
    /* qA: desde el reposo. Si el brazo apunta al revés de como está en reposo, el eje de giro queda al azar y el codo
       da la vuelta entera (se medían saltos de 176°). qB: desde el cuadro anterior, siempre un paso chico. Se usa qB
       y se jala poquito hacia qA para que el hueso no se vaya torciendo sobre sí mismo con el tiempo. */
    const qA = Q().setFromUnitVectors(ahora.normalize(), d).multiply(qW), prev = this.qAntes.get(rol);
    let q = qA;
    if (prev) {
      const qB = Q().setFromUnitVectors(dl.clone().applyQuaternion(prev).normalize(), d).multiply(prev);
      q = qB.angleTo(qA) < 1.6 ? qB.slerp(qA, .12) : qB;
    }
    this.ponerMundo(h, q); this.qAntes.set(rol, q.clone());
  }
  reposar() { for (const [rol, r] of this.reposo) this.av.huesos[rol].quaternion.copy(r.local); this.av.raiz.updateMatrixWorld(true); }

  /**
   * Un cuadro.
   * @param r  lo que vio MediaPipe: { mundo: 33 puntos en metros, imagen: 33 puntos normalizados (0-1), manos, cara }
   *           o null si no vio a nadie.
   * @param dt segundos desde el cuadro anterior.
   */
  resolver(r, dt = 1 / 30) {
    dt = cl(dt, 1 / 240, .25);
    const hay = !!(r && r.mundo && r.imagen);
    if (hay) { this.sinVer = 0; this.visto++; } else { this.sinVer += dt; }
    const mundo = hay ? this.fMundo.filtrar(r.mundo, dt).map(a3) : null;
    const img = hay ? this.fImg.filtrar(r.imagen, dt) : this.imgPrev;
    const vis = (i) => hay ? cl(((r.imagen[i].visibility ?? 1) - .35) / .35) : 0;
    this.reposar();
    const kSuave = 1 - Math.exp(-dt * 14), kRelajar = 1 - Math.exp(-dt * 2.5);

    /* EL TRONCO: cadera, pecho y cabeza */
    if (hay) {
      const cI = mundo[P.caderaI], cD = mundo[P.caderaD], hI = mundo[P.hombroI], hD = mundo[P.hombroD];
      const mc = medio(cI, cD), mh = medio(hI, hD), arriba = mh.clone().sub(mc);
      const qc = base(cI.clone().sub(cD), arriba), qp = base(hI.clone().sub(hD), arriba);
      /* la cabeza: línea de las orejas y la nariz (la nariz queda un poco abajo de las orejas: se corrige) */
      const oI = mundo[P.orejaI], oD = mundo[P.orejaD], mo = medio(oI, oD), nariz = mundo[P.nariz];
      const frente = nariz.clone().sub(mo).normalize(), x = oI.clone().sub(oD).normalize();
      const ar = V().crossVectors(frente, x).normalize();
      let qk = base(x, ar); qk.multiply(Q().setFromAxisAngle(V().set(1, 0, 0), -.32));
      if (vis(P.orejaI) + vis(P.orejaD) < .6) qk = qp.clone();
      this.qCad.slerp(qc, kSuave); this.qPecho.slerp(qp, kSuave); this.qCab.slerp(qk, kSuave);
    } else { const I = Q(); this.qCad.slerp(I, kRelajar); this.qPecho.slerp(I, kRelajar); this.qCab.slerp(I, kRelajar); }
    const H = this.av.huesos, rep = (rol) => this.reposo.get(rol)?.mundo;
    const tronco = { hips: this.qCad, spine: this.qCad.clone().slerp(this.qPecho, .5), chest: this.qPecho, upperChest: this.qPecho,
      neck: this.qPecho.clone().slerp(this.qCab, .45), head: this.qCab };
    for (const rol of ROLES_TRONCO) if (H[rol] && rep(rol)) this.ponerMundo(H[rol], tronco[rol].clone().multiply(rep(rol)));

    /* LAS EXTREMIDADES: cada hueso apunta como tu segmento; si no se ve, se relaja */
    const manoI = hay ? medio(mundo[P.indI], mundo[P.menI]) : null, manoD = hay ? medio(mundo[P.indD], mundo[P.menD]) : null;
    for (const [rol, a, b0, marco, relajada] of SEGMENTOS) {
      if (!H[rol] || !this.dirLocal.has(rol)) continue;
      const b = this.av.finDe?.[rol] ?? b0;
      const qMarco = marco === 'pecho' ? this.qPecho : this.qCad;
      const relax = V().fromArray(relajada).normalize().applyQuaternion(qMarco);
      let objetivo = relax, k = kRelajar;
      if (hay) {
        const fin = b === 'manoI' ? manoI : b === 'manoD' ? manoD : mundo[b], ib = typeof b === 'number' ? b : (b === 'manoI' ? P.indI : P.indD);
        const w = Math.min(vis(a), vis(ib));
        if (w > 0) { const med = fin.clone().sub(mundo[a]); if (med.lengthSq() > 1e-8) { objetivo = relax.clone().lerp(med.normalize(), w).normalize(); k = kSuave; } }
      }
      const d = this.dir.get(rol) || objetivo.clone(); d.lerp(objetivo, k).normalize(); this.dir.set(rol, d);
      this.apuntar(rol, d);
    }
    /* los sensores (SlimeVR) mandan sobre la cámara en los huesos que traigan */
    const sens = this.sensores?.vigentes();
    if (sens) for (const rol of [...ROLES_TRONCO, ...SEGMENTOS.map((s) => s[0])]) { const q = sens.get(rol);
      if (q && H[rol] && rep(rol)) this.ponerMundo(H[rol], q.clone().multiply(rep(rol))); }
    this.av.despuesDePose?.();
    if (hay) this.imgPrev = img;
    return { hay, img, mundo };
  }

  /**
   * Pone al avatar encima de la persona en la imagen: la cadera en su cadera y del tamaño de su torso.
   * @param cam  la cámara de three.js con la que se pinta (perspectiva, en el origen mirando a −z)
   * @param img  los 33 puntos normalizados ya suavizados
   * @param aspecto ancho/alto de la imagen
   */
  colocar(cam, img, aspecto, dt = 1 / 30, D = 3) {
    const { raiz } = this.av; if (!img) return;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), altoMundo = 2 * D * t;
    const aMundo = (p) => V().set((p.x * 2 - 1) * D * t * aspecto, (1 - p.y * 2) * D * t, -D);
    const ci = img[P.caderaI], cd = img[P.caderaD], hi = img[P.hombroI], hd = img[P.hombroD];
    const mc = { x: (ci.x + cd.x) / 2, y: (ci.y + cd.y) / 2 }, mh = { x: (hi.x + hd.x) / 2, y: (hi.y + hd.y) / 2 };
    /* el torso en la imagen (en «altos de imagen»), corregido por lo inclinado que esté hacia la cámara */
    const lt = Math.hypot((mh.x - mc.x) * aspecto, mh.y - mc.y);
    const tw = V(0, 1, 0).applyQuaternion(this.qPecho.clone().slerp(this.qCad, .5)), pf = cl(Math.hypot(tw.x, tw.y), .45, 1);
    const tamano = (lt * altoMundo) / (this.av.torso * pf);
    this.fTam = this.fEsc.filtrar(isFinite(tamano) && tamano > 0 ? tamano : this.fTam, dt);
    raiz.scale.setScalar(this.fTam); raiz.position.set(0, 0, 0); raiz.updateMatrixWorld(true);
    /* dónde queda la cadera del avatar ahorita y a dónde tiene que ir */
    const cadAv = this.av.centroCadera(V()), destino = aMundo(mc);
    raiz.position.copy(destino.sub(cadAv)); raiz.updateMatrixWorld(true);
    this.anclarPies(img, dt);
  }

  /** LOS PIES QUE NO PATINAN. Un pie apoyado (quieto en la imagen y abajo) se ancla: se guarda dónde quedó y el
      cuerpo entero se corre lo necesario para que no se mueva. Al levantarse, la corrección se suelta despacio. */
  anclarPies(img, dt) {
    const { raiz } = this.av, kSoltar = 1 - Math.exp(-dt * 5);
    const lados = [['l', P.tobI, P.talI], ['r', P.tobD, P.talD]];
    const piso = Math.max(img[P.tobI].y, img[P.tobD].y, img[P.talI]?.y ?? 0, img[P.talD]?.y ?? 0);
    const corr = V();
    for (const [lado, it, ital] of lados) {
      const p = this.pies[lado], ahora = img[it], antes = this.prevTob[lado]; this.prevTob[lado] = { x: ahora.x, y: ahora.y };
      const vel = antes ? Math.hypot(ahora.x - antes.x, ahora.y - antes.y) / Math.max(dt, 1e-3) : 1;
      const abajo = (img[ital]?.y ?? ahora.y) > piso - .035, visible = (ahora.visibility ?? 1) > .55;
      p.quieto = vel < .09 && abajo && visible ? p.quieto + dt : 0;
      const pos = this.av.pie(lado, V()); if (!pos) continue;
      if (p.quieto > .06) { if (!p.anclado) { p.anclado = true; p.punto.copy(pos).add(this.corr); } p.pos = pos; }
      else p.anclado = false;
    }
    /* con los dos pies apoyados manda el que lleva más tiempo parado: promediar dejaba que los dos patinaran */
    const firme = ['l', 'r'].map((l) => this.pies[l]).filter((p) => p.anclado).sort((a, b) => b.quieto - a.quieto)[0];
    const tope = .18 * this.fTam;
    if (firme) {
      corr.copy(firme.punto).sub(firme.pos);
      /* tope: el ancla corrige deslices, no puede separar al avatar de la persona. Si se pasa, el pie se suelta */
      if (corr.length() > tope) { firme.anclado = false; firme.quieto = 0; this.corr.multiplyScalar(1 - kSoltar); }
      else this.corr.copy(corr);
    } else this.corr.multiplyScalar(1 - kSoltar);
    for (const l of ['l', 'r']) { const p = this.pies[l]; if (p !== firme) p.anclado = false; }
    raiz.position.add(this.corr); raiz.updateMatrixWorld(true);
  }
}
