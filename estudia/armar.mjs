// Estudia · arma iconos.js con SÓLO los iconos de Lucide que usan las guías (de presentaciones/vendor/lucide-1.48.0.json).
// node estudia/armar.mjs   → truena si una guía pide un icono que Lucide no tiene (así no sale un cuadro vacío).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const D = new URL('./', import.meta.url).pathname;
const L = JSON.parse(readFileSync(D + '../presentaciones/vendor/lucide-1.48.0.json', 'utf8'));
const nombres = new Set();
for (const f of readdirSync(D).filter(f => /\.(html|js)$/.test(f) && f !== 'iconos.js')) {
  const t = readFileSync(D + f, 'utf8');
  for (const re of [/data-i="([a-z0-9-]+)"/g, /data-ico="([a-z0-9-]+)"/g, /\bico\('([a-z0-9-]+)'/g, /"ico":"([a-z0-9-]+)"/g, /\[((?:'[a-z0-9-]+',\s*)+'[a-z0-9-]+')\]\.map\(n => ico\(n\)\)/g, /\bRONDAS\b[\s\S]*?\];/g])
    for (const m of t.matchAll(re)) {
      if (re.source.startsWith('\\bRONDAS')) { for (const x of m[0].matchAll(/\['([a-z0-9-]+)', '[^']*', '([a-z0-9-]+)'/g)) { nombres.add(x[1]); nombres.add(x[2]); } continue; }
      if (m[1].includes("'")) m[1].split(/,\s*/).forEach(x => nombres.add(x.replace(/'/g, '')));
      else nombres.add(m[1]);
    }
}
['star', 'arrow-right', 'trophy', 'copy', 'check', 'x', 'party-popper', 'play', 'eye', 'rotate-ccw', 'skip-back', 'step-back', 'step-forward', 'pause', 'loader', 'info', 'lightbulb', 'hand', 'circle-question-mark', 'triangle-alert'].forEach(n => nombres.add(n));
const faltan = [...nombres].filter(n => !L.iconos[n]);
if (faltan.length) { console.error('Iconos que Lucide no tiene:', faltan.join(', ')); process.exit(1); }
const sub = Object.fromEntries([...nombres].sort().map(n => [n, L.iconos[n]]));
writeFileSync(D + 'iconos.js', `/* Iconos de Lucide ${L.version} (licencia ISC, presentaciones/vendor/LUCIDE-LICENCIA.txt). Lo arma estudia/armar.mjs. */\nwindow.ICONOS=${JSON.stringify(sub)};\n`);
console.log('iconos.js ·', nombres.size, 'iconos');
