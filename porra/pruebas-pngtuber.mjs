/* El modo PNGTuber (Carlos, 17 dic): boca con el micrófono, parpadeo, rebote, pelo con física, trajes 1–9, editor que
   guarda lo que subes, exportar e importar, y que salga aunque no haya cámara. Necesita el servidor de pruebas en
   127.0.0.1:8761 (python3 -m http.server 8761 desde la raíz del repo). */
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const URL_ = 'http://127.0.0.1:8761/porra/index.html', aqui = (r) => new URL(r, import.meta.url).pathname;
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], env: { ...process.env, LANG: 'C.UTF-8' } });
let pasan = 0, fallan = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); c ? pasan++ : fallan++; };
const errores = [];
const ajustes = (extra) => ({ fuente: 'camara', ia: false, gags: false, frecuencia: 'poco', npc: 'nada', avatar: 'png', marcos: false, subs: false, v: 2, ...extra });

/* 1. en vivo, con cámara */
let ctx = await b.newContext({ viewport: { width: 1100, height: 700 }, permissions: ['camera', 'microphone'] });
let p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
await p.goto(URL_); await p.evaluate((a) => { localStorage.setItem('porra.ajustes', JSON.stringify(a)); indexedDB.deleteDatabase('porra-png'); }, ajustes()); await p.reload();
ok(await p.isVisible('#opPng') && !(await p.isVisible('#opVtuber')), 'con PNGTuber elegido sale «Editar PNGTuber» y no lo de la VTuber');
await p.click('#empezar');
await p.waitForFunction(() => window.porra.avatar?.ponerTraje && window.porra.escena.videoVivo?.videoWidth, null, { timeout: 30000 });
let r = await p.evaluate(() => ({ w: window.porra.escena.videoVivo.videoWidth, suelta: window.porra.escena.panel?.classList.contains('sinmarco'), es: window.porra.escena.videoVivo === window.porra.avatar.lienzo }));
ok(r.w === 360 && r.suelta && r.es, 'el live enseña el PNGTuber suelto, sin recuadro');
const pixeles = (sel) => p.evaluate((sel) => { const c = sel ? document.querySelector(sel) : window.porra.avatar.lienzo, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 10) n++; return n; }, sel);
ok((await pixeles()) > 20000, 'el PNGTuber sí se pinta en el live (pixeles de verdad, no un lienzo vacío)');
const pausa = (ms) => p.waitForTimeout(ms);
await p.evaluate(() => { window.porra.avatar.dbForzado = -90; }); await pausa(500);
r = await p.evaluate(() => { const a = window.porra.avatar; return { habla: a.e.habla, img: a.ultimo }; });
ok(!r.habla && /callado/.test(r.img), 'callado: boca cerrada');
const yMin = await p.evaluate(async () => { const a = window.porra.avatar; a.dbForzado = -5; let m = 0, pelo = 0; const t0 = performance.now(); while (performance.now() - t0 < 900) { m = Math.min(m, a.e.y); pelo = Math.max(pelo, Math.abs(a.estadoParte.get('ahoge')?.a || 0)); await new Promise((r) => requestAnimationFrame(r)); } return { m, habla: a.e.habla, img: a.ultimo, pelo }; });
ok(yMin.habla && /hablando/.test(yMin.img), 'al hablar abre la boca (' + yMin.img.split('/').pop() + ')');
ok(yMin.m < -8, `rebota al empezar a hablar (${yMin.m.toFixed(1)} px)`);
ok(yMin.pelo > .02, `el pelito se mece con el rebote (${yMin.pelo.toFixed(3)})`);
await p.evaluate(() => { window.porra.avatar.dbForzado = -90; });
const parp = await p.evaluate(async () => { const a = window.porra.avatar; let vio = false; const t0 = performance.now(); while (performance.now() - t0 < 7000) { if (a.e.parp && /parpadeo/.test(a.ultimo)) vio = true; await new Promise((r) => setTimeout(r, 30)); } return vio; });
ok(parp, 'parpadea solo (sin cara a la vista) y pinta la imagen de parpadeo');
await p.keyboard.press('3'); ok((await p.evaluate(() => window.porra.avatar.traje)) === 3, 'la tecla 3 cambia al traje 3');
r = await p.evaluate(async () => { const a = window.porra.avatar; a.dbForzado = -90; await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => requestAnimationFrame(r)); return a.ultimo; });
ok(/enojada/.test(r), 'la tecla 3 pone la cara enojada (' + r.split('/').pop() + ')');
await p.keyboard.press('1'); r = await p.evaluate(async () => { const a = window.porra.avatar; await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => requestAnimationFrame(r)); return a.ultimo; });
ok(!/enojada|feliz|triste|sorprendida/.test(r), 'la tecla 1 regresa a la cara normal (' + r.split('/').pop() + ')');
r = await p.evaluate(() => window.porra.avatar.particulas.length + window.porra.avatar.p.efectos.length);
ok(r >= 1, 'los cristales de la casa están puestos');
await ctx.close();

/* 2. el editor, en el teléfono */
ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['camera', 'microphone'] });
p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(e.message));
await p.goto(URL_); await p.evaluate((a) => { localStorage.setItem('porra.ajustes', JSON.stringify(a)); indexedDB.deleteDatabase('porra-png'); }, ajustes({ avatar: 'cara' })); await p.reload();
await p.click('.seg[data-aj=avatar] [data-v=png]'); await p.waitForTimeout(100);
ok(await p.isVisible('#editarPng'), 'al elegir PNGTuber aparece «Editar PNGTuber»');
await p.click('#editarPng'); await p.waitForSelector('#dPng[open] .pe-base'); await p.waitForTimeout(800);
ok((await pixeles('#dPng .pe-vista canvas')) > 20000, 'la vista previa del editor sí enseña el PNGTuber');
await p.locator('.pe-base [data-e=hablando]').click({ trial: true });
const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.pe-base [data-e=hablando]')]);
await fc.setFiles(aqui('arte/chicas/kiki-1.webp')); await p.waitForTimeout(600);
const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.click('.pe-agregar')]);
await fc2.setFiles(aqui('arte/chicas/pepper-hmm.webp')); await p.waitForTimeout(600);
await p.click('.pe-nuevos [data-t=fuego]'); await p.waitForTimeout(400);
r = await p.evaluate(() => ({ partes: document.querySelectorAll('.pe-partes .pe-fila').length, efectos: document.querySelectorAll('.pe-efectos .pe-fila').length, mini: !!document.querySelector('.pe-base [data-e=hablando] img')?.src }));
ok(r.partes === 2 && r.efectos === 2 && r.mini, `el editor agrega base, parte y efecto (${r.partes} partes, ${r.efectos} efectos)`);
/* la parte nueva queda elegida: se arrastra en la vista previa */
const caja = await p.locator('.pe-vista canvas').boundingBox();
const antes = await p.evaluate(async () => { const { leerPaquete } = await import('./motor/pngtuber.js'); await new Promise((r) => setTimeout(r, 400)); const q = await leerPaquete(); return q.partes.at(-1).x; });
await p.mouse.move(caja.x + caja.width * .5, caja.y + caja.height * .36); await p.mouse.down(); await p.mouse.move(caja.x + caja.width * .8, caja.y + caja.height * .36, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(500);
const despues = await p.evaluate(async () => { const { leerPaquete } = await import('./motor/pngtuber.js'); const q = await leerPaquete(); return q.partes.at(-1).x; });
ok(despues > antes + .1, `arrastrar en la vista previa mueve la parte (${antes} → ${despues})`);
await p.selectOption('.pe-partes .pe-fila:last-child select[data-k=anim]', 'pelo'); await p.waitForTimeout(400);
const ancho = await p.evaluate(() => { const d = document.getElementById('dPng'); return [d.scrollWidth, d.clientWidth, Math.max(...[...d.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right))]; });
ok(ancho[0] <= ancho[1] + 1 && ancho[2] <= 390, `el editor cabe en 390 sin irse de lado (${ancho.join(', ')})`);
const chicos = await p.evaluate(() => [...document.querySelectorAll('#dPng button, #dPng select')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 28).map((e) => e.textContent.trim().slice(0, 12)));
ok(!chicos.length, 'ningún botón del editor queda diminuto ' + chicos.join(','));
await p.screenshot({ path: '/tmp/claude-0/s/463374714576/scratchpad/pe-telefono.png', fullPage: false });
/* exportar e importar */
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.pe-exportar')]);
const ruta = await dl.path(), txt = fs.readFileSync(ruta, 'utf8'), j = JSON.parse(txt);
ok(j.porraPngtuber === 1 && /^data:image/.test(j.base.hablando) && /^data:image/.test(j.partes.at(-1).img) && !('_caja' in j.partes[0]), 'exportar saca un archivo con las imágenes adentro y sin basura');
await p.click('.pe-fabrica'); await p.waitForTimeout(500);
ok((await p.evaluate(() => document.querySelectorAll('.pe-partes .pe-fila').length)) === 1, '«De fábrica» regresa al PNGTuber de la casa');
const [fc3] = await Promise.all([p.waitForEvent('filechooser'), p.click('.pe-importar')]);
await fc3.setFiles(ruta); await p.waitForTimeout(900);
ok((await p.evaluate(() => document.querySelectorAll('.pe-partes .pe-fila').length)) === 2, 'importar regresa lo exportado');
await p.click('.pe-listo'); await p.waitForTimeout(400);
await p.reload(); r = await p.evaluate(async () => { const { leerPaquete } = await import('./motor/pngtuber.js'); const q = await leerPaquete(); return { partes: q?.partes?.length, base: /^idb:/.test(q?.base?.hablando || '') }; });
ok(r.partes === 2 && r.base, 'después de recargar sigue tu PNGTuber guardado en la compu');
await ctx.close();

/* 3. sin cámara (sólo micrófono): sale igual */
ctx = await b.newContext({ viewport: { width: 1100, height: 700 }, permissions: ['microphone'] });
p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(e.message));
await p.addInitScript(() => { const o = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = (c) => (c && c.video ? Promise.reject(new Error('sin cámara')) : o(c)); });
await p.goto(URL_); await p.evaluate((a) => { localStorage.setItem('porra.ajustes', JSON.stringify(a)); indexedDB.deleteDatabase('porra-png'); }, ajustes()); await p.reload();
await p.click('#empezar');
const sinCam = await p.waitForFunction(() => window.porra.avatar?.ponerTraje && window.porra.escena.videoVivo === window.porra.avatar.lienzo, null, { timeout: 30000 }).then(() => true, () => false);
ok(sinCam, 'sin cámara el PNGTuber sale igual, sólo con el micrófono');
await ctx.close();

/* 4. el link ?png abre directo en PNGTuber y arranca solo (fuente de OBS) */
ctx = await b.newContext({ viewport: { width: 1100, height: 700 }, permissions: ['microphone'] });
p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(e.message));
await p.goto(URL_); await p.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ avatar: 'cara', v: 2 })); indexedDB.deleteDatabase('porra-png'); });
await p.goto(URL_ + '?png');
const directo = await p.waitForFunction(() => window.porra?.avatar?.ponerTraje && document.getElementById('inicio').hidden, null, { timeout: 30000 }).then(() => true, () => false);
ok(directo, 'el link ?png abre directo en PNGTuber, sin tocar nada');
await ctx.close();

const reales = errores.filter((e) => !/favicon|Failed to load resource.*404|net::ERR|TensorFlow Lite|XNNPACK/.test(e));
ok(!reales.length, 'sin errores ' + reales.slice(0, 3).join(' | '));
await b.close(); console.log(`\n${pasan} pasan · ${fallan} fallan`); process.exit(fallan ? 1 : 0);
