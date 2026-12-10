// node mazi-os/hub/pruebas-ui.mjs — la barra en un navegador con el lado de Rust de mentiras
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const AQUI = dirname(fileURLToPath(import.meta.url));
let ok = 0, mal = 0; const t = (c, m) => { if(c) ok++; else { mal++; console.log('✗', m); } };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 400, height: 640 } });
await ctx.addInitScript(() => {
  window.__llamadas = [];
  const apuntar = (n) => (a) => { window.__llamadas.push([n, a]); return null; };
  window.__falso = {
    estado: () => ({ cpu: 23.4, ram: 61.2, ram_usada_gb: 7.3, ram_total_gb: 11.9, bateria: 78, cargando: true }),
    lista_apps: () => ['Brave', 'Explorador de archivos', 'Spotify', 'Visual Studio Code', 'Calculadora', 'Bloc de notas', 'OBS Studio']
      .map((n) => ({ nombre: n, ruta: `C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\${n}.lnk` })),
    icono_app: async (a) => { window.__llamadas.push(['icono_app', a]); return 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#fb542b"/></svg>'); },
    abrir: apuntar('abrir'), tamano: apuntar('tamano'), multimedia: apuntar('multimedia'), bloquear: apuntar('bloquear'), salir: apuntar('salir'), fijar: apuntar('fijar'),
    version: () => '0.8.0', inicio_estado: () => false, inicio_poner: (a) => { window.__llamadas.push(['inicio_poner', a]); return a.si; },
    volumen_leer: async () => ({ nivel: 35, mudo: false }), volumen_poner: apuntar('volumen_poner'), volumen_silencio: apuntar('volumen_silencio'),
    limpiar_ya: async () => { await new Promise((r) => setTimeout(r, 30)); return { antes: 82, despues: 64, liberado_mb: 1100, recortados: 140, temporales: 12, temporales_mb: 120, cerrados: ['GameBar.exe'] }; },
    limpiar_conf: (a) => { window.__llamadas.push(['limpiar_conf', a]); return []; }, vidrio: apuntar('vidrio'), matzi_poner: apuntar('matzi_poner'),
    osd: apuntar('osd'), brillo_leer: async () => 60, brillo_poner: apuntar('brillo_poner'),
    buscar_actualizacion: async () => null, actualizar_ya: apuntar('actualizar_ya'),
    abrir_macros: apuntar('abrir_macros'), abrir_puente: apuntar('abrir_puente'), oido_poner: apuntar('oido_poner'), matzi_libre: apuntar('matzi_libre'), matzi_parar: apuntar('matzi_parar'),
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
const tam = async () => (await llam()).filter(([n]) => n === 'tamano').pop()?.[1];
const abierta = () => p.evaluate(() => document.body.classList.contains('abierta'));
const esc = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(220); };
const cerrarTodo = async () => { for(let i = 0; i < 3 && await abierta(); i++) await esc(); };
const abrirMenu = async () => { await cerrarTodo(); await p.click('#pildora'); await p.waitForTimeout(260); };
const ir = async (v) => { await abrirMenu(); await p.click(`.vista.si [data-ir=${v}]`); await p.waitForTimeout(200); };
const fuera = (sel, ancho) => p.evaluate(([s, w]) => [...document.querySelectorAll(s)].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('#mFondo') && (r.right > w + .5 || r.left < -.5); }).map((e) => e.id || e.className), [sel, ancho]);

/* 0.8: cerrada es UNA píldora chiquita; abierta, un menú tipo Nilesoft */
t(/^\d{2}:\d{2}$/.test(await p.textContent('#hora')), 'reloj en la píldora');
const t0 = await tam();
t(t0 && t0.alto === 36 && t0.ancho >= 80 && t0.ancho <= 200, 'la ventana cerrada mide lo que la píldora: ' + JSON.stringify(t0));
t(await p.$$eval('#pildora .normal > *', (l) => l.filter((e) => getComputedStyle(e).display !== 'none').length) <= 5, 'la píldora lleva poquito: logo, ondas, hora');
t(!(await p.$('#bBuscar')) && !(await p.$('#bCentro')), 'un solo botón (nada de barra con botones)');
const bordes = await p.evaluate(() => [...document.querySelectorAll('#pildora, #menu')].map((e) => { const c = getComputedStyle(e); return c.borderTopWidth + c.boxShadow; }));
t(bordes.every((b) => b === '0pxnone'), 'sin bordes claros ni sombras en la orilla (la «capita blanca»): ' + bordes);
await p.screenshot({ path: '/tmp/hub-pildora.png', clip: { x: 0, y: 0, width: t0.ancho, height: 36 } });
await p.click('#pildora'); await p.waitForTimeout(300);
t(await abierta() && await p.isVisible('.vista[data-v=inicio]'), 'tocar la píldora abre el menú');
const t1 = await tam();
t(t1.ancho === 300 && t1.alto <= 460, 'el menú es angosto y corto: ' + JSON.stringify(t1));
t((await p.textContent('#cpu')) === 'CPU 23%' && (await p.textContent('#ram')) === 'RAM 61%' && (await p.textContent('#bat')) === 'Bat 78%+', 'abajo: CPU, RAM y batería');
const pie = await p.$eval('#pie', (e) => e.getBoundingClientRect().height);
t(pie <= 32, 'el pie es un solo renglón: ' + pie);
t(!(await fuera('#menu .vista.si *', 300)).length, 'nada se sale del menú: ' + await fuera('#menu .vista.si *', 300));
const filas = await p.$$eval('.vista.si .fila', (l) => l.filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().height));
t(filas.every((h) => h === 32), 'renglones parejos de 32 px: ' + filas);
const mx = await p.$eval('[data-ir=matzi] span:not(.ondas)', (e) => e.getBoundingClientRect().left);
const mc = await p.$eval('#fMacros span', (e) => e.getBoundingClientRect().left);
t(Math.abs(mx - mc) < 1, 'los textos alineados (Matzi junto a Macros): ' + mx + ' / ' + mc);
await p.screenshot({ path: '/tmp/hub-menu.png', clip: { x: 0, y: 0, width: 300, height: t1.alto } });
await esc();
t(!(await abierta()), 'Esc cierra');
t((await tam()).alto === 36, 'y la ventana regresa a la píldora');

/* el buscador */
await abrirMenu();
t(await p.evaluate(() => document.activeElement.id === 'b'), 'al abrir, el cursor ya está en Buscar');
await p.keyboard.type('calcu'); await p.waitForTimeout(150);
t((await p.textContent('#lista .item span')) === 'Calculadora', 'buscar encuentra la app de Windows');
t(await p.isHidden('#inicioFilas'), 'mientras buscas, sólo resultados');
t(await p.$eval('#lista .item .ic', (e) => !!e.querySelector('img')), 'con su logo de verdad');
await p.evaluate(() => { window.__calc = document.querySelector('#lista .item'); });
await p.keyboard.press('Backspace'); await p.waitForTimeout(80);
t(await p.evaluate(() => window.__calc === document.querySelector('#lista .item')), 'cero parpadeo: el resultado es el mismo nodo');
await p.keyboard.press('Enter'); await p.waitForTimeout(250);
t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo?.endsWith('Calculadora.lnk')), 'Enter abre la app');
await abrirMenu(); await p.keyboard.type('puente'); await p.waitForTimeout(80);
t((await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent))).includes('Puente'), 'también nuestras apps');
await p.fill('#b', 'wifi'); await p.dispatchEvent('#b', 'input');
t((await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent))).includes('Wi-Fi'), 'y acciones (sin acentos ni guiones)');
await p.fill('#b', 'macro'); await p.dispatchEvent('#b', 'input');
t((await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent))).includes('Macros'), 'Buscar «macro» encuentra Macros');

/* sin llave: la pide una vez */
await ir('matzi');
t((await tam()).ancho === 360, 'Matzi se abre un poco más ancho');
await p.click('#mPantalla'); await p.waitForTimeout(250);
t(await p.isVisible('#llaveCaja') && (await p.textContent('#resp')).includes('llave'), 'sin llave, Matzi la pide');
t(!(await llam()).some(([n]) => n === 'matzi_pensar'), 'y no intenta revisar sin llave');
await p.fill('#llave', 'mala'); await p.click('#llaveOk');
await p.click('#mPantalla'); await p.waitForTimeout(450);
t((await p.textContent('#resp')).includes('no es correcta') && await p.isVisible('#llaveCaja'), 'llave mala: lo dice y la vuelve a pedir');
await p.fill('#llave', 'https://mazi-central.palomazi9111.workers.dev/sala/?sala=GRUPAZ&llave=buena-123'); await p.click('#llaveOk');
/* del buscador a Matzi */
await abrirMenu(); await p.keyboard.type('por qué no carga brave'); await p.waitForTimeout(80);
const ult = await p.$$eval('#lista .item span', (l) => l.pop().textContent);
t(ult.startsWith('Preguntarle a Matzi'), 'al final: preguntarle a Matzi');
await p.click('#lista .item:last-child'); await p.waitForTimeout(700);
t((await llam()).some(([n, a]) => n === 'matzi_pensar' && a.pantalla && a.pregunta === 'por qué no carga brave'), 'y Matzi revisa la pantalla con esa pregunta');
await cerrarTodo();
/* revisar pantalla, con pregunta */
await ir('matzi');
await p.fill('#q', '¿qué error es este?');
await p.click('#mPantalla'); await p.waitForTimeout(60);
t((await p.textContent('#mEstado')).includes('Pensando') && (await p.textContent('#mSub')).includes('pantalla'), 'avisa que está mirando');
t(await p.isDisabled('#mPantalla'), 'no deja pedir dos veces a la vez');
await p.waitForTimeout(450);
const lp = (await llam()).filter(([n]) => n === 'matzi_pensar').pop();
t(lp && lp[1].llave === 'buena-123' && lp[1].pregunta === '¿qué error es este?', 'manda la llave (sacada de la liga) y la pregunta');
t((await p.textContent('#resp')).startsWith('Veo Brave con un error 404'), 'enseña la respuesta (sin los ** de formato)');
t((await tam()).alto > 200, 'la ventana crece para la respuesta');
t(!(await fuera('#menu .vista.si *', 360)).length, 'nada se sale en Matzi');
await p.screenshot({ path: '/tmp/hub-matzi.png' });
await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(250);
t(await abierta(), 'con una respuesta en pantalla, clic en otra ventana NO la borra');
await cerrarTodo();
t(!(await abierta()), 'Esc la cierra');
await ir('matzi'); await p.click('#mEquipo'); await p.waitForTimeout(500);
t((await p.textContent('#resp')).includes('Brave usa'), 'revisar equipo contesta');
await cerrarTodo();

/* Windows › */
await ir('windows');
t(await p.$$eval('#filasWin .fila', (l) => l.length) === 8, 'Windows: 8 atajos');
await p.click('#filasWin .fila:has-text("Wi-Fi")'); await p.waitForTimeout(150);
t((await llam()).some(([n, a]) => n === 'abrir' && a.objetivo === 'ms-settings:network-wifi') && !(await abierta()), 'Wi-Fi abre su ajuste y cierra');

/* Opciones › e invitado */
await ir('opciones');
t((await p.textContent('#version')) === 'MAZI HUB 0.8.0', 'Opciones dice la versión');
const cortados = await p.$$eval('#filasOpc .fila span:not(.der)', (l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
t(!cortados.length, 'ninguna opción sale cortada con «…»: ' + cortados);
await p.click('#filasOpc .fila:has-text("Arrancar con Windows")'); await p.waitForTimeout(100);
t((await llam()).some(([n, a]) => n === 'inicio_poner' && a.si === true) && await p.$eval('#filasOpc .fila:has-text("Arrancar")', (e) => e.classList.contains('on')), '«Arrancar con Windows» se prende con palomita');
t(await p.isVisible('.vista[data-v=opciones]'), 'y Opciones se queda abierto');
await p.click('#filasOpc .fila:has-text("Volumen de MAZI")'); await p.waitForTimeout(80);
t((await llam()).filter(([n]) => n === 'osd').pop()[1].mazi === false, '«Volumen de MAZI» regresa el de Windows');
await p.click('#filasOpc .fila:has-text("Volumen de MAZI")');
await p.click('#filasOpc .fila:has-text("Voz")'); await p.waitForTimeout(60);
t((await p.textContent('#filasOpc .fila:has-text("Voz") .der')) === 'Dalia', 'la voz se cambia (Jorge → Dalia)');
for(let i = 0; i < 6; i++) await p.click('#filasOpc .fila >> text=Voz >> nth=0');
t((await p.textContent('#filasOpc .fila:has-text("Voz") .der')) === 'Jorge', 'y da la vuelta a Jorge');
await p.click('#filasOpc .fila:has-text("Oír")'); await p.waitForTimeout(60);
t((await llam()).filter(([n]) => n === 'oido_poner').pop()[1].si === false, 'el oído de «Matzi» se apaga aquí');
await p.click('#filasOpc .fila:has-text("Oír")');
await p.click('#filasOpc .fila:has-text("Fijar")'); await p.waitForTimeout(80);
t((await llam()).some(([n, a]) => n === 'fijar' && a.si === true), 'Fijar');
await p.evaluate(() => window.__oyentes['fijar-alternar']({}));
t((await llam()).filter(([n]) => n === 'fijar').pop()[1].si === false, 'Fijar/soltar desde el ícono junto al reloj');
await p.click('#bVersion'); await p.waitForTimeout(150);
t((await p.textContent('#aviso')) === 'Ya tienes la última', 'buscar versión: ya tienes la última');
await p.click('#filasOpc .fila:has-text("Modo invitado")'); await p.waitForTimeout(100);
t(await p.isVisible('#pinCaja'), 'la primera vez pide crear un PIN');
await p.fill('#pin', '4821'); await p.click('#pinOk'); await p.waitForTimeout(100);
t(await p.evaluate(() => document.body.classList.contains('invitado')), 'modo invitado puesto');
t((await llam()).filter(([n]) => n === 'oido_poner').pop()[1].si === false, 'en invitado no oye «Matzi»');
await abrirMenu();
t(await p.isHidden('[data-ir=matzi]') && await p.isHidden('#fPuente') && await p.isHidden('#fSalir'), 'en invitado no se ve lo del dueño');
await p.keyboard.type('pregunta'); await p.waitForTimeout(80);
t(!(await p.$$eval('#lista .item span', (l) => l.map((x) => x.textContent))).some((x) => x.startsWith('Preguntarle')), 'en invitado Buscar no ofrece a Matzi');
await ir('opciones');
await p.click('#filasOpc .fila:has-text("Modo invitado")'); await p.fill('#pin', '1111'); await p.click('#pinOk');
t(await p.evaluate(() => document.body.classList.contains('invitado')) && (await p.textContent('#aviso')).includes('incorrecto'), 'PIN malo no saca del modo invitado');
await p.click('#filasOpc .fila:has-text("Modo invitado")'); await p.fill('#pin', '4821'); await p.click('#pinOk');
t(!(await p.evaluate(() => document.body.classList.contains('invitado'))), 'PIN bueno regresa');
await cerrarTodo();

/* escondida no gasta */
await p.evaluate(() => { window.__falso.estado = () => { window.__llamadas.push(['estado']); return null; }; window.__oyentes.vista({ payload: false }); });
await p.waitForTimeout(2300);
t(!(await llam()).some(([n]) => n === 'estado'), 'cerrada no pide el estado del equipo');
await p.evaluate(() => window.__oyentes.vista({ payload: true }));
await abrirMenu(); await p.waitForTimeout(100);
t((await llam()).some(([n]) => n === 'estado'), 'al abrir el menú lo pide');
await cerrarTodo();

/* el volumen ocupa la píldora un momento */
t((await llam()).some(([n, a]) => n === 'osd' && a.mazi === true), 'al arrancar pide el indicador de volumen de MAZI');
await p.evaluate(() => window.__oyentes.volumen({ payload: { nivel: 37, mudo: false } })); await p.waitForTimeout(120);
t(await p.isVisible('#vol') && (await p.textContent('#volN')) === '37' && await p.isHidden('#hora'), 'al cambiar el volumen, la píldora enseña la barrita y el número');
t((await tam()).alto === 36 && (await tam()).ancho === await p.$eval('#pildora', (e) => Math.floor(e.getBoundingClientRect().width)), 'y la ventana mide la píldora con el volumen');
await p.screenshot({ path: '/tmp/hub-volumen.png', clip: { x: 0, y: 0, width: (await tam()).ancho, height: 36 } });
await p.evaluate(() => window.__oyentes.volumen({ payload: { nivel: 37, mudo: true } }));
t((await p.textContent('#volN')) === '0' && await p.$eval('#vol', (e) => e.classList.contains('mudo')), 'silencio');
await p.waitForTimeout(1700);
t(await p.isHidden('#vol') && await p.isVisible('#hora'), 'y se va solo');

/* brillo y versión nueva */
await abrirMenu();
t(await p.isVisible('#brillo') && (await p.textContent('#brilloN')) === '60%', 'renglón de brillo con el brillo de la laptop');
await p.$eval('#brilloR', (e) => { e.value = 80; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); });
t((await llam()).some(([n, a]) => n === 'brillo_poner' && a.nivel === 80), 'mover la barrita cambia el brillo');
t(await p.isHidden('#fNueva'), 'sin versión nueva no sale su renglón');
await p.evaluate(() => window.__oyentes.actualizacion({ payload: { version: '0.9.0', url: 'https://github.com/ejercitopalomazi9111-arch/mazi-central/releases/download/hub-v0.9.0/x.exe', notas: '' } }));
await p.waitForTimeout(100);
t(await p.isVisible('#fNueva') && (await p.textContent('#fNuevaT')) === 'Actualizar a 0.9.0', 'versión nueva: su renglón');
await cerrarTodo();
t(await p.isVisible('#pildora .punto.nv'), 'y un puntito naranja en la píldora');
await abrirMenu(); await p.click('#fNueva'); await p.waitForTimeout(100);
t((await llam()).some(([n, a]) => n === 'actualizar_ya' && a.url.endsWith('x.exe')), 'tocarlo baja e instala la nueva');
await cerrarTodo();

/* Matzi por voz: ondas, nada de paloma */
t(await p.$$eval('#pildora .ondas i', (l) => l.length) === 4 && await p.$$eval('.mcara .ondas i', (l) => l.length) === 7, 'Matzi son ondas de sonido (nada de paloma)');
t((await llam()).some(([n, a]) => n === 'oido_poner' && a.si === true), 'al arrancar prende el oído de «Matzi»');
await p.evaluate(() => { window.__escalas = []; const o = window.__oyentes.nivel; window.__oyentes.nivel = (e) => { o(e); window.__escalas.push(document.querySelector('.mcara .ondas i:nth-child(3)')?.style.transform); }; });
await p.evaluate(() => { window.__barra1 = document.querySelector('.mcara .ondas i'); });
await p.evaluate(() => window.__oyentes.oido({ payload: 'oido' })); await p.waitForTimeout(120);
t(await p.isVisible('.vista[data-v=matzi]') && (await p.textContent('#mEstado')).includes('escucho'), 'decir «Matzi» abre a Matzi escuchando');
await p.waitForTimeout(900);
t((await p.evaluate(() => window.__escalas)).some((x) => x && parseFloat(x.match(/[\d.]+/)[0]) > .5), 'las ondas se mueven con tu voz');
t((await llam()).some(([n, a]) => n === 'matzi_pensar' && a.audio && a.pantalla && a.llave === 'buena-123' && /20\d\d/.test(a.ahora)), 'manda lo que oyó, su pantalla y la fecha');
t((await llam()).some(([n, a]) => n === 'voz_frase' && a.clave === 'oigo'), 'antes de oír dice «Dime» (de lo guardado en la laptop)');
await p.waitForTimeout(450);
t((await p.textContent('#resp')).includes('Son las cinco') && (await p.textContent('#mSub')).includes('qué hora es'), 'enseña lo que oyó y lo que contesta');
await p.waitForTimeout(700);
t((await llam()).some(([n, a]) => n === 'voz_decir' && a.voz === 'Jorge' && a.texto === 'Son las cinco, compa.'), 'contesta en voz alta con Jorge (la de fábrica)');
await p.waitForTimeout(900);
t((await llam()).some(([n]) => n === 'matzi_libre'), 'al terminar de hablar (en orden aunque lleguen al revés), Matzi queda libre');
t(await p.evaluate(() => window.__barra1 === document.querySelector('.mcara .ondas i')), 'cero parpadeo: las barras son las mismas');
await p.evaluate(() => window.__oyentes.oido({ payload: 'sin' }));
await cerrarTodo();

/* Matzi señala, hace clic, pregunta lo delicado, y se esconde mientras piensa */
await ir('matzi');
await p.fill('#q', 'dale clic a guardar'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
const hecho = (await llam()).filter(([n]) => n === 'matzi_hacer').pop();
t(hecho && hecho[1].accion.tipo === 'clic' && hecho[1].pantalla?.w === 1366, 'si se lo pides, hace el clic (con la medida de la pantalla)');
t((await p.textContent('#resp')).includes('Hecho: Listo, le di clic a Guardar.'), 'y dice que lo hizo');
await p.fill('#q', 'borra ese archivo'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
t(await p.isVisible('#mConfirma') && (await p.textContent('#mConfQue')).includes('Eliminar'), 'lo delicado (borrar) primero pregunta «¿Lo hago?»');
const antes = (await llam()).filter(([n]) => n === 'matzi_hacer').length;
await p.screenshot({ path: '/tmp/hub-confirma.png' });
await p.click('#mNo'); await p.waitForTimeout(100);
t((await llam()).filter(([n]) => n === 'matzi_hacer').length === antes && (await p.textContent('#resp')).includes('no hice nada'), 'con «No» no hace nada');
await p.evaluate(() => { window.__tarda = 900; });
await p.fill('#q', 'qué es esto'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
await p.evaluate(() => window.__oyentes.vista({ payload: false })); await p.waitForTimeout(40);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
t(!(await abierta()), 'mientras piensa, Esc esconde el menú');
await p.waitForTimeout(900);
t(await p.isVisible('.vista[data-v=matzi]') && (await p.textContent('#resp')).includes('Brave') && (await llam()).some(([n]) => n === 'mostrar_barra'), 'al contestar, la barra sale sola con la respuesta');
await p.evaluate(() => { window.__tarda = 300; window.__oyentes.vista({ payload: true }); });
await cerrarTodo();

/* lo que suena: la portada en la píldora; al abrir, arriba del menú con sus botones */
await p.evaluate(() => window.__oyentes.suena({ payload: { titulo: 'Ojitos Lindos', artista: 'Bad Bunny', app: 'Spotify.exe', tocando: true,
  portada: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#1DB954"/><rect width="2" height="2" fill="#191414"/></svg>') } }));
await p.waitForTimeout(150);
t(await p.isVisible('#pTapa') && (await tam()).ancho > t0.ancho, 'la portada sale en la píldora (y la ventana se ensancha justo eso)');
await abrirMenu();
t(await p.isVisible('#media') && (await p.textContent('#cTit')) === 'Ojitos Lindos', 'al abrir: la canción con sus botones');
t((await p.$eval('#mFondo', (e) => getComputedStyle(e).backgroundImage)).includes('data:image') && await p.$eval('[data-m=play]', (b) => b.title === 'Pausa'), 'la portada de fondo y el botón cambia a pausa');
t(!(await fuera('#menu .vista.si *', 300)).length, 'con la canción todo cabe: ' + await fuera('#menu .vista.si *', 300));
await p.screenshot({ path: '/tmp/hub-suena.png', clip: { x: 0, y: 0, width: 300, height: (await tam()).alto } });
await p.click('[data-m=siguiente]'); t((await llam()).some(([n, a]) => n === 'multimedia' && a.que === 'siguiente'), 'siguiente canción');
await cerrarTodo();
await p.evaluate(() => window.__oyentes.suena({ payload: null })); await p.waitForTimeout(80);
t(await p.isHidden('#pTapa') && (await tam()).ancho === await p.$eval('#pildora', (e) => Math.floor(e.getBoundingClientRect().width)), 'si no suena nada, la píldora regresa a su tamaño');

/* 0.10: la barra de volumen, el limpiador, el clic fuera y el vidrio */
await abrirMenu(); await p.waitForTimeout(120);
t((await p.textContent('#volRN')) === '35%' && (await p.$eval('#volR', (e) => e.style.getPropertyValue('--p'))) === '35%', 'la barra de volumen sale con el volumen de la PC');
await p.$eval('#volR', (e) => { e.value = 70; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); });
t((await llam()).some(([n, a]) => n === 'volumen_poner' && a.nivel === 70), 'moverla cambia el volumen');
await p.click('#volMudo'); await p.waitForTimeout(60);
t((await llam()).some(([n, a]) => n === 'volumen_silencio' && a.si === true), 'la bocina silencia');
await p.click('#fLimpiar'); await p.waitForTimeout(120);
t((await p.textContent('#limpiarDer')).includes('82% → 64%') && (await p.textContent('#limpiarDer')).includes('1.2 GB'), 'Limpiar RAM dice cuánto bajó: ' + await p.textContent('#limpiarDer'));
await p.evaluate(() => window.__oyentes.afuera({ payload: null })); await p.waitForTimeout(200);
t(!(await abierta()), 'un clic fuera de la barra la cierra');
await p.evaluate(() => window.__oyentes.limpieza({ payload: { antes: 74, despues: 58, liberado_mb: 900, temporales_mb: 30, cerrados: [] } })); await p.waitForTimeout(60);
t(await p.isVisible('#nota') && (await p.textContent('#notaT')).includes('74% → 58%'), 'el automático avisa en la píldora: ' + await p.textContent('#notaT'));
await p.screenshot({ path: '/tmp/hub-nota.png', clip: { x: 0, y: 0, width: (await tam()).ancho, height: 36 } });
await p.waitForTimeout(3600);
t(!(await p.isVisible('#nota')) && await p.isVisible('#hora'), 'la nota se va sola y regresa la hora');
t((await llam()).some(([n, a]) => n === 'limpiar_conf' && a.auto === true && a.umbral === 70), 'el limpiador automático nace prendido al 70 %');
t((await llam()).some(([n, a]) => n === 'vidrio' && a.si === true), 'el vidrio nace prendido');
t((await llam()).some(([n, a]) => n === 'matzi_poner' && a.voz === 'Jorge'), 'la barra le pasa a Rust la llave y la voz (para que Matzi le conteste al teléfono)');
await ir('opciones');
await p.click('#filasOpc .fila:has-text("Vidrio")'); await p.waitForTimeout(60);
t((await llam()).filter(([n]) => n === 'vidrio').pop()[1].si === false && await p.evaluate(() => document.body.classList.contains('solido')), '«Vidrio» se apaga y el fondo se vuelve sólido');
await p.click('#filasOpc .fila:has-text("Vidrio")');
await cerrarTodo();

/* Macros, Puente, Bloquear y Salir */
await abrirMenu(); await p.click('#fMacros'); await p.waitForTimeout(250);
t((await llam()).some(([n]) => n === 'abrir_macros') && !(await abierta()), 'Macros abre su ventana');
await p.evaluate(() => window.__oyentes.puente({ payload: 1 })); await p.waitForTimeout(40);
t(await p.isVisible('#pildora .punto.vr'), 'la píldora enseña un puntito verde con el Puente conectado');
await abrirMenu(); t((await p.textContent('#puenteDer')) === 'conectado', 'y el renglón dice «conectado»');
await p.evaluate(() => window.__oyentes.puente({ payload: 0 })); t(await p.isHidden('#pildora .punto.vr'), 'y lo quita al irse');
await p.click('#fPuente'); t((await llam()).some(([n]) => n === 'abrir_puente'), 'Puente VR abre la app del Puente (ventana propia, no una pestaña)');
await abrirMenu(); await p.click('#fBloquear'); t((await llam()).some(([n]) => n === 'bloquear'), 'Bloquear (ícono de abajo)');
await abrirMenu(); await p.click('#fSalir'); t((await llam()).some(([n]) => n === 'salir'), 'Salir cierra MAZI HUB');
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
