/* LA PRUEBA DE ESTRÉS (Carlos, 1 dic: «una revisión completita de punta a punta… texto que se sale, texto muy grande, texto
   que se corta, recuadros que no quedan, sobrecargar de texto la página para ver cómo se desborda»).
   Recorre los 12 temas con cada objeto, los deslizadores en sus extremos, solo y comparando, en cuatro pantallas, y mide:
   · que nada se salga de la pantalla ni de su caja (texto cortado sin puntos suspensivos)
   · que ningún número diga NaN, undefined o Infinity
   · que no haya errores de consola.
     node fisica/pruebas-estres.mjs     (con el servidor del repo en :8765) */
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765';
let ok = 0, mal = 0; const sí = (c, t) => { c ? ok++ : mal++; console.log(c ? '✓' : '✗', t); };
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const PANTALLAS = [[320, 640], [390, 844], [768, 1024], [1366, 768]];
const OBJETOS = ['balon', 'camion', 'persona', 'vaca', 'beisbol'];
/* lo que se mide en la página: desbordes y textos raros */
const revisar = (p) => p.evaluate(() => {
  const W = innerWidth, malos = [], raros = [];
  if(document.documentElement.scrollWidth > W + 1) malos.push('página ' + document.documentElement.scrollWidth);
  for(const el of document.querySelectorAll('main *')){
    if(!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue; const r = el.getBoundingClientRect(); if(!r.width) continue;
    const enFila = el.closest('.temas'); if(enFila && getComputedStyle(enFila).overflowX === 'auto') continue;
    if(r.right > W + 1 || r.left < -1) malos.push(`${el.id || el.className || el.tagName} sale ${Math.round(r.left)}→${Math.round(r.right)}`);
    const cs = getComputedStyle(el);
    /* texto cortado: más ancho que su caja, sin «…» que avise */
    if(el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') malos.push(`${el.className || el.tagName} «${el.textContent.trim().slice(0, 24)}» cortado`);
    if(/^(B|TD|OUTPUT|SPAN|SMALL)$/.test(el.tagName) && /NaN|undefined|Infinity|\[object/.test(el.textContent)) raros.push(el.textContent.trim().slice(0, 30));
  }
  /* una tarjeta de medida no debe partirse ni salirse de su rejilla */
  for(const t of document.querySelectorAll('.tile')){ if(!t.offsetParent) continue; for(const v of t.querySelectorAll('b span, b small')){ if(v.offsetParent && v.getBoundingClientRect().right > t.getBoundingClientRect().right - 2) malos.push(`medida «${t.querySelector('.tl').textContent}» no cabe (${v.textContent})`); } }
  return { malos: [...new Set(malos)].slice(0, 6), raros: [...new Set(raros)].slice(0, 4) };
});
for(const [w, h] of PANTALLAS){
  const p = await b.newPage({ viewport: { width: w, height: h } }), errores = [];
  p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if(m.type() === 'error' && !/favicon/.test(m.text())) errores.push(m.text()); });
  await p.goto(BASE + '/fisica/', { waitUntil: 'networkidle' }); await p.waitForFunction(() => window.__fisica);
  const temas = await p.evaluate(() => Object.keys(__fisica.TEMAS)); let n = 0, fallas = [];
  for(const m of temas) for(const cmp of [false, true]){
    const objs = await p.evaluate((m) => __fisica.TEMAS[m].objeto ? null : [null], m) ? [null] : OBJETOS;
    for(const o of objs) for(const extremo of ['min', 'max']){
      await p.evaluate(([m, cmp, o, extremo]) => { const F = __fisica; F.cambiarModo(m); F.alternarComparar(cmp); if(cmp) F.elegirLado('A');
        if(o) F.S.X.A.objeto = o; if(o && cmp) F.S.X.B.objeto = o === 'camion' ? 'beisbol' : 'camion';
        for(const inp of document.querySelectorAll(`#params [data-modo="${m}"] input`)){ inp.value = extremo === 'min' ? inp.min : inp.max; inp.dispatchEvent(new Event('input')); }
        F.preparar(); F.S.t = Math.min(F.S.sim.A.tFin, 3); F.pintar(); }, [m, cmp, o, extremo]);
      const r = await revisar(p); n++;
      if(r.malos.length || r.raros.length) fallas.push(`${m}${cmp ? '·cmp' : ''}${o ? '·' + o : ''}·${extremo}: ${[...r.malos, ...r.raros.map((x) => 'raro «' + x + '»')].join(' | ')}`);
    }
  }
  sí(!fallas.length, `${w}×${h}: ${n} combinaciones sin desbordes ni textos raros${fallas.length ? '\n    ' + fallas.slice(0, 8).join('\n    ') + (fallas.length > 8 ? `\n    … y ${fallas.length - 8} más` : '') : ''}`);
  sí(!errores.length, `${w}×${h}: cero errores de consola${errores.length ? ': ' + [...new Set(errores)].slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close(); console.log(`${ok} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
