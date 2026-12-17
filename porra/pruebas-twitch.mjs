import { createRequire } from 'module';
/* El Modo Twitch (Carlos, 17 dic): nada inventado en pantalla y música propia; y el letrero de «vuelvo» cabe en todo.
   Necesita el servidor de pruebas en 127.0.0.1:8761 (python3 -m http.server 8761 desde la raíz). */
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] });
const ok = (c, m) => console.log((c ? '✓ ' : '✗ ') + m);
let ctx = await b.newContext({ viewport: { width: 1100, height: 680 }, permissions: ['camera','microphone'] }); let p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('http://127.0.0.1:8761/porra/index.html'); await p.evaluate(() => localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, npc: 'mucho', licencia: 'canciones', avatar: 'cara', v: 2 }))); await p.reload();
await p.click('#bTwitch');
const r0 = await p.evaluate(() => ({ g: JSON.parse(localStorage.getItem('porra.ajustes')), dis: document.querySelector('.seg[data-aj=npc] [data-v=mucho]').disabled }));
ok(r0.g.twitch && r0.g.npc === 'nada' && r0.g.licencia === 'stream' && r0.dis, 'Modo Twitch: sin gente inventada, música propia y bloqueado');
await p.click('#empezar'); await p.waitForTimeout(9000);
const r = await p.evaluate(() => { const v = [...document.querySelectorAll('*')].find((e) => /viendo$/.test(e.textContent || '') && !e.children.length); return { verVisible: !!v && !v.hidden && v.offsetParent !== null, msgs: document.querySelectorAll('.p-msg').length, alertas: document.querySelectorAll('.p-alerta,.p-al').length, lic: window.porra.aj.licencia }; });
ok(!r.verVisible, 'no enseña espectadores inventados'); ok(r.msgs === 0, 'no hay chat inventado (' + r.msgs + ')'); ok(r.lic === 'stream', 'clips con música propia');
await p.evaluate(() => window.porra.escena.brb('arte/chicas/kiki-1.webp', 'Fui por unas papas, no te vayas')); await p.waitForTimeout(1200);
const caja = await p.evaluate(() => { const r = document.querySelector('.p-brb').getBoundingClientRect(), hijos = [...document.querySelectorAll('.p-brb > *')].map((e) => e.getBoundingClientRect()); return { top: Math.min(...hijos.map((h) => h.top)), bot: Math.max(...hijos.map((h) => h.bottom)), h: innerHeight }; });
ok(caja.top >= 0 && caja.bot <= caja.h, `el letrero de vuelvo cabe en 1100×680 (${Math.round(caja.top)}–${Math.round(caja.bot)})`);
await p.screenshot({ path: '/tmp/brb-ventana.png' });
for (const [w, h] of [[1366, 768], [390, 844], [640, 420]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);
  const c = await p.evaluate(() => { const hijos = [...document.querySelectorAll('.p-brb > *')].filter((e) => !e.hidden).map((e) => e.getBoundingClientRect()); return [Math.min(...hijos.map((x) => x.top)), Math.max(...hijos.map((x) => x.bottom)), innerHeight, Math.max(...hijos.map((x) => x.right)), innerWidth]; });
  ok(c[0] >= 0 && c[1] <= c[2] && c[3] <= c[4], `cabe en ${w}×${h}`); }
ok(!err.length, 'sin errores ' + err.join(' | ')); await b.close();
