/* VITALIA 360 v2 · la app completa como la usaría una persona, en un navegador de verdad a 390×844 (y 320 para el desborde).
   La IA, la cuenta, OpenStreetMap y los mosaicos del mapa se contestan aquí (ctx.route): la prueba no depende de internet.
   node vitalia2/pruebas.mjs            (FOTOS=carpeta para sacar capturas) */
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';

let f = 0, n = 0; const ok = (c, t) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + t); if(!c) f++; };
const raiz = fileURLToPath(new URL('..', import.meta.url));
const PUERTO = 8700 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(PUERTO), '--bind', '127.0.0.1'], { cwd: raiz, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const ORIGEN = `http://127.0.0.1:${PUERTO}`, URL_APP = `${ORIGEN}/vitalia2/`;

console.log('Cuentas sin pantalla');
const M = await import('./menus.js'), X = await import('./mas.js');
{ const k = M.caloriasDia({ peso: 68, estatura: 160, edad: 45, sexo: 'Mujer', actividad: 'Moderada' });
  ok(k.calculado && k.kcal >= 1800 && k.kcal <= 2200, `calorías del día con peso y estatura (${k.kcal})`);
  ok(M.caloriasDia({}).kcal === 2000 && !M.caloriasDia({}).calculado, 'sin peso ni estatura, la referencia de 2,000');
  const no = (x) => /leche|queso|yogur|cacahuate/i.test(x), d = M.menuDelDia({ kcal: 2000, prohibido: no, azar: M.semilla('x') });
  const nombres = d.flatMap((t) => t.items.map((i) => M.alimento(i.id).nombre));
  ok(d.length === 5 && !nombres.some(no), 'el menú trae 5 tiempos y nada de lo que no consume');
  const tot = M.totalDia(d).kcal; ok(tot > 1700 && tot < 2200, `el menú se acerca a sus calorías (${tot} de 2,000)`);
  ok(d.every((t) => t.items.every((i) => i.porciones <= 3)), 'ninguna porción exagerada');
  const eco = M.costoDia(M.menuDelDia({ kcal: 2000, presupuesto: 'Económico', azar: M.semilla('x') })), nor = M.costoDia(M.menuDelDia({ kcal: 2000, azar: M.semilla('x') }));
  ok(eco <= nor, `con presupuesto económico cuesta lo mismo o menos ($${eco} contra $${nor})`);
  ok(M.listaSuper([d, d]).every((x) => x.porciones > 0 && x.costo >= 0), 'la lista del súper junta porciones y costo'); }
{ const c = X.nuevoContador(); let t = 0;
  for(let i = 0; i < 400; i++){ t += 20; const fase = (t / 550) * 2 * Math.PI; c.muestra(0, 9.81 + 3.2 * Math.max(0, Math.sin(fase)), 0, t); }
  ok(Math.abs(c.pasos - 14) <= 1, `el podómetro cuenta 8 s de caminar a 1.8 pasos por segundo (${c.pasos})`);
  const q = X.nuevoContador(); for(let i = 0; i < 300; i++) q.muestra(0.05 * Math.random(), 9.81, 0.05, i * 20);
  ok(q.pasos === 0, 'con el teléfono quieto no cuenta pasos'); }
{ const ics = X.icsMedicinas([{ id: 'm1', nombre: 'Metformina', dosis: '850 mg', horas: ['08:00', '20:00'] }], { agua: true });
  ok((ics.match(/BEGIN:VEVENT/g) || []).length === 8 && /RRULE:FREQ=DAILY/.test(ics) && /VALARM/.test(ics) && /Tomar Metformina/.test(ics), 'el calendario lleva cada toma y el agua, diario y con alarma'); }
{ const l = X.lugaresDeOverpass({ elements: [{ type: 'node', id: 1, lat: 20.6, lon: -100.39, tags: { amenity: 'pharmacy', name: 'Farmacia Lejos' } }, { type: 'way', id: 2, center: { lat: 20.5889, lon: -100.39 }, tags: { amenity: 'hospital', name: 'Hospital Cerca' } }, { type: 'node', id: 3, lat: 20.59, lon: -100.39, tags: { amenity: 'bank' } }] }, 20.5888, -100.3899);
  ok(l.length === 2 && l[0].nombre === 'Hospital Cerca', 'HealthMap ordena por distancia y tira lo que no es de salud'); }
{ const dv = new DataView(new Uint8Array([0, 72]).buffer), dv2 = new DataView(new Uint8Array([1, 0x2c, 0x01]).buffer), dvp = new DataView(new Uint8Array([0, 0x60, 0x36]).buffer);
  ok(X.leerPulso(dv) === 72 && X.leerPulso(dv2) === 300 && X.leerPeso(dvp) === 69.6, 'lee el pulso y el peso de los aparatos Bluetooth estándar'); }

const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1, locale: 'es-MX', timezoneId: 'America/Mexico_City', acceptDownloads: true });
await ctx.grantPermissions(['microphone', 'geolocation'], { origin: ORIGEN });
await ctx.setGeolocation({ latitude: 20.5888, longitude: -100.3899 });
await ctx.addInitScript(() => { try{ sessionStorage.setItem('vitalia-abrio', '1'); }catch{} });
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
const mosaico = (r) => { if(process.env.FOTOS){ try{ return r.fulfill({ body: execFileSync('curl', ['-s', '-f', '-H', 'Referer: https://mazi-central.palomazi9111.workers.dev/', r.request().url()], { maxBuffer: 1 << 22 }), contentType: /arcgis/.test(r.request().url()) ? 'image/jpeg' : 'image/png' }); }catch{} } return r.fulfill({ body: PNG, contentType: 'image/png' }); };
await ctx.route('**/tile.openstreetmap.org/**', mosaico);
await ctx.route('**/server.arcgisonline.com/**', mosaico);

const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(e.message)); pg.on('console', (m) => { if(m.type() === 'error') err.push(m.text()); });
const foto = async (x) => { if(process.env.FOTOS){ await pg.evaluate(() => document.querySelector('#brindis')?.classList.remove('si')); await pg.waitForTimeout(350); } if(process.env.FOTOS) await pg.screenshot({ path: `${process.env.FOTOS}/${x}.png`, fullPage: true }); };
const ir = async (h) => { await pg.evaluate((x) => { location.hash = x; }, h); await pg.waitForTimeout(250); };
const datos = () => pg.evaluate(() => JSON.parse(localStorage.vitalia360));
const bajada = async (accion) => { const [d] = await Promise.all([pg.waitForEvent('download'), accion()]); return fs.readFile(await d.path(), 'utf8'); };

console.log('Entrar');
await pg.goto(URL_APP, { waitUntil: 'load' });
await pg.fill('#fNombre', 'Rosa'); await pg.fill('#fEdad', '45'); await pg.fill('#fPeso', '68'); await pg.fill('#fEstatura', '160'); await pg.selectOption('#fSexo', 'Mujer');
await pg.click('#fSig1'); await pg.waitForTimeout(700);
await pg.fill('#fNo', 'lácteos'); await pg.fill('#fAlergias', 'cacahuate'); await pg.click('#fSig2'); await pg.waitForTimeout(700);
await pg.check('#fAcepto'); await pg.click('#fEmpezar'); await pg.waitForTimeout(500);
ok(/Rosa/.test(await pg.textContent('.saludo h1')) && (await datos()).perfil.peso === 68, 'entra con su nombre, peso y estatura');
ok(!/Próximamente/.test(await pg.textContent('#vista')), 'en el inicio ya no dice «Próximamente» en ningún lado');
await foto('09-inicio');

console.log('VITALIA AI');
await pg.click('.ia'); await pg.waitForTimeout(800);
ok(await pg.evaluate(() => location.hash) === '#ai' && /kcal al día/.test(await pg.textContent('.hero')), 'la tarjeta de VITALIA AI abre su menú con las calorías del día');
ok(await pg.locator('.menu-t').count() === 5 && !/Leche|Queso|Yogur|Cacahuate/.test(await pg.textContent('#aiMenu')), 'el menú del día trae 5 tiempos y nada de lácteos ni cacahuate');
await foto('10-menu');
const antes = await pg.evaluate(() => { const fs = [...document.querySelectorAll('.menu-t')]; window.__sec = fs[2]; return fs[2].querySelector('[data-fila] b').textContent; });
await pg.locator('.menu-t').nth(2).locator('[data-cambia]').first().click(); await pg.waitForTimeout(200);
ok(await pg.evaluate((a) => document.querySelectorAll('.menu-t')[2] === window.__sec && window.__sec.querySelector('[data-fila] b').textContent !== a, antes), '«Cambiar» cambia ese alimento sin volver a pintar el menú');
await pg.locator('.menu-t').first().locator('[data-anota]').click(); await pg.waitForTimeout(150);
ok((await datos()).dias[await pg.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })].comidas.length >= 3, '«Apuntar en mi día» pasa el desayuno a lo que comió');
await pg.click('[data-vista="semana"]'); await pg.waitForTimeout(150);
ok(await pg.locator('#aiMenu .tarjeta').count() === 7, 'la semana trae 7 días');
await pg.click('[data-vista="super"]'); await pg.waitForTimeout(150);
ok(/Total aproximado: \$/.test(await pg.textContent('#aiMenu')) && await pg.locator('#aiMenu li').count() > 8, 'la lista del súper de la semana con su total');
await pg.fill('#aiPregunta', '¿Qué ceno?'); await pg.click('#aiPreguntar'); await pg.waitForSelector('dialog[open]');
ok(/Crea tu cuenta Mazi/.test(await pg.textContent('dialog[open]')), 'sin cuenta, preguntar abre «Crea tu cuenta Mazi»');
await pg.fill('#kNombre', 'Rosa'); await pg.fill('#kUsuario', 'rosa_v'); await pg.fill('#kClave', 'secreta123'); await pg.click('#kListo'); await pg.waitForTimeout(300);
ok(/ABCD-EFGH-IJKL/.test(await pg.textContent('dialog[open]')), 'al crearla enseña su código de recuperación');
await pg.click('dialog[open] [data-cerrar]'); await pg.waitForTimeout(300);
await pg.click('#aiPreguntar'); await pg.waitForSelector('.respuesta-ia'); await foto('17-ia');
ok(/caldo de pollo/.test(await pg.textContent('.respuesta-ia')) && /NUNCA diagnosticas/.test(pedidosIA.at(-1).sistema), 'con cuenta, VITALIA AI contesta (y lleva sus reglas de seguridad)');

console.log('NutriScan con foto');
await pg.click('#barra a[data-tab="escanear"]'); await pg.waitForTimeout(400);
ok(await pg.evaluate(() => { const i = document.querySelector('#cEjemplo img'); return i.complete && i.naturalWidth > 0; }) && await pg.locator('.tarjeta .ingredientes > span').count() === 6, 'la tarjeta de la foto enseña un plato de verdad con sus 6 ingredientes');
await pg.click('#cVerEjemplo'); await pg.waitForSelector('dialog[open] [data-ok]');
ok(/Tacos de elote con tocino/.test(await pg.textContent('dialog[open]')) && /Elote asado/.test(await pg.textContent('dialog[open]')) && /EJEMPLO/.test(await pg.textContent('dialog[open]')), '«Ver análisis» enseña el ejemplo con platillo, ingredientes y calorías, marcado como ejemplo');
await pg.click('dialog[open] [data-cerrar]'); await pg.waitForTimeout(300);
await foto('19-plato');
const jpg = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#c84'; x.fillRect(0, 0, 400, 300); return c.toDataURL('image/jpeg').split(',')[1]; });
await pg.setInputFiles('#cFoto', { name: 'plato.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') });
await pg.waitForSelector('dialog[open] [data-ok]', { timeout: 8000 });
await foto('18-nutriscan');
ok(/Bistec de res/.test(await pg.textContent('dialog[open]')), 'la IA describe los ingredientes de cada platillo');
ok(/Tacos de bistec/.test(await pg.textContent('dialog[open]')) && /no consumes: lacteos/.test(await pg.textContent('dialog[open]')), 'la foto regresa los platillos y marca la quesadilla por los lácteos');
ok(pedidosIA.at(-1).imagenes?.[0]?.mime === 'image/jpeg', 'la foto va achicada en JPEG');
await pg.locator('dialog[open] [data-i="1"]').uncheck(); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(300);
ok(/Tacos de bistec/.test(await pg.textContent('#cHoy')) && !/Quesadilla/.test(await pg.textContent('#cHoy')), 'sólo se agrega lo que dejó marcado');
await foto('11-comida');

console.log('FitLife');
await ir('#fit');
ok(await pg.locator('.rutina').count() >= 3 && await pg.evaluate(() => [...document.querySelectorAll('.rutina img')].every((i) => i.complete && i.naturalWidth > 0)), 'rutinas de casa con su foto real');
await pg.locator('.rutina').first().click(); await pg.waitForSelector('dialog[open] [data-empezar]');
ok(await pg.locator('dialog[open] li').count() === 6, 'la rutina enseña sus 6 ejercicios con cómo se hacen');
await pg.click('dialog[open] [data-empezar]'); await pg.waitForSelector('#fitOv'); await pg.waitForTimeout(1300);
ok(/Sentadilla/.test(await pg.textContent('#fxNombre')) && await pg.evaluate(() => document.querySelector('#fxA').naturalWidth > 0), 'la sesión guiada arranca con la foto del ejercicio');
await foto('12-fit');
await pg.click('#fxSalta'); await pg.waitForTimeout(200);
ok(/Descansa/.test(await pg.textContent('#fxNombre')) && /Lagartija/.test(await pg.textContent('#fxComo')), '«Siguiente» pasa al descanso y avisa qué sigue');
await pg.click('#fxCerrar'); await pg.waitForTimeout(400);
ok(await pg.locator('#fitOv').count() === 0, 'y se puede terminar cuando quiera');

console.log('HealthMap');
await ir('#mapa'); await pg.click('#hmBuscar');
await pg.waitForSelector('.hm-lugar', { timeout: 8000 }); await pg.waitForTimeout(600);
ok(await pg.locator('.hm-lugar').count() === 3 && /Farmacia Centro/.test(await pg.locator('.hm-lugar').first().textContent()), 'encuentra 3 lugares cerca, el más cercano primero');
ok(await pg.locator('.hm-lugar a[href*="waze.com/ul?ll="]').count() === 3 && /Hospital General/.test(await pg.textContent('#hmCercano')) && /waze\.com\/ul\?ll=20\.595/.test(await pg.getAttribute('#hmCercano a[href*="waze"]', 'href')), 'cada lugar trae su ruta en Maps y en Waze, y arriba la del hospital más cercano');
ok(await pg.locator('.leaflet-container').count() === 1 && await pg.locator('.hm-pin').count() === 3 && await pg.locator('.hm-yo').count() === 1, 'y los pone en el mapa con su pin, y a ti con tu punto');
ok(await pg.evaluate(() => { const t = document.querySelector('.leaflet-tile'); return !!t && getComputedStyle(t).position === 'absolute' && getComputedStyle(document.querySelector('.leaflet-pane')).position === 'absolute'; }), 'los cuadros del mapa ya llevan su estilo (sin él, en el iPhone sólo se veía el fondo)');
await pg.locator('.hm-lugar .txt b', { hasText: 'Hospital General' }).click(); await pg.waitForTimeout(1200);
ok(/Hospital General/.test(await pg.textContent('.leaflet-popup')) && await pg.locator('.leaflet-popup a[href*="waze"]').count() === 1, 'tocar un lugar de la lista lleva el mapa ahí y abre su ruta en Maps y Waze');
await pg.click('.leaflet-popup-close-button').catch(() => {});
await pg.click('[data-f="Hospital"]');
ok(await pg.locator('.hm-lugar').count() === 1 && /dir\/\?api=1&destination=20\.595/.test(await pg.getAttribute('.hm-lugar a[href*="google"]', 'href')), 'filtra hospitales y da «Cómo llegar»');
await foto('13-mapa');

console.log('VitaShop');
await ir('#tienda');
ok(/no consumes: lacteos/.test(await pg.textContent('[data-p="p4"]')) && /Promoción/.test(await pg.textContent('#tLista')), 'marca lo que no consume y las promociones como promoción');
await pg.click('[data-mas="p6"]'); await pg.click('[data-mas="p6"]'); await pg.click('[data-mas="p12"]'); await pg.waitForTimeout(150);
ok(/3 productos · \$325/.test(await pg.textContent('#tCarrito')), 'el carrito suma 3 productos: $325');
await foto('16-tienda');
await pg.click('#tCarrito'); await pg.waitForSelector('dialog[open] [data-pedir]');
await pg.click('dialog[open] [data-pedir]');
ok(/a dónde/.test(await pg.textContent('#cErr')), 'sin dirección no hace el pedido');
await pg.fill('#cDir', 'Av. Zaragoza 100, Centro'); await pg.click('dialog[open] [data-pedir]'); await pg.waitForTimeout(200);
ok(/Folio VS-/.test(await pg.textContent('dialog[open]')) && /no se cobró nada/.test(await pg.textContent('dialog[open]')), 'pedido de demostración con folio, sin cobrar');
await pg.click('dialog[open] [data-cerrar]'); await pg.waitForTimeout(300);

console.log('Medicinas, agua y pasos');
await ir('#meds'); await pg.click('#mAgregar'); await pg.waitForSelector('dialog[open]');
await pg.fill('#eNom', 'Metformina'); await pg.fill('#eDosis', '1 tableta de 850 mg'); await pg.locator('#eHoras input').first().fill('08:00');
await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(300);
const icsM = await bajada(() => pg.click('#mCalendario'));
ok(/Tomar Metformina/.test(icsM) && /RRULE:FREQ=DAILY/.test(icsM), '«Agregar a mi calendario» baja las tomas con alarma diaria');
await ir('#agua');
ok(/Tome un vaso|Toma un vaso de agua/.test(await bajada(() => pg.click('#aRecordar'))), 'el agua también va al calendario');
await ir('#pasos'); await pg.click('#pContar'); await pg.waitForTimeout(150);
/* el sensor de verdad manda una lectura cada ~20 ms: aquí igual, para que los pasos queden separados en el tiempo */
await pg.evaluate(async () => { const t0 = performance.now(); while(performance.now() - t0 < 3300){ const t = performance.now() - t0, z = 9.81 + 3.2 * Math.max(0, Math.sin(t / 550 * 2 * Math.PI)); dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 0, y: z, z: 0 } })); await new Promise((r) => setTimeout(r, 20)); } });
const vivos = Number((await pg.textContent('#pVivo')).replace(/\D/g, ''));
ok(vivos >= 4, `el contador cuenta los pasos del sensor en vivo (${vivos})`);
await pg.click('#pContar'); await pg.waitForTimeout(150);
ok(Number((await pg.inputValue('#pPasos')) || 0) === vivos, 'al detenerlo los suma a los pasos de hoy');
if(process.env.FOTOS){ await pg.evaluate(() => { const d = JSON.parse(localStorage.vitalia360), k = Object.keys(d.dias).sort().at(-1); Object.assign(d.dias[k], { agua: 6, pasos: 5400, minutos: 35, animo: 4 }); localStorage.vitalia360 = JSON.stringify(d); }); await pg.reload({ waitUntil: 'load' }); await ir('#inicio'); await pg.waitForTimeout(1500); await foto('09-inicio'); }

console.log('Mi salud, consultas y Bluetooth');
await ir('#salud'); await pg.click('#hBLE'); await pg.waitForTimeout(150);
ok(/Bluetooth|aparato/.test(await pg.textContent('#hBLEm')), 'sin Bluetooth en el navegador lo dice claro');
await pg.click('[data-nuevo="presion"]'); await pg.fill('#iV0', '128'); await pg.fill('#iV1', '82'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(300);
await ir('#consultas'); await pg.click('#qNueva'); await pg.waitForSelector('dialog[open]');
const manana = await pg.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); });
await pg.fill('#qFecha', manana); await pg.fill('#qMedico', 'Dra. López'); await pg.fill('#qEsp', 'Endocrinología'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(300);
ok(/Dra\. López/.test(await pg.textContent('#qLista')), 'la cita queda en la lista');
ok(/SUMMARY:Cita: Dra\. López/.test(await bajada(() => pg.click('#qLista [data-ics]'))), 'y se agrega al calendario con aviso');
await pg.click('#qReporte'); await pg.waitForTimeout(300);
ok(/Reporte de salud/.test(await pg.textContent('#imprimir')) && /128\/82/.test(await pg.textContent('#imprimir')) && /Metformina/.test(await pg.textContent('#imprimir')), 'el reporte para el médico trae medicamentos y la presión');
await foto('14-reporte');
await pg.click('#imprimir [data-cerrar]'); await pg.waitForTimeout(150);

console.log('Familia y perfil');
await pg.click('#barra a[data-tab="familia"]'); await pg.waitForTimeout(400);
await pg.click('#fAgregar'); await pg.fill('#cNom', 'Laura'); await pg.fill('#cTel', '442 123 4567'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(400);
await pg.click('#fCompartir2'); await pg.waitForSelector('dialog[open] a[href*="wa.me"]');
ok(/Medicinas%20de%20hoy/.test(await pg.getAttribute('dialog[open] a[href*="wa.me/52"]', 'href')), 'compartir con la familia arma el resumen para Laura');
await pg.click('dialog[open]', { position: { x: 5, y: 5 } }).catch(() => {}); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
ok(await pg.getAttribute('a[href="tel:911"]', 'href') === 'tel:911', 'botón para llamar al 911');
await pg.click('#barra a[data-tab="perfil"]'); await pg.waitForTimeout(400);
ok(/rosa_v/.test(await pg.textContent('#pCuenta')), 'el perfil dice con qué cuenta Mazi entró');
await pg.click('#pPremium');
ok((await datos()).premium === true && /Premium/.test(await pg.textContent('#pPlanEt')), 'la prueba de Premium se activa');

console.log('Cada pantalla');
const pantallas = ['#inicio', '#escanear', '#salud', '#familia', '#perfil', '#agua', '#sueno', '#pasos', '#meds', '#animo', '#ai', '#mapa', '#fit', '#tienda', '#consultas', '#privacidad'];
const desborde = () => pg.evaluate(() => {
  const recortado = (e) => { for(let p = e.parentElement; p && p !== document.body; p = p.parentElement){ if(getComputedStyle(p).overflowX !== 'visible') return true; } return false; };
  const W = innerWidth, malos = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1) && !e.closest('dialog:not([open])') && !recortado(e); });
  return { ancho: document.documentElement.scrollWidth, malos: malos.slice(0, 3).map((e) => e.tagName + '.' + e.className) };
});
for(const w of [390, 320]){
  await pg.setViewportSize({ width: w, height: 760 });
  const malas = [], cortes = [];
  for(const h of pantallas){ await ir(h); const d = await desborde(); if(d.ancho > w || d.malos.length) malas.push(`${h} ${d.ancho} ${d.malos.join(' ')}`);
    cortes.push(...(await pg.evaluate(() => [...document.querySelectorAll('.modulo > span, .op, .rapida b, .macro, .cara, .bt, .mod span, .ind b, .chip, .etapa, nav.barra a, .producto b, .rutina b')].filter((e) => {
      if(!e.getBoundingClientRect().width) return false;
      const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), c = e.getBoundingClientRect();
      if(t.right > c.right + 1 || t.left < c.left - 1) return true;
      const cx = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(e), cabe = e.offsetWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1;
      const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let nodo;
      while((nodo = tw.nextNode())){ const f2 = getComputedStyle(nodo.parentElement); cx.font = `${f2.fontWeight} ${f2.fontSize} ${f2.fontFamily}`; if(nodo.textContent.split(/\s+/).some((x) => cx.measureText(x).width > cabe)) return true; }
      return false;
    }).map((e) => location.hash + ' «' + e.innerText.replace(/\s+/g, ' ').slice(0, 24) + '»')))); }
  ok(!cortes.length, `a ${w} px ningún texto se sale de su caja ni se parte a la mitad de una palabra` + (cortes.length ? ': ' + cortes.slice(0, 5).join(' | ') : ''));
  ok(!malas.length, `a ${w} px nada se sale de lado en las ${pantallas.length} pantallas` + (malas.length ? ': ' + malas.join(' | ') : ''));
}
await pg.setViewportSize({ width: 390, height: 844 });
let conEmoji = '', pronto = [];
for(const h of pantallas){ await ir(h); conEmoji += await pg.evaluate(() => (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).join('')); if(/Próximamente/.test(await pg.textContent('#vista'))) pronto.push(h); }
ok(!conEmoji, 'ni un emoji en ninguna pantalla' + (conEmoji ? ': ' + conEmoji : ''));
ok(!pronto.length, 'ninguna pantalla dice «Próximamente»' + (pronto.length ? ': ' + pronto.join(' ') : ''));
const chicos = await pg.evaluate(() => [...document.querySelectorAll('button, a.bt, #barra a, .mini-bt')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 44; }).length);
ok(chicos === 0, `todo lo que se toca mide 44 px o más (${chicos} chicos)`);
ok(err.length === 0, 'sin errores' + (err.length ? ': ' + err.slice(0, 3).join(' | ') : ''));
console.log(`${n - f} bien · ${f} mal`); await b.close(); srv.kill(); process.exit(f ? 1 : 0);
