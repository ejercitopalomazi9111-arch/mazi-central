// node mazi-os/hub/pruebas-macros.mjs — la ventana de Macros en un navegador, con el lado de Rust de mentiras
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const AQUI = dirname(fileURLToPath(import.meta.url));
let ok = 0, mal = 0; const t = (c, m) => { if(c) ok++; else { mal++; console.log('✗', m); } };
const b = await chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8' } });
const ctx = await b.newContext({ viewport: { width: 1080, height: 680 }, acceptDownloads: true });
await ctx.addInitScript(() => {
  window.__llamadas = []; window.__guardado = null;
  const apuntar = (n, r = null) => (a) => { window.__llamadas.push([n, a]); return r; };
  window.__falso = {
    macros_leer: () => ({ macros: [{ id: 'm1', nombre: 'Farmear', pasos: [{ t: 'clic', boton: 'izq', x: 100, y: 200, veces: 1 }, { t: 'esperar', ms: 500, azar: 0 }], repetir: 1, entre: 0, velocidad: 1, humano: true, azar: 10, atajo: 'Ctrl+Alt+1', horario: { activo: false, hora: '', dias: [], fecha: '' } }],
      ajustes: { parar: 'Ctrl+Alt+Q', grabar: 'Ctrl+Alt+R', esquina: true } }),
    macros_guardar: async (a) => { window.__llamadas.push(['macros_guardar', a]); window.__guardado = JSON.parse(JSON.stringify(a.datos));
      const at = a.datos.macros.map((m) => m.atajo).filter(Boolean); if(new Set(at).size !== at.length) throw 'Ese atajo ya lo usa otra macro.'; return null; },
    macro_correr: apuntar('macro_correr'), macro_parar: apuntar('macro_parar'), macro_corriendo: () => null,
    macro_grabar: apuntar('macro_grabar', true), macro_tomar: async () => { window.__llamadas.push(['macro_tomar']); return { x: 640, y: 360, color: '#1E90FF' }; },
  };
});
const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
await p.goto('file://' + join(AQUI, 'ui/macros.html')); await p.waitForTimeout(300);
const llam = () => p.evaluate(() => window.__llamadas);
const guardado = async () => { await p.waitForTimeout(650); return p.evaluate(() => window.__guardado); };
const m1 = async () => (await guardado()).macros[0];

t((await p.inputValue('#nombre')) === 'Farmear' && (await p.textContent('#lista .mac b')) === 'Farmear', 'carga la macro guardada');
t((await p.textContent('#lista .mac small')).includes('Ctrl+Alt+1'), 'la lista enseña su atajo');
t((await p.$$('#pasos .paso')).length === 2, 'enseña sus pasos');
const desborde = async () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.cabeza > *, .top > *')].some((e) => e.getBoundingClientRect().right > innerWidth + 1)
  || [...document.querySelectorAll('.ajustes, .pasos, .lista')].some((c) => c.scrollWidth > c.clientWidth + 1)
  || [...document.querySelectorAll('.ajustes .fila > *')].some((e) => { const r = e.getBoundingClientRect(), c = document.querySelector('.ajustes').getBoundingClientRect(); return r.left < c.left - 1 || r.right > c.right + 1; }));
t(!(await desborde()), 'nada se sale de lado a 1080');

/* agregar todos los tipos de paso */
const tipos = ['Mover', 'Clic', 'Arrastrar', 'Rueda', 'Tecla', 'Escribir', 'Esperar', 'Abrir', 'Color', 'Repetir', 'Fin', 'Macro', 'Nota'];
for(const n of tipos) await p.click(`#agregar .b:has-text("${n}")`);
let g = await m1();
t(g.pasos.length === 15 && g.pasos.slice(2).map((x) => x.t).join() === 'mover,clic,arrastrar,rueda,tecla,escribir,esperar,abrir,color,repetir,fin,macro,nota', 'se agregan los 13 tipos y se guardan solos');
await p.screenshot({ path: '/tmp/macros-todos.png', fullPage: false });
await p.click('#pasos .paso:nth-child(14) [aria-label="Subir"]');
t((await p.$eval('#pasos .paso:nth-child(13)', (e) => e.style.marginLeft)) === '22px' && (await p.$eval('#pasos .paso:nth-child(14)', (e) => e.style.marginLeft)) === '', 'lo que va entre «Repetir» y «Fin» sale metido');
await p.click('#pasos .paso:nth-child(13) [aria-label="Bajar"]');

/* tecla: se captura apretándola */
await p.click('#pasos .paso:nth-child(7) input.tecla');
await p.keyboard.press('Control+Shift+S');
g = await m1(); t(g.pasos[6].tecla === 'Ctrl+Shift+S', 'la tecla se captura apretándola: ' + g.pasos[6].tecla);
/* escribir con acentos */
await p.fill('#pasos .paso:nth-child(8) input.ancho', 'Hola, ¿qué tal?');
g = await m1(); t(g.pasos[7].texto === 'Hola, ¿qué tal?', 'escribir guarda el texto con acentos');
/* tomar un punto de la pantalla */
await p.click('#pasos .paso:nth-child(4) .b:has-text("Tomar")'); await p.waitForTimeout(80);
g = await m1(); t(g.pasos[3].x === 640 && g.pasos[3].y === 360, '«Tomar» pone el punto que tocaste');
await p.click('#pasos .paso:nth-child(11) .b:has-text("Tomar")'); await p.waitForTimeout(80);
g = await m1(); t(g.pasos[10].color === '#1E90FF' && g.pasos[10].x === 640, 'en «Color» también guarda el color de ese punto');
/* clic sin x, y = donde esté el mouse */
await p.fill('#pasos .paso:nth-child(1) input[aria-label^="x"]', '');
g = await m1(); t(g.pasos[0].x === null, 'clic sin x: donde esté el mouse');

/* mover un paso: es el MISMO nodo (cero parpadeo) */
await p.evaluate(() => { window.__n2 = document.querySelector('#pasos .paso:nth-child(2)'); });
await p.click('#pasos .paso:nth-child(2) [aria-label="Subir"]');
t(await p.evaluate(() => window.__n2 === document.querySelector('#pasos .paso:nth-child(1)')), 'subir un paso mueve el mismo nodo');
g = await m1(); t(g.pasos[0].t === 'esperar' && g.pasos[1].t === 'clic', 'y cambia el orden guardado');
await p.click('#pasos .paso:nth-child(3) [aria-label="Duplicar paso"]');
await p.click('#pasos .paso:nth-child(4) [aria-label="Quitar paso"]');
g = await m1(); t(g.pasos.length === 15, 'duplicar y quitar pasos');

/* cómo corre */
await p.check('#infinito', { force: true });
g = await m1(); t(g.repetir === 0 && (await p.textContent('#lista .mac small')).includes('sin fin'), 'sin fin = repetir 0');
await p.$eval('#velocidad', (e) => { e.value = 2; e.dispatchEvent(new Event('input')); });
await p.$eval('#azar', (e) => { e.value = 25; e.dispatchEvent(new Event('input')); });
g = await m1(); t(g.velocidad === 2 && g.azar === 25 && (await p.textContent('#velN')) === '2×', 'velocidad y variación');
/* atajo */
await p.click('#atajo'); await p.keyboard.press('a');
g = await m1(); t(g.atajo === 'Ctrl+Alt+1', 'una letra sola no sirve de atajo');
await p.keyboard.press('Control+Alt+5');
g = await m1(); t(g.atajo === 'Ctrl+Alt+5', 'el atajo se captura apretándolo');
/* horario */
await p.check('#hActivo', { force: true });
await p.fill('#hHora', '07:30');
for(const d of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes']) await p.click(`#dias [aria-label="${d}"]`);
g = await m1(); t(g.horario.activo && g.horario.hora === '07:30' && g.horario.dias.join() === '1,2,3,4,5', 'horario: 7:30 de lunes a viernes');
t((await p.textContent('#lista .mac small')).includes('07:30'), 'la lista enseña la hora');

/* otra macro con el mismo atajo: lo dice sin perder lo escrito */
await p.click('#nueva'); await p.keyboard.type('Abrir todo');
await p.click('#atajo'); await p.keyboard.press('Control+Alt+5'); await p.waitForTimeout(700);
t((await p.textContent('#estadoT')).includes('ya lo usa') && await p.$eval('#estado', (e) => e.classList.contains('mal')), 'atajo repetido: avisa');
t((await p.$$('#lista .mac')).length === 2 && (await p.inputValue('#nombre')) === 'Abrir todo', 'y no se pierde lo escrito');
await p.click('#atajo'); await p.keyboard.press('Delete'); await p.waitForTimeout(700);
t(!(await p.$eval('#estado', (e) => e.classList.contains('mal'))), 'quitando el atajo, se guarda bien');

/* grabar */
await p.click('#grabar'); await p.waitForTimeout(100);
t((await llam()).some(([n]) => n === 'macro_grabar'), 'Grabar pide grabar');
await p.evaluate(() => window.__oyentes['macro-grabando']({ payload: true }));
t((await p.textContent('#estadoT')).includes('Ctrl+Alt+R'), 'mientras graba dice cómo terminar');
await p.evaluate(() => window.__oyentes['macro-grabado']({ payload: [{ ms: 0, e: { k: 'm', x: 1, y: 1 } }, { ms: 800, e: { k: 'b', b: 0, abajo: true, x: 5, y: 5 } }, { ms: 90, e: { k: 'b', b: 0, abajo: false, x: 5, y: 5 } }, { ms: 300, e: { k: 'k', vk: 65, scan: 30, ext: false, abajo: true } }] }));
await p.waitForTimeout(100);
t((await p.textContent('#pasos .paso:last-child')).includes('1 clics') && (await p.textContent('#pasos .paso:last-child')).includes('1.2 s'), 'lo grabado entra como paso «Grabación»');
g = await guardado(); t(g.macros[1].pasos.at(-1).t === 'grabacion' && g.macros[1].pasos.at(-1).eventos.length === 4, 'y se guarda con sus eventos');

/* probar y ver por dónde va */
await p.click('#lista .mac:first-child'); await p.waitForTimeout(80);
await p.click('#probar'); await p.waitForTimeout(100);
t((await llam()).some(([n, a]) => n === 'macro_correr' && a.id === 'm1'), 'Probar corre la macro (después de guardar)');
await p.evaluate(() => window.__oyentes['macro-estado']({ payload: { corriendo: 'm1', vuelta: 3, paso: 2, mensaje: '' } }));
t(await p.$eval('#pasos .paso:nth-child(3)', (e) => e.classList.contains('actual')) && (await p.textContent('#estadoT')).includes('vuelta 3'), 'se ve en qué paso y vuelta va');
t((await p.textContent('#probar')).includes('Parar'), 'mientras corre, «Probar» se vuelve «Parar»');
await p.screenshot({ path: '/tmp/macros-corriendo.png' });
await p.click('#pararTodo'); t((await llam()).some(([n]) => n === 'macro_parar'), 'Parar');
await p.evaluate(() => window.__oyentes['macro-estado']({ payload: { corriendo: null, vuelta: 0, paso: -1, mensaje: '«Farmear» parada' } }));
t(!(await p.$('#pasos .paso.actual')) && (await p.textContent('#estadoT')).includes('parada'), 'al parar se apaga la marca');

/* exportar e importar */
const [baja] = await Promise.all([p.waitForEvent('download'), p.click('#exportar')]);
const ruta = '/tmp/macro-exportada.json'; await baja.saveAs(ruta);
const exp = JSON.parse(readFileSync(ruta, 'utf8'));
t(exp.macros[0].nombre === 'Farmear' && exp.macros[0].pasos.length === 15, 'exportar baja la macro en un archivo');
writeFileSync('/tmp/macro-importar.json', JSON.stringify({ macros: [{ ...exp.macros[0], nombre: 'Importada' }] }));
await p.setInputFiles('#archivo', '/tmp/macro-importar.json'); await p.waitForTimeout(150);
t((await p.inputValue('#nombre')) === 'Importada' && (await p.$$('#lista .mac')).length === 3, 'importar agrega la macro');
g = await guardado(); t(g.macros[2].atajo === '' && g.macros[2].id !== 'm1', 'la importada no choca con el atajo ni el id de la original');

/* duplicar y borrar (con segundo toque) */
await p.click('#duplicar'); t((await p.inputValue('#nombre')) === 'Importada (copia)', 'duplicar macro');
await p.click('#borrar'); await p.waitForTimeout(50);
t((await p.$$('#lista .mac')).length === 4 && (await p.textContent('#estadoT')).includes('otra vez'), 'borrar pide un segundo toque');
await p.click('#borrar'); await p.waitForTimeout(50);
t((await p.$$('#lista .mac')).length === 3, 'al segundo toque la borra');

/* atajos generales */
await p.click('#bAjustes'); await p.click('#gParar'); await p.keyboard.press('Control+Alt+9'); await p.click('#dCerrar');
g = await guardado(); t(g.ajustes.parar === 'Ctrl+Alt+9' && (await p.textContent('#pararT')).includes('Ctrl+Alt+9'), 'el atajo de parar todo se cambia');

/* tamaño mínimo de la ventana */
await p.setViewportSize({ width: 860, height: 560 }); await p.waitForTimeout(100);
t(!(await desborde()), 'a 860 × 560 (el mínimo) nada se sale');
await p.screenshot({ path: '/tmp/macros-chica.png' });
t(!errores.length, 'sin errores: ' + errores.join(' | '));
await b.close();
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
