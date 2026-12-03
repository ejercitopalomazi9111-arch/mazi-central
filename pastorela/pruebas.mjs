// Pruebas de la rúbrica de pastorela (alumnos y bandos): node pastorela/pruebas.mjs
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url));
const SAL = process.env.SAL || '/tmp';
let ok = 0, mal = 0;
const prueba = (c, t) => { if (c) ok++; else { mal++; console.log('✗', t); } };
const b = await chromium.launch();
for (const [w, h] of [[390, 844], [320, 640], [1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, acceptDownloads: true });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => m.type() == 'error' && errores.push(m.text()));
  await p.goto('file://' + join(AQUI, 'index.html'));
  await p.waitForTimeout(300);
  const bandos = await p.$$eval('.bando .nb b', (l) => l.map((x) => x.textContent));
  prueba(bandos.join() == 'Ángeles,Pastores,Demonios', 'los tres bandos de fábrica: ' + bandos);
  await p.fill('#juez', 'Maestra Ana');
  // alumnos: varios de un jalón separados por coma
  const banda = (i) => `.bando:nth-child(${i})`;
  await p.fill(`${banda(1)} .addA input`, 'Sofía, Mateo'); await p.click(`${banda(1)} .addA button`);
  await p.fill(`${banda(2)} .addA input`, 'Luis'); await p.click(`${banda(2)} .addA button`);
  await p.fill(`${banda(3)} .addA input`, 'Valeria Fernández de la Garza Montemayor'); await p.click(`${banda(3)} .addA button`);
  prueba((await p.$$('.alumno')).length == 4, 'cuatro alumnos');

  // Sofía: todo excelente = 100
  await p.click(`${banda(1)} .alumno:nth-child(1) [data-a=calA]`);
  prueba((await p.textContent('#cQue')).includes('ÁNGELES'), 'dice de qué bando es');
  prueba((await p.$$('#rubAlumno .nv')).length == 12 * 5, 'rúbrica del alumno: 12 indicadores');
  await p.evaluate(() => { window.__m = document.querySelector('#rubAlumno .nv'); });
  for (const x of await p.$$('#rubAlumno .nv.n0')) await x.click();
  prueba((await p.textContent('#cTotal')) == '100', 'alumno todo excelente = 100, dio ' + (await p.textContent('#cTotal')));
  if (w == 390) await p.screenshot({ path: SAL + '/past-alumno.png' });
  await p.click('#listo');
  // Mateo: todo bueno = 80
  await p.click(`${banda(1)} .alumno:nth-child(2) [data-a=calA]`);
  prueba((await p.textContent('#cTotal')) == '0', 'alumno nuevo en 0');
  for (const x of await p.$$('#rubAlumno .nv.n1')) await x.click();
  prueba((await p.textContent('#cTotal')) == '80', 'todo bueno = 80');
  await p.click('#listo');
  // bando Ángeles: todo regular = 60
  await p.click(`${banda(1)} [data-a=calB]`);
  prueba((await p.textContent('#cQue')) == 'BANDO COMPLETO', 'calificando el bando');
  prueba((await p.$$('#rubBando .nv')).length == 12 * 5 && (await p.isHidden('#rubAlumno')), 'rúbrica del bando: 12 indicadores y la del alumno escondida');
  for (const x of await p.$$('#rubBando .nv.n2')) await x.click();
  prueba((await p.textContent('#cTotal')) == '60', 'bando todo regular = 60');
  if (w == 390) await p.screenshot({ path: SAL + '/past-bando.png' });
  await p.click('#listo');
  prueba(await p.evaluate(() => window.__m === document.querySelector('#rubAlumno .nv')), 'cero parpadeo: la rúbrica es la misma');
  // final = 70 % individual + 30 % bando
  const fin = await p.$$eval(`${banda(1)} .alumno .fin`, (l) => l.map((x) => x.textContent));
  prueba(fin[0] == '88' && fin[1] == '74', 'final 100→88 y 80→74, dio ' + fin);
  await p.fill('#peso', '50');
  const fin2 = await p.$$eval(`${banda(1)} .alumno .fin`, (l) => l.map((x) => x.textContent));
  prueba(fin2[0] == '80', 'con peso 50 %: 80, dio ' + fin2[0]);
  await p.fill('#peso', '30');
  // Luis (pastores) parcial; demonios sin calificar
  await p.click(`${banda(2)} .alumno [data-a=calA]`);
  for (const x of (await p.$$('#rubAlumno .nv.n0')).slice(0, 3)) await x.click();
  await p.click('#listo');
  prueba((await p.textContent(`${banda(2)} .alumno small`)).includes('faltan'), 'avisa que faltan');
  if (w == 390) await p.screenshot({ path: SAL + '/past-inicio.png', fullPage: true });

  await p.reload(); await p.waitForTimeout(200);
  prueba((await p.$$('.alumno')).length == 4 && (await p.inputValue('#juez')) == 'Maestra Ana', 'se guarda al recargar');

  await p.click('#irRes'); await p.waitForTimeout(100);
  prueba((await p.textContent('#tabla tbody tr:first-child')).includes('Sofía'), 'Sofía primer lugar de alumnos');
  await p.click('#filtro [data-f="Pastores"]');
  prueba((await p.$$('#tabla tbody tr')).length == 1, 'filtro por bando');
  if (w == 390) await p.screenshot({ path: SAL + '/past-res.png', fullPage: true });
  await p.click('#pBa');
  prueba((await p.textContent('#tabla tbody tr:first-child')).includes('Ángeles') && (await p.$$('#tabla tbody tr')).length == 1, 'bandos: sólo el calificado');
  await p.click('#pAl');

  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#excel')]);
  const csv = readFileSync(await d.path(), 'utf8');
  prueba(csv.includes('ALUMNOS') && csv.includes('BANDOS') && csv.includes('"Sofía","Ángeles","88"'), 'Excel con alumnos y bandos');

  // otro juez: Sofía 90 individual → promedio 95; con bando 60: 0.7·95 + 0.3·60 = 84.5
  const ids = await p.evaluate(() => IA.map((i) => i.id));
  const notas = Object.fromEntries(ids.map((k) => [k, 0])); notas.actuacion0 = 1; notas.voz0 = 1; notas.memoria0 = 2; // −2.4 −1.6 −4.8 → 91.2
  const otro = { tipo: 'pastorela-juez', v: 2, juez: 'Profe Luis', bandos: [{ nombre: 'angeles', notas: {}, obs: {}, alumnos: [{ nombre: 'sofia', notas, obs: {} }] }] };
  await p.setInputFiles('#importar', { name: 'luis.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(otro)) });
  await p.waitForTimeout(200);
  await p.click('#filtro [data-f=""]');
  const fila = await p.$$eval('#tabla tbody tr:first-child td', (l) => l.map((x) => x.textContent));
  prueba(fila[1] == 'Sofía' && fila[4] == '95.6' && fila[3] == '84.9', 'promedio de 2 jueces: individual 95.6, final 84.9; dio ' + fila.slice(1, 6));

  for (const v of ['vInicio', 'vCal', 'vRes']) {
    await p.evaluate((v) => { document.querySelectorAll('.vista').forEach((x) => x.classList.toggle('si', x.id == v)); }, v);
    const r = await p.evaluate(() => {
      const W = innerWidth;
      const fuera = [...document.querySelectorAll('.vista.si *')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > W + 1 || q.left < -1) && !e.closest('.desliza'); }).map((e) => e.className || e.tagName);
      const apretado = [...document.querySelectorAll('.vista.si .nv, .vista.si .bt, .vista.si .pastilla')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim());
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
