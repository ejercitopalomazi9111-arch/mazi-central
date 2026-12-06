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
    lista_apps: () => ['Brave', 'Explorador de archivos', 'Spotify', 'Visual Studio Code', 'Calculadora', 'Bloc de notas', 'OBS Studio']
      .map((n) => ({ nombre: n, ruta: `C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\${n}.lnk` })),
    icono_app: async (a) => { window.__llamadas.push(['icono_app', a]); return 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#fb542b"/></svg>'); },
    abrir: apuntar('abrir'), tamano: apuntar('tamano'), multimedia: apuntar('multimedia'), bloquear: apuntar('bloquear'), salir: apuntar('salir'), fijar: apuntar('fijar'),
    revisar_pantalla: async (a) => { window.__llamadas.push(['revisar_pantalla', a]); await new Promise((r) => setTimeout(r, 300));
      if(a.llave === 'mala') throw 'La llave de La Sala no es correcta.'; return 'Veo **Brave** con un error 404:\n1. Revisa la dirección.'; },
    revisar_equipo: async (a) => { window.__llamadas.push(['revisar_equipo', a]); return 'Tu equipo va bien. Brave usa 1.8 GB.'; },
  };
  document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.background = 'linear-gradient(135deg,#3b6a8f,#c86b3c 60%,#2d1d14)'; });
});
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
await p.goto('file://' + join(AQUI, 'ui/index.html'));
await p.waitForTimeout(400);
const llam = () => p.evaluate(() => window.__llamadas);
t((await p.textContent('#cpu')) === '23%' && (await p.textContent('#ram')) === '61%' && (await p.textContent('#bat')) === '78%', 'la barra lee CPU, RAM y batería');
t(/^\d{2}:\d{2}$/.test(await p.textContent('#hora')), 'reloj');
t(!(await p.$('.fav')) && !(await p.$('#favs')), 'sin accesos rápidos de apps en la barra (Carlos: «estorba»)');
t(await p.isVisible('#bBuscar'), 'Buscar regresa a la barra');
t(await p.isVisible('#bMatzi') && await p.isVisible('#bPantalla') && await p.isVisible('#bEquipo'), 'Matzi, revisar pantalla y revisar equipo en la barra');
const fuera = await p.evaluate(() => [...document.querySelectorAll('.barra > *')].filter((e) => e.getBoundingClientRect().right > 760 || e.getBoundingClientRect().left < 0).map((e) => e.className || e.id));
t(!fuera.length, 'todo cabe en la barra de 760 px: ' + fuera);
await p.screenshot({ path: '/tmp/hub-barra.png', clip: { x: 0, y: 0, width: 760, height: 60 } });

/* el buscador: vacío enseña las apps de Grupo Mazi con su logo; buscando salen las de Windows con su ícono */
await p.click('#bBuscar'); await p.waitForTimeout(250);
const vacias = await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent));
t(vacias.includes('Puente') && (await p.textContent('#lista .grupo')) === 'Grupo Mazi', 'sin escribir: nuestras apps (Puente…): ' + vacias.slice(0, 4));
t(await p.$$eval('#lista .item .ic img', (l) => l.length) >= 3, 'nuestras apps salen con su logo');
await p.keyboard.type('calcu'); await p.waitForTimeout(150);
t((await p.textContent('#lista .item span')) === 'Calculadora', 'buscar encuentra la app de Windows');
t(await p.$eval('#lista .item .ic', (e) => !!e.querySelector('img')), 'y sale con su logo de verdad');
const nodoCalc = await p.evaluate(() => { window.__calc = document.querySelector('#lista .item'); return true; });
await p.keyboard.press('Backspace'); await p.waitForTimeout(80);
t(await p.evaluate(() => window.__calc === document.querySelector('#lista .item')), 'cero parpadeo: al seguir escribiendo el resultado es el mismo nodo');
await p.screenshot({ path: '/tmp/hub-buscar.png' });
await p.keyboard.press('Enter'); await p.waitForTimeout(250);
t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo.endsWith('Calculadora.lnk')), 'Enter abre la app');
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('puente');
t((await p.textContent('#lista .item span')) === 'Puente', 'también nuestras apps por nombre');
await p.keyboard.press('Enter'); await p.waitForTimeout(250);
t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo === 'https://mazi-central.palomazi9111.workers.dev/puente/'), 'y abre su página');
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('wifi');
t((await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent))).includes('Wi-Fi'), 'acciones (sin acentos ni guiones)');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
await p.click('[data-m=play]'); t((await llam()).some(([n, a]) => n === 'multimedia' && a.que === 'play'), 'reproducir');

/* sin llave: la pide una vez */
await p.click('#bPantalla'); await p.waitForTimeout(250);
t(await p.isVisible('#llaveCaja') && (await p.textContent('#resp')).includes('llave'), 'sin llave, Matzi la pide');
t(!(await llam()).some(([n]) => n === 'revisar_pantalla'), 'y no intenta revisar sin llave');
await p.fill('#llave', 'mala'); await p.click('#llaveOk');
await p.click('#mPantalla'); await p.waitForTimeout(450);
t((await p.textContent('#resp')).includes('no es correcta') && await p.isVisible('#llaveCaja'), 'llave mala: lo dice y la vuelve a pedir');
await p.fill('#llave', 'buena-123'); await p.click('#llaveOk');
/* del buscador a Matzi: lo que escribes también se le puede preguntar */
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('por qué no carga brave');
const ult = await p.$$eval('#lista .item span', (l) => l.pop().textContent);
t(ult.startsWith('Preguntarle a Matzi'), 'al final: preguntarle a Matzi');
await p.click('#lista .item:last-child'); await p.waitForTimeout(700);
t((await llam()).some(([n, a]) => n === 'revisar_pantalla' && a.pregunta === 'por qué no carga brave'), 'y Matzi revisa la pantalla con esa pregunta');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
/* revisar pantalla, con pregunta */
await p.click('#bMatzi'); await p.waitForTimeout(250);
await p.fill('#q', '¿qué error es este?');
await p.click('#mPantalla'); await p.waitForTimeout(60);
t((await p.textContent('#resp')).includes('Mirando'), 'avisa que está mirando');
t(await p.isDisabled('#mPantalla'), 'no deja pedir dos veces a la vez');
await p.waitForTimeout(450);
const lp = (await llam()).filter(([n]) => n === 'revisar_pantalla').pop();
t(lp && lp[1].llave === 'buena-123' && lp[1].pregunta === '¿qué error es este?', 'manda la llave y la pregunta');
t((await p.textContent('#resp')).startsWith('Veo Brave con un error 404'), 'enseña la respuesta (sin los ** de formato)');
await p.screenshot({ path: '/tmp/hub-matzi.png' });
t((await llam()).some(([n, a]) => n === 'tamano' && a.alto > 100), 'la ventana crece para la respuesta');
await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(250);
t(await p.evaluate(() => document.body.classList.contains('abierta')), 'con una respuesta en pantalla, clic en otra ventana NO la borra');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
t(!(await p.evaluate(() => document.body.classList.contains('abierta'))), 'Esc la cierra');
/* revisar equipo desde la barra */
await p.click('#bEquipo'); await p.waitForTimeout(200);
t((await p.textContent('#resp')).includes('Brave usa'), 'revisar equipo contesta');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);

/* centro + modo invitado */
await p.click('#bCentro'); await p.waitForTimeout(250);
t((await p.textContent('#mRam')).includes('7.3 / 12 GB'), 'el centro enseña la memoria');
t(!(await p.$('.tile:has-text("VRChat")')) && !(await p.$('.tile:has-text("Steam")')), 'sin VRChat ni Steam en el centro');
await p.screenshot({ path: '/tmp/hub-centro.png' });
await p.click('.tile:has-text("Invitado")'); await p.waitForTimeout(100);
t(await p.isVisible('#pinCaja'), 'la primera vez pide crear un PIN');
await p.fill('#pin', '4821'); await p.click('#pinOk'); await p.waitForTimeout(100);
t(await p.evaluate(() => document.body.classList.contains('invitado')), 'modo invitado puesto');
t(await p.isHidden('#bPantalla') && await p.isHidden('#bEquipo'), 'en invitado Matzi no mira la pantalla');
t(await p.isHidden('.tile:has-text("Puente VR")') && await p.isHidden('.tile:has-text("Salir")'), 'en invitado no se ve lo del dueño');
await p.click('.tile:has-text("Invitado")'); await p.fill('#pin', '1111'); await p.click('#pinOk');
t(await p.evaluate(() => document.body.classList.contains('invitado')) && (await p.textContent('#aviso')).includes('incorrecto'), 'PIN malo no saca del modo invitado');
await p.click('.tile:has-text("Invitado")'); await p.fill('#pin', '4821'); await p.click('#pinOk');
t(!(await p.evaluate(() => document.body.classList.contains('invitado'))), 'PIN bueno regresa');
/* Fijar: desde el centro y desde el ícono junto al reloj */
await p.click('.tile:has-text("Fijar")'); await p.waitForTimeout(80);
t((await llam()).some(([n, a]) => n === 'fijar' && a.si === true), 'Fijar desde el centro');
await p.evaluate(() => window.__oyentes['fijar-alternar']({}));
t((await llam()).filter(([n]) => n === 'fijar').pop()[1].si === false, 'Fijar/soltar desde el ícono junto al reloj');
/* escondida no gasta */
await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(250);
await p.evaluate(() => { window.__falso.estado = () => { window.__llamadas.push(['estado']); return null; }; window.__oyentes.vista({ payload: false }); });
await p.waitForTimeout(4300);
t(!(await llam()).some(([n]) => n === 'estado'), 'escondida no pide el estado del equipo');
await p.evaluate(() => window.__oyentes.vista({ payload: true })); await p.waitForTimeout(100);
t((await llam()).some(([n]) => n === 'estado'), 'al aparecer lo vuelve a pedir');
/* el Puente avisa en la barra */
await p.evaluate(() => window.__oyentes.puente({ payload: 1 })); t(await p.isVisible('#vr'), 'la barra enseña VR cuando el Puente está conectado');
await p.evaluate(() => window.__oyentes.puente({ payload: 0 })); t(await p.isHidden('#vr'), 'y lo quita al irse');
await p.click('#bCentro'); await p.waitForTimeout(250);
await p.click('.tile:has-text("Salir")'); t((await llam()).some(([n]) => n === 'salir'), 'Salir cierra MAZI HUB');
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
