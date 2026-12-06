// node mazi-os/hub/pruebas-ui.mjs — la barra en un navegador con el lado de Rust de mentiras
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const AQUI = dirname(fileURLToPath(import.meta.url));
let ok = 0, mal = 0; const t = (c, m) => { if(c) ok++; else { mal++; console.log('✗', m); } };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 760, height: 520 } });
await ctx.addInitScript(() => {
  window.__llamadas = [];
  const apuntar = (n) => (a) => { window.__llamadas.push([n, a]); return null; };
  window.__falso = {
    estado: () => ({ cpu: 23.4, ram: 61.2, ram_usada_gb: 7.3, ram_total_gb: 11.9, bateria: 78, cargando: true }),
    lista_apps: () => ['Microsoft Edge', 'Explorador de archivos', 'Spotify', 'Visual Studio Code', 'Steam', 'VRChat', 'Calculadora', 'Bloc de notas', 'Paint', 'OBS Studio']
      .map((n) => ({ nombre: n, ruta: `C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\${n}.lnk` })),
    abrir: apuntar('abrir'), tamano: apuntar('tamano'), multimedia: apuntar('multimedia'), bloquear: apuntar('bloquear'), salir: apuntar('salir'), fijar: apuntar('fijar'),
  };
  /* un fondo de escritorio detrás, para ver el vidrio en las capturas (en Windows lo pone Acrylic) */
  document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.background = 'linear-gradient(135deg,#3b6a8f,#c86b3c 60%,#2d1d14)'; });
});
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
await p.goto('file://' + join(AQUI, 'ui/index.html'));
await p.waitForTimeout(400);
const llam = () => p.evaluate(() => window.__llamadas);
t((await p.textContent('#cpu')) === '23%' && (await p.textContent('#ram')) === '61%' && (await p.textContent('#bat')) === '78%', 'la barra lee CPU, RAM y batería');
t(/^\d{2}:\d{2}$/.test(await p.textContent('#hora')), 'reloj');
const favs = await p.$$eval('#favs .fav', (l) => l.map((x) => x.title));
t(favs.join() === 'Microsoft Edge,Explorador de archivos,Spotify,Visual Studio Code,Steam', 'favoritos de fábrica con lo que sí está instalado: ' + favs);
const fuera = await p.evaluate(() => [...document.querySelectorAll('.barra > *')].filter((e) => e.getBoundingClientRect().right > 760 || e.getBoundingClientRect().left < 0).map((e) => e.className || e.id));
t(!fuera.length, 'todo cabe en la barra de 760 px: ' + fuera);
await p.screenshot({ path: '/tmp/hub-barra.png', clip: { x: 0, y: 0, width: 760, height: 60 } });

/* multimedia */
await p.click('[data-m=play]'); t((await llam()).some(([n, a]) => n === 'multimedia' && a.que === 'play'), 'reproducir');
/* favorito abre su acceso directo */
await p.click('#favs .fav >> nth=2'); t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo.endsWith('Spotify.lnk')), 'el favorito abre la app');

/* lanzador */
await p.click('#bBuscar'); await p.waitForTimeout(250);
t((await llam()).some(([n, a]) => n === 'tamano' && a.alto > 100), 'abrir el lanzador agranda la ventana');
await p.keyboard.type('calcu'); await p.waitForTimeout(50);
t((await p.textContent('#lista .item span')) === 'Calculadora', 'buscar encuentra la app');
await p.screenshot({ path: '/tmp/hub-lanzador.png' });
await p.keyboard.press('Enter'); await p.waitForTimeout(250);
t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo.endsWith('Calculadora.lnk')), 'Enter abre la primera');
t((await llam()).some(([n, a]) => n === 'tamano' && a.alto === 48), 'al abrir se regresa a barra');
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('wifi');
t((await p.textContent('#lista .item span')) === 'Wi-Fi', 'también acciones (sin acentos ni guiones)');
await p.keyboard.press('Enter'); await p.waitForTimeout(200);
t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo === 'ms-settings:network-wifi'), 'Wi-Fi abre su ajuste');
/* estrella: agregar a favoritos */
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('paint');
await p.click('#lista .item .estrella'); await p.waitForTimeout(100);
t(!(await p.$$eval('#favs .fav', (l) => l.map((x) => x.title))).includes('Paint') && (await p.getAttribute('#q', 'placeholder')).includes('Máximo 5'), 'con 5 favoritos no deja agregar otro y lo dice');
await p.fill('#q', 'steam'); await p.click('#lista .item .estrella'); await p.waitForTimeout(100);
t(!(await p.$$eval('#favs .fav', (l) => l.map((x) => x.title))).includes('Steam'), 'la estrella quita un favorito');
await p.fill('#q', 'paint');
const nodoAntes = await p.evaluate(() => { window.__edge = document.querySelector('#favs .fav'); return true; });
await p.click('#lista .item .estrella'); await p.waitForTimeout(100);
t((await p.$$eval('#favs .fav', (l) => l.map((x) => x.title))).includes('Paint'), 'la estrella agrega a favoritos');
t(await p.evaluate(() => window.__edge === document.querySelector('#favs .fav')), 'cero parpadeo: los favoritos de antes son el mismo nodo');
const fuera2 = await p.evaluate(() => [...document.querySelectorAll('.barra > *')].filter((e) => e.getBoundingClientRect().right > 760).map((e) => e.className || e.id));
t(!fuera2.length && (await p.$$('#favs .fav')).length <= 5, 'con un favorito más sigue cabiendo (tope de 5): ' + fuera2);
await p.keyboard.press('Escape'); await p.waitForTimeout(200);

/* centro + modo invitado */
await p.click('#bCentro'); await p.waitForTimeout(250);
t((await p.textContent('#mRam')).includes('7.3 / 12 GB'), 'el centro enseña la memoria');
await p.screenshot({ path: '/tmp/hub-centro.png' });
await p.click('.tile:has-text("Invitado")'); await p.waitForTimeout(100);
t(await p.isVisible('#pinCaja'), 'la primera vez pide crear un PIN');
await p.fill('#pin', '4821'); await p.click('#pinOk'); await p.waitForTimeout(100);
t(await p.evaluate(() => document.body.classList.contains('invitado')), 'modo invitado puesto');
t(await p.isHidden('#favs'), 'en invitado no se ven los favoritos');
t(await p.isHidden('.tile:has-text("Puente VR")') && await p.isHidden('.tile:has-text("Salir")'), 'en invitado no se ve lo del dueño');
await p.click('.tile:has-text("Invitado")'); await p.fill('#pin', '1111'); await p.click('#pinOk');
t(await p.evaluate(() => document.body.classList.contains('invitado')) && (await p.textContent('#aviso')).includes('incorrecto'), 'PIN malo no saca del modo invitado');
await p.click('.tile:has-text("Invitado")'); await p.fill('#pin', '4821'); await p.click('#pinOk');
t(!(await p.evaluate(() => document.body.classList.contains('invitado'))), 'PIN bueno regresa');
/* el Puente avisa en la barra */
await p.evaluate(() => window.__oyentes.puente({ payload: 1 })); t(await p.isVisible('#vr'), 'la barra enseña VR cuando el Puente está conectado');
await p.evaluate(() => window.__oyentes.puente({ payload: 0 })); t(await p.isHidden('#vr'), 'y lo quita al irse');
/* que no estorbe: Fijar, clic en otra ventana y escondida sin gastar */
await p.click('.tile:has-text("Fijar")'); await p.waitForTimeout(80);
t((await llam()).some(([n, a]) => n === 'fijar' && a.si === true) && await p.evaluate(() => [...document.querySelectorAll('.tile')].find((b) => b.textContent === 'Fijar').classList.contains('on')), 'Fijar la deja siempre a la vista');
await p.click('.tile:has-text("Fijar")'); t((await llam()).some(([n, a]) => n === 'fijar' && a.si === false), 'y se quita');
await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(250);
t(!(await p.evaluate(() => document.body.classList.contains('abierta'))), 'clic en otra ventana: el panel se cierra solo');
const antes = (await llam()).filter(([n]) => n === 'estado').length;
await p.evaluate(() => { window.__falso.estado = () => { window.__llamadas.push(['estado']); return null; }; window.__oyentes.vista({ payload: false }); });
await p.waitForTimeout(4300);
t(!(await llam()).some(([n]) => n === 'estado'), 'escondida no pide el estado del equipo');
await p.evaluate(() => window.__oyentes.vista({ payload: true })); await p.waitForTimeout(100);
t((await llam()).some(([n]) => n === 'estado'), 'al aparecer lo vuelve a pedir');
await p.click('#bCentro'); await p.waitForTimeout(250);
await p.click('.tile:has-text("Salir")'); t((await llam()).some(([n]) => n === 'salir'), 'Salir cierra MAZI HUB');
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
