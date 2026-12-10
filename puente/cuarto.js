/* PUENTE · EL CUARTO (Carlos, 8 dic: «falta hacer el modo VR un entorno 3D para poder moverme dentro, ver mis manos e
   interactuar bien con las cosas, estilizarlo todo, hacerlo aesthetic»).
   · Un lugar de verdad: cielo de Poly Haven (CC0, el mismo de MONARCH), piso brillante que lo refleja, niebla y polvito.
   · Tu PC en una pantalla curva enorme a 3.2 m, con su resplandor.
   · La cabeza: el giroscopio mueve la vista (con «recentrar» para dejar la pantalla de frente).
   · Las manos: la cámara de atrás las lee (MediaPipe) y salen las manos 3D de Mazi VR. Tu ÍNDICE es el puntero del mouse
     de la PC y PELLIZCAR es clic (pellizcar y mover = arrastrar). Sin manos, apuntas con la mirada y tocas la pantalla del
     teléfono (el botón del visor) para dar clic.
   · Moverte: mantén el dedo en la pantalla y caminas hacia donde ves; con control, la palanca izquierda.
   Dos ojos de verdad (cada uno con su cámara, separados 6.4 cm) y la misma corrección de lente del visor. */
import * as THREE from '../vr/vendor/three.module.min.js';
import { crearManos3D, aEspacio, ladoPorForma, elegirLado } from '../vr/mano3d.js';

const CIELO = '../vr/monarca/medios/cielos/misty_pines-2k.webp';
const R = 3.2, ALTO_OJOS = 1.6, IPD = .064;
/* la cámara de atrás del teléfono: ~63° de ancho (640×480) */
const TX = Math.tan(31.5 * Math.PI / 180), TY = TX * 480 / 640;

/* la corrección de lente por ojo (barril), igual que lente.js */
const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FS = `precision mediump float; varying vec2 v; uniform sampler2D t; uniform float k1, k2, asp; uniform bool lente;
void main(){
  float ojo = step(.5, v.x); vec2 c = vec2(ojo * .5 + .25, .5);
  vec2 q = (v - c) * vec2(2., 1.); q.x *= asp;
  float r2 = dot(q, q); if(lente) q *= 1. + k1 * r2 + k2 * r2 * r2;
  q.x /= asp; vec2 u = q * vec2(.5, 1.) + c;
  if(u.x < ojo * .5 || u.x > ojo * .5 + .5 || u.y < 0. || u.y > 1.){ gl_FragColor = vec4(0., 0., 0., 1.); return; }
  gl_FragColor = texture2D(t, u);
}`;

/* la pantalla curva: un plano doblado sobre un cilindro de radio R con centro en tus ojos (u = 0 a la izquierda) */
function pantallaCurva(ancho, alto){
  const g = new THREE.PlaneGeometry(ancho, alto, 48, 1), p = g.attributes.position;
  for(let i = 0; i < p.count; i++){ const x = p.getX(i), a = x / R; p.setXYZ(i, R * Math.sin(a), p.getY(i), -R * Math.cos(a)); }
  g.computeVertexNormals(); return g;
}

export async function crearCuarto(lienzo, video, { alRaton } = {}){
  const dpr = Math.min(devicePixelRatio || 1, 1.6);
  const rend = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance' });
  rend.setPixelRatio(dpr); rend.outputColorSpace = THREE.SRGBColorSpace; rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.05;
  const escena = new THREE.Scene();
  escena.fog = new THREE.FogExp2(0x1a1410, .045);

  /* el lugar: el cielo y la luz que da (PMREM: el piso y los marcos reflejan el cielo de verdad) */
  const cielo = await new THREE.TextureLoader().loadAsync(new URL(CIELO, import.meta.url).href).catch(() => null);
  if(cielo){ cielo.mapping = THREE.EquirectangularReflectionMapping; cielo.colorSpace = THREE.SRGBColorSpace; escena.background = cielo;
    const pm = new THREE.PMREMGenerator(rend); escena.environment = pm.fromEquirectangular(cielo).texture; pm.dispose(); }
  else escena.background = new THREE.Color(0x16110d);
  escena.backgroundIntensity = .55; escena.environmentIntensity = .9;
  escena.add(new THREE.HemisphereLight(0xffe7cf, 0x1a120c, .6));
  const sol = new THREE.DirectionalLight(0xffd6a8, .7); sol.position.set(3, 6, 2); escena.add(sol);

  /* el piso: oscuro y pulido, refleja el cielo y la pantalla */
  const piso = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x1b1511, roughness: .28, metalness: .55 }));
  piso.rotation.x = -Math.PI / 2; escena.add(piso);
  /* un anillo naranja tenue bajo tus pies: dónde estás parado */
  const aro = new THREE.Mesh(new THREE.RingGeometry(.42, .46, 64), new THREE.MeshBasicMaterial({ color: 0xE2661A, transparent: true, opacity: .55 }));
  aro.rotation.x = -Math.PI / 2; aro.position.y = .005; escena.add(aro);

  /* la pantalla con la PC */
  const tex = new THREE.VideoTexture(video); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const ANCHO = 4.6;
  let altoPantalla = ANCHO * 9 / 16;
  const pantalla = new THREE.Mesh(pantallaCurva(ANCHO, altoPantalla), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  pantalla.position.y = ALTO_OJOS; escena.add(pantalla);
  /* el marco y su resplandor: la pantalla «prendida» ilumina un poco el piso y el aire */
  const marco = new THREE.Mesh(pantallaCurva(ANCHO + .08, altoPantalla + .08), new THREE.MeshStandardMaterial({ color: 0x0d0a08, roughness: .35, metalness: .7 }));
  marco.position.set(0, ALTO_OJOS, 0); marco.scale.setScalar(1.002); escena.add(marco);
  const brillo = new THREE.PointLight(0xffb27a, 2.2, 7, 2); brillo.position.set(0, ALTO_OJOS, -R + .6); escena.add(brillo);
  function ajustarPantalla(){
    if(!video.videoWidth) return;
    const alto = ANCHO * video.videoHeight / video.videoWidth;
    if(Math.abs(alto - altoPantalla) < .01) return;
    altoPantalla = alto; pantalla.geometry.dispose(); pantalla.geometry = pantallaCurva(ANCHO, alto);
    marco.geometry.dispose(); marco.geometry = pantallaCurva(ANCHO + .08, alto + .08);
  }

  /* polvito que flota (se mueve despacio: da profundidad sin marear) */
  const N = 260, pos = new Float32Array(N * 3);
  for(let i = 0; i < N; i++){ const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 8; pos.set([Math.cos(a) * r, Math.random() * 4, Math.sin(a) * r], i * 3); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const polvo = new THREE.Points(gp, new THREE.PointsMaterial({ color: 0xffcf9e, size: .025, transparent: true, opacity: .55, depthWrite: false }));
  escena.add(polvo);

  /* tú: el cuerpo (para caminar) y la cabeza (para mirar) con dos ojos */
  const cuerpo = new THREE.Group(); escena.add(cuerpo);
  const cabeza = new THREE.PerspectiveCamera(80, 1, .03, 60); cabeza.position.y = ALTO_OJOS; cuerpo.add(cabeza);
  const ojos = [-1, 1].map((s) => { const c = new THREE.PerspectiveCamera(80, 1, .03, 60); c.position.x = s * IPD / 2; cabeza.add(c); return c; });

  /* el puntero sobre la pantalla */
  const cursor = new THREE.Mesh(new THREE.RingGeometry(.022, .034, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthTest: false }));
  cursor.renderOrder = 999; cursor.visible = false; escena.add(cursor);
  const mira = new THREE.Mesh(new THREE.RingGeometry(.006, .009, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6, depthTest: false }));
  mira.position.set(0, 0, -.8); mira.renderOrder = 999; cabeza.add(mira);

  /* las manos 3D de Mazi VR (pegadas a la cabeza: la cámara de atrás va contigo) */
  const manos3d = await crearManos3D({ THREE }, cabeza).catch(() => null);
  const manos = [0, 1].map(() => ({ visto: 0, lado: {}, dist: 0, pellizco: false, punta: null }));

  /* el doble render: la escena en dos mitades, luego la lente */
  const rt = new THREE.WebGLRenderTarget(2, 2, { colorSpace: THREE.SRGBColorSpace });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS,
    uniforms: { t: { value: rt.texture }, k1: { value: .22 }, k2: { value: .1 }, asp: { value: 1 }, lente: { value: true } }, depthTest: false, depthWrite: false }));
  const escenaQuad = new THREE.Scene(); escenaQuad.add(quad); const camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ── la cabeza: el giroscopio (orientación absoluta del teléfono) ── */
  const giro = { q: new THREE.Quaternion(), listo: false, yaw0: 0 };
  const E = new THREE.Euler(), Q1 = new THREE.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)), Z = new THREE.Vector3(0, 0, 1), QO = new THREE.Quaternion();
  function alOrientar(e){
    if(e.alpha == null) return;
    const r = THREE.MathUtils.degToRad, ang = r(screen.orientation?.angle ?? window.orientation ?? 0);
    E.set(r(e.beta), r(e.alpha), -r(e.gamma), 'YXZ');
    giro.q.setFromEuler(E).multiply(Q1).multiply(QO.setFromAxisAngle(Z, -ang));
    if(!giro.listo){ giro.listo = true; recentrar(); }
  }
  addEventListener('deviceorientation', alOrientar);
  const ajusteYaw = new THREE.Quaternion();
  /* recentrar: lo que estás viendo ahora queda de frente a la pantalla */
  function recentrar(){
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(giro.q); const yaw = Math.atan2(-f.x, -f.z);
    ajusteYaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
  }

  /* ── apuntar y hacer clic ── */
  const ray = new THREE.Raycaster(), V3 = () => new THREE.Vector3();
  let apunta = null, abajo = false, ultimoMover = 0;
  const aPC = (uv) => ({ x: +Math.min(1, Math.max(0, uv.x)).toFixed(4), y: +Math.min(1, Math.max(0, 1 - uv.y)).toFixed(4) });
  function apuntar(origen, dir){
    ray.set(origen, dir.normalize());
    const h = ray.intersectObject(pantalla, false)[0];
    if(!h){ cursor.visible = false; apunta = null; return null; }
    cursor.visible = true; cursor.position.copy(h.point).addScaledVector(dir, -.01); cursor.lookAt(cabeza.getWorldPosition(V3()));
    apunta = aPC(h.uv);
    const t = performance.now(); if(t - ultimoMover > 40){ ultimoMover = t; alRaton?.({ t: 'raton', a: 'mover', ...apunta }); }
    return apunta;
  }
  /* clic con la mirada (tocar la pantalla del teléfono / el botón del visor) */
  function clic(){ if(!apunta) return false; alRaton?.({ t: 'raton', a: 'bajar', b: 'izq', ...apunta }); alRaton?.({ t: 'raton', a: 'subir', b: 'izq', ...apunta });
    cursor.scale.setScalar(1.6); setTimeout(() => cursor.scale.setScalar(1), 160); return true; }

  /* ── las manos: lo que da MediaPipe (puntos en la imagen + en metros) ── */
  let manosVistas = 0;
  function conManos(r, t = performance.now()){
    manosVistas = 0;
    const lista = (r?.landmarks || []).slice(0, 2);
    manos.forEach((m, k) => {
      const L = lista[k], W = r?.worldLandmarks?.[k];
      if(!L || !W){ if(t - m.visto > 300){ manos3d?.esconder(k); if(m.pellizco && k === 0){ m.pellizco = false; if(apunta) alRaton?.({ t: 'raton', a: 'subir', b: 'izq', ...apunta }); } m.punta = null; } return; }
      m.visto = t; manosVistas++;
      /* a qué distancia está: la mano en metros contra lo que mide en la imagen (cancela el escorzo, como en Mazi VR) */
      let num = 0, den = 0; for(let i = 1; i < 21; i++){ num += Math.hypot(W[i].x - W[0].x, W[i].y - W[0].y); den += Math.hypot(2 * TX * (L[i].x - L[0].x), 2 * TY * (L[i].y - L[0].y)); }
      const d = den > 1e-6 ? num / den : .4; m.dist = m.dist ? m.dist + (d - m.dist) * .35 : d;
      const dist = Math.min(1.1, Math.max(.15, m.dist));
      const P = L.map((p) => aEspacio(p, dist, TX, TY, new THREE.Vector3())); P.k3 = 1;
      const etiqueta = r.handedness?.[k]?.[0]?.categoryName || r.handednesses?.[k]?.[0]?.categoryName;
      const lado = elegirLado(m.lado, ladoPorForma(THREE, P), etiqueta === 'Right' ? 'izq' : 'der');
      const pm = manos3d?.poner(k, P, lado, false);
      m.punta = (pm || P[8]).clone();
      /* pellizco: pulgar e índice juntos, en metros (con margen para que no tiemble) */
      const sep = Math.hypot(W[4].x - W[8].x, W[4].y - W[8].y, W[4].z - W[8].z);
      const antes = m.pellizco; m.pellizco = antes ? sep < .05 : sep < .03;
      if(k === 0 && m.pellizco !== antes && apunta){ alRaton?.({ t: 'raton', a: m.pellizco ? 'bajar' : 'subir', b: 'izq', ...apunta }); abajo = m.pellizco; }
    });
  }

  /* ── caminar ── */
  let caminando = false, palanca = { x: 0, y: 0 };
  const caminar = (si) => { caminando = si; };
  const ant = { t: performance.now() };

  let ancho = 0, alto = 0, lente = true;
  function medir(){
    const w = lienzo.clientWidth || innerWidth, h = lienzo.clientHeight || innerHeight;
    if(w === ancho && h === alto) return; ancho = w; alto = h;
    rend.setSize(w, h, false); rt.setSize(Math.round(w * dpr), Math.round(h * dpr));
    for(const o of ojos){ o.aspect = (w / 2) / h; o.updateProjectionMatrix(); }
    quad.material.uniforms.asp.value = (w / 2) / h;
  }
  let cuadros = 0;
  function pintar({ sep = 0, zoom = 1, conLente = true, unOjo = false } = {}){
    medir(); ajustarPantalla();
    const t = performance.now(), dt = Math.min(.25, (t - ant.t) / 1000); ant.t = t;   /* con cuadros lentos también se avanza lo justo */
    /* la cabeza */
    if(giro.listo) cabeza.quaternion.copy(ajusteYaw).multiply(giro.q);
    for(const [i, o] of ojos.entries()){ o.position.x = unOjo ? 0 : (i ? 1 : -1) * (IPD / 2 + sep * .1); o.fov = 80 / zoom; o.aspect = (unOjo ? ancho : ancho / 2) / alto; o.updateProjectionMatrix(); }
    /* caminar hacia donde ves (sólo en el piso) y sin salirte del cuarto */
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cabeza.quaternion); f.y = 0; f.normalize();
    const der = new THREE.Vector3(-f.z, 0, f.x);
    const v = (caminando ? 1.2 : 0) + -palanca.y * 1.6, l = palanca.x * 1.6;
    cuerpo.position.addScaledVector(f, v * dt).addScaledVector(der, l * dt);
    const rr = Math.hypot(cuerpo.position.x, cuerpo.position.z); if(rr > 2.6) cuerpo.position.multiplyScalar(2.6 / rr);
    aro.position.x = cuerpo.position.x; aro.position.z = cuerpo.position.z;
    polvo.rotation.y += dt * .01;
    /* apuntar: con el índice de la mano (desde tus ojos, pasando por la punta) o, sin manos, con la mirada */
    cabeza.updateMatrixWorld(true);
    const ojo = cabeza.getWorldPosition(V3());
    const m0 = manos[0].punta || manos[1].punta;
    if(m0){ const p = cabeza.localToWorld(m0.clone()); apuntar(ojo, p.sub(ojo)); mira.visible = false; }
    else { apuntar(ojo, new THREE.Vector3(0, 0, -1).applyQuaternion(cabeza.getWorldQuaternion(new THREE.Quaternion()))); mira.visible = true; }
    /* VR sin visor (Carlos, 10 dic): una sola vista, derecho a la pantalla, sin lente */
    if(unOjo){ rend.setRenderTarget(null); rend.setViewport(0, 0, ancho, alto); rend.render(escena, ojos[0]); cuadros++; return; }
    /* dos ojos a la textura, luego la lente */
    rend.setRenderTarget(rt);
    const W = rt.width, H = rt.height;
    rend.setScissorTest(true);
    /* (Carlos, 10 dic: «sólo se ve en grande uno de los lentes, el otro se sale») three multiplica setViewport/setScissor por
       el pixelRatio también al pintar en la textura; la textura ya está en píxeles reales, así que se divide entre dpr. */
    const pw = W / 2 / dpr, ph = H / dpr;
    for(const [i, o] of ojos.entries()){ rend.setViewport(i * pw, 0, pw, ph); rend.setScissor(i * pw, 0, pw, ph); rend.render(escena, o); }
    rend.setScissorTest(false); rend.setRenderTarget(null);
    rend.setViewport(0, 0, ancho, alto);
    quad.material.uniforms.lente.value = conLente && lente;
    rend.render(escenaQuad, camQuad);
    cuadros++;
  }
  return {
    pintar, recentrar, clic, caminar, conManos,
    palanca(x, y){ palanca = { x, y }; },
    get cuadros(){ return cuadros; }, get apunta(){ return apunta; }, get manosVistas(){ return manosVistas; },
    get cabeza(){ return cabeza; }, get cuerpo(){ return cuerpo; }, get abajo(){ return abajo; },
    destruir(){ removeEventListener('deviceorientation', alOrientar); rend.dispose(); },
  };
}
