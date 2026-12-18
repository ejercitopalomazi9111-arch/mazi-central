// node rol/pisos-md.mjs — escribe PISOS.md con los primeros 500 pisos (resumen y mapa)
import fs from 'node:fs';
import { piso } from './src/pisos.js';
const partes = ['# Los pisos de La Torre del Aventurero (1 al 500)', '', 'Salen solos de `src/pisos.js` con semilla: siempre son los mismos. Del 1 al 11 (y el 99) los inventó Carlos. Se regenera con `node rol/pisos-md.mjs`.', ''];
for (let n = 1; n <= 500; n++) {
  const p = piso(n);
  partes.push(`## Piso ${n}: ${p.nombre}`, '', `*${p.bioma}* — ${p.descripcion}`, '', `**Historia:** ${p.historia}`, '',
    `**Enemigos de base:** ${p.enemigos.map((e) => `${e.nombre}${e.tipo === 'jefe' ? ' (jefe)' : e.tipo === 'especial' ? ' (especial)' : ''}${e.amigable ? ' · puede ser amigo' : ''}`).join(', ') || 'ninguno'}`, '',
    `**Salida:** ${p.salida} · **Peligro:** ${p.peligro} · **Secreto:** ${p.secreto}`, '', '```', p.mapa, '```', '');
}
fs.writeFileSync(new URL('./PISOS.md', import.meta.url), partes.join('\n'));
console.log('PISOS.md listo');
