/* MANOS DE MENTIRAS con proporciones reales: arma los 21 puntos que daría MediaPipe (o el visor) para una pose.
   La usan la prueba del motor (Node), la prueba de la página (inyectada) y el reel (las manos del narrador en primera persona).
     mano({ muneca:[x,y,z], arriba:[…], lado:[…], cierre:0..1, pinza:0..1, escala:1, izq:false }) → [[x,y,z] × 21]
   `arriba` va de la muñeca a los dedos; `lado` del meñique al índice; la palma mira hacia arriba×lado (o al revés en la izquierda). */
const DEDOS = [
  { base: [0.022, 0.088], seg: [0.040, 0.025, 0.020] },   // índice
  { base: [0.003, 0.094], seg: [0.045, 0.028, 0.022] },   // medio
  { base: [-0.016, 0.088], seg: [0.042, 0.026, 0.020] },  // anular
  { base: [-0.032, 0.078], seg: [0.032, 0.020, 0.018] },  // meñique
];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function mano({ muneca = [0, 0, -0.5], arriba = [0, 1, 0], lado = [1, 0, 0], cierre = 0, pinza = 0, escala = 1, izq = false } = {}){
  const u = norm(arriba);
  let s = norm(lado);
  const n = norm(cruz(s, u));          // hacia donde mira la palma
  s = norm(cruz(u, n));
  const loc = [];
  loc[0] = [0, 0, 0];
  /* el pulgar: abierto hacia el lado del índice; con pinza su punta va a la del índice */
  const pul = [[0.022, 0.022, 0.012], [0.040, 0.040, 0.020], [0.052, 0.058, 0.026], [0.060, 0.076, 0.030]];
  const c = Math.min(1, cierre);
  DEDOS.forEach((d, i) => {
    const doblez = (i === 0 ? Math.max(c, pinza * 0.55) : c) * 1.45;
    let y = d.base[1], z = 0, acc = 0;
    loc[5 + i * 4] = [d.base[0], y, z];
    d.seg.forEach((l, k) => { acc += doblez * (k === 0 ? 1 : 1.1); y += Math.cos(acc) * l; z += Math.sin(acc) * l; loc[6 + i * 4 + k] = [d.base[0] * (1 - 0.15 * c), y, z]; });
  });
  pul.forEach((q, k) => {
    const hacia = [0.012, 0.07, 0.03];                              // el pulgar doblado encima de los dedos (puño)
    let p = q.map((x, j) => x + (hacia[j] * (k + 1) / 4 - x * 0.5 * (k + 1) / 4) * c);
    loc[1 + k] = p;
  });
  if(pinza > 0){ const t = loc[8]; loc[4] = loc[4].map((x, j) => x + (t[j] - x) * pinza); loc[3] = loc[3].map((x, j) => x + ((t[j] + loc[2][j]) / 2 - x) * pinza * 0.8); }
  const sx = izq ? -1 : 1;
  return loc.map(([x, y, z]) => [0, 1, 2].map((j) => muneca[j] + (x * sx * s[j] + y * u[j] + z * n[j] * sx) * escala));
}

/* las dos manos sosteniendo algo entre ellas, palmas encontradas, a `sep` metros */
export function manosJuntas(centro = [0, 0, -0.45], sep = 0.14, { cierre = 0.25, girar = 0 } = {}){
  const [cx, cy, cz] = centro;
  return [
    mano({ muneca: [cx - sep / 2 - 0.02, cy - 0.07, cz + 0.02], arriba: [0.25, 1, -0.15], lado: [0, 0, -1], cierre, izq: true }),
    mano({ muneca: [cx + sep / 2 + 0.02, cy - 0.07, cz + 0.02], arriba: [-0.25, 1, -0.15], lado: [0, 0, -1], cierre }),
  ].map((p) => ({ p }));
}

/* las muñecas cruzadas en X, dedos abiertos hacia afuera: el gesto de salir */
export function manosEnX(centro = [0, -0.05, -0.45]){
  const [cx, cy, cz] = centro;
  return [
    mano({ muneca: [cx + 0.015, cy, cz], arriba: [-0.8, 1, 0], lado: [0, 0, -1], izq: true }),
    mano({ muneca: [cx - 0.015, cy, cz], arriba: [0.8, 1, 0], lado: [0, 0, -1] }),
  ].map((p) => ({ p }));
}
