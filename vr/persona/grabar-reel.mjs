/* GRABA MAZI VR USÁNDOSE (Carlos, 12 dic 2026: «muestra la página, cómo se ve abierto, muévete, simula las manos, que
   toquen las cosas, que jueguen con los objetos, que los avienten al aire y los cachen»).
   La persona simulada (manos-falsas.js → el rastreo de verdad de vr/manos.js) entra sin visor, mira alrededor, apunta,
   pellizca, agarra la pelota, la avienta, la sigue con la mirada y la cacha; luego toma la pistola y tira a las dianas.
   La página corre K veces más lenta y la grabación se acelera al guardar: sale fluida aunque aquí no haya tarjeta gráfica.
     node vr/persona/grabar-reel.mjs   (con el servidor del repo en :8765)  →  marca/video/rec/vr-manos/ */
import { createRequire } from 'module'; import path from 'path';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
import { grabar, lento } from '../../fadori-campana/grabar/comun.mjs';
const K = Number(process.env.LENTO || 4), BASE = process.env.BASE || 'http://localhost:8765';
const SAL = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../marca/video/rec/vr-manos');
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--force-device-scale-factor=2'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
/* sin pantalla completa: el Chromium sin pantalla la hace de 800×600 y la grabación salía recortada, sin las manos (12 dic) */
await ctx.addInitScript(() => { Element.prototype.requestFullscreen = function(){ return Promise.resolve(); }; try{ screen.orientation.lock = () => Promise.resolve(); }catch{} });
await ctx.addInitScript(() => { navigator.getGamepads = () => []; try{ localStorage.setItem('mazivr.ajustes', JSON.stringify({ fondo: 1, manos: true, arcore: false })); }catch{} });
await ctx.addInitScript({ path: new URL('./manos-falsas.js', import.meta.url).pathname });
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
const dormir = (s) => p.waitForTimeout(s * 1000 * K);

/* la cabeza y la mano (las vueltas internas usan setTimeout de la página, que ya va lento) */
async function mirarA(pt, ms = 600){
  await p.evaluate(async ([x, y, z, ms]) => { const V = __vr, T = V.THREE, o = V.cabeza.getWorldPosition(new T.Vector3()), d = new T.Vector3(x, y, z).sub(o).normalize();
    const yaw1 = Math.atan2(-d.x, -d.z) - V.rig.rotation.y, pit1 = Math.asin(d.y), yaw0 = V.sim.yaw, pit0 = V.sim.pitch, n = Math.max(1, Math.round(ms / 40));
    for(let i = 1; i <= n; i++){ const k = i / n, e = k * k * (3 - 2 * k); V.sim.yaw = yaw0 + (yaw1 - yaw0) * e; V.sim.pitch = pit0 + (pit1 - pit0) * e; await new Promise((r) => setTimeout(r, 40)); } }, [...pt, ms]);
}
const girar = (yaw, pitch, ms = 700) => p.evaluate(async ([y1, p1, ms]) => { const V = __vr, y0 = V.sim.yaw, p0 = V.sim.pitch, n = Math.round(ms / 40);
  for(let i = 1; i <= n; i++){ const k = i / n, e = k * k * (3 - 2 * k); V.sim.yaw = y0 + (y1 - y0) * e; V.sim.pitch = p0 + (p1 - p0) * e; await new Promise((r) => setTimeout(r, 40)); } }, [yaw, pitch, ms]);
/* la punta del índice va a `brazo` metros de la cabeza en dirección a `pt` (o directo a `pt` con brazo = 0) */
async function mano(pose, pt, { brazo = .42, ms = 450, palma = 'abajo', directo = false } = {}){
  await p.evaluate(async ([pose, pt, brazo, ms, palma, directo]) => { const V = __vr, T = V.THREE, o = V.cabeza.getWorldPosition(new T.Vector3());
    if(!pt){ __persona.poner('der', {}); return; }
    const fin = directo ? new T.Vector3(...pt) : o.clone().add(new T.Vector3(...pt).sub(o).normalize().multiplyScalar(brazo));
    const S = __persona.estado.der, ant = S?.punta ? new T.Vector3(...S.punta) : o.clone().add(new T.Vector3(.18, -.3, -.3).applyQuaternion(V.cabeza.getWorldQuaternion(new T.Quaternion())));
    const n = Math.max(1, Math.round(ms / 40));
    for(let i = 1; i <= n; i++){ const k = i / n, e = k * k * (3 - 2 * k); __persona.poner('der', { pose, punta: ant.clone().lerp(fin, e), hacia: pt, palma }); await new Promise((r) => setTimeout(r, 40)); }
  }, [pose, pt, brazo, ms, palma, directo]);
}
const pose = (n) => p.evaluate((n) => { const S = __persona.estado.der; if(S){ const mc = S.munecaCab; __persona.poner('der', { ...S, pose: n }); Object.assign(__persona.estado.der, { fijaMuneca: true, munecaCab: mc }); } }, n);
const donde = (t) => p.evaluate((t) => __objetos.donde(t), t);

/* ── entrar ── */
await p.goto(BASE + '/vr/', { waitUntil: 'networkidle' });
await p.click('#bPantalla').catch(() => p.click('#bEntrar'));
await p.waitForFunction(() => window.__vr?.ahora() === 'inicio', null, { timeout: 30000 });
await p.waitForFunction(() => window.__manos?.listo, null, { timeout: 120000 }).catch(() => {});
await lento(ctx, K);   /* desde aquí, todo K veces más lento (aplica a lo que se cree después; el reloj de la página ya corre) */
await p.evaluate((K) => { const pn = performance.now.bind(performance), p0 = pn(); performance.now = () => p0 + (pn() - p0) / K;
  const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((t) => cb(p0 + (t - p0) / K));
  const st = setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => st(f, (Number(ms) || 0) * K, ...a); }, K);
await p.evaluate(() => { __vr.sim.yaw = 0; __vr.sim.pitch = 0; });
const rec = await grabar(p, { escala: 2 });

/* 1 · el menú: mira alrededor, levanta la mano y apunta */
await dormir(.8);
await girar(.45, .08, 900); await dormir(.3); await girar(-.45, .05, 1200); await dormir(.3); await girar(0, 0, 800);
const pts = await p.evaluate(() => (__vr.elegiblesAhora?.() || []).slice(0, 4).map((m) => m.getWorldPosition(new __vr.THREE.Vector3()).toArray()));
for(const pt of pts.slice(0, 3)){ await mano('apunta', pt, { ms: 500 }); await dormir(.45); }
await dormir(.4);

/* 2 · Objetos: la mesa con figuras, la pistola y las dianas */
await mano('apunta', null);
await p.evaluate(() => __vr.ir('objetos')); await p.evaluate(() => __objetos.armado); await dormir(1.2);
const mesa = await donde('pelota'); await mirarA([mesa[0], mesa[1] + .1, mesa[2]], 700); await dormir(.3);

/* agarrar la pelota, aventarla para arriba, seguirla con la vista y cacharla */
for(const cosa of ['pelota', 'cristal']){
  let pt = await donde(cosa); if(!pt) continue;
  await mano('apunta', pt, { ms: 600 }); await dormir(.35);
  await pose('pellizco'); await dormir(.45);
  /* la avienta: un tirón rápido hacia arriba y adelante, y suelta arriba */
  const arriba = await p.evaluate(() => { const V = __vr, T = V.THREE; return V.cabeza.localToWorld(new T.Vector3(.05, .45, -.55)).toArray(); });
  await mano('pellizco', arriba, { directo: true, ms: 220 }); await pose('abierta'); await dormir(.1);
  /* la sigue con la cabeza mientras sube y baja; cuando baja a la altura de la mano, la cacha */
  for(let i = 0; i < 40; i++){
    pt = await donde(cosa); const v = await p.evaluate((c) => __objetos.estado().pos, cosa);
    await mirarA(pt, 120);
    const cab = await p.evaluate(() => __vr.cabeza.getWorldPosition(new __vr.THREE.Vector3()).y);
    if(i > 6 && pt[1] < cab - .05){ await mano('abierta', pt, { directo: true, ms: 120 }); await pose('pellizco'); break; }
  }
  await dormir(.6);
  /* la deja otra vez en la mesa */
  const m = await donde(cosa); await mano('pellizco', [m[0], m[1] - .15, m[2] - .1], { directo: true, ms: 500 }); await pose('abierta'); await dormir(.8);
}

/* 3 · la pistola: la toma y tira a las dianas */
const pis = await donde('pistola');
if(pis){
  await mirarA(pis, 600); await mano('apunta', pis, { ms: 600 }); await dormir(.3); await pose('pellizco'); await dormir(.5); await pose('apunta');
  const dianas = await p.evaluate(() => __objetos.dianas());
  for(const d of dianas.slice(0, 4)){ await mirarA(d, 450); await mano('apunta', d, { brazo: .45, ms: 350 }); await dormir(.2); await p.evaluate(() => __objetos.disparar()); await dormir(.45); }
}
await dormir(1);
console.log('✓ vr-manos:', await rec.parar(SAL, 60, K), 'cuadros', errores.length ? '· errores: ' + errores.slice(0, 2).join(' | ') : '');
console.log(JSON.stringify(await p.evaluate(() => __objetos.estado())));
await b.close();
