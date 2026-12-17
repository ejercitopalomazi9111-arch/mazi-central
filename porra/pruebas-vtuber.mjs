// node porra/pruebas-vtuber.mjs — el modo VTuber (Carlos, 17 dic: «si un día prefiero usar un vtuber dale soporte»).
// Carga el avatar de fábrica, lo pone en el live en vez de la cámara, y le finge una cara: que gire la cabeza, abra la
// boca, sonría y parpadee. Y la «App VTuber»: que el fondo verde de VTube Studio o VSeeFace se quite.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
await p.goto(URL_);
await p.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', gags: false, npc: 'nada', avatar: 'vtuber', v: 2 })); });
await p.reload();
ok(await p.locator('.seg[data-aj=avatar] [data-v=vtuber][aria-pressed=true]').count() === 1, 'el inicio trae Avatar: Tu cara · VTuber · App VTuber');
await p.click('#empezar');
await p.waitForFunction(() => window.porra.avatar && window.porra.escena.videoVivo?.videoWidth === 360, null, { timeout: 60000 }).catch(() => {});
const r = await p.evaluate(() => ({ nombre: window.porra.avatar?.nombre, w: window.porra.escena.videoVivo?.videoWidth, real: window.porra.video?.videoWidth, otro: window.porra.escena.videoVivo !== window.porra.video, suelta: document.querySelector('.p-vivo').classList.contains('sinmarco') && getComputedStyle(document.querySelector('.p-cam')).borderTopWidth === '0px' }));
ok(r.nombre && r.w === 360 && r.otro && r.suelta, 'el live enseña el avatar suelto, sin recuadro (no la webcam): ' + JSON.stringify(r));
/* una cara de mentira: girada, riendo con la boca abierta */
await p.evaluate(() => { const v = window.porra.vigia; v.genCam = 999; v.estado = { ...v.estado, cara: true, gestos: { smile: .9, jaw: .9, cejas: 0, parp: 0 }, yaw: .35, matriz: null }; });
await p.waitForTimeout(2500);
const m = await p.evaluate(() => { const a = window.porra.avatar, ex = a.vrm.expressionManager; return { giro: a.vrm.humanoid.getNormalizedBoneNode('head').rotation.y, aa: ex.getValue('aa'), feliz: ex.getValue('happy') }; });
ok(Math.abs(m.giro) > .15, 'gira la cabeza contigo: ' + m.giro.toFixed(2));
ok(m.aa > .5 && m.feliz > .3, `abre la boca y sonríe (aa ${m.aa.toFixed(2)}, happy ${m.feliz.toFixed(2)})`);
await p.evaluate(() => { const v = window.porra.vigia; v.estado = { ...v.estado, gestos: { smile: 0, jaw: 0, cejas: 0, parp: 1 } }; });
await p.waitForTimeout(1500);
ok(await p.evaluate(() => window.porra.avatar.vrm.expressionManager.getValue('blink')) > .7, 'parpadea cuando tú parpadeas');
await p.screenshot({ path: process.env.FOTO || '/tmp/porra-vtuber.png' });
/* App VTuber: el verde se va */
const croma = await p.evaluate(() => { const e = window.porra.escena, c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d');
  g.fillStyle = '#00b140'; g.fillRect(0, 0, 64, 36); g.fillStyle = '#e0b090'; g.fillRect(24, 8, 16, 20);
  const o = document.createElement('canvas'); o.width = 64; o.height = 36; const og = o.getContext('2d'); e.espejo = false; e.pintarCroma(og, c, 0, 0, 64, 36, 64, 36);
  const d = og.getImageData(0, 0, 64, 36).data, a = (x, y) => d[(y * 64 + x) * 4 + 3]; return [a(2, 2), a(32, 18)]; });
ok(croma[0] < 20 && croma[1] > 240, 'App VTuber: el fondo verde se vuelve transparente y la persona no: ' + croma);
ok(!errores.length, 'sin errores: ' + errores.join(' | '));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
