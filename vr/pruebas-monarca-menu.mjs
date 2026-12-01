/* EL MENÚ DE MONARCH (Carlos, 1 dic: «desde el link me abra un menú inicial personalizado… al darle entrar inicie… un
   botón para abrirlo como profesor»; y luego: «el fondo todavía es el Tem Shop» y «en cada cambio de pantalla me muestra
   el antiguo»). Entra por el link con cámara falsa (la cámara que llega tarde era la que volvía a prender el Tem Shop).
     node vr/pruebas-monarca-menu.mjs     (con el servidor del repo en :8765) */
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765';
let ok = 0, mal = 0; const sí = (c, t) => { c ? ok++ : mal++; console.log(c ? '✓' : '✗', t); };
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, permissions: ['camera'] });
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
await p.goto(BASE + '/vr/?monarca', { waitUntil: 'networkidle' });
const m0 = await p.evaluate(() => ({ menu: !document.querySelector('#mMonarca').hidden, viejo: getComputedStyle(document.querySelector('#entrada')).visibility, profe: document.querySelector('#mProfe').getAttribute('href') }));
sí(m0.menu && m0.viejo === 'hidden', 'con ?monarca sale el menú de MONARCH y no el de Mazi VR');
sí(m0.profe === 'operador.html', '«Abrir como profesor» lleva a la pantalla del docente');
await p.click('.mIdioma button[data-l="en"]', { force: true });
sí(await p.evaluate(() => document.querySelector('#mEntrar').textContent === 'Enter'), 'el menú cambia a inglés');
await p.click('#mEntrar', { force: true });
let viejo = false; for(let i = 0; i < 40; i++){ if(await p.evaluate(() => { const e = document.querySelector('#entrada'); return !!e && getComputedStyle(e).visibility !== 'hidden' && document.querySelector('#mMonarca').hidden; })) viejo = true; await p.waitForTimeout(100); }
sí(!viejo, 'mientras carga no se asoma el menú viejo de Mazi VR');
await p.waitForFunction(() => window.__monarca?.estado && window.__monarca.estado.fase !== 'idioma', null, { timeout: 20000 });
await p.waitForTimeout(4000);
const r = await p.evaluate(() => ({ fase: __monarca.estado.fase, idioma: __monarca.estado.idioma, cuarto: __vr.cuarto.visible, menu: document.querySelector('#mMonarca').hidden }));
sí(r.idioma === 'en' && ['cuenta', 'tutorial', 'escenas'].includes(r.fase), `al darle Entrar arranca solo en el idioma del menú (${r.idioma}, ${r.fase})`);
sí(!r.cuarto, 'adentro de MONARCH no se ve el Tem Shop (con la cámara ya prendida)');
await p.evaluate(() => __vr.ponerMixta(false));
sí(await p.evaluate(() => !__vr.cuarto.visible), 'aunque la cámara vuelva a poner la vista virtual, el Tem Shop no regresa');
sí(await p.evaluate(() => !window.__temshop), 'con el link de MONARCH el Tem Shop ni se carga');
sí(!errores.length, `cero errores${errores.length ? ': ' + errores[0] : ''}`);
await b.close(); console.log(`${ok} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
