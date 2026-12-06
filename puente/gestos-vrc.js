/* PUENTE · de los 21 puntos de una mano (MediaPipe) a los 8 gestos de VRChat en escritorio.
   VRChat los dispara con Shift + F1…F8 (Shift izquierdo = mano izquierda, Shift derecho = mano derecha):
     1 Neutral · 2 Puño · 3 Mano abierta · 4 Apuntar · 5 Victoria · 6 Rock · 7 Pistola · 8 Pulgar arriba
   Se mide en 3D cuando MediaPipe da las marcas en metros (W): en la foto plana un dedo que apunta al frente se ve
   corto (escorzo) y se leía doblado (lección de Mazi VR, 26 nov). Aparte del rastreo para probarlo sin cámara. */
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

export const NOMBRES = ['', 'Neutral', 'Puño', 'Abierta', 'Apuntar', 'Victoria', 'Rock', 'Pistola', 'Pulgar'];

/* qué dedos están estirados: [pulgar, índice, medio, anular, meñique] */
export function dedos(l, W = null){
  const P = W || l, d = W ? d3 : d2;
  const s = d(P[0], P[9]) || 1e-6;                          /* tamaño de la mano: muñeca → nudillo del medio */
  const largo = (punta, nudillo) => d(P[punta], P[0]) > d(P[nudillo], P[0]) + .55 * s;
  /* el pulgar no se mide contra la muñeca (siempre queda cerca): está fuera si su punta se aleja del nudillo del índice
     y del meñique más que su propia articulación */
  const pulgar = d(P[4], P[5]) > .5 * s && d(P[4], P[17]) > d(P[3], P[17]) * 1.02;
  return [pulgar, largo(8, 5), largo(12, 9), largo(16, 13), largo(20, 17)];
}

export function gesto(l, W = null){
  const [p, i, m, a, n] = dedos(l, W);
  const cuantos = [i, m, a, n].filter(Boolean).length;
  if(cuantos >= 4) return 3;                                 /* mano abierta */
  if(cuantos === 0) return p ? 8 : 2;                        /* pulgar arriba o puño */
  if(i && !m && !a && !n) return p ? 7 : 4;                  /* pistola o apuntar */
  if(i && m && !a && !n) return 5;                           /* victoria */
  if(i && n && !m && !a) return 6;                           /* rock */
  return 1;                                                  /* lo demás: neutral */
}

/* que un gesto cuente hasta que se sostiene: así un dedo que tiembla no manda veinte teclas por segundo */
export function estabilizador(cuadros = 3){
  let ultimo = 0, visto = 0, veces = 0;
  return function(g){
    if(g === visto) veces++; else { visto = g; veces = 1; }
    if(veces >= cuadros && g !== ultimo){ ultimo = g; return g; }
    return 0;
  };
}

/* MediaPipe nombra la mano como si la imagen fuera un espejo (cámara de frente). La de atrás NO es espejo: se voltea. */
export function lado(etiqueta, camaraTrasera = true){
  const izq = /left/i.test(etiqueta || '');
  return (camaraTrasera ? !izq : izq) ? 'i' : 'd';
}
