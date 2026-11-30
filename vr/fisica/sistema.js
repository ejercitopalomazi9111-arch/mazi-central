/* EL SISTEMA SOLAR EN 3D PARA MAZI VR (Carlos, 30 nov: «ponle el sistema solar a todo»).
   Flota enfrente y un poco abajo, como una maqueta sobre la mesa: se ve desde arriba y se puede asomar uno.
   · Las cuentas son las mismas de la app (solar.js): órbitas de Kepler con los planetas donde están HOY.
   · Cada planeta es una esfera con su textura real (Solar System Scope, CC BY 4.0), con su inclinación (Urano acostado)
     y alumbrada SÓLO por el Sol: el lado de noche se ve oscuro. Saturno lleva su anillo.
   · Lo morado es el área que barre el elegido en 1/16 de su año (2.ª ley de Kepler).
   · Las órbitas van en puntos gordos: una línea de 1 pixel no se ve en el visor (como los rastros del simulador). */
import { PLANETAS, posicion, radial } from './solar.js';
const AQUI = (f) => new URL(f, import.meta.url).href;
/* inclinación del eje (°): Venus y Urano van casi de cabeza / acostado */
const EJE = { mercurio: .03, venus: 177.4, tierra: 23.4, marte: 25.2, jupiter: 3.1, saturno: 26.7, urano: 97.8, neptuno: 28.3 };

export function crearSistema({ V, THREE }){
  const g = new THREE.Group(); g.visible = false;
  g.position.set(.38, -.32, -1.35);   /* a la altura del pecho, enfrente y a la derecha del menú */
  const R = .82;                    /* radio de la maqueta en metros */
  const carga = new THREE.TextureLoader();
  const tex = (archivo) => { const t = carga.load(AQUI('medios/planetas/' + archivo)); if('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace; return t; };

  /* la luz sale del Sol (sólo alumbra mientras la maqueta se ve: las luces de un grupo escondido no cuentan) */
  const luz = new THREE.PointLight(0xffffff, 2.6, 0, 0); g.add(luz);
  g.add(new THREE.AmbientLight(0x8070a0, .28));

  /* estrellas alrededor (sólo en realidad virtual: en la mixta se ve tu cuarto de verdad) */
  const estrellas = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: .025, transparent: true, opacity: .8, depthWrite: false }));
  { let sem = 11; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, pos = [];
    for(let i = 0; i < 900; i++){ const u = az() * 2 - 1, t = az() * Math.PI * 2, rr = 7 + az() * 3, q = Math.sqrt(1 - u * u); pos.push(rr * q * Math.cos(t), rr * u, rr * q * Math.sin(t)); }
    estrellas.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); }
  g.add(estrellas);

  /* el Sol y su resplandor */
  const sol = new THREE.Mesh(new THREE.SphereGeometry(.07, 48, 32), new THREE.MeshBasicMaterial({ map: tex('sol.jpg') })); g.add(sol);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 10, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,200,90,.9)'); gr.addColorStop(.35, 'rgba(255,150,40,.35)'); gr.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  brillo.scale.setScalar(.42); g.add(brillo);

  /* los planetas */
  const P = {};
  for(const [k, p] of Object.entries(PLANETAS)){
    const r = .021 * Math.pow(p.R / 6371, .3);
    const eje = new THREE.Group(); eje.rotation.z = EJE[k] * Math.PI / 180;
    const esfera = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshLambertMaterial({ map: tex(k + '.jpg') }));
    eje.add(esfera); g.add(eje);
    if(k === 'saturno'){
      const geo = new THREE.RingGeometry(r * 1.24, r * 2.27, 72, 1), pos = geo.attributes.position, uv = geo.attributes.uv;
      for(let i = 0; i < pos.count; i++){ const d = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (d - r * 1.24) / (r * 1.03), .5); }   /* la textura del anillo va de dentro hacia fuera */
      const anillo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex('anillo.png'), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      anillo.rotation.x = -Math.PI / 2; eje.add(anillo);
    }
    /* la órbita, en puntos */
    const orbita = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xC9B6DA, size: .007, transparent: true, opacity: .45, depthWrite: false })); g.add(orbita);
    /* el nombre, flotando arriba */
    const nom = new V.Panel(.34, .08, 1400); const { x: c, cv: lienzo } = nom;
    c.font = `800 72px system-ui, -apple-system, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.strokeStyle = 'rgba(12,5,20,.9)';
    c.strokeText(p.nombre, lienzo.width / 2, lienzo.height / 2); c.fillStyle = '#F4EEF2'; c.fillText(p.nombre, lienzo.width / 2, lienzo.height / 2); nom.listo();
    nom.malla.material.depthTest = false; nom.malla.renderOrder = 18; g.add(nom.malla);
    P[k] = { p, r, eje, esfera, orbita, nom };
  }
  /* el aro del elegido y el área que barre */
  const aro = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 48), new THREE.MeshBasicMaterial({ color: 0xC77DFF, side: THREE.DoubleSide, transparent: true, opacity: .95, depthWrite: false })); g.add(aro);
  const N_AREA = 26, area = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xAC27FF, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }));
  { const idx = []; for(let i = 1; i < N_AREA; i++) idx.push(0, i, i + 1); area.geometry.setIndex(idx); area.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((N_AREA + 1) * 3), 3)); }
  g.add(area);

  /* UA → maqueta: el plano de la eclíptica es el piso de la maqueta (x a la derecha, y de la eclíptica hacia el fondo) */
  let esc = radial('interiores');
  const aMaqueta = (q, out) => { const d = Math.hypot(q.x, q.y); if(d < 1e-9) return out.set(0, 0, 0); const k = esc.f(d) * R / d; return out.set(q.x * k, 0, -q.y * k); };
  let orbitasDe = '';
  function armarOrbitas(vista, ms){
    const llave = vista + '|' + ms; if(llave === orbitasDe) return; orbitasDe = llave; const v = new THREE.Vector3();
    for(const o of Object.values(P)){ const pos = [], T = o.p.T * 365.25 / Math.sqrt(ms);
      for(let i = 0; i < 160; i++){ aMaqueta(posicion(o.p, T * i / 160, { ms }), v); pos.push(v.x, v.y, v.z); }
      o.orbita.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.orbita.geometry.computeBoundingSphere(); }
  }

  const v = new THREE.Vector3(), ojo = new THREE.Vector3();
  /* cada cuadro: S = { t (días desde hoy), ms, vista ('interiores' | 'todos' | 'real'), planeta } */
  function actualizar(S, ahoraMs, ojoMundo){
    estrellas.visible = !V.AJ?.mixta;
    esc = radial(S.vista); armarOrbitas(S.vista, S.ms);
    if(ojoMundo) ojo.copy(ojoMundo); else g.localToWorld(ojo.set(0, .6, 1.5));
    sol.rotation.y = ahoraMs / 1000 * .12;
    for(const [k, o] of Object.entries(P)){
      const cabe = o.p.a * (1 + o.p.e) <= esc.rMax * 1.001; o.eje.visible = o.orbita.visible = cabe;
      const sel = k === S.planeta; o.orbita.material.opacity = sel ? .95 : .4; o.orbita.material.color.set(sel ? 0xC77DFF : 0xC9B6DA);
      o.nom.malla.visible = cabe && (sel || S.vista === 'interiores' || o.p.a > 3);
      if(!cabe) continue;
      aMaqueta(posicion(o.p, S.t, { ms: S.ms }), v); o.eje.position.copy(v);
      const vueltas = ahoraMs / 1000 / (3 * Math.cbrt(Math.max(.4, Math.abs(o.p.giro)))) * Math.sign(o.p.giro);
      o.esfera.rotation.y = vueltas * Math.PI * 2;
      o.nom.malla.position.set(v.x, v.y + o.r + .045, v.z); o.nom.malla.lookAt(ojo);
      o.nom.malla.scale.setScalar(sel ? 1.25 : 1);
      if(sel){ aro.visible = true; aro.position.copy(v); aro.scale.setScalar(o.r + .014); aro.lookAt(ojo); }
    }
    /* el área barrida por el elegido en el último 1/16 de su año */
    const o = P[S.planeta]; if(!o || !o.eje.visible){ area.visible = aro.visible = false; return; }
    area.visible = true; const T = o.p.T * 365.25 / Math.sqrt(S.ms), dt = T / 16, at = area.geometry.attributes.position;
    at.setXYZ(0, 0, 0, 0); for(let i = 0; i < N_AREA; i++){ aMaqueta(posicion(o.p, S.t - dt + dt * i / (N_AREA - 1), { ms: S.ms }), v); at.setXYZ(i + 1, v.x, -.001, v.z); }
    at.needsUpdate = true; area.geometry.computeBoundingSphere();
  }
  /* dónde está cada planeta en el mundo (para elegirlo apuntando) */
  const mallas = () => Object.entries(P).filter(([, o]) => o.eje.visible).map(([k, o]) => { o.esfera.userData.planeta = k; return o.esfera; });
  return { grupo: g, actualizar, mallas, P };
}
