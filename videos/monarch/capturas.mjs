/* Tomas reales de MONARCH para el anuncio: Mazi VR en vista de un ojo (pantalla), cada escena en español e inglés.
     (servidor en :8765) node videos/monarch/capturas.mjs */
import { createRequire } from 'module'; const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765', DIR = new URL('./tomas/', import.meta.url).pathname;
const b = await chromium.launch(); const errs = [];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
for(const l of (process.env.IDIOMAS || 'es,en').split(',')){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/vr/?monarca', { waitUntil: 'networkidle' }); await p.click('#bEntrar');
  await p.evaluate(() => window.__monarca.armado); await dormir(1500);
  await p.evaluate((l) => { __vr.ponerPantalla(true); __monarca.elegirIdioma(l); }, l); await dormir(800);
  /* campo de visión más cerrado: en un video horizontal los letreros se leen (como si acercaras la cabeza) */
  await p.evaluate(() => { __vr.cabeza.fov = 52; __vr.cabeza.updateProjectionMatrix(); });
  const mirar = (yaw, pitch) => p.evaluate(([y, x]) => { __vr.cabeza.rotation.set(x, y, 0, 'YXZ'); }, [yaw, pitch]);
  const foto = async (nombre, yaw = 0, pitch = 0) => { await mirar(yaw, pitch); await dormir(700); await p.screenshot({ path: `${DIR}${l}-${nombre}.jpg`, type: 'jpeg', quality: 88 }); };
  const E = await p.evaluate(() => __monarca.ESCENAS.map((e) => e.id));
  for(let i = 0; i < E.length; i++){
    await p.evaluate((i) => __monarca.mostrar(i), i); await dormir(i === 0 ? 4500 : E[i] === 'migracion' ? 9000 : 3500);
    await p.evaluate(() => { __vr.cabeza.fov = 52; __vr.cabeza.updateProjectionMatrix(); });
    await foto(E[i], 0, -.02);
    if(E[i] === 'ciclo') for(const k of [1, 2, 3, 4]){ await dormir(4500); await foto('ciclo-' + k, 0, -.02); }
    if(E[i] === 'mariposa'){ await dormir(4000); await foto('mariposa-2', 0, -.02); }
    if(E[i] === 'final'){ /* el botón «Materias» abre la lista de lo que toca cada una */
      const ok = await p.evaluate(() => { const b = __monarca.elegibles().find((m) => /Materias|Subjects/.test(m.userData.panel?.titulo || '')); if(!b) return false; b.userData.accion(); return true; });
      if(ok){ await dormir(1500); await foto('materias', 0, -.02); }
      const ok2 = await p.evaluate(() => { const b = __monarca.elegibles().find((m) => /funciona|works/i.test(m.userData.panel?.titulo || '')); if(!b) return false; b.userData.accion(); return true; });
      if(ok2){ await dormir(1500); await foto('funciona', 0, -.02); }
    }
  }
  await p.close();
}
/* el simulador de física y el sistema solar (para Física) */
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => errs.push(e.message));
await p.goto(BASE + '/vr/?fisica', { waitUntil: 'networkidle' }); await p.click('#bEntrar'); await dormir(2500);
await p.evaluate(() => { __vr.ponerPantalla(true); __fisica.lanzar(); }); await dormir(5000);
await p.evaluate(() => { __vr.cabeza.rotation.set(-.12, -.15, 0, 'YXZ'); }); await dormir(600); await p.screenshot({ path: DIR + 'fisica-tiro.jpg', type: 'jpeg', quality: 88 });
await p.evaluate(() => { let n = 0; while(__fisica.modo !== 'solar' && n++ < 20) __fisica.botones.rModo.b.malla.userData.accion(); }); await dormir(3000);
await p.evaluate(() => { __vr.cabeza.rotation.set(-.3, -.2, 0, 'YXZ'); }); await dormir(800); await p.screenshot({ path: DIR + 'fisica-solar.jpg', type: 'jpeg', quality: 88 });
await b.close();
console.log(errs.length ? errs.slice(0, 5) : 'sin errores');
