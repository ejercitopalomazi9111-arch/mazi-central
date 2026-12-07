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
    version: () => '0.7.0', inicio_estado: () => false, inicio_poner: (a) => { window.__llamadas.push(['inicio_poner', a]); return a.si; },
    osd: apuntar('osd'), brillo_leer: async () => 60, brillo_poner: apuntar('brillo_poner'),
    buscar_actualizacion: async () => null, actualizar_ya: apuntar('actualizar_ya'),
    abrir_macros: apuntar('abrir_macros'), oido_poner: apuntar('oido_poner'), matzi_libre: apuntar('matzi_libre'), matzi_parar: apuntar('matzi_parar'),
    matzi_escuchar: async () => { window.__llamadas.push(['matzi_escuchar']); for(const n of [.2, .7, .9, .4]){ window.__oyentes.nivel({ payload: n }); await new Promise((r) => setTimeout(r, 60)); } return 'UklGRg=='; },
    /* un WAV de verdad de 0.3 s (un tono), para que suene y se vean las ondas */
    __wav: () => { const n = 4800, b = new DataView(new ArrayBuffer(44 + n * 2)); const w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
      b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
      for(let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(i / 8) * 12000, true);
      let bin = ''; new Uint8Array(b.buffer).forEach((x) => bin += String.fromCharCode(x)); return btoa(bin); },
    matzi_pensar: async (a) => { window.__llamadas.push(['matzi_pensar', a]); await new Promise((r) => setTimeout(r, window.__tarda ?? 300));
      if(a.llave === 'mala') throw 'La llave de La Sala no es correcta (401: Llave que no reconozco).';
      const P = { x: 0, y: 0, w: 1366, h: 768, escala: 1 };
      if(a.equipo) return { oi: '', texto: 'Tu equipo va bien. Brave usa 1.8 GB.', detalle: '', accion: null, pantalla: null };
      if(a.audio) return { oi: '¿qué hora es?', texto: 'Son las cinco, compa.', detalle: '', accion: null, pantalla: P };
      if(/clic/.test(a.pregunta)) return { oi: '', texto: 'Va, le doy clic.', detalle: '', accion: { tipo: 'clic', punto: [40, 960], que: 'Guardar', confirmar: false }, pantalla: P };
      if(/borra/.test(a.pregunta)) return { oi: '', texto: 'Eso borra el archivo.', detalle: '', accion: { tipo: 'clic', punto: [500, 500], que: 'Eliminar', confirmar: true }, pantalla: P };
      return { oi: '', texto: 'Veo **Brave** con un error 404:', detalle: '1. Revisa la dirección.', accion: null, pantalla: P }; },
    matzi_hacer: async (a) => { window.__llamadas.push(['matzi_hacer', a]); return 'Listo, le di clic a ' + a.accion.que + '.'; },
    mostrar_barra: apuntar('mostrar_barra'), voz_preparar: apuntar('voz_preparar'), voz_motor: (a) => { window.__llamadas.push(['voz_motor', a]); return false; },
    voz_frase: async (a) => { window.__llamadas.push(['voz_frase', a]); return { mime: 'audio/wav', audio: window.__falso.__wav(), de: 'guardada' }; },
    voz_decir: (a) => { window.__llamadas.push(['voz_decir', a]);
      setTimeout(() => window.__oyentes['matzi-voz']({ payload: { turno: a.turno, i: 1, n: 2, clip: { mime: 'audio/wav', audio: window.__falso.__wav(), de: 'nube' } } }), 40);
      setTimeout(() => window.__oyentes['matzi-voz']({ payload: { turno: a.turno, i: 0, n: 2, clip: { mime: 'audio/wav', audio: window.__falso.__wav(), de: 'guardada' } } }), 90); return null; },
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
t(!(await llam()).some(([n]) => n === 'matzi_pensar'), 'y no intenta revisar sin llave');
await p.fill('#llave', 'mala'); await p.click('#llaveOk');
await p.click('#mPantalla'); await p.waitForTimeout(450);
t((await p.textContent('#resp')).includes('no es correcta') && await p.isVisible('#llaveCaja'), 'llave mala: lo dice y la vuelve a pedir');
await p.fill('#llave', 'https://mazi-central.palomazi9111.workers.dev/sala/?sala=GRUPAZ&llave=buena-123'); await p.click('#llaveOk');
/* del buscador a Matzi: lo que escribes también se le puede preguntar */
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('por qué no carga brave');
const ult = await p.$$eval('#lista .item span', (l) => l.pop().textContent);
t(ult.startsWith('Preguntarle a Matzi'), 'al final: preguntarle a Matzi');
await p.click('#lista .item:last-child'); await p.waitForTimeout(700);
t((await llam()).some(([n, a]) => n === 'matzi_pensar' && a.pantalla && a.pregunta === 'por qué no carga brave'), 'y Matzi revisa la pantalla con esa pregunta');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
/* revisar pantalla, con pregunta */
await p.click('#bMatzi'); await p.waitForTimeout(250);
await p.fill('#q', '¿qué error es este?');
await p.click('#mPantalla'); await p.waitForTimeout(60);
t((await p.textContent('#mEstado')).includes('Pensando') && (await p.textContent('#mSub')).includes('pantalla'), 'avisa que está mirando');
t(await p.isDisabled('#mPantalla'), 'no deja pedir dos veces a la vez');
await p.waitForTimeout(450);
const lp = (await llam()).filter(([n]) => n === 'matzi_pensar').pop();
t(lp && lp[1].llave === 'buena-123' && lp[1].pregunta === '¿qué error es este?', 'manda la llave y la pregunta');
t((await p.textContent('#resp')).startsWith('Veo Brave con un error 404'), 'enseña la respuesta (sin los ** de formato)');
await p.screenshot({ path: '/tmp/hub-matzi.png' });
t((await llam()).some(([n, a]) => n === 'tamano' && a.alto > 100), 'la ventana crece para la respuesta');
await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(250);
t(await p.evaluate(() => document.body.classList.contains('abierta')), 'con una respuesta en pantalla, clic en otra ventana NO la borra');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
t(!(await p.evaluate(() => document.body.classList.contains('abierta'))), 'Esc la cierra');
/* revisar equipo desde la barra */
await p.click('#bEquipo'); await p.waitForTimeout(500);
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
t((await llam()).filter(([n]) => n === 'oido_poner').pop()[1].si === false, 'en invitado no oye «Matzi»');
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
/* 0.4: el volumen, arrancar con Windows, el brillo y las versiones nuevas */
t((await llam()).some(([n, a]) => n === 'osd' && a.mazi === true), 'al arrancar pide el indicador de volumen de MAZI');
await p.evaluate(() => window.__oyentes.volumen({ payload: { nivel: 37, mudo: false } })); await p.waitForTimeout(250);
t(await p.$eval('#vol', (e) => getComputedStyle(e).opacity === '1') && (await p.textContent('#volN')) === '37 %', 'al cambiar el volumen sale el indicador con el número');
const volBox = await p.$eval('#vol', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= 760 && r.bottom <= 48; });
t(volBox, 'el indicador cabe dentro de la barra');
await p.screenshot({ path: '/tmp/hub-volumen.png', clip: { x: 0, y: 0, width: 760, height: 60 } });
await p.evaluate(() => window.__oyentes.volumen({ payload: { nivel: 37, mudo: true } }));
t((await p.textContent('#volN')) === 'Silencio', 'silencio');
await p.waitForTimeout(1800);
t(await p.$eval('#vol', (e) => getComputedStyle(e).opacity === '0'), 'y se va solo');
await p.click('#bCentro'); await p.waitForTimeout(300);
t((await p.textContent('#version')) === 'MAZI HUB 0.7.0', 'el centro dice la versión');
t(await p.isVisible('#brillo') && (await p.textContent('#brilloN')) === '60 %', 'barrita de brillo con el brillo de la laptop');
await p.$eval('#brilloR', (e) => { e.value = 80; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); });
t((await llam()).some(([n, a]) => n === 'brillo_poner' && a.nivel === 80), 'mover la barrita cambia el brillo');
t(await p.isHidden('.tile:has-text("Nueva versión")'), 'sin versión nueva no sale su botón');
await p.click('.tile:has-text("Al iniciar")'); await p.waitForTimeout(100);
t((await llam()).some(([n, a]) => n === 'inicio_poner' && a.si === true) && await p.$eval('.tile:has-text("Al iniciar")', (e) => e.classList.contains('on')), '«Al iniciar» la pone a arrancar con Windows');
t(await p.isVisible('#pCentro'), 'y el centro se queda abierto');
await p.click('.tile:has-text("Volumen MAZI")'); await p.waitForTimeout(80);
t((await llam()).filter(([n]) => n === 'osd').pop()[1].mazi === false, '«Volumen MAZI» regresa el de Windows');
await p.click('.tile:has-text("Volumen MAZI")');
await p.click('#bVersion'); await p.waitForTimeout(150);
t((await p.textContent('#aviso')) === 'Ya tienes la última', 'buscar versión: ya tienes la última');
await p.evaluate(() => window.__oyentes.actualizacion({ payload: { version: '0.5.0', url: 'https://github.com/ejercitopalomazi9111-arch/mazi-central/releases/download/hub-v0.5.0/x.exe', notas: '' } }));
await p.waitForTimeout(100);
t(await p.$eval('#bCentro', (e) => e.classList.contains('nueva')), 'versión nueva: puntito en el logo');
t(await p.isVisible('.tile:has-text("MAZI 0.5.0")'), 'y un botón para instalarla');
await p.screenshot({ path: '/tmp/hub-centro4.png' });
await p.click('.tile:has-text("MAZI 0.5.0")'); await p.waitForTimeout(100);
t((await llam()).some(([n, a]) => n === 'actualizar_ya' && a.url.endsWith('x.exe')), 'tocarlo baja e instala la nueva');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);

/* 0.5: Matzi por voz, con ondas en vez de la paloma */
t(await p.$$eval('#bMatzi .ondas i', (l) => l.length) === 5 && !(await p.$('#bMatzi svg')), 'el botón de Matzi son ondas de sonido (nada de paloma)');
t((await llam()).some(([n, a]) => n === 'oido_poner' && a.si === true), 'al arrancar prende el oído de «Matzi»');
await p.evaluate(() => { window.__escalas = []; const o = window.__oyentes.nivel; window.__oyentes.nivel = (e) => { o(e); window.__escalas.push(document.querySelector('.mcara .ondas i:nth-child(3)')?.style.transform); }; });
await p.evaluate(() => { window.__barra1 = document.querySelector('.mcara .ondas i'); });
await p.evaluate(() => window.__oyentes.oido({ payload: 'oido' })); await p.waitForTimeout(120);
t(await p.isVisible('#pMatzi') && (await p.textContent('#mEstado')).includes('escucho'), 'decir «Matzi» abre a Matzi escuchando');
await p.waitForTimeout(900);
t((await p.evaluate(() => window.__escalas)).some((x) => x && parseFloat(x.match(/[\d.]+/)[0]) > .5), 'las ondas se mueven con tu voz');
t((await llam()).some(([n, a]) => n === 'matzi_pensar' && a.audio && a.pantalla && a.llave === 'buena-123' && /20\d\d/.test(a.ahora)), 'manda lo que oyó, su pantalla y la fecha');
t((await llam()).some(([n, a]) => n === 'voz_frase' && a.clave === 'oigo'), 'antes de oír dice «Dime» (de lo guardado en la laptop)');
await p.waitForTimeout(450);
t((await p.textContent('#resp')).includes('Son las cinco') && (await p.textContent('#mSub')).includes('qué hora es'), 'enseña lo que oyó y lo que contesta');
await p.screenshot({ path: '/tmp/hub-matzi-voz.png' });
await p.waitForTimeout(700);
t((await llam()).some(([n, a]) => n === 'voz_decir' && a.voz === 'Charon' && a.texto === 'Son las cinco, compa.'), 'contesta en voz alta con la voz de la casa (Charon)');
await p.waitForTimeout(900);
t((await llam()).some(([n]) => n === 'matzi_libre'), 'al terminar de hablar (las dos oraciones, en orden aunque lleguen al revés), Matzi queda libre');
t(await p.evaluate(() => window.__barra1 === document.querySelector('.mcara .ondas i')), 'cero parpadeo: las barras son las mismas');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
await p.click('#bCentro'); await p.waitForTimeout(250);
await p.click('.tile:has-text("Voz: Charon")'); await p.waitForTimeout(60);
t(await p.isVisible('.tile:has-text("Voz: Orus")'), 'la voz se cambia en el centro (Charon → Orus)');
await p.click('.tile:has-text("Oír «Matzi»")'); await p.waitForTimeout(60);
t((await llam()).filter(([n]) => n === 'oido_poner').pop()[1].si === false, 'y el oído se apaga ahí');
await p.click('.tile:has-text("Oír «Matzi»")');
await p.evaluate(() => window.__oyentes.oido({ payload: 'sin' }));
t((await p.textContent('#aviso')).includes('Español (México)'), 'sin reconocedor en español explica cómo ponerlo');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);

/* 0.7: Matzi señala, hace clic, pregunta lo delicado, y se puede esconder mientras piensa */
await p.click('#bMatzi'); await p.waitForTimeout(200);
await p.fill('#q', 'dale clic a guardar'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
const hecho = (await llam()).filter(([n]) => n === 'matzi_hacer').pop();
t(hecho && hecho[1].accion.tipo === 'clic' && hecho[1].pantalla?.w === 1366, 'si se lo pides, hace el clic (con la medida de la pantalla para saber dónde)');
t((await p.textContent('#resp')).includes('Hecho: Listo, le di clic a Guardar.'), 'y dice que lo hizo');
await p.fill('#q', 'borra ese archivo'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
t(await p.isVisible('#mConfirma') && (await p.textContent('#mConfQue')).includes('Eliminar'), 'lo delicado (borrar) primero pregunta «¿Lo hago?»');
const antes = (await llam()).filter(([n]) => n === 'matzi_hacer').length;
await p.screenshot({ path: '/tmp/hub-confirma.png' });
await p.click('#mNo'); await p.waitForTimeout(100);
t((await llam()).filter(([n]) => n === 'matzi_hacer').length === antes && (await p.textContent('#resp')).includes('no hice nada'), 'con «No» no hace nada');
/* esconder la barra mientras piensa: cuando contesta, sale sola */
await p.evaluate(() => { window.__tarda = 900; });
await p.fill('#q', 'qué es esto'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
t(!(await p.evaluate(() => document.body.classList.contains('abierta'))), 'mientras piensa, Esc esconde el panel');
await p.waitForTimeout(900);
t(await p.isVisible('#pMatzi') && (await p.textContent('#resp')).includes('Brave') && (await llam()).some(([n]) => n === 'mostrar_barra'), 'al contestar, la barra sale sola con la respuesta');
await p.evaluate(() => { window.__tarda = 300; });
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
/* lo que suena */
await p.evaluate(() => window.__oyentes.suena({ payload: { titulo: 'Ojitos Lindos', artista: 'Bad Bunny', app: 'Spotify.exe', tocando: true,
  portada: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#1DB954"/><rect width="2" height="2" fill="#191414"/></svg>') } }));
await p.waitForTimeout(600);
t(await p.$eval('#media', (e) => e.classList.contains('con')) && (await p.textContent('#cTit')) === 'Ojitos Lindos', 'lo que suena: la canción a un lado de los botones');
t((await p.$eval('#mFondo', (e) => getComputedStyle(e).backgroundImage)).includes('data:image') && await p.$eval('[data-m=play]', (b) => b.title === 'Pausa'), 'la portada de fondo y el botón cambia a pausa');
const fueraM = await p.evaluate(() => [...document.querySelectorAll('.barra > *')].filter((e) => e.getBoundingClientRect().right > 760 || e.getBoundingClientRect().left < 0).map((e) => e.className || e.id));
t(!fueraM.length, 'con la canción todo sigue cabiendo en la barra: ' + fueraM);
await p.screenshot({ path: '/tmp/hub-suena.png', clip: { x: 0, y: 0, width: 760, height: 60 } });
await p.evaluate(() => window.__oyentes.suena({ payload: null }));
t(!(await p.$eval('#media', (e) => e.classList.contains('con'))), 'si no suena nada, sólo los botones');

/* 0.8: el motor de voz propio */
t((await llam()).some(([n, a]) => n === 'voz_motor' && a.voz && a.bajar), 'al arrancar baja el motor de voz propio de la voz elegida');
await p.click('#bCentro'); await p.waitForTimeout(250);
await p.click('.tile:has-text("Voz local")'); await p.waitForTimeout(60);
t(await p.$eval('.tile:has-text("Voz local")', (e) => e.classList.contains('on')) && (await p.textContent('#aviso')).includes('sin internet'), '«Voz local» la prende');
await p.evaluate(() => window.__oyentes['voz-motor']({ payload: { voz: 'Charon', listo: true } }));
t((await p.textContent('#aviso')).includes('Charon lista'), 'avisa cuando el motor de esa voz quedó listo');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);

/* 0.6: Macros desde el centro y desde Buscar */
await p.click('#bCentro'); await p.waitForTimeout(250);
await p.click('.tile:has-text("Macros")'); await p.waitForTimeout(80);
t((await llam()).some(([n]) => n === 'abrir_macros'), 'el centro abre Macros');
await p.click('#bBuscar'); await p.waitForTimeout(200); await p.keyboard.type('macro'); await p.waitForTimeout(80);
t((await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent))).includes('Macros'), 'Buscar «macro» encuentra Macros');
await p.keyboard.press('Escape'); await p.waitForTimeout(250);

/* el Puente avisa en la barra */
await p.evaluate(() => window.__oyentes.puente({ payload: 1 })); t(await p.isVisible('#vr'), 'la barra enseña VR cuando el Puente está conectado');
await p.evaluate(() => window.__oyentes.puente({ payload: 0 })); t(await p.isHidden('#vr'), 'y lo quita al irse');
await p.click('#bCentro'); await p.waitForTimeout(250);
await p.click('.tile:has-text("Salir")'); t((await llam()).some(([n]) => n === 'salir'), 'Salir cierra MAZI HUB');
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
