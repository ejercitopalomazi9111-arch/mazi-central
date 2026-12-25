/* Receta del PNGTuber de fábrica: rinde la VTuber de la casa en 5 imágenes. Con el servidor de pruebas en 127.0.0.1:8761:
     node porra/arte/pngtuber/receta.mjs   (desde la raíz del repo) y luego pasa los PNG a WebP. */
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://127.0.0.1:8761/porra/index.html');
const r = await p.evaluate(async () => {
  const { VTuber } = await import('./motor/vtuber.js'); const THREE = await import('three');
  const vt = new VTuber({ ancho: 720, alto: 960, fondo: 'suelta' }); await vt.cargar();
  const est = { cara: true, gestos: { parp: 0, jaw: 0, smile: 0, cejas: 0 }, matriz: null, yaw: 0 };
  vt.seguir({ estado: est }, { espejo: false });
  vt.reloj.getDelta = () => 1 / 30; Object.defineProperty(vt.reloj, 'elapsedTime', { get: () => 0 });
  vt.proxMirada = 1e9; vt.miraOff.set(0, 0, 0);
  const hy = vt.vrm.humanoid.getRawBoneNode('head').getWorldPosition(new THREE.Vector3()).y; vt.camFija = [0, hy - .06, 2.05, 0, hy - .17, 0];
  for (const c of vt.cristales || []) c.m.visible = false;
  const dentroAhoge = (o) => { for (let x = o; x; x = x.parent) if (x === vt.ahoge) return true; return false; };
  const foto = (parp, jaw, modo, cara) => { est.gestos = { parp, jaw, smile: 0, cejas: 0 }; vt.exprExtra = cara || null;
    vt.vrm.scene.traverse((o) => { if (o.isMesh) o.visible = modo === 'ahoge' ? dentroAhoge(o) : !dentroAhoge(o); });
    for (let i = 0; i < 90; i++) vt.paso(); return vt.lienzo.toDataURL('image/png'); };
  const out = { callado: foto(0, 0), hablando: foto(0, .5), parpadeo: foto(1, 0), 'hablando-parpadeo': foto(1, .5), ahoge: foto(0, 0, 'ahoge') };
  /* las caras: traje 2 feliz, 3 enojada, 4 triste, 5 sorprendida (teclas 2 a 5 en el live) */
  out.nombres = Object.keys(vt.vrm.expressionManager?.expressionMap || {});
  const CARAS = { feliz: { happy: .85 }, enojada: { angry: 1 }, triste: { sad: 1 }, sorprendida: { surprised: 1 } };
  for (const [n, c] of Object.entries(CARAS)) { out[n + '-callado'] = foto(0, 0, null, c); out[n + '-hablando'] = foto(0, .5, null, c); out[n + '-parpadeo'] = foto(1, 0, null, c); out[n + '-hablando-parpadeo'] = foto(1, .5, null, c); }
  /* dónde nace el pelito, para que se meza desde ahí */
  const w = vt.ahoge.getWorldPosition(new THREE.Vector3()).project(vt.camara);
  out.pivote = [(w.x + 1) / 2, (1 - w.y) / 2];
  return out; });
const dir = 'porra/arte/pngtuber/mazi'; fs.mkdirSync(dir, { recursive: true });
console.log('expresiones', r.nombres.join(',')); for (const [k, v] of Object.entries(r)) if (k !== 'pivote' && k !== 'nombres') fs.writeFileSync(`${dir}/${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
console.log('pivote', r.pivote.map((x) => x.toFixed(4)).join(',')); await b.close();
