// node puente/pruebas-puente.mjs — la PC y el teléfono de punta a punta: relevo (imita sala/servidor/espejo.js),
// WebRTC con imagen de verdad, cabeza, toques, gestos y el ayudante de MAZI HUB (uno de mentiras que apunta lo que recibe).
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { aceptar } from './pruebas/ws-mini.mjs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
let ok = 0, mal = 0; const t = (c, m) => { if(c) ok++; else { mal++; console.log('✗', m); } };
const TIPOS = { '.css': 'text/css', '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.task': 'application/octet-stream' };

/* páginas + relevo en el mismo puerto */
const salas = new Map(); let retraso = 0;   /* ms que tarda el relevo en pasar un recado (Cloudflare de verdad) */
const web = http.createServer((q, r) => {
  const f = join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if(!f.startsWith(RAIZ) || !existsSync(f) || statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
});
web.on('upgrade', (q, s) => {
  const u = new URL(q.url, 'http://x'); const cod = u.pathname.split('/').pop(); const rol = u.searchParams.get('rol') === 'operador' ? 'operador' : 'visor';
  const sala = salas.get(cod) || { visor: [], operador: [] }; salas.set(cod, sala);
  const ws = aceptar(q, s); sala[rol].push(ws);
  const gente = () => { for(const w of [...sala.visor, ...sala.operador]) w.send(JSON.stringify({ tipo: 'gente', visores: sala.visor.length, operadores: sala.operador.length })); };
  ws.alMensaje = (m) => { const d = retraso ? retraso * (0.5 + Math.random()) : 0; for(const w of sala[rol === 'visor' ? 'operador' : 'visor']) d ? setTimeout(() => { try{ w.send(m); }catch{} }, d) : w.send(m); };
  ws.alCerrar = () => { sala[rol] = sala[rol].filter((x) => x !== ws); gente(); };
  gente();
});
await new Promise((ok) => web.listen(0, '127.0.0.1', ok));
const P = web.address().port;

/* el ayudante de mentiras: contesta «hola» y apunta todo */
const recibido = [];
const hub = http.createServer(); hub.on('upgrade', (q, s) => { const ws = aceptar(q, s);
  ws.alMensaje = (m) => { const o = JSON.parse(m); if(o.t === 'hola') ws.send(JSON.stringify({ t: 'hola', version: 'prueba' })); else recibido.push(o);
  if(o.t === 'estado') ws.send(JSON.stringify({ t: 'estado', cpu: 23, ram: 61, bat: 80, carga: true, suena: { titulo: 'Canción de prueba', artista: 'Mazi', tocando: true } }));
  if(o.t === 'matzi'){ ws.send(JSON.stringify({ t: 'matzi', pensando: true }));
    setTimeout(() => ws.send(JSON.stringify({ t: 'matzi', oi: o.audio ? 'abre spotify' : '', texto: 'Va, le doy clic a Eliminar.', detalle: '', hecho: '', confirmar: 'clic Eliminar', audio: null, largoAudio: (o.audio || '').length })), 120); }
  if(o.t === 'limpiar') ws.send(JSON.stringify({ t: 'limpieza', r: { antes: 81, despues: 63, liberado_mb: 900, cerrados: ['GameBar.exe'] } }));
  if(o.t === 'lista') ws.send(JSON.stringify({ t: 'lista', macros: [{ id: 'm1', nombre: 'Abrir todo' }], apps: [{ nombre: 'Rainmeter', ruta: 'C:\\x\\Rainmeter.lnk' }] })); }; });
await new Promise((ok) => hub.listen(0, '127.0.0.1', ok));
const H = hub.address().port;

/* OBS de mentiras (su WebSocket v5 con contraseña): escenas, transmitir y grabar */
const obsPedidos = []; let obsAuth = null;
const obsSrv = http.createServer(); obsSrv.on('upgrade', (q, s) => { const ws = aceptar(q, s);
  ws.send(JSON.stringify({ op: 0, d: { obsWebSocketVersion: '5.5.0', rpcVersion: 1, authentication: { challenge: 'reto', salt: 'sal' } } }));
  ws.alMensaje = async (m) => { const o = JSON.parse(m);
    if(o.op === 1){ obsAuth = o.d.authentication; const { createHash } = await import('node:crypto');
      const b64 = (x) => createHash('sha256').update(x).digest('base64'); const bien = b64(b64('clave-obs' + 'sal') + 'reto');
      if(o.d.authentication !== bien){ ws.close(4009); return; } ws.send(JSON.stringify({ op: 2, d: { negotiatedRpcVersion: 1 } })); return; }
    if(o.op === 6){ obsPedidos.push(o.d); const rd = { GetSceneList: { scenes: [{ sceneName: 'Juego' }, { sceneName: 'Cámara' }] }, GetStreamStatus: { outputActive: false }, GetRecordStatus: { outputActive: true },
        GetInputList: { inputs: [{ inputName: 'Mic', inputKind: 'wasapi_input_capture' }] } }[o.d.requestType] || {};
      ws.send(JSON.stringify({ op: 7, d: { requestType: o.d.requestType, requestId: o.d.requestId, requestStatus: { result: true, code: 100 }, responseData: rd } })); } }; });
await new Promise((ok) => obsSrv.listen(0, '127.0.0.1', ok));
const O = obsSrv.address().port;
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const errores = [];
const conf = (ctx) => ctx.addInitScript(([P, H, O]) => { globalThis.PUENTE_RELEVO = `ws://127.0.0.1:${P}/relevo`; globalThis.PUENTE_AYUDANTE = `ws://127.0.0.1:${H}/puente`;
  globalThis.PUENTE_OBS = `ws://127.0.0.1:${O}`; globalThis.PUENTE_ICE = `http://127.0.0.1:${P}/ice-falso`; }, [P, H, O]);

/* LA PC: getDisplayMedia se sustituye por un lienzo que se mueve (en esta máquina no hay pantalla que compartir) */
const cPC = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cPC);
await cPC.addInitScript(() => { navigator.mediaDevices.getDisplayMedia = async () => {
  const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); let i = 0;
  setInterval(() => { g.fillStyle = `hsl(${i++ * 7 % 360} 70% 45%)`; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.fillRect(i * 9 % 600, 150, 40, 60); }, 33);
  return c.captureStream(30); }; });
const pc = await cPC.newPage(); pc.on('pageerror', (e) => errores.push('pc: ' + e.message));
await pc.goto(`http://127.0.0.1:${P}/puente/pc.html`);
await pc.waitForFunction(() => /^\d{4}$/.test(document.querySelector('#codigo').textContent));
const codigo = await pc.textContent('#codigo');
await pc.waitForFunction(() => document.querySelector('#cHub b').textContent === 'Listo', null, { timeout: 8000 }).catch(() => {});
t((await pc.textContent('#cHub b')) === 'Listo', 'la PC ve a MAZI HUB');
await pc.click('#compartir');
t((await pc.textContent('#cImg b')) === 'Compartiendo', 'la PC comparte imagen');
await pc.screenshot({ path: '/tmp/puente-pc.png', fullPage: true });

/* EL TELÉFONO: iPhone 13 acostado, sin manos (la cámara de prueba no trae manos; los gestos se prueban aparte y aquí por el canal) */
const cTel = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await conf(cTel);
await cTel.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); localStorage.setItem('puente.modo', '"vr"'); localStorage.setItem('puente.vrchat', 'true'); }catch{} });
const tel = await cTel.newPage(); tel.on('pageerror', (e) => errores.push('tel: ' + e.message));
await tel.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
await tel.screenshot({ path: '/tmp/puente-tel-inicio.png' });
await tel.fill('#cod', '12'); await tel.click('#entrar');
t((await tel.textContent('#estado')).includes('4 números'), 'pide el código completo');
await tel.fill('#cod', codigo); await tel.click('#entrar');
await tel.waitForFunction(() => window.__puente.pc?.connectionState === 'connected' && window.__puente.canal?.readyState === 'open', null, { timeout: 15000 }).catch(() => {});
t(await tel.evaluate(() => window.__puente.pc?.connectionState) === 'connected', 'el teléfono se conecta a la PC por WebRTC');
await tel.waitForFunction(() => window.__puente.lente?.cuadros > 20, null, { timeout: 10000 }).catch(() => {});
t(await tel.evaluate(() => document.querySelector('#vid').videoWidth) > 0, 'llega la imagen de la PC');
t(await tel.evaluate(() => window.__puente.lente?.cuadros) > 20, 'el visor pinta cuadros');
await tel.waitForTimeout(1200);
t((await tel.textContent('#info')) === '', 'con imagen, el letrero de «conectando» desaparece');
t(await tel.evaluate(() => document.querySelector('#vid').muted), 'el video va mudo (iOS no lo deja arrancar solo con sonido)');
const foto = (await tel.screenshot()).toString('base64');
const px = await tel.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
  const g = document.createElement('canvas'); g.width = im.width; g.height = im.height; const x = g.getContext('2d'); x.drawImage(im, 0, 0);
  const d = (px, py) => [...x.getImageData(px, py, 1, 1).data].slice(0, 3);
  return { izq: d(im.width / 4, im.height / 2), der: d(im.width * 3 / 4, im.height / 2), orilla: d(2, im.height - 3) }; }, foto);
t(px.izq.some((v) => v > 30) && px.der.some((v) => v > 30), 'las dos mitades tienen imagen: ' + JSON.stringify(px));
t(px.orilla.every((v) => v < 10), 'la orilla queda negra (fuera de la lente)');
await tel.screenshot({ path: '/tmp/puente-tel-visor.png' });

/* LA CABEZA: girar a la izquierda 90°/s → mirar a la izquierda al tope */
recibido.length = 0;
await tel.evaluate(() => { for(let i = 0; i < 6; i++) setTimeout(() => window.dispatchEvent(Object.assign(new Event('devicemotion'), { rotationRate: { alpha: 0, beta: 90, gamma: 0 } })), i * 20); });
await tel.waitForTimeout(400);
const ejes = recibido.filter((m) => m.t === 'eje' && m.n === 'LookHorizontal');
t(ejes.length > 0 && ejes.some((m) => m.v <= -0.5), 'girar la cabeza llega a VRChat como LookHorizontal: ' + JSON.stringify(ejes.slice(-2)));
t(ejes.every((m) => m.v >= -1 && m.v <= 1), 'el eje nunca pasa de ±1');
/* quieto: regresa a cero */
recibido.length = 0;
await tel.evaluate(() => { for(let i = 0; i < 8; i++) setTimeout(() => window.dispatchEvent(Object.assign(new Event('devicemotion'), { rotationRate: { alpha: 0, beta: 0, gamma: 0 } })), i * 20); });
await tel.waitForTimeout(400);
t(recibido.some((m) => m.t === 'eje' && m.n === 'LookHorizontal' && m.v === 0), 'quieto: la cabeza se detiene (eje en 0)');

/* EL DEDO: mantener = caminar; soltar = parar */
recibido.length = 0;
const cdp = await cTel.newCDPSession(tel);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 400, y: 200 }] });
await tel.waitForTimeout(150);
t(recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 1), 'tocar y mantener = caminar');
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await tel.waitForTimeout(150);
t(recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 0), 'soltar = parar');
/* doble toque = saltar */
recibido.length = 0;
for(let i = 0; i < 2; i++){ await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 400, y: 200 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await tel.waitForTimeout(80); }
await tel.waitForTimeout(250);
t(recibido.some((m) => m.t === 'boton' && m.n === 'Jump' && m.v === 1) && recibido.some((m) => m.t === 'boton' && m.n === 'Jump' && m.v === 0), 'doble toque = saltar y soltar');

/* EL CONTROL: palanca izquierda camina, derecha mira, A salta, cruceta = gesto */
recibido.length = 0;
await tel.evaluate(() => { const bt = (p) => ({ pressed: p, value: p ? 1 : 0 });
  window.__pad = { id: 'Xbox', connected: true, axes: [0, -1, .8, 0], buttons: Array.from({ length: 17 }, (_, i) => bt(i === 0 || i === 12)) };
  navigator.getGamepads = () => [window.__pad]; });
await tel.waitForTimeout(300);
t(recibido.some((m) => m.t === 'eje' && m.n === 'Vertical' && m.v === 1), 'palanca izquierda adelante = caminar');
t(recibido.some((m) => m.t === 'boton' && m.n === 'Jump' && m.v === 1), 'A = saltar');
t(recibido.some((m) => m.t === 'eje' && m.n === 'LookHorizontal' && m.v < -0.5 || m.t === 'eje' && m.n === 'LookHorizontal' && m.v > 0.5), 'palanca derecha = mirar');
t(recibido.some((m) => m.t === 'gesto' && m.mano === 'd' && m.n === 3), 'cruceta arriba = mano abierta');
await tel.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; window.__pad.buttons.forEach((b) => { b.pressed = false; b.value = 0; }); });
await tel.waitForTimeout(300);
t(recibido.some((m) => m.t === 'eje' && m.n === 'Vertical' && m.v === 0), 'soltar la palanca = parar');

/* LOS GESTOS: lo que manda el teléfono llega al ayudante; lo raro se queda en la PC */
recibido.length = 0;
await tel.evaluate(() => { const m = window.__puente.mandar; m({ t: 'gesto', mano: 'i', n: 5 }); m({ t: 'gesto', mano: 'd', n: 8 }); m({ t: 'gesto', mano: 'x', n: 3 }); m({ t: 'gesto', mano: 'i', n: 12 }); m({ t: 'boton', n: 'BorrarTodo', v: 1 }); m({ t: 'eje', n: 'LookHorizontal', v: 50 }); });
await tel.waitForTimeout(300);
t(recibido.some((m) => m.t === 'gesto' && m.mano === 'i' && m.n === 5) && recibido.some((m) => m.t === 'gesto' && m.mano === 'd' && m.n === 8), 'los gestos llegan con su mano');
t(!recibido.some((m) => m.mano === 'x' || m.n === 12 || m.n === 'BorrarTodo'), 'lo que no es un gesto o botón de VRChat no pasa: ' + JSON.stringify(recibido));
t(recibido.some((m) => m.t === 'eje' && m.v === 1), 'un eje exagerado se recorta a 1');

/* SI EL TELÉFONO SE CALLA: la PC detiene todo sola */
recibido.length = 0;
await tel.evaluate(() => { window.__puente.mandar({ t: 'boton', n: 'MoveForward', v: 1 }); });
await cTel.close();
await pc.waitForTimeout(1200);
t(recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 0) && recibido.some((m) => m.t === 'eje' && m.n === 'LookHorizontal' && m.v === 0), 'teléfono perdido: la PC suelta caminar y la cabeza');

/* nada se sale de lado en la PC a 1366 ni el inicio del teléfono a 390 */
t(await pc.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'la PC no se sale de lado');
const cT2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await conf(cT2);
const t2 = await cT2.newPage(); await t2.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
t(await t2.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'el teléfono no se sale de lado');
const chicos = await t2.evaluate(() => [...document.querySelectorAll('button,input')].filter((e) => { const r = e.getBoundingClientRect(); return r.height && r.height < 26; }).map((e) => e.id));
t(!chicos.length, 'controles de buen tamaño: ' + chicos);
await t2.screenshot({ path: '/tmp/puente-tel-390.png', fullPage: true });

/* EL CASO DE CARLOS (7 dic): el teléfono entra PRIMERO con un código y la PC se abre y comparte DESPUÉS.
   Antes se quedaba para siempre en «Esperando a la PC»: nadie volvía a saludar. */
{
  const cod2 = '4321';
  const cT2 = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); await conf(cT2);
  await cT2.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); }catch{} });
  const t2 = await cT2.newPage(); t2.on('pageerror', (e) => errores.push('tel2: ' + e.message));
  await t2.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await t2.fill('#cod', cod2); await t2.click('#entrar'); await t2.waitForTimeout(1500);
  t((await t2.textContent('#info')).includes(cod2) && (await t2.textContent('#info')).includes('no está abierta'), 'sin PC, el visor dice la razón de verdad (no está abierta con ese código)');
  const cP2 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP2);
  await cP2.addInitScript((c) => { try{ localStorage.setItem('puente.codigo', JSON.stringify(c)); }catch{}
    navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 320; k.height = 180; const g = k.getContext('2d'); let i = 0;
      setInterval(() => { g.fillStyle = `hsl(${i++ * 9 % 360} 70% 45%)`; g.fillRect(0, 0, 320, 180); }, 33); return k.captureStream(30); }; }, cod2);
  const p2 = await cP2.newPage(); p2.on('pageerror', (e) => errores.push('pc2: ' + e.message));
  await p2.goto(`http://127.0.0.1:${P}/puente/pc.html`);
  await p2.waitForTimeout(1500);
  t((await t2.textContent('#info')).includes('Compartir'), 'con la PC abierta sin compartir, dice que falta «Compartir pantalla»');
  await p2.click('#compartir');
  await t2.waitForFunction(() => window.__puente.pc?.connectionState === 'connected', null, { timeout: 15000 }).catch(() => {});
  t(await t2.evaluate(() => window.__puente.pc?.connectionState) === 'connected', 'en cuanto la PC comparte, el teléfono que ya esperaba se conecta solo');
  /* y si la PC se recarga (la pestaña se reinicia atrás de VRChat), el teléfono se vuelve a conectar solo */
  await p2.reload(); await p2.waitForTimeout(800); await p2.click('#compartir');
  await t2.waitForFunction(() => window.__puente.pc?.connectionState === 'connected' && document.querySelector('#vid').videoWidth > 0, null, { timeout: 15000 }).catch(() => {});
  t(await t2.evaluate(() => window.__puente.pc?.connectionState) === 'connected', 'si la PC se reinicia, el teléfono se reconecta sin tocar nada');
  await cT2.close(); await cP2.close();
}
/* EL WIFI DE VERDAD (7 dic): ICE tarda segundos. Aquí la PC tarda 6 s en aceptar la respuesta y los datos de conexión;
   mientras, el teléfono vuelve a saludar. Antes cada saludo tiraba la conexión a medias y nunca terminaba. */
{
  const cod3 = '5678'; retraso = 700;
  const cP3 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP3);
  await cP3.addInitScript((c) => { try{ localStorage.setItem('puente.codigo', JSON.stringify(c)); }catch{}
    window.__armadas = 0; const RPC = window.RTCPeerConnection;
    window.RTCPeerConnection = class extends RPC { constructor(...a){ super(...a); window.__armadas++; }
      async setRemoteDescription(d){ await new Promise((r) => setTimeout(r, 6000)); return super.setRemoteDescription(d); } };
    navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 320; k.height = 180; const g = k.getContext('2d'); let i = 0;
      setInterval(() => { g.fillStyle = `hsl(${i++ * 9 % 360} 70% 45%)`; g.fillRect(0, 0, 320, 180); }, 33); return k.captureStream(30); }; }, cod3);
  const p3 = await cP3.newPage(); p3.on('pageerror', (e) => errores.push('pc3: ' + e.message));
  await p3.goto(`http://127.0.0.1:${P}/puente/pc.html`); await p3.waitForTimeout(600); await p3.click('#compartir');
  const cT3 = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); await conf(cT3);
  await cT3.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); }catch{} });
  const t3 = await cT3.newPage(); t3.on('pageerror', (e) => errores.push('tel3: ' + e.message));
  await t3.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await t3.fill('#cod', cod3); await t3.click('#entrar');
  await t3.waitForFunction(() => window.__puente.pc?.connectionState === 'connected' && document.querySelector('#vid').videoWidth > 0, null, { timeout: 25000 }).catch(() => {});
  t(await t3.evaluate(() => window.__puente.pc?.connectionState) === 'connected', 'con una conexión lenta (6 s), igual se conecta: los saludos de espera ya no la tiran');
  t(await p3.evaluate(() => window.__armadas) === 1, 'la PC armó UNA sola conexión, no una por cada saludo: ' + await p3.evaluate(() => window.__armadas));
  await cT3.close(); await cP3.close(); retraso = 0;
}
/* MODO PANTALLA (8 dic): el teléfono DERECHO, sin girarlo: se ve la imagen completa (el video tal cual, sin lentes),
   arrastrar el dedo mira, dejarlo quieto camina */
{
  const cod4 = '2468';
  const cP4 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP4);
  await cP4.addInitScript((c) => { try{ localStorage.setItem('puente.codigo', JSON.stringify(c)); }catch{}
    navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 320; k.height = 180; const g = k.getContext('2d'); let i = 0;
      setInterval(() => { g.fillStyle = `hsl(${i++ * 9 % 360} 70% 45%)`; g.fillRect(0, 0, 320, 180); }, 33); return k.captureStream(30); }; }, cod4);
  const p4 = await cP4.newPage(); p4.on('pageerror', (e) => errores.push('pc4: ' + e.message));
  await p4.goto(`http://127.0.0.1:${P}/puente/pc.html`); await p4.waitForTimeout(600);
  t((await p4.textContent('#compartir')).includes('Compartir pantalla'), 'la PC comparte cualquier cosa: «Compartir pantalla»');
  await p4.click('#compartir');
  const cT4 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await conf(cT4);
  await cT4.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); }catch{} });
  const t4 = await cT4.newPage(); t4.on('pageerror', (e) => errores.push('tel4: ' + e.message));
  await t4.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await t4.fill('#cod', cod4); await t4.click('#entrar');
  await t4.waitForFunction(() => window.__puente.pc?.connectionState === 'connected' && document.querySelector('#vid').videoWidth > 0, null, { timeout: 15000 }).catch(() => {});
  await t4.waitForTimeout(1200);
  const v = await t4.evaluate(() => ({ pantalla: document.querySelector('#visor').classList.contains('pantalla'), lienzo: getComputedStyle(document.querySelector('#lienzo')).display,
    info: document.querySelector('#info').textContent, gira: !!document.querySelector('#gira') }));
  t(v.pantalla && v.lienzo === 'none' && !v.gira, 'derecho: modo pantalla, sin lentes y sin «Gira el teléfono»: ' + JSON.stringify(v));
  t(v.info === '', 'derecho: con imagen, sin letrero encima');
  const foto4 = (await t4.screenshot()).toString('base64');
  const centro = await t4.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const g = document.createElement('canvas'); g.width = im.width; g.height = im.height; const x = g.getContext('2d'); x.drawImage(im, 0, 0);
    return [...x.getImageData(im.width / 2, im.height / 2, 1, 1).data].slice(0, 3); }, foto4);
  t(centro.some((c) => c > 30), 'derecho: la imagen de la PC se ve en medio: ' + centro);
  await t4.screenshot({ path: '/tmp/puente-tel-derecho.png' });
  /* arrastrar el dedo = mirar */
  recibido.length = 0;
  const cdp = await cT4.newCDPSession(t4);
  const tocar = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tocar('touchStart', 200, 400);
  for(let i = 1; i <= 8; i++){ await tocar('touchMove', 200 - i * 15, 400); await t4.waitForTimeout(30); }
  await tocar('touchEnd'); await t4.waitForTimeout(150);
  t(recibido.some((m) => m.t === 'eje' && m.n === 'LookHorizontal' && m.v > 0.2), 'derecho: arrastrar el dedo mira (LookHorizontal)');
  t(!recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 1), 'derecho: arrastrar NO camina');
  /* dejar el dedo quieto = caminar; soltar = parar */
  recibido.length = 0;
  await tocar('touchStart', 200, 400); await t4.waitForTimeout(500);
  t(recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 1), 'derecho: dejar el dedo quieto camina');
  await tocar('touchEnd'); await t4.waitForTimeout(150);
  t(recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 0), 'derecho: al soltar se detiene');
  /* el giroscopio no mueve nada en modo pantalla, salvo que se prenda */
  recibido.length = 0;
  await t4.evaluate(() => { for(let i = 0; i < 6; i++) setTimeout(() => window.dispatchEvent(Object.assign(new Event('devicemotion'), { rotationRate: { alpha: 0, beta: 0, gamma: 90 } })), i * 20); });
  await t4.waitForTimeout(400);
  t(!recibido.some((m) => m.t === 'eje' && m.v !== 0), 'derecho: sin «Mirar con el giroscopio», mover el teléfono no gira la cámara');
  await cT4.close(); await cP4.close();
}
/* TOCAR Y DECK (8 dic): el teléfono derecho elige el modo; en Tocar el dedo es el mouse de la PC en el MISMO punto,
   y el Deck trae los botones y los widgets de la PC. Todo esto sólo con el permiso marcado en la PC. */
{
  const cod5 = '1357';
  const cP5 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP5);
  await cP5.addInitScript((c) => { try{ localStorage.setItem('puente.codigo', JSON.stringify(c)); }catch{}
    navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 1600; k.height = 900; const g = k.getContext('2d'); let i = 0;
      setInterval(() => { g.fillStyle = `hsl(${i++ * 9 % 360} 70% 45%)`; g.fillRect(0, 0, 1600, 900); }, 33); return k.captureStream(30); }; }, cod5);
  const p5 = await cP5.newPage(); p5.on('pageerror', (e) => errores.push('pc5: ' + e.message));
  await p5.goto(`http://127.0.0.1:${P}/puente/pc.html`); await p5.waitForTimeout(600);
  t(!(await p5.isChecked('#permiso')), 'el permiso de manejar la PC nace APAGADO');
  await p5.click('#compartir');
  const cT5 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await conf(cT5);
  await cT5.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); localStorage.removeItem('puente.modo'); }catch{}
    /* aquí no se prueban las manos: sin cámara (MediaPipe se come el procesador de esta máquina y atrasa los toques) */
    const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) => c?.video ? Promise.reject(new DOMException('no', 'NotAllowedError')) : g(c); });
  const t5 = await cT5.newPage(); t5.on('pageerror', (e) => errores.push('tel5: ' + e.message));
  await t5.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await t5.fill('#cod', cod5); await t5.click('#entrar');
  await t5.waitForFunction(() => window.__puente.canal?.readyState === 'open' && document.querySelector('#vid').videoWidth > 0, null, { timeout: 15000 }).catch(() => {});
  await t5.waitForTimeout(800);
  const barra = await t5.evaluate(() => [...document.querySelectorAll('#modos button')].map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, h: r.height, w: r.width, der: r.right }; }));
  t(barra.map((x) => x.t).join() === 'Normal,VR,Tocar,Deck,,,', 'la barra de modos (y teclado, Matzi y salir como íconos): ' + barra.map((x) => x.t));
  t(barra.every((x) => x.h >= 40 && x.w >= 36 && x.der <= 390), 'la barra cabe a 390 y los botones son de dedo: ' + JSON.stringify(barra));
  t(await t5.evaluate(() => document.querySelector('#modos [data-m="normal"]').classList.contains('si')), 'arranca en Normal');
  /* elegir VR pone los lentes; Normal los quita */
  await t5.click('#modos [data-m="vr"]'); await t5.waitForTimeout(300);
  t(await t5.evaluate(() => !document.querySelector('#visor').classList.contains('pantalla') && getComputedStyle(document.querySelector('#lienzo')).display !== 'none'), 'VR: se ven los dos lentes aunque el teléfono esté derecho');
  /* en VR la barra se esconde sola; dos dedos la sacan (y recentran el cuarto) */
  { const c = await cT5.newCDPSession(t5); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 500, id: 1 }, { x: 260, y: 500, id: 2 }] });
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t5.waitForTimeout(200); }
  t(!(await t5.evaluate(() => document.querySelector('#modos').classList.contains('oculta'))), 'en VR, dos dedos vuelven a sacar la barra');
  await t5.click('#modos [data-m="normal"]'); await t5.waitForTimeout(300);
  t(await t5.evaluate(() => document.querySelector('#visor').classList.contains('pantalla')), 'Normal: la pantalla tal cual');
  /* Tocar SIN permiso: avisa y no mueve nada */
  await t5.click('#modos [data-m="tocar"]'); await t5.waitForTimeout(200);
  t((await t5.textContent('#aviso')).includes('Dejar que el teléfono maneje la PC'), 'Tocar sin permiso: le dice qué marcar en la PC');
  const cdp = await cT5.newCDPSession(t5);
  const tocar = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  /* dónde queda el video en la pantalla (object-fit: contain) */
  const caja = await t5.evaluate(() => { const v = document.querySelector('#vid'), r = v.getBoundingClientRect(), k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight);
    const w = v.videoWidth * k, h = v.videoHeight * k; return { x0: r.left + (r.width - w) / 2, y0: r.top + (r.height - h) / 2, w, h }; });
  recibido.length = 0;
  await tocar('touchStart', caja.x0 + caja.w * .25, caja.y0 + caja.h * .5); await tocar('touchEnd'); await t5.waitForTimeout(300);
  t(!recibido.some((m) => m.t === 'raton'), 'sin permiso, la PC no deja mover el mouse');
  /* ahora sí */
  await p5.check('#permiso'); await t5.waitForTimeout(300);
  t((await t5.textContent('#aviso')) === '', 'con el permiso, el aviso se quita solo');
  recibido.length = 0;
  await tocar('touchStart', caja.x0 + caja.w * .25, caja.y0 + caja.h * .5); await t5.waitForTimeout(60); await tocar('touchEnd'); await t5.waitForTimeout(300);
  const r1 = recibido.filter((m) => m.t === 'raton');
  const baja = r1.find((m) => m.a === 'bajar'), sube = r1.find((m) => m.a === 'subir');
  t(baja && sube && baja.b === 'izq' && Math.abs(baja.x - .25) < .02 && Math.abs(baja.y - .5) < .02, 'tocar = clic izquierdo en el MISMO punto de la PC: ' + JSON.stringify(r1));
  /* tocar fuera de la imagen (en la franja negra) no hace nada */
  recibido.length = 0;
  await tocar('touchStart', 195, Math.max(2, caja.y0 - 20)); await tocar('touchEnd'); await t5.waitForTimeout(200);
  t(caja.y0 < 30 || !recibido.some((m) => m.t === 'raton'), 'fuera de la imagen no hay clic');
  /* arrastrar = botón abajo en el inicio, mover, botón arriba en el final */
  recibido.length = 0;
  await tocar('touchStart', caja.x0 + caja.w * .2, caja.y0 + caja.h * .2);
  for(let i = 1; i <= 10; i++){ await tocar('touchMove', caja.x0 + caja.w * (.2 + i * .05), caja.y0 + caja.h * (.2 + i * .05)); await t5.waitForTimeout(40); }
  await tocar('touchEnd'); await t5.waitForTimeout(300);
  const r2 = recibido.filter((m) => m.t === 'raton'), i0 = r2.findIndex((m) => m.a === 'bajar'), i1 = r2.findIndex((m) => m.a === 'subir');
  t(i0 >= 0 && i1 > i0 && Math.abs(r2[i0].x - .2) < .02 && Math.abs(r2[i1].x - .7) < .03 && r2.slice(i0, i1).some((m) => m.a === 'mover' && m.x > .4), 'arrastrar = se arrastra igual en la PC: ' + JSON.stringify(r2.map((m) => m.a + ':' + m.x)));
  /* mantener quieto = clic derecho */
  recibido.length = 0;
  await tocar('touchStart', caja.x0 + caja.w * .6, caja.y0 + caja.h * .4); await t5.waitForTimeout(900); await tocar('touchEnd'); await t5.waitForTimeout(200);
  const r3 = recibido.filter((m) => m.t === 'raton' && m.a === 'bajar');
  t(r3.length === 1 && r3[0].b === 'der', 'mantener quieto = clic derecho (y uno solo): ' + JSON.stringify(r3));
  /* dos dedos arriba/abajo = rueda */
  recibido.length = 0;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 150, y: 300, id: 1 }, { x: 240, y: 300, id: 2 }] });
  for(let i = 1; i <= 6; i++){ await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 300 + i * 20, id: 1 }, { x: 240, y: 300 + i * 20, id: 2 }] }); await t5.waitForTimeout(30); }
  await tocar('touchEnd'); await t5.waitForTimeout(200);
  t(recibido.some((m) => m.t === 'raton' && m.a === 'rueda'), 'dos dedos = rueda del mouse');
  t(!recibido.some((m) => m.t === 'raton' && m.a === 'bajar'), 'la rueda no hace clic');
  t(!recibido.some((m) => m.t === 'boton' && m.n === 'MoveForward' && m.v === 1), 'en Tocar el dedo ya no camina en VRChat');
  /* el Deck: botones de la PC y widgets */
  await t5.click('#modos [data-m="deck"]'); await t5.waitForTimeout(2600);
  /* 10 dic: el Deck nuevo (deck.js): teclas .dk-tecla en páginas que se deslizan, anillos .dk-med y la tarjeta .dk-suena */
  const dk = await t5.evaluate(() => ({ botones: [...document.querySelectorAll('.dk-pag.vista .dk-tecla')].map((x) => x.textContent), cpu: 'CPU ' + document.querySelector('.dk-med[data-k=cpu] b').textContent + '%',
    suena: document.querySelector('.dk-suena').textContent, hora: document.querySelector('.dk-hora b').textContent }));
  t(dk.botones.length >= 12 && dk.botones.includes('Copiar'), 'el Deck trae los botones de la PC: ' + dk.botones);
  t(dk.cpu === 'CPU 23%' && dk.suena.includes('Canción de prueba') && /^\d\d:\d\d$/.test(dk.hora), 'los widgets: hora, CPU y lo que suena: ' + JSON.stringify(dk));
  const nodo = await t5.evaluateHandle(() => document.querySelector('.dk-pag.vista .dk-tecla'));
  recibido.length = 0;
  await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Copiar' }).tap(); await t5.waitForTimeout(300);
  t(recibido.some((m) => m.t === 'tecla' && /ctrl/i.test(JSON.stringify(m)) && /c/i.test(JSON.stringify(m))), 'tocar «Copiar» aprieta Ctrl+C en la PC: ' + JSON.stringify(recibido.filter((m) => m.t !== 'estado')));
  await t5.waitForTimeout(2200);
  t(await t5.evaluate((n) => n === document.querySelector('.dk-pag.vista .dk-tecla'), nodo), 'el Deck no se vuelve a crear con cada estado (cero parpadeo)');
  const desb = await t5.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.dk-pag.vista .dk-tecla')].every((x) => x.getBoundingClientRect().right <= innerWidth && x.getBoundingClientRect().height >= 44));
  t(desb, 'el Deck cabe a 390 y sus botones son de dedo');
  await t5.screenshot({ path: '/tmp/puente-tel-deck.png' });
  /* un botón que agrega la PC aparece en el teléfono */
  await p5.evaluate(() => { document.querySelector('#agregar').click(); }); await p5.waitForTimeout(500);
  t((await t5.$$('.dk-pag.vista .dk-tecla')).length === dk.botones.length + 1, 'un botón nuevo en la PC aparece en el teléfono');
  /* quitar el permiso apaga todo otra vez */
  await p5.uncheck('#permiso'); await t5.waitForTimeout(300); recibido.length = 0;
  await t5.locator('.dk-pag.vista .dk-tecla').first().tap(); await t5.waitForTimeout(300);
  t(!recibido.some((m) => m.t !== 'estado' && m.t !== 'lista'), 'sin permiso, el Deck no hace nada en la PC');
  /* ── 8 dic · la PC en el bolsillo ── */
  await p5.check('#permiso'); await t5.waitForTimeout(300);
  /* los tableros */
  const tabs = await t5.$$eval('.dk-tabs button', (b) => b.map((x) => x.textContent));
  t(tabs.join() === 'General,Streaming,Gaming,Edición,Macros,Equipo,Diagnóstico', 'el Deck trae sus tableros: ' + tabs);
  await t5.locator('.dk-tabs button', { hasText: 'Gaming' }).tap(); await t5.waitForTimeout(700);
  recibido.length = 0;
  await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Mute Discord' }).tap(); await t5.waitForTimeout(250);
  t(recibido.some((m) => m.t === 'tecla' && m.combo === 'Ctrl+Shift+M'), 'Gaming › «Mute Discord» aprieta Ctrl+Shift+M');
  await t5.locator('.dk-tabs button', { hasText: 'Edición' }).tap(); await t5.waitForTimeout(700);
  recibido.length = 0; await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Cortar (CapCut)' }).tap(); await t5.waitForTimeout(250);
  t(recibido.some((m) => m.t === 'tecla' && m.combo === 'Ctrl+B'), 'Edición › «Cortar (CapCut)» = Ctrl+B');
  /* OBS: la contraseña, las escenas solas en Streaming, transmitir y cambiar de escena */
  await p5.fill('#obsClave', 'clave-obs'); await p5.click('#obsOk'); await p5.waitForTimeout(1500);
  t((await p5.textContent('#obsChip')).includes('2 escenas'), 'la PC se conecta a OBS con su contraseña: ' + await p5.textContent('#obsChip'));
  await t5.locator('.dk-tabs button', { hasText: 'Streaming' }).tap(); await t5.waitForTimeout(300);
  const stream = await t5.$$eval('.dk-pag.vista .dk-tecla', (b) => b.map((x) => x.textContent));
  t(stream.includes('Transmitir') && stream.includes('Juego') && stream.includes('Cámara'), 'Streaming trae las escenas de OBS solas: ' + stream);
  obsPedidos.length = 0;
  await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Transmitir' }).tap(); await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Cámara' }).tap();
  await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Silenciar mic' }).tap(); await t5.waitForTimeout(400);
  t(obsPedidos.some((d) => d.requestType === 'ToggleStream') && obsPedidos.some((d) => d.requestType === 'SetCurrentProgramScene' && d.requestData.sceneName === 'Cámara')
    && obsPedidos.some((d) => d.requestType === 'ToggleInputMute' && d.requestData.inputName === 'Mic'), 'OBS: transmitir, cambiar a «Cámara» y silenciar el mic: ' + obsPedidos.map((d) => d.requestType));
  await t5.waitForTimeout(2200);
  t((await t5.textContent('#wObs')).includes('grabando'), 'el widget dice si OBS transmite o graba: ' + await t5.textContent('#wObs'));
  /* Macros */
  await t5.locator('.dk-tabs button', { hasText: 'Macros' }).tap(); await t5.waitForTimeout(700);
  recibido.length = 0; await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Abrir todo' }).tap(); await t5.waitForTimeout(250);
  t(recibido.some((m) => m.t === 'macro' && m.id === 'm1'), 'Macros › correr una macro de MAZI HUB');
  /* Equipo: volumen, limpiar, apagar con segundo toque */
  await t5.locator('.dk-tabs button', { hasText: 'Equipo' }).tap(); await t5.waitForTimeout(700);
  t(await t5.isVisible('#equipo') && await t5.evaluate(() => window.__puente.deck.pagina) === 'Equipo', 'Equipo enseña sus controles');
  recibido.length = 0;
  await t5.$eval('#eVol', (e) => { e.value = 40; e.dispatchEvent(new Event('input')); });
  await t5.locator('#equipo [data-e=limpiar]').tap(); await t5.waitForTimeout(300);
  t(recibido.some((m) => m.t === 'volumen' && m.n === 40) && recibido.some((m) => m.t === 'limpiar'), 'Equipo: el volumen y Limpiar RAM llegan a MAZI HUB');
  t((await t5.textContent('#aviso')).includes('81% → 63%'), 'y el teléfono dice cuánto bajó: ' + await t5.textContent('#aviso'));
  recibido.length = 0; await t5.locator('#equipo [data-e=apagar]').tap(); await t5.waitForTimeout(200);
  t(!recibido.some((m) => m.t === 'energia') && (await t5.textContent('#equipo [data-e=apagar]')).includes('Seguro'), 'Apagar pide un segundo toque');
  await t5.locator('#equipo [data-e=apagar]').tap(); await t5.waitForTimeout(250);
  t(recibido.some((m) => m.t === 'energia' && m.a === 'apagar'), 'y con el segundo, apaga');
  await t5.screenshot({ path: '/tmp/puente-tel-equipo.png' });
  /* el teclado del teléfono y uno conectado */
  recibido.length = 0;
  await t5.locator('#tKbd').tap(); await t5.waitForTimeout(150);
  t(await t5.evaluate(() => document.activeElement?.id === 'teclado'), 'el botón de teclado abre el teclado del teléfono');
  await t5.keyboard.type('hola ñ'); await t5.keyboard.press('Backspace'); await t5.keyboard.press('Enter'); await t5.waitForTimeout(300);
  const escrito = recibido.filter((m) => m.t === 'texto').map((m) => m.texto).join('');
  t(escrito === 'hola ñ' && recibido.some((m) => m.t === 'tecla' && m.combo === 'Backspace') && recibido.some((m) => m.t === 'tecla' && m.combo === 'Enter'), 'lo que escribes llega a la PC: «' + escrito + '», borrar y Enter');
  await t5.locator('#tKbd').tap(); recibido.length = 0;
  await t5.keyboard.press('Control+c'); await t5.keyboard.press('Alt+Tab'); await t5.waitForTimeout(250);
  t(recibido.some((m) => m.t === 'tecla' && m.combo === 'Ctrl+C') && recibido.some((m) => m.t === 'tecla' && m.combo === 'Alt+Tab'), 'un teclado conectado manda sus atajos: ' + JSON.stringify(recibido.filter((m) => m.t === 'tecla')));
  /* Matzi desde el teléfono: escrito, por audio grande (en trozos) y con su confirmación */
  await t5.locator('#tMatzi').tap(); await t5.waitForTimeout(150);
  t(await t5.isVisible('#matzi'), 'el botón de Matzi abre su panel');
  recibido.length = 0;
  await t5.fill('#mTexto', 'borra el archivo'); await t5.press('#mTexto', 'Enter'); await t5.waitForTimeout(600);
  t(recibido.some((m) => m.t === 'matzi' && m.pregunta === 'borra el archivo'), 'lo escrito llega a Matzi en la PC');
  t((await t5.textContent('#mResp')).includes('Eliminar') && await t5.isVisible('#mConf'), 'Matzi contesta y pide confirmar lo delicado');
  await t5.click('#mSi'); await t5.waitForTimeout(200);
  t(recibido.some((m) => m.t === 'matzi_si'), '«Sí» le dice a la PC que lo haga');
  recibido.length = 0;
  const largo = await t5.evaluate(() => { const n = 16000 * 6, f = new Float32Array(n); for(let i = 0; i < n; i++) f[i] = Math.sin(i / 9) * .3;
    const w = window.__puente.matzi.wav16k([f], 16000); window.__puente.matzi.preguntar({ audio: w }); return w.length; });
  await t5.waitForTimeout(900);
  const llego = recibido.find((m) => m.t === 'matzi' && m.audio);
  t(largo > 150000 && llego && llego.audio.length === largo && llego.audio.startsWith('UklGR'), `6 s de voz (${largo} letras) llegan completos en trozos: ${llego?.audio?.length}`);
  t((await t5.textContent('#mSub')).includes('abre spotify'), 'y enseña lo que Matzi oyó');
  await t5.screenshot({ path: '/tmp/puente-tel-matzi.png' });
  await t5.click('#mCerrar');
  /* EMPAREJAR: la PC le da al teléfono una sala secreta; desde ahí entra solo y no hace falta la casilla */
  t(!(await p5.isDisabled('#confiar')), 'con el teléfono conectado, «Emparejar este teléfono» se puede tocar');
  await p5.click('#confiar');
  await t5.waitForFunction(() => /^[a-z0-9]{24}$/.test(JSON.parse(localStorage.getItem('puente.pareja') || '""')), null, { timeout: 5000 }).catch(() => {});
  const par = await t5.evaluate(() => JSON.parse(localStorage.getItem('puente.pareja') || '""'));
  t(par.length === 24 && par === await p5.evaluate(() => window.__puente.pareja), 'el teléfono y la PC guardan la misma sala secreta');
  t(await p5.isVisible('#cajaPareja') && await p5.isHidden('#cajaCodigo'), 'la PC dice «Emparejada»');
  await p5.uncheck('#permiso').catch(() => {});
  await t5.waitForFunction(() => window.__puente.pc?.connectionState === 'connected' && window.__puente.canal?.readyState === 'open', null, { timeout: 15000 }).catch(() => {});
  await t5.waitForTimeout(600);
  recibido.length = 0;
  await t5.locator('#modos [data-m=deck]').tap(); await t5.locator('.dk-tabs button', { hasText: 'General' }).tap(); await t5.waitForTimeout(700);
  await t5.locator('.dk-pag.vista .dk-tecla', { hasText: 'Copiar' }).tap(); await t5.waitForTimeout(300);
  t(recibido.some((m) => m.t === 'tecla' && m.combo === 'Ctrl+C'), 'emparejado, maneja la PC sin la casilla');
  /* el teléfono vuelve a abrir Puente: «Mi PC» entra solo */
  await t5.click('#salir'); await t5.reload(); await t5.waitForTimeout(400);
  t(await t5.isVisible('#miPC'), 'al volver a abrir, sale «Mi PC»');
  await t5.click('#miPC');
  await t5.waitForFunction(() => window.__puente.pc?.connectionState === 'connected', null, { timeout: 15000 }).catch(() => {});
  t(await t5.evaluate(() => window.__puente.pc?.connectionState) === 'connected', '«Mi PC» conecta sin código');
  /* alguien con el código de 4 números ya no entra a la PC emparejada */
  const cX = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await conf(cX);
  const tx = await cX.newPage(); await tx.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await tx.fill('#cod', cod5); await tx.click('#entrar'); await tx.waitForTimeout(2500);
  t(await tx.evaluate(() => window.__puente.pc?.connectionState) !== 'connected', 'con la PC emparejada, el código de 4 números ya no ve nada');
  await cX.close();
  /* Salir cierra el visor */
  await t5.click('#salir'); await t5.waitForTimeout(300);
  t(!(await t5.evaluate(() => document.body.classList.contains('viendo'))), '«Salir» regresa al inicio');
  await cT5.close(); await cP5.close();
}
/* EL CUARTO 3D (8 dic): «VR» arma un cuarto con la PC en una pantalla curva, la cabeza mira, el índice apunta y pellizcar es clic */
{
  const cod7 = '8642';
  const cP7 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP7);
  await cP7.addInitScript((c) => { try{ localStorage.setItem('puente.codigo', JSON.stringify(c)); }catch{}
    navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 640; k.height = 360; const g = k.getContext('2d'); let i = 0;
      setInterval(() => { g.fillStyle = `hsl(${i++ * 9 % 360} 70% 45%)`; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.fillRect(300, 160, 40, 40); }, 33); return k.captureStream(30); }; }, cod7);
  const p7 = await cP7.newPage(); p7.on('pageerror', (e) => errores.push('pc7: ' + e.message));
  await p7.goto(`http://127.0.0.1:${P}/puente/pc.html`); await p7.waitForTimeout(600); await p7.click('#compartir'); await p7.check('#permiso');
  const cT7 = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); await conf(cT7);
  await cT7.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); localStorage.setItem('puente.modo', '"normal"'); }catch{}
    /* la mano se le da a mano (abajo); la cámara de prueba no trae manos y MediaPipe aquí se come el procesador */
    const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) => c?.video ? Promise.reject(new DOMException('no', 'NotAllowedError')) : g(c); });
  const t7 = await cT7.newPage(); t7.on('pageerror', (e) => errores.push('tel7: ' + e.message));
  await t7.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await t7.fill('#cod', cod7); await t7.click('#entrar');
  await t7.waitForFunction(() => window.__puente.canal?.readyState === 'open' && document.querySelector('#vid').videoWidth > 0, null, { timeout: 15000 }).catch(() => {});
  await t7.click('#modos [data-m="vr"]');
  await t7.waitForFunction(() => window.__puente.cuarto?.cuadros > 10, null, { timeout: 30000 }).catch(() => {});
  t(await t7.evaluate(() => window.__puente.cuarto?.cuadros) > 10, 'VR arma el cuarto 3D y lo pinta: ' + await t7.evaluate(() => window.__puente.cuarto?.cuadros));
  await t7.waitForTimeout(1500);
  const f7 = (await t7.screenshot()).toString('base64');
  const px7 = await t7.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const g = document.createElement('canvas'); g.width = im.width; g.height = im.height; const x = g.getContext('2d'); x.drawImage(im, 0, 0);
    const d = (px, py) => [...x.getImageData(px, py, 1, 1).data].slice(0, 3);
    return { izq: d(im.width / 4, im.height / 2), der: d(im.width * 3 / 4, im.height / 2) }; }, f7);
  t(px7.izq.some((v) => v > 40) && px7.der.some((v) => v > 40), 'los dos ojos ven la pantalla de la PC: ' + JSON.stringify(px7));
  await t7.screenshot({ path: '/tmp/puente-cuarto.png' });
  /* mirar de frente cae en la pantalla; tocar = clic ahí */
  recibido.length = 0;
  const cdp7 = await cT7.newCDPSession(t7);
  await cdp7.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 420, y: 200 }] }); await t7.waitForTimeout(80);
  await cdp7.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t7.waitForTimeout(300);
  const c7 = recibido.filter((m) => m.t === 'raton');
  const bj = c7.find((m) => m.a === 'bajar');
  t(bj && Math.abs(bj.x - .5) < .08 && Math.abs(bj.y - .5) < .1, 'mirando al centro, tocar da clic en el centro de la PC: ' + JSON.stringify(bj));
  t(!recibido.some((m) => m.t === 'eje'), 'en el cuarto la cabeza no le manda nada a VRChat');
  /* mantener el dedo = caminar hacia la pantalla */
  const z0 = await t7.evaluate(() => window.__puente.cuarto.cuerpo.position.z);
  await cdp7.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 420, y: 200 }] }); await t7.waitForTimeout(1300);
  await cdp7.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t7.waitForTimeout(200);
  const z1 = await t7.evaluate(() => window.__puente.cuarto.cuerpo.position.z);
  t(z1 < z0 - .3, `mantener el dedo camina hacia la pantalla: ${z0.toFixed(2)} → ${z1.toFixed(2)}`);
  /* una mano: el índice apunta (arriba a la izquierda) y pellizcar es clic */
  recibido.length = 0;
  const mano = (pellizco) => t7.evaluate((pz) => {
    const L = [], W = [];
    for(let i = 0; i < 21; i++){ L.push({ x: .38 + (i % 5) * .01, y: .42 + Math.floor(i / 5) * .012, z: 0 }); W.push({ x: (i % 5) * .012 - .02, y: Math.floor(i / 5) * .018 - .04, z: 0 }); }
    L[8] = { x: .3, y: .25, z: -.05 }; W[8] = { x: -.03, y: -.09, z: -.02 };
    W[4] = pz ? { x: -.025, y: -.08, z: -.02 } : { x: .05, y: -.02, z: 0 };
    window.__puente.cuarto.conManos({ landmarks: [L], worldLandmarks: [W], handedness: [[{ categoryName: 'Left' }]] });
  }, pellizco);
  await mano(false); await t7.waitForTimeout(300); await mano(false); await t7.waitForTimeout(200);
  const ap = await t7.evaluate(() => window.__puente.cuarto.apunta);
  t(ap && ap.x < .48 && ap.y < .5, 'el índice mueve el puntero hacia donde apunta: ' + JSON.stringify(ap));
  t(await t7.evaluate(() => window.__puente.cuarto.manosVistas) === 1, 'se ve la mano');
  await mano(true); await t7.waitForTimeout(150); await mano(false); await t7.waitForTimeout(250);
  t(recibido.some((m) => m.t === 'raton' && m.a === 'bajar') && recibido.some((m) => m.t === 'raton' && m.a === 'subir'), 'pellizcar = clic en la PC');
  await cT7.close(); await cP7.close();
}
/* EL RESPALDO POR LA SALA: si el teléfono no logra conectar directo (otra red, sin servidor de paso), la imagen llega en
   cuadros por La Sala y el mouse, el Deck y Matzi van por el mismo camino */
{
  const cod8 = '9753';
  const cP8 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP8);
  await cP8.addInitScript((c) => { try{ localStorage.setItem('puente.codigo', JSON.stringify(c)); }catch{}
    navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 640; k.height = 360; const g = k.getContext('2d'); let i = 0;
      setInterval(() => { g.fillStyle = `hsl(${i++ * 9 % 360} 70% 45%)`; g.fillRect(0, 0, 640, 360); }, 33); return k.captureStream(30); }; }, cod8);
  const p8 = await cP8.newPage(); p8.on('pageerror', (e) => errores.push('pc8: ' + e.message));
  await p8.goto(`http://127.0.0.1:${P}/puente/pc.html`); await p8.waitForTimeout(600); await p8.click('#compartir'); await p8.check('#permiso');
  const cT8 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await conf(cT8);
  /* un teléfono en otra red: su WebRTC nunca conecta */
  await cT8.addInitScript(() => { globalThis.PUENTE_ESPERA_SALA = 1500; try{ localStorage.setItem('puente.manos', 'false'); localStorage.setItem('puente.modo', '"tocar"'); }catch{}
    window.RTCPeerConnection = class { constructor(){ this.connectionState = 'new'; this.iceConnectionState = 'new'; }
      async setRemoteDescription(d){ this.remoteDescription = d; } async createAnswer(){ return { type: 'answer', sdp: 'v=0' }; }
      async setLocalDescription(d){ this.localDescription = d; } async addIceCandidate(){} close(){} }; });
  const t8 = await cT8.newPage(); t8.on('pageerror', (e) => errores.push('tel8: ' + e.message));
  await t8.goto(`http://127.0.0.1:${P}/puente/telefono.html`);
  await t8.fill('#cod', cod8); await t8.click('#entrar');
  await t8.waitForFunction(() => window.__puente.porSala && document.querySelector('#vid').videoWidth > 0, null, { timeout: 20000 }).catch(() => {});
  t(await t8.evaluate(() => !!window.__puente.porSala), 'sin conexión directa, se pasa solo al respaldo por La Sala');
  await t8.waitForTimeout(1500);
  const c8 = await t8.evaluate(() => { const v = document.querySelector('#vid'), k = document.createElement('canvas'); k.width = 20; k.height = 20; const g = k.getContext('2d'); g.drawImage(v, 0, 0, 20, 20); return [...g.getImageData(10, 10, 1, 1).data].slice(0, 3); });
  t(c8.some((x) => x > 40), 'la imagen de la PC llega en cuadros: ' + c8);
  t((await p8.textContent('#cTel b')).includes('La Sala'), 'la PC dice que va por La Sala');
  recibido.length = 0;
  const cdp8 = await cT8.newCDPSession(t8);
  const caja8 = await t8.evaluate(() => { const v = document.querySelector('#vid'), r = v.getBoundingClientRect(), k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight);
    const w = v.videoWidth * k, h = v.videoHeight * k; return { x0: r.left + (r.width - w) / 2, y0: r.top + (r.height - h) / 2, w, h }; });
  await cdp8.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: caja8.x0 + caja8.w * .7, y: caja8.y0 + caja8.h * .3 }] }); await t8.waitForTimeout(60);
  await cdp8.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t8.waitForTimeout(500);
  const b8 = recibido.find((m) => m.t === 'raton' && m.a === 'bajar');
  t(b8 && Math.abs(b8.x - .7) < .03 && Math.abs(b8.y - .3) < .03, 'tocar por La Sala da clic en el mismo punto de la PC: ' + JSON.stringify(b8));
  await t8.locator('#modos [data-m=deck]').tap(); await t8.waitForTimeout(600);
  t((await t8.$$('.dk-tabs button')).length >= 6, 'el Deck también llega por La Sala');
  recibido.length = 0;
  await t8.evaluate(() => window.__puente.matzi.preguntar({ pregunta: 'qué ves' })); await t8.waitForTimeout(800);
  t(recibido.some((m) => m.t === 'matzi' && m.pregunta === 'qué ves') && (await t8.textContent('#mResp')).includes('Eliminar'), 'y Matzi contesta por La Sala');
  /* Equipo: dormir, prender y despertar a una hora */
  await t8.locator('.dk-tabs button', { hasText: 'Equipo' }).tap(); await t8.waitForTimeout(200); recibido.length = 0;
  await t8.locator('#equipo [data-e=dormir]').tap(); await t8.locator('#equipo [data-e=prender]').tap();
  await t8.fill('#eHora', '06:45'); await t8.locator('#equipo [data-e=despertar]').tap(); await t8.waitForTimeout(500);
  t(recibido.some((m) => m.t === 'energia' && m.a === 'dormir') && recibido.some((m) => m.t === 'energia' && m.a === 'prender')
    && recibido.some((m) => m.t === 'energia' && m.a === 'despertar' && m.hora === '06:45'), 'Dormir, Prender y «Despertar a las 06:45» llegan a MAZI HUB: ' + JSON.stringify(recibido.filter((m) => m.t === 'energia')));
  await t8.screenshot({ path: '/tmp/puente-equipo2.png' });
  await cT8.close(); await cP8.close();
}
/* QUE ARRANQUE SOLA: pc.html?auto=1 (la abre el Kit al prender) comparte sin que nadie toque nada */
{
  const cP6 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await conf(cP6);
  await cP6.addInitScript(() => { navigator.mediaDevices.getDisplayMedia = async () => { const k = document.createElement('canvas'); k.width = 320; k.height = 180; k.getContext('2d').fillRect(0, 0, 9, 9); return k.captureStream(10); }; });
  const p6 = await cP6.newPage(); p6.on('pageerror', (e) => errores.push('pc6: ' + e.message));
  await p6.goto(`http://127.0.0.1:${P}/puente/pc.html?auto=1`); await p6.waitForTimeout(1600);
  t((await p6.textContent('#cImg b')) === 'Compartiendo', 'con ?auto=1 comparte sola');
  await cP6.close();
}
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close(); web.close(); hub.close(); obsSrv.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
