/* PUENTE · VRChat VR · las manos con el MISMO rastreo de Mazi VR (Carlos, 12 dic: «no hiciste bien el seguimiento de manos;
   el de Mazi VR está bien hecho»). Copia de `vr/manos.js` sin la pantalla:
     · se quedan TUS dos manos (las más grandes y las que entran por abajo), sin duplicados cuando se juntan;
     · cada mano conserva su ranura por cómo se movió (no por lo que diga MediaPipe en cada cuadro) y su lado
       izquierda/derecha sólo cambia si se repite 8 lecturas (`vr/manos-estables.js`), así ya no se cruzan;
     · dedos inventados y palma volteada de golpe se sostienen (manos-estables);
     · filtro «un euro» con freno a los brincos de un solo dedo, igual que Mazi VR;
     · la distancia: la mano en metros de MediaPipe contra lo que mide en la imagen, suavizada; topada a 15 cm – 1.2 m;
     · perdida un instante (≤ 0.35 s), se sostiene donde iba.
   Sale, por mano, cuatro puntos en los ejes de la cámara (x derecha, y arriba, −z al frente) y los 21 en metros para los dedos. */
import { crearEstable } from '../vr/manos-estables.js';
import { tamano } from '../vr/gestos.js';

const UE = { minCorte: 1.4, beta: 9, dCorte: 1 };
const alfa = (corte, dt) => { const r = 2 * Math.PI * corte * dt; return r / (r + 1); };
/* el mismo que `aEspacio` de vr/mano3d.js, sin THREE */
export const aEspacio = (p, dist, tx, ty) => [(p.x * 2 - 1) * tx * dist, -(p.y * 2 - 1) * ty * dist, -dist - p.z * 2 * tx * dist];

function filtrar(m, L, ahora){
  const f = m.filtro, dt = f ? Math.max(1 / 120, (ahora - f.t) / 1000) : 1 / 30;
  if(!f){ m.filtro = { t: ahora, p: L.map((q) => ({ x: q.x, y: q.y, z: q.z, dx: 0, dy: 0, dz: 0 })) }; return L.map((q) => ({ ...q })); }
  const escala = Math.hypot(L[9].x - L[0].x, L[9].y - L[0].y) || .1, mw = Math.hypot(L[0].x - f.p[0].x, L[0].y - f.p[0].y);
  const out = L.map((q, i) => {
    const P = f.p[i]; let x = q.x, y = q.y, z = q.z;
    const salto = Math.hypot(x - P.x, y - P.y) - mw;
    if(i > 4 && salto > escala * .35 && (P.frenos || 0) < 2){ P.frenos = (P.frenos || 0) + 1; x = P.x + (x - P.x) * .25; y = P.y + (y - P.y) * .25; z = P.z + (z - P.z) * .25; }
    else if(salto <= escala * .35) P.frenos = 0;
    else { P.frenos = 0; P.x = x; P.y = y; P.z = z; P.dx = P.dy = P.dz = 0; }
    const ad = alfa(UE.dCorte, dt);
    P.dx += ad * ((x - P.x) / dt - P.dx); P.dy += ad * ((y - P.y) / dt - P.dy); P.dz += ad * ((z - P.z) / dt - P.dz);
    const vel = Math.hypot(P.dx, P.dy), a = alfa(UE.minCorte + UE.beta * vel, dt);
    P.x += a * (x - P.x); P.y += a * (y - P.y); P.z += a * (z - P.z);
    return { x: P.x, y: P.y, z: P.z };
  });
  f.t = ahora; return out;
}
function filtrarW(m, W){
  if(!W) return W;
  if(!m.fW){ m.fW = W.map((q) => ({ x: q.x, y: q.y, z: q.z })); return m.fW.map((q) => ({ ...q })); }
  m.fW.forEach((P, i) => { P.x += (W[i].x - P.x) * .6; P.y += (W[i].y - P.y) * .6; P.z += (W[i].z - P.z) * .6; });
  return m.fW.map((q) => ({ ...q }));
}
const caja = (L) => { let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for(const p of L){ x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return [x0, y0, x1, y1]; };
const traslape = (a, b) => { const [ax0, ay0, ax1, ay1] = caja(a), [bx0, by0, bx1, by1] = caja(b);
  const i = Math.max(0, Math.min(ax1, bx1) - Math.max(ax0, bx0)) * Math.max(0, Math.min(ay1, by1) - Math.max(ay0, by0));
  const chica = Math.min((ax1 - ax0) * (ay1 - ay0), (bx1 - bx0) * (by1 - by0)) || 1e-6; return i / chica; };

export function crearSeguidor(){
  const nueva = () => ({ estable: crearEstable(), filtro: null, fW: null, ult: null, etiqueta: '', distSuave: 0, vistaEn: 0, info: null });
  const manos = [nueva(), nueva()];
  /** r: lo que dio MediaPipe; tx, ty: tangentes de la mitad del campo de la cámara; giro: 0/90/180/270 (la foto de lado).
      Regresa { i, d }: por lado, { cam: 4 puntos en ejes de cámara, W: 21 en metros } o null si no está */
  function paso(r, { tx, ty, ahora, giro = 0 }){
    const g = ((giro % 360) + 360) % 360, c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180);
    const gL = (p) => g ? { x: .5 + (p.x - .5) * c - (p.y - .5) * s, y: .5 + (p.x - .5) * s + (p.y - .5) * c, z: p.z } : p;
    const gW = (p) => g ? { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z } : p;
    const asp = tx / ty, hd = r.handedness || r.handednesses || [];
    const cand = (r.landmarks || []).map((l, i) => { const L = l.map(gL), W = r.worldLandmarks?.[i]?.map(gW);
      return { L, W, s: tamano(L, asp), wx: L[0].x, wy: L[0].y, etiqueta: hd[i]?.[0]?.categoryName || '', seguro: hd[i]?.[0]?.score ?? 0 }; });
    cand.forEach((k) => { k.nota = k.s * 4 + k.wy * .8; });
    const unicas = [];
    for(const k of cand.sort((a, b) => b.nota - a.nota))
      if(!unicas.some((u) => (Math.hypot(u.wx - k.wx, u.wy - k.wy) < .035 && Math.hypot(u.L[9].x - k.L[9].x, u.L[9].y - k.L[9].y) < .035) || (traslape(u.L, k.L) > .35 && (u.etiqueta === k.etiqueta || Math.min(u.seguro, k.seguro) < .8)))) unicas.push(k);
    const mias = unicas.slice(0, 2), asign = [null, null];
    const costo = (k, j) => { const m = manos[j]; if(!m.ult) return .5;
      /* la etiqueta de MediaPipe sólo desempata (.15): en Mazi VR pesaba .6 y un solo cuadro con los dos lados al revés
       cruzaba las manos aunque ninguna se hubiera movido (lo cazó puente/pruebas-manos-vr.mjs) */
      return Math.hypot(k.wx - m.ult.x, k.wy - m.ult.y) + (m.etiqueta && k.etiqueta && k.seguro > .7 && m.etiqueta !== k.etiqueta ? .15 : 0); };
    if(mias.length === 1) asign[costo(mias[0], 0) <= costo(mias[0], 1) ? 0 : 1] = mias[0];
    else if(mias.length === 2){ const [a, b] = mias; if(costo(a, 0) + costo(b, 1) <= costo(a, 1) + costo(b, 0)){ asign[0] = a; asign[1] = b; } else { asign[0] = b; asign[1] = a; } }
    const out = { i: null, d: null };
    manos.forEach((m, j) => {
      const k = asign[j];
      if(!k && m.info && ahora - m.vistaEn < 350){ out[m.info.lado] ??= m.info; return; }
      if(!k){ Object.assign(m, nueva()); return; }
      m.vistaEn = ahora;
      const E = m.estable.paso(k.L, k.W, k.etiqueta, k.seguro);
      const L = filtrar(m, E.L, ahora); m.ult = { x: k.wx, y: k.wy }; const W = filtrarW(m, E.W); if(E.lado) m.etiqueta = E.lado;
      let dist = .085 / (tamano(L, asp) * 2 * tx);
      if(W){ let num = 0, den = 0; for(let i = 1; i < 21; i++){ num += Math.hypot(W[i].x - W[0].x, W[i].y - W[0].y); den += Math.hypot(2 * tx * (L[i].x - L[0].x), 2 * ty * (L[i].y - L[0].y)); }
        if(den > 1e-6 && num > 1e-4){ const dW = num / den; m.distSuave = m.distSuave ? m.distSuave + (dW - m.distSuave) * .35 : dW; dist = m.distSuave; } }
      dist = Math.min(1.2, Math.max(.15, dist));
      /* con la cámara de atrás, el «Right» de MediaPipe es tu mano IZQUIERDA (igual que en Mazi VR) */
      const lado = (m.etiqueta || k.etiqueta) === 'Right' ? 'i' : 'd';
      m.info = { lado, cam: [0, 5, 9, 17].map((i) => aEspacio(L[i], dist, tx, ty)), W, dist };
      out[lado] ??= m.info;
    });
    return out;
  }
  return { paso, manos };
}
