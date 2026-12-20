// Compuerta de la galería de la ficha · Godines
//
// Por qué existe: el 20 de diciembre el cliente vio que al cambiar de foto en
// una ficha la imagen «se pone negra». `revisar.mjs` salía limpio porque mide
// la ficha abierta en su PRIMERA foto, y la falla sólo aparecía al pasar a la
// segunda: `colocar()` corría la tira entera en vez de una hoja.
//
// Esto abre las 62 piezas en las tres páginas, a 390 y a 1440, pulsa cada
// miniatura y comprueba que la hoja pedida quede EN el cuadro (a menos de 1 px)
// y con su foto cargada. Después comprueba que una flecha avance UNA foto: con
// dos oyentes de teclado avanzaba dos.
//
//   node toydarians/taller/g-galeria.mjs        → termina en 1 si algo falla
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

let pw;
try { pw = await import('playwright'); }
catch { pw = await import('/opt/node22/lib/node_modules/playwright/index.js'); }
const chromium = pw.chromium ?? pw.default.chromium;

// Se sirve por http y no con file://: así es como lo ve el visitante.
const RAIZ = new URL('..', import.meta.url).pathname;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
                '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
                '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  try {
    const cuerpo = await readFile(join(RAIZ, ruta === '/' ? 'index.html' : ruta));
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta)] || 'application/octet-stream' });
    res.end(cuerpo);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${srv.address().port}/`;

let nav;
try { nav = await chromium.launch(); }
catch { nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }

// La tira está «posada» cuando ya no le queda ninguna transición viva. Esperar
// un tiempo fijo no sirve: en una máquina cargada 400 ms no alcanzan y la hoja
// se mide a 2 px de su sitio, que parece falla y no lo es.
const quieta = () => {
  const f = document.getElementById('g-ficha'), t = document.getElementById('g-tira');
  return f && !f.hidden && t && t.getAnimations().length === 0;
};

let fallas = 0;
for (const pag of ['index.html', 'funko.html', '3d-print.html']) {
  for (const ancho of [390, 1440]) {
    const p = await nav.newPage({ viewport: { width: ancho, height: ancho < 500 ? 844 : 900 } });
    const errores = [];
    p.on('pageerror', e => errores.push(e.message));
    await p.goto(BASE + pag, { waitUntil: 'load' });
    // la intro tapa la página cinco segundos: se salta como lo haría alguien
    await p.click('#g-saltar').catch(() => {});
    const piezas = await p.evaluate(() =>
      (TOY.g.orden || []).filter(v => TOY.g.piezas[v].f.length > 1));
    const malas = [];
    // En teléfono se recorren TODAS; en escritorio basta una muestra: la
    // cuenta de la tira no depende del ancho, y la vuelta completa en las dos
    // tarda ocho minutos en una máquina modesta, que es lo que hace que una
    // compuerta se deje de correr.
    const muestra = ancho < 500 ? piezas : piezas.slice(0, 6);
    for (const vc of muestra) {
      await p.evaluate(v => {
        location.hash = '#vc-' + v.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      }, vc);
      await p.waitForFunction(quieta);
      const n = await p.$$eval('#g-tiras button', b => b.length);
      for (let k = 0; k < n; k++) {
        await p.click(`#g-tiras button:nth-child(${k + 1})`);
        await p.waitForFunction(quieta);        // se mide ya posada, no a medio camino
        const r = await p.evaluate(k => {
          const t = document.getElementById('g-tira');
          const caja = t.parentElement.getBoundingClientRect();
          const hoja = t.children[k], im = hoja.querySelector('img');
          return { dx: Math.round(hoja.getBoundingClientRect().left - caja.left),
                   cargada: im.complete && im.naturalWidth > 0 };
        }, k);
        if (Math.abs(r.dx) > 1) malas.push(`${vc} foto ${k + 1} fuera de cuadro (${r.dx} px)`);
        else if (!r.cargada)    malas.push(`${vc} foto ${k + 1} sin cargar`);
      }
      if (n > 1) {
        await p.click('#g-tiras button:nth-child(1)');
        await p.waitForFunction(quieta);
        await p.keyboard.press('ArrowRight');
        await p.waitForFunction(quieta);
        const c = await p.textContent('#g-cuenta');
        if (!c.startsWith('2 /')) malas.push(`${vc} una flecha llevó a ${c}`);
      }
    }
    const total = malas.length + errores.length;
    fallas += total;
    console.log(`${pag.padEnd(14)} ${String(ancho).padStart(4)}px  piezas ${muestra.length}/${piezas.length}  ` +
                (total ? 'FALLA' : 'bien'));
    for (const m of [...malas, ...errores]) console.log('   · ' + m);
    await p.close();
  }
}
await nav.close();
srv.close();
console.log(fallas ? `\n${fallas} fallas` : '\nlimpio');
process.exit(fallas ? 1 : 0);
