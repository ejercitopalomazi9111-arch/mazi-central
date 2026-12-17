import { createRequire } from 'module'; import fs from 'fs';
/* Porra dentro de MAZI HUB (Carlos, 17 dic): abre en el menú, no pide cámara ni se vuelve capa hasta «Empezar».
   Tauri de mentira; necesita el servidor de pruebas en 127.0.0.1:8761 (python3 -m http.server 8761 desde la raíz). */
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 560, height: 680 }, permissions: ['camera','microphone'] });
await ctx.addInitScript(() => { window.__llamadas = []; window.__camaras = 0; const o = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (c) => { window.__camaras++; return o(c); };
  window.__TAURI__ = { core: { invoke: (n, a) => { window.__llamadas.push(n + ' ' + JSON.stringify(a || {})); return Promise.resolve(); } } }; });
const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('http://127.0.0.1:8761/porra/index.html?hub=1'); await p.waitForTimeout(4000);
const ok = (c, m) => console.log((c ? '✓ ' : '✗ ') + m);
let r = await p.evaluate(() => ({ menu: !document.getElementById('inicio').hidden, cerrar: !document.getElementById('cerrarHub').hidden, cams: window.__camaras, ll: window.__llamadas.slice() }));
ok(r.menu, 'abre en el menú'); ok(r.cerrar, 'trae Cerrar'); ok(r.cams === 0, 'no pide cámara ni micro antes de Empezar (' + r.cams + ')'); ok(!r.ll.some((x) => /atravesar|capa/.test(x)), 'no se vuelve capa sola: ' + r.ll.join(', '));
await p.screenshot({ path: '/tmp/hub-menu.png' });
await p.click('#empezar'); await p.waitForTimeout(3000);
r = await p.evaluate(() => ({ cams: window.__camaras, ll: window.__llamadas.slice() }));
ok(r.ll.includes('porra_capa {"si":true}'), 'al Empezar se vuelve capa'); ok(r.cams > 0, 'ya pide la cámara');
await p.evaluate(() => document.getElementById('bApagar').click()); await p.waitForTimeout(500);
r = await p.evaluate(() => ({ ll: window.__llamadas.slice(), menu: !document.getElementById('inicio').hidden }));
ok(r.ll.includes('porra_capa {"si":false}') && r.menu, 'al apagar regresa al menú');
await p.evaluate(() => document.getElementById('cerrarHub').click()); await p.waitForTimeout(300);
r = await p.evaluate(() => window.__llamadas.slice()); ok(r.includes('porra_modo {"modo":"apagada"}'), 'Cerrar apaga Porra');
ok(!err.length, 'sin errores ' + err.join(' | ')); await b.close();
