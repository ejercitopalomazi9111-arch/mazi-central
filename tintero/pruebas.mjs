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
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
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
if (process.env.VER404) p.on('response', (r) => r.status() >= 400 && console.log('    404:', r.url()));
p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/^INFO: /.test(m.text()) && errores.push(m.text()));   // MediaPipe avisa «INFO: …» por console.error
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
  await p.locator('#tiles .tile', { hasText: new RegExp('^' + t + '$') }).click(); await p.waitForTimeout(350);
  ok(await p.locator('#sheet[open]').isVisible(), `«${t}» abre su hoja`);
  if (t === 'Gráfica') { for (const k of ['Barras', 'Pastel', 'Puntos', 'Función']) { await p.locator('#sheet .chip', { hasText: new RegExp('^' + k + '$') }).first().click(); await p.waitForTimeout(150); } ok(true, 'la gráfica cambia de tipo sin tronar'); }
  if (t === 'Texto') { await foto(p, '05-hoja-texto'); ok((await desborde()).length === 0, 'la hoja de abajo no se sale ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones de la hoja ≥ 44 px ' + JSON.stringify(await chicos())); }
  await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(250);
}
ok(await p.locator('#elementos .el').count() === herramientas.length + 1, 'la lista trae todo lo agregado');
await p.waitForTimeout(300); await foto(p, '04-editor');
ok((await desborde()).length === 0, 'editor sin desborde ' + (await desborde()).join(', '));

console.log('Imágenes');
const rojos = () => p.evaluate(() => { const c = document.getElementById('lienzo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 90 && d[i + 2] < 90) n++; return n; });
const nImgs = () => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('tintero'); r.onsuccess = () => { const q = r.result.transaction('imagenes').objectStore('imagenes').count(); q.onsuccess = () => { ok(q.result); r.result.close(); }; }; }));
const png = Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#EDE6D8'; x.fillRect(0, 0, 400, 300); x.fillStyle = '#D21E1E'; x.beginPath(); x.arc(200, 150, 90, 0, 7); x.fill(); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
const sinFoto = await rojos();
const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('#tiles .tile', { hasText: /^Imagen$/ }).click()]);
await fc.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png });
await p.waitForSelector('#sheet[open]'); await p.waitForTimeout(500);
ok(await p.locator('#sheet-titulo').textContent() === 'Imagen', 'Imagen pide una foto y abre su hoja');
ok(await rojos() > sinFoto + 800, `la foto sale en la hoja (${sinFoto} → ${await rojos()} pixeles rojos)`);
ok(await nImgs() === 1, 'la foto se guarda en el teléfono');
for (const b of ['Quitar fondo', 'Fondo', 'Color', 'Otra foto', 'Original']) ok(await p.locator('#sheet .acciones-img .btn', { hasText: new RegExp('^' + b + '$') }).count() === 1, `trae «${b}»`);
await foto(p, '05b-imagen'); ok((await desborde()).length === 0, 'la hoja de imagen no se sale ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones de imagen ≥ 44 px ' + JSON.stringify(await chicos()));
for (const e of ['Sticker', 'Pegada', 'Normal']) { await p.locator('#sheet .chip', { hasText: new RegExp('^' + e + '$') }).click(); await p.waitForTimeout(250); }
ok(errores.length === 0, 'los estilos (sticker, pegada) se pintan sin tronar ' + errores.slice(0, 2).join(' | '));
await p.locator('#sheet .chip', { hasText: /^Sticker$/ }).click(); await p.waitForTimeout(300);
ok(await p.locator('#sheet .campo', { hasText: 'Sombra' }).locator('.chip[aria-pressed="true"]').textContent() === 'Sí', 'el sticker trae sombra de fábrica');
const gris = () => p.evaluate(() => { const c = document.getElementById('lienzo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r < 235 && r > 120 && Math.abs(r - g) < 14 && b >= r - 4 && b - r < 30) n++; } return n; });
const conS = await gris();
await p.locator('#sheet .campo', { hasText: 'Sombra' }).locator('.chip', { hasText: /^No$/ }).click(); await p.waitForTimeout(400);
const sinS = await gris();
ok(sinS < conS, `«Sombra: No» la quita (${conS} → ${sinS} pixeles de sombra)`);
await p.locator('#sheet .chip', { hasText: /^Normal$/ }).click(); await p.waitForTimeout(250);
await p.locator('#sheet .acciones-img .btn', { hasText: 'Quitar fondo' }).click();
await p.waitForSelector('dialog.rc[open]', { timeout: 15000 }); await p.waitForTimeout(2500);
await foto(p, '05c-quitar-fondo');
await p.locator('dialog.rc [data-listo]').click();
await p.waitForFunction(() => !document.querySelector('dialog.rc'), null, { timeout: 30000 });
await p.waitForTimeout(400);
ok(await nImgs() === 2, 'quitar el fondo guarda una foto nueva (la de antes se queda para deshacer)');
ok(await p.locator('#sheet .chip[aria-pressed="true"]', { hasText: /^Sticker$/ }).count() === 1, 'con el fondo quitado se pone de sticker');
await p.locator('#sheet .acciones-img .btn', { hasText: /^Fondo$/ }).click();
await p.waitForSelector('dialog.rc[open]', { timeout: 15000 }); await p.waitForTimeout(800);
ok(await p.locator('dialog.rc [data-modo="fondo"][aria-pressed="true"]').count() === 1, '«Fondo» abre directo en cambiar el fondo');
await p.locator('dialog.rc button', { hasText: 'Cancelar' }).click(); await p.waitForTimeout(400);
ok(await nImgs() === 2, 'cancelar no cambia nada');
await p.locator('#sheet .acciones-img .btn', { hasText: /^Color$/ }).click();
await p.waitForSelector('dialog.externo[open]', { timeout: 10000 });
await p.waitForFunction(() => !document.querySelector('dialog.externo .externo-barra .btn:last-child').disabled, null, { timeout: 30000 });
const fr = p.frameLocator('dialog.externo iframe');
ok(await fr.locator('#editor').isVisible() && !(await fr.locator('h1').isVisible()), 'Color abre Cambiar color dentro de Tintero, ya con la foto');
const cajaF = await fr.locator('#vista').boundingBox(); await p.mouse.click(cajaF.x + cajaF.width / 2, cajaF.y + cajaF.height / 2); await p.waitForTimeout(600);
await foto(p, '05d-color'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Cambiar color no se sale de lado');
await p.locator('dialog.externo .externo-barra .btn', { hasText: 'Listo' }).click();
await p.waitForFunction(() => !document.querySelector('dialog.externo'), null, { timeout: 30000 }); await p.waitForTimeout(400);
ok(await nImgs() === 3, 'el color cambiado se guarda como foto nueva');
const conColor = await rojos();
ok(conColor < sinFoto + 200, `el rojo cambió de color en la hoja (${conColor} pixeles rojos)`);
await p.locator('#sheet .acciones-img .btn', { hasText: 'Original' }).click(); await p.waitForTimeout(800);
ok(await rojos() > conColor + 800, '«Original» regresa la foto como se pegó');
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
ok(errores.length === 0, 'imágenes sin un error en consola ' + errores.slice(0, 3).join(' | '));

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
await p.reload(); await p.waitForTimeout(1800);
if (!(await p.locator('#v-editor.activa').isVisible())) { await p.locator('#lista .apunte').first().click(); await p.waitForTimeout(1200); }
ok(await rojos() > 800, 'la foto sigue en la hoja al volver a abrir la app');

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

console.log('Papel y tamaño de hoja');
await p.locator('#lista .apunte', { hasText: 'El agua' }).click(); await p.waitForTimeout(1000);
const firma = () => p.evaluate(() => { const c = document.getElementById('lienzo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return h; });
const cuenta = (rgb, tol = 22) => p.evaluate(([c, t]) => { const L = document.getElementById('lienzo'), d = L.getContext('2d').getImageData(0, 0, L.width, L.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) < t && Math.abs(d[i + 1] - c[1]) < t && Math.abs(d[i + 2] - c[2]) < t) n++; return n; }, [rgb, tol]);
const tamLienzo = () => p.evaluate(() => [document.getElementById('lienzo').width, document.getElementById('lienzo').height]);
const tile = (t) => p.locator('#tiles .tile', { hasText: t });
await tile('Papel').click(); await p.waitForTimeout(300);
ok(await p.locator('#sheet[open]').isVisible(), 'Papel abre su hoja');
await foto(p, '08b-papel'); ok((await desborde()).length === 0, 'la hoja de Papel sin desborde ' + (await desborde()).join(', '));
ok((await chicos()).length === 0, 'botones de Papel ≥ 44 px ' + JSON.stringify(await chicos()));
const firmas = new Set([await firma()]);
for (const t of ['Raya', 'Puntos', 'Profesional', 'Carpeta', 'Liso']) {
  await p.locator('#sheet .chip', { hasText: new RegExp('^' + t + '$') }).click(); await p.waitForTimeout(500);
  firmas.add(await firma());
  if (t === 'Raya') { const az = await cuenta([150, 160, 230], 30), ro = await cuenta([240, 120, 120], 30); ok(az > 500 && ro > 50, `Raya: renglones azules y margen rojo (${az}, ${ro})`); }
  if (t === 'Carpeta') await foto(p, '08c-carpeta');
}
ok(firmas.size === 6, `los seis papeles se ven distintos (${firmas.size})`);
await p.locator('#sheet .chip', { hasText: /^Raya$/ }).click(); await p.waitForTimeout(400);
const ys = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('tintero'); r.onsuccess = () => { const q = r.result.transaction('apuntes').objectStore('apuntes').getAll(); q.onsuccess = () => ok(q.result.find((a) => a.titulo === 'El agua').paginas.flatMap((pg) => pg.bloques.map((b) => b.y))); }; }));
ok(ys.length > 3 && ys.every((y) => Math.abs(y / 2 - Math.round(y / 2)) < .01), 'en papel de raya cada bloque se asienta en una raya ' + ys.slice(0, 6).join(','));
await p.locator('#sheet .chip', { hasText: 'Marfil' }).click(); await p.waitForTimeout(400);
ok(await p.evaluate(() => [...document.getElementById('lienzo').getContext('2d').getImageData(3, 3, 1, 1).data].slice(0, 3).join()) === '250,245,230', 'papel marfil');
const [w0, h0] = await tamLienzo();
await p.locator('#sheet .chip', { hasText: /^A4$/ }).click(); await p.waitForTimeout(300);
await p.locator('#sheet .chip', { hasText: 'Horizontal' }).click(); await p.waitForTimeout(800);
const [w1, h1] = await tamLienzo();
ok(h0 > w0 && w1 > h1, `horizontal acuesta la hoja (${w0}×${h0} → ${w1}×${h1})`);
ok(await p.locator('#sheet .chip[aria-pressed="true"]', { hasText: 'Toda' }).count() === 1, 'horizontal llena toda la hoja de cuadros');
ok((await desborde()).length === 0, 'con A4 horizontal sin desborde ' + (await desborde()).join(', '));
await foto(p, '08d-horizontal');
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
await p.locator('#b-pdf').click(); await p.waitForTimeout(300);
await p.locator('#sheet .chip', { hasText: 'Normal' }).click();
await p.locator('#sheet-pie .btn', { hasText: 'Hacer PDF' }).click();
await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 60000 });
const mediaBox = await p.evaluate(async () => { const a = document.querySelector('#sheet a[download]'); const t = new TextDecoder('latin1').decode(await (await fetch(a.href)).arrayBuffer()); return (t.match(/\/MediaBox\s*\[([^\]]+)\]/) || [])[1]; });
ok(/841\.89\s+595\.28/.test(mediaBox || ''), 'el PDF sale en A4 horizontal (' + mediaBox + ')');
await p.locator('#sheet-cerrar').click(); await p.waitForTimeout(300);
await tile('Papel').click(); await p.waitForTimeout(300);
await p.locator('#sheet .chip', { hasText: /^Vertical$/ }).click(); await p.waitForTimeout(250);
await p.locator('#sheet .chip', { hasText: /^Libreta$/ }).nth(1).click(); await p.waitForTimeout(250);
await p.locator('#sheet .chip', { hasText: /^Blanco$/ }).click(); await p.waitForTimeout(250);
await p.locator('#sheet .chip', { hasText: /^Carta$/ }).click(); await p.waitForTimeout(250);
await p.locator('#sheet .chip', { hasText: /^Cuadro$/ }).click(); await p.waitForTimeout(400);
const [w2, h2] = await tamLienzo(); ok(w2 === w0 && h2 === h0, `de vuelta a carta vertical queda igual que antes (${w2}×${h2})`);
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);

console.log('Perfiles, versiones, hojas y rehacer');
const leeApunte = () => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('tintero'); r.onsuccess = () => { const q = r.result.transaction('apuntes').objectStore('apuntes').getAll(); q.onsuccess = () => ok(q.result.find((a) => a.titulo === 'El agua')); }; }));
ok((await chicos()).length === 0, 'botones de la barra ≥ 44 px ' + JSON.stringify(await chicos()));
ok((await desborde()).length === 0, 'la barra con Rehacer no se sale ' + (await desborde()).join(', '));
await tile('Estilo').click(); await p.waitForTimeout(300);
const nPerfiles = await p.locator('#sheet .campo').first().locator('.chip').count();
ok(nPerfiles === 5, `salen los cinco perfiles (${nPerfiles})`);
const f0 = await firma(); const vistos = new Set([f0]);
for (const t of ['Estudio', 'Técnico', 'Mínimo', 'Personal']) { await p.locator('#sheet .chip', { hasText: new RegExp('^' + t + '$') }).click(); await p.waitForTimeout(700); vistos.add(await firma()); }
ok(vistos.size === 5, `cada perfil cambia la hoja (${vistos.size} distintas)`);
await p.waitForTimeout(500); let ap = await leeApunte();
ok(ap.perfil === 'personal' && ap.papel === 'profesional' && ap.pen.tipo === 'bolita', 'el perfil Personal pone su papel y su pluma');
await foto(p, '08e-estilo-perfiles');
ok((await desborde()).length === 0, 'Estilo con perfiles sin desborde ' + (await desborde()).join(', '));
ok((await chicos()).length === 0, 'botones de Estilo ≥ 44 px ' + JSON.stringify(await chicos()));
await p.locator('#perfil-nombre').fill('Mis apuntes'); await p.locator('#sheet .guardar-perfil .btn').click(); await p.waitForTimeout(500);
ok(await p.locator('#sheet .chip', { hasText: 'Mis apuntes' }).count() === 1, 'guardar crea un perfil propio');
const fP = await firma();
await p.locator('#sheet .btn', { hasText: /^Otra$/ }).click(); await p.waitForTimeout(700);
const fV = await firma(); ok(fV !== fP, '«Otra» saca otra versión de la letra');
ap = await leeApunte(); const sem = ap.semilla;
await p.locator('#sheet .btn', { hasText: /^Primera$/ }).click(); await p.waitForTimeout(700);
ok(await firma() === fP, '«Primera» regresa a la versión de antes, idéntica');
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
await p.locator('#b-deshacer').click(); await p.waitForTimeout(700);
ok(await firma() === fV, `deshacer regresa la otra versión (semilla ${sem})`);
await p.locator('#b-rehacer').click(); await p.waitForTimeout(700);
ok(await firma() === fP, 'rehacer la vuelve a quitar');
await p.reload(); await p.waitForTimeout(1500);
if (!(await p.locator('#v-editor.activa').isVisible())) { await p.locator('#lista .apunte', { hasText: 'El agua' }).click(); await p.waitForTimeout(1000); }
await tile('Estilo').click(); await p.waitForTimeout(300);
ok(await p.locator('#sheet .chip', { hasText: 'Mis apuntes' }).count() === 1, 'el perfil propio sigue al volver a abrir la app');
await p.locator('#sheet .chip', { hasText: /^Clásico$/ }).click(); await p.waitForTimeout(500);
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
const nH = await p.locator('#paginas [data-p]').count();
await p.locator('#paginas [data-p]').nth(0).click(); await p.waitForTimeout(400);
if (!(await p.locator('#sheet[open]').count())) { await p.locator('#paginas [data-p]').nth(0).click(); await p.waitForTimeout(300); }
ok(await p.locator('#sheet-titulo').textContent() === 'Hoja 1', 'tocar la hoja elegida abre lo que se le hace');
ok((await chicos()).length === 0, 'botones de la hoja ≥ 44 px ' + JSON.stringify(await chicos()));
const hoja1 = JSON.stringify((await leeApunte()).paginas[0].bloques);
const pg = async (k) => { await p.waitForTimeout(500); return JSON.stringify((await leeApunte()).paginas[k].bloques); };
await p.locator('#sheet .btn', { hasText: 'Duplicar' }).click(); await p.waitForTimeout(700);
ok(await p.locator('#paginas [data-p]').count() === nH + 1 && await pg(1) === hoja1, 'Duplicar agrega una copia idéntica después');
await p.locator('#paginas [data-p]').nth(1).click(); await p.waitForTimeout(300);
await p.locator('#sheet .btn', { hasText: 'Borrar' }).click(); await p.waitForTimeout(200);
ok(await p.locator('#paginas [data-p]').count() === nH + 1, 'Borrar pide un segundo toque');
await p.locator('#sheet .btn', { hasText: '¿Seguro?' }).click(); await p.waitForTimeout(600);
ok(await p.locator('#paginas [data-p]').count() === nH, 'con el segundo toque se borra');
await p.locator('#paginas [data-p]').nth(0).click(); await p.waitForTimeout(400);
await p.locator('#paginas [data-p]').nth(0).click(); await p.waitForTimeout(300);
await p.locator('#sheet .btn', { hasText: 'Después' }).click(); await p.waitForTimeout(700);
ok(await p.locator('#paginas [data-p][aria-pressed="true"]').textContent() === '2' && await pg(1) === hoja1, 'Después la mueve al segundo lugar');
await p.locator('#b-deshacer').click(); await p.waitForTimeout(700);
ok(await pg(0) === hoja1, 'deshacer la regresa a su lugar');

console.log('Mapa conceptual y PDF con texto');
const fMapa0 = await firma();
await tile('Mapa').click(); await p.waitForTimeout(700);
ok(await p.locator('#sheet-titulo').textContent() === 'Mapa', 'Mapa abre su hoja');
const fMapa1 = await firma(); ok(fMapa1 !== fMapa0, 'el mapa se dibuja en la hoja');
await p.locator('#sheet .campo', { hasText: 'Tema' }).locator('input').fill('El agua');
await p.locator('#sheet .campo', { hasText: 'Ideas' }).locator('textarea').fill('Ríos\nLagos\nMares\nLluvia\nHielo');
await p.waitForTimeout(700); ok(await firma() !== fMapa1, 'cambiar el tema y las ideas redibuja el mapa');
await foto(p, '08f-mapa'); ok((await desborde()).length === 0, 'la hoja del mapa sin desborde ' + (await desborde()).join(', '));
ok((await chicos()).length === 0, 'botones del mapa ≥ 44 px ' + JSON.stringify(await chicos()));
await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
ok(await p.locator('#elementos', { hasText: 'El agua · 5 ideas' }).count() === 1, 'el mapa sale en «En esta hoja»');
await p.evaluate(() => { const c = document.getElementById('lienzo'); window.__mapa = c.toDataURL(); });
await p.locator('#b-pdf').click(); await p.waitForTimeout(300);
await p.locator('#sheet-pie .btn', { hasText: 'Hacer PDF' }).click();
await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 60000 });
const textoPdf = await p.evaluate(async () => {
  if (!window.pdfjsLib) await new Promise((ok) => { const s = document.createElement('script'); s.src = '../caligrafia/vendor/pdf.min.js'; s.onload = ok; document.head.append(s); });
  pdfjsLib.GlobalWorkerOptions.workerSrc = '../caligrafia/vendor/pdf.worker.min.js';
  const a = document.querySelector('#sheet a[download]'), buf = await (await fetch(a.href)).arrayBuffer();
  window.__pdfAgua = new Uint8Array(buf.slice(0));
  const d = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise; let t = '';
  for (let k = 1; k <= d.numPages; k++) t += (await (await d.getPage(k)).getTextContent()).items.map((i) => i.str).join(' ') + '\n';
  return t;
});
ok(/agua/i.test(textoPdf) && /Ríos/.test(textoPdf) && /es un recurso vital para/.test(textoPdf), 'el PDF trae el texto escondido: se puede buscar y copiar (' + textoPdf.replace(/\s+/g, ' ').slice(0, 60) + '…)');
await p.locator('#sheet-cerrar').click(); await p.waitForTimeout(300);

console.log('Papel vectorial');
await p.locator('#b-pdf').click(); await p.waitForTimeout(300);
await p.locator('#sheet .interruptor', { hasText: 'Papel vectorial' }).locator('input').check();
await p.locator('#sheet-pie .btn', { hasText: 'Hacer PDF' }).click();
await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 60000 });
const vec = await p.evaluate(async () => {
  const a = document.querySelector('#sheet a[download]'), buf = new Uint8Array(await (await fetch(a.href)).arrayBuffer());
  const txt = new TextDecoder('latin1').decode(buf);
  /* el contenido de la página va comprimido: se infla aquí para ver los trazos del papel */
  const m = /\/Filter \/FlateDecode >>\nstream\n/.exec(txt), ini = m.index + m[0].length, fin = txt.indexOf('\nendstream', ini);
  const plano = await new Response(new Blob([buf.slice(ini, fin)]).stream().pipeThrough(new DecompressionStream('deflate'))).text();
  const d = await pdfjsLib.getDocument({ data: buf }).promise, pag = await d.getPage(1), v = pag.getViewport({ scale: 1.5 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
  await pag.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let tinta = 0, papel = 0;
  for (let i = 0; i < px.length; i += 4) { const mn = Math.min(px[i], px[i + 1], px[i + 2]), mx = Math.max(px[i], px[i + 1], px[i + 2]); if (mn < 120) tinta++; else if (mn < 245 && mx - mn > 12) papel++; }
  return { multiplica: /\/BM \/Multiply/.test(txt), smask: /\/SMask/.test(txt), trazos: (plano.match(/ S\b/g) || []).length, tinta, papel, kb: Math.round(buf.length / 1024) };
});
ok(vec.multiplica && !vec.smask, 'el PDF vectorial multiplica la tinta sobre el papel y no lleva /SMask');
ok(vec.trazos > 0, `el papel va en trazos del PDF (${vec.trazos} trazos, ${vec.kb} KB)`);
ok(vec.tinta > 2000 && vec.papel > 2000, `al abrirlo se ven la tinta y la cuadrícula (${vec.tinta} px de tinta, ${vec.papel} de papel)`);
await p.locator('#sheet .interruptor', { hasText: 'Papel vectorial' }).locator('input').uncheck();
await p.locator('#sheet-cerrar').click(); await p.waitForTimeout(300);

console.log('Mesa');
await p.locator('#b-mesa').click();
await p.waitForFunction(() => { const c = document.querySelector('.mesa-foto'); return c && c.width > 100; }, null, { timeout: 30000 }); await p.waitForTimeout(400);
const firmaMesa = () => p.evaluate(() => { const c = document.querySelector('.mesa-foto'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, claro = 0; for (let i = 0; i < d.length; i += 4 * 97) { h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) | 0; if (d[i] > 225 && d[i + 1] > 220) claro++; } return [h, claro]; });
const [m0, claro0] = await firmaMesa();
ok(claro0 > 200, 'la Mesa pinta la hoja sobre la mesa (' + claro0 + ' puntos de papel)');
await foto(p, '09a-mesa'); ok((await desborde()).length === 0, 'la Mesa sin desborde ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones de la Mesa ≥ 44 px ' + JSON.stringify(await chicos()));
await p.evaluate(() => { window.__mesa = document.querySelector('.mesa-foto'); window.__chipsMesa = [...document.querySelectorAll('#sheet .chip')]; });
const vistasMesa = new Set([m0]);
for (const v of ['Abierto', 'Pila', 'Todas', 'Hoja']) { await p.locator('#sheet .chip', { hasText: v }).click(); await p.waitForTimeout(900); vistasMesa.add((await firmaMesa())[0]); if (v !== 'Hoja') await foto(p, '09-mesa-' + v.toLowerCase()); }
ok(vistasMesa.size === 4, 'cada vista (hoja, abierto, pila, todas) se ve distinta');
for (const v of ['Mármol', 'Tela', 'Concreto', 'Madera']) { await p.locator('#sheet .chip', { hasText: v }).click(); await p.waitForTimeout(700); vistasMesa.add((await firmaMesa())[0]); }
ok(vistasMesa.size === 7, 'cada mesa (madera, mármol, tela, concreto) se ve distinta');
const s0 = (await firmaMesa())[0]; await p.locator('#sheet .interruptor', { hasText: 'Sombra' }).locator('input').uncheck(); await p.waitForTimeout(700);
ok((await firmaMesa())[0] !== s0, 'quitar la sombra cambia la foto'); await p.locator('#sheet .interruptor', { hasText: 'Sombra' }).locator('input').check(); await p.waitForTimeout(500);
await p.locator('#sheet input[type=range]').fill('0'); await p.waitForTimeout(700);
ok((await firmaMesa())[0] !== s0, 'el ángulo cambia la perspectiva');
ok(await p.evaluate(() => document.querySelector('.mesa-foto') === window.__mesa && [...document.querySelectorAll('#sheet .chip')].every((e, i) => e === window.__chipsMesa[i])), 'cambiar la vista no vuelve a crear la foto ni los botones (cero parpadeo)');
await p.locator('#sheet-pie .btn', { hasText: 'Guardar foto' }).click();
await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 60000 });
const fotoMesa = await p.evaluate(async () => { const a = document.querySelector('#sheet a[download]'), b = await (await fetch(a.href)).blob(), i = await createImageBitmap(b); return [a.download, i.width, i.height, b.type]; });
ok(fotoMesa[1] === 1600 && fotoMesa[2] === 2000 && fotoMesa[3] === 'image/jpeg' && /mesa\.jpg$/.test(fotoMesa[0]), 'Guardar foto da un JPEG de 1600 × 2000 (' + fotoMesa.join(' · ') + ')');
await foto(p, '09-mesa-foto');
await p.locator('#sheet-cerrar').click(); await p.waitForTimeout(300);
await p.locator('#b-volver').click(); await p.waitForTimeout(400);

console.log('Importar archivos y títulos sin quedarse solos');
const dirT = fs.mkdtempSync('/tmp/tintero-'), docx = path.join(dirT, 'Fotosíntesis.docx'), txt = path.join(dirT, 'Notas.txt'), pdfA = path.join(dirT, 'El agua.pdf');
{ /* un .docx mínimo hecho aquí: zip con word/document.xml comprimido */
  const zlib = await import('zlib');
  const W = (t, st, num) => `<w:p>${st || num ? `<w:pPr>${st ? `<w:pStyle w:val="${st}"/>` : ''}${num ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}</w:pPr>` : ''}<w:r><w:t>${t}</w:t></w:r></w:p>`;
  const xml = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${W('La fotosíntesis', 'Heading1')}${W('Las plantas convierten la luz del sol en energía química.')}${W('Fases', 'Heading2')}${W('Fase luminosa', '', 1)}${W('Fase oscura', '', 1)}</w:body></w:document>`);
  const comp = zlib.deflateRawSync(xml), nom = Buffer.from('word/document.xml'), crc = zlib.crc32 ? zlib.crc32(xml) : 0;
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(xml.length, 22); lh.writeUInt16LE(nom.length, 26);
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(xml.length, 24); ch.writeUInt16LE(nom.length, 28); ch.writeUInt32LE(0, 42);
  const cd = Buffer.concat([ch, nom]), ini = 30 + nom.length + comp.length;
  const fin = Buffer.alloc(22); fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(1, 8); fin.writeUInt16LE(1, 10); fin.writeUInt32LE(cd.length, 12); fin.writeUInt32LE(ini, 16);
  fs.writeFileSync(docx, Buffer.concat([lh, nom, comp, cd, fin]));
}
fs.writeFileSync(txt, 'Repaso\n- uno\n- dos');
fs.writeFileSync(pdfA, Buffer.from(await p.evaluate(() => [...window.__pdfAgua])));
const importa = async (ruta) => {
  await p.locator('#b-pegar').click(); await p.waitForTimeout(300);
  await p.locator('#sheet input[type=file]').setInputFiles(ruta);
  await p.waitForFunction(() => document.getElementById('p-texto').value.length > 3 || /No se pudo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 20000 });
  const r = await p.evaluate(() => [document.getElementById('p-titulo').value, document.getElementById('p-texto').value]);
  return r;
};
let [tiD, txD] = await importa(docx);
ok(tiD === 'Fotosíntesis' && /^# La fotosíntesis/m.test(txD) && /^## Fases/m.test(txD) && /^- Fase luminosa/m.test(txD), 'un .docx entra con sus títulos y su lista ' + JSON.stringify(txD.slice(0, 80)));
ok((await desborde()).length === 0 && (await chicos()).length === 0, 'Pegar con «Archivo» sin desborde y botones ≥ 44 px');
await p.locator('#sheet-cerrar').click(); await p.waitForTimeout(300);
const [, txT] = await importa(txt); ok(/- dos/.test(txT), 'un .txt entra tal cual');
await p.locator('#sheet-cerrar').click(); await p.waitForTimeout(300);
const [, txP] = await importa(pdfA); ok(/recurso vital/.test(txP), 'un PDF entra con su texto (el de Tintero, de ida y vuelta)');
await p.locator('#p-titulo').fill('Huérfanos');
const secciones = Array.from({ length: 14 }, (_, k) => `## Tema ${k + 1}\n` + 'Una idea que ocupa varios renglones para que las hojas se llenen de verdad. '.repeat(2 + (k * 5) % 7)).join('\n');
await p.locator('#p-texto').fill(secciones);
await p.locator('#sheet-pie .btn', { hasText: 'Armar' }).click(); await p.waitForTimeout(1500);
const huer = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('tintero'); r.onsuccess = () => { const q = r.result.transaction('apuntes').objectStore('apuntes').getAll(); q.onsuccess = () => { const a = q.result.find((x) => x.titulo === 'Huérfanos'); ok(a ? [a.paginas.length, a.paginas.slice(0, -1).filter((pg) => { const b = [...pg.bloques].sort((u, v) => u.y - v.y).pop(); return b && /titulo|sub/.test(b.rol); }).length] : [0, -1]); }; }; }));
ok(huer[0] >= 3 && huer[1] === 0, `ninguna hoja termina en un título solo (${huer[0]} hojas, ${huer[1]} con título al pie)`);
await p.locator('#b-volver').click(); await p.waitForTimeout(400);


if (process.env.PERFIL2) {
  console.log('Dos letras');
  await p.locator('#b-letra').click(); await p.waitForTimeout(300);
  await p.setInputFiles('#f-letra', process.env.PERFIL2);
  await p.waitForFunction(() => document.querySelectorAll('#letras .letra-fila').length === 2, null, { timeout: 20000 });
  ok(true, 'se guardan dos letras');
  await p.evaluate(() => { window.__lf = [...document.querySelectorAll('#letras .letra-fila')]; });
  ok(await p.locator('#letras .letra-fila[aria-pressed="true"]').count() === 1, 'una sola es la que se usa');
  await p.locator('#letras .letra-fila').first().click(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => [...document.querySelectorAll('#letras .letra-fila')].every((e, i) => e === window.__lf[i])), 'cambiar de letra no rehace la lista (cero parpadeo)');
  await p.locator('#letras .letra-fila').nth(1).click(); await p.waitForTimeout(500);
  await foto(p, '10-letras'); ok((await desborde()).length === 0, 'la pantalla de letras no se sale ' + (await desborde()).join(', '));
  await p.locator('[data-volver]').first().click(); await p.waitForTimeout(300);
  console.log('Estilo, pluma y texto con formato');
  await p.locator('#b-pegar').click(); await p.waitForTimeout(300);
  await p.locator('#p-titulo').fill('Circulación');
  await p.locator('#p-texto').fill(['Es el recorrido **continuo** de la sangre ==impulsada por el corazón== a través del cuerpo.', '', '## Tipos', '1. Arterias', '2. Venas', '¿Qué cubre al corazón?', 'El pericardio, con capas fibrosa y serosa.'].join('\n'));
  await p.locator('#sheet-pie .btn', { hasText: 'Armar' }).click(); await p.waitForTimeout(1200);
  const roles = await p.evaluate(() => { const t = [...document.querySelectorAll('#elementos .el b')].map((b) => b.textContent); return t; });
  ok(roles.filter((r) => r === 'Subtítulo').length === 2 && roles.includes('Lista') && roles.includes('Título'), 'título, subtítulos (## y la pregunta) y lista numerada salen solos ' + roles.join(','));
  ok(await p.locator('#letra-apunte .chip').count() === 2, 'en el editor se elige con qué letra va este apunte');
  const antes = await blanca();
  await p.locator('#tiles .tile', { hasText: /^Pluma$/ }).click(); await p.waitForTimeout(300);
  ok(await p.locator('#sheet .chip', { hasText: '0.5 · suya' }).count() === 1, 'la pluma de Sandra sale marcada (0.5 y 0.7)');
  await foto(p, '11-pluma'); ok((await desborde()).length === 0, 'la hoja de pluma no se sale ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones de pluma ≥ 44 px ' + JSON.stringify(await chicos()));
  await p.locator('#sheet .chip', { hasText: /^Plumón$/ }).click(); await p.locator('#sheet .chip', { hasText: /^1\.6/ }).click(); await p.waitForTimeout(900);
  const gruesa = await blanca();
  ok(gruesa > antes * 1.3, `plumón 1.6 deja más tinta que la pluma de diario (${antes} → ${gruesa})`);
  await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
  await p.locator('#tiles .tile', { hasText: /^Estilo$/ }).click(); await p.waitForTimeout(300);
  await foto(p, '12-estilo'); ok((await desborde()).length === 0, 'la hoja de estilo no se sale ' + (await desborde()).join(', '));
  for (const t of ['Fina a ratos', 'Cambia de tamaño', 'Con prisa', 'Se cansa', 'Tachones']) await p.locator('#sheet .interruptor', { hasText: t }).locator('input').check();
  await p.locator('#sheet .campo', { hasText: 'Sangría' }).locator('.chip', { hasText: /^2$/ }).click();
  await p.waitForTimeout(900);
  ok(errores.length === 0, 'cambiar estilo y forma de escribir no truena');
  await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(500);
  await foto(p, '13-hoja-estilo');
  await p.locator('#b-volver').click(); await p.waitForTimeout(500);
}
console.log('Juntar PDFs');
{
  // los PDFs que mandó Carlos (JUNTAR='a.pdf:3-7,10;b.pdf:1-2'), o dos hechos aquí mismo
  let fuentes = (process.env.JUNTAR || '').split(';').filter(Boolean).map((t) => { const [ruta, hojas = ''] = t.split(/:(?=[\d,\s-]*$)/); return { ruta, hojas }; });
  if (!fuentes.length) {
    const hecho = await p.evaluate(async () => { const M = await import('/tintero/motor.js'); const hoja = async (w, h, c) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.fillRect(40, 40, 120, 80); const b = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', .9)); return { jpeg: new Uint8Array(await b.arrayBuffer()), w, h, anchoPt: w * .5, altoPt: h * .5, paginaPt: [w * .5, h * .5] }; };
      const a = await M.pdf([await hoja(400, 520, '#c00'), await hoja(400, 520, '#0a0'), await hoja(400, 520, '#00c')]), b = await M.pdf([await hoja(520, 400, '#cc0')]);
      return [Array.from(new Uint8Array(await a.arrayBuffer())), Array.from(new Uint8Array(await b.arrayBuffer()))]; });
    const dir = fs.mkdtempSync('/tmp/juntar-'); fuentes = hecho.map((bytes, i) => { const ruta = path.join(dir, `p${i}.pdf`); fs.writeFileSync(ruta, Buffer.from(bytes)); return { ruta, hojas: i ? '' : '1,3' }; });
  }
  const esperadas = fuentes.reduce((s2, f) => s2 + 0, 0);
  await p.locator('#b-juntar').click(); await p.waitForSelector('#sheet[open]');
  await p.setInputFiles('#sheet input[type=file]', fuentes.map((f) => f.ruta));
  await p.waitForFunction((n) => document.querySelectorAll('#sheet .jt-fila').length === n, fuentes.length, { timeout: 60000 });
  ok(true, `abre ${fuentes.length} PDFs con pdf.js`);
  const filas = p.locator('#sheet .jt-fila input');
  for (let i = 0; i < fuentes.length; i++) await filas.nth(i).fill(fuentes[i].hojas);
  const totales = await p.evaluate(() => [...document.querySelectorAll('#sheet .jt-fila small')].map((s2) => parseInt(s2.textContent, 10)));
  const cuenta = fuentes.reduce((s2, f, i) => { const t = String(f.hojas).trim(); if (!t) return s2 + totales[i]; let n = 0; for (const q of t.split(/[,\s]+/)) { const [a, b] = q.split('-').map(Number); n += (b || a) - a + 1; } return s2 + n; }, 0);
  await foto(p, '16-juntar'); ok((await desborde()).length === 0, 'Juntar PDFs no se sale ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones de Juntar ≥ 44 px ' + JSON.stringify(await chicos()));
  await p.locator('#sheet-pie .btn', { hasText: 'Juntar' }).click();
  await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 600000 });
  const res = await p.evaluate(async () => { const a = document.querySelector('#sheet a[download]'); const t = new Uint8Array(await (await fetch(a.href)).arrayBuffer()); const s2 = new TextDecoder('latin1').decode(t); return { cab: s2.slice(0, 8), hojas: (s2.match(/\/Type \/Page\b/g) || []).length, kb: Math.round(t.length / 1024), cajas: [...s2.matchAll(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [+m[1], +m[2]]) }; });
  ok(res.cab.startsWith('%PDF') && res.hojas === cuenta, `sale UN PDF con las ${cuenta} hojas elegidas (${res.hojas}, ${res.kb} KB)`);
  ok(new Set(res.cajas.map((c) => c.join('x'))).size >= (process.env.JUNTAR ? 2 : 2), 'cada hoja conserva su tamaño de papel ' + [...new Set(res.cajas.map((c) => c.map(Math.round).join('×')))].join(', '));
  await foto(p, '17-juntar-listo'); await p.locator('#sheet-cerrar').click();
}
console.log('Chueco, muy delgada y escaneado');
{
  await p.locator('#lista .apunte').first().click(); await p.waitForTimeout(800);
  const tinta = () => p.evaluate(() => { const c = document.getElementById('lienzo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] - d[i] > 40 && d[i] < 160) n++; return n; });
  const antes = await tinta();
  await p.locator('#tiles .tile', { hasText: /^Estilo$/ }).click(); await p.waitForTimeout(300);
  await p.locator('#sheet .interruptor', { hasText: 'Muy delgada' }).locator('input').check(); await p.waitForTimeout(1200);
  const despues = await tinta();
  ok(despues < antes * .9, `«Muy delgada» deja menos tinta (${antes} → ${despues})`);
  const renglones = () => p.evaluate(() => { const c = document.getElementById('lienzo'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, W = c.width;
    const filas = []; for (let y = 0; y < c.height; y++) { let n = 0; for (let X = 0; X < W; X++) { const i = (y * W + X) * 4; if (d[i + 2] - d[i] > 40 && d[i] < 160) n++; } filas.push(n); } return filas; });
  const rectas = await renglones();
  await p.locator('#sheet .interruptor', { hasText: 'Chueco' }).locator('input').check(); await p.waitForTimeout(1200);
  const chuecas = await renglones();
  const pico = (f) => { const m = Math.max(...f); return f.filter((v) => v > m * .5).length; };   // filas muy llenas: con renglón recto la tinta se amontona en pocas filas
  ok(pico(chuecas) < pico(rectas), `«Chueco» desparrama el renglón (filas llenas ${pico(rectas)} → ${pico(chuecas)})`);
  await foto(p, '18-chueco'); ok(errores.length === 0, 'chueco y delgada no truenan ' + errores.slice(0, 2).join(' | '));
  await p.locator('#sheet-pie .btn', { hasText: 'Listo' }).click(); await p.waitForTimeout(300);
  await p.locator('#b-pdf').click(); await p.waitForTimeout(300);
  await p.locator('#sheet .interruptor', { hasText: 'Escaneado' }).locator('input').check();
  await p.locator('#sheet .chip', { hasText: 'Normal' }).click();
  await p.locator('#sheet-pie .btn', { hasText: 'Hacer PDF' }).click();
  await p.waitForFunction(() => /Listo/.test(document.querySelector('#sheet .estado')?.textContent || ''), null, { timeout: 120000 });
  const gris = await p.evaluate(async () => { const a = document.querySelector('#sheet a[download]'); const t = new Uint8Array(await (await fetch(a.href)).arrayBuffer()); let i = 0; while (!(t[i] === 0xff && t[i + 1] === 0xd8)) i++; let j = i; while (!(t[j] === 0xff && t[j + 1] === 0xd9)) j++;
    const im = await createImageBitmap(new Blob([t.slice(i, j + 2)], { type: 'image/jpeg' })); const c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data; let s2 = 0, n = 0; for (let k = 0; k < d.length; k += 400) { s2 += d[k]; n++; } return s2 / n; });
  ok(gris < 246, `el PDF escaneado sale con el papel gris (${gris.toFixed(0)} de 255)`);
  await foto(p, '19-pdf-escaneado'); await p.locator('#sheet-cerrar').click(); await p.locator('#b-volver').click(); await p.waitForTimeout(400);
}
console.log('Letras de la casa');
await p.locator('#b-letra').click(); await p.waitForTimeout(400);
ok(await p.locator('#casa').isVisible(), 'sale el candado de las letras de la casa');
await p.locator('#casa-clave').fill('no-es-la-clave'); await p.locator('#b-casa').click();
await p.waitForFunction(() => /incorrecta/.test(document.getElementById('casa-msg').textContent), null, { timeout: 15000 }).catch(() => {});
ok(/incorrecta/.test(await p.locator('#casa-msg').textContent()), 'con otra clave dice «Clave incorrecta.» y no abre nada');
await foto(p, '14-casa'); ok((await desborde()).length === 0, 'el candado no se sale ' + (await desborde()).join(', ')); ok((await chicos()).length === 0, 'botones del candado ≥ 44 px ' + JSON.stringify(await chicos()));
if (process.env.CASA_CLAVE) {
  await p.locator('#casa-clave').fill(process.env.CASA_CLAVE); await p.locator('#b-casa').click();
  await p.waitForFunction(() => document.getElementById('casa').hidden, null, { timeout: 30000 });
  const nombres = await p.locator('#letras .letra-fila b').allTextContents();
  ok(nombres.includes('Letra de Carlos') && nombres.includes('Letra de Sandra'), 'con la clave entran Carlos y Sandra ' + nombres.join(', '));
  ok(nombres.filter((n) => n === 'Letra de Sandra').length === 1, 'la de Sandra que ya estaba se reemplaza, no se duplica');
  await p.locator('[data-volver]').first().click(); await p.waitForTimeout(400);
  ok(await p.locator('#cambio-letra').isVisible() && await p.locator('#cambio-letra .chip').count() >= 2, 'en el inicio sale el cambio de letra');
  await p.evaluate(() => { window.__ci = [...document.querySelectorAll('#cambio-letra .chip')]; });
  const n0 = await p.locator('#letra-nombre').textContent();
  await p.locator('#cambio-letra .chip:not([aria-pressed="true"])').first().click(); await p.waitForTimeout(600);
  const n1 = await p.locator('#letra-nombre').textContent();
  ok(n0 !== n1, `un toque cambia la letra (${n0} → ${n1})`);
  ok(await p.evaluate(() => [...document.querySelectorAll('#cambio-letra .chip')].every((e, i) => e === window.__ci[i])), 'cambiar no rehace los botones (cero parpadeo)');
  await foto(p, '15-cambio'); ok((await chicos()).length === 0, 'botones del cambio ≥ 44 px ' + JSON.stringify(await chicos()));
  await p.reload(); await p.waitForTimeout(1500);
  ok(await p.locator('#letra-nombre').textContent() === n1, 'al volver a abrir sigue con la letra elegida');
  await p.locator('#b-letra').click(); await p.waitForTimeout(400);
  ok(!(await p.locator('#casa').isVisible()), 'ya abiertas, el candado no vuelve a salir');
}
await p.locator('[data-volver]').first().click(); await p.waitForTimeout(300);
console.log('Sin internet');
await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(1200);
await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(2000);
ok(await p.locator('#lista .apunte').count() === (process.env.PERFIL2 ? 4 : 3), 'sin internet abre y enseña los apuntes');
await p.locator('#lista .apunte').first().click(); await p.waitForTimeout(800);
ok(await blanca() > 50, 'sin internet la hoja se pinta con tu letra');
await ctx.setOffline(false);
ok(errores.length === 0, 'ni un error en consola ' + errores.slice(0, 3).join(' | '));
console.log(`\n${bien} bien · ${mal} mal`);
await b.close(); srv.close(); process.exit(mal ? 1 : 0);
