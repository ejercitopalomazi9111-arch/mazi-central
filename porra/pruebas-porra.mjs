// node porra/pruebas-porra.mjs [carpeta de capturas] — prueba Porra en un Chromium de verdad con cámara y micrófono de
// mentira (la imagen de prueba del navegador): arranca, hace un clip de cada plantilla, pat y bonk, sin errores de consola.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const OUT = process.argv[2] || '/tmp'; fs.mkdirSync(OUT, { recursive: true });
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
const p = await ctx.newPage(); const errores = [];
p.on('pageerror', (e) => errores.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/wasm streaming|falling back to ArrayBuffer|TensorFlow Lite|XNNPACK/.test(m.text())) errores.push('console ' + m.text()); if (m.type() === 'warning' && /Porra/.test(m.text())) console.log('aviso', m.text()); });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
await p.goto(URL_); await p.evaluate(() => localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco' })));
await p.reload(); await p.screenshot({ path: `${OUT}/0-inicio.png` });
await p.click('#empezar'); await p.waitForTimeout(6000);
ok(await p.locator('.p-vivo').isVisible(), 'el live sale');
ok((await p.evaluate(() => window.porra.rollos.cam?.cuadros.length)) > 30, 'el rollo de la cámara se llena');
await p.waitForTimeout(2500);
for (const pl of ['reaccionan', 'edit5', 'diabolico', 'circulo', 'reaccion', 'volteos', 'cualquiera', 'replay', 'drama', 'glitch', 'silla']) {
  const r = p.evaluate((pl) => { const d = window.porra; d.ultimoClip = 0; return d.hacer({ tipo: pl === 'volteos' ? 'volteos' : 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: pl }); }, pl);
  /* fuerza la plantilla con una «IA» de mentira */
  await p.waitForTimeout(100);
  await p.waitForSelector('.p-carta', { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(3200); await p.screenshot({ path: `${OUT}/clip-${pl}.png` });
  ok(await r, 'clip ' + pl);
}
await p.evaluate(() => window.porra.escena.pat()); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/pat.png` }); await p.waitForTimeout(1800);
await p.evaluate(() => window.porra.escena.bonk()); await p.waitForTimeout(420); await p.screenshot({ path: `${OUT}/bonk.png` }); await p.waitForTimeout(1500);
ok(await p.locator('.p-msg').count() > 3, 'el chat corre');
await p.click('#bClips'); await p.waitForTimeout(800); ok(await p.locator('.clip').count() > 0, 'se guardaron clips'); await p.screenshot({ path: `${OUT}/mis-clips.png` });
ok(!errores.length, 'cero errores de consola' + (errores.length ? ': ' + errores.slice(0, 4).join(' | ') : ''));
/* el teléfono, en «Cámara completa» (just chatting): la cámara llena la pantalla y todo va encima */
{ const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['camera', 'microphone'] }); const t = await c2.newPage();
  t.on('pageerror', (e) => errores.push('tel ' + e.message));
  await t.goto(URL_); await t.evaluate(() => localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', completa: true })));
  await t.reload(); await t.click('#empezar'); await t.waitForTimeout(5000);
  const cam = await t.evaluate(() => { const r = document.querySelector('.p-cam').getBoundingClientRect(); return [r.width, r.height]; });
  ok(cam[0] >= 389 && cam[1] >= 843, 'teléfono: la cámara llena la pantalla ' + cam.join('×'));
  const r = t.evaluate(() => window.porra.hacer({ tipo: 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: 'reaccion' }));
  await t.waitForTimeout(4000); await t.screenshot({ path: `${OUT}/telefono.png` }); ok(await r, 'teléfono: sale el clip');
  ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'teléfono: nada se sale de lado'); await c2.close(); }
ok(!errores.length, 'sin errores en el teléfono' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
console.log(`${bien} bien · ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
