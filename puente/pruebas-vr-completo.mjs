/* Pruebas de las cuentas del VR completo (puente/vr-completo.js): cabeza, mano en el espacio, dedos, reposo y control.
   node puente/pruebas-vr-completo.mjs */
import { apuntador, matDeQ, giroDesde, historial, qEje, cabezaDe, rumbo, quitarRumbo, ojos, rot, camara, manoEnCamara, girarFoto, dedosDe, reposo, delMando, mensaje, unEuro, CUATRO, BIT, largo, resta, unit, pto } from './vr-completo.js';

let bien = 0, mal = 0;
const ok = (c, que) => { if(c) bien++; else { mal++; console.log('  ✗', que); } };
const cerca = (a, b, e = 1e-3) => Math.abs(a - b) < e;
const cercaV = (a, b, e = 1e-3) => a.every((x, i) => cerca(x, b[i], e));

/* ── la cabeza ── */
{
  const q = cabezaDe({ alpha: 0, beta: 90, gamma: 0 }, 0);           /* teléfono derecho, de frente */
  const f = rot(q, [0, 0, -1]), u = rot(q, [0, 1, 0]);
  ok(cerca(f[1], 0) && cerca(u[1], 1), 'derecho: ve al horizonte y arriba es arriba');
  const q2 = cabezaDe({ alpha: 30, beta: 90, gamma: 0 }, 0);
  ok(cerca(rumbo(q2) - rumbo(q), 30 * Math.PI / 180), 'girar 30° = el rumbo cambia 30°');
  ok(rot(cabezaDe({ alpha: 0, beta: 120, gamma: 0 }, 0), [0, 0, -1])[1] > .3, 'inclinar hacia atrás = ver arriba');
  /* acostado (lo que pasa en el visor): hay una postura acostada que también ve al horizonte con arriba = arriba */
  let hallado = null;
  for(const g of [-90, 90]) for(const ang of [90, -90]){
    const qa = cabezaDe({ alpha: 0, beta: 0, gamma: g }, ang);
    const fa = rot(qa, [0, 0, -1]), ua = rot(qa, [0, 1, 0]);
    if(cerca(fa[1], 0, 1e-6) && cerca(ua[1], 1, 1e-6)) hallado = { g, ang };
  }
  ok(!!hallado, 'acostado en el visor también ve al frente con arriba = arriba');
  const qr = quitarRumbo(q2, rumbo(q2));
  ok(cerca(rumbo(qr), 0) && cercaV(rot(qr, [0, 1, 0]), rot(q2, [0, 1, 0]).map((x, i) => i === 1 ? x : rot(qr, [0, 1, 0])[i])), 'recentrar deja el rumbo en 0');
  ok(cercaV(ojos([0, 0, 0, 1], 1.6), [0, 1.6, 0]), 'con la cabeza derecha los ojos quedan a la altura');
  const ag = ojos(cabezaDe({ alpha: 0, beta: 60, gamma: 0 }, 0), 1.6);
  ok(ag[1] < 1.6 && ag[2] < 0, 'agachar la cabeza baja los ojos y los lleva al frente');
}

/* ── la mano en la cámara: una mano inventada, proyectada y recuperada ── */
function manoFalsa(semilla){
  let s = semilla; const r = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  return Array.from({ length: 21 }, () => ({ x: r() * .14, y: r() * .16, z: r() * .06 }));
}
{
  const cam = camara(640, 480, 67);
  for(const C of [[.1, -.15, -.4], [-.2, .05, -.3], [0, -.3, -.6]]){
    const w = manoFalsa(7 + C[0] * 100);
    const q = w.map((p) => [C[0] + p.x, C[1] - p.y, C[2] - p.z]);
    const l = q.map((p) => ({ x: .5 + (p[0] / -p[2]) / (2 * cam.tx), y: .5 - (p[1] / -p[2]) / (2 * cam.ty), z: 0 }));
    const res = manoEnCamara(l, w, cam);
    ok(res && res.every((p, i) => cercaV(p, q[i], 1e-6)), 'la mano vuelve a su lugar ' + C.join(','));
  }
  /* con ruido de 2 px en la foto, la mano sigue a menos de 3 cm */
  const C = [.12, -.2, -.45], w = manoFalsa(3), q = w.map((p) => [C[0] + p.x, C[1] - p.y, C[2] - p.z]);
  let k = 1; const ruido = () => ((k = (k * 48271) % 2147483647) / 2147483647 - .5) * 4 / 640;
  const l = q.map((p) => ({ x: .5 + (p[0] / -p[2]) / (2 * cam.tx) + ruido(), y: .5 - (p[1] / -p[2]) / (2 * cam.ty) + ruido() }));
  const res = manoEnCamara(l, w, cam);
  ok(res && largo(resta(res[0], q[0])) < .03, 'con ruido de 2 px el error es de menos de 3 cm');
  ok(manoEnCamara(null, null, cam) === null, 'sin mano, nada');
  /* girar la foto 90° y regresarla deja todo igual */
  const g = girarFoto(girarFoto({ l, w }.l, w, 90).l, girarFoto(l, w, 90).w, 270);
  ok(cerca(g.l[3].x, l[3].x) && cerca(g.w[5].y, w[5].y), 'girar la foto ida y vuelta');
}

/* ── los dedos ── */
function dedoRecto(){
  const P = [{ x: 0, y: 0, z: 0 }];
  for(let d = 0; d < 5; d++) for(let j = 1; j <= 4; j++) P.push({ x: (d - 2) * .02, y: -.03 * j - .05, z: 0 });
  return P;
}
{
  const w = dedoRecto();
  ok(dedosDe(w).every((x) => x < .15), 'mano abierta: dedos en casi 0');
  const P = dedoRecto();
  /* el índice doblado 90° en cada articulación hacia la palma (z) */
  P[6] = { x: P[5].x, y: P[5].y, z: -.03 }; P[7] = { x: P[5].x, y: P[5].y + .02, z: -.035 }; P[8] = { x: P[5].x, y: P[5].y + .03, z: -.01 };
  const d = dedosDe(P);
  ok(d[1] > .8 && d[2] < .15, 'índice doblado: índice cerrado y medio abierto');
}

/* ── el reposo ── */
{
  const q = cabezaDe({ alpha: 40, beta: 90, gamma: 0 }, 0);
  const i = reposo(false, q, 1.6), d = reposo(true, q, 1.6);
  ok(i[0][1] < 1.3 && d[0][1] < 1.3, 'en reposo las manos van abajo');
  const lado = rot(q, [1, 0, 0]);
  ok(pto(resta(d[0], i[0]), [lado[0], 0, lado[2]]) > .3, 'la derecha a la derecha, siguiendo el rumbo');
  ok(cerca(largo(resta(i[2], i[0])), .09), 'palma de 9 cm');
}

/* ── el control ── */
{
  const bot = (lista) => Array.from({ length: 17 }, (_, n) => ({ pressed: lista.includes(n), value: lista.includes(n) ? 1 : 0 }));
  const m = delMando({ axes: [0, -1, .5, 0], buttons: bot([0, 4, 7, 3]) });
  ok(m.i.s[1] === 1 && m.i.s[0] === 0, 'palanca izquierda adelante = caminar');
  ok(cerca(m.d.s[0], (.5 - .12) / .88), 'palanca derecha con zona muerta');
  ok(m.d.b & BIT.A, '✕ = A derecha (saltar)');
  ok(m.i.b & BIT.B, '△ = B izquierda (menú)');
  ok(m.i.a === 1 && m.d.a === 0, 'L1 = agarrar con la izquierda');
  ok(m.d.g === 1, 'R2 = gatillo derecho');
  ok(m.activo && !m.recentrar, 'activo');
  ok(delMando({ axes: [0, 0, 0, 0], buttons: bot([8]) }).recentrar, 'Share = recentrar');
  ok(!delMando({ axes: [.05, 0, 0, 0], buttons: bot([]) }).activo, 'quieto no cuenta como activo');
  ok(!delMando(null).activo, 'sin control');
}

/* ── el mensaje y el suavizado ── */
{
  const msg = mensaje([0, 0, 0, 1], [0, 1.6, 0], [{ p: [[0, 1, 0], [1, 1, 0], [2, 1, 0], [3, 1, 0]], d: [0, .123, 1, 1, 1], g: .5, a: 0, s: [0, 1], b: 3 }, null]);
  ok(msg.t === 'svr' && msg.c.length === 7 && msg.m[0].p.length === 12 && msg.m[1].v === 0, 'mensaje con la forma que espera MAZI HUB');
  ok(msg.m[0].d[1] === .12, 'dedos con dos decimales');
  ok(JSON.stringify(msg).length < 400, 'el mensaje es chico');
  const f = unEuro(); let y = 0; for(let t = 0; t < 1000; t += 16) y = f(1 + (t % 32 ? .002 : -.002), t);
  ok(cerca(y, 1, .003), 'el suavizado quita el temblor');
  const g = unEuro(); g(0, 0); let z = 0; for(let t = 16; t < 300; t += 16) z = g(1, t);
  ok(z > .9, 'y sigue un movimiento de verdad sin quedarse atrás');
  ok(CUATRO.join() === '0,5,9,17', 'los cuatro puntos son muñeca y nudillos');
}
/* ── la reproyección ── */
{
  const q = cabezaDe({ alpha: 25, beta: 80, gamma: 10 }, 90), m = matDeQ(q), v = [.3, -.4, .8];
  const mv = [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  ok(cercaV(mv, rot(q, v), 1e-5), 'la matriz gira igual que el cuaternión (por columnas, como WebGL)');
  const g = giroDesde(q, q);
  ok(cerca(g[0], 1, 1e-5) && cerca(g[4], 1, 1e-5) && cerca(g[8], 1, 1e-5), 'sin moverse, la reproyección no gira nada');
  /* giraste 10° a la izquierda desde que la PC dibujó: lo que ves al frente estaba 10° a la izquierda en su cuadro */
  const antes = [0, 0, 0, 1], ahora = qEje([0, 1, 0], 10 * Math.PI / 180), gd = giroDesde(antes, ahora);
  const f = [gd[0] * 0 + gd[3] * 0 + gd[6] * -1, 0, gd[2] * 0 + gd[5] * 0 + gd[8] * -1];
  ok(f[0] < -.15, 'girar a la izquierda = el centro de ahora estaba a la izquierda del cuadro');
  const h = historial(20); for(let t = 0; t <= 100; t += 10) h.poner(t, [0, 0, 0, t]);
  ok(h.en(55)[3] === 50 && h.en(1000)[3] === 100 && h.en(-5)[3] === 0, 'el historial da la cabeza de hace un momento');
}
/* ── la mano como apuntador ── */
{
  const q = cabezaDe({ alpha: 35, beta: 100, gamma: 0 }, 0), P = apuntador(true, q, 1.6, 0);
  const f = unit(resta(P[2], P[0])), ve = rot(q, [0, 0, -1]);
  ok(pto(f, ve) > .999, 'la mano apunta hacia donde ves');
  ok(pto(resta(P[0], ojos(q, 1.6)), rot(q, [1, 0, 0])) > .1, 'y va a tu derecha');
  const arriba = unit(resta(apuntador(true, q, 1.6, 20)[2], apuntador(true, q, 1.6, 20)[0]));
  ok(pto(arriba, rot(q, [0, 1, 0])) > .3, '↑ sube el láser');
  const bot = (lista) => Array.from({ length: 17 }, (_, n) => ({ pressed: lista.includes(n), value: lista.includes(n) ? 1 : 0 }));
  ok(!(delMando({ axes: [0, 0, 0, 0], buttons: bot([9]) }).i.b & BIT.B), 'Options ya no cierra el menú');
  ok(delMando({ axes: [0, 0, 0, 0], buttons: bot([14]) }).cruz[2], 'la cruceta se lee');
}
console.log(`${bien} de ${bien + mal} bien`);
process.exit(mal ? 1 : 0);
