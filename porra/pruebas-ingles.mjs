// node porra/pruebas-ingles.mjs — los subtítulos en inglés sí salen aunque el traductor del navegador se quede colgado
// (lo que pasaba: «no se activan nunca»), y con «Inglés» apagado el español sale solo y al centro.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
/* el traductor del navegador «pide bajar el idioma» y nunca contesta, como en la compu de Carlos */
await ctx.addInitScript(() => { self.Translator = { availability: () => new Promise(() => {}), create: () => new Promise(() => {}) }; });
await ctx.route(/api\.mymemory\.translated\.net/, (r) => r.fulfill({ json: { responseData: { translatedText: 'hello everyone' } }, headers: { 'access-control-allow-origin': '*' } }));
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
await p.goto(URL_); await p.evaluate(() => { localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, chat: false, gags: false, v: 2 })); localStorage.removeItem('porra.conexiones'); localStorage.removeItem('porra.llave'); });
await p.reload(); await p.click('#empezar'); await p.waitForTimeout(3000);
const decir = (txt) => p.evaluate((txt) => { const s = window.porra.subs; if (!s.r) s.iniciar(); s.r.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: txt }], { isFinal: true })] }); }, txt);
await decir('hola a todos');
await p.waitForFunction(() => document.querySelector('.p-subs .en')?.textContent === 'hello everyone', null, { timeout: 8000 }).catch(() => {});
ok(await p.evaluate(() => document.querySelector('.p-subs .en')?.textContent) === 'hello everyone', 'con el traductor colgado, el inglés sale por el respaldo');
ok(await p.evaluate(() => !document.querySelector('.p-subs').classList.contains('solo')), 'con inglés, dos columnas');
await p.screenshot({ path: process.env.FOTO || '/tmp/porra-ingles.png' });
await p.evaluate(() => { window.porra.subs.ingles = false; });
await decir('ya sin inglés'); await p.waitForTimeout(800);
ok(await p.evaluate(() => document.querySelector('.p-subs .es')?.textContent) === 'ya sin inglés', 'sin inglés, el español sale');
ok(await p.evaluate(() => document.querySelector('.p-subs').classList.contains('solo')), 'sin inglés, va solo y al centro');
ok(!errores.length, 'sin errores' + (errores.length ? ': ' + errores[0] : ''));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
