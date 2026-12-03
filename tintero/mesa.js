/* ══ LA MESA ══════════════════════════════════════════════════════════════════════════════════════
   Tus apuntes como foto: la hoja sobre una mesa de verdad (madera, mármol, tela o concreto; texturas CC0 en
   mesa/CREDITOS.md), en perspectiva, con su sombra y su luz. Cuatro maneras de enseñarlos:
     hoja    · la hoja que estás viendo, sola
     abierto · el cuaderno abierto en dos hojas seguidas, con el lomo y el canto de las hojas de abajo
     pila    · las hojas encimadas un poco chuecas, la tuya hasta arriba
     todas   · el cuaderno completo, todas las hojas de frente
   Todo se pinta en un <canvas>: la misma función sirve para verlo y para guardar la foto.
   La perspectiva es exacta para una hoja inclinada hacia atrás (rotación en X con cámara a distancia D): cada renglón
   de la foto es un renglón de la hoja, más chico entre más lejos; se pinta renglón por renglón con drawImage. */

export const SUPERFICIES = { madera: 'Madera', marmol: 'Mármol', tela: 'Tela', concreto: 'Concreto' };
export const MODOS = { hoja: 'Hoja', abierto: 'Abierto', pila: 'Pila', todas: 'Todas' };

const texturas = new Map();
/** Carga la textura de una superficie (una vez). */
export function textura(nombre, base = 'mesa/') {
  if (!texturas.has(nombre)) texturas.set(nombre, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = base + nombre + '.jpg'; }));
  return texturas.get(nombre);
}

/* azar repetible: la misma pila sale igual cada vez */
function azar(s) { let x = s >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

function fondo(ctx, W, H, tex) {
  if (tex) {
    const k = Math.max(W, H) / 900;               // que la veta se vea de su tamaño, no microscópica en la foto grande
    const pat = ctx.createPattern(tex, 'repeat'); pat.setTransform?.(new DOMMatrix().scale(k * 1.4));
    ctx.fillStyle = pat;
  } else ctx.fillStyle = '#d9d4cb';
  ctx.fillRect(0, 0, W, H);
  /* luz de lámpara: más claro arriba a la izquierda, las orillas se apagan */
  let g = ctx.createRadialGradient(W * .38, H * .3, 0, W * .5, H * .5, Math.hypot(W, H) * .62);
  g.addColorStop(0, 'rgba(255,248,230,.16)'); g.addColorStop(.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

/** Las 4 esquinas de una hoja de w×h inclinada `ang` (rad) hacia atrás, vista con la cámara a distancia D, centrada en 0,0. */
function proyecta(w, h, ang, D) {
  const s = Math.sin(ang), c = Math.cos(ang), P = (u, v) => { const z = -v * s, k = D / (D + z); return [u * k, v * c * k]; };
  return [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)];
}
const camino = (ctx, q) => { ctx.beginPath(); ctx.moveTo(...q[0]); for (let i = 1; i < 4; i++) ctx.lineTo(...q[i]); ctx.closePath(); };

/** Pinta `src` como una hoja de ancho w (px de la foto) en cx,cy, inclinada `ang` hacia atrás y girada `giro` sobre la mesa. */
function plano(ctx, src, cx, cy, w, ang, giro, sombra, alzada = 1) {
  const h = w * src.height / src.width, D = Math.max(w, h) * 2.4, q = proyecta(w, h, ang, D);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(giro);
  if (sombra) {
    /* sombra de contacto (pegadita y oscura) y sombra suave (la de la lámpara, hacia abajo a la derecha) */
    ctx.save(); camino(ctx, q); ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(20,12,4,.45)'; ctx.shadowBlur = w * .05 * alzada; ctx.shadowOffsetX = w * .018 * alzada; ctx.shadowOffsetY = w * .03 * alzada; ctx.fill();
    ctx.shadowColor = 'rgba(20,12,4,.5)'; ctx.shadowBlur = w * .008; ctx.shadowOffsetX = w * .002; ctx.shadowOffsetY = w * .004; ctx.fill();
    ctx.restore();
  }
  /* renglón por renglón: y en la foto → v en la hoja (invirtiendo la proyección) */
  const s = Math.sin(ang), c = Math.cos(ang), y0 = Math.floor(q[0][1]), y1 = Math.ceil(q[3][1]);
  ctx.imageSmoothingQuality = 'high';
  for (let y = y0; y < y1; y++) {
    const ym = y + .5, v = ym * D / (c * D + ym * s), k = D / (D - v * s);
    if (v < -h / 2 || v > h / 2) continue;
    const sy = (v + h / 2) / h * src.height, paso = Math.max(1, src.height / h / (c * k));
    ctx.drawImage(src, 0, Math.min(src.height - paso, Math.max(0, sy - paso / 2)), src.width, paso, -w * k / 2, y, w * k, 1.02);
  }
  if (sombra) {
    /* la luz sobre el papel: un poquito más clara arriba a la izquierda y más apagada abajo a la derecha */
    ctx.save(); camino(ctx, q); ctx.clip();
    const g = ctx.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
    g.addColorStop(0, 'rgba(255,250,235,.10)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,20,10,.14)');
    ctx.fillStyle = g; ctx.fillRect(-w, -h, 2 * w, 2 * h); ctx.restore();
  }
  ctx.restore();
}

/** Dos hojas juntas como cuaderno abierto: el lomo con su sombra y el canto de las hojas de abajo. */
function abierto(izq, der) {
  const w = Math.max(izq?.width || 0, der?.width || 0), h = Math.max(izq?.height || 0, der?.height || 0), canto = Math.round(w * .012);
  const c = document.createElement('canvas'); c.width = 2 * w + 2 * canto; c.height = h + canto; const x = c.getContext('2d');
  /* canto: las hojas de abajo asoman por las orillas, en escalones */
  for (let k = 3; k >= 1; k--) { const o = canto * k / 3; x.fillStyle = k % 2 ? '#e9e4da' : '#f6f2ea'; x.fillRect(canto - o, o, 2 * w + 2 * o, h); }
  if (izq) x.drawImage(izq, canto, 0, w, h); else { x.fillStyle = '#fbf9f4'; x.fillRect(canto, 0, w, h); }
  if (der) x.drawImage(der, canto + w, 0, w, h); else { x.fillStyle = '#fbf9f4'; x.fillRect(canto + w, 0, w, h); }
  /* el lomo: el papel se hunde y se oscurece hacia el centro */
  const m = canto + w, g = x.createLinearGradient(m - w * .16, 0, m + w * .16, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.42, 'rgba(40,28,15,.16)'); g.addColorStop(.5, 'rgba(40,28,15,.38)'); g.addColorStop(.58, 'rgba(40,28,15,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(m - w * .16, 0, w * .32, h);
  /* brillo de la curva de cada lado del lomo */
  const b = x.createLinearGradient(m - w * .3, 0, m - w * .1, 0); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(1, 'rgba(255,255,255,.12)');
  x.fillStyle = b; x.fillRect(m - w * .3, 0, w * .2, h);
  return c;
}

/**
 * Pinta la mesa en ctx (W×H).
 * hojas: lienzos de cada hoja ya pintada (los que no hagan falta pueden ser null) · actual: índice de la hoja que ves
 * o: { modo, superficie (Image), sombra, angulo (grados, 0 = de frente) }
 */
export function pintarMesa(ctx, W, H, hojas, actual, o = {}) {
  const modo = o.modo || 'hoja', sombra = o.sombra !== false, ang = (o.angulo ?? 24) * Math.PI / 180, r = azar(97 + hojas.length);
  ctx.save(); fondo(ctx, W, H, o.superficie);
  const src = hojas[actual] || hojas.find(Boolean);
  if (!src) { ctx.restore(); return; }
  const cabe = (aspecto, marco) => Math.min(W * marco, H * marco / aspecto * (1 - Math.sin(ang) * .25));
  if (modo === 'hoja') {
    plano(ctx, src, W * .5, H * .5, cabe(src.height / src.width, .78), ang, -.045, sombra);
  } else if (modo === 'abierto') {
    const i = actual % 2 === 0 ? actual : actual - 1, lib = abierto(hojas[i], hojas[i + 1]);
    plano(ctx, lib, W * .5, H * .5, cabe(lib.height / lib.width, .94), ang, -.03, sombra, .7);
  } else if (modo === 'pila') {
    const orden = hojas.map((_, k) => k).filter((k) => k !== actual && hojas[k]).slice(-4).concat(hojas[actual] ? [actual] : []);
    const w = cabe(src.height / src.width, .7);
    orden.forEach((k, n) => {
      const arriba = n === orden.length - 1, dx = arriba ? 0 : (r() - .5) * w * .14, dy = arriba ? 0 : (r() - .5) * w * .1, g = arriba ? -.035 : (r() - .5) * .3;
      plano(ctx, hojas[k], W * .5 + dx, H * .5 + dy, w, ang, g, sombra, arriba ? 1 : .5);
    });
  } else {
    /* todas: rejilla de frente con el mejor tamaño que quepa */
    const n = hojas.filter(Boolean).length, asp = src.height / src.width; let mejor = { w: 0 };
    for (let cols = 1; cols <= n; cols++) {
      const filas = Math.ceil(n / cols), w = Math.min((W * .92) / (cols * 1.08), (H * .92) / (filas * asp * 1.08) );
      if (w > mejor.w) mejor = { w, cols, filas };
    }
    const { w, cols, filas } = mejor, h = w * asp, gx = w * .08, x0 = (W - cols * w - (cols - 1) * gx) / 2, y0 = (H - filas * h - (filas - 1) * gx) / 2;
    hojas.filter(Boolean).forEach((c, k) => plano(ctx, c, x0 + (k % cols) * (w + gx) + w / 2, y0 + Math.floor(k / cols) * (h + gx) + h / 2, w, 0, (r() - .5) * .02, sombra, .45));
  }
  ctx.restore();
}
