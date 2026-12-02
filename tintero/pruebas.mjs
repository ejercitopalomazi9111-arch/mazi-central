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
ok(await p.locator('#lista .apunte').count() === (process.env.PERFIL2 ? 3 : 2), 'sin internet abre y enseña los apuntes');
await p.locator('#lista .apunte').first().click(); await p.waitForTimeout(800);
ok(await blanca() > 50, 'sin internet la hoja se pinta con tu letra');
await ctx.setOffline(false);
ok(errores.length === 0, 'ni un error en consola ' + errores.slice(0, 3).join(' | '));
console.log(`\n${bien} bien · ${mal} mal`);
await b.close(); srv.close(); process.exit(mal ? 1 : 0);
