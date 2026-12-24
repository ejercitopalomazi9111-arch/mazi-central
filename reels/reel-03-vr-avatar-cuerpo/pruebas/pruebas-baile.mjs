/* ══════════════════════════════════════════════════════════════════════════
   LA PRUEBA DEL BAILE · «listo cuando se puede bailar 20 segundos sin que se descomponga»
   ──────────────────────────────────────────────────────────────────────────
   Corre la app de verdad (banco.html) sobre un video libre de alguien bailando y revisa, cuadro por cuadro:
     1. que vea a la persona casi todo el tiempo,
     2. que ningún hueso salga NaN (eso es un avatar que desaparece o explota),
     3. que ningún hueso brinque: giros de más de 50° en un solo cuadro cuentan como «tirón»,
     4. que un pie anclado no se deslice más de unos pixeles,
   y saca una hoja con un cuadro de cada 2 s para verlo con los ojos.

   Los videos de prueba son de Mixkit (licencia libre de Mixkit: uso comercial sin crédito; no se pueden
   redistribuir sueltos, por eso NO van al repo). Se bajan con:
     curl -o 452.mp4 https://assets.mixkit.co/videos/452/452-1080.mp4        (bailarina en fondo blanco, 40 s)
     curl -o 51314.mp4 https://assets.mixkit.co/videos/51314/51314-1080.mp4  (bailarina en una cancha, 22 s)
   y se parten en cuadros: ffmpeg -i 452.mp4 -vf scale=960:-2 -q:v 3 .cache/f452/%04d.jpg

     node pruebas/pruebas-baile.mjs [carpeta=.cache/f452] [segundos=20] [avatar=robo]
   Necesita el servidor local en la raíz del repo: python3 -m http.server 8765
   ═════════════════════════════════════════════════════════════════════════ */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/')('/opt/node-tools/node_modules/playwright');
const AQUI = path.dirname(new URL(import.meta.url).pathname), RAIZ = path.resolve(AQUI, '../../..');
const [carpeta = '.cache/f452', seg = '20', avatar = 'robo', desde = '1'] = process.argv.slice(2);
const dirCuadros = path.resolve(AQUI, '..', carpeta), FPS = 23.976, N = Math.round(+seg * FPS) + +desde - 1;
const BASE = process.env.BASE || 'http://localhost:8765', rel = path.relative(RAIZ, dirCuadros);
const fallas = [], ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fallas.push(m); };

const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 960, height: 540 } });
const errores = []; pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/^INFO:|^W\d{4} /.test(m.text())) errores.push(m.text()); });
await pg.goto(`${BASE}/reels/reel-03-vr-avatar-cuerpo/pruebas/banco.html?cuadros=/${rel}&n=${N}&avatar=${avatar}&desde=${desde}&modo=lado`);
await pg.waitForFunction(() => window.estado?.listo, null, { timeout: 180000 });
const hoja = [], sal = path.resolve(AQUI, '../salida/pruebas'); fs.mkdirSync(sal, { recursive: true });
const t0 = Date.now();
for (let hasta = +desde; hasta <= N; hasta += Math.round(FPS * 2)) {
  await pg.evaluate((h) => window.correr(h), hasta);
  const f = path.join(sal, `${avatar}-${String(hasta).padStart(4, '0')}.jpg`); await pg.locator('#salida').screenshot({ path: f, type: 'jpeg', quality: 80 }); hoja.push(f);
}
await pg.evaluate((h) => window.correr(h), N);
const R = await pg.evaluate(() => window.resultado());
await br.close();
const cuadros = R.pies.length;
console.log(`${cuadros} cuadros en ${((Date.now() - t0) / 1000).toFixed(0)} s · avatar ${avatar}`);
ok(errores.length === 0, 'sin errores de consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
ok(R.detectados / cuadros > .9, `ve a la persona en ${(R.detectados / cuadros * 100).toFixed(1)} % de los cuadros`);
ok(R.nan === 0, `ningún hueso NaN (${R.nan})`);
/* tirones: giros de más de 50° entre dos cuadros seguidos */
let tirones = 0, peor = ['', 0]; const p95 = [], porRol = {};
for (const [rol, gs] of Object.entries(R.giros)) { for (const g of gs) { if (g > 50) { tirones++; porRol[rol] = (porRol[rol] || 0) + 1; } if (g > peor[1]) peor = [rol, g]; }
  const s = [...gs].sort((a, b) => a - b); p95.push(`${rol} ${s[Math.floor(s.length * .95)]?.toFixed(1)}°`); }
console.log('  giro por cuadro (percentil 95):', p95.join(' · '));
ok(tirones <= 2, `tirones de más de 50° en un cuadro: ${tirones} (el peor: ${peor[0]} ${peor[1].toFixed(1)}°)` + (tirones ? ' · ' + Object.entries(porRol).map(([r, n]) => r + ' ' + n).join(', ') : ''));
/* pies: mientras un pie está anclado, cuánto se mueve en pantalla */
let desliz = 0, anclados = 0;
for (let i = 1; i < R.pies.length; i++) for (const l of ['l', 'r']) { const a = R.pies[i - 1], b = R.pies[i];
  if (a['a' + l] && b['a' + l]) { anclados++; desliz = Math.max(desliz, Math.hypot(b[l][0] - a[l][0], b[l][1] - a[l][1])); } }
ok(anclados > 0, `cuadros con un pie anclado: ${anclados}`);
ok(desliz < 6, `lo más que se desliza un pie anclado en un cuadro: ${desliz.toFixed(2)} px (lienzo de 960)`);
fs.writeFileSync(path.join(sal, `poses-${path.basename(carpeta)}.json`), JSON.stringify({ fps: FPS, desde: +desde, poses: R.poses }));
console.log('  hoja de cuadros en', path.relative(process.cwd(), sal));
console.log(fallas.length ? `✗ ${fallas.length} fallas` : '✓ el avatar aguantó el baile');
process.exit(fallas.length ? 1 : 0);
