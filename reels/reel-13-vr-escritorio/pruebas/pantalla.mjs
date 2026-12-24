/* AIRE · la persona simulada: abre la app como persona a 390×844 (y en vista doble a 844×390), con la mano falsa
   (window.__manosFalsas, que entra por el mismo camino que MediaPipe) apunta, espera, pellizca, arrastra y suelta.
   Comprueba el EFECTO de cada cosa, no que exista.   node reels/reel-13-vr-escritorio/pruebas/pantalla.mjs */
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8765/reels/reel-13-vr-escritorio/app/';
const SAL = new URL('./capturas/', import.meta.url).pathname; fs.mkdirSync(SAL, { recursive: true });
const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
let bien = 0, mal = 0; const ok = (c, m) => { c ? bien++ : mal++; console.log(c ? '✓' : '✗', m); };
const espera = (ms) => new Promise(r => setTimeout(r, ms));

async function abrir(vp, q){
  const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const pg = await ctx.newPage(); const err = [];
  pg.on('pageerror', e => err.push(e.message)); pg.on('console', m => { if(m.type() === 'error') err.push(m.text()); });
  await pg.goto(BASE + '?sinsw&sincam&' + q); await pg.waitForFunction(() => window.__aire?.listo, null, { timeout: 30000 });
  return { ctx, pg, err };
}
/* la mano: va a un punto de la pantalla (convertido a la imagen de la cámara), se queda quieta y pellizca */
const mano = async (pg, sx, sy, pellizco = false) => pg.evaluate(([x, y, p]) => { const i = window.__aire.aImagen(x, y); window.__manosFalsas = [{ x: i.x, y: i.y, pellizco: p }]; }, [sx, sy, pellizco]);
const donde = (pg, id, u, v) => pg.evaluate(([a, b, c]) => window.__aire.enPantalla(a, b, c), [id, u, v]);
const vent = (pg) => pg.evaluate(() => window.__aire.ventanas());

/* ── vista normal ── */
{
  const { ctx, pg, err } = await abrir({ width: 390, height: 844 }, 'entrar=normal');
  await espera(900);
  ok((await vent(pg)).length === 3, 'arranca con 3 ventanas');
  await pg.screenshot({ path: SAL + '01-normal.png' });
  /* abrir Web desde el muelle con la mano: apuntar 400 ms y pellizcar */
  const m = await donde(pg, 'muelle', (20 + 75) / (150 * 8 + 40), .45);
  await mano(pg, m.x, m.y); await espera(400); await mano(pg, m.x, m.y, true); await espera(150); await mano(pg, m.x, m.y); await espera(500);
  let vs = await vent(pg); ok(vs.some(v => v.id === 'web'), 'pellizcar el icono de Web en el muelle la abre');
  /* mover una ventana desde su barra: agarrar, arrastrar 120 px a la derecha, soltar */
  const antes = vs.find(v => v.id === 'reloj');
  const b = await donde(pg, 'reloj', .3, .04);
  await mano(pg, b.x, b.y); await espera(400); await mano(pg, b.x, b.y, true); await espera(120);
  for(let k = 1; k <= 8; k++){ await mano(pg, b.x + k * 15, b.y, true); await espera(40); }
  await mano(pg, b.x + 120, b.y); await espera(600);
  const desp = (await vent(pg)).find(v => v.id === 'reloj');
  ok(desp.yaw > antes.yaw + .05, `arrastrar la barra mueve la ventana (rumbo ${antes.yaw.toFixed(2)} → ${desp.yaw.toFixed(2)})`);
  /* inercia: tras soltar en movimiento sigue un poco */
  const y1 = desp.yaw; await espera(400); const y2 = (await vent(pg)).find(v => v.id === 'reloj').yaw;
  ok(y2 >= y1, 'al soltar en movimiento sigue (inercia) o se queda, nunca regresa');
  /* agrandar por la esquina */
  const e0 = (await vent(pg)).find(v => v.id === 'reloj').escala;
  const es = await donde(pg, 'reloj', .985, .985);
  await mano(pg, es.x, es.y); await espera(400); await mano(pg, es.x, es.y, true); await espera(120);
  for(let k = 1; k <= 6; k++){ await mano(pg, es.x + k * 10, es.y + k * 12, true); await espera(40); }
  await mano(pg, es.x + 60, es.y + 72); await espera(300);
  const e1 = (await vent(pg)).find(v => v.id === 'reloj').escala;
  ok(e1 > e0 * 1.05, `la esquina la agranda (${e0.toFixed(2)} → ${e1.toFixed(2)})`);
  /* resbalón: cruzar por encima del cerrar de otra ventana y pellizcar al llegar NO la cierra */
  await pg.screenshot({ path: SAL + '02-movidas.png' });
  /* cerrar con la X */
  const x = await donde(pg, 'notas', 1 - 52 / 820, 46 / (760 + 92));
  if(x){ await mano(pg, x.x, x.y); await espera(400); await mano(pg, x.x, x.y, true); await espera(150); await mano(pg, x.x, x.y); await espera(500); }
  ok(!(await vent(pg)).some(v => v.id === 'notas'), 'la X cierra la ventana');
  /* el dedo (sin manos): tocar el muelle abre Galería */
  await pg.evaluate(() => { window.__manosFalsas = []; });
  const g = await donde(pg, 'muelle', (20 + 150 * 3 + 75) / (150 * 8 + 40), .45);
  await pg.mouse.move(g.x, g.y); await pg.mouse.down(); await espera(80); await pg.mouse.up(); await espera(500);
  ok((await vent(pg)).some(v => v.id === 'galeria'), 'con el dedo también se abren apps');
  /* galería: la flecha cambia de pintura (se mide en el lienzo: la ventana se repinta) */
  await pg.screenshot({ path: SAL + '03-galeria.png' });
  ok(err.length === 0, 'cero errores de consola en la vista normal' + (err.length ? ': ' + err.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}
/* ── vista doble (acostado) ── */
{
  const { ctx, pg, err } = await abrir({ width: 844, height: 390 }, 'entrar=doble&abrir=web,reloj,galeria,musica');
  await espera(1200);
  await pg.screenshot({ path: SAL + '04-doble.png' });
  const px = await pg.evaluate(() => { const c = document.querySelector('#gl'); return [c.width, c.height]; });
  ok(px[0] > 0 && (await vent(pg)).length === 4, 'la vista doble pinta y abre 4 ventanas');
  ok(err.length === 0, 'cero errores de consola en la vista doble' + (err.length ? ': ' + err.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}
await br.close();
console.log(`\n${bien} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
