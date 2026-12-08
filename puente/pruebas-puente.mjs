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
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.task': 'application/octet-stream' };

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
  ws.alMensaje = (m) => { const o = JSON.parse(m); if(o.t === 'hola') ws.send(JSON.stringify({ t: 'hola', version: 'prueba' })); else recibido.push(o); }; });
await new Promise((ok) => hub.listen(0, '127.0.0.1', ok));
const H = hub.address().port;

const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const errores = [];
const conf = (ctx) => ctx.addInitScript(([P, H]) => { globalThis.PUENTE_RELEVO = `ws://127.0.0.1:${P}/relevo`; globalThis.PUENTE_AYUDANTE = `ws://127.0.0.1:${H}/puente`; }, [P, H]);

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
await pc.screenshot({ path: '/tmp/puente-pc.png' });

/* EL TELÉFONO: iPhone 13 acostado, sin manos (la cámara de prueba no trae manos; los gestos se prueban aparte y aquí por el canal) */
const cTel = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await conf(cTel);
await cTel.addInitScript(() => { try{ localStorage.setItem('puente.manos', 'false'); localStorage.setItem('puente.visor', 'true'); }catch{} });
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
const chicos = await t2.evaluate(() => [...document.querySelectorAll('button,input')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 26; }).map((e) => e.id));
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
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close(); web.close(); hub.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
