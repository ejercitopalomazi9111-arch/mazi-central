/* Los tres modos (Carlos, 17 dic): Todo, Twitch (de fábrica: nada inventado y música propia) y Mío (un switch por cosa);
   y el letrero de «vuelvo» cabe en todo. Necesita el servidor de pruebas en 127.0.0.1:8761 (python3 -m http.server 8761
   desde la raíz del repo). */
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] });
let pasan = 0, fallan = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); c ? pasan++ : fallan++; };
const err = [];
async function abrir(ajustes, alClic) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 680 }, permissions: ['camera','microphone'] }); const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
  await p.goto('http://127.0.0.1:8761/porra/index.html'); await p.evaluate((a) => localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, avatar: 'cara', v: 2, ...a })), ajustes); await p.reload();
  if (alClic) await alClic(p);
  await p.click('#empezar');
  /* desde el primer cuadro: los espectadores inventados no se pueden asomar ni un instante */
  const asomo = await p.evaluate(async () => { let vio = ''; const t0 = performance.now(); while (performance.now() - t0 < 7000) { const v = document.querySelector('.p-badge .ver'); if (v && !v.hidden && /viendo/.test(v.textContent)) vio = v.textContent; await new Promise((r) => requestAnimationFrame(r)); } return vio; });
  await p.waitForFunction(() => window.porra?.stream, null, { timeout: 20000 }); await p.waitForTimeout(800);
  /* las alertas inventadas, a la fuerza y contadas */
  const al = await p.evaluate(async () => { const tipos = []; const e = window.porra.escena, o = e.alerta.bind(e); e.alerta = (x) => { tipos.push(x.tipo || (/seguir/.test(x.abajo) ? 'seguir' : 'otra')); return Promise.resolve(); };
    const s = window.porra.stream; for (let i = 0; i < 60; i++) if (s.conAlertas || s.conDinero) s.alertaAzar(); e.alerta = o; return tipos; });
  await p.waitForTimeout(7000);
  const r = await p.evaluate(() => { const v = document.querySelector('.p-badge .ver'), a = document.querySelector('.p-aviso');
    return { ver: !!v && !v.hidden, aviso: !!a && !a.hidden, msgs: document.querySelectorAll('.p-msg').length, lic: window.porra.aj.licencia, perfil: window.porra.aj.perfil }; });
  return { p, ctx, r, al, asomo };
}
/* 1. de fábrica: Twitch */
let { p, ctx, r, al, asomo } = await abrir({ npc: 'mucho', licencia: 'canciones' });
ok(!asomo, 'en Twitch los espectadores inventados no se asoman ni al arrancar ' + (asomo || ''));
ok(r.perfil === 'twitch', 'de fábrica abre en Twitch');
ok(!r.ver && r.msgs === 0 && !al.length && r.lic === 'stream', `Twitch: sin espectadores, chat ni alertas inventadas y con música propia (${r.msgs} msgs, ${al.length} alertas)`);
await p.evaluate(() => window.porra.escena.brb('arte/chicas/kiki-1.webp', 'Fui por unas papas, no te vayas')); await p.waitForTimeout(1200);
for (const [w, h] of [[1100, 680], [1366, 768], [390, 844], [640, 420]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);
  const c = await p.evaluate(() => { const hijos = [...document.querySelectorAll('.p-brb > *')].filter((e) => !e.hidden).map((e) => e.getBoundingClientRect()); return [Math.min(...hijos.map((x) => x.top)), Math.max(...hijos.map((x) => x.bottom)), innerHeight, Math.max(...hijos.map((x) => x.right)), innerWidth]; });
  ok(c[0] >= 0 && c[1] <= c[2] && c[3] <= c[4], `el letrero de vuelvo cabe en ${w}×${h}`); }
await ctx.close();
/* 2. Mío: chat inventado con aviso, alertas de seguidores, sin dinero ni espectadores */
({ p, ctx, r, al } = await abrir({}, async (p) => { await p.click('.seg[data-aj=perfil] [data-v=mio]'); await p.waitForTimeout(100);
  const vis = await p.isVisible('#switches'); ok(vis, 'Mío enseña los switches');
  await p.click('#switches [data-aj=fAlertas]'); }));
ok(r.perfil === 'mio' && r.msgs > 0 && r.aviso, `Mío: chat inventado con el aviso de bots (${r.msgs} msgs)`);
ok(!r.ver, 'Mío: sin espectadores inventados');
ok(al.length > 0 && al.every((x) => x === 'seguir'), `Mío: alertas sí, donaciones no (${[...new Set(al)].join(',')})`);
await ctx.close();
/* 3. Todo */
({ p, ctx, r, al } = await abrir({ perfil: 'todo' }));
ok(r.ver && r.msgs > 0 && al.some((x) => ['sub', 'regalo', 'dinero'].includes(x)), `Todo: con todo (${[...new Set(al)].join(',')})`);
await ctx.close();
ok(!err.length, 'sin errores ' + err.join(' | ')); await b.close();
console.log(`\n${pasan} pasan · ${fallan} fallan`); process.exit(fallan ? 1 : 0);
