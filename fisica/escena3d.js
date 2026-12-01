/* LA ESCENA CON PROFUNDIDAD (Carlos, 1 dic: «lo de teléfono le vas a dar profundidad. Y todos tus modelos les vas a poner
   un modelo verdadero… camiones, coches, personas, algunos animales… solamente los humanos van a estar vivos»).
   three.js sobre el lienzo de abajo; encima, el lienzo 2D de siempre pone los números (flechas, reglas, velocímetro).
   · Cada objeto es un modelo de verdad con licencia (medios/CREDITOS.md), a su tamaño real; si en la escena se perdería
     (una pelota de béisbol en un tiro de 40 m), se agranda y se dice «×N».
   · Sólo las personas se animan (corren, caen, saltan, se sientan); los animales y los vehículos se quedan quietos.
   · Comparar: A y B van en carriles uno detrás del otro, y la profundidad deja ver los dos.
   · La cámara se acomoda UNA vez por tiro con todo el recorrido adentro: nada se sale y nada brinca mientras corre.
   Si el teléfono no puede con WebGL, la app se queda con su dibujo 2D. */
import * as THREE from 'three';
import { GLTFLoader } from '../vr/vendor/loaders/GLTFLoader.js';
import { clone as clonarEsqueleto } from '../vr/vendor/utils/SkeletonUtils.js';
import { crearSistema } from '../vr/fisica/sistema.js';
import { PLANETAS } from '../vr/fisica/solar.js';

const AQUI = (f) => new URL(f, import.meta.url).href;
const RAD = Math.PI / 180;
/* el modelo de cada objeto y cómo se mide: bola (diámetro = d del objeto), alto o largo en metros. yaw: hacia dónde mira */
export const MODELOS = {
  balon: { url: '../vr/fisica/medios/balon.glb', forma: 'bola' },
  basquet: { url: 'medios/modelos/basquet.glb', forma: 'bola' },
  beisbol: { url: '../vr/fisica/medios/beisbol.glb', forma: 'bola' },
  americano: { url: '../vr/fisica/medios/americano.glb', largo: .28, yaw: 0 },
  manzana: { url: '../vr/fisica/medios/manzana.glb', forma: 'bola' },
  piedra: { url: '../vr/fisica/medios/piedra.glb', largo: .2, yaw: 0 },
  persona: { url: 'medios/modelos/personas/persona.glb', alto: 1.72, yaw: Math.PI / 2, vivo: true },
  personaB: { url: 'medios/modelos/personas/persona-b.glb', alto: 1.65, yaw: Math.PI / 2, vivo: true },
  perro: { url: 'medios/modelos/animales/perro.glb', largo: .9, yaw: Math.PI / 2 },
  gato: { url: 'medios/modelos/animales/gato.glb', largo: .5, yaw: Math.PI / 2 },
  vaca: { url: 'medios/modelos/animales/vaca.glb', largo: 2.2, yaw: Math.PI / 2 },
  coche: { url: 'medios/modelos/vehiculos/coche.glb', largo: 4.5, yaw: Math.PI / 2 },
  camion: { url: 'medios/modelos/vehiculos/camion.glb', largo: 7.5, yaw: Math.PI / 2 },
};

/* ── carga (una vez por modelo) ── */
const cargador = new GLTFLoader(), cache = {};
const cargar = (k) => cache[k] ??= new Promise((ok) => cargador.load(AQUI(MODELOS[k].url), ok, undefined, () => ok(null)));
const texturas = {};
function textura(n, rep){ const t = texturas[n] ??= new THREE.TextureLoader().load(AQUI(`medios/pisos/${n}.jpg`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const c = t.clone(); c.repeat.set(rep[0], rep[1]); c.needsUpdate = true; return c; }

/* una copia del modelo con el pivote en el centro de su base, mirando hacia +x, al tamaño pedido */
function armarModelo(gltf, k, tam){
  const M = MODELOS[k], obj = M.vivo ? clonarEsqueleto(gltf.scene) : gltf.scene.clone(true);
  obj.traverse((o) => { if(/deflated/i.test(o.name)) o.visible = false; });   /* el balón de Poly Haven trae uno desinflado al lado */
  obj.children.filter((o) => /deflated/i.test(o.name)).forEach((o) => o.removeFromParent());
  obj.traverse((o) => { if(!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    if(k === 'basquet' && !o.userData.pintado){ o.material = new THREE.MeshStandardMaterial({ color: 0xD9641E, roughness: .75 }); o.userData.pintado = true; }
    /* el kit de coches viene «sin luz»: se le pone material que sí recibe luz y sombra, con su mismo color */
    const cambia = (m) => m.type === 'MeshBasicMaterial' ? new THREE.MeshStandardMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, roughness: .55, metalness: .1 }) : m;
    o.material = Array.isArray(o.material) ? o.material.map(cambia) : cambia(o.material); });
  const giro = new THREE.Group(); giro.rotation.y = M.yaw ?? 0; giro.add(obj);
  obj.updateMatrixWorld(true); giro.updateMatrixWorld(true);
  let caja = new THREE.Box3().setFromObject(giro), s = caja.getSize(new THREE.Vector3());
  const k2 = M.forma === 'bola' ? tam / Math.max(s.x, s.y, s.z) : M.alto ? tam / s.y : tam / Math.max(s.x, s.z);
  obj.scale.multiplyScalar(k2); giro.updateMatrixWorld(true); caja = new THREE.Box3().setFromObject(giro); s = caja.getSize(new THREE.Vector3());
  const c = caja.getCenter(new THREE.Vector3());
  /* bola: gira sobre su centro; lo demás: base en y = 0 */
  const centro = new THREE.Group(); centro.add(giro); giro.position.set(-c.x, -c.y, -c.z);
  const raiz = new THREE.Group(); raiz.add(centro); centro.position.y = s.y / 2;
  const r = { raiz, centro, alto: s.y, largo: s.x, ancho: s.z, vivo: !!M.vivo };
  if(M.vivo && gltf.animations.length){ r.mixer = new THREE.AnimationMixer(obj); r.acc = {}; for(const a of gltf.animations) r.acc[a.name] = r.mixer.clipAction(a); r.poner = (n, vel = 1) => {
    const a = r.acc[n] || r.acc.idle; if(!a) return; a.timeScale = vel; if(r.ahora === a) return; a.reset().play(); if(r.ahora) r.ahora.crossFadeTo(a, .2, false); r.ahora = a; }; r.poner('idle'); }
  return r;
}
/* flecha 3D (cilindro y punta) */
class Flecha {
  constructor(color){ this.g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .35, roughness: .5 });
    this.palo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), m); this.punta = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 16), m); this.g.add(this.palo, this.punta); this.g.visible = false; }
  poner(o, dir, largo, grueso){ if(!(largo > grueso * 2.2) || !Number.isFinite(largo)){ this.g.visible = false; return; } this.g.visible = true; this.g.position.copy(o);
    this.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); const pl = Math.min(largo * .4, grueso * 4);
    this.palo.scale.set(grueso * .45, largo - pl, grueso * .45); this.palo.position.y = (largo - pl) / 2; this.punta.scale.set(grueso * 1.3, pl, grueso * 1.3); this.punta.position.y = largo - pl / 2;
    this.tip = o.clone().addScaledVector(dir.clone().normalize(), largo); }
}
const pasoBonito = (rango, n = 5) => { const b = Math.max(1e-9, rango) / n, p = 10 ** Math.floor(Math.log10(b)), f = b / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
const f2 = (n) => (Math.abs(n) >= 100 ? n.toFixed(0) : Math.abs(n) >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1').replace('-', '−');

export function crearEscena3D(lienzo){
  let ren;
  try { ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch { return null; }
  if(!ren.getContext()) return null;
  ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
  /* trucos de videojuego para el teléfono: menos pixeles por punto y sombra de 1024 */
  const MOVIL = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700;
  /* el cielo: degradado de azul claro arriba a crema en el horizonte (una textura de 2×256, nada pesada) y una niebla del
     mismo crema, para que el piso se pierda suave y nunca se le vea la orilla */
  const cieloTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#8EC1EA'); gr.addColorStop(.55, '#CFE3F2'); gr.addColorStop(1, '#F6E6CF'); x.fillStyle = gr; x.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const escena = new THREE.Scene(), FONDO = new THREE.Color('#F1E2CB'); escena.background = cieloTex; escena.fog = new THREE.Fog(FONDO, 60, 200);
  const cam = new THREE.PerspectiveCamera(38, 1, .05, 2000);
  const cielo = new THREE.HemisphereLight(0xdcd4ff, 0x3a2a20, 1.1); escena.add(cielo);
  const sol = new THREE.DirectionalLight(0xfff2e0, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(MOVIL ? 1024 : 2048, MOVIL ? 1024 : 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02; escena.add(sol, sol.target);
  const reloj = new THREE.Clock();
  const manchaTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.5, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  /* la cámara que mueve la persona: girar (arrastrar), acercar (pellizcar o rueda) */
  const U = { yaw: 0, pitch: 0, zoom: 1, modo: '' };
  /* estrellas (para cuando el cohete sale de la atmósfera): una esfera de puntos que viaja con la cámara */
  const estrellas = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  { let sem = 5; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, pos = []; for(let i = 0; i < 1400; i++){ const u = az() * 2 - 1, t = az() * Math.PI * 2, q = Math.sqrt(1 - u * u); pos.push(q * Math.cos(t), u, q * Math.sin(t)); }
    estrellas.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); } estrellas.visible = false; estrellas.frustumCulled = false; escena.add(estrellas);
  let mundo = null, W = 1, H = 1, llave = '', listoCb = null;
  const vivos = [];

  /* ═══ ARMAR: una vez por tema, comparación, objeto o parámetros ═══ */
  function armar(A){
    /* A: { modo, lados: [{ l, objeto, sim, serie, P, col, nombre }], comparar, crudo(l, t), enSerie(l, t), vista, planetaB } */
    const k = JSON.stringify([A.modo, A.comparar, A.lados.map((s) => [s.objeto, s.firma])]);
    if(k === llave && mundo) return; llave = k; if(U.modo !== A.modo){ U.yaw = U.pitch = 0; U.zoom = 1; U.modo = A.modo; }
    if(mundo){ escena.remove(mundo.g); mundo.g.traverse((o) => { if(o.isMesh && o.userData.propio){ o.geometry.dispose(); } }); }
    vivos.length = 0;
    const g = new THREE.Group(); escena.add(g); mundo = { g, A, lados: {}, extras: [] };
    const fn = { tiros: armarTiro, linea: armarLinea, circular: armarCircular, plano: armarPlano, pendulo: armarPendulo, resorte: armarResorte, choque: armarChoque, solar: armarSolar, cohete: armarCohete }[A.tipo];
    escena.background = cieloTex; escena.fog.color.copy(FONDO); estrellas.visible = false; sol.intensity = 2.4; cielo.intensity = 1.15;
    fn(mundo);
    encuadrar(mundo);
  }
  /* un objeto del lado: el modelo llega cuando cargue (la primera vez), mientras tanto no se ve */
  function objeto(m, s, tamReal, minVis, clave = s.objeto){
    const o = { raiz: new THREE.Group(), centro: null, alto: tamReal, largo: tamReal, esc: 1, cargado: false };
    m.g.add(o.raiz);
    /* sombra de contacto: un disco suave en el piso, debajo del objeto (barata, y ancla lo que va en el aire) */
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: manchaTex, transparent: true, depthWrite: false, opacity: .55, color: 0x3a2412 }));
    sm.rotation.x = -Math.PI / 2; sm.renderOrder = 1; sm.userData.propio = true; m.g.add(sm); o.mancha = sm; (m.objs ??= []).push(o);
    cargar(clave).then((gl) => { if(!gl || !mundo || mundo !== m) return; const r = armarModelo(gl, clave, tamReal);
      const grande = Math.max(r.alto, r.largo, r.ancho), esc = Math.max(1, minVis / grande);
      const { raiz: _r, ...resto } = r; Object.assign(o, resto, { esc, cargado: true }); o.raiz.add(..._r.children); o.centro = r.centro; o.raiz.scale.setScalar(esc);
      if(r.vivo){ vivos.push(o); } listoCb?.(); });
    return o;
  }
  const tamDe = (s) => { const M = MODELOS[s.objeto]; return M.forma === 'bola' ? s.obj.d : M.alto ?? M.largo; };
  function piso(m, nombre, x0, x1, z0, z1, metrosPorTile = 2){
    /* el piso llega hasta donde se pierde en la niebla: nunca se le ve la orilla */
    const ext = Math.max(x1 - x0, z1 - z0) * 2.5; x0 -= ext; x1 += ext; z0 -= ext; z1 += ext;
    const w = x1 - x0, d = z1 - z0, geo = new THREE.PlaneGeometry(w, d); const mat = new THREE.MeshStandardMaterial({ map: textura(nombre, [w / metrosPorTile, d / metrosPorTile]), color: nombre === 'pasto' ? 0xb4dc8c : 0xffffff, roughness: .95 });
    const p = new THREE.Mesh(geo, mat); p.userData.propio = true; p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); p.receiveShadow = true; m.g.add(p); return p;
  }
  const caja = (m, w, h, d, color, x, y, z, mapa) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, map: mapa || null, roughness: .8 })); b.userData.propio = true; b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; m.g.add(b); return b; };
  const flechas = (m, l) => { const v = new Flecha(0x2563EB), a = new Flecha(0x16A34A); m.g.add(v.g, a.g); return { v, a }; };
  const lineaDe = (m, n, color, punteada) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const mat = punteada ? new THREE.LineDashedMaterial({ color, dashSize: .5, gapSize: .3 }) : new THREE.LineBasicMaterial({ color }); const L = new THREE.Line(geo, mat); L.userData.propio = true; L.frustumCulled = false; m.g.add(L); return L; };
  const carriles = (A, sep) => A.lados.length === 2 ? { A: -sep, B: sep } : { A: 0 };

  /* ── TIROS ── */
  function armarTiro(m){
    const A = m.A, parab = A.modo === 'parabolico';
    let mx = 1, my = 1; for(const s of A.lados) for(const p of s.sim.puntos){ mx = Math.max(mx, p.x); my = Math.max(my, p.y); }
    const span = parab ? Math.max(mx, my) : my, sep = Math.max(1.2, span * .12), Z = carriles(A, sep), minVis = span * .07;
    m.span = span; m.mx = mx; m.my = my; m.Z = Z;
    piso(m, 'pasto', -span * 1.2 - 20, (parab ? mx : 0) + span + 20, -span - 20, span + 20, Math.max(2, span / 8));
    for(const s of A.lados){
      const z = Z[s.l], o = objeto(m, s, tamDe(s), minVis), h = s.P.h ?? 0, L = { o, z, ...flechas(m) };
      if(h > 0){ const ancho = Math.max(1.5, span * .06); caja(m, ancho, h, Math.max(1.5, span * .06), 0x4A2E6E, -ancho / 2 - (parab ? 0 : minVis * .8), h / 2, z); }
      /* la estela: la curva que va dejando y una marca cada tanto (foto estroboscópica) */
      L.estela = lineaDe(m, s.sim.puntos.length, s.col, s.l === 'B');
      const at = L.estela.geometry.attributes.position; s.sim.puntos.forEach((p, i) => at.setXYZ(i, parab ? p.x : 0, p.y, z)); at.needsUpdate = true; if(s.l === 'B') L.estela.computeLineDistances();
      const cada = s.sim.tFin > 6 ? .5 : s.sim.tFin > 3 ? .2 : .1, n = Math.floor(s.sim.tFin / cada) + 1;
      L.marcas = new THREE.InstancedMesh(new THREE.SphereGeometry(Math.max(.05, span * .008), 10, 8), new THREE.MeshStandardMaterial({ color: s.col, emissive: s.col, emissiveIntensity: .4 }), n); L.marcas.count = 0; L.marcas.userData.propio = true; m.g.add(L.marcas);
      L.cada = cada; L.nMarcas = n; m.lados[s.l] = L;
    }
    /* reglas: en el piso cada tanto y un poste con la altura */
    const paso = pasoBonito(parab ? mx : my, 6); m.reglaX = []; m.reglaY = [];
    if(parab) for(let x = 0; x <= mx * 1.02; x += paso){ caja(m, Math.max(.04, span * .004), .02, sep * (A.lados.length === 2 ? 3 : 1.6), 0xF4EEF2, x, .011, 0); m.reglaX.push(x); }
    const xp = parab ? -Math.max(1.5, span * .06) - span * .03 : -sep * 2.2, alto = my * 1.05; caja(m, span * .008 + .03, alto, span * .008 + .03, 0xC9B6DA, xp, alto / 2, Z.A ?? 0);
    for(let y = pasoBonito(my, 5); y <= alto; y += pasoBonito(my, 5)){ caja(m, span * .025 + .1, .03, span * .008 + .06, 0xC9B6DA, xp, y, Z.A ?? 0); m.reglaY.push(y); } m.xPoste = xp;
    m.puntosEncuadre = [[parab ? 0 : -sep, 0, 0], [parab ? mx : sep, 0, 0], [0, my * 1.08, 0], [xp - span * .1, 0, 0], [xp - span * .1, my, 0], ...Object.values(Z).flatMap((z) => [[0, 0, z], [parab ? mx : 0, 0, z]])];
    m.dirCam = parab ? [-.95, .34, .62] : [.45, .2, 1];
    m.cuadro = (t, dt, ov) => {
      for(const s of A.lados){ const L = m.lados[s.l], tl = Math.min(t, s.sim.tFin), q = A.crudo(s.l, tl), md = A.enSerie(s.l, t), o = L.o, x = parab ? q.x : 0;
        o.raiz.position.set(x, q.y, L.z);
        if(o.cargado){ const r = (o.alto * o.esc) / 2;
          if(MODELOS[s.objeto].forma === 'bola' || !o.vivo){ if(o.centro && t > 0) o.centro.rotation.z = -Math.hypot(q.x, q.y - (s.P.h ?? 0)) / Math.max(.05, r) * (MODELOS[s.objeto].forma === 'bola' ? 1 : .15); }
          if(o.vivo) o.poner(t <= 0 || t >= s.sim.tFin ? 'idle' : q.vy > .3 ? 'jump' : 'fall'); }
        /* estela y marcas hasta donde va */
        let n = 0; for(const p of s.sim.puntos){ if(p.t > tl) break; n++; } L.estela.geometry.setDrawRange(0, n);
        const mm = new THREE.Matrix4(); let k = 0; for(let tt = 0; tt <= tl + 1e-9 && k < L.nMarcas; tt += L.cada, k++){ const e = A.crudo(s.l, tt); mm.makeTranslation(parab ? e.x : 0, e.y, L.z); L.marcas.setMatrixAt(k, mm); }
        L.marcas.count = t > 0 ? k : 0; L.marcas.instanceMatrix.needsUpdate = true;
        const c = new THREE.Vector3(x, q.y + (o.alto * o.esc) / 2, L.z), gr = Math.max(.03, m.span * .006);
        if(t > 0 && t < s.sim.tFin){ L.v.poner(c, new THREE.Vector3(q.vx, q.vy, 0), md.v * m.kv, gr); L.a.poner(c, new THREE.Vector3(md.ax, md.ay, 0), md.a * m.ka, gr); } else { L.v.g.visible = L.a.g.visible = false; }
        ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); ov.flecha(L.a, `a ${f2(md.a)} m/s²`, '#15803D');
        ov.etiqueta(new THREE.Vector3(x, q.y + o.alto * o.esc + m.span * .03, L.z), (A.comparar ? s.l + ' · ' : '') + s.nombre + (o.esc > 1.05 ? `  ×${f2(o.esc)}` : ''), s.col);
      }
      for(const x of m.reglaX) ov.texto(new THREE.Vector3(x, 0, (A.lados.length === 2 ? 1.5 : .8) * (Z.B ?? sepZ(m))), f2(x) + (x === m.reglaX.at(-1) ? ' m' : ''), '#2A1608');
      for(const y of m.reglaY) ov.texto(new THREE.Vector3(m.xPoste, y, Z.A ?? 0), f2(y) + ' m', '#6B4A2E', 'right');
    };
  }
  const sepZ = (m) => Math.max(1.2, m.span * .12) * .9;

  /* ── MRU y MRUA: la carretera ── */
  function armarLinea(m){
    const A = m.A; let a = 0, b = 4; for(const s of A.lados) for(const p of s.sim.puntos){ a = Math.min(a, p.x); b = Math.max(b, p.x); }
    const largoMax = Math.max(...A.lados.map((s) => MODELOS[s.objeto].largo ?? 1)), span = b - a + largoMax, sep = Math.max(2.4, largoMax * .7), Z = carriles(A, sep);
    m.span = span; m.Z = Z;
    piso(m, 'pasto', a - span - 10, b + span + 10, -span - 10, span + 10, 3);
    const anchoC = Math.max(2.4, largoMax * .55);
    for(const s of A.lados){ const z = Z[s.l];
      const via = new THREE.Mesh(new THREE.PlaneGeometry(span + largoMax * 2 + 6, anchoC), new THREE.MeshStandardMaterial({ map: textura('asfalto', [(span + 6) / 4, anchoC / 4]), roughness: .9 }));
      via.userData.propio = true; via.rotation.x = -Math.PI / 2; via.position.set((a + b) / 2, .005, z); via.receiveShadow = true; m.g.add(via);
      const o = objeto(m, s, tamDe(s), span * .03), L = { o, z, ...flechas(m), fantasmas: [] }; m.lados[s.l] = L;
      /* marcas cada medio segundo: si se separan cada vez más, va acelerando (Carlos: «jamás se ve el aumento de velocidad») */
      const n = Math.floor(s.sim.tFin / .5) + 1; L.marcas = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .02, anchoC * .8), new THREE.MeshStandardMaterial({ color: s.col, emissive: s.col, emissiveIntensity: .5 }), n); L.marcas.count = 0; L.marcas.userData.propio = true; m.g.add(L.marcas);
      L.n = n;
      /* fantasmas del objeto cada segundo (copias transparentes): los que no son personas */
      if(!MODELOS[s.objeto].vivo) cargar(s.objeto).then((gl) => { if(!gl || mundo !== m) return; for(let i = 0; i < Math.min(12, Math.floor(s.sim.tFin) + 1); i++){ const r = armarModelo(gl, s.objeto, tamDe(s));
        r.raiz.traverse((q) => { if(q.isMesh){ q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = .22; q.material.depthWrite = false; q.castShadow = false; } }); r.raiz.visible = false; m.g.add(r.raiz); L.fantasmas.push(r); } });
    }
    const paso = pasoBonito(b - a, 6); m.regla = []; for(let x = Math.ceil(a / paso) * paso; x <= b + 1e-9; x += paso){ for(const z of Object.values(Z)) caja(m, .1, .02, anchoC, 0xF4EEF2, x, .012, z); m.regla.push(x); }
    m.puntosEncuadre = [[a - largoMax / 2, 0, 0], [b + largoMax / 2, largoMax * .5 + 1.5, 0], ...Object.values(Z).flatMap((z) => [[a, 0, z + anchoC / 2], [b, 0, z - anchoC / 2]])];
    m.dirCam = [-.95, .42, .6];
    m.cuadro = (t, dt, ov) => {
      for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, t), md = A.enSerie(s.l, t), o = L.o, mm = new THREE.Matrix4();
        o.raiz.position.set(q.x, 0, L.z);
        if(o.cargado){ if(o.vivo){ const v = Math.abs(md.v); o.poner(v < .05 ? 'idle' : v < 2.2 ? 'walk' : 'sprint', v < .05 ? 1 : v < 2.2 ? v / 1.3 : v / 5.5); }
          else if(MODELOS[s.objeto].forma === 'bola' && o.centro) o.centro.rotation.z = -q.x / Math.max(.03, (o.alto * o.esc) / 2); }
        let k = 0; for(let tt = 0; tt <= t + 1e-9 && k < L.n; tt += .5, k++){ mm.makeTranslation(A.crudo(s.l, tt).x, .015, L.z); L.marcas.setMatrixAt(k, mm); } L.marcas.count = k; L.marcas.instanceMatrix.needsUpdate = true;
        L.fantasmas.forEach((f, i) => { f.raiz.visible = i >= 1 && i <= t; if(f.raiz.visible) f.raiz.position.set(A.crudo(s.l, i).x, 0, L.z); });
        const h = (o.alto * o.esc), c = new THREE.Vector3(q.x, h + .5, L.z), gr = Math.max(.06, m.span * .006);
        L.v.poner(c, new THREE.Vector3(Math.sign(md.v) || 1, 0, 0), Math.abs(md.v) * m.kv, gr); L.a.poner(c.clone().add(new THREE.Vector3(0, gr * 6, 0)), new THREE.Vector3(Math.sign(md.a) || 1, 0, 0), Math.abs(md.a) * m.ka, gr);
        ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); ov.flecha(L.a, `a ${f2(md.a)} m/s²`, '#15803D');
        ov.etiqueta(new THREE.Vector3(q.x, h + gr * 14 + .6, L.z), (A.comparar ? s.l + ' · ' : '') + s.nombre, s.col);
        ov.velocimetro(s, md.v, m.vMax, A.lados.indexOf(s));
      }
      for(const x of m.regla) ov.texto(new THREE.Vector3(x, 0, (Z.B ?? 0) + 2.2), f2(x) + (x === m.regla.at(-1) ? ' m' : ''), '#2A1608');
    };
  }

  /* ── CIRCULAR: da vueltas en el piso, atado a un poste ── */
  function armarCircular(m){
    const A = m.A, rM = Math.max(...A.lados.map((s) => s.sim.r)), span = rM * 2.4; m.span = span;
    piso(m, 'pasto', -span * 3, span * 3, -span * 3, span * 3, Math.max(1, span / 6));
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(rM * .03, rM * .03, rM * .5, 16), new THREE.MeshStandardMaterial({ color: 0xC9B6DA })); poste.userData.propio = true; poste.position.y = rM * .25; poste.castShadow = true; m.g.add(poste);
    for(const s of A.lados){ const aro = new THREE.Mesh(new THREE.RingGeometry(s.sim.r - rM * .01, s.sim.r + rM * .01, 128), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: .55, side: THREE.DoubleSide }));
      aro.userData.propio = true; aro.rotation.x = -Math.PI / 2; aro.position.y = .01; m.g.add(aro);
      const o = objeto(m, s, tamDe(s), span * .06), cuerda = lineaDe(m, 2, 0xF4EEF2); cuerda.geometry.setDrawRange(0, 2);
      m.lados[s.l] = { o, cuerda, ...flechas(m) }; }
    m.puntosEncuadre = [[-rM * 1.15, 0, -rM * 1.15], [rM * 1.15, rM * .5, rM * 1.15], [rM * 1.15, 0, -rM * 1.15], [-rM * 1.15, 0, rM * 1.15]]; m.dirCam = [.25, 1.05, 1];
    m.cuadro = (t, dt, ov) => { for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, t), md = A.enSerie(s.l, t), o = L.o, x = q.x, z = -q.y;
      o.raiz.position.set(x, 0, z); o.raiz.rotation.y = q.th + Math.PI / 2 * 0 + Math.PI;   /* mira hacia donde va (tangente) */
      o.raiz.rotation.y = Math.atan2(-(-md.vy), md.vx) * 0 + Math.atan2(md.vy, md.vx);
      if(o.cargado && o.vivo) o.poner(t > 0 ? 'sprint' : 'idle', md.v / 5.5);
      const h = o.alto * o.esc * .5, at = L.cuerda.geometry.attributes.position; at.setXYZ(0, 0, rM * .45, 0); at.setXYZ(1, x, h, z); at.needsUpdate = true;
      const c = new THREE.Vector3(x, h, z), gr = Math.max(.02, span * .008);
      L.v.poner(c, new THREE.Vector3(md.vx, 0, -md.vy), md.v * m.kv, gr); L.a.poner(c, new THREE.Vector3(md.ax, 0, -md.ay), md.a * m.ka, gr);
      ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); ov.flecha(L.a, `a ${f2(md.a)} m/s²`, '#15803D');
      ov.etiqueta(new THREE.Vector3(x, o.alto * o.esc + span * .05, z), (A.comparar ? s.l + ' · ' : '') + s.nombre, s.col); } };
  }

  /* ── PLANO INCLINADO: una rampa de madera ── */
  function armarPlano(m){
    const A = m.A, L0 = A.lados[0].sim.L, tamM = Math.max(...A.lados.map((s) => tamDe(s))), sep = Math.max(1.6, tamM * 1.2), Z = carriles(A, sep), span = L0 + 2; m.span = span;
    piso(m, 'madera', -span, span * 2, -span * 1.5, span * 1.5, 1.5);
    for(const s of A.lados){ const th = s.sim.th, Lx = L0 * Math.cos(th), Hy = L0 * Math.sin(th), z = Z[s.l], ancho = sep * .8;
      if(Hy > .01){ const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.lineTo(0, Hy); forma.lineTo(Lx, 0); forma.lineTo(0, 0);
        const geo = new THREE.ExtrudeGeometry(forma, { depth: ancho, bevelEnabled: false }); geo.translate(0, 0, -ancho / 2);
        const tx = textura('madera', [1, 1]); const rampa = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, color: 0xd8c8b8, roughness: .7 })); rampa.userData.propio = true; rampa.position.z = z; rampa.castShadow = rampa.receiveShadow = true; m.g.add(rampa); }
      const o = objeto(m, s, tamDe(s), .25), F = { P: new Flecha(0xDC2626), N: new Flecha(0xEAB308), f: new Flecha(0xEA580C), E: new Flecha(0x7C3AED) }; for(const f of Object.values(F)) m.g.add(f.g);
      m.lados[s.l] = { o, z, th, Lx, Hy, F, ...flechas(m) }; }
    m.puntosEncuadre = [[-.3, 0, 0], [L0 + 1, 0, 0], [0, L0 * Math.sin(Math.max(...A.lados.map((s) => s.sim.th))) + tamM + .3, 0], ...Object.values(Z).flatMap((z) => [[0, 0, z - sep * .5], [L0, 0, z + sep * .5]])];
    m.dirCam = [.35, .32, 1];
    m.cuadro = (t, dt, ov) => { for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, t), md = A.enSerie(s.l, t), o = L.o, th = L.th, sim = s.sim;
      const sx = q.s * Math.cos(th), sy = (sim.L - q.s) * Math.sin(th);
      o.raiz.position.set(sx, sy, L.z); o.raiz.rotation.z = -th; if(o.cargado && o.vivo) o.poner('sit');
      const h = o.alto * o.esc, nrm = new THREE.Vector3(Math.sin(th), Math.cos(th), 0), baja = new THREE.Vector3(Math.cos(th), -Math.sin(th), 0);
      const c = new THREE.Vector3(sx, sy, L.z).addScaledVector(nrm, h / 2), k = 1.1 / Math.max(sim.P, sim.F_, 1), gr = .025;
      L.F.P.poner(c, new THREE.Vector3(0, -1, 0), sim.P * k, gr); L.F.N.poner(c, nrm, sim.N * k, gr);
      L.F.f.poner(c, baja.clone().negate(), sim.fr * k, gr); L.F.E.poner(c, baja, sim.F_ * k, gr);
      const c2 = c.clone().addScaledVector(nrm, h / 2 + .15); L.v.poner(c2, baja, md.v * m.kv, gr); L.a.poner(c2.clone().addScaledVector(nrm, .14), baja, md.a * m.ka, gr);
      ov.flecha(L.F.P, `Peso ${f2(sim.P)} N`, '#B91C1C'); ov.flecha(L.F.N, `Normal ${f2(sim.N)} N`, '#A16207'); if(sim.fr > 0) ov.flecha(L.F.f, `Fricción ${f2(sim.fr)} N`, '#C2410C'); if(sim.F_ > 0) ov.flecha(L.F.E, `Empuje ${f2(sim.F_)} N`, '#7C3AED');
      ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); ov.flecha(L.a, `a ${f2(md.a)} m/s²`, '#15803D');
      ov.etiqueta(new THREE.Vector3(L.Lx + .6, 0, L.z), (A.comparar ? s.l + ' · ' : '') + s.nombre + (sim.semueve ? '' : ' · no se mueve'), s.col); } };
  }

  /* ── PÉNDULO: un columpio ── */
  function armarPendulo(m){
    const A = m.A, Lm = Math.max(...A.lados.map((s) => s.sim.L)), tamM = Math.max(...A.lados.map((s) => tamDe(s))), sep = Math.max(.9, tamM * 1.1), Z = carriles(A, sep), alto = Lm + tamM + .35, span = alto; m.span = span;
    piso(m, 'pasto', -span * 3, span * 3, -span * 3, span * 3, 2);
    const ancho = (A.lados.length === 2 ? sep * 2 : 0) + sep * 1.6, poste = (z) => caja(m, .1, alto, .1, 0x8A6A4A, 0, alto / 2, z);
    poste(-ancho / 2); poste(ancho / 2); caja(m, .12, .12, ancho + .1, 0x8A6A4A, 0, alto, 0);
    for(const s of A.lados){ const o = objeto(m, s, tamDe(s), .2), hilo = lineaDe(m, 2, 0xF4EEF2); hilo.geometry.setDrawRange(0, 2); const sosten = new THREE.Group(); m.g.add(sosten); sosten.add(o.raiz); m.g.remove(o.raiz);
      m.lados[s.l] = { o, hilo, sosten, z: Z[s.l], ...flechas(m) }; }
    const aM = Math.max(...A.lados.map((s) => s.sim.L * Math.sin(s.P.th0 * RAD))) + tamM;
    m.puntosEncuadre = [[-aM, 0, 0], [aM, 0, 0], [0, alto + .2, 0], [0, 0, -ancho / 2], [0, 0, ancho / 2]]; m.dirCam = [.42, .18, 1]; m.alto = alto;
    m.cuadro = (t, dt, ov) => { for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, t), md = A.enSerie(s.l, t), o = L.o, Ls = s.sim.L, th = q.th;
      const fin = new THREE.Vector3(Ls * Math.sin(th), alto - Ls * Math.cos(th), L.z);
      L.sosten.position.copy(fin); L.sosten.rotation.z = th; o.raiz.position.set(0, -(o.alto * o.esc), 0); if(o.cargado && o.vivo) o.poner('sit');
      const at = L.hilo.geometry.attributes.position; at.setXYZ(0, 0, alto, L.z); at.setXYZ(1, fin.x, fin.y, fin.z); at.needsUpdate = true;
      const c = fin.clone().add(new THREE.Vector3(Math.sin(th), -Math.cos(th), 0).multiplyScalar(o.alto * o.esc * .5)), tg = new THREE.Vector3(Math.cos(th), Math.sin(th), 0), gr = .02;
      L.v.poner(c, tg.clone().multiplyScalar(Math.sign(q.w) || 1), md.v * m.kv, gr);
      const ac = tg.clone().multiplyScalar(md.at).add(new THREE.Vector3(-Math.sin(th), Math.cos(th), 0).multiplyScalar(md.an)); L.a.poner(c, ac, md.a * m.ka, gr);
      ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); ov.flecha(L.a, `a ${f2(md.a)} m/s²`, '#15803D');
      ov.etiqueta(new THREE.Vector3(0, alto + .15, L.z), (A.comparar ? s.l + ' · ' : '') + s.nombre, s.col);
      ov.energia(s, md, A.lados.indexOf(s)); } };
  }

  /* ── RESORTE: pared, resorte y el objeto en el piso ── */
  function armarResorte(m){
    const A = m.A, tamM = Math.max(...A.lados.map((s) => tamDe(s))), sep = Math.max(.8, tamM * 1.3), Z = carriles(A, sep), EQ = 1.5, xM = Math.max(...A.lados.map((s) => s.sim.x0)), span = EQ + xM + tamM + .6; m.span = span; m.EQ = EQ;
    piso(m, 'madera', -span, span * 2, -span, span, 1.5);
    const hw = Math.max(.5, tamM * .9); caja(m, .15, hw, (A.lados.length === 2 ? sep * 2 : 0) + sep, 0x4A2E6E, -.075, hw / 2, 0);
    /* el resorte: una hélice de 1 m que se estira a lo largo */
    const pts = []; for(let i = 0; i <= 240; i++){ const u = i / 240, a = u * 14 * Math.PI * 2; pts.push(new THREE.Vector3(u, Math.sin(a) * .07, Math.cos(a) * .07)); }
    const hel = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, .008, 6);
    for(const s of A.lados){ const o = objeto(m, s, tamDe(s), .18), res = new THREE.Mesh(hel, new THREE.MeshStandardMaterial({ color: 0xC9B6DA, metalness: .7, roughness: .3 })); res.castShadow = true; m.g.add(res);
      caja(m, .03, .01, sep * .7, 0x16A34A, EQ, .006, Z[s.l]); m.lados[s.l] = { o, res, z: Z[s.l], ...flechas(m) }; }
    m.puntosEncuadre = [[-.3, 0, 0], [EQ + xM + tamM + .3, 0, 0], [0, hw + .2, 0], ...Object.values(Z).flatMap((z) => [[EQ, 0, z - sep / 2], [EQ, 0, z + sep / 2]])]; m.dirCam = [.25, .4, 1];
    m.cuadro = (t, dt, ov) => { for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, t), md = A.enSerie(s.l, t), o = L.o, x = EQ + q.x, lg = (o.largo || tamM) * o.esc;
      o.raiz.position.set(x + lg / 2, 0, L.z); if(o.cargado && o.vivo) o.poner('idle');
      const hc = Math.min(.35, (o.alto * o.esc) / 2); L.res.position.set(0, hc, L.z); L.res.scale.set(Math.max(.05, x), 1, 1);
      const c = new THREE.Vector3(x + lg / 2, o.alto * o.esc + .12, L.z), gr = .018;
      L.v.poner(c, new THREE.Vector3(Math.sign(md.v) || 1, 0, 0), Math.abs(md.v) * m.kv, gr); L.a.poner(c.clone().add(new THREE.Vector3(0, .12, 0)), new THREE.Vector3(Math.sign(md.a) || 1, 0, 0), Math.abs(md.a) * m.ka, gr);
      ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); ov.flecha(L.a, `a ${f2(md.a)} m/s²`, '#15803D');
      ov.etiqueta(new THREE.Vector3(x + lg / 2, o.alto * o.esc + .5, L.z), (A.comparar ? s.l + ' · ' : '') + s.nombre + `  F ${f2(md.F)} N`, s.col); }
      ov.texto(new THREE.Vector3(EQ, 0, (Z.B ?? 0) + sep * .5), 'equilibrio', '#15803D'); };
  }

  /* ── CHOQUES: dos objetos en una pista ── */
  function armarChoque(m){
    const A = m.A; let a = Infinity, b = -Infinity; for(const s of A.lados) for(const p of s.sim.puntos){ a = Math.min(a, p.x1, p.x2); b = Math.max(b, p.x1, p.x2); }
    const span = b - a + 1, sep = Math.max(1, span * .12), Z = carriles(A, sep); m.span = span;
    piso(m, 'madera', a - span, b + span, -span, span, 1.5);
    for(const s of A.lados){ const o1 = objeto(m, s, tamDe(s), span * .05), k2 = s.objeto === 'basquet' ? 'balon' : 'basquet', o2 = objeto(m, { ...s, objeto: k2, obj: { d: .24 } }, .24 * Math.cbrt(Math.max(.1, s.P.m2) / .6), span * .05, k2);
      m.lados[s.l] = { o1, o2, z: Z[s.l], v1: new Flecha(0x2563EB), v2: new Flecha(0x2563EB), a1: new Flecha(0x16A34A), a2: new Flecha(0x16A34A) }; for(const f of ['v1', 'v2', 'a1', 'a2']) m.g.add(m.lados[s.l][f].g); }
    m.puntosEncuadre = [[a - .5, 0, 0], [b + .5, 0, 0], [0, span * .12, 0], ...Object.values(Z).flatMap((z) => [[a, 0, z], [b, 0, z]])]; m.dirCam = [.1, .45, 1];
    m.cuadro = (t, dt, ov) => { for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, t), md = A.enSerie(s.l, t);
      /* los dos se tocan justo al chocar: cada uno se corre medio cuerpo */
      const w1 = (L.o1.largo || .2) * L.o1.esc / 2, w2 = (L.o2.largo || .2) * L.o2.esc / 2;
      L.o1.raiz.position.set(q.x1 - w1, 0, L.z); L.o2.raiz.position.set(q.x2 + w2, 0, L.z);
      for(const [o, x] of [[L.o1, q.x1], [L.o2, q.x2]]) if(o.cargado){ if(o.vivo) o.poner(t > 0 ? 'walk' : 'idle'); else if(o.centro && MODELOS[o === L.o1 ? s.objeto : 'balon']?.forma === 'bola') o.centro.rotation.z = -x / Math.max(.05, (o.alto * o.esc) / 2); }
      const gr = Math.max(.02, m.span * .005), y1 = L.o1.alto * L.o1.esc + gr * 6, y2 = L.o2.alto * L.o2.esc + gr * 6;
      L.v1.poner(new THREE.Vector3(q.x1 - w1, y1, L.z), new THREE.Vector3(Math.sign(md.v1) || 1, 0, 0), Math.abs(md.v1) * m.kv, gr); L.v2.poner(new THREE.Vector3(q.x2 + w2, y2, L.z), new THREE.Vector3(Math.sign(md.v2) || 1, 0, 0), Math.abs(md.v2) * m.kv, gr);
      const ka = m.span * .15 / Math.max(1e-9, Math.abs(md.a1), Math.abs(md.a2));
      L.a1.poner(new THREE.Vector3(q.x1 - w1, y1 + gr * 8, L.z), new THREE.Vector3(Math.sign(md.a1) || 1, 0, 0), Math.abs(md.a1) * ka, gr); L.a2.poner(new THREE.Vector3(q.x2 + w2, y2 + gr * 8, L.z), new THREE.Vector3(Math.sign(md.a2) || 1, 0, 0), Math.abs(md.a2) * ka, gr);
      ov.flecha(L.v1, `v₁ ${f2(md.v1)}`, '#1D4ED8'); ov.flecha(L.v2, `v₂ ${f2(md.v2)}`, '#1D4ED8'); ov.flecha(L.a1, `a₁ ${f2(md.a1)}`, '#15803D'); ov.flecha(L.a2, `a₂ ${f2(md.a2)}`, '#15803D');
      ov.etiqueta(new THREE.Vector3(q.x1 - w1, y1 + gr * 22, L.z), (A.comparar ? s.l + ' · ' : '') + '1', s.col); ov.etiqueta(new THREE.Vector3(q.x2 + w2, y2 + gr * 22, L.z), '2', '#6B4A2E'); } };
  }

  /* ── SISTEMA SOLAR: la misma maqueta 3D de Mazi VR ── */
  function armarSolar(m){
    const A = m.A, V = { Panel: class { constructor(w, h, px = 512){ this.cv = document.createElement('canvas'); this.cv.width = Math.round(w * px); this.cv.height = Math.round(h * px); this.x = this.cv.getContext('2d');
      this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.malla = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, toneMapped: false })); } listo(){ this.tex.needsUpdate = true; } }, AJ: {} };
    escena.background = new THREE.Color('#0C0618');
    const sis = crearSistema({ V, THREE }); sis.grupo.position.set(0, 0, 0); sis.grupo.visible = true; m.g.add(sis.grupo); m.sis = sis; m.span = 2;
    escena.fog.near = 50;
    const aroB = new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 48), new THREE.MeshBasicMaterial({ color: 0x2563EB, side: THREE.DoubleSide, transparent: true, depthWrite: false })); sis.grupo.add(aroB); m.aroB = aroB;
    m.puntosEncuadre = [[-.9, 0, -.9], [.9, 0, .9], [.9, 0, -.9], [-.9, 0, .9], [0, .15, 0]]; m.dirCam = [0, 1.25, 1];
    m.cuadro = (t, dt, ov) => { const a = A.lados[0]; sis.actualizar({ t, ms: a.P.ms, vista: A.vista, planeta: a.objeto }, performance.now(), cam.position);
      const b = A.lados[1]; aroB.visible = !!b; if(b){ const o = sis.P[b.objeto]; aroB.visible = o.eje.visible; aroB.position.copy(o.eje.position); aroB.scale.setScalar(o.r + .022); aroB.lookAt(cam.position); }
      for(const s of A.lados){ const o = sis.P[s.objeto]; if(o.eje.visible && A.comparar) ov.etiqueta(o.eje.position.clone().add(new THREE.Vector3(0, o.r + .09, 0)), s.l, s.col); } };
  }

  /* ── COHETE: se arma por piezas (Kenney Space Kit) y la cámara lo persigue ── */
  const PIEZAS = (n) => AQUI(`medios/modelos/cohete/${n}.glb`), cachePz = {};
  const cargarPz = (n) => cachePz[n] ??= new Promise((ok) => cargador.load(PIEZAS(n), ok, undefined, () => ok(null)));
  function armarCohete(m){
    const A = m.A; m.span = 40; m.chase = true; const Z = carriles(A, 22); m.Z = Z;
    piso(m, 'pasto', -3000, 3000, -3000, 3000, 6);
    for(const s of A.lados){ const z = Z[s.l], cfg = s.cfg, n = s.P.n, ESC = 1.2;
      caja(m, 7, .5, 7, 0x55505e, 0, .25, z); const torre = caja(m, .5, 16, .5, 0xC9B6DA, -2.6, 8, z); torre.castShadow = true;
      const c = new THREE.Group(), cuerpo = new THREE.Group(); c.add(cuerpo); m.g.add(c);
      const orden = [s.motorModelo, 'rocket_finsA', ...Array(n).fill(s.tanqueModelo), 'rocket_topA'].filter((x, i) => x !== 'rocket_finsA' || cfg.aletas);
      let y = .5, listos = 0; const alturas = [];
      /* las piezas se apilan en orden cuando cargan */
      Promise.all(orden.map(cargarPz)).then((gls) => { if(mundo !== m) return; gls.forEach((gl, i) => { if(!gl) return; const o = gl.scene.clone(true); o.traverse((q) => { if(q.isMesh){ q.castShadow = q.receiveShadow = true; } });
        o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), cc = bb.getCenter(new THREE.Vector3()), h = bb.max.y - bb.min.y;
        const g2 = new THREE.Group(); g2.add(o); o.position.set(-cc.x, -bb.min.y, -cc.z); g2.scale.setScalar(ESC); g2.position.y = y - .5; cuerpo.add(g2);
        y += (orden[i] === 'rocket_finsA' ? h * .5 : h) * ESC; alturas.push(y); listos++; });
        L.alto = y - .5; L.paraca.position.y = L.alto + .2; listoCb?.(); });
      /* la llama: un cono que brilla, crece con el empuje y tiembla */
      const llama = new THREE.Mesh(new THREE.ConeGeometry(.55, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      llama.rotation.x = Math.PI; llama.userData.propio = true; c.add(llama);
      const nucleo = new THREE.Mesh(new THREE.ConeGeometry(.3, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); nucleo.rotation.x = Math.PI; c.add(nucleo);
      /* el paracaídas: una cúpula con sus cuerdas */
      const paraca = new THREE.Group(), dom = new THREE.Mesh(new THREE.SphereGeometry(4.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshStandardMaterial({ color: s.l === 'B' ? 0x2563EB : 0xEA580C, side: THREE.DoubleSide, roughness: .8 }));
      dom.position.y = 7; paraca.add(dom); const cu = new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(k * Math.PI / 4) * 3.7, 9.1, Math.sin(k * Math.PI / 4) * 3.7)]));
      paraca.add(new THREE.LineSegments(cu, new THREE.LineBasicMaterial({ color: 0xF4EEF2 }))); paraca.visible = false; c.add(paraca);
      const estela = lineaDe(m, s.sim.puntos.length, s.col, false); const at = estela.geometry.attributes.position; s.sim.puntos.forEach((p, i) => at.setXYZ(i, p.x, p.y, z)); at.needsUpdate = true; estela.material.fog = false;
      const L = { c, cuerpo, llama, nucleo, paraca, estela, z, alto: 6, ...flechas(m) }; m.lados[s.l] = L; }
    m.puntosEncuadre = [[-10, 0, -10], [10, 12, 10]]; m.dirCam = [-.6, .22, 1];
    const cielo0 = new THREE.Color('#86B6E8'), espacio = new THREE.Color('#05030B'), col = new THREE.Color();
    m.cuadro = (t, dt, ov) => {
      let foco = null;
      for(const s of A.lados){ const L = m.lados[s.l], q = A.crudo(s.l, Math.min(t, s.sim.tFin)), md = A.enSerie(s.l, t);
        L.c.position.set(q.x, q.y, L.z); L.c.rotation.z = -(q.ang || 0) * RAD;
        const quema = q.E > 0 && t < s.sim.tFin, fl = .85 + Math.random() * .3, largo = quema ? (2.2 + 4 * Math.min(1, q.E / 230e3)) * fl : 0;
        L.llama.visible = L.nucleo.visible = quema && largo > 0; L.llama.scale.set(1, largo, 1); L.llama.position.y = .4 - largo / 2; L.nucleo.scale.set(1, largo * .55, 1); L.nucleo.position.y = .4 - largo * .275;
        L.paraca.visible = q.para > .5 && t < s.sim.tFin; L.paraca.position.y = L.alto + .1;
        let n = 0; for(const p of s.sim.puntos){ if(p.t > t) break; n++; } L.estela.geometry.setDrawRange(0, n);
        const cc = L.c.position.clone().add(new THREE.Vector3(0, L.alto / 2, 0)); if(!foco){ foco = cc.clone(); m.fA = cc.clone(); } else { m.sep = cc.distanceTo(m.fA); foco.lerp(cc, .5); }
        const D = 16 + q.y * .025, gr = Math.max(.15, D * .006);
        L.v.poner(cc, new THREE.Vector3(q.vx, q.vy, 0), Math.min(D * .35, md.v * .03 + (md.v > .5 ? D * .06 : 0)), gr); L.a.poner(cc, new THREE.Vector3(q.ax ?? 0, q.ay ?? 0, 0), Math.min(D * .3, D * .05 + md.a * D * .004), gr);
        if(md.v > .5) ov.flecha(L.v, `v ${f2(md.v)} m/s`, '#1D4ED8'); if(md.a > .05) ov.flecha(L.a, `a ${f2(md.a)} m/s² (${f2(md.a / 9.80665)} g)`, '#15803D');
        if(A.comparar) ov.etiqueta(cc.clone().add(new THREE.Vector3(0, L.alto * .7 + D * .03, 0)), s.l + ' · ' + s.nombre, s.col);
        ov.cohete(s, md, A.lados.indexOf(s), q, t);
      }
      /* la cámara persigue (de lado y un poco abajo, para ver el suelo al despegar); se aleja conforme sube */
      const h = foco.y, D = Math.max(16 + h * .025, A.comparar ? (m.sep || 0) * 1.25 + 40 : 0) * U.zoom, d = girada(new THREE.Vector3(...m.dirCam));
      cam.position.copy(foco).addScaledVector(d, D); if(cam.position.y < 2) cam.position.y = 2; cam.lookAt(foco); cam.near = Math.max(.1, D / 300); cam.far = Math.max(4000, D * 60); cam.updateProjectionMatrix();
      /* el cielo se oscurece al subir: azul abajo, negro con estrellas arriba de 40 km */
      const k = Math.min(1, h / 40000); col.copy(cielo0).lerp(espacio, Math.pow(k, .6)); escena.background = col; escena.fog.color.copy(col);
      escena.fog.near = 600 + h * 2; escena.fog.far = 4000 + h * 8;
      estrellas.visible = k > .3; estrellas.material.opacity = Math.min(1, (k - .3) * 1.6); estrellas.position.copy(cam.position); estrellas.scale.setScalar(cam.far * .8);
      sol.position.copy(foco).add(new THREE.Vector3(-30, 60, 40)); sol.target.position.copy(foco); const sc = sol.shadow.camera; sc.left = sc.bottom = -30; sc.right = sc.top = 30; sc.near = 1; sc.far = 300; sc.updateProjectionMatrix();
    };
  }
  /* la dirección de la cámara con lo que la persona la giró */
  function girada(d0){ const d = d0.clone().normalize(), el = Math.asin(Math.max(-1, Math.min(1, d.y))), az = Math.atan2(d.x, d.z);
    const el2 = Math.max(.04, Math.min(1.45, el + U.pitch)), az2 = az + U.yaw; return new THREE.Vector3(Math.sin(az2) * Math.cos(el2), Math.sin(el2), Math.cos(az2) * Math.cos(el2)); }
  /* la cámara con todo adentro, y la sombra del Sol del mismo tamaño */
  function encuadrar(m){
    const d = new THREE.Vector3(...m.dirCam).normalize(), P = m.puntosEncuadre.map((p) => new THREE.Vector3(...p));
    const caja3 = new THREE.Box3().setFromPoints(P), c = caja3.getCenter(new THREE.Vector3()), r = Math.max(.3, caja3.getSize(new THREE.Vector3()).length() / 2);
    m.centro = c; m.dir = d; m.radio = r;
    /* flechas: la rapidez y la aceleración más grandes miden lo mismo en pantalla */
    let vM = 1e-9, aM = 1e-9; for(const s of m.A.lados) for(const q of s.serie.pts){ vM = Math.max(vM, Math.abs(q.v ?? q.v1 ?? 0)); aM = Math.max(aM, Math.abs(q.a ?? 0)); }
    m.vMax = vM; m.kv = m.span * .2 / vM; m.ka = m.span * .16 / aM;
    acomodarCamara();
    sol.position.copy(c).add(new THREE.Vector3(-.4, 1, .55).normalize().multiplyScalar(r * 3)); sol.target.position.copy(c);
    const sc = sol.shadow.camera; sc.left = sc.bottom = -r * 1.4; sc.right = sc.top = r * 1.4; sc.near = .1; sc.far = r * 8; sc.updateProjectionMatrix();
    if(m.A.tipo !== 'solar'){ escena.fog.near = r * 3.2; escena.fog.far = r * 9; }
  }
  function acomodarCamara(){
    const m = mundo; if(!m) return; if(m.chase){ cam.aspect = W / H; cam.updateProjectionMatrix(); return; } const d = girada(m.dir), c = m.centro, P = m.puntosEncuadre.map((p) => new THREE.Vector3(...p));
    cam.aspect = W / H; cam.updateProjectionMatrix();
    const tv = Math.tan(cam.fov * RAD / 2) * .86, th = tv * cam.aspect;
    /* la base de la cámara mirando a −d */
    const f = d.clone().negate(), der = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), arr = new THREE.Vector3().crossVectors(der, f);
    let D = .5; for(const p of P){ const q = p.clone().sub(c), x = q.dot(der), y = q.dot(arr), z = q.dot(d); D = Math.max(D, z + Math.abs(x) / th, z + Math.abs(y) / tv); }
    D *= U.zoom; cam.position.copy(c).addScaledVector(d, D); cam.lookAt(c); cam.near = Math.max(.02, D / 200); cam.far = D * 20; cam.updateProjectionMatrix();
  }

  /* ═══ CADA CUADRO ═══ ov: lo que dibuja encima (lo pone la app) */
  function cuadro(t, ov){
    const dt = Math.min(.1, reloj.getDelta());
    if(!mundo) return; mundo.cuadro(t, dt, ov);
    for(const o of mundo.objs || []){ if(!o.mancha) continue; const p = o.raiz.getWorldPosition(new THREE.Vector3()), tam = Math.max(.15, (o.largo || .3) * (o.esc || 1)), h = Math.max(0, p.y);
      o.mancha.visible = o.cargado && o.raiz.visible; o.mancha.position.set(p.x, .012, p.z); o.mancha.scale.setScalar(tam * 1.4 * (1 + h * .08 / Math.max(.3, tam))); o.mancha.material.opacity = .5 / (1 + h / Math.max(.4, tam * 2)); }
    for(const o of vivos) o.mixer?.update(dt);
    ren.render(escena, cam);
  }
  function medir(w, h, dpr){ W = w; H = h; ren.setPixelRatio(Math.min(dpr, MOVIL ? 1.6 : 2)); ren.setSize(w, h, false); acomodarCamara(); }
  const proyectar = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1]; };
  /* tocar un planeta (sistema solar) */
  function elegir(x, y){ if(!mundo?.sis) return null; const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), cam);
    const hit = ray.intersectObjects(mundo.sis.mallas(), false)[0]; return hit?.object.userData.planeta ?? null; }
  const girar = (dx, dy) => { U.yaw -= dx * .006; U.pitch += dy * .005; U.pitch = Math.max(-1.2, Math.min(1.2, U.pitch)); acomodarCamara(); };
  const acercar = (f) => { U.zoom = Math.max(.25, Math.min(3, U.zoom * f)); acomodarCamara(); };
  const centrar = () => { U.yaw = U.pitch = 0; U.zoom = 1; acomodarCamara(); };
  return { girar, acercar, centrar, get movida(){ return U.yaw !== 0 || U.pitch !== 0 || U.zoom !== 1; }, escena, cam, get mundo(){ return mundo; }, armar, cuadro, medir, proyectar, elegir, alListo: (f) => { listoCb = f; }, get vivos(){ return vivos.length; }, renderer: ren, PLANETAS };
}
