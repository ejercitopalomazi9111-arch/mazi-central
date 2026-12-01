/* EL SIMULADOR DE LA APP en un navegador de verdad (1 dic, Carlos: «una sola pantalla… todas las estadísticas al mismo
   tiempo… las gráficas… que yo pueda seleccionar cuál se queda y cuál se va… comparar dos objetos… a todo ponle
   aceleración»). Mide lo que se ve, no lo que dice el código:
   · en los 11 temas, solo y comparando: cero errores, nada se sale de la pantalla, la aceleración sale en medidas y gráfica;
   · todas las gráficas del tema se ven a la vez y se quitan y ponen sin recrear nada (regla 13);
   · comparar: B corre con el mismo reloj, la caída de la piedra contra el balón da un ganador con números;
   · deslizar sobre una gráfica lleva todo a ese instante; en computadora todo cabe sin bajar la página.
     node fisica/pruebas-pantalla.mjs     (con el servidor del repo en :8765) */
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765';
let ok = 0, mal = 0; const sí = (c, t) => { c ? ok++ : mal++; console.log(c ? '✓' : '✗', t); };
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const TEMAS = ['parabolico', 'vertical', 'caida', 'mrua', 'mru', 'circular', 'plano', 'pendulo', 'resorte', 'choque', 'cohete', 'solar'];

async function abrir(w, h){
  const p = await b.newPage({ viewport: { width: w, height: h } }), errores = [];
  p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if(m.type() === 'error' && !/favicon/.test(m.text())) errores.push(m.text()); });
  await p.goto(BASE + '/fisica/', { waitUntil: 'networkidle' }); await p.waitForFunction(() => window.__fisica);
  return { p, errores };
}
/* lo que se sale de lado: la página y cada elemento visible contra la pantalla */
const desborde = (p) => p.evaluate(() => { const W = innerWidth, fuera = [];
  if(document.documentElement.scrollWidth > W + 1) fuera.push('página ' + document.documentElement.scrollWidth);
  for(const el of document.querySelectorAll('main *')){ if(el.closest('.temas') && getComputedStyle(el.closest('.temas')).overflowX === 'auto') continue; const r = el.getBoundingClientRect(); if(!r.width || getComputedStyle(el).visibility === 'hidden') continue; if(r.right > W + 1 || r.left < -1) fuera.push((el.id || el.className || el.tagName) + ' ' + Math.round(r.left) + '→' + Math.round(r.right)); }
  return fuera.slice(0, 4); });

/* ═══ TELÉFONO ═══ */
{ const { p, errores } = await abrir(390, 844);
  for(const cmp of [false, true]) for(const m of TEMAS){
    await p.evaluate(([m, c]) => { __fisica.cambiarModo(m); __fisica.alternarComparar(c); if(m !== 'solar') __fisica.lanzar(); }, [m, cmp]);
    await p.waitForTimeout(m === 'solar' ? 300 : 900);
    const d = await p.evaluate(() => { const S = __fisica.S, vis = (el) => el && el.offsetParent !== null;
      const tiles = [...document.querySelectorAll('#tiles .tiles:not(.oculto) .tile')].filter(vis), graf = [...document.querySelectorAll('#grafs .gcard')].filter(vis);
      return { tiles: tiles.length, acel: tiles.filter((t) => t.classList.contains('a')).length, conB: tiles.every((t) => !t.querySelector('.vb').classList.contains('oculto')), graf: graf.length,
        acelGraf: graf.some((g) => /Aceleración/.test(g.querySelector('h3').textContent)), t: S.t, vacias: tiles.filter((t) => !t.querySelector('.va').textContent.trim()).length,
        filas: [...document.querySelectorAll('#res tr:not(.oculto)')].length }; });
    const fuera = await desborde(p);
    sí(d.tiles >= 7 && d.acel >= 1 && d.vacias === 0 && d.acelGraf && d.graf >= 4 && (!cmp || d.conB) && d.filas >= 4 && !fuera.length,
      `${m}${cmp ? ' · comparando' : ''}: ${d.tiles} medidas (${d.acel} de aceleración), ${d.graf} gráficas a la vez, ${d.filas} resultados${fuera.length ? ' · SE SALE: ' + fuera.join(', ') : ''}`);
  }
  /* cambiar de tema SIN dejar de comparar (así tronaba: «Cannot read properties of undefined (reading '_t')») */
  for(const m of ['caida', 'pendulo', 'cohete', 'solar', 'mrua']) await p.evaluate((m) => __fisica.cambiarModo(m), m);
  sí(await p.evaluate(() => __fisica.S.comparar && !!__fisica.S.sim.B), 'cambiar de tema mientras comparas sigue comparando, sin tronar');
  sí(errores.length === 0, `cero errores de consola en los 24 recorridos${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);

  /* comparar: el balón contra la piedra en caída libre, con aire */
  await p.evaluate(() => { __fisica.alternarComparar(false); __fisica.cambiarModo('caida'); __fisica.alternarComparar(true); });
  const v = await p.evaluate(() => ({ txt: document.querySelector('#veredicto').textContent, A: __fisica.S.sim.A.tPrimero, B: __fisica.S.sim.B.tPrimero, oA: __fisica.S.X.A.objeto, oB: __fisica.S.X.B.objeto }));
  sí(v.oA === 'balon' && v.oB === 'piedra' && v.B < v.A && /Piedra llega primero al piso/.test(v.txt), `comparar: «${v.txt}»`);
  /* ajustar B no toca A */
  await p.evaluate(() => { __fisica.elegirLado('B'); const i = document.querySelector('#p-caida-h'); i.value = 40; i.dispatchEvent(new Event('input')); });
  const hs = await p.evaluate(() => [__fisica.S.X.A.p.caida.h, __fisica.S.X.B.p.caida.h]);
  sí(hs[0] === 20 && hs[1] === 40, `el deslizador con B elegido mueve sólo a B (A ${hs[0]} m, B ${hs[1]} m)`);
  await p.evaluate(() => __fisica.elegirLado('A'));
  sí(await p.evaluate(() => +document.querySelector('#p-caida-h').value === 20), 'al volver a A el deslizador enseña el valor de A');

  /* quitar y poner gráficas: los mismos nodos, sin recrear nada */
  await p.evaluate(() => { window.__antes = [...document.querySelectorAll('#grafs .gcard, #grafs canvas, .tile')]; });
  await p.click('#verGraf button[data-k="vel"]');
  sí(await p.evaluate(() => document.querySelector('#verGraf button[data-k="vel"]').getAttribute('aria-pressed') === 'false' && __fisica.grafs.vel.card.classList.contains('oculto')), 'tocar «Velocidad» quita su gráfica');
  await p.click('#verGraf button[data-k="vel"]');
  sí(await p.evaluate(() => !__fisica.grafs.vel.card.classList.contains('oculto')), 'tocarla otra vez la regresa');
  await p.click('#grafs .gcard:not(.oculto) .ghead button');
  sí(await p.evaluate(() => document.querySelectorAll('#grafs .gcard.oculto').length >= 1), 'la × de la tarjeta también la quita');
  await p.evaluate(() => { for(const b of document.querySelectorAll('#verGraf button:not(.on):not(.oculto)')) b.click(); });
  await p.evaluate(() => __fisica.lanzar()); await p.waitForTimeout(1200);
  sí(await p.evaluate(() => __antes.every((n) => n.isConnected)), 'después de quitar, poner y correr, todas las tarjetas y lienzos son los mismos nodos (cero parpadeo)');

  /* deslizar sobre una gráfica lleva todo a ese instante */
  await p.evaluate(() => { __fisica.S.corriendo = false; __fisica.cambiarModo('parabolico'); });
  await p.evaluate(() => __fisica.grafs.pos.card.scrollIntoView({ block: 'center' }));
  const caja = await p.evaluate(() => { const r = __fisica.grafs.pos.cv.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  await p.mouse.move(caja.x + 40 + (caja.w - 50) * .5, caja.y + caja.h / 2); await p.mouse.down(); await p.mouse.up();
  const tr = await p.evaluate(() => ({ t: __fisica.S.t, fin: __fisica.S.sim.A.tFin, vivo: document.querySelector('#medT').textContent }));
  sí(Math.abs(tr.t - tr.fin * .5) < tr.fin * .06 && /t = /.test(tr.vivo), `tocar a la mitad de la gráfica lleva a t = ${tr.t.toFixed(2)} s (la mitad de ${tr.fin.toFixed(2)} s) y las medidas lo siguen`);
  /* la aceleración de la caída sin aire es g, y la del tiro con aire es más que g al subir */
  await p.evaluate(() => { __fisica.cambiarModo('caida'); });
  const ac = await p.evaluate(() => { const S = __fisica.S; S.X.A.aire = 0; __fisica.preparar(); return __fisica.enSerie('A', .5).a; });
  sí(Math.abs(ac - 9.81) < .01, `caída sin aire: a = ${ac.toFixed(3)} m/s² = g`);
  await p.close();
}

/* ═══ COMPUTADORA: todo en una pantalla sin bajar ═══ */
for(const [w, h] of [[1366, 768], [1280, 720], [1920, 1080]]){
  const { p, errores } = await abrir(w, h);
  await p.evaluate(() => { __fisica.cambiarModo('parabolico'); __fisica.alternarComparar(true); __fisica.lanzar(); }); await p.waitForTimeout(800);
  const d = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), vis = (el) => el.offsetParent !== null;
    return { alto: document.documentElement.scrollHeight, escena: r('#escena'), grafs: [...document.querySelectorAll('#grafs .gcard')].filter(vis).map((g) => g.getBoundingClientRect()).filter((q) => q.bottom <= innerHeight).length,
      tiles: [...document.querySelectorAll('#tiles .tiles:not(.oculto) .tile')].filter((t) => t.getBoundingClientRect().bottom <= innerHeight).length }; });
  const fuera = await desborde(p);
  sí(d.alto <= h + 1 && d.escena.height >= 180 && d.grafs >= 2 && d.tiles >= 8 && !fuera.length && !errores.length,
    `${w}×${h}: la página no baja (${d.alto} px), escena de ${Math.round(d.escena.height)} px, ${d.grafs} gráficas y ${d.tiles} medidas a la vista${fuera.length ? ' · SE SALE ' + fuera.join(', ') : ''}${errores.length ? ' · ' + errores[0] : ''}`);
  await p.close();
}
await b.close();
console.log(`${ok} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
