/* GRABA VITALIA USÁNDOSE (Carlos, 12 dic 2026: «muestra cada apartado, cómo se ve cuando tomas la foto, todo eso»).
   Mismo montaje que vitalia2/pruebas.mjs (la IA, la cuenta y el mapa contestados aquí; los mosaicos del mapa, de verdad),
   pero con el dedo que se ve, letra por letra y la página 5 veces más lenta para que salga fluida.
     node vitalia2/grabar-reel.mjs  →  marca/video/rec/vitalia/ */
import { createRequire } from 'module'; import path from 'path'; import fs from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { grabar, dedo, tocar as tocar0, deslizar, mover, lento } from '../fadori-campana/grabar/comun.mjs';
/* la barra de abajo es fija: lo que queda debajo de ella se tocaba a través de la barra (caía en «Perfil»). Primero se centra, suave */
const tocar = async (pg, sel, K) => { await pg.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await pg.waitForTimeout(500 * K); return tocar0(pg, sel, K); };
const K = Number(process.env.LENTO || 5);
const raiz = fileURLToPath(new URL('..', import.meta.url));
const PUERTO = 8700 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(PUERTO), '--bind', '127.0.0.1'], { cwd: raiz, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const ORIGEN = `http://127.0.0.1:${PUERTO}`, URL_APP = `${ORIGEN}/vitalia2/`;
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--force-device-scale-factor=2'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-MX', timezoneId: 'America/Mexico_City', acceptDownloads: true });
await ctx.grantPermissions(['microphone', 'geolocation'], { origin: ORIGEN });
await ctx.setGeolocation({ latitude: 20.5888, longitude: -100.3899 });
await ctx.addInitScript(() => { try{ sessionStorage.setItem('vitalia-abrio', '1'); localStorage.setItem('carymo.token', 'tok-prueba'); localStorage.setItem('carymo.usuario', 'rosa_v'); }catch{} });   /* la cuenta Mazi, fuera de cámara: sin ella la foto del plato pide crearla */
/* lo de fuera, contestado aquí */
const pedidosIA = [];
await ctx.route('**/sala.palomazi9111.workers.dev/**', async (r) => {
  const u = r.request().url();
  if(/comunidad\/registro/.test(u)) return r.fulfill({ json: { bien: true, token: 'tok-prueba', recuperacion: 'ABCD-EFGH-IJKL', yo: { usuario: 'rosa_v', nombre: 'Rosa' } } });
  if(/carymo\/ia-texto/.test(u)){ const c = JSON.parse(r.request().postData() || '{}'); pedidosIA.push(c);
    if(c.imagenes?.length) return r.fulfill({ json: { bien: true, texto: '{"platillos":[{"nombre":"Tacos de bistec","porcion":"3 piezas","ingredientes":["Tortilla de maíz","Bistec de res","Cebolla","Cilantro"],"kcal":480,"carb":42,"prot":30,"grasa":20,"fibra":5,"azucar":2},{"nombre":"Quesadilla","porcion":"1 pieza","kcal":230,"carb":20,"prot":10,"grasa":12,"fibra":1,"azucar":1}],"nota":"Buen plato."}' } });
    return r.fulfill({ json: { bien: true, texto: 'Una cena ligera: un caldo de pollo con verdura y una tortilla.' } }); }
  return r.fulfill({ status: 404, json: { bien: false } });
});
await ctx.route('**/overpass-api.de/**', (r) => r.fulfill({ json: { elements: [
  { type: 'node', id: 1, lat: 20.5899, lon: -100.3899, tags: { amenity: 'pharmacy', name: 'Farmacia Centro', phone: '+52 442 000 0000', opening_hours: '24/7' } },
  { type: 'way', id: 2, center: { lat: 20.5950, lon: -100.3950 }, tags: { amenity: 'hospital', name: 'Hospital General' } },
  { type: 'node', id: 3, lat: 20.5910, lon: -100.3880, tags: { healthcare: 'psychologist', name: 'Consultorio de Psicología' } }] } }));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN49u4FAAV6Ar0ZVE0bAAAAAElFTkSuQmCC', 'base64');  /* un mosaico gris verdoso, como el papel del mapa */
/* los mosaicos: de mentira en la prueba; con FOTOS=… se bajan de verdad (con curl, que sí sale por el proxy) para que las capturas tengan mapa */
const { execFileSync } = await import('node:child_process');
const mosaico = (r) => { if(true){ try{ return r.fulfill({ body: execFileSync('curl', ['-s', '-f', '-H', 'Referer: https://mazi-central.palomazi9111.workers.dev/', r.request().url()], { maxBuffer: 1 << 22 }), contentType: /arcgis/.test(r.request().url()) ? 'image/jpeg' : 'image/png' }); }catch{} } return r.fulfill({ body: PNG, contentType: 'image/png' }); };
await ctx.route('**/tile.openstreetmap.org/**', mosaico);
await ctx.route('**/server.arcgisonline.com/**', mosaico);


await lento(ctx, K);
const pg = await ctx.newPage(); await dedo(pg);
const espera = (s) => pg.waitForTimeout(s * 1000 * K);
const teclear = async (sel, txt) => { await tocar(pg, sel, K); await pg.locator(sel).pressSequentially(txt, { delay: 90 * K }); };
const ir = async (h) => { await pg.evaluate((x) => { location.hash = x; }, h); await espera(.6); };
await pg.goto(URL_APP, { waitUntil: 'load' });
const rec = await grabar(pg);
await espera(1.2);
/* registro */
await teclear('#fNombre', 'Rosa'); await teclear('#fEdad', '45'); await teclear('#fPeso', '68'); await teclear('#fEstatura', '160');
await pg.selectOption('#fSexo', 'Mujer'); await espera(.3);
await tocar(pg, '#fSig1', K); await espera(.8);
await teclear('#fNo', 'lácteos'); await tocar(pg, '#fSig2', K); await espera(.8);
await tocar(pg, '#fAcepto', K); await tocar(pg, '#fEmpezar', K); await espera(1.4);
await deslizar(pg, 500, 1400); await espera(.6); await deslizar(pg, -500, 1200); await espera(.4);
/* VITALIA AI: el menú del día */
await tocar(pg, '.ia', K); await espera(1.2);
await deslizar(pg, 420, 1300); await espera(.4);
await tocar(pg, '.menu-t >> nth=2 >> [data-cambia] >> nth=0', K).catch(() => {}); await espera(.8);
await tocar(pg, '[data-vista="super"]', K); await espera(1.1);
/* NutriScan: la foto del plato */
await pg.evaluate(() => scrollTo(0, 0));
await tocar(pg, '#barra a[data-tab="escanear"]', K); await espera(1);
const foto = fs.readFileSync(path.join(raiz, 'fadori/fotos/menu/taco-de-bistec.jpg'));
await mover(pg, 195, 520, K); await espera(.3);
await pg.setInputFiles('#cFoto', { name: 'plato.jpg', mimeType: 'image/jpeg', buffer: foto });
await pg.waitForSelector('dialog[open] [data-ok]', { timeout: 15000 * K }); await espera(1.6);
await pg.evaluate(() => { const d = document.querySelector('dialog[open]'); d && d.scrollTo({ top: 300, behavior: 'smooth' }); }); await espera(1.2);
await tocar(pg, 'dialog[open] [data-ok]', K); await espera(1.2);
/* FitLife: una rutina guiada */
await ir('#fit'); await espera(.6);
await tocar(pg, '.rutina >> nth=0', K); await espera(.9);
await tocar(pg, 'dialog[open] [data-empezar]', K); await espera(2.4);
await tocar(pg, '#fxSalta', K); await espera(1.2);
await tocar(pg, '#fxCerrar', K); await espera(.6);
/* HealthMap: el hospital más cercano */
await ir('#mapa'); await tocar(pg, '#hmBuscar', K);
await pg.waitForSelector('.hm-lugar', { timeout: 15000 * K }); await espera(1.6);
await tocar(pg, '.hm-lugar .txt b >> nth=1', K); await espera(2);
/* VitaShop */
await ir('#tienda'); await espera(.6);
await tocar(pg, '[data-mas="p6"]', K); await espera(.3); await tocar(pg, '[data-mas="p12"]', K); await espera(.8);
const n = await rec.parar(path.resolve(raiz, 'marca/video/rec/vitalia'), 60, K);
console.log('✓ vitalia:', n, 'cuadros');
await b.close(); srv.kill();
