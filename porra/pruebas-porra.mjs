// node porra/pruebas-porra.mjs [carpeta de capturas] — prueba Porra en un Chromium de verdad con cámara y micrófono de
// mentira (la imagen de prueba del navegador): arranca, hace un clip de cada plantilla, pat y bonk, sin errores de consola.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const OUT = process.argv[2] || '/tmp'; fs.mkdirSync(OUT, { recursive: true });
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
await ctx.route(/i\.redd\.it|imgur\.com/, (r) => r.fulfill({ path: new URL('./arte/bate.png', import.meta.url).pathname, contentType: 'image/png' }));
const p = await ctx.newPage(); const errores = [];
p.on('pageerror', (e) => errores.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/wasm streaming|falling back to ArrayBuffer|TensorFlow Lite|XNNPACK/.test(m.text())) errores.push('console ' + m.text()); if (m.type() === 'warning' && /Porra/.test(m.text())) console.log('aviso', m.text()); });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
await p.goto(URL_); await p.evaluate(() => localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', perfil: 'todo' })));
await p.reload(); await p.screenshot({ path: `${OUT}/0-inicio.png` });
await p.click('#empezar'); await p.waitForTimeout(6000);
ok(await p.locator('.p-vivo').isVisible(), 'el live sale');
/* la barra está escondida hasta que tocas la pantalla */
ok(await p.evaluate(() => getComputedStyle(document.querySelector('#barra')).opacity === '0'), 'la barra empieza escondida');
await p.mouse.click(683, 420); await p.waitForTimeout(400); ok(await p.evaluate(() => document.querySelector('#barra').classList.contains('ver')), 'tocar la pantalla enseña la barra');
await p.addStyleTag({ content: '#barra{opacity:1!important;pointer-events:auto!important}' });
/* lo que pasa solo (canjes, memes, alertas) se apaga para que las pruebas de clips no choquen con un «Clip God» al azar */
await p.waitForFunction(() => window.porra.stream, null, { timeout: 15000 }).catch(() => {}); await p.evaluate(() => { const s = window.porra.stream; if (s) for (const k in s.prox) s.prox[k] = 1e9; });
ok((await p.evaluate(() => window.porra.rollos.cam?.cuadros.length)) > 30, 'el rollo de la cámara se llena');
/* la música de la casa viene de fábrica: sin cargar nada, los clips usan una canción real y dan su crédito */
{ const libre = () => p.waitForFunction(() => !window.porra.escena.ocupado && !window.porra.armando, null, { timeout: 40000 }).catch(() => {});
  await libre();
  const rp = p.evaluate(async () => { const d = window.porra; d.ultimoClip = 0; const ok = await d.hacer({ tipo: 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: 'edit5' }); return [ok, d.ultimo?.plan?.nombre, d.ultimo?.plan?.credito, d.ultimo?.plan?.bpm]; });
  await p.waitForSelector('.p-carta', { timeout: 30000 }).catch(() => {}); const dur = await p.evaluate(() => window.porra.ultimo?.duracion || 9);
  await p.waitForTimeout((dur - .6) * 1000); await p.screenshot({ path: `${OUT}/credito.png` });
  const r = await rp;
  ok(r[0] && r[1] === 'cancion' && /^Música: .+ · .+ \(CC BY/.test(r[2]), 'de fábrica suena una canción de la casa: ' + r.slice(2).join(' · '));
  const casa = await p.evaluate(async () => { const l = await (await import('./motor/canciones.js')).musicaCasa(); const r = await Promise.all(l.map((c) => fetch(c.url, { method: 'HEAD' }).then((x) => x.ok))); return [l.length, r.filter(Boolean).length]; });
  ok(casa[0] >= 25 && casa[0] === casa[1], 'las canciones de la casa están todas: ' + casa.join('/')); }
await p.waitForTimeout(2500);
for (const pl of ['reaccionan', 'edit5', 'diabolico', 'circulo', 'reaccion', 'volteos', 'cualquiera', 'replay', 'drama', 'glitch', 'silla', 'anime', 'bass', 'rebobina']) {
  await p.waitForFunction(() => !window.porra.escena.ocupado && !window.porra.armando, null, { timeout: 40000 }).catch(() => {});
  const r = p.evaluate((pl) => { const d = window.porra; d.ultimoClip = 0; return d.hacer({ tipo: pl === 'volteos' ? 'volteos' : 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: pl }); }, pl);
  /* fuerza la plantilla con una «IA» de mentira */
  await p.waitForTimeout(100);
  await p.waitForSelector('.p-carta', { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(3200); await p.screenshot({ path: `${OUT}/clip-${pl}.png` });
  if (pl === 'reaccionan') ok(/^Clip de \S/.test(await p.locator('.p-quien').first().textContent({ timeout: 1000 }).catch(() => '')), 'sale quién hizo el clip');
  ok(await r, 'clip ' + pl);
}
await p.evaluate(() => window.porra.escena.pat()); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/pat.png` }); await p.waitForTimeout(1800);
await p.evaluate(() => window.porra.escena.bonk()); await p.waitForTimeout(420); await p.screenshot({ path: `${OUT}/bonk.png` }); await p.waitForTimeout(1500);
ok(await p.locator('.p-msg').count() > 3, 'el chat corre');
/* la comunidad: troll castigado, encuesta, excusas, sorteo, raid, la luz de la cámara */
{ await p.waitForFunction(() => window.porra.comunidad, null, { timeout: 10000 });
  await p.evaluate(() => { const c = window.porra.comunidad; c.prox.chat = c.prox.ver = c.prox.entre = 1e9; c.troll(); c.encuesta(); c.esperaSi = { p: c.alguien(), hasta: performance.now() / 1000 + 30 }; c.alFrase('sí va, juguemos'); });
  await p.waitForTimeout(2600);
  ok(await p.locator('.p-msg.borrado').count() > 0 && await p.locator('.p-msg.mod').count() > 0, 'el mod borra la grosería y castiga');
  await p.evaluate(() => window.porra.comunidad.entreEllos(true)); await p.waitForTimeout(3200); ok(await p.evaluate(() => [...document.querySelectorAll('.p-msg')].some((m) => /@\S+/.test(m.textContent))), 'se hablan entre ellos con @');
  ok(await p.locator('.p-encuesta:not([hidden]) .op').count() >= 2, 'sale la encuesta con sus opciones'); await p.screenshot({ path: `${OUT}/comunidad.png` });
  const luz = await p.evaluate(() => window.porra.escena.medirLuz()); ok(luz && luz.media > 0, 'mide la luz de la cámara: ' + Math.round(luz?.media));
  await p.evaluate(() => { const c = window.porra.comunidad; c.gente = 500; for (let i = 0; i < 6; i++) c.cambioAudiencia(); });
  ok(await p.evaluate(() => window.porra.comunidad.gente !== 500), 'la audiencia sube y baja');
  await p.waitForFunction(() => document.querySelector('.p-encuesta').hidden, null, { timeout: 40000 }).catch(() => {}); }
/* como un stream completo: alertas, canjes, memes del banco, muro de emojis, fondo cambiado, créditos */
{ await p.evaluate(() => { const s = window.porra.stream; s.bits(window.porra.comunidad.alguien(), 500); s.canje('Fondo en llamas'); });
  await p.waitForTimeout(1500); ok(await p.locator('.p-alerta').count() > 0, 'sale la alerta de bits');
  await p.waitForTimeout(6000); ok(await p.evaluate(() => window.porra.escena.fx?.tipo === 'fuego'), 'el canje prende el fondo en llamas'); await p.screenshot({ path: `${OUT}/fuego.png` });
  /* sin persona en la cámara (la de prueba) no te tapa: la cámara sigue viéndose en el centro; y el efecto se quita solo */
  const centro = await p.evaluate(() => { const c = document.querySelector('.p-cam canvas'), g = c.getContext('2d'), d = g.getImageData(c.width / 2 - 5, c.height / 2 - 5, 10, 10).data; return [d[0], d[1], d[2]]; });
  ok(centro[1] > centro[0], 'sin persona, la cámara no queda tapada por el fuego: ' + centro);
  await p.evaluate(() => window.porra.escena.fondo('espacio', 1)); await p.waitForTimeout(2500); ok(await p.evaluate(() => !window.porra.escena.fx), 'el fondo se quita solo al acabar su tiempo');
  const n = await p.evaluate(() => window.porra.stream.memes.length); ok(n > 5, 'el banco de memes carga: ' + n);
  await p.evaluate(() => { window.porra.escena.memeVisible = false; window.porra.stream.meme('risa'); window.porra.stream.muro(); });
  await p.waitForTimeout(1200); ok(await p.locator('.p-meme').count() === 1 && await p.locator('.p-muro').count() > 3, 'meme en pantalla y muro de emojis'); await p.screenshot({ path: `${OUT}/meme.png` });
  await p.evaluate(() => window.porra.stream.creditos()); await p.waitForTimeout(3000); ok(await p.locator('.p-creditos h3').count() >= 2, 'los créditos del stream'); await p.screenshot({ path: `${OUT}/creditos.png` });
  await p.waitForTimeout(14000); }
/* el chat obedece: emojis según su personalidad, el tren del hype, y el letrero de «vuelvo» */
{ await p.evaluate(() => window.porra.comunidad.alFrase('a ver chat manden fueguito')); await p.waitForTimeout(5000);
  ok(await p.evaluate(() => [...document.querySelectorAll('.p-msg')].filter((m) => m.textContent.includes('🔥')).length >= 2), 'piden fueguito y el chat lo manda');
  await p.evaluate(() => window.porra.comunidad.alFrase('arranquen un tren del hype')); await p.waitForTimeout(2500);
  ok(await p.locator('.p-tren').count() === 1, 'sale el tren del hype'); await p.screenshot({ path: `${OUT}/tren.png` });
  await p.evaluate(() => { window.porra.comunidad.tren = null; window.porra.escena.tren(null); window.porra.stream.brb(true); }); await p.waitForTimeout(1500);
  ok(await p.locator('.p-brb img').count() === 1 && /VUELVO/.test(await p.locator('.p-brb h2').textContent()), 'el letrero de «vuelvo en 5 minutos» con meme'); await p.screenshot({ path: `${OUT}/brb.png` });
  await p.evaluate(() => window.porra.stream.brb(false)); await p.waitForTimeout(800); ok(await p.locator('.p-brb').count() === 0, 'al volver se quita el letrero'); }
/* el apuntador: avanza con lo que dices y las marcas hacen lo suyo */
{ const r = await p.evaluate(() => { const a = window.porra.apuntador; a.cargar('Hola chat hoy vamos a jugar [sonido: sub]\ny luego un meme [emojis] para cerrar'); a.oir('hola chat hoy vamos'); const p1 = a.pos; a.oir('vamos a jugar'); const p2 = a.pos; a.oir('y luego un meme'); return [p1, p2, a.pos, a.hechas.size, document.querySelector('.p-apuntador .toca')?.textContent]; });
  ok(r[0] === 4 && r[1] === 6 && r[2] === 10 && r[3] === 2, 'el apuntador avanza con tu voz y dispara sus marcas: ' + r.join(' · ')); await p.screenshot({ path: `${OUT}/apuntador.png` });
  await p.evaluate(() => window.porra.apuntador.cargar('')); }
/* subtítulos de película: español a la izquierda, inglés a la derecha, abajo en toda la pantalla */
await p.evaluate(() => window.porra.escena.subtitulo('qué onda chat, ¿cómo están?', "what's up chat, how are you?"));
const subs = await p.evaluate(() => { const b = document.querySelector('.p-subs'), [e, n] = b.children, r = b.getBoundingClientRect(), re = e.getBoundingClientRect(), rn = n.getBoundingClientRect(); return { abajo: innerHeight - r.bottom, izq: re.right <= rn.left, es: e.textContent, en: n.textContent }; });
ok(subs.abajo < 40 && subs.izq && subs.en.startsWith('what'), 'subtítulos abajo: español izquierda, inglés derecha');
/* lo que te ponen en la cara */
for (const tipo of ['lentes', 'laser', 'cuernos', 'doge']) { ok(await p.evaluate((t) => window.porra.escena.gagCara(t), tipo), 'en la cara: ' + tipo); await p.waitForTimeout(2200); await p.screenshot({ path: `${OUT}/cara-${tipo}.png` }); await p.waitForTimeout(4200); }
await p.click('#bClips'); await p.waitForTimeout(800); ok(await p.locator('.clip').count() > 0, 'se guardaron clips'); await p.screenshot({ path: `${OUT}/mis-clips.png` });
ok(!errores.length, 'cero errores de consola' + (errores.length ? ': ' + errores.slice(0, 4).join(' | ') : ''));
/* «Mi música»: una canción de prueba a 128 golpes por minuto; tiene que sacarle el ritmo y el clip tiene que usarla */
{ const sr = 22050, dur = 40, n = sr * dur, buf = Buffer.alloc(44 + n * 2), negra = 60 / 128;
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = i / sr, k = (t % negra), v = Math.sin(2 * Math.PI * (60 + 90 * Math.exp(-k * 30)) * k) * Math.exp(-k * 9) * .8 + Math.sin(t * 2 * Math.PI * 220) * .05; buf.writeInt16LE(Math.max(-32767, Math.min(32767, v * 32767 | 0)), 44 + i * 2); }
  fs.writeFileSync(`${OUT}/cancion-128.wav`, buf);
  await p.click('#cerrarClips'); await p.click('#bApagar'); await p.waitForTimeout(500);
  await p.setInputFiles('#archivosMusica', `${OUT}/cancion-128.wav`); await p.waitForFunction(() => /tuya/.test(document.querySelector('#musicaNota').textContent), null, { timeout: 30000 });
  const bpm = await p.evaluate(async () => (await (await import('./motor/canciones.js')).listarCanciones())[0]?.bpm);
  ok(Math.abs(bpm - 128) < 3, 'le saca el ritmo a la canción: ' + bpm);
  ok(/de la casa · 1 tuya/.test(await p.textContent('#musicaNota')), 'la nota cuenta las de la casa y la tuya');
  const tuya = await p.evaluate(async () => (await (await import('./motor/canciones.js')).planCancion(9.5, { casa: false }))?.titulo);
  ok(tuya === 'cancion-128', 'tu canción también entra al sorteo: ' + tuya);
  await p.click('[data-aj=licencia] [data-v=stream]'); await p.click('#empezar'); await p.waitForTimeout(4000);
  const r2 = await p.evaluate(async () => { const d = window.porra; d.ultimoClip = 0; const ok = await d.hacer({ tipo: 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: 'edit5' }); return [ok, d.ultimo?.plan?.nombre]; });
  ok(r2[0] && r2[1] !== 'cancion', '«Para stream» usa la música hecha aquí: ' + r2.join(' ')); }
/* el teléfono, en «Cámara completa» (just chatting): la cámara llena la pantalla y todo va encima */
{ const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['camera', 'microphone'] }); const t = await c2.newPage();
  t.on('pageerror', (e) => errores.push('tel ' + e.message));
  await t.goto(URL_); await t.evaluate(() => localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', completa: true, perfil: 'todo' })));
  await t.reload(); await t.click('#empezar'); await t.waitForTimeout(5000);
  const cam = await t.evaluate(() => { const r = document.querySelector('.p-cam').getBoundingClientRect(); return [r.width, r.height]; });
  ok(cam[0] >= 389 && cam[1] >= 843, 'teléfono: la cámara llena la pantalla ' + cam.join('×'));
  const r = t.evaluate(() => window.porra.hacer({ tipo: 'movimiento', t: performance.now() / 1000 - 2, forzar: true, _pl: 'reaccion' }));
  await t.waitForTimeout(4000); await t.screenshot({ path: `${OUT}/telefono.png` });
  const caja = await t.evaluate(() => { const r = document.querySelector('.p-carta .p-marco')?.getBoundingClientRect(); return r && [r.left, r.top, r.right, r.bottom].map(Math.round); });
  ok(caja && caja[0] >= 0 && caja[1] >= 60 && caja[2] <= 390 && caja[3] <= 844, 'teléfono: el clip se ve entero en la pantalla ' + caja);
  ok(await r, 'teléfono: sale el clip');
  ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'teléfono: nada se sale de lado'); await c2.close(); }
ok(!errores.length, 'sin errores en el teléfono' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
console.log(`${bien} bien · ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
