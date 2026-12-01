/* VITALIA 360 · la demo como la usaría una persona, en un navegador de verdad a 390×844 (y 320 para el desborde).
   node vitalia/pruebas.mjs            (FOTOS=carpeta para sacar capturas) */
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

let f = 0, n = 0; const ok = (c, t) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + t); if(!c) f++; };
const raiz = fileURLToPath(new URL('..', import.meta.url));
const PUERTO = 8600 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(PUERTO), '--bind', '127.0.0.1'], { cwd: raiz, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const URL_APP = `http://127.0.0.1:${PUERTO}/vitalia/`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1, locale: 'es-MX', timezoneId: 'America/Mexico_City', acceptDownloads: true });
const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(e.message)); pg.on('console', (m) => { if(m.type() === 'error') err.push(m.text()); });
const foto = async (x) => { if(process.env.FOTOS) await pg.screenshot({ path: `${process.env.FOTOS}/${x}.png`, fullPage: true }); };
const desborde = () => pg.evaluate(() => {
  const W = innerWidth, malos = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1) && !e.closest('dialog:not([open])'); });
  return { ancho: document.documentElement.scrollWidth, malos: malos.slice(0, 3).map((e) => e.tagName + '.' + e.className) };
});
const emojis = () => pg.evaluate(() => (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).join(''));
const ir = async (h) => { await pg.evaluate((x) => { location.hash = x; }, h); await pg.waitForTimeout(150); };
const pantallas = ['#inicio', '#escanear', '#salud', '#familia', '#perfil', '#agua', '#sueno', '#pasos', '#meds', '#animo', '#pronto/vitaliaai', '#pronto/healthmap', '#privacidad'];

console.log('Bienvenida');
await pg.goto(URL_APP, { waitUntil: 'load' });
ok(await pg.isVisible('#fNombre') && await pg.locator('#barra').isHidden(), 'la primera vez pide tus datos, sin el menú de abajo');
await pg.click('#fEmpezar');
ok(/nombre/.test(await pg.textContent('#fError')) && /aviso de privacidad/.test(await pg.textContent('#fError')), 'sin nombre ni aviso aceptado no deja entrar y dice las dos cosas');
await pg.click('#verAviso'); await pg.waitForSelector('dialog[open]');
ok(/datos personales sensibles/.test(await pg.textContent('dialog[open]')) && /ARCO/.test(await pg.textContent('dialog[open]')), 'el aviso de privacidad habla de datos sensibles y derechos ARCO');
await pg.click('dialog[open] [data-cerrar]');
await pg.fill('#fNombre', 'Rosa'); await pg.fill('#fEdad', '67'); await pg.fill('#fNo', 'lácteos'); await pg.fill('#fAlergias', 'cacahuate');
await foto('01-bienvenida');
await pg.check('#fAcepto'); await pg.click('#fEmpezar'); await pg.waitForTimeout(250);
ok(/Rosa/.test(await pg.textContent('.saludo h1')) && await pg.locator('#barra').isVisible(), 'entra al inicio con su nombre y el menú de abajo');
ok(await pg.locator('#barra a').count() === 5 && /Inicio.*Escanear.*Mi salud.*Familia.*Perfil/s.test(await pg.textContent('#barra')), 'menú: Inicio, Escanear, Mi salud, Familia y Perfil');

console.log('Inicio y agua');
await pg.evaluate(() => { window.__n = document.querySelector('#iAgua [data-n]'); window.__med = document.querySelector('#iMed'); });
await pg.click('[data-agua]'); await pg.click('[data-agua]');
ok((await pg.textContent('#iAgua [data-n]')) === '2' && await pg.evaluate(() => document.querySelector('#iAgua [data-n]') === window.__n), '+1 vaso suma en el mismo lugar, sin volver a pintar (cero parpadeo)');
await foto('02-inicio');
await pg.reload({ waitUntil: 'load' });
ok((await pg.textContent('#iAgua [data-n]')) === '2', 'al volver a abrir, lo guardado sigue ahí');
await ir('#agua');
await pg.click('#aMas');
ok((await pg.textContent('#aN')) === '3' && /750 ml/.test(await pg.textContent('#aMl')), 'en Agua: 3 vasos = 750 ml');
await pg.click('#aMenos');
ok((await pg.textContent('#aN')) === '2', 'y se puede quitar uno');

console.log('Medicamentos');
await ir('#meds');
await pg.click('#mAgregar'); await pg.waitForSelector('dialog[open]');
await pg.click('dialog[open] [data-ok]');
ok(/nombre/.test(await pg.textContent('#eErr')) && /dosis/.test(await pg.textContent('#eErr')), 'sin nombre ni dosis no guarda y dice qué falta');
await pg.fill('#eNom', 'Metformina'); await pg.fill('#eDosis', '1 tableta de 850 mg');
await pg.locator('#eHoras input').first().fill('08:00');
await pg.click('#eOtra'); await pg.locator('#eHoras input').nth(1).fill('20:00');
const en3 = await pg.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
await pg.fill('#eSurtir', en3);
await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(200);
ok(await pg.locator('#mHoy li').count() === 2 && /0 de 2/.test(await pg.textContent('#mCuenta')), 'aparecen sus 2 tomas de hoy');
ok(/Renueva/.test(await pg.textContent('#mRenovar')) && /Metformina/.test(await pg.textContent('#mRenovar')), 'como se acaba en 3 días, avisa que hay que renovar');
await pg.locator('#mHoy [data-t]').first().click(); await pg.waitForTimeout(100);
ok(/1 de 2/.test(await pg.textContent('#mCuenta')), 'marcar una toma la cuenta');
await foto('03-medicamentos');
await ir('#inicio');
ok(/Metformina/.test(await pg.textContent('#iMed')) && /20:00/.test(await pg.textContent('#iMed')), 'en el inicio sale el próximo: Metformina de las 20:00');
await pg.click('#iMed [data-tomar]'); await pg.waitForTimeout(100);
ok(/Ya tomaste todo/.test(await pg.textContent('#iMed')), '«Ya lo tomé» y dice que ya tomó todo lo de hoy');

console.log('Comida');
await pg.click('#barra a[data-tab="escanear"]'); await pg.waitForTimeout(150);
ok(/Próximamente/.test(await pg.textContent('#vista')), 'la foto del plato está en «Próximamente»');
await pg.fill('#cBuscar', 'leche');
ok(/no consumes: lacteos/.test(await pg.textContent('#cRes')), 'como dijo «lácteos», la leche sale marcada');
await pg.fill('#cBuscar', 'tortilla de maiz');
await pg.click('#cRes [data-a]'); await pg.waitForSelector('dialog[open]');
await pg.click('dialog[open] [data-p="2"]'); await pg.click('dialog[open] [data-t="Comida"]'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(150);
ok(/130/.test(await pg.textContent('#cTot')) && /Tortilla de maíz/.test(await pg.textContent('#cHoy')), '2 tortillas = 130 kcal en los totales y en la lista');
await pg.click('#cMano'); await pg.waitForSelector('dialog[open]');
await pg.fill('#mNom', 'Gelatina'); await pg.fill('#mKcal', '70'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(150);
ok(/200/.test(await pg.textContent('#cTot')), 'agregar a mano: 70 kcal más, 200 en total');
await foto('04-comida');
await pg.locator('#cHoy [data-q]').last().click(); await pg.waitForTimeout(100);
ok(/130/.test(await pg.textContent('#cTot')) && !/Gelatina/.test(await pg.textContent('#cHoy')), 'y quitarla regresa a 130');

console.log('Sueño, pasos y ánimo');
await ir('#sueno');
await pg.fill('#sAcosto', '23:00'); await pg.fill('#sDesperto', '06:30'); await pg.click('[data-c="5"]'); await pg.click('#sGuardar'); await pg.waitForTimeout(100);
ok(/7\.5/.test(await pg.textContent('#sProm')), 'de 23:00 a 6:30 son 7.5 horas (cruza la medianoche)');
await ir('#pasos');
await pg.fill('#pPasos', '5200'); await pg.fill('#pMin', '35');
ok(/3\.9 km/.test(await pg.textContent('#pKm')), '5,200 pasos ≈ 3.9 km');
await pg.click('#pGuardar'); await pg.waitForTimeout(100);
await ir('#inicio');
ok(/5,200/.test(await pg.textContent('.rejilla')) && /35 min/.test(await pg.textContent('.rejilla')) && /7\.5 h/.test(await pg.textContent('.rejilla')), 'el inicio resume pasos, minutos y sueño');
ok(/30 minutos/.test(await pg.textContent('#vista')), 'con 35 minutos, el recordatorio de actividad la felicita');
await ir('#animo');
await pg.click('[data-n="4"]');
ok(await pg.getAttribute('[data-n="4"]', 'aria-pressed') === 'true', 'el ánimo «Bien» queda marcado');
await pg.fill('#nTexto', 'Hoy salí a caminar con mi nieta.'); await pg.click('#nGuardar'); await pg.waitForTimeout(100);
ok(/caminar con mi nieta/.test(await pg.textContent('#nDiario')), 'la nota se guarda en el diario');
await pg.click('#nRespira'); await pg.waitForTimeout(300);
ok((await pg.textContent('#nBola')) === 'Inhala' && /Detener/.test(await pg.textContent('#nRespira')), 'la respiración arranca: «Inhala»');
await pg.click('#nRespira');
ok((await pg.textContent('#nBola')) === 'Listo', 'y se puede detener');
ok(/800 911 2000/.test(await pg.textContent('#vista')), 'trae la Línea de la Vida por si hay crisis');

console.log('Mi salud');
await pg.click('#barra a[data-tab="salud"]'); await pg.waitForTimeout(150);
await pg.click('[data-nuevo="peso"]'); await pg.waitForSelector('dialog[open]');
await pg.fill('#iV0', '900'); await pg.click('dialog[open] [data-ok]');
ok(/entre 2 y 400/.test(await pg.textContent('#iErr')), 'un peso imposible no se guarda');
await pg.fill('#iV0', '70.5'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(150);
await pg.click('[data-nuevo="peso"]'); await pg.fill('#iV0', '69.8'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(150);
await pg.click('[data-nuevo="presion"]'); await pg.fill('#iV0', '120'); await pg.fill('#iV1', '80'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(150);
ok(/120\/80/.test(await pg.textContent('#hTiles')) && /69\.8/.test(await pg.textContent('#hTiles')), 'los cuadros muestran el último peso y la presión 120/80');
await pg.click('[data-k="peso"]');
ok(await pg.locator('#hLista li').count() === 2 && await pg.locator('#hGraf polyline').count() === 1, 'el historial de peso trae los 2 registros y su gráfica');
await foto('05-salud');

console.log('Familia');
await pg.click('#barra a[data-tab="familia"]'); await pg.waitForTimeout(150);
await pg.click('#fAgregar'); await pg.fill('#cNom', 'Laura'); await pg.fill('#cTel', '12345'); await pg.click('dialog[open] [data-ok]');
ok(/10 dígitos/.test(await pg.textContent('#cErr')), 'un teléfono incompleto no se guarda');
await pg.fill('#cPar', 'hija'); await pg.fill('#cTel', '442 123 4567'); await pg.click('dialog[open] [data-ok]'); await pg.waitForTimeout(150);
ok(await pg.getAttribute('#fLista a[href^="tel:"]', 'href') === 'tel:4421234567' && /wa\.me\/524421234567/.test(await pg.getAttribute('#fLista a[href*="wa.me"]', 'href')), 'Laura queda con su botón de llamar y de WhatsApp (+52)');
await ctx.grantPermissions(['geolocation']); await ctx.setGeolocation({ latitude: 20.5888, longitude: -100.3899 });
await pg.click('#fUbic'); await pg.waitForSelector('#fUbicRes a', { timeout: 5000 });
ok(/20\.588800%2C-100\.389900/.test(await pg.getAttribute('#fUbicRes a[href*="wa.me"]', 'href')), '«Mandar mi ubicación» arma el mensaje con el mapa para Laura');
await foto('06-familia');

console.log('Perfil y privacidad');
await ir('#pronto/vitaliaai');
ok(/lácteos/.test(await pg.textContent('#vista')) && /nunca hará/.test(await pg.textContent('#vista')), 'VITALIA AI (Próximamente) ya muestra sus preferencias y lo que nunca hará');
await pg.click('#barra a[data-tab="perfil"]'); await pg.waitForTimeout(150);
await pg.fill('#fMAgua', '10'); await pg.click('#pGuardar'); await pg.waitForTimeout(100);
await ir('#inicio');
ok(/2 \/ 10/.test(await pg.textContent('#iAgua')), 'cambiar la meta de agua a 10 se ve en el inicio');
await ir('#perfil');
const [desc] = await Promise.all([pg.waitForEvent('download'), pg.click('#pDescargar')]);
const json = JSON.parse(await (await import('node:fs/promises')).readFile(await desc.path(), 'utf8'));
ok(json.perfil.nombre === 'Rosa' && json.meds.length === 1 && json.contactos.length === 1, '«Descargar mis datos» baja un archivo con todo lo suyo');

console.log('Cada pantalla');
for(const w of [390, 320]){
  await pg.setViewportSize({ width: w, height: 760 });
  const malas = [];
  for(const h of pantallas){ await ir(h); const d = await desborde(); if(d.ancho > w || d.malos.length) malas.push(`${h} ${d.ancho} ${d.malos.join(' ')}`); }
  const cortes = [];
  for(const h of pantallas){ await ir(h); cortes.push(...(await pg.evaluate(() => [...document.querySelectorAll('.modulo > span, .op, .mini b, .totales div, .cara, .bt')].filter((e) => {
    if(!e.getBoundingClientRect().width) return false;
    const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), c = e.getBoundingClientRect();
    /* el texto no se sale de su caja, y ninguna palabra se partió a la mitad (cada palabra cabe en el ancho de la caja) */
    if(t.right > c.right + 1 || t.left < c.left - 1) return true;
    const cx = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(e), cabe = c.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1;
    const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let nodo;
    while((nodo = tw.nextNode())){ const f = getComputedStyle(nodo.parentElement); cx.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; if(nodo.textContent.split(/\s+/).some((w) => cx.measureText(w).width > cabe)) return true; }
    return false;
  }).map((e) => location.hash + ' «' + e.innerText.replace(/\s+/g, ' ').slice(0, 24) + '»')))); }
  ok(!cortes.length, `a ${w} px ningún texto se sale de su caja ni se parte a la mitad de una palabra` + (cortes.length ? ': ' + cortes.slice(0, 5).join(' | ') : ''));
  ok(!malas.length, `a ${w} px nada se sale de lado en las ${pantallas.length} pantallas` + (malas.length ? ': ' + malas.join(' | ') : ''));
}
await pg.setViewportSize({ width: 390, height: 844 });
let conEmoji = '';
for(const h of pantallas){ await ir(h); conEmoji += await emojis(); }
ok(!conEmoji, 'ni un emoji en ninguna pantalla' + (conEmoji ? ': ' + conEmoji : ''));
const chicos = await pg.evaluate(() => [...document.querySelectorAll('button, a.bt, #barra a, .mini-bt')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 44; }).length);
ok(chicos === 0, `todo lo que se toca mide 44 px o más (${chicos} chicos)`);

console.log('Borrar todo');
await ir('#perfil');
await pg.click('#pBorrar');
ok(/otra vez/.test(await pg.textContent('#pBorrar')), 'el primer toque pide confirmar');
await pg.click('#pBorrar'); await pg.waitForTimeout(250);
ok(await pg.isVisible('#fNombre') && await pg.evaluate(() => localStorage.getItem('vitalia360')) === null, 'el segundo borra todo y regresa a la bienvenida');
ok(err.length === 0, 'sin errores' + (err.length ? ': ' + err.slice(0, 3).join(' | ') : ''));
console.log(`${n - f} bien · ${f} mal`); await b.close(); srv.kill(); process.exit(f ? 1 : 0);
