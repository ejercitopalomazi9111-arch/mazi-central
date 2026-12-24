/* ══════════════════════════════════════════════════════════════════════════
   LA PRUEBA DE LA APP · DOBLE como la usa una persona, en un teléfono de 390 × 844 (y uno de 320)
   ──────────────────────────────────────────────────────────────────────────
   La «cámara» es un video de alguien bailando que Chromium entrega como si fuera la cámara de verdad
   (--use-file-for-fake-video-capture), así que pasa por el mismo camino que el teléfono: permiso, getUserMedia,
   MediaPipe con la Content-Security-Policy puesta, avatar, vista, grabar y bajar el archivo.

     ffmpeg -ss 2 -t 8 -i 452.mp4 -vf "scale=640:360,fps=30" -pix_fmt yuv420p camara.y4m
     CAMARA=/ruta/camara.y4m node pruebas/pruebas-app.mjs
   Necesita el servidor local en la raíz del repo: python3 -m http.server 8765
   ═════════════════════════════════════════════════════════════════════════ */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/')('/opt/node-tools/node_modules/playwright');
const AQUI = path.dirname(new URL(import.meta.url).pathname), SAL = path.resolve(AQUI, '../salida/app'); fs.mkdirSync(SAL, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8765', URL_APP = `${BASE}/reels/reel-03-vr-avatar-cuerpo/app/`;
const CAMARA = process.env.CAMARA; if (!CAMARA || !fs.existsSync(CAMARA)) { console.error('Falta CAMARA=<archivo .y4m>'); process.exit(2); }
const fallas = [], ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fallas.push(m); };

const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${CAMARA}`] });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, acceptDownloads: true, permissions: ['camera'] });
const pg = await ctx.newPage();
const errores = []; pg.on('pageerror', (e) => errores.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/^INFO:|^W\d{4} /.test(m.text())) errores.push(m.text()); });
const csp = []; pg.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) csp.push(m.text()); });

/* medidas que se comprueban en cada pantalla: nada se sale de lado y ningún botón visible mide menos de 44 px */
const revisar = async (donde) => {
  const r = await pg.evaluate(() => {
    const W = innerWidth, chicos = [], fuera = [];
    for (const el of document.querySelectorAll('button, .btn, input, .av')) {
      const b = el.getBoundingClientRect(); if (!b.width || getComputedStyle(el).visibility === 'hidden' || el.type === 'file') continue;
      if (el.closest('dialog:not([open])')) continue;
      if (Math.min(b.width, b.height) < 43.5 && el.type !== 'checkbox' && el.type !== 'range') chicos.push((el.id || el.className) + ` ${b.width | 0}×${b.height | 0}`);
      if (b.left < -1 || b.right > W + 1) fuera.push(el.id || el.className);
    }
    return { ancho: document.documentElement.scrollWidth, W, chicos, fuera };
  });
  ok(r.ancho <= r.W && !r.fuera.length, `${donde}: nada se sale de lado (${r.ancho}/${r.W}${r.fuera.length ? ' · ' + r.fuera.join(', ') : ''})`);
  ok(!r.chicos.length, `${donde}: ningún botón de menos de 44 px${r.chicos.length ? ' · ' + r.chicos.join(', ') : ''}`);
};

await pg.goto(URL_APP);
ok(await pg.locator('#entrada').isVisible(), 'sale la entrada con el logo');
await pg.locator('#entrada').dispatchEvent('pointerdown');
await pg.waitForSelector('#entrada', { state: 'detached', timeout: 3000 }).then(() => ok(true, 'la entrada se salta con un toque'), () => ok(false, 'la entrada se salta con un toque'));
ok(await pg.locator('#elegir .av').count() === 3, 'hay 3 avatares para elegir');
await pg.screenshot({ path: path.join(SAL, '01-inicio.png') });
await revisar('inicio 390');
await pg.locator('#elegir .av[data-id="mazi"]').click();
ok(await pg.locator('#elegir .av[data-id="mazi"]').getAttribute('aria-checked') === 'true', 'elegir un avatar lo marca');
await pg.locator('#elegir .av[data-id="robo"]').click();

/* empezar con la cámara */
await pg.locator('#bCamara').click();
await pg.waitForFunction(() => document.querySelector('#estado')?.textContent === 'Te veo', null, { timeout: 120000 })
  .then(() => ok(true, 'con la cámara: «Te veo»'), () => ok(false, 'con la cámara: «Te veo»'));
await pg.waitForTimeout(4000);
const s1 = await pg.evaluate(() => ({ c: window.__doble.cuadros, v: window.__doble.vistos }));
ok(s1.c > 4, `procesa cuadros de la cámara (${s1.c})`);
ok(s1.v / Math.max(1, s1.c) > .8, `ve a la persona en ${(s1.v / Math.max(1, s1.c) * 100).toFixed(0)} % de los cuadros`);
/* que el lienzo no esté vacío: hay pixeles naranjas (el avatar) */
const naranja = async () => pg.evaluate(() => { const c = document.querySelector('#salida'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 16) if (d[i] > 200 && d[i + 1] > 70 && d[i + 1] < 160 && d[i + 2] < 80) n++; return n; });
ok(await naranja() > 200, 'el avatar se pinta encima de la persona');
await pg.screenshot({ path: path.join(SAL, '02-juntos.png') });
await revisar('en vivo 390');

/* vistas */
const vistas = [];
for (let i = 0; i < 4; i++) { await pg.locator('#bVista').click(); await pg.waitForTimeout(500); vistas.push(await pg.locator('#bVista small').textContent());
  await pg.screenshot({ path: path.join(SAL, `03-vista-${i}.png`) }); }
ok(vistas.join(',') === 'Lado,Avatar,Tú,Juntos', `la vista da la vuelta: ${vistas.join(' → ')}`);

/* avatares: los tres cargan y se ven */
for (const n of ['Mazi', 'Bloque', 'Robo']) {
  await pg.locator('#bAvatar').click();
  await pg.waitForFunction((n) => document.querySelector('#bAvatar small')?.textContent === n, n, { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const txt = await pg.locator('#bAvatar small').textContent();
  ok(txt === n, `cambia de avatar a ${n}`); await pg.screenshot({ path: path.join(SAL, `04-avatar-${n}.png`) });
}

/* cero parpadeo: el muelle no se vuelve a crear mientras corre */
const antes = await pg.evaluate(() => { window.__nodos = [...document.querySelectorAll('.muelle .btn')]; let m = 0;
  window.__obs = new MutationObserver((l) => { for (const r of l) if (r.type === 'childList' && r.target.closest?.('.muelle')) m++; window.__mut = m; });
  window.__obs.observe(document.querySelector('#vivo'), { childList: true, subtree: true }); window.__mut = 0; return true; });
await pg.waitForTimeout(1500);
ok(await pg.evaluate(() => window.__mut === 0 && [...document.querySelectorAll('.muelle .btn')].every((b, i) => b === window.__nodos[i])), 'el muelle no se vuelve a pintar mientras corre (0 cambios en 1.5 s)');

/* ajustes */
await pg.locator('#bAjustes').click();
await pg.waitForTimeout(400);
ok(await pg.locator('#hoja').evaluate((d) => d.open), 'se abre Ajustes');
await pg.screenshot({ path: path.join(SAL, '05-ajustes.png') });
await revisar('ajustes 390');
await pg.locator('#aWs').fill('ws://example.com:1'); await pg.locator('#aConectar').click();
ok((await pg.locator('#aWsEstado').textContent()) === 'Sólo ws://localhost', 'los sensores sólo se conectan a la compu de casa');
await pg.locator('#aWs').fill('ws://localhost:21111');
await pg.locator('#hListo').click();

/* grabar 2 s y bajar el archivo */
await pg.locator('#bGrabar').click(); await pg.waitForTimeout(2500);
const bajada = pg.waitForEvent('download', { timeout: 15000 }).catch(() => null);
await pg.locator('#bGrabar').click();
const d = await bajada;
if (d) { const f = path.join(SAL, d.suggestedFilename()); await d.saveAs(f); const kb = fs.statSync(f).size / 1024; ok(kb > 20, `grabar baja un video de verdad (${d.suggestedFilename()}, ${kb.toFixed(0)} KB)`); }
else ok(false, 'grabar baja un video');

/* teléfono chico */
await pg.setViewportSize({ width: 320, height: 640 }); await pg.waitForTimeout(600);
await revisar('en vivo 320'); await pg.screenshot({ path: path.join(SAL, '06-320.png') });
await pg.locator('#bCerrar').click();
ok(await pg.locator('#inicio').isVisible(), 'cerrar regresa al inicio');
await revisar('inicio 320'); await pg.screenshot({ path: path.join(SAL, '07-inicio-320.png') });

ok(csp.length === 0, 'la Content-Security-Policy no bloquea nada de la app' + (csp.length ? ': ' + csp[0].slice(0, 200) : ''));
ok(errores.length === 0, 'sin errores de consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await br.close();
console.log(fallas.length ? `✗ ${fallas.length} fallas` : '✓ todo bien');
process.exit(fallas.length ? 1 : 0);
