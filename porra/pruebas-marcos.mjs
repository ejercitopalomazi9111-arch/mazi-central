// node porra/pruebas-marcos.mjs — el rectángulo con las manos: dos manos en «L» de mentira (21 puntos cada una) hacen el
// marco, sale un filtro, el chat reacciona, cada marco nuevo trae otro filtro, todos los filtros pintan sin tronar y
// rápido, y al bajar las manos se quita.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
await p.goto(URL_); await p.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, gags: false, frecuencia: 'poco', subs: false, v: 2 })); localStorage.removeItem('porra.conexiones'); localStorage.removeItem('porra.salida'); });
await p.reload(); await p.click('#empezar'); await p.waitForTimeout(4000);
ok(await p.evaluate(() => !!window.porra.marcos && window.porra.escena.marcos === window.porra.marcos), 'Porra mira las manos');
/* una mano en «L» (pulgar e índice estirados) y la otra igual, del otro lado y de cabeza */
const r = await p.evaluate(async () => {
  const { rectangulo, esEle } = await import('./motor/marcos.js');
  const izq = [[.30, .70], [.33, .68], [.37, .66], [.41, .65], [.45, .64], [.33, .60], [.33, .52], [.33, .46], [.33, .40], [.30, .60], [.30, .56], [.30, .60], [.30, .63], [.27, .61], [.27, .58], [.27, .61], [.27, .64], [.24, .62], [.24, .59], [.24, .62], [.24, .64]].map(([x, y]) => ({ x, y }));
  const der = izq.map((q) => ({ x: 1 - q.x, y: 1.1 - q.y })), puno = izq.map((q, i) => i > 4 && i % 4 === 0 ? { x: .3, y: .63 } : q);
  window.__manos = { izq, der };
  return { ele: esEle(izq) && esEle(der), puno: esEle(puno), rect: rectangulo([izq, der], 16 / 9), uno: rectangulo([izq], 16 / 9) };
});
ok(r.ele, 'las dos manos en «L» se leen como «L»'); ok(!r.puno, 'una mano con todos los dedos estirados no es «L»');
ok(r.rect && r.rect.w > .1 && r.rect.h > .1, 'dos «L» hacen un rectángulo'); ok(!r.uno, 'con una sola mano no hay marco');
await p.evaluate(() => { const m = window.porra.marcos; m.parar(); const { izq, der } = window.__manos; m.ver([izq, der], 16 / 9); });
await p.waitForTimeout(1200);
const f1 = await p.evaluate(() => window.porra.marcos.filtro?.n);
ok(!!f1, `sale un filtro (${f1})`);
ok(await p.evaluate(() => (window.porra.escena.ultimos || []).some((m) => /MODO|filtro|otra vez|manos/.test(m.t))), 'el chat reacciona al filtro');
await p.screenshot({ path: process.env.FOTO || '/tmp/porra-marco.png' });
/* se baja y se vuelve a hacer: otro filtro */
await p.evaluate(() => window.porra.marcos.ver([], 16 / 9)); await p.waitForTimeout(500); await p.evaluate(() => window.porra.marcos.ver([], 16 / 9));
ok(await p.evaluate(() => window.porra.marcos.rect === null), 'al bajar las manos se quita');
await p.waitForTimeout(1300); await p.evaluate(() => { const { izq, der } = window.__manos; window.porra.marcos.ver([izq, der], 16 / 9); });
const f2 = await p.evaluate(() => window.porra.marcos.filtro?.n); ok(f2 && f2 !== f1, `el siguiente marco trae otro filtro (${f2})`);
/* todos los filtros: pintan sin tronar, cambian la imagen y tardan poco */
const t = await p.evaluate(async () => {
  const { FILTROS } = await import('./motor/marcos.js'); const m = window.porra.marcos, cv = window.porra.escena.cvVivo, g = cv.getContext('2d'), out = [];
  for (const f of FILTROS) { m.filtro = f; m.desde = 0; m.rect = { x: .3, y: .3, w: .4, h: .4 };
    for (let x = 0; x < cv.width; x += 3) { g.fillStyle = `hsl(${(x * 7) % 360} 70% ${30 + (x % 40)}%)`; g.fillRect(x, 0, 3, cv.height); } g.fillStyle = '#fc4'; g.fillRect(cv.width * .42, cv.height * .38, cv.width * .05, cv.height * .3);
    const antes = g.getImageData(cv.width / 2 - 20, cv.height / 2 - 20, 40, 40).data.join();
    const t0 = performance.now(); m.pintar(g, { vw: 640, vh: 360, sx: 0, sy: 0, sw: 640, sh: 360, cw: cv.width, ch: cv.height }, true, 5); const ms = performance.now() - t0;
    out.push({ n: f.n, ms, cambio: g.getImageData(cv.width / 2 - 20, cv.height / 2 - 20, 40, 40).data.join() !== antes }); }
  return out;
});
for (const x of t) ok(x.cambio && x.ms < 25, `${x.n}: cambia la imagen (${x.ms.toFixed(1)} ms)`);
ok(!errores.length, 'sin errores' + (errores.length ? ': ' + errores[0] : ''));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
