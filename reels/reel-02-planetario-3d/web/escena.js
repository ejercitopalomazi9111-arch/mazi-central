/* La escena común del planetario: el render, la luz de estudio, el piso y el brillo. La usan la página (index.html)
   y el reel (../reel/comp.html), para que lo que se ve en el teléfono sea lo mismo que sale en el video. */
import * as THREE from 'three';
import { HDRLoader } from './vendor/loaders/HDRLoader.js';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';
import { crearPlanetario } from './mecanismo.js';

export const FONDO = '#1B120C';            // café muy oscuro (la paleta de diciembre: crema, naranja y café)

export async function crearEscena(lienzo, { ancho, alto, pr = 1, sombras = 2048, bloom = true, base } = {}){
  base = base || new URL('./tex/', import.meta.url).href;
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  r.setPixelRatio(pr); r.setSize(ancho, alto, false);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .78;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.localClippingEnabled = true;
  r.shadowMap.enabled = sombras > 0; r.shadowMap.type = THREE.PCFShadowMap;

  const s = new THREE.Scene(); s.background = new THREE.Color(FONDO);
  s.fog = new THREE.Fog(FONDO, 7, 16);
  const pm = new THREE.PMREMGenerator(r);
  const hdr = await new HDRLoader().loadAsync(base + 'estudio_cafe_1k.hdr');
  s.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose();
  s.environmentIntensity = .55;

  const cam = new THREE.PerspectiveCamera(34, ancho / alto, .05, 60);

  /* luz principal con sombra suave, un contraluz naranja y la luz cálida del Sol */
  const clave = new THREE.DirectionalLight('#FFE9C8', 1.6); clave.position.set(2.6, 4.2, 2.2);
  if(sombras){ clave.castShadow = true; clave.shadow.mapSize.set(sombras, sombras); const c = clave.shadow.camera; c.left = c.bottom = -1.8; c.right = c.top = 1.8; c.near = .5; c.far = 9; clave.shadow.bias = -.0004; clave.shadow.normalBias = .01; clave.shadow.radius = 3; }
  const contra = new THREE.DirectionalLight('#FF8A3D', 1.1); contra.position.set(-3, 2.2, -2.6);
  const relleno = new THREE.HemisphereLight('#FFF3DE', '#2A1A10', .35);
  const solLuz = new THREE.PointLight('#FFC27A', 2.2, 4, 1.6); solLuz.position.set(0, 1.61, 0);
  s.add(clave, contra, relleno, solLuz);

  /* el piso: una mesa oscura que recibe la sombra */
  const piso = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: '#22160F', roughness: .85, metalness: 0 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; s.add(piso);

  const P = await crearPlanetario(THREE, { base });
  s.add(P.grupo);

  let comp = null, bloomPass = null;
  if(bloom){
    comp = new EffectComposer(r); comp.setPixelRatio(pr); comp.setSize(ancho, alto);
    comp.addPass(new RenderPass(s, cam));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(ancho, alto), .4, .45, 1.7); comp.addPass(bloomPass);
    comp.addPass(new OutputPass());
  }
  const pintar = () => comp ? comp.render() : r.render(s, cam);
  const medida = (w, h, p = pr) => { r.setPixelRatio(p); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if(comp){ comp.setPixelRatio(p); comp.setSize(w, h); } };
  return { THREE, r, s, cam, P, pintar, medida, piso, luces: { clave, contra, relleno, solLuz }, bloomPass };
}
