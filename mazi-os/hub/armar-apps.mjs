// node mazi-os/hub/armar-apps.mjs — nuestras apps (las del Nido, central/proyectos.mjs) para el buscador de MAZI HUB,
// con su logo: el de verdad (de la página publicada) o el compuesto con su ícono de Lucide y su color, como en el Nido.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { P, SECCIONES } = await import(path.join(RAIZ, 'central/proyectos.mjs'));
const LUCIDE = JSON.parse(fs.readFileSync(path.join(RAIZ, 'presentaciones/vendor/lucide-1.48.0.json'), 'utf8')).iconos;
const SITIO = 'https://mazi-central.palomazi9111.workers.dev/';
const FUERA = new Set(['fuera', 'codigo']);
function compuesto(p){
  const h = p.h ?? 25, claro = h >= 40 && h <= 75 ? 48 : 58, oscuro = h >= 40 && h <= 75 ? 34 : 40;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 78% ${claro}%)"/><stop offset="1" stop-color="hsl(${(h + 10) % 360} 82% ${oscuro}%)"/></linearGradient></defs>`
    + `<rect width="48" height="48" rx="13" fill="url(#g)"/><g transform="translate(11 11) scale(1.08)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[p.ico] || ''}</g></svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}
const nombreSec = Object.fromEntries(SECCIONES);
const apps = Object.entries(P).filter(([, p]) => !FUERA.has(p.s)).map(([href, p]) => ({
  nombre: p.n, que: p.q, seccion: nombreSec[p.s] || '', url: /^https?:/.test(href) ? href : SITIO + href,
  logo: p.img ? (/^https?:/.test(p.img) ? p.img : SITIO + p.img) : compuesto(p), fondo: p.fondo || '',
}));
fs.writeFileSync(path.join(RAIZ, 'mazi-os/hub/ui/apps-mazi.js'), '/* generado por armar-apps.mjs: no se edita a mano */\nwindow.APPS_MAZI = ' + JSON.stringify(apps) + ';\n');
console.log(apps.length, 'apps de Grupo Mazi');
