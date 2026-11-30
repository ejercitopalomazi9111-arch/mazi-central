/* EL SISTEMA SOLAR DEL SIMULADOR (Carlos, 30 nov: «ponle un simulador de sistema solar»).
   · Las órbitas son las de verdad: elipses de Kepler con su excentricidad y su orientación (elementos medios J2000 de
     JPL), así que al abrir se ven los planetas donde están HOY. No se integra paso a paso: se resuelve la ecuación de
     Kepler en cada instante, y por eso no se acumula error aunque corran mil años.
   · «Masa del Sol» cambia el periodo con la tercera ley (T = 2π√(a³/GM)): con la misma órbita, más masa = años más cortos.
   · Los planetas son texturas reales (Solar System Scope, CC BY 4.0) puestas sobre una esfera que gira.
   Lo usan la app (fisica/app.js) y Mazi VR (vr/fisica/sistema.js). Prueba: node fisica/pruebas-solar.mjs */

export const UA = 1.495978707e11, GM_SOL = 1.32712440018e20, DIA = 86400;
/* a (UA), e, T (años), radio (km), g (m/s²), ϖ longitud del perihelio (°), L longitud media J2000 (°), giro (días, − = al revés) */
export const PLANETAS = {
  mercurio: { nombre: 'Mercurio', a: .38710, e: .20563, T: .24085, R: 2439.7, g: 3.70, w: 77.457, L: 252.251, giro: 58.65, color: '#9A948E' },
  venus:    { nombre: 'Venus',    a: .72333, e: .00677, T: .61520, R: 6051.8, g: 8.87, w: 131.602, L: 181.980, giro: -243.0, color: '#E3C58E' },
  tierra:   { nombre: 'Tierra',   a: 1.00000, e: .01671, T: 1.00002, R: 6371.0, g: 9.81, w: 102.937, L: 100.464, giro: .997, color: '#4A8BD6' },
  marte:    { nombre: 'Marte',    a: 1.52368, e: .09340, T: 1.88085, R: 3389.5, g: 3.71, w: 336.041, L: 355.447, giro: 1.026, color: '#C9623A' },
  jupiter:  { nombre: 'Júpiter',  a: 5.20260, e: .04849, T: 11.862, R: 69911, g: 24.79, w: 14.331, L: 34.396, giro: .414, color: '#D2B48C' },
  saturno:  { nombre: 'Saturno',  a: 9.55491, e: .05551, T: 29.457, R: 58232, g: 10.44, w: 93.057, L: 49.954, giro: .444, color: '#E5D3A1' },
  urano:    { nombre: 'Urano',    a: 19.2184, e: .04630, T: 84.011, R: 25362, g: 8.87, w: 173.005, L: 313.238, giro: -.718, color: '#9ED9E0' },
  neptuno:  { nombre: 'Neptuno',  a: 30.1104, e: .00899, T: 164.79, R: 24622, g: 11.15, w: 48.124, L: 304.880, giro: .671, color: '#3C66D9' },
};
export const VISTAS = [['interiores', 'Interiores'], ['todos', 'Todos'], ['real', 'Escala real']];
const RAD = Math.PI / 180, J2000 = Date.UTC(2000, 0, 1, 12);

/* días de la órbita (año del planeta) con el Sol de masa ×ms */
export const periodoDias = (p, ms = 1) => p.T * 365.25 / Math.sqrt(ms);

/* posición en el plano de la eclíptica (UA) a `dias` desde HOY: hasta hoy con el Sol real, de hoy en adelante con ×ms */
export function posicion(p, dias, { ms = 1, hoy = Date.now() } = {}){
  const d0 = (hoy - J2000) / 864e5;
  const M = ((p.L - p.w) + 360 / periodoDias(p, 1) * d0 + 360 / periodoDias(p, ms) * dias) * RAD;
  let E = M; for(let i = 0; i < 12; i++) E -= (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));     /* ecuación de Kepler */
  const xo = p.a * (Math.cos(E) - p.e), yo = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E), w = p.w * RAD;
  const x = xo * Math.cos(w) - yo * Math.sin(w), y = xo * Math.sin(w) + yo * Math.cos(w), r = Math.hypot(x, y);
  return { x, y, r, v: rapidez(p, r, ms) };
}
/* vis-viva: v = √(GM (2/r − 1/a)), en km/s */
export const rapidez = (p, r, ms = 1) => Math.sqrt(GM_SOL * ms * (2 / (r * UA) - 1 / (p.a * UA))) / 1000;

/* lo que se grafica: una vuelta completa del planeta elegido, a partir de hoy */
export function simSolar(clave, ms){
  const p = PLANETAS[clave], T = periodoDias(p, ms), puntos = [];
  for(let i = 0; i <= 360; i++){ const t = T * i / 360, q = posicion(p, t, { ms }); puntos.push({ t, r: q.r, v: q.v }); }
  const rp = p.a * (1 - p.e), ra = p.a * (1 + p.e);
  return { solar: true, clave, p, T, puntos, tFin: Infinity, rp, ra, vp: rapidez(p, rp, ms), va: rapidez(p, ra, ms), vm: Math.sqrt(GM_SOL * ms / (p.a * UA)) / 1000 };
}

/* ═══ DIBUJO ═══ */
const SPR = {}; const T_SPR = 128, CUADROS = 24;
export function cargarSprites(base){
  for(const k of [...Object.keys(PLANETAS), 'sol', 'anillo']){ const im = new Image(); im.src = `${base}${k}.webp`; SPR[k] = im; }
  return Promise.all(Object.values(SPR).map((im) => im.decode().catch(() => {})));
}
function esfera(g, k, x, y, r, giroDias, ahoraMs, color){
  const im = SPR[k];
  if(!im || !im.complete || !im.naturalWidth){ g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); return; }
  /* giro visual: una vuelta cada 3-12 s según qué tan rápido gira de verdad (a escala real sería un borrón) */
  const vueltas = ahoraMs / 1000 / (3 * Math.cbrt(Math.max(.4, Math.abs(giroDias)))) * Math.sign(giroDias || 1);
  const f = ((Math.floor(vueltas * CUADROS) % CUADROS) + CUADROS) % CUADROS;
  g.drawImage(im, f * T_SPR, 0, T_SPR, T_SPR, x - r, y - r, 2 * r, 2 * r);
}
/* la sombra: la cara que no ve al Sol */
function sombra(g, x, y, r, sx, sy){
  const a = Math.atan2(sy - y, sx - x), gr = g.createLinearGradient(x + Math.cos(a) * r, y + Math.sin(a) * r, x - Math.cos(a) * r, y - Math.sin(a) * r);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.45, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(8,2,18,.78)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r + .5, 0, 7); g.fill();
}
function anillo(g, x, y, r, delante){
  const im = SPR.anillo; if(!im || !im.complete || !im.naturalWidth) return;
  const R = r * 2.27; g.save(); g.beginPath();
  if(delante) g.rect(x - R - 2, y, 2 * R + 4, R); else g.rect(x - R - 2, y - R, 2 * R + 4, R + .5);
  g.clip(); g.translate(x, y); g.rotate(-.18); g.scale(1, .32); g.drawImage(im, -R, -R, 2 * R, 2 * R); g.restore();
}

/* marco: de UA a pantalla. «todos» comprime la distancia (raíz) para que quepan los ocho y se vean los de adentro */
/* la escala de distancias de cada vista, de 0 a 1 (la usan el 2D y la VR): «todos» con raíz para que quepan los ocho */
export function radial(vista){
  const rMax = vista === 'interiores' ? 1.72 : 30.6;
  return { rMax, f: vista === 'todos' ? (r) => Math.sqrt(r / rMax) : (r) => r / rMax };
}
export function marco(vista, W, H, abajo = 0){
  const cx = W / 2, cy = (H - abajo) / 2, R = Math.min(W, H - abajo) / 2 - 18;
  const { rMax, f: f1 } = radial(vista), f = (r) => f1(r) * R;
  const P = (x, y) => { const r = Math.hypot(x, y); if(r < 1e-9) return [cx, cy]; const k = f(r) / r; return [cx + x * k, cy - y * k]; };
  return { P, cx, cy, R, rMax, visible: (p) => p.a * (1 + p.e) <= rMax * 1.001 };
}

export function dibujarSolar(g, W, H, S, ahoraMs, C){
  const ms = S.p.solar.ms, vista = VISTAS[S.vista][0], M = marco(vista, W, H), sel = S.planeta;
  /* estrellas fijas (mismas siempre: semilla) */
  let sem = 7; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(255,255,255,.55)'; for(let i = 0; i < 90; i++){ const s = azar() < .9 ? 1 : 1.6; g.fillRect(azar() * W, azar() * H, s, s); }
  /* órbitas */
  for(const [k, p] of Object.entries(PLANETAS)){
    if(!M.visible(p)) continue; g.strokeStyle = k === sel ? 'rgba(199,125,255,.95)' : 'rgba(201,182,218,.28)'; g.lineWidth = k === sel ? 1.8 : 1; g.beginPath();
    const T = periodoDias(p, ms); for(let i = 0; i <= 120; i++){ const q = posicion(p, S.t + T * i / 120, { ms }); const [x, y] = M.P(q.x, q.y); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  /* segunda ley: el área que barre el elegido en 1/16 de su año */
  const ps = PLANETAS[sel];
  if(M.visible(ps)){
    const T = periodoDias(ps, ms), dt = T / 16; g.fillStyle = 'rgba(172,39,255,.22)'; g.beginPath(); g.moveTo(M.cx, M.cy);
    for(let i = 0; i <= 24; i++){ const q = posicion(ps, S.t - dt + dt * i / 24, { ms }); const [x, y] = M.P(q.x, q.y); g.lineTo(x, y); } g.closePath(); g.fill();
  }
  /* el Sol: su tamaño tampoco es a escala */
  const rs = vista === 'interiores' ? 15 : vista === 'todos' ? 11 : 9, halo = g.createRadialGradient(M.cx, M.cy, rs * .6, M.cx, M.cy, rs * 2.6);
  halo.addColorStop(0, 'rgba(255,190,80,.45)'); halo.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = halo; g.beginPath(); g.arc(M.cx, M.cy, rs * 2.6, 0, 7); g.fill();
  esfera(g, 'sol', M.cx, M.cy, rs, 25, ahoraMs, '#FFB040');
  /* planetas (tamaños exagerados, a la raíz cúbica del real, para que se vean) */
  const base = vista === 'interiores' ? 11 : W < 500 ? 5.2 : 6.5, donde = {};
  for(const [k, p] of Object.entries(PLANETAS)){
    if(!M.visible(p)) continue;
    const q = posicion(p, S.t, { ms }), [x, y] = M.P(q.x, q.y), r = Math.max(4, base * Math.cbrt(p.R / 6371) * (k === sel ? 1.25 : 1));
    donde[k] = [x, y, r];
    if(k === 'saturno') anillo(g, x, y, r, false);
    esfera(g, k, x, y, r, p.giro, ahoraMs, p.color); sombra(g, x, y, r, M.cx, M.cy);
    if(k === 'saturno') anillo(g, x, y, r, true);
    if(k === sel){ g.strokeStyle = C.lila; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); }
    g.fillStyle = k === sel ? C.texto : C.suave; g.font = `${k === sel ? 700 : 600} ${k === sel ? 13 : 11}px system-ui,-apple-system,sans-serif`; g.textAlign = 'center';
    if(k === sel || vista === 'interiores' || p.a > 3) g.fillText(p.nombre, x, y - r - (k === sel ? 9 : 5));
  }
  return donde;
}
