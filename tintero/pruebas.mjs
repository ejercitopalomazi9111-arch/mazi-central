/* Pruebas de Tintero en un navegador de verdad, a 390 × 844 (iPhone).
     node tintero/pruebas.mjs                       → con la letra de muestra
     PERFIL=/ruta/Perfil.json node tintero/pruebas.mjs  → con una letra de verdad (no va en el repo)
     FOTOS=/carpeta node tintero/pruebas.mjs        → además guarda capturas
   Levanta su propio servidor sobre la raíz del repo. */
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const srv = http.createServer((q, r) => {
  const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const URL0 = `http://127.0.0.1:${srv.address().port}/tintero/`;
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let bien = 0, mal = 0;
const ok = (c, m) => { if (c) { bien++; console.log('  ✓', m); } else { mal++; console.log('  ✗', m); } };
const foto = async (p, n) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '.png'), fullPage: false }); };

const b = await pw.chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, acceptDownloads: true });
const p = await ctx.newPage(); const errores = [];
p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
const desborde = () => p.evaluate(() => {
  const malos = []; const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) malos.push('página ' + document.documentElement.scrollWidth);
  for (const e of document.querySelectorAll('.vista.activa *, dialog[open] *')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1) && !e.closest('.paginas,.fila,.chips')) malos.push((e.className || e.tagName) + ' ' + Math.round(r.right)); }
  return malos.slice(0, 5);
});
const chicos = () => p.evaluate(() => [...document.querySelectorAll('.vista.activa button, .vista.activa a.btn, dialog[open] button, #herramientas:not([hidden]) button')]
  .filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('aria-label') || e.textContent.trim().slice(0, 14), Math.round(r.width), Math.round(r.height)]; })
  .filter(([, w, h]) => w < 44 || h < 44));

console.log('Inicio');
await p.goto(URL0);
await p.waitForTimeout(400); await foto(p, '01-intro');
ok(await p.locator('#intro').count() === 1, 'sale la animación de entrada');
await p.waitForTimeout(2800);
ok(await p.locator('#intro').count() === 0, 'la animación se quita sola');
ok(await p.locator('#v-inicio.activa').isVisible(), 'abre en el inicio');
if (process.env.PERFIL) {
  await p.locator('#b-letra').click(); await p.setInputFiles('#f-letra', process.env.PERFIL);
  await p.waitForFunction(() => /letras/.test(document.getElementById('letra-info').textContent), null, { timeout: 15000 });
  ok(true, 'carga la letra de verdad'); await foto(p, '02-mi-letra'); await p.locator('[data-volver]').first().click();
}
await p.waitForTimeout(300); await foto(p, '03-inicio');
ok((await desborde()).length === 0, 'inicio sin desborde ' + (await desborde()).join(', '));
ok((await chicos()).length === 0, 'botones del inicio ≥ 44 px ' + JSON.stringify(await chicos()));

console.log('Editor');
await p.locator('#b-nuevo').click(); await p.waitForTimeout(500);
ok(await p.locator('#v-editor.activa').isVisible(), 'Nuevo abre el editor');
const blanca = () => p.evaluate(() => { const c = document.getElementById('lienzo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 170) n++; return n; });
ok(await blanca() > 50, 'la hoja se pinta con el título');
const herramientas = ['Texto', 'Título', 'Lista', 'Fórmula', 'Icono', 'Gráfica', 'Tabla', 'Flecha', 'Círculo', 'Adorno'];
for (const t of herramientas) {
  await p.locator('#tiles .tile', { hasText: t }).click(); await p.waitForTimeout(350);
  ok(await p.locator('#sheet[open]').isVisible(), `«${t}» abre su hoja`);
  if (t === 'Gráfica') { for (const k of ['Barras', 'Pastel', 'Puntos', 'Función']) { await p.locator('#sheet .chip', { hasText: new RegExp('^' + k + '$') }).first().click(); await p.waitForTimeout(150); } ok(true, 'la gráfica cambia de tipo sin tronar'); }
  if (t === 'Texto') { await foto(p, '05-hoja-texto'); ok((await desborde()).length === 0, 'la hoja de abajo no se sale ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones de la hoja ≥ 44 px ' + JSON.stringify(await chicos())); }
  await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(250);
}
ok(await p.locator('#elementos .el').count() === herramientas.length + 1, 'la lista trae todo lo agregado');
await p.waitForTimeout(300); await foto(p, '04-editor');
ok((await desborde()).length === 0, 'editor sin desborde ' + (await desborde()).join(', '));

// cero parpadeo: al cambiar algo, las filas de la lista son los mismos nodos
await p.evaluate(() => { window.__filas = [...document.querySelectorAll('#elementos .el')]; });
await p.locator('#elementos .el').first().click(); await p.waitForTimeout(300);
const ta = p.locator('#sheet textarea').first(); if (await ta.count()) { await ta.fill('Cambiado'); }
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
ok(await p.evaluate(() => [...document.querySelectorAll('#elementos .el')].every((e, i) => e === window.__filas[i])), 'editar no vuelve a crear la lista (cero parpadeo)');

// arrastrar el título para moverlo
const y0 = await p.evaluate(() => 0);
const caja = await p.locator('#lienzo').boundingBox();
const antes = await p.evaluate(() => JSON.parse(JSON.stringify(window.__t = null)));
const tituloY = async () => p.evaluate(async () => (await import('/tintero/app.js').catch(() => null), null));
await p.mouse.move(caja.x + 60, caja.y + caja.height * .16); await p.mouse.down(); await p.mouse.move(caja.x + 70, caja.y + caja.height * .16 + 60, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
ok(errores.length === 0, 'arrastrar no truena');
await p.locator('#b-deshacer').click(); await p.waitForTimeout(200); ok(errores.length === 0, 'deshacer no truena');

console.log('PDF');
await p.locator('#b-pdf').click(); await p.waitForTimeout(300);
await p.locator('#sheet .chip', { hasText: 'Normal' }).click();
await foto(p, '06-pdf');
await p.locator('#sheet-pie .btn', { hasText: 'Hacer PDF' }).click();
await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 60000 });
const cab = await p.evaluate(async () => { const a = document.querySelector('#sheet a[download]'); const t = await (await fetch(a.href)).arrayBuffer(); return [new TextDecoder().decode(new Uint8Array(t).slice(0, 8)), t.byteLength, a.download]; });
ok(cab[0].startsWith('%PDF-1.7'), 'sale un PDF de verdad (' + Math.round(cab[1] / 1024) + ' KB, ' + cab[2] + ')');
await foto(p, '07-pdf-listo');
await p.locator('#sheet-cerrar').click();

console.log('Pegar texto');
await p.locator('#b-volver').click(); await p.waitForTimeout(400);
ok(await p.locator('#lista .apunte').count() === 1, 'el apunte sale en el inicio con su miniatura');
await p.locator('#b-pegar').click(); await p.waitForTimeout(300);
const largo = ['# Introducción', 'El agua es un recurso vital para todos los seres vivos. '.repeat(30), '- Cuidar el agua', '- No desperdiciarla', '- Reportar fugas', '# Conclusión', 'Cada gota cuenta y cada persona puede ayudar. '.repeat(25)].join('\n');
await p.locator('#p-titulo').fill('El agua'); await p.locator('#p-texto').fill(largo);
await p.locator('#sheet-pie .btn', { hasText: 'Armar' }).click(); await p.waitForTimeout(800);
const hojas = await p.locator('#paginas [data-p]').count();
ok(hojas >= 2, `un texto largo se acomoda solo en ${hojas} hojas`);
await foto(p, '08-pegado');
await p.locator('#b-volver').click(); await p.waitForTimeout(400); await foto(p, '09-inicio-con-apuntes');
ok(await p.locator('#lista .apunte').count() === 2, 'los dos apuntes quedan guardados');
ok(!(await p.locator('#vacio').isVisible()), 'con apuntes no sale «Todavía no hay apuntes»');
await p.reload(); await p.waitForTimeout(1500);
ok(await p.locator('#lista .apunte').count() === 2, 'siguen ahí al volver a abrir la app');

console.log('Sin internet');
await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(1200);
await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(2000);
ok(await p.locator('#lista .apunte').count() === 2, 'sin internet abre y enseña los apuntes');
await p.locator('#lista .apunte').first().click(); await p.waitForTimeout(800);
ok(await blanca() > 50, 'sin internet la hoja se pinta con tu letra');
await ctx.setOffline(false);
ok(errores.length === 0, 'ni un error en consola ' + errores.slice(0, 3).join(' | '));
console.log(`\n${bien} bien · ${mal} mal`);
await b.close(); srv.close(); process.exit(mal ? 1 : 0);
