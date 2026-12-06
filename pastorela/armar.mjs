/* Arma pastorela/index.html desde fuente.html: le mete los íconos de Lucide 1.48.0 (ISC) que usa la página.
   Se edita fuente.html, nunca index.html:  node pastorela/armar.mjs */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { iconos } = JSON.parse(fs.readFileSync(path.join(AQUI, '../presentaciones/vendor/lucide-1.48.0.json'), 'utf8'));
const fuente = fs.readFileSync(path.join(AQUI, 'fuente.html'), 'utf8');
/* los que se nombran en la página: data-i="…", ico('…') y el tercer campo de cada criterio ('…','…','icono',[) */
const EXTRA = ['crown', 'medal'];      // los que salen de un ternario y no se ven en el texto
const usados = new Set([...EXTRA, ...fuente.matchAll(/data-i="([a-z0-9-]+)"/g), ...fuente.matchAll(/ico\('([a-z0-9-]+)'\)/g), ...fuente.matchAll(/\['[a-z_]+','[^']+','([a-z0-9-]+)',\[/g)].map((m) => (typeof m === 'string' ? m : m[1])));
const falta = [...usados].filter((n) => !iconos[n]); if (falta.length) { console.error('No existen en Lucide:', falta.join(', ')); process.exit(1); }
const ICO = Object.fromEntries([...usados].sort().map((n) => [n, iconos[n]]));
fs.writeFileSync(path.join(AQUI, 'index.html'), fuente.replace('__ICONOS__', () => JSON.stringify(ICO)));
console.log('index.html armado con', usados.size, 'íconos');
