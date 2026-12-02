/* Pruebas de la Biblioteca de INKWELL: listas, favoritas, estrellas, etiquetas, colecciones, meta, calendario,
   exportar e importar, y que Tiras y Libros apunten lo leído.  node inkwell/pruebas-biblioteca.mjs */
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const RAIZ = path.dirname(new URL(import.meta.url).pathname);
const TIPOS = { '.css': 'text/css', '.woff2': 'font/woff2', '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const BASE = `http://localhost:${srv.address().port}/`;
let bien = 0, mal = 0; const ok = (c, t) => { if (c) { bien++; console.log('  ✓', t); } else { mal++; console.log('  ✗', t); } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'biblio-'));
const br = await chromium.launch();

for (const [w, h] of [[390, 844], [1280, 800]]) {
  console.log(`\n${w}×${h}`);
  const ctx = await br.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/sala\.palomazi9111\.workers\.dev|\/api\/sala\//, (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  const pg = await ctx.newPage(); const errores = [];
  pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(BASE + 'index.html');
  /* tres series (a medias, terminada, sin empezar), un libro empezado y lo leído estos días */
  await pg.evaluate(async () => {
    const d = await new Promise((ok) => { const q = indexedDB.open('inkwell-tiras', 1); q.onupgradeneeded = () => { q.result.createObjectStore('series', { keyPath: 'id' }); q.result.createObjectStore('caps', { keyPath: 'clave' }).createIndex('serie', 'serie'); }; q.onsuccess = () => ok(q.result); });
    const t = d.transaction('series', 'readwrite'), caps = (n) => Array.from({ length: n }, (_, k) => ({ n: k + 1, titulo: 'c' }));
    t.objectStore('series').put({ id: 'webtoon:1', fuente: 'webtoon', titulo: 'Zafiro', autor: 'Ana', orden: 0, caps: caps(20), leidos: [1, 2, 3] });
    t.objectStore('series').put({ id: 'webtoon:2', fuente: 'webtoon', titulo: 'Ámbar', autor: 'Beto', orden: 1, caps: caps(5), leidos: [1, 2, 3, 4, 5] });
    t.objectStore('series').put({ id: 'wattpad:3', fuente: 'wattpad', titulo: 'Cobre', autor: 'Cris', orden: 2, caps: caps(8), leidos: [] });
    await new Promise((ok) => { t.oncomplete = ok; });
    const { guardar } = await import('./libros.js');
    await guardar({ id: 'l1', tipo: 'txt', titulo: 'Libro empezado', autor: 'Dana', agregado: 1, avance: { cap: 1, y: .3 }, capitulos: [{ titulo: 'a', html: '<p>a</p>' }, { titulo: 'b', html: '<p>b</p>' }] });
    const hoy = Date.now(), dia = 864e5;
    localStorage.setItem('inkwell.historial', JSON.stringify([[hoy - 2 * dia, 'webtoon:1', 1], [hoy - dia, 'webtoon:1', 2], [hoy, 'webtoon:1', 3], [hoy - 200 * dia, 'webtoon:2', 1]]));
  });
  await pg.goto(BASE + 'index.html#biblioteca'); await pg.reload();
  await pg.waitForSelector('#bObras .poster');
  const chips = await pg.$$eval('#bVistas .chip', (c) => c.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
  ok(chips.includes('Todas4') && chips.includes('Leyendo2') && chips.includes('Pendientes1') && chips.includes('Terminadas1'), 'acomoda sola cada obra en su lista según cómo la llevas · ' + chips.join(' | '));
  ok((await pg.$$('#bObras .poster')).length === 4, 'en «Todas» salen las series y el libro');
  ok(await pg.$$eval('.b-cal i', (x) => x.length >= 78 && x.length <= 84), 'el calendario enseña las últimas 12 semanas');
  ok(/racha de 3 días/.test(await pg.textContent('#bResumen')), 'cuenta la racha de días seguidos leyendo');
  /* el estante: lomos por repisa; sólo se recarga el último de una repisa que no se llena */
  const est = await pg.evaluate(() => [...document.querySelectorAll('#bObras .repisa')].map((r) => { const ls = [...r.querySelectorAll('.lomo')], ult = ls[ls.length - 1];
    const libre = r.getBoundingClientRect().width - ls.reduce((a, l) => a + l.getBoundingClientRect().width + 4, 0);
    return { n: ls.length, recargados: ls.filter((l) => l.classList.contains('recargado')).length, ultimo: !!ult?.classList.contains('recargado'), libre }; }));
  ok(est.every((r) => r.recargados <= 1 && (r.recargados === 0 || r.ultimo)), 'en cada repisa sólo se puede recargar el último libro · ' + JSON.stringify(est.map((r) => [r.n, r.recargados])));
  ok(est.filter((r) => r.recargados).every((r) => r.n >= 2), 'y sólo si tiene un vecino en el cual recargarse');
  const gira = await pg.evaluate(() => { const l = document.querySelector('.lomo.recargado'); return l ? parseFloat(getComputedStyle(l).getPropertyValue('--gira')) : null; });
  ok(gira === null || (gira < -3 && gira > -14), 'el recargado se inclina poquito hacia su vecino (' + gira + '°)');
  /* meta del mes */
  await pg.fill('#bMeta', '10'); await pg.press('#bMeta', 'Enter'); await pg.locator('#bMeta').blur();
  await pg.waitForSelector('.b-barra');
  ok(/meta 10/.test(await pg.textContent('#bResumen')) && JSON.parse(await pg.evaluate(() => localStorage.getItem('inkwell.biblio'))).meta === 10, 'la meta del mes se pone y se guarda');
  /* la hoja de una obra */
  await pg.click('#bObras .poster[data-id="wattpad:3"]');
  ok(await pg.evaluate(() => !!document.querySelector('.libro3d .cubo .frente')), 'al tocar un lomo, el libro sale hacia ti en 3D');
  await pg.waitForSelector('#dlgObra:not([hidden])');
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !document.querySelector('.libro3d')), 'y luego el libro de la animación se quita solo');
  ok(await pg.evaluate(() => window.__libro.k === 0 && /Toca el libro/.test(document.querySelector('#lbPista').textContent)), 'el libro llega cerrado y dice que lo toques');
  await pg.click('#lbTomo'); await pg.waitForTimeout(850);
  ok(await pg.evaluate(() => window.__libro.k === 1 && document.querySelector('#dlgObra').classList.contains('abierto') && document.querySelector('.lb-hoja[data-n="0"]').classList.contains('vuelta')), 'un toque lo abre: la tapa se voltea y queda la primera página');
  ok(/Cobre/.test(await pg.textContent('#oTitulo')) && (await pg.getAttribute('#oAbrir', 'href')) === 'tiras.html?ficha=wattpad%3A3', 'tocarla abre su hoja, con «Abrir» que lleva a su ficha');
  ok(await pg.evaluate(() => !!document.querySelector('#oTinta .plumilla') && !/de \d+ capítulos/.test(document.querySelector('#oSub').textContent)), 'el avance va como la plumilla con tinta, no como «x de N capítulos»');
  await pg.click('#oFav');
  await pg.click('#oNota [data-n="4"]');
  /* los controles viven en las páginas: se pasan con la flecha o deslizando */
  await pg.click('.lb-hoja[data-n="1"] [data-pag="sig"]'); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => window.__libro.k === 2), 'la flecha de la página pasa a la siguiente');
  await pg.click('#oListas [data-l="pausa"]');
  const caja = await pg.locator('.lb-hoja[data-n="2"] .frente').boundingBox();
  await pg.mouse.move(caja.x + caja.width * .8, caja.y + caja.height * .5); await pg.mouse.down(); await pg.mouse.move(caja.x + caja.width * .2, caja.y + caja.height * .5, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => window.__libro.k === 3), 'deslizar a la izquierda también pasa la página');
  await pg.fill('#oEtq', 'Romance, #Drama'); await pg.press('#oEtq', 'Enter');
  const hoja = await pg.evaluate(() => ({ pausa: document.querySelector('#oListas [data-l="pausa"]').getAttribute('aria-checked'), fav: document.querySelector('#oFav').getAttribute('aria-pressed'),
    estrellas: document.querySelectorAll('#oNota .si').length, etq: [...document.querySelectorAll('#oEtiquetas .chip')].map((c) => c.textContent.trim()) }));
  ok(hoja.pausa === 'true' && hoja.fav === 'true' && hoja.estrellas === 4, 'la mueves a «En pausa», la marcas favorita y le das 4 estrellas');
  ok(hoja.etq.join(',') === '#romance,#drama', 'las etiquetas se agregan separadas por coma, sin # y en minúsculas · ' + hoja.etq.join(' '));
  ok(!(await pg.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.lb-pag')].map((d) => d.scrollWidth - d.clientWidth)) > 0)), 'las páginas del libro no se salen de lado');
  await pg.click('#oEtiquetas [data-quita="drama"]');
  ok((await pg.$$('#oEtiquetas .chip')).length === 1, 'y se quitan con un toque');
  /* colección nueva */
  pg.once('dialog', (d) => d.accept('Para el viaje'));
  await pg.evaluate(() => window.__libro.pasar(4)); await pg.waitForTimeout(800);
  await pg.click('#cerrarObra'); await pg.waitForFunction(() => document.querySelector('#dlgObra').hidden, null, { timeout: 4000 }).catch(() => {});
  ok(await pg.evaluate(() => document.querySelector('#dlgObra').hidden), '«Cerrar el libro» lo cierra y lo regresa');
  await pg.click('#bNuevaCol');
  await pg.waitForSelector('#bVistas [data-v^="col:"]');
  await pg.click('#bObras .poster[data-id="webtoon:1"]'); await pg.waitForSelector('#dlgObra:not([hidden])'); await pg.waitForTimeout(700);
  await pg.click('#lbTomo'); await pg.waitForTimeout(300); await pg.evaluate(() => window.__libro.pasar(4)); await pg.waitForTimeout(800);
  await pg.check('#oCols input'); await pg.click('#cerrarObra'); await pg.waitForFunction(() => document.querySelector('#dlgObra').hidden, null, { timeout: 4000 }).catch(() => {});
  await pg.click('#bVistas [data-v^="col:"]');
  ok((await pg.$$eval('#bObras .poster', (p) => p.map((x) => x.dataset.id))).join() === 'webtoon:1', 'una colección tuya guarda las obras que le pongas');
  /* filtros */
  await pg.click('#bVistas [data-v="pausa"]');
  ok((await pg.$$eval('#bObras .poster', (p) => p.map((x) => x.dataset.id))).join() === 'wattpad:3', '«En pausa» enseña sólo la que pusiste en pausa');
  await pg.click('#bVistas [data-v="favoritas"]');
  ok((await pg.$$('#bObras .poster .fav')).length === 1 && (await pg.$$('#bObras .poster .mini-est .ico')).length === 4, 'en favoritas sale con su corazón y sus 4 estrellas');
  await pg.click('#bVistas [data-v="todas"]'); await pg.click('#bEtiquetas [data-t="romance"]');
  ok((await pg.$$('#bObras .poster')).length === 1, 'tocar una etiqueta filtra por ella');
  await pg.click('#bEtiquetas [data-t="romance"]');
  await pg.fill('#bTexto', 'ambar');
  ok((await pg.$$eval('#bObras .poster', (p) => p.map((x) => x.dataset.id))).join() === 'webtoon:2', 'la búsqueda no se fija en acentos («ambar» encuentra «Ámbar»)');
  await pg.fill('#bTexto', ''); await pg.selectOption('#bTipo', 'libro');
  ok((await pg.$$eval('#bObras .poster', (p) => p.map((x) => x.dataset.id))).join() === 'libro:l1', 'el filtro de tipo deja sólo los libros');
  await pg.selectOption('#bTipo', 'todo'); await pg.selectOption('#bOrden', 'titulo');
  ok((await pg.$$eval('#bObras .poster b', (p) => p.map((x) => x.textContent))).join() === 'Ámbar,Cobre,Libro empezado,Zafiro', 'ordena por título como en español');
  await pg.selectOption('#bOrden', 'nota');
  ok((await pg.$$eval('#bObras .poster', (p) => p[0].dataset.id)) === 'wattpad:3', 'y por tu calificación');
  /* recomendaciones: una pendiente con la etiqueta de tu favorita */
  await pg.evaluate(() => { window.__biblio.B.cambiarObra('webtoon:1', { lista: 'pendiente', etiquetas: ['romance'] }); window.__biblio.pintarBiblio(); });
  ok(/Por tus gustos/.test(await pg.textContent('#bSugeridas')) && (await pg.$$eval('#bSugeridas .poster', (p) => p.map((x) => x.dataset.id))).join() === 'webtoon:1', 'sugiere pendientes con las etiquetas de tus favoritas (y no la favorita misma)');
  await pg.evaluate(() => { window.__biblio.B.cambiarObra('webtoon:1', { lista: null, etiquetas: [] }); window.__biblio.pintarBiblio(); });
  /* exportar e importar */
  const [baj] = await Promise.all([pg.waitForEvent('download'), pg.click('#bExportar')]);
  const ruta = path.join(tmp, `listas-${w}.json`); await baj.saveAs(ruta);
  const exp = JSON.parse(fs.readFileSync(ruta, 'utf8'));
  ok(exp.app === 'INKWELL' && exp.obras.length === 4 && exp.obras.find((o) => o.id === 'wattpad:3').fav && exp.colecciones.length === 1, 'exporta tus listas a un archivo · ' + baj.suggestedFilename());
  await pg.evaluate(() => { localStorage.removeItem('inkwell.biblio'); localStorage.removeItem('inkwell.historial'); window.__biblio.pintarBiblio(); });
  ok((await pg.$$('#bObras .poster .fav')).length === 0, '(borradas a propósito)');
  pg.once('dialog', (d) => d.accept());
  await pg.setInputFiles('#bArchivo', ruta);
  await pg.waitForFunction(() => document.querySelectorAll('#bObras .poster .fav').length === 1);
  ok(await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('inkwell.biblio')); return d.colecciones.length === 1 && d.meta === 10 && JSON.parse(localStorage.getItem('inkwell.historial')).length === 4; }), 'importar las devuelve con colecciones, meta e historial');
  fs.writeFileSync(path.join(tmp, 'malo.json'), '{"hola":1}');
  let aviso = ''; pg.once('dialog', (d) => { aviso = d.message(); d.accept(); });
  await pg.setInputFiles('#bArchivo', path.join(tmp, 'malo.json')); await pg.waitForTimeout(300);
  ok(/no es una lista de INKWELL/.test(aviso), 'un archivo que no es de INKWELL se rechaza con su porqué');
  /* el historial cuenta cada capítulo una vez */
  ok(await pg.evaluate(() => { const B = window.__biblio.B; localStorage.removeItem('inkwell.historial'); B.apuntar('x', 1); B.apuntar('x', 1); B.apuntar('x', 2); return B.historial().length === 2; }), 'un capítulo se apunta una sola vez en tu historial');
  /* el Estante es el lugar único: desde aquí se agrega, se lee seguido y se quita (Carlos, 2 dic) */
  ok(await pg.evaluate(() => { const v = document.querySelector('#v-biblioteca'); return /Estante/.test(v.querySelector('h1').textContent) && !!v.querySelector('form[action="tiras.html"] input[name="buscar"]') && !!v.querySelector('a[href="libros.html"]') && !!v.querySelector('a[href="tiras.html?leer=todo"]'); }), 'el Estante trae buscar series, agregar libro y leer seguido');
  ok(await pg.evaluate(() => [...document.querySelectorAll('#accesos .tesela')].every((a) => !/tiras\.html|libros\.html/.test(a.getAttribute('href')))), 'el inicio ya no manda a Tiras y Libros por separado');
  const quitar = async (id) => {
    await pg.evaluate(() => scrollTo(0, 0));
    await pg.click(`#bObras .poster[data-id="${id}"]`); await pg.waitForSelector('#dlgObra:not([hidden])'); await pg.waitForTimeout(500);
    await pg.evaluate(() => window.__libro.pasar(1)); await pg.waitForTimeout(800);
    await pg.click('#oQuitar'); const seguro = await pg.textContent('#oQuitar'); if (process.env.CAPTURA) await pg.screenshot({ path: `${process.env.CAPTURA}/biblio-quitar-${w}.png` });
    await pg.click('#oQuitar'); await pg.waitForSelector('#dlgObra[hidden]', { state: 'attached', timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(400); return seguro;
  };
  await pg.evaluate(async () => { const d = await new Promise((ok) => { const q = indexedDB.open('inkwell-tiras', 1); q.onsuccess = () => ok(q.result); });
    const t = d.transaction('caps', 'readwrite'); t.objectStore('caps').put({ clave: 'webtoon:2|1', serie: 'webtoon:2', n: 1 }); t.objectStore('caps').put({ clave: 'webtoon:1|1', serie: 'webtoon:1', n: 1 });
    await new Promise((ok) => { t.oncomplete = ok; }); d.close(); });
  const antesQ = (await pg.$$('#bObras .poster')).length;
  const seguro = await quitar('webtoon:2');
  ok(/Seguro/.test(seguro), 'al primer toque pregunta «¿Seguro?» (no se quita por accidente)');
  const enBase = await pg.evaluate(async () => { const d = await new Promise((ok) => { const q = indexedDB.open('inkwell-tiras', 1); q.onsuccess = () => ok(q.result); });
    const g = (st, fn) => new Promise((ok) => { const r = fn(d.transaction(st).objectStore(st)); r.onsuccess = () => ok(r.result); });
    const r = { serie: await g('series', (x) => x.get('webtoon:2')), caps: await g('caps', (x) => x.getAllKeys()) }; d.close(); return r; });
  ok(!enBase.serie && !enBase.caps.includes('webtoon:2|1') && enBase.caps.includes('webtoon:1|1'), 'al segundo, la serie y lo bajado de ella se van del teléfono (y lo de las otras se queda) · ' + JSON.stringify(enBase.caps));
  ok((await pg.$$('#bObras .poster')).length === antesQ - 1 && !(await pg.$('#bObras .poster[data-id="webtoon:2"]')), 'y desaparece del Estante');
  await quitar('libro:l1');
  ok(await pg.evaluate(async () => !(await (await import('./libros.js')).uno('l1'))) && !(await pg.$('#bObras .poster[data-id="libro:l1"]')), 'un libro también se quita igual de fácil');
  await pg.reload(); await pg.waitForSelector('#bObras .poster');
  ok(!(await pg.$('#bObras .poster[data-id="webtoon:2"]')) && !(await pg.$('#bObras .poster[data-id="libro:l1"]')), 'y no regresan al volver a abrir la app');
  ok(!(await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'la biblioteca no se sale de lado');
  if (process.env.CAPTURA) { await pg.evaluate(() => scrollTo(0, 0)); await pg.screenshot({ path: `${process.env.CAPTURA}/biblio-${w}.png`, fullPage: true }); }
  ok(!errores.length, 'sin errores en la consola' + (errores.length ? ' — ' + errores.join(' | ') : ''));
  await ctx.close();
}
await br.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${bien} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
