/* Las manos de VRChat VR con el rastreo de Mazi VR (puente/manos-vr.js).   node puente/pruebas-manos-vr.mjs */
import { crearSeguidor, aEspacio } from './manos-vr.js';
let bien = 0, mal = 0;
const ok = (c, que) => { if(c) bien++; else { mal++; console.log('  ✗', que); } };
/* una mano: 21 puntos en metros (y abajo) y su foto, centrada en (cx, cy) de la imagen */
function mano(cx, cy, tam = .12){
  const W = Array.from({ length: 21 }, (_, i) => { const d = i ? Math.floor((i - 1) / 4) : 0, j = i ? (i - 1) % 4 + 1 : 0; return { x: (d - 2) * .018, y: -.02 * j + .04, z: 0 }; });
  const L = W.map((p) => ({ x: cx + p.x / .1 * tam, y: cy + p.y / .1 * tam, z: 0 }));
  return { L, W };
}
const res = (manos) => ({ landmarks: manos.map((m) => m.L), worldLandmarks: manos.map((m) => m.W), handedness: manos.map((m) => [{ categoryName: m.et, score: .95 }]) });
const cam = { tx: Math.tan(33.5 * Math.PI / 180), ty: Math.tan(33.5 * Math.PI / 180) * .75 };
const s = crearSeguidor();
let t = 0, r;
const izq = { ...mano(.3, .6), et: 'Right' }, der = { ...mano(.7, .6), et: 'Left' };
for(let k = 0; k < 10; k++) r = s.paso(res([izq, der]), { ...cam, ahora: t += 33 });
ok(r.i && r.d, 've las dos manos');
ok(r.i.cam[0][0] < 0 && r.d.cam[0][0] > 0, 'la izquierda a la izquierda y la derecha a la derecha');
ok(r.i.cam[0][2] < -.1 && r.i.cam[0][2] > -1.3, 'enfrente, a una distancia de mano');
/* MediaPipe se equivoca UN cuadro con los lados: no se cruzan */
r = s.paso(res([{ ...izq, et: 'Left' }, { ...der, et: 'Right' }]), { ...cam, ahora: t += 33 });
ok(r.i && r.i.cam[0][0] < 0, 'un cuadro con los lados al revés no las cruza');
/* la misma mano vista dos veces (manos juntas): se queda una */
r = s.paso(res([izq, { ...izq, L: izq.L.map((p) => ({ ...p, x: p.x + .005 })) }]), { ...cam, ahora: t += 33 });
ok(!!r.i, 'la mano repetida no se vuelve dos');
/* se pierde un instante: se sostiene */
r = s.paso(res([]), { ...cam, ahora: t += 100 });
ok(r.i && r.d, 'perdidas 0.1 s se sostienen');
r = s.paso(res([]), { ...cam, ahora: t += 400 });
ok(!r.i && !r.d, 'perdidas más de 0.35 s se sueltan');
ok(aEspacio({ x: .5, y: .5, z: 0 }, .4, 1, 1).join() === '0,0,-0.4', 'el centro de la foto cae al frente');
console.log(`${bien} de ${bien + mal} bien`);
process.exit(mal ? 1 : 0);
