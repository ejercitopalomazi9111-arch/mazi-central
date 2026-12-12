/* PUENTE · VR COMPLETO (Carlos, 12 dic: «quiero poder jugar VRChat completamente VR: las manos de mi avatar con mis
   manos reales, mover la cabeza y desplazarme con los joysticks del control de Play»).
   El teléfono hace las cuentas y la PC sólo las pasa al driver de SteamVR (mazi-os/steamvr):
     · la cabeza: la orientación absoluta del teléfono (giroscopio + acelerómetro), con un cuello para que se mueva natural;
     · las manos: la cámara de atrás (MediaPipe) da 21 puntos en metros y su lugar en la foto; con la cámara conocida
       se despeja dónde está la mano en el espacio (posición y giro) y qué tan cerrado está cada dedo;
     · el control (PlayStation por Bluetooth): palancas, gatillos, L1/R1 y botones a los controles de Index.
   Todo aquí es cuenta pura, sin pantalla, para poder probarlo en Node (puente/pruebas-vr-completo.mjs).
   Ejes de SteamVR: x a la derecha, y arriba, −z al frente (metros). Cuaterniones [x, y, z, w]. */

/* ── cuaterniones y vectores ── */
export const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const qConj = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qEje = (eje, ang) => { const s = Math.sin(ang / 2); return [eje[0] * s, eje[1] * s, eje[2] * s, Math.cos(ang / 2)]; };
export function rot(q, v){ const p = qMul(qMul(q, [v[0], v[1], v[2], 0]), qConj(q)); return [p[0], p[1], p[2]]; }
export const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const largo = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const n = largo(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const RAD = Math.PI / 180;

/* ── la cabeza ──
   La misma cuenta que DeviceOrientationControls de three.js: la cámara mira por la espalda del teléfono, que es justo
   lo que ves con el teléfono metido en el visor. `angulo` es el de la pantalla (90 o −90/270 acostado). */
export function cabezaDe({ alpha = 0, beta = 0, gamma = 0 }, angulo = 90){
  const x = beta * RAD, y = alpha * RAD, z = -gamma * RAD;
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  let q = [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3];   /* Euler YXZ */
  q = qMul(q, [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  return qMul(q, qEje([0, 0, 1], -(angulo || 0) * RAD));
}
/* hacia dónde ves, en grados alrededor de la vertical (0 = al frente, −z) */
export function rumbo(q){ const f = rot(q, [0, 0, -1]); return Math.atan2(-f[0], -f[2]); }
/* recentrar: lo que ves ahora pasa a ser «al frente» (sin tocar arriba/abajo ni ladeo) */
export const quitarRumbo = (q, r) => qMul(qEje([0, 1, 0], -r), q);
/* el cuello: los ojos giran alrededor de un punto 12 cm abajo y 8 cm atrás; con la cabeza derecha quedan a `altura` */
export function ojos(q, altura){
  const cuello = [0, altura - .12, .08];
  return suma(cuello, rot(q, [0, .12, -.08]));
}

/* ── la mano en la cámara ──
   `l`: 21 puntos de la foto (x, y de 0 a 1; y hacia abajo). `w`: los mismos 21 en metros alrededor del centro de la
   mano (worldLandmarks: x derecha, y abajo, z lejos de la cámara). Con la cámara de campo conocido se despeja el centro
   C por mínimos cuadrados: cada punto i cae en su lugar de la foto si (C + wi) apunta por su rayo. Sale en ejes de
   la cámara (= los de la cabeza): x derecha, y arriba, −z al frente. */
export function camara(anchoVid, altoVid, campoLargo = 67){
  const t = Math.tan(campoLargo * RAD / 2), largo_ = Math.max(anchoVid, altoVid);
  return { tx: t * anchoVid / largo_, ty: t * altoVid / largo_ };
}
export function girarFoto(l, w, grados){
  /* por si el video llega de lado: gira los puntos de la foto (alrededor del centro) y los de metros igual */
  const g = ((grados % 360) + 360) % 360; if(!g) return { l, w };
  const c = Math.cos(g * RAD), s = Math.sin(g * RAD);
  return {
    l: l.map((p) => { const x = p.x - .5, y = p.y - .5; return { x: .5 + x * c - y * s, y: .5 + x * s + y * c, z: p.z }; }),
    w: w.map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z })),
  };
}
export function manoEnCamara(l, w, { tx, ty }){
  if(!l || !w || l.length < 21 || w.length < 21) return null;
  const q = w.map((p) => [p.x, -p.y, -p.z]);                       /* a ejes de cámara */
  /* u = X / −Z, v = Y / −Z  →  X + u·Z = −qx − u·qz … en C: Cx + u·Cz = −qx − u·qz ; Cy + v·Cz = −qy − v·qz */
  let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  const fila = (r, d) => { for(let i = 0; i < 3; i++){ for(let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; b[i] += r[i] * d; } };
  for(let i = 0; i < 21; i++){
    const u = (l[i].x - .5) * 2 * tx, v = -(l[i].y - .5) * 2 * ty;
    fila([1, 0, u], -q[i][0] - u * q[i][2]);
    fila([0, 1, v], -q[i][1] - v * q[i][2]);
  }
  const C = resolver3(A, b); if(!C || !(C[2] < -.05)) return null;   /* la mano tiene que estar enfrente */
  return q.map((p) => suma(C, p));
}
function resolver3(A, b){
  const d = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = d(A); if(Math.abs(D) < 1e-12) return null;
  return [0, 1, 2].map((k) => d(A.map((r, i) => r.map((x, j) => j === k ? b[i] : x))) / D);
}

/* ── qué tan cerrado está cada dedo (0 abierto, 1 puño), de los ángulos entre falanges ── */
const CADENAS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
export function dedosDe(w){
  const P = w.map((p) => [p.x, p.y, p.z]);
  const ang = (a, b, c) => { const u = unit(resta(P[b], P[a])), v = unit(resta(P[c], P[b])); return Math.acos(Math.max(-1, Math.min(1, pto(u, v)))) / RAD; };
  return CADENAS.map((ch, k) => {
    if(k === 0){ const s = ang(ch[0], ch[1], ch[2]) + ang(ch[1], ch[2], ch[3]); return lim01((s - 10) / 90); }
    const s = ang(0, ch[0], ch[1]) + ang(ch[0], ch[1], ch[2]) + ang(ch[1], ch[2], ch[3]);
    return lim01((s - 20) / 190);
  });
}
const lim01 = (x) => Math.max(0, Math.min(1, x));

/* los cuatro puntos que usa el driver: muñeca y nudillos del índice, medio y meñique */
export const CUATRO = [0, 5, 9, 17];

/* ── la mano en reposo (cuando la cámara no la ve): a tu lado, un poco al frente, siguiendo hacia dónde ves ── */
export function reposo(derecha, q, altura){
  const r = rumbo(q), giro = qEje([0, 1, 0], r), o = ojos(q, altura);
  const muneca = suma(o, rot(giro, [derecha ? .2 : -.2, -.5, -.18]));
  const f = rot(giro, unit([0, -.7, -.7])), a = rot(giro, unit([0, .7, -.7]));
  return [muneca, suma(muneca, suma(por(f, .085), por(a, .025))), suma(muneca, por(f, .09)), suma(muneca, suma(por(f, .075), por(a, -.035)))];
}

/* ── LA MANO COMO APUNTADOR (Carlos, 12 dic: «haz que se pueda controlar al 100 % al menos la mano derecha con el control»):
   la mano va frente a ti, a un lado y un poco abajo, apuntando hacia donde ves (las dos, para que el menú que sale en la
   izquierda quede a la vista); el láser de VRChat sale de ella, así que
   apuntas con la cabeza y aprietas con R2. `inclina` (grados) la baja o la sube por si el láser no cae justo al centro. */
export function apuntador(derecha, q, altura, inclina = 0){
  const o = ojos(q, altura), r = qMul(q, qEje([1, 0, 0], inclina * RAD));
  const muneca = suma(o, rot(q, [derecha ? .16 : -.16, -.22, -.3]));
  const f = rot(r, [0, 0, -1]), a = rot(r, [0, 1, 0]);
  return [muneca, suma(muneca, suma(por(f, .085), por(a, .025))), suma(muneca, por(f, .09)), suma(muneca, suma(por(f, .075), por(a, -.035)))];
}

/* ── suavizado «un euro» (Casiez 2012): quieto = sin temblor, rápido = sin retraso ── */
export function unEuro(minCorte = 1.2, beta = 1.5, dCorte = 1){
  let x = null, dx = 0, t0 = 0;
  const alfa = (corte, dt) => 1 / (1 + 1 / (2 * Math.PI * corte * dt));
  return (v, t) => {
    if(x === null){ x = v; t0 = t; return v; }
    const dt = Math.max(1e-3, (t - t0) / 1000); t0 = t;
    const d = (v - x) / dt; dx += alfa(dCorte, dt) * (d - dx);
    x += alfa(minCorte + beta * Math.abs(dx), dt) * (v - x);
    return x;
  };
}

/* ── el control de PlayStation (mapa estándar del navegador) a los dos controles de Index ──
   palanca izq = caminar · palanca der = girar · ✕ = saltar (A derecha) · ○ = B derecha · □ = A izquierda ·
   △ y Options = B izquierda (menú) · L1/R1 = agarrar · L2/R2 = gatillos · L3/R3 = clic de palanca · PS = sistema ·
   Share = recentrar (lo hace el teléfono) */
export const BIT = { A: 1, A_T: 2, B: 4, B_T: 8, SIS: 16, PAL: 32, PAL_T: 64, GAT: 128, GAT_T: 256, AGA_T: 512 };
export function delMando(p){
  const vacia = () => ({ g: 0, a: 0, s: [0, 0], b: 0 });
  const i = vacia(), d = vacia();
  if(!p) return { i, d, activo: false, recentrar: false, cruz: [false, false, false, false] };
  const B = (n) => p.buttons[n] ? (p.buttons[n].value ?? (p.buttons[n].pressed ? 1 : 0)) : 0, ap = (n) => B(n) > .5;
  const zm = (x) => { x = +x || 0; const a = Math.abs(x); return a < .12 ? 0 : Math.sign(x) * (a - .12) / .88; };
  i.s = [zm(p.axes[0]), -zm(p.axes[1])]; d.s = [zm(p.axes[2]), -zm(p.axes[3])];
  if(ap(0)) d.b |= BIT.A | BIT.A_T; if(ap(1)) d.b |= BIT.B | BIT.B_T;
  /* △ = B izquierda (el menú de VRChat). Options ya no: apretarlo sin querer cerraba el menú (Carlos, 12 dic) */
  if(ap(2)) i.b |= BIT.A | BIT.A_T; if(ap(3)) i.b |= BIT.B | BIT.B_T;
  if(ap(10)) i.b |= BIT.PAL; if(ap(11)) d.b |= BIT.PAL;
  if(ap(16)) d.b |= BIT.SIS;
  i.a = ap(4) ? 1 : 0; d.a = ap(5) ? 1 : 0;
  i.g = B(6); d.g = B(7);
  const activo = p.buttons.some((b, n) => n !== 8 && (b?.pressed || (b?.value || 0) > .2)) || p.axes.some((x) => Math.abs(x || 0) > .2);
  return { i, d, activo, recentrar: ap(8), cruz: [ap(12), ap(13), ap(14), ap(15)] };
}

/* la matriz de giro (columnas, como la pide WebGL) de un cuaternión */
export function matDeQ([x, y, z, w]){
  return new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w),
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w),
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]);
}
/* para la reproyección: de los ejes de tu cabeza AHORA a los de la cabeza con que la PC dibujó el cuadro */
export const giroDesde = (qCuadro, qAhora) => matDeQ(qMul(qConj(qCuadro), qAhora));
/* lo que va pasando con la cabeza, para saber cómo estaba hace `ms` */
export function historial(max = 90){
  const h = [];
  return {
    poner(t, q){ h.push([t, q]); if(h.length > max) h.shift(); },
    en(t){ if(!h.length) return null; for(let i = h.length - 1; i >= 0; i--) if(h[i][0] <= t) return h[i][1]; return h[0][1]; },
  };
}

/* ── el mensaje para la PC ── */
const r4 = (x) => Math.round(x * 1e4) / 1e4;
export function mensaje(q, o, manos){
  return { t: 'svr', c: [...o, ...q].map(r4), m: manos.map((m) => m ? { v: 1, p: m.p.flat().map(r4), d: m.d.map((x) => Math.round(x * 100) / 100), g: r4(m.g), a: r4(m.a), s: m.s.map(r4), b: m.b | 0 } : { v: 0 }) };
}
