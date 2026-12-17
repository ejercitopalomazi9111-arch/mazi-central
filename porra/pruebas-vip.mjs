// node porra/pruebas-vip.mjs — el trato especial (Carlos, 17 dic): el top de donadores y los subs se notan. Dona alguien
// de verdad → queda TOP 1 con burbuja dorada y alerta VIP; un sub sale en morado; los dos pagan la mitad en los
// comandos; al volver otro día, el top entra con alerta propia; y los cristales de la paloma sólo salen a veces.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms)); const errores = [];
const p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(e.message));
await p.goto(URL_);
await p.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', gags: false, npc: 'poco', perfil: 'todo', fCuanto: 'poco', v: 2 })); localStorage.removeItem('porra.vip'); localStorage.removeItem('porra.puntos');
  localStorage.setItem('porra.conexiones', JSON.stringify({ tiktok: { si: true } })); });
await p.reload(); await p.routeWebSocket(/localhost:21213/, () => {}); await p.click('#empezar'); await espera(4000);
await p.waitForFunction(() => window.porra.mezcla, null, { timeout: 15000 });
await p.evaluate(() => { window.porra.stream.meme = () => {}; const e = window.porra.escena; window.__al = []; const a = e.alerta.bind(e); e.alerta = (x) => { window.__al.push(x); return a(x); }; });
const ev = (o) => p.evaluate((o) => window.porra.mezcla.recibir(o), o);
const q = (nombre, insignias = []) => ({ nombre, color: '#a970ff', insignias });
/* alguien normal platica: burbuja normal */
await ev({ tipo: 'chat', red: 'twitch', quien: q('Normalito'), texto: 'hola' });
await ev({ tipo: 'dinero', red: 'streamlabs', quien: q('Carla'), monto: 500, moneda: 'MXN', texto: 'para las papas' });
await espera(300);
const al = await p.evaluate(() => window.__al.at(-1));
ok(al?.vip && /TOP 1/.test(al.etiqueta), 'la donación la vuelve TOP 1 y su alerta sale VIP: ' + al?.etiqueta);
await ev({ tipo: 'chat', red: 'streamlabs', quien: q('Carla'), texto: 'gracias!!' });
await espera(400);
const carla = await p.evaluate(() => { const m = [...document.querySelectorAll('.p-msg')].find((x) => x.textContent.includes('gracias!!')); return m && [m.className, m.querySelector('.ins')?.textContent]; });
ok(carla && /vip-top/.test(carla[0]) && /vip-1/.test(carla[0]) && carla[1] === 'TOP 1', 'su burbuja es dorada y dice TOP 1: ' + carla);
const normal = await p.evaluate(() => [...document.querySelectorAll('.p-msg')].find((x) => x.textContent.includes('Normalito'))?.className);
ok(normal && !/vip/.test(normal), 'el que no ha apoyado sale normal');
/* un sub de Twitch: morado */
await ev({ tipo: 'chat', red: 'twitch', quien: q('Subby', ['SUB']), texto: 'soy sub' }); await espera(300);
const sub = await p.evaluate(() => [...document.querySelectorAll('.p-msg')].find((x) => x.textContent.includes('soy sub'))?.className);
ok(/vip-sub/.test(sub || ''), 'el sub sale en morado: ' + sub);
/* comandos a mitad de precio */
const precio = await p.evaluate(() => { const m = window.porra.mezcla; const s = [...m.reales.values()].find((x) => x.nombre === 'Subby'), n = [...m.reales.values()].find((x) => x.nombre === 'Normalito');
  m.puntos[m.llave(s)] = 1000; m.puntos[m.llave(n)] = 1000; m.ultEfecto = -1e9; m.comando(s, '!bonk'); m.ultEfecto = -1e9; m.comando(n, '!bonk'); return [m.saldo(s), m.saldo(n)]; });
ok(precio[0] === 975 && precio[1] === 950, 'el sub paga la mitad del !bonk (25 contra 50): ' + precio);
/* !donadores */
await ev({ tipo: 'chat', red: 'twitch', quien: q('Normalito'), texto: '!donadores' }); await espera(500);
ok(await p.evaluate(() => [...document.querySelectorAll('.p-msg')].some((x) => /Top donadores: 1\. Carla/.test(x.textContent))), '!donadores dice quién es el top');
/* los créditos traen el top */
ok(await p.evaluate(() => window.porra.mezcla.creditosTop()[0] === '1. Carla'), 'los créditos traen el top donador');
/* otro día: Carla vuelve y entra con alerta propia */
await p.evaluate(() => { localStorage.setItem('porra.vip', JSON.stringify(window.porra.mezcla.vip)); });
await p.reload(); await p.routeWebSocket(/localhost:21213/, () => {}); await p.click('#empezar'); await espera(3000);
await p.waitForFunction(() => window.porra.mezcla, null, { timeout: 15000 });
await p.evaluate(() => { window.porra.stream.meme = () => {}; const e = window.porra.escena; window.__al = []; const a = e.alerta.bind(e); e.alerta = (x) => { window.__al.push(x); return a(x); }; });
await ev({ tipo: 'chat', red: 'streamlabs', quien: q('Carla'), texto: 'ya llegué' }); await espera(2600);
const ent = await p.evaluate(() => window.__al.find((x) => x.tipo === 'vip'));
ok(ent && /Carla/.test(ent.arriba), 'al volver, el top entra con su alerta: ' + ent?.arriba);
ok(await p.locator('.p-alerta.vip').count() === 1, 'la tarjeta VIP está en pantalla');
await espera(1200); await p.screenshot({ path: process.env.FOTO || '/tmp/porra-vip.png' });
/* los cristales: con el azar alto no salen, con el azar bajo sí, y al VIP siempre */
const cristales = async (azar, vip) => { await p.waitForFunction(() => !window.porra.escena.alertando, null, { timeout: 20000 });
  return p.evaluate(async ([azar, vip]) => { const r = Math.random; Math.random = () => azar; window.porra.escena.alerta({ tipo: 'seguir', vip, arriba: 'Prueba', abajo: 'x' });
    await new Promise((s) => setTimeout(s, 900)); Math.random = r; return !!document.querySelector('.p-palomita'); }, [azar, vip]); };
ok(!(await cristales(.95, false)), 'con mala suerte, la alerta normal sale sin cristales');
ok(await cristales(.05, false), 'con buena suerte, sí salen');
ok(await cristales(.95, true), 'al VIP le salen siempre');
/* SIN STREAM DE VERDAD (Carlos: «que también funcione desconectado»): el chat inventado arma su propio top */
{ const c2 = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] }); const s = await c2.newPage(); s.on('pageerror', (e) => errores.push('sin red ' + e.message));
  await s.goto(URL_); await s.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', gags: false, npc: 'poco', perfil: 'todo', fCuanto: 'poco', v: 2 })); localStorage.removeItem('porra.conexiones'); });
  await s.reload(); await s.click('#empezar'); await s.waitForFunction(() => window.porra.stream && window.porra.comunidad, null, { timeout: 15000 });
  const r = await s.evaluate(async () => { const st = window.porra.stream, c = window.porra.comunidad; st.meme = () => {}; const e = window.porra.escena, al = []; const a = e.alerta.bind(e); e.alerta = (x) => { al.push(x); return a(x); };
    const rico = c.regulares[0]; rico.insignia = ''; const sub = c.regulares.find((x, i) => i > 0 && /^SUB/.test(x.insignia || '')) || Object.assign(c.regulares[1], { insignia: 'SUB 3m' });
    st.bits(rico, 5000); const m1 = c.decir(rico, ['soy rico', '']), m2 = c.decir(sub, ['soy sub', '']);
    return { sinMezcla: !c.mezcla, alerta: al.at(-1), clase1: m1?.className, ins: rico.insignia, clase2: m2?.className, cred: c.topSim()[0]?.[0] === rico.nombre }; });
  ok(r.sinMezcla, 'sin redes conectadas no hay mezcla (es el chat inventado solo)');
  ok(r.alerta?.vip && /TOP 1/.test(r.alerta.etiqueta), 'el que dona mucho queda TOP 1 con alerta VIP: ' + r.alerta?.etiqueta);
  ok(/vip-top/.test(r.clase1 || '') && r.ins === 'TOP 1', 'su burbuja sale dorada con TOP 1: ' + r.clase1);
  ok(/vip-sub/.test(r.clase2 || ''), 'los subs inventados salen en morado: ' + r.clase2);
  ok(r.cred, 'el top inventado va a los créditos');
  await c2.close(); }
ok(!errores.length, 'sin errores: ' + errores.join(' | '));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
