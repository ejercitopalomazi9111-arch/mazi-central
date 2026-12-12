/* VRChat VR en la página del teléfono, en un navegador de verdad (sin PC): se elige «VRChat VR», se entra al visor con un
   control de PlayStation de mentiras y una imagen de dos ojos (rojo | azul), y se revisa lo que se le manda a la PC.
   Necesita el servidor del repo en :8765 (python3 -m http.server 8765).   node puente/pruebas-vr-completo-pantalla.mjs */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8765';
let bien = 0, mal = 0;
const ok = (c, que) => { if(c) bien++; else { mal++; console.log('  ✗', que); } };

const nav = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await nav.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true });
await ctx.addInitScript(() => {
  /* el control: palanca izquierda adelante, ✕ apretado */
  const b = (n) => ({ pressed: n === 0, value: n === 0 ? 1 : 0 });
  window.__pad = { connected: true, id: 'DualSense', mapping: 'standard', axes: [0, -1, 0, 0], buttons: Array.from({ length: 17 }, (_, n) => b(n)) };
  navigator.getGamepads = () => [window.__pad];
});
const pg = await ctx.newPage();
const errores = []; pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => { if(m.type() === 'error') errores.push(m.text()); });
await pg.goto(BASE + '/puente/telefono.html');
await pg.click('#opciones [data-op="completo"]');
ok(await pg.locator('#opciones [data-op="completo"]').getAttribute('aria-checked') === 'true', 'se elige «VRChat VR»');
ok((await pg.textContent('#entrar')).includes('VRChat VR'), 'el botón dice a dónde entras');
/* la imagen de la PC: dos ojos, rojo | azul */
await pg.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
  const pinta = () => { x.fillStyle = '#f00'; x.fillRect(0, 0, 640, 720); x.fillStyle = '#00f'; x.fillRect(640, 0, 640, 720); };
  pinta(); setInterval(pinta, 100);
  const v = document.getElementById('vid'); v.srcObject = c.captureStream(30); await v.play().catch(() => {});
  window.__puente.abrirVisor();
});
await pg.waitForTimeout(1200);
const r = await pg.evaluate(() => {
  const svr = window.__puente.enviados.filter((m) => m.t === 'svr');
  const lz = document.getElementById('lienzo'), w = lz.width, h = lz.height;
  const gl = lz.getContext('webgl');
  window.__puente.lente.pintar({ lente: true, sbs: true });   /* se lee en el mismo turno en que se pinta */
  const px = (x, y) => { const b = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return [...b]; };
  return { n: svr.length, u: svr[svr.length - 1], viejos: window.__puente.enviados.filter((m) => m.t === 'eje' || m.t === 'gesto').length, izq: px(Math.round(w / 4), Math.round(h / 2)), der: px(Math.round(3 * w / 4), Math.round(h / 2)) };
});
ok(r.n > 30, 'manda cabeza y manos unas 60 veces por segundo (' + r.n + ' en 1.2 s)');
ok(r.u && r.u.c.length === 7 && Math.abs(r.u.c[1] - 1.6) < .2, 'la cabeza va a tu altura');
ok(r.u.m[0].v === 1 && r.u.m[1].v === 1 && r.u.m[0].p.length === 12, 'sin ver las manos, van en reposo (no desaparecen)');
ok(r.u.m[0].s[1] === 1, 'palanca izquierda adelante = caminar');
ok((r.u.m[1].b & 1) === 1, '✕ = A derecha (saltar)');
ok(r.viejos === 0, 'no manda los ejes ni gestos del modo escritorio');
ok(r.izq[0] > 150 && r.izq[2] < 80, 'el ojo izquierdo ve la mitad izquierda (rojo): ' + r.izq);
ok(r.der[2] > 150 && r.der[0] < 80, 'el ojo derecho ve la mitad derecha (azul): ' + r.der);
/* girar la cabeza cambia lo que se manda */
const antes = r.u.c.slice(3);
await pg.evaluate(() => { const e = new Event('deviceorientation'); Object.assign(e, { alpha: 40, beta: 0, gamma: 90 }); dispatchEvent(e); });
await pg.waitForTimeout(100);
const despues = await pg.evaluate(() => window.__puente.enviados.filter((m) => m.t === 'svr').pop().c.slice(3));
ok(despues.some((x, i) => Math.abs(x - antes[i]) > .05), 'girar el teléfono gira la cabeza');
/* Share = recentrar */
await pg.evaluate(() => { window.__pad.buttons[8] = { pressed: true, value: 1 }; });
await pg.waitForTimeout(100);
await pg.evaluate(() => { window.__pad.buttons[8] = { pressed: false, value: 0 }; });
await pg.waitForTimeout(100);
const rec = await pg.evaluate(() => { const c = window.__puente.enviados.filter((m) => m.t === 'svr').pop().c; return c; });
/* después de recentrar se ve al frente: −z del giro (qx,qy,qz,qw) casi sin componente en x */
const [qx, qy, qz, qw] = rec.slice(3);
const fx = -2 * (qx * qz + qw * qy);
ok(Math.abs(fx) < .05, 'Share pone al frente lo que ves');
/* la reproyección: con la cabeza girada 20° a la izquierda desde que la PC dibujó, el centro del ojo muestra lo que en el cuadro
   estaba a la izquierda (verde) y girada a la derecha, lo de la derecha (rojo) */
const repro = await pg.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
  const pinta = () => { x.fillStyle = '#f00'; x.fillRect(0, 0, 1280, 720); x.fillStyle = '#0f0'; x.fillRect(0, 0, 320, 720); x.fillRect(640, 0, 320, 720); };
  pinta(); setInterval(pinta, 100);
  const v = document.getElementById('vid'); v.srcObject = c.captureStream(30); await v.play().catch(() => {});
  await new Promise((r) => setTimeout(r, 400));
  const lz = document.getElementById('lienzo'), gl = lz.getContext('webgl');
  const leer = (th) => { const cs = Math.cos(th), sn = Math.sin(th);
    window.__puente.lente.pintar({ lente: false, sbs: true, llenar: true, escala: 1, giro: new Float32Array([cs, 0, -sn, 0, 1, 0, sn, 0, cs]) });
    const b = new Uint8Array(4); gl.readPixels(Math.round(lz.width / 4), Math.round(lz.height / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return [...b]; };
  return { izq: leer(20 * Math.PI / 180), der: leer(-20 * Math.PI / 180) };
});
ok(repro.izq[1] > 150 && repro.izq[0] < 80, 'cabeza girada a la izquierda: se ve lo de la izquierda del cuadro (' + repro.izq + ')');
ok(repro.der[0] > 150 && repro.der[1] < 80, 'cabeza girada a la derecha: se ve lo de la derecha (' + repro.der + ')');
ok(await pg.evaluate(() => document.getElementById('manos').textContent === ''), 'sin el letrero de «manos» abajo');
ok(errores.length === 0, 'sin errores en consola: ' + errores.slice(0, 3).join(' | '));
await pg.screenshot({ path: process.env.FOTO || '/tmp/vr-completo.png' });
await nav.close();
console.log(`${bien} de ${bien + mal} bien`);
process.exit(mal ? 1 : 0);
