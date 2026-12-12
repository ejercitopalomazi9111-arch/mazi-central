/* EL FONDO LEJANO del fondo de pantalla (Carlos, 12 dic: «pon en el fondo lejano unas montañas con ciervos y animalitos
   que se muevan por ahí, y súmale cristales flotando»).
   · Las montañas son RELIEVE DE VERDAD: la Sierra Gorda de Querétaro, de los mosaicos públicos de elevación
     (AWS Terrain Tiles, Mapzen/Terrarium, zoom 11, x 454-457 · y 900-903), vistos desde el sur de noche, con neblina
     que separa las capas.
   · Los animales son de Quaternius («Ultimate Animated Animal Pack», CC0): venado, ciervo y zorro, con sus propias
     animaciones (caminar, comer, mirar).
   · Los cristales flotan y giran despacio; brillan con el halo que se dibuja encima.
   Todo se calcula con t (segundos) y todo cierra exacto a los 40 s: el bucle no brinca. */
import * as THREE from 'three';
import { GLTFLoader } from '/marca/anuncios/vendor/loaders/GLTFLoader.js';
import * as Esq from '/marca/anuncios/vendor/utils/SkeletonUtils.js';

const T = 40, TAU = Math.PI * 2, w0 = TAU / T;
const S = (t, per, f = 0) => Math.sin(TAU * t / per + f);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = (u) => u * u * (3 - 2 * u);

export async function crearLejos(canvas, { W = 1920, H = 1080, horizonte = 700, base = './' } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false); r.setClearColor(0, 0); r.autoClear = false;
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  const NIEBLA = new THREE.Color('#1b1230');
  /* los dos lentes ven igual (mismo campo y misma inclinación), así el horizonte de las montañas y el de la pradera
     caen en la misma línea de la pantalla */
  const FOV = 30, inclina = THREE.MathUtils.degToRad(FOV / 2) * (horizonte - H / 2) / (H / 2);

  /* ── LAS MONTAÑAS (1 unidad = 1 km) ── */
  const sm = new THREE.Scene(); sm.fog = new THREE.FogExp2(NIEBLA, .016);
  const N = 512, LADO = 78, EXAG = 4;
  const alt = new Float32Array(await (await fetch(base + 'modelo/alturas-512.f32')).arrayBuffer());
  const PASO = 2, n = N / PASO;
  const geo = new THREE.PlaneGeometry(LADO, LADO, n - 1, n - 1); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pos.setY(j * n + i, alt[(j * PASO) * N + i * PASO] / 1000 * EXAG);
  geo.computeVertexNormals();
  const tierra = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#2a2140', roughness: .95, metalness: 0, flatShading: false }));
  sm.add(tierra);
  sm.add(new THREE.HemisphereLight('#6a5a9a', '#0a0612', .9));
  const luna = new THREE.DirectionalLight('#b9a6ff', 2.2); luna.position.set(-30, 25, -40); sm.add(luna);   // contraluz que marca las crestas
  const fr = new THREE.DirectionalLight('#7f6cc4', .5); fr.position.set(10, 20, 40); sm.add(fr);
  /* el mirador: al sur del mapa, poquito arriba del suelo, viendo al norte */
  const altEn = (x, z) => { const i = Math.round((x / LADO + .5) * (N - 1)), j = Math.round((z / LADO + .5) * (N - 1)); return alt[cl(j, 0, N - 1) * N + cl(i, 0, N - 1)] / 1000 * EXAG; };
  const cm = new THREE.PerspectiveCamera(FOV, W / H, .05, 200);
  /* desde fuera del mapa, al sur, a la altura de 2,050 m: sólo asoma lo que pasa de ahí (la sierra) */
  const cx = -4, cz = LADO / 2 + 6; cm.position.set(cx, 2.05 * EXAG, cz);
  cm.rotation.set(inclina, 0, 0, 'YXZ'); cm.rotation.y = .12;

  /* ── LA PRADERA, LOS ANIMALES Y LOS CRISTALES (1 unidad = 1 m) ── */
  const sp = new THREE.Scene(); sp.fog = new THREE.Fog(NIEBLA, 25, 260);
  const cp = new THREE.PerspectiveCamera(FOV, W / H, .1, 400); cp.position.set(0, 1.6, 0); cp.rotation.set(inclina, 0, 0, 'YXZ'); cp.updateMatrixWorld(true);
  sp.add(new THREE.HemisphereLight('#8a78c8', '#120a1c', 1.1));
  const l2 = new THREE.DirectionalLight('#c9b8ff', 1.6); l2.position.set(-20, 30, -30); sp.add(l2);
  /* el suelo: lomitas suaves que bajan hacia la neblina */
  const gs = new THREE.PlaneGeometry(600, 400, 160, 100); gs.rotateX(-Math.PI / 2);
  const gp = gs.attributes.position;
  const lomita = (x, z) => .6 * Math.sin(x * .045 + 1.3) * Math.cos(z * .03) + .35 * Math.sin(x * .11 + z * .07) - .02 * Math.max(0, -z - 120);
  for (let i = 0; i < gp.count; i++) gp.setY(i, lomita(gp.getX(i), gp.getZ(i)));
  gs.computeVertexNormals(); gs.translate(0, 0, -200);
  const suelo = new THREE.Mesh(gs, new THREE.MeshStandardMaterial({ color: '#231a38', roughness: 1 })); sp.add(suelo);
  const sueloEn = (x, z) => lomita(x, z + 200);

  /* animales */
  const cargar = async (f) => await new GLTFLoader().loadAsync(base + 'modelo/' + f);
  const [gVen, gCie, gZor] = await Promise.all(['Deer.gltf', 'Stag.gltf', 'Fox.gltf'].map(cargar));
  function animal(g, escala) {
    const o = Esq.clone(g.scene); o.scale.setScalar(escala);
    o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.material = x.material.clone(); x.material.color?.multiplyScalar(.75); } });
    const mx = new THREE.AnimationMixer(o), acc = {};
    for (const c of g.animations) { const a = mx.clipAction(c); a.play(); a.setEffectiveWeight(0); acc[c.name] = a; }
    sp.add(o);
    return { o, mx, acc, /* pone cada clip a su tiempo y con su peso: nada depende del cuadro anterior */
      pose(pesos, t, vel = 1) { for (const [k, a] of Object.entries(acc)) { const w = pesos[k] || 0; a.setEffectiveWeight(w); a.enabled = w > 0;
        /* vueltas ENTERAS de cada clip en los 40 s: así el bucle cierra sin brinco */
        const d = a.getClip().duration, vueltas = Math.max(1, Math.round(T * vel / d)), tt = ((t % T) + T) % T; a.time = (tt * vueltas / T * d) % d; } mx.update(0); } };
  }
  /* Quaternius mide en cm-ish: se escala a metros reales (venado ~1.3 m al lomo) */
  const medir = (g) => { const b = new THREE.Box3().setFromObject(g.scene); return b.max.y - b.min.y; };
  const eV = 1.45 / medir(gVen), eC = 1.75 / medir(gCie), eZ = .55 / medir(gZor);
  const ven1 = animal(gVen, eV), ven2 = animal(gVen, eV * .8), cie = animal(gCie, eC), zor = animal(gZor, eZ);
  const durWalk = (a) => a.acc.Walk.getClip().duration;

  /* cristales: bipirámides alargadas, como los del logo */
  const matCr = new THREE.MeshStandardMaterial({ color: '#8a3cff', emissive: '#a04bff', emissiveIntensity: 1.3, roughness: .25, metalness: .1, flatShading: true, transparent: true, opacity: .92 });
  const gCr = new THREE.OctahedronGeometry(1, 0); gCr.scale(.45, 1.25, .45);
  let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const cristales = [];
  for (let k = 0; k < 22; k++) {
    const z = -(8 + az() * 70), ancho = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * -z * W / H;
    const c = new THREE.Mesh(gCr, matCr); const s = (.07 + az() * .1) * (1 + -z / 30);
    /* que no le caigan encima al logo: se busca un lugar fuera de su recuadro */
    let x, y, ok = false;
    for (let i = 0; i < 40 && !ok; i++) { x = (az() * 2 - 1) * ancho * .95; y = 1 + az() * (-z * .3);
      const p = new THREE.Vector3(x, y, z).project(cp), sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H;
      ok = !(sx > 230 && sx < 1050 && sy > 40 && sy < 780) && sy > 20 && sy < H - 300; }
    c.userData = { x, y, z, s, f: az() * TAU, per: [40 / 2, 40 / 3, 40 / 4][k % 3], gira: (az() < .5 ? 1 : -1) * (1 + (k % 3)) };
    c.scale.setScalar(s); sp.add(c); cristales.push(c);
  }

  const v = new THREE.Vector3();
  function colocar(a, x, z, giro) { a.o.position.set(x, sueloEn(x, z), z); a.o.rotation.y = giro; }

  function pintar(t, brillo) {
    const tt = ((t % T) + T) % T;
    /* ── la manada: dos venados (madre y cría) cruzan despacio de izquierda a derecha, una vez por bucle ── */
    {
      const z = -46, ancho = 66, x = -36 + ancho * (tt / T), vel = 1;
      colocar(ven1, x, z, Math.PI / 2); ven1.pose({ Walk: 1 }, tt, vel);
      colocar(ven2, x - 2.6, z + 1.2, Math.PI / 2); ven2.pose({ Walk: 1 }, tt + .37, vel * 1.15);
    }
    /* ── el ciervo: se queda en su lomita; come, levanta la cabeza a mirar y vuelve a comer ── */
    {
      colocar(cie, -22, -56, 2.1);
      const mira = suave(cl((tt - 8) / 1.2)) * (1 - suave(cl((tt - 15) / 1.2))) + suave(cl((tt - 26) / 1.2)) * (1 - suave(cl((tt - 31) / 1.2)));
      cie.pose({ Eating: 1 - mira, Idle: mira }, tt, 1);
    }
    /* ── el zorro: trota de derecha a izquierda más cerca, dos veces por bucle, y se detiene un rato a olfatear ── */
    {
      const z = -30, ancho = 40, u = (tt % 20) / 20;
      const para = u > .45 && u < .62; const ue = u < .45 ? u / .45 * .5 : u < .62 ? .5 : .5 + (u - .62) / .38 * .5;
      const x = ancho / 2 - ancho * ue;
      colocar(zor, x, z, -Math.PI / 2);
      const p = suave(cl((u - .43) / .04)) * (1 - suave(cl((u - .6) / .04)));
      zor.pose({ Walk: 1 - p, Idle_2_HeadLow: p }, tt, 1);
    }
    /* ── cristales ── */
    for (const c of cristales) { const d = c.userData;
      c.position.set(d.x + .4 * S(tt, d.per * 2, d.f), d.y + .35 * S(tt, d.per, d.f) * (1 + -d.z / 50), d.z);
      c.rotation.set(.25 * S(tt, d.per, d.f + 1), d.gira * w0 * tt + d.f, .15 * S(tt, d.per * 2, d.f)); }
    matCr.emissiveIntensity = 1.3 + .25 * S(tt, 8);

    r.clear(); r.render(sm, cm); r.clearDepth(); r.render(sp, cp);
    /* halos de los cristales en el lienzo de brillos */
    if (brillo) for (const c of cristales) {
      v.copy(c.position).project(cp); if (v.z > 1) continue;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, rad = 260 * c.userData.s / Math.max(4, -c.position.z) * 9;
      const g = brillo.createRadialGradient(x, y, 0, x, y, rad); const al = .28 * (1 - Math.min(1, -c.position.z / 90));
      g.addColorStop(0, `rgba(190,110,255,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(190,110,255,0)');
      brillo.fillStyle = g; brillo.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }
  return { pintar };
}
