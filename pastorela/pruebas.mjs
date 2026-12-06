// Pruebas de la rúbrica de pastorela: node pastorela/pruebas.mjs
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url));
const SAL = process.env.SAL || '/tmp';
let ok = 0, mal = 0;
const prueba = (c, t) => { if (c) ok++; else { mal++; console.log('✗', t); } };
const b = await chromium.launch();
for (const [w, h] of [[390, 844], [1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, acceptDownloads: true });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => m.type() == 'error' && errores.push(m.text()));
  const total = async () => { await p.waitForTimeout(450); return p.textContent('#cTotal'); };   // el total cuenta animado
  await p.goto('file://' + join(AQUI, 'index.html'));
  await p.evaluate(() => sessionStorage.setItem('pastorela-intro', '1')); await p.reload();
  await p.waitForTimeout(300);
  await p.fill('#juez', 'Maestra Ana');
  await p.fill('#evento', 'Festival navideño');
  for (const g of ['5.2 · Los pastores', '5.1 · Ángeles y diablos', '4.3 · Belén']) { await p.fill('#nGrupo', g); await p.click('#fGrupo button'); }
  prueba((await p.$$eval('#lista li', (l) => l.length)) == 3, 'tres grupos');

  // grupo 1: todo excelente = 100
  await p.click('#lista li:nth-child(1) [data-a=cal]');
  prueba((await p.$$('#criterios .nv')).length == 115, '23 indicadores × 5 niveles');
  await p.evaluate(() => { window.__marca = document.querySelector('#criterios .nv'); });
  for (const bt of await p.$$('#criterios .nv.n0')) await bt.click();
  prueba((await total()) == '100', 'todo excelente = 100, dio ' + (await total()));
  prueba(await p.evaluate(() => window.__marca === document.querySelector('#criterios .nv')), 'cero parpadeo: mismos nodos');
  if (w == 390) await p.screenshot({ path: SAL + '/past-cal.png' });
  await p.click('#listo');

  // grupo 2: todo bueno = 80; quitar uno de 5 pts baja a 76
  await p.click('#lista li:nth-child(2) [data-a=cal]');
  prueba((await total()) == '0', 'grupo nuevo empieza en 0');
  for (const bt of await p.$$('#criterios .nv.n1')) await bt.click();
  prueba((await total()) == '80', 'todo bueno = 80, dio ' + (await total()));
  await p.click('#criterios .nv.n1');
  prueba((await total()) == '76', 'quitar uno baja a 76, dio ' + (await total()));
  await p.click('#listo');

  // grupo 3: parcial
  await p.click('#lista li:nth-child(3) [data-a=cal]');
  for (const bt of (await p.$$('#criterios .nv.n2')).slice(0, 5)) await bt.click();
  await p.click('#listo');
  prueba((await p.textContent('#lista li:nth-child(3) small')).startsWith('Faltan'), 'avisa que faltan');
  if (w == 390) await p.screenshot({ path: SAL + '/past-inicio.png', fullPage: true });

  // se guarda
  await p.reload(); await p.waitForTimeout(200);
  prueba((await p.$$eval('#lista li', (l) => l.length)) == 3 && (await p.inputValue('#juez')) == 'Maestra Ana', 'se guarda al recargar');

  // grupos rápidos y alumnos
  await p.click('[data-rapido="Ángeles"]'); await p.click('[data-rapido="Demonios"]'); await p.click('[data-rapido="Ángeles"]');
  prueba((await p.$$eval('#lista li', (l) => l.length)) == 5, 'Ángeles y Demonios de un toque, sin repetir');
  await p.click('#lista li:nth-child(4) [data-a=ver]');
  prueba(await p.isVisible('#vGrupo'), 'tocar el grupo abre a sus alumnos');
  for (const a of ['Ana Pérez', 'Beto Ruiz', 'Carla Díaz']) { await p.fill('#nAlumno', a); await p.click('#fAlumno button'); }
  prueba((await p.$$eval('#alumnos li', (l) => l.length)) == 3, 'tres alumnos en Ángeles');
  await p.click('#alumnos li:nth-child(1) [data-a=cal]');
  prueba((await p.$$('#criteriosA .nv')).length == 60 && await p.isHidden('#criterios'), 'el alumno se califica con su rúbrica (12 indicadores)');
  prueba((await p.textContent('#cQue')).includes('ÁNGELES'), 'dice de qué grupo es el alumno');
  for (const bt of await p.$$('#criteriosA .nv.n0')) await bt.click();
  prueba((await total()) == '100', 'alumno todo excelente = 100');
  await p.click('#listo');
  prueba(await p.isVisible('#vGrupo') && (await p.textContent('#alumnos li:nth-child(1) .pastilla')) == '100', 'Listo regresa a los alumnos con su total');
  await p.click('#alumnos li:nth-child(2) [data-a=cal]');
  prueba((await total()) == '0', 'el siguiente alumno empieza en 0');
  for (const bt of await p.$$('#criteriosA .nv.n1')) await bt.click();
  prueba((await total()) == '80', 'alumno todo bueno = 80');
  await p.click('#listo');
  await p.click('#calGrupo'); for (const bt of await p.$$('#criterios .nv.n2')) await bt.click(); await p.click('#listo');
  prueba((await p.textContent('#gTotal')) == '60', 'el grupo Ángeles se califica aparte (60)');
  await p.click('#volver3');
  prueba((await p.textContent('#lista li:nth-child(4) small')).includes('3 alumnos'), 'el grupo dice cuántos alumnos tiene');
  await p.reload(); await p.waitForTimeout(200);
  await p.click('#lista li:nth-child(4) [data-a=ver]');
  prueba((await p.textContent('#alumnos li:nth-child(1) .pastilla')) == '100', 'los alumnos se guardan al recargar');
  await p.click('#volver3');

  await p.click('#irRes'); await p.waitForTimeout(100);
  await p.click('#tabA');
  prueba((await p.textContent('#tablaA tbody tr:first-child')).includes('Ana Pérez') && (await p.textContent('#tablaA tbody tr:first-child')).includes('Ángeles'), 'ranking de alumnos con su grupo');
  prueba((await p.textContent('#mejores')).includes('Ana Pérez'), 'mejor de cada grupo');
  if (w == 390) await p.screenshot({ path: SAL + '/past-alumnos.png', fullPage: true });
  await p.click('#tabG');
  prueba((await p.textContent('#tabla')).includes('90'), 'la tabla de grupos trae el promedio de sus alumnos (90)');
  prueba((await p.textContent('#tabla tbody tr:first-child')).includes('Los pastores'), 'primer lugar correcto');
  if (w == 390) await p.screenshot({ path: SAL + '/past-res.png', fullPage: true });

  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#excel')]);
  const ruta = await d.path();
  const csv = (await import('fs')).readFileSync(ruta, 'utf8');
  prueba(csv.includes('Los pastores') && csv.includes('"100"'), 'CSV con resultados');
  prueba(csv.includes('ALUMNOS') && csv.includes('Ana Pérez') && csv.includes('Beto Ruiz'), 'el CSV trae a los alumnos');

  // otro juez: todo excelente salvo dos indicadores → 89.6; promedio con 100 = 94.8
  const ids = await p.evaluate(() => [...new Set([...document.querySelectorAll('#criterios .nv')].map((x) => x.dataset.ind))]);
  const notas = Object.fromEntries(ids.map((k) => [k, 0]));
  notas.actuacion0 = 4; notas.memoria0 = 2;
  const otro = { tipo: 'pastorela-juez', v: 1, juez: 'Profe Luis', grupos: [{ nombre: '5.2 · los  pastores', notas, obs: {}, general: '' }, { nombre: 'angeles', notas: {}, alumnos: [{ nombre: 'ana perez', notas: { a_act0: 4 } }] }] };
  await p.setInputFiles('#importar', { name: 'luis.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(otro)) });
  await p.waitForTimeout(200);
  const t1 = await p.textContent('#tabla tbody tr:first-child td:nth-child(3)');
  prueba(t1 == '94.8', 'promedio de 2 jueces = 94.8, dio ' + t1);
  await p.click('#tabA');
  const ta = (await p.textContent('#tablaA tbody')).replace(/\s+/g, ' ');
  prueba(/Ana Pérez ?Ángeles ?50/.test(ta), 'el alumno se promedia entre jueces aunque cambien acentos (100 y 0 → 50): ' + ta.slice(0, 80));
  await p.click('#tabG');

  // desbordes
  for (const v of ['vInicio', 'vGrupo', 'vCal', 'vRes']) {
    await p.evaluate((v) => { document.querySelectorAll('.vista').forEach((x) => x.classList.toggle('si', x.id == v)); }, v);
    const r = await p.evaluate(() => {
      const W = innerWidth;
      const fuera = [...document.querySelectorAll('.vista.si *')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > W + 1 || q.left < -1) && !e.closest('.desliza'); }).map((e) => e.className || e.tagName);
      const apretado = [...document.querySelectorAll('.vista.si .nv, .vista.si .bt')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim());
      return { ancho: document.documentElement.scrollWidth, fuera: fuera.slice(0, 4), apretado: apretado.slice(0, 4) };
    });
    prueba(r.ancho <= w && !r.fuera.length && !r.apretado.length, `${v} a ${w}: ${JSON.stringify(r)}`);
  }
  prueba(!errores.length, 'sin errores de consola: ' + errores.join(' | '));
  await ctx.close();
}
await b.close();
console.log(`${ok} pasan · ${mal} fallan`);
process.exit(mal ? 1 : 0);
