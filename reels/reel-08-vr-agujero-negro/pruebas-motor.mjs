/* La secuencia completa del motor SÓLO con manos simuladas (sin teclado ni atajos): node pruebas-motor.mjs */
import { crearMotor, leerMano } from './experiencia/motor.js';
import { mano, manosJuntas, manosEnX } from './experiencia/manos-falsas.js';
let bien = 0, mal = 0;
const ok = (c, txt) => { if(c){ bien++; console.log('  ✓', txt); } else { mal++; console.log('  ✗', txt); } };
const cam = { pos: [0, 0, 0], fwd: [0, 0, -1] };
const DT = 1 / 30;
function correr(M, seg, gen){ const evs = []; for(let t = 0; t < seg; t += DT){ M.paso(DT, { cam, manos: gen(t) }); evs.push(...M.estado.eventos.map((e) => e.n)); } return evs; }

console.log('· las poses se leen bien');
const abierta = leerMano(mano({ muneca: [0.1, -0.1, -0.5] }), null, DT);
const puno = leerMano(mano({ muneca: [0.1, -0.1, -0.5], cierre: 1 }), null, DT);
const pinza = leerMano(mano({ muneca: [0.1, -0.1, -0.5], pinza: 1 }), null, DT);
ok(abierta.abierta && !abierta.puno && !abierta.pinza, 'mano abierta');
ok(puno.puno && !puno.abierta, 'puño');
ok(pinza.pinza && !pinza.abierta, 'pellizco');
const izq = leerMano(mano({ muneca: [-0.1, -0.1, -0.5], izq: true, cierre: 1 }), null, DT);
ok(izq.puno, 'puño de la izquierda');

console.log('· la secuencia, de la chispa al espacio y de regreso');
const M = crearMotor();
const una = (p) => [{ p }];
let e = correr(M, 0.5, () => una(mano({ muneca: [0.12, -0.12, -0.45] })));
ok(M.estado.fase === 'chispas' && M.estado.pista === 'Pellizca', 'enseñas la mano → «Pellizca»');
e = correr(M, 0.6, (t) => una(mano({ muneca: [0.12, -0.12, -0.45], pinza: t < 0.3 ? 0 : 1 })));
ok(e.includes('chispa') && M.estado.pista === 'Junta las manos', 'pellizcas → chispa y «Junta las manos»');
e = correr(M, 0.5, (t) => manosJuntas([0, 0, -0.45], 0.4 - t * 0.5));
ok(M.estado.fase === 'carga' && e.includes('nace-bola'), 'juntas las manos → nace la bola');
e = correr(M, 2.6, () => manosJuntas([0, 0, -0.45], 0.15));
ok(M.estado.fase === 'lista' && e.includes('bola-lista'), 'sostienes → la bola se llena');
ok(M.estado.bola.radio > 0.03, 'la bola tiene tamaño (' + M.estado.bola.radio.toFixed(3) + ' m)');
e = correr(M, 0.4, () => manosJuntas([0, 0, -0.45], 0.06, { cierre: 1 }));
ok(M.estado.fase === 'agujero' && e.includes('colapso'), 'aprietas → agujero negro');
e = correr(M, 1.5, () => manosJuntas([0, 0, -0.45], 0.3));
ok(M.estado.agujero.masa > 0.9, 'el agujero crece');
ok(M.estado.fase === 'agujero', 'mover las manos despacio no lo lanza');
/* empujón: la mano abierta va hacia adelante rápido */
e = correr(M, 0.5, (t) => una(mano({ muneca: [0.05, -0.1, -0.4 - t * 1.4], arriba: [0, 1, -0.3] })));
ok(e.includes('empuje'), 'empujas → sale volando');
e = correr(M, 1.0, () => []);
ok(e.includes('impacto') && M.estado.fase === 'grieta', 'pega en la pared y la quiebra');
ok(Math.abs(M.estado.pared.centro[2] + 2.4) < 0.3, 'la pared está a 2.4 m (' + M.estado.pared.centro[2].toFixed(2) + ')');
e = correr(M, 1.6, () => []);
ok(M.estado.fase === 'portal' && e.includes('rompe'), 'se rompe y queda el portal');
e = correr(M, 2.0, () => []);
ok(M.estado.pared.abierta > 0.95 && M.estado.pista === 'Abre las manos', 'el portal abierto → «Abre las manos»');
e = correr(M, 0.4, () => manosJuntas([0, 0, -0.45], 0.2, { cierre: 0 }));
e = correr(M, 0.8, (t) => manosJuntas([0, 0, -0.45], 0.2 + t * 0.8, { cierre: 0 }));
ok(M.estado.fase === 'espacio' && e.includes('al-espacio'), 'abres las manos → sales al espacio');
e = correr(M, 1.2, () => manosEnX());
ok(e.includes('volver') && M.estado.fase === 'chispas', 'cruzas las manos → regresas al cuarto');

console.log('· salir en cualquier momento');
const M2 = crearMotor();
correr(M2, 0.5, () => una(mano({ muneca: [0.12, -0.12, -0.45] })));
correr(M2, 0.5, (t) => manosJuntas([0, 0, -0.45], 0.4 - t * 0.5));
correr(M2, 2.6, () => manosJuntas([0, 0, -0.45], 0.15));
correr(M2, 0.4, () => manosJuntas([0, 0, -0.45], 0.06, { cierre: 1 }));
ok(M2.estado.fase === 'agujero', 'llego al agujero');
e = correr(M2, 1.2, () => manosEnX());
ok(e.includes('salir') && M2.estado.fase === 'chispas' && M2.estado.agujero.masa === 0, 'la X lo apaga todo');
ok(!e.includes('nace-bola'), 'la X no se confunde con juntar las manos');

const M4 = crearMotor();
correr(M4, 0.4, () => una(mano({ muneca: [0.12, -0.12, -0.45] })));
e = correr(M4, 1.2, () => manosEnX());
ok(!e.includes('nace-bola'), 'la X en el cuarto tampoco hace bola');

console.log('· la bola se apaga si sueltas antes de tiempo');
const M3 = crearMotor();
correr(M3, 0.3, () => una(mano({ muneca: [0.12, -0.12, -0.45] })));
correr(M3, 0.5, (t) => manosJuntas([0, 0, -0.45], 0.4 - t * 0.5));
correr(M3, 0.8, () => manosJuntas([0, 0, -0.45], 0.15));
e = correr(M3, 2.0, () => manosJuntas([0, 0, -0.45], 0.7));
ok(e.includes('bola-muere') && M3.estado.fase === 'chispas', 'separas las manos → la bola se apaga');

console.log(`\n${bien} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
