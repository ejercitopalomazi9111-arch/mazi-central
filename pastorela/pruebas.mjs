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
  await p.goto('file://' + join(AQUI, 'index.html'));
  await p.waitForTimeout(300);
  await p.fill('#juez', 'Maestra Ana');
  await p.fill('#evento', 'Festival navideño');
  for (const g of ['5.2 · Los pastores', '5.1 · Ángeles y diablos', '4.3 · Belén']) { await p.fill('#nGrupo', g); await p.click('#fGrupo button'); }
  prueba((await p.$$eval('#lista li', (l) => l.length)) == 3, 'tres grupos');

  // grupo 1: todo excelente = 100
  await p.click('#lista li:nth-child(1) [data-a=cal]');
  prueba((await p.$$('.nv')).length == 115, '23 indicadores × 5 niveles');
  await p.evaluate(() => { window.__marca = document.querySelector('.nv'); });
  for (const bt of await p.$$('.nv.n0')) await bt.click();
  prueba((await p.textContent('#cTotal')) == '100', 'todo excelente = 100, dio ' + (await p.textContent('#cTotal')));
  prueba(await p.evaluate(() => window.__marca === document.querySelector('.nv')), 'cero parpadeo: mismos nodos');
  if (w == 390) await p.screenshot({ path: SAL + '/past-cal.png' });
  await p.click('#listo');

  // grupo 2: todo bueno = 80; quitar uno de 5 pts baja a 76
  await p.click('#lista li:nth-child(2) [data-a=cal]');
  prueba((await p.textContent('#cTotal')) == '0', 'grupo nuevo empieza en 0');
  for (const bt of await p.$$('.nv.n1')) await bt.click();
  prueba((await p.textContent('#cTotal')) == '80', 'todo bueno = 80, dio ' + (await p.textContent('#cTotal')));
  await p.click('.nv.n1');
  prueba((await p.textContent('#cTotal')) == '76', 'quitar uno baja a 76, dio ' + (await p.textContent('#cTotal')));
  await p.click('#listo');

  // grupo 3: parcial
  await p.click('#lista li:nth-child(3) [data-a=cal]');
  for (const bt of (await p.$$('.nv.n2')).slice(0, 5)) await bt.click();
  await p.click('#listo');
  prueba((await p.textContent('#lista li:nth-child(3) small')).startsWith('Faltan'), 'avisa que faltan');
  if (w == 390) await p.screenshot({ path: SAL + '/past-inicio.png', fullPage: true });

  // se guarda
  await p.reload(); await p.waitForTimeout(200);
  prueba((await p.$$eval('#lista li', (l) => l.length)) == 3 && (await p.inputValue('#juez')) == 'Maestra Ana', 'se guarda al recargar');

  await p.click('#irRes'); await p.waitForTimeout(100);
  prueba((await p.textContent('#tabla tbody tr:first-child')).includes('Los pastores'), 'primer lugar correcto');
  if (w == 390) await p.screenshot({ path: SAL + '/past-res.png', fullPage: true });

  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#excel')]);
  const ruta = await d.path();
  const csv = (await import('fs')).readFileSync(ruta, 'utf8');
  prueba(csv.includes('Los pastores') && csv.includes('"100"'), 'CSV con resultados');

  // otro juez: todo excelente salvo dos indicadores → 89.6; promedio con 100 = 94.8
  const ids = await p.evaluate(() => [...new Set([...document.querySelectorAll('.nv')].map((x) => x.dataset.ind))]);
  const notas = Object.fromEntries(ids.map((k) => [k, 0]));
  notas.actuacion0 = 4; notas.memoria0 = 2;
  const otro = { tipo: 'pastorela-juez', v: 1, juez: 'Profe Luis', grupos: [{ nombre: '5.2 · los  pastores', notas, obs: {}, general: '' }] };
  await p.setInputFiles('#importar', { name: 'luis.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(otro)) });
  await p.waitForTimeout(200);
  const t1 = await p.textContent('#tabla tbody tr:first-child td:nth-child(3)');
  prueba(t1 == '94.8', 'promedio de 2 jueces = 94.8, dio ' + t1);

  // desbordes
  for (const v of ['vInicio', 'vCal', 'vRes']) {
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
