// node puente/pruebas-gestos.mjs — los 8 gestos con manos armadas a mano (sin cámara)
import { gesto, estabilizador, lado, NOMBRES } from './gestos-vrc.js';
let ok = 0, mal = 0; const t = (c, m) => { if(c) ok++; else { mal++; console.log('✗', m); } };
/* una mano de palma al frente: muñeca abajo, dedos hacia arriba. estirado = punta lejos; doblado = punta junto al nudillo */
function mano({ p = 0, i = 0, m = 0, a = 0, n = 0 }){
  const L = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  L[0] = { x: .5, y: .9, z: 0 };
  const nud = { 5: .40, 9: .48, 13: .56, 17: .63 };
  for(const [k, x] of Object.entries(nud)) L[k] = { x, y: .6, z: 0 };
  const dedo = (base, x, on) => { const sube = on ? [.5, .4, .3] : [.66, .7, .68];
    for(let j = 1; j <= 3; j++) L[+base + j] = { x, y: sube[j - 1], z: 0 }; };
  dedo(5, .40, i); dedo(9, .48, m); dedo(13, .56, a); dedo(17, .63, n);
  /* pulgar: fuera = hacia la izquierda y lejos; dentro = cruzado sobre la palma */
  L[1] = { x: .42, y: .82 }; L[2] = { x: .36, y: .75 };
  if(p){ L[3] = { x: .30, y: .68 }; L[4] = { x: .22, y: .62 }; } else { L[3] = { x: .42, y: .70 }; L[4] = { x: .50, y: .68 }; }
  return L.map((q) => ({ z: 0, ...q }));
}
const casos = [
  [{}, 2, 'puño'], [{ p: 1 }, 8, 'pulgar arriba'], [{ p: 1, i: 1, m: 1, a: 1, n: 1 }, 3, 'abierta'], [{ i: 1, m: 1, a: 1, n: 1 }, 3, 'abierta sin pulgar'],
  [{ i: 1 }, 4, 'apuntar'], [{ p: 1, i: 1 }, 7, 'pistola'], [{ i: 1, m: 1 }, 5, 'victoria'], [{ i: 1, n: 1 }, 6, 'rock'], [{ m: 1, a: 1 }, 1, 'raro = neutral'],
];
for(const [dd, esp, nom] of casos){ const g = gesto(mano(dd)); t(g === esp, `${nom}: esperaba ${NOMBRES[esp]}, salió ${NOMBRES[g]}`); }
/* lo mismo en 3D (W en metros, a escala de una mano de verdad) */
for(const [dd, esp, nom] of casos){ const L = mano(dd); const W = L.map((q) => ({ x: (q.x - .5) * .25, y: (q.y - .9) * .25, z: 0 })); t(gesto(L, W) === esp, `3D ${nom}`); }
const e = estabilizador(3);
t(e(4) === 0 && e(4) === 0 && e(4) === 4 && e(4) === 0, 'estabilizador: sale una vez al tercer cuadro');
t(e(5) === 0 && e(4) === 0 && e(5) === 0 && e(5) === 0 && e(5) === 5, 'estabilizador: un cuadro suelto no cuenta');
t(lado('Left') === 'd' && lado('Right') === 'i' && lado('Left', false) === 'i', 'lado con cámara trasera se voltea');
console.log(`${ok} pasan · ${mal} fallan`); process.exit(mal ? 1 : 0);
