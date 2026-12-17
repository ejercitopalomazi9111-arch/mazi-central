// node porra/pruebas-salida.mjs — Porra completa en el teléfono y la compu sólo repite (salida.html), por un relevo de
// mentira que hace lo mismo que el espejo de La Sala. Revisa que la compu no abra cámara ni micrófono, que reciba la
// cámara ya pintada, el chat, las alertas, lo tachado, la carta del clip (entra y se va) y el sonido, y que el teléfono
// se quede callado.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const BASE = process.env.URL || 'http://127.0.0.1:8761/porra/';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const salas = new Map();
await ctx.routeWebSocket(/relevo\.prueba/, (ws) => {
  const u = new URL(ws.url()), codigo = u.pathname.split('/').pop(), rol = u.searchParams.get('rol') === 'operador' ? 'operador' : 'visor';
  const s = salas.get(codigo) || { visor: new Set(), operador: new Set() }; salas.set(codigo, s); s[rol].add(ws);
  const gente = () => { const m = JSON.stringify({ tipo: 'gente', visores: s.visor.size, operadores: s.operador.size }); for (const w of [...s.visor, ...s.operador]) try { w.send(m); } catch {} };
  ws.onMessage((m) => { if (rol === 'operador' && typeof m !== 'string') return; for (const w of s[rol === 'visor' ? 'operador' : 'visor']) try { w.send(m); } catch {} });
  ws.onClose(() => { s[rol].delete(ws); gente(); });
  gente();
});
await ctx.addInitScript(() => { globalThis.PORRA_RELEVO = 'wss://relevo.prueba/espejo';
  /* cuántas veces pide cámara o micrófono cada página */
  const g = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices); window.__pidio = 0; if (g) navigator.mediaDevices.getUserMedia = (c) => { window.__pidio++; return g(c); }; });
const errores = [];
const pc = await ctx.newPage(); await pc.setViewportSize({ width: 1366, height: 768 }); pc.on('pageerror', (e) => errores.push('compu: ' + e.message));
await pc.goto(BASE + 'salida.html'); await espera(800);
ok(await pc.locator('#qr svg').count() === 1, 'la compu enseña el QR');
const liga = await pc.textContent('#liga'); ok(/index\.html\?salida=[a-z0-9]{24}$/.test(liga), 'la liga lleva el código de 24');
const tel = await ctx.newPage(); await tel.setViewportSize({ width: 390, height: 844 }); tel.on('pageerror', (e) => errores.push('tel: ' + e.message));
await tel.goto(liga.replace(/^https?:\/\/[^/]+\/porra\//, BASE));
await tel.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, gags: false, frecuencia: 'poco', npc: 'normal', subs: false, perfil: 'todo', v: 2 })); localStorage.removeItem('porra.conexiones'); });
await tel.reload(); await espera(600);
ok(await tel.evaluate(() => !location.search.includes('salida') && localStorage.getItem('porra.salida')?.length === 24), 'el teléfono guarda la pareja y limpia la barra');
ok(!(await tel.locator('#bCompu0').isHidden()), 'el teléfono dice que manda a la compu');
await tel.click('#empezar');
await pc.waitForFunction(() => window.salida.escena.panel && window.salida.escena.videoVivo?.videoWidth > 0, null, { timeout: 20000 }).catch(() => {});
ok(await pc.evaluate(() => window.salida.escena.videoVivo?.videoWidth > 0), 'la compu recibe la cámara ya pintada');
ok(await pc.evaluate(() => document.querySelector('#espera').hidden), 'al conectar se quita el letrero del QR');
ok(await pc.evaluate(() => window.__pidio) === 0, 'la compu no abre ni cámara ni micrófono');
ok(await tel.evaluate(() => !!window.porra.escena.salidaAudio && window.porra.escena.sinVoz), 'el teléfono manda el sonido y se queda callado');
await espera(1500);
ok(await pc.evaluate(() => (document.querySelector('#sonido').srcObject?.getAudioTracks().length || 0) > 0), 'a la compu le llega el sonido');
/* el chat, las alertas y lo tachado */
await tel.evaluate(() => { const e = window.porra.escena; window.__m = e.comentar({ texto: 'hola desde el teléfono', ingles: 'hi', de: { nombre: 'Lalo', color: '#ff0', red: 'twitch', marca: ['TW', '#9146ff'], real: true } }); e.alerta({ arriba: 'Ana donó $50', abajo: 'saludos' }); });
await pc.waitForFunction(() => [...document.querySelectorAll('.p-msg')].some((x) => x.textContent.includes('hola desde el teléfono')), null, { timeout: 5000 }).catch(() => {});
ok(await pc.evaluate(() => [...document.querySelectorAll('.p-msg')].some((x) => x.textContent.includes('hola desde el teléfono') && x.querySelector('.red img'))), 'el mensaje sale en la compu con el logo de su red');
ok(await pc.evaluate(() => !!document.querySelector('.p-alerta')), 'la alerta sale en la compu');
await tel.evaluate(() => window.porra.escena.tachar(window.__m)); await espera(500);
ok(await pc.evaluate(() => [...document.querySelectorAll('.p-msg.borrado')].length > 0), 'lo que se tacha en el teléfono se tacha en la compu');
/* un clip: la carta entra en la compu con video y se va al terminar */
await tel.evaluate(() => { const s = window.porra.stream; if (s) for (const k in s.prox) s.prox[k] = 1e9; });
await tel.evaluate(() => { const d = window.porra; d.ultimoClip = 0; d.hacer({ tipo: 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: 'edit5' }); });
await pc.waitForSelector('.p-carta video', { timeout: 40000 }).catch(() => {});
ok(await pc.locator('.p-carta video').count() === 1, 'la carta del clip entra en la compu con su video');
await espera(1500); ok(await pc.evaluate(() => document.querySelector('.p-carta video')?.videoWidth > 0), 'el video del clip se está viendo');
await pc.screenshot({ path: process.env.FOTO || '/tmp/porra-salida.png' });
await tel.screenshot({ path: (process.env.FOTO || '/tmp/porra-salida.png').replace('.png', '-tel.png') });
await pc.waitForFunction(() => !document.querySelector('.p-carta'), null, { timeout: 30000 }).catch(() => {});
ok(await pc.locator('.p-carta').count() === 0, 'al terminar el clip, la carta se va de la compu');
/* si el teléfono apaga, la compu lo dice */
await tel.evaluate(() => window.porra.apagar()); await espera(2500);
ok(/cort|Esperando/.test(await pc.textContent('#estado')), 'si el teléfono se apaga, la compu lo dice');
ok(!errores.length, 'sin errores' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
