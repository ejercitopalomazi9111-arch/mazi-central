// node porra/pruebas-control.mjs — el teléfono maneja Porra por el relevo (uno de mentira que hace lo mismo que el
// espejo de La Sala): se empareja con el código del QR, empieza, bonk, fondo, gente inventada, aviso, y la imagen sólo
// viaja cuando el teléfono la pide (con «No ver», cero cuadros).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const BASE = process.env.URL || 'http://127.0.0.1:8761/porra/';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
/* el relevo: visor (Porra) y operadores (teléfonos) por código; el operador sólo manda texto */
const salas = new Map(); let cuadros = 0;
await ctx.routeWebSocket(/relevo\.prueba/, (ws) => {
  const u = new URL(ws.url()), codigo = u.pathname.split('/').pop(), rol = u.searchParams.get('rol') === 'operador' ? 'operador' : 'visor';
  const s = salas.get(codigo) || { visor: new Set(), operador: new Set() }; salas.set(codigo, s); s[rol].add(ws);
  const gente = () => { const m = JSON.stringify({ tipo: 'gente', visores: s.visor.size, operadores: s.operador.size }); for (const w of [...s.visor, ...s.operador]) try { w.send(m); } catch {} };
  ws.onMessage((m) => { if (rol === 'operador' && typeof m !== 'string') return; if (rol === 'visor' && typeof m !== 'string') cuadros++; for (const w of s[rol === 'visor' ? 'operador' : 'visor']) try { w.send(m); } catch {} });
  ws.onClose(() => { s[rol].delete(ws); gente(); });
  gente();
});
await ctx.addInitScript(() => { globalThis.PORRA_RELEVO = 'wss://relevo.prueba/espejo'; });
const pc = await ctx.newPage(); await pc.setViewportSize({ width: 1366, height: 768 });
const errores = []; for (const x of [pc]) x.on('pageerror', (e) => errores.push(e.message));
await pc.goto(BASE + 'index.html');
await pc.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, gags: false, frecuencia: 'poco', npc: 'normal', perfil: 'todo', v: 2 })); localStorage.removeItem('porra.conexiones'); });
await pc.reload(); await espera(800);
/* el QR de la compu */
await pc.click('#bTel0'); ok(await pc.locator('#qr svg').count() === 1, 'Porra enseña el QR para emparejar');
const liga = await pc.textContent('#telLiga'); ok(/control\.html#[a-z0-9]{24}$/.test(liga), 'la liga trae el código de 24');
await pc.click('#cerrarTel');
const tel = await ctx.newPage(); await tel.setViewportSize({ width: 390, height: 844 }); tel.on('pageerror', (e) => errores.push('tel: ' + e.message));
await tel.goto(liga.replace(/^https?:\/\/[^/]+\/porra\//, BASE)); await espera(1500);
ok(await tel.evaluate(() => !location.hash && localStorage.getItem('porra.control')?.length === 24), 'el teléfono guarda el código y lo quita de la barra');
ok(/Lista/.test(await tel.textContent('#estado')), 'el teléfono ve a Porra: «Lista, sin empezar»');
/* empezar desde el teléfono */
await tel.click('#empezar'); await espera(5000);
ok(await pc.evaluate(() => document.querySelector('#inicio').hidden && window.porra.encendido), 'el teléfono la enciende');
await espera(2500); ok(/En vivo/.test(await tel.textContent('#estado')), 'el teléfono dice «En vivo»');
/* teclas */
await pc.evaluate(() => { const e = window.porra.escena; window.__bonk = 0; const b = e.bonk.bind(e); e.bonk = () => { window.__bonk++; return b(); }; });
await tel.click('[data-o=bonk]'); await espera(600); ok(await pc.evaluate(() => window.__bonk) === 1, 'Bonk desde el teléfono');
await tel.click('[data-o="fondo:fuego"]'); await espera(600); ok(await pc.evaluate(() => window.porra.escena.fx?.tipo) === 'fuego', 'Fuego desde el teléfono');
await tel.click('#npc [data-v=poco]'); await espera(600); ok(await pc.evaluate(() => window.porra.aj.npc) === 'poco', 'cambia la gente inventada');
await tel.fill('#aviso', 'Ahorita vuelvo'); await tel.click('#fAviso button'); await espera(800);
ok(await pc.evaluate(() => (window.porra.escena.ultimos || []).some((m) => m.t === 'Ahorita vuelvo')), 'el aviso sale en el chat de Porra');
await espera(2500); ok((await tel.locator('#chat div').count()) > 0, 'el teléfono ve el chat');
/* una petición le llega al teléfono y «Hecho» la quita */
await pc.evaluate(async () => { const { Mezcla } = await import('./motor/mezcla.js'); const d = window.porra; d.crearComunidad(); d.mezcla ||= new Mezcla({ comunidad: d.comunidad, stream: d.stream, escena: d.escena, director: d }); d.mezcla.pedido({ nombre: 'Ana', red: 'twitch' }, 'Sentadillas', '20 por favor'); });
await tel.waitForSelector('.pedido', { timeout: 5000 }).catch(() => {});
ok(/Sentadillas/.test(await tel.textContent('#pedidos').catch(() => '')), 'la petición le llega al teléfono');
await tel.click('.pedido button').catch(() => {}); await espera(1200);
ok(await pc.evaluate(() => window.porra.mezcla.pedidos.length) === 0, '«Hecho» en el teléfono la quita en la compu');
/* la imagen: con «No ver», ni un cuadro; con «Ver», llegan y se pintan */
cuadros = 0; await espera(2500); ok(cuadros === 0, 'con «No ver» la compu no manda imagen');
await tel.click('#ver [data-v="1"]'); await espera(3000); ok(cuadros >= 3, `con «Ver» llegan cuadros (${cuadros})`);
ok(await tel.evaluate(() => document.querySelector('#pantalla img')?.naturalWidth === 360), 'el teléfono pinta la imagen');
await tel.click('#ver [data-v="0"]'); await espera(800); cuadros = 0; await espera(2000); ok(cuadros === 0, 'al volver a «No ver», deja de mandar');
/* el teléfono como cámara: vertical y horizontal llegan a Porra con esa forma, y al apagarla Porra lo dice */
const forma = () => pc.evaluate(() => { const v = window.porra.video, c = window.porra.escena.cvVivo; return { vw: v?.videoWidth || 0, vh: v?.videoHeight || 0, cw: c?.width, ch: c?.height, tel: !!window.porra.telStream }; });
await tel.click('#camForma [data-v=vertical]');
await pc.waitForFunction(() => window.porra.telStream && window.porra.video?.videoHeight > window.porra.video?.videoWidth, null, { timeout: 15000 }).catch(() => {});
let f = await forma(); ok(f.tel && Math.abs(f.vh / f.vw - 16 / 9) < .02, `vertical: llega parada, 9:16 (${f.vw}×${f.vh})`); ok(f.ch > f.cw, `el cuadro del live se para (${f.cw}×${f.ch})`);
await espera(1500); ok(/EN PORRA/.test(await tel.textContent('#camEstado')), 'el teléfono dice «EN PORRA»');
await tel.screenshot({ path: (process.env.FOTO || '/tmp/porra-control.png').replace('.png', '-cam.png') });
await tel.click('#camForma [data-v=horizontal]');
await pc.waitForFunction(() => window.porra.video?.videoWidth === 1280, null, { timeout: 15000 }).catch(() => {});
f = await forma(); ok(f.vw === 1280 && f.vh === 720 && f.cw > f.ch, `horizontal: llega 1280×720 y el cuadro va acostado (${f.vw}×${f.vh})`);
ok(await pc.evaluate(() => window.porra.rollos.cam.cuadros.length > 5), 'los clips graban de la cámara del teléfono');
await tel.click('#camForma [data-v=apagada]'); await espera(1500);
ok(await pc.evaluate(() => !window.porra.telStream && window.porra.video?.videoWidth === 640), 'al apagarla, Porra regresa a la webcam de la compu');
await pc.evaluate(() => { window.porra.aj.camTel = true; }); await tel.click('#camForma [data-v=vertical]');
await pc.waitForFunction(() => window.porra.telStream, null, { timeout: 15000 }).catch(() => {}); await espera(800);
await tel.click('#camForma [data-v=apagada]'); await espera(1500);
ok(await pc.evaluate(() => window.porra.escena.avisoCam) === 'El teléfono apagó la cámara', 'con «Cámara del teléfono», al apagarla Porra lo dice y espera');
/* en el teléfono no se sale nada de lado y ningún botón es chico */
ok(await tel.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'el control cabe a 390 sin moverse de lado');
ok(await tel.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent).every((x) => x.getBoundingClientRect().height >= 44)), 'ningún botón de menos de 44 px');
await tel.screenshot({ path: process.env.FOTO || '/tmp/porra-control.png', fullPage: true });
/* apagar desde el teléfono */
await tel.click('#apagar'); await espera(1500); ok(await pc.evaluate(() => !window.porra.encendido), 'el teléfono la apaga');
ok(!errores.length, 'sin errores' + (errores.length ? ': ' + errores.slice(0, 2).join(' | ') : ''));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
