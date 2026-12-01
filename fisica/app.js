/* SIMULADOR DE FÍSICA PARA TELÉFONO Y COMPUTADORA. Los 11 temas con EL MISMO MOTOR de Mazi VR (../vr/fisica/motor.js y
   solar.js, probados en vr/pruebas-fisica.mjs y fisica/pruebas-solar.mjs): aquí sólo cambia la pantalla.

   1 dic (Carlos): «que sea una sola pantalla, sin tener que cambiar entre rapidez, altura, etc. Donde te muestre todas las
   estadísticas al mismo tiempo. Las gráficas. Y que yo pueda seleccionar cuál se queda y cuál se va… también para poder
   revisar dos objetos y ver cuál baja más rápido… comparar. A todo ponle aceleración. Aumenta la cantidad de datos».
   · Todo a la vez: escena, medidas EN VIVO (tiles), todas las gráficas y los resultados. Cada gráfica se quita y se pone.
   · Aceleración en todos los temas: en las medidas, en su gráfica y como flecha verde en la escena.
   · Comparar: un objeto B con sus propios ajustes corre junto al A con el mismo reloj; las gráficas los enciman
     (A línea llena, B punteada), las medidas salen en dos columnas y los resultados dicen quién gana.
   · Deslizar el dedo sobre una gráfica lleva todo a ese instante (para leer los números con calma).
   · Los controles y las tarjetas se crean UNA vez y sólo se muestran, ocultan o reescriben (regla 13: cero parpadeo). */
import { PLANETAS, VISTAS, UA, GM_SOL, periodoDias, posicion, simSolar, dibujarSolar, cargarSprites, marco } from '../vr/fisica/solar.js';
import { resumen, trayectoria, simular, enInstante, enTiempo, circular, plano, pendulo, resorte, choque, vTerminal, OBJETOS, LUGARES } from '../vr/fisica/motor.js';
import { crearEscena3D } from './escena3d.js';
import { simCohete, armado, MOTORES, TANQUES } from './cohete.js';
import * as SON from './sonido.js';

const RAD = Math.PI / 180;
/* la paleta crema, blanco y naranja (1 dic); los colores de datos tienen contraste 5:1 o más sobre blanco */
const C = { fondo: '#FFF7EC', linea: '#E6CBA8', suave: '#6B4A2E', texto: '#2A1608', naranja: '#E8590C', azul: '#1D4ED8', verde: '#15803D', rojo: '#B91C1C', lila: '#7C3AED', morado: '#7C3AED', amarillo: '#A16207' };
const LADO_COL = { A: C.naranja, B: C.azul };
const COLORES = ['#E8590C', '#1D4ED8', '#15803D', '#B91C1C', '#7C3AED'];
const $ = (s) => document.querySelector(s);
const AIRES = [[0, 'Sin aire'], [1, 'Normal'], [5, 'Espeso'], [25, 'Muy espeso']];
const TIROS = ['parabolico', 'vertical', 'caida'];
/* LOS OBJETOS (Carlos, 1 dic: «camiones, coches, personas, algunos animales»). Los primeros cinco son los del motor (los
   comparte con Mazi VR); los demás sólo viven aquí. m: masa (kg) · d: diámetro que da el área que le pega al aire (m)
   · cd: qué tan «aerodinámico» · e: cuánto rebota. Valores típicos medidos, redondeados. */
const OBJ = { balon: OBJETOS.balon, basquet: { nombre: 'Básquet', m: .62, d: .24, cd: .47, e: .82, color: '#E8772E' }, beisbol: OBJETOS.beisbol, americano: OBJETOS.americano, manzana: OBJETOS.manzana, piedra: OBJETOS.piedra,
  persona: { nombre: 'Persona', m: 70, d: .94, cd: 1, e: .05, color: '#C77DFF' }, perro: { nombre: 'Perro', m: 25, d: .44, cd: 1, e: .1, color: '#D8A86A' }, gato: { nombre: 'Gato', m: 4, d: .25, cd: 1, e: .15, color: '#F4EEF2' },
  vaca: { nombre: 'Vaca', m: 600, d: 1.38, cd: 1, e: .05, color: '#FFFFFF' }, coche: { nombre: 'Coche', m: 1200, d: 1.67, cd: .32, e: .1, color: '#FF5A6E' }, camion: { nombre: 'Camión', m: 8000, d: 3.19, cd: .7, e: .05, color: '#5BC0EB' } };
/* cada tema arranca con su objeto (y cada lado recuerda el que le pusiste en cada tema) */
const DEF_OBJ = { parabolico: 'balon', vertical: 'basquet', caida: 'balon', mrua: 'coche', mru: 'persona', circular: 'balon', plano: 'persona', pendulo: 'persona', resorte: 'piedra', choque: 'balon' };
const CHOQUE_DT = .06;   /* el choque dura 6 centésimas (lo típico de dos pelotas): con eso sale su aceleración y su fuerza media */

/* números con decimales fijos según el tamaño: no bailan de ancho mientras corren */
function fmt(n, dec){
  if(n == null || Number.isNaN(n)) return '—'; if(!Number.isFinite(n)) return n > 0 ? 'sin límite' : '−∞';
  const a = Math.abs(n), d = dec ?? (a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 1 : a >= .1 || a === 0 ? 2 : 3);
  /* los números enormes (la energía de un camión, la altura del cohete en la Luna) no rompen la tarjeta: «3.60 M», «452 mil» */
  if(dec == null && a >= 1e6) return (n < 0 ? '−' : '') + (a >= 1e9 ? (a / 1e9).toFixed(2) + ' mil M' : (a / 1e6).toFixed(a >= 1e8 ? 0 : 2) + ' M');
  if(dec == null && a >= 1e4) return (n < 0 ? '−' : '') + (a / 1e3).toFixed(a >= 1e5 ? 0 : 1) + ' mil';
  let s = a >= 10000 ? Math.round(a).toLocaleString('es-MX') : a.toFixed(d);
  if(/^0\.?0*$/.test(s)) return '0' + (d ? '.' + '0'.repeat(d) : '');
  return (n < 0 ? '−' : '') + s;
}
const fmtR = (n) => Number.isInteger(n) && Math.abs(n) < 1e4 ? (n < 0 ? '−' : '') + Math.abs(n) : fmt(n);
const f2 = (n) => Math.abs(n) >= 1e4 ? fmt(n) : (Math.abs(n) >= 100 ? n.toFixed(0) : Math.abs(n) >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1').replace('-', '−');

/* ═══ LOS TEMAS ═══ params: [clave, nombre, mín, máx, paso, unidad, valor, común a A y B] */
const TEMAS = {
  parabolico: { nombre: 'Tiro parabólico', params: [['v0', 'Velocidad', 1, 30, 1, 'm/s', 15], ['angulo', 'Ángulo', 5, 85, 5, '°', 45], ['h', 'Altura', 0, 20, 1, 'm', 0]] },
  vertical: { nombre: 'Tiro vertical', params: [['v0', 'Velocidad', 1, 30, 1, 'm/s', 15], ['h', 'Altura', 0, 20, 1, 'm', 0]] },
  caida: { nombre: 'Caída libre', params: [['h', 'Altura', 1, 60, 1, 'm', 20]] },
  mrua: { nombre: 'MRUA', params: [['v0', 'Velocidad inicial', 0, 20, 1, 'm/s', 2], ['a', 'Aceleración', -5, 5, .5, 'm/s²', 1.5]], linea: true, objeto: true },
  mru: { nombre: 'MRU', params: [['v', 'Velocidad', .5, 10, .5, 'm/s', 3]], linea: true, objeto: true },
  circular: { nombre: 'Circular (MCU)', params: [['r', 'Radio', .5, 5, .5, 'm', 2], ['T', 'Periodo', 1, 10, .5, 's', 4]], objeto: true, periodico: true },
  plano: { nombre: 'Plano inclinado', params: [['ang', 'Ángulo', 0, 60, 5, '°', 30], ['mu', 'Fricción μ', 0, 1, .05, '', .2], ['F', 'Empuje', 0, 50, 5, 'N', 0]], lugar: true, objeto: true, aparte: true },
  pendulo: { nombre: 'Péndulo y energía', params: [['L', 'Largo', .5, 5, .5, 'm', 2], ['th0', 'Ángulo', 5, 80, 5, '°', 30]], lugar: true, objeto: true, periodico: true, aparte: true },
  resorte: { nombre: 'Resorte (Hooke)', params: [['k', 'Constante k', 5, 200, 5, 'N/m', 40], ['x0', 'Estirado', .1, 1, .1, 'm', .4]], objeto: true, periodico: true, aparte: true },
  choque: { nombre: 'Choques', params: [['v1', 'Velocidad 1', 0, 10, 1, 'm/s', 3], ['m2', 'Masa del 2', .1, 5, .1, 'kg', 1], ['v2', 'Velocidad 2', -5, 5, 1, 'm/s', 0]], objeto: true, rebote: 'Al chocar', aparte: true },
  cohete: { nombre: 'Cohete', params: [['n', 'Tanques', 1, 4, 1, '', 1], ['inc', 'Inclinación', 0, 30, 1, '°', 4], ['viento', 'Viento estable', 0, 30, 1, 'm/s', 3], ['vel', 'Velocidad del tiempo', 1, 20, 1, '×', 5, true]], lugar: true, cohete: true },
  solar: { nombre: 'Sistema solar', params: [['vel', 'Velocidad del tiempo', 1, 365, 1, 'días/s', 20, true], ['ms', 'Masa del Sol', .5, 3, .1, '×', 1, true]], solar: true },
};
for(const k of TIROS) Object.assign(TEMAS[k], { tiro: true, lugar: true, objeto: true, aire: true, rebote: 'Al caer' });
const LISTA = Object.keys(TEMAS);

/* ═══ EL ESTADO ═══ cada lado (A y B) trae sus propios ajustes; el reloj, la vista y «lento» son de los dos */
function hacerLado(o){ o.objs ??= { ...DEF_OBJ }; Object.defineProperty(o, 'objeto', { get(){ return this.objs[S.modo] ?? 'balon'; }, set(v){ this.objs[S.modo] = v; }, configurable: true, enumerable: false }); return o; }
const nuevoLado = () => hacerLado({ p: Object.fromEntries(LISTA.map((m) => [m, Object.fromEntries(TEMAS[m].params.map((q) => [q[0], q[6]]))])), lugar: 'tierra', aire: 1, rebote: true, planeta: 'tierra', cohete: { motor: 'chispa', tanque: 'chico', aletas: true, paracaidas: true } });
const S = { modo: '', comparar: false, lado: 'A', X: { A: nuevoLado(), B: nuevoLado() }, sim: {}, vista: 0, vel: 1, t: 0, adivina: null, racha: 0, corriendo: false, rastros: [], ver: {} };
try { Object.assign(S.ver, JSON.parse(localStorage.getItem('fisica-ver') || '{}')); } catch {}
const lados = () => S.comparar ? ['A', 'B'] : ['A'];
const conf = (l = S.lado) => S.X[l];
const P = (l, m = S.modo) => { const p = S.X[l].p[m]; if(m !== 'solar') return p; return { ...p, vel: S.X.A.p.solar.vel, ms: S.X.A.p.solar.ms }; };
const ctxDe = (L) => { const lu = LUGARES[L.lugar], o = OBJ[L.objeto]; return { g: lu.g, rho: lu.rho * AIRES[L.aire][0], objeto: o, m: o.m, rebote: L.rebote }; };
function nombreLado(l){
  const L = S.X[l], m = S.modo;
  if(m === 'solar') return PLANETAS[L.planeta].nombre;
  if(m === 'choque') return S.X[l].rebote ? 'Rebotan' : 'Se pegan';
  if(m === 'cohete'){ const c = L.cohete, n = L.p.cohete.n; return `${MOTORES[c.motor].nombre} · ${n} ${n === 1 ? 'tanque' : 'tanques'}`; }
  return OBJ[L.objeto].nombre + (S.comparar && TEMAS[m].lugar && S.X.A.lugar !== S.X.B.lugar ? ` (${LUGARES[L.lugar].nombre})` : '');
}

/* ═══ LAS CUENTAS (todas del motor) ═══ dur: cuánto debe durar la ventana (para que A y B corran el mismo tiempo) */
function calcular(l, dur){
  const m = S.modo, L = S.X[l], p = P(l), c = ctxDe(L);
  if(m === 'solar'){ const s = simSolar(L.planeta, p.ms); return { ...s, tFin: s.T }; }
  if(m === 'cohete'){ const lu = LUGARES[L.lugar], cfg = { ...L.cohete, tanques: p.n, inclinacion: p.inc, viento: p.viento }, s = simCohete(cfg, { g: lu.g, rho: lu.rho }, L.lugar); return { ...s, cfg, c: { m: s.A.m0, g: lu.g } }; }
  if(TEMAS[m].tiro){
    const r = simular(m, { ...p, g: c.g, rho: c.rho, objeto: c.objeto, rebote: c.rebote });
    const sinAire = c.rho > 0 ? simular(m, { ...p, g: c.g, rho: 0, objeto: c.objeto, rebote: false }) : null;
    return { ...r, tFin: r.puntos.at(-1).t, sinAire, resumen: resumen(m, { ...p, g: c.g }), c };
  }
  if(m === 'mru' || m === 'mrua'){
    const res = resumen(m, p), tFin = dur ?? (m === 'mrua' && res.tAlto ? Math.min(8, res.tAlto + 1) : 5);
    return { puntos: trayectoria(m, p, 400, tFin).map((q) => ({ ...q, v: q.vx })), tFin, resumen: res, c };
  }
  if(m === 'circular'){ const s = circular({ r: p.r, T: p.T, vueltas: dur ? dur / p.T : 2 }); return { ...s, tFin: s.tVuelo, r: p.r, c }; }
  if(m === 'plano'){ const Lr = 5, s = plano({ angulo: p.ang, mu: p.mu, m: c.m, F: p.F, L: Lr, g: c.g }); return { ...s, L: Lr, th: p.ang * RAD, F_: p.F, tFin: s.tVuelo, c }; }
  if(m === 'pendulo'){ const T0 = 2 * Math.PI * Math.sqrt(p.L / c.g), s = pendulo({ L: p.L, angulo: p.th0, m: c.m, g: c.g, oscilaciones: dur ? dur / T0 : 2 });
    return { ...s, L: p.L, tFin: s.tVuelo, c }; }
  if(m === 'resorte'){ const T = 2 * Math.PI * Math.sqrt(c.m / p.k), s = resorte({ k: p.k, m: c.m, x0: p.x0, oscilaciones: dur ? dur / T : 3 }); return { ...s, x0: p.x0, k: p.k, tFin: s.tVuelo, c }; }
  if(m === 'choque'){ const s = choque({ m1: c.m, m2: p.m2, v1: p.v1, v2: p.v2, pegan: !c.rebote, tFin: dur ?? 4 }); return { ...s, m1: c.m, m2: p.m2, pegan: !c.rebote, tFin: s.tVuelo, c }; }
}
/* el estado crudo del motor en el instante t */
function crudo(l, t){
  const s = S.sim[l]; if(S.modo === 'solar'){ const tt = ((t % s.T) + s.T) % s.T, q = posicion(s.p, t, { ms: P(l).ms }); return { ...q, t: tt }; }
  return TEMAS[S.modo].tiro ? enInstante(s, t) : enTiempo(s, t);
}

/* ═══ LAS MEDIDAS DE CADA INSTANTE ═══ del estado crudo se saca todo lo demás: aceleración, energías, fuerzas… */
function medir(l, q){
  const m = S.modo, s = S.sim[l], c = s.c || {}, M = c.m;
  if(TEMAS[m].tiro){
    const k = s.k, v = Math.hypot(q.vx, q.vy), fin = q.t >= s.tFin - 1e-9;
    const ax = fin ? 0 : -k * v * q.vx, ay = fin ? 0 : -c.g - k * v * q.vy, a = Math.hypot(ax, ay);
    const Ec = .5 * M * v * v, Ep = M * c.g * q.y;
    return { t: q.t, x: q.x, y: q.y, v, vx: q.vx, vy: q.vy, a, ax, ay, Ec, Ep, Em: Ec + Ep, p: M * v, F: M * a, Fa: M * k * v * v, ang: Math.atan2(q.vy, q.vx) / RAD };
  }
  if(m === 'mru' || m === 'mrua'){ const mm = c.m, v = q.vx, a = q.ax; return { t: q.t, x: q.x, v, a, Ec: .5 * mm * v * v, p: mm * v, F: mm * a }; }
  if(m === 'circular'){ const w = s.w, ax = -w * w * q.x, ay = -w * w * q.y, vx = -w * q.y, vy = w * q.x;
    return { t: q.t, x: q.x, y: q.y, vx, vy, v: s.v, w, a: s.ac, ax, ay, F: M * s.ac, Ec: .5 * M * s.v * s.v, p: M * s.v, ang: ((q.th / RAD) % 360 + 360) % 360 }; }
  if(m === 'plano'){ const mueve = s.semueve && q.t < s.tBajar - 1e-9, a = mueve ? s.a : 0, v = q.v, h = (s.L - q.s) * Math.sin(s.th);
    return { t: q.t, d: q.s, h, v, a, F: M * a, fr: s.fr, N: s.N, Ec: .5 * M * v * v, Ep: M * c.g * h, Em: .5 * M * v * v + M * c.g * h, W: -s.fr * q.s * (s.semueve ? 1 : 0), p: M * v }; }
  if(m === 'pendulo'){ const L = s.L, th = q.th, w = q.w, at = -c.g * Math.sin(th), an = L * w * w, v = L * Math.abs(w);
    return { t: q.t, th: th / RAD, x: L * Math.sin(th), y: L * (1 - Math.cos(th)), v, at, an, a: Math.hypot(at, an), T: M * c.g * Math.cos(th) + M * an, F: M * Math.hypot(at, an), Ec: q.Ec, Ep: q.Ep, Em: q.Ec + q.Ep, p: M * v }; }
  if(m === 'resorte'){ const a = -s.k * q.x / M; return { t: q.t, x: q.x, v: q.v, a, F: q.F, Ec: .5 * M * q.v * q.v, Ep: .5 * s.k * q.x * q.x, Em: .5 * M * q.v * q.v + .5 * s.k * q.x * q.x, p: M * q.v }; }
  if(m === 'choque'){ const en = s.chocan && Math.abs(q.t - s.tChoque) < CHOQUE_DT / 2;
    /* la velocidad durante el contacto cambia en rampa (no de golpe): así la gráfica se lee */
    let v1 = q.v1, v2 = q.v2; if(en){ const f = (q.t - s.tChoque + CHOQUE_DT / 2) / CHOQUE_DT; v1 = P(l).v1 + (s.u1 - P(l).v1) * f; v2 = P(l).v2 + (s.u2 - P(l).v2) * f; }
    const Ec1 = .5 * s.m1 * v1 * v1, Ec2 = .5 * s.m2 * v2 * v2;
    return { t: q.t, x1: q.x1, x2: q.x2, v1, v2, a1: en ? (s.u1 - P(l).v1) / CHOQUE_DT : 0, a2: en ? (s.u2 - P(l).v2) / CHOQUE_DT : 0, p1: s.m1 * v1, p2: s.m2 * v2, pt: s.m1 * v1 + s.m2 * v2, Ec1, Ec2, Ect: Ec1 + Ec2, F: en ? s.m1 * (s.u1 - P(l).v1) / CHOQUE_DT : 0 }; }
  if(m === 'cohete') return { t: q.t, h: q.y / 1000, dx: q.x / 1000, v: q.v, vy: q.vy, a: q.a, ag: q.a / 9.80665, E: q.E / 1000, Fg: q.Fg / 1000, Fd: q.Fd / 1000, m: q.m, pc: q.pc, rho: q.rho, g: q.g, q: q.q / 1000, mach: q.mach, ang: q.ang, para: q.para, x: q.x, y: q.y };
  if(m === 'solar'){ const ms = P(l).ms, rM = q.r * UA, GM = GM_SOL * ms, v = q.v;
    return { t: q.t, r: q.r, rkm: rM / 1e9, v, a: GM / (rM * rM) * 1000, Ec: v * v / 2, Ep: -GM / rM / 1e6, Em: v * v / 2 - GM / rM / 1e6, luz: q.r * 499.005 / 60 }; }
}
/* la serie entera de un lado: N instantes parejos, con el recorrido acumulado (lo que no da el motor) */
function armarSerie(l){
  const s = S.sim[l], N = 600, T = s.tFin, pts = []; let d = 0, ant = null;
  for(let i = 0; i <= N; i++){ const t = T * i / N, q = medir(l, crudo(l, t));
    if(ant){ if(q.x != null && q.y != null) d += Math.hypot(q.x - ant.x, q.y - ant.y); else if(q.x != null) d += Math.abs(q.x - ant.x); else if(q.th != null) d += Math.abs(q.th - ant.th) * RAD * s.L; }
    if(q.x != null || q.th != null) q.d = q.d ?? d; pts.push(q); ant = q; }
  return { N, T, dt: T / N, pts };
}
function enSerie(l, t){
  const sr = S.sim[l].serie, s = S.sim[l]; if(S.modo === 'solar') t = ((t % s.T) + s.T) % s.T;
  const fuera = t > sr.T + 1e-9; t = Math.max(0, Math.min(sr.T, t));
  const u = t / sr.dt, i = Math.min(sr.N - 1, Math.floor(u)), f = u - i, a = sr.pts[i], b = sr.pts[i + 1], o = {};
  for(const k in a) o[k] = a[k] + (b[k] - a[k]) * f;
  /* ya llegó y el otro sigue corriendo: se queda quieto en el piso */
  if(fuera && (TEMAS[S.modo].tiro || S.modo === 'plano')) for(const k of ['v', 'vx', 'vy', 'a', 'ax', 'ay', 'F', 'Fa', 'Ec', 'p']) if(k in o) o[k] = 0;
  if(fuera && TEMAS[S.modo].tiro){ o.Em = o.Ep; }
  return o;
}

/* ═══ QUÉ SE MIDE Y QUÉ SE GRAFICA EN CADA TEMA ═══
   medidas: [campo, nombre, unidad, ¿es aceleración?]   gráficas: [clave, título, unidad, [[campo, nombre, color]], { libre, x, xNombre }] */
const G = { masa: 'Masa', aire: 'Aire', pos: 'Posición', tray: 'Trayectoria', vel: 'Velocidad', acel: 'Aceleración', ener: 'Energía', mom: 'Cantidad de movimiento', fuerza: 'Fuerzas', ang: 'Ángulo', dist: 'Distancia al Sol' };
function definicion(m){
  const E = [['Ec', 'cinética', C.naranja], ['Ep', 'potencial', C.lila], ['Em', 'total', C.texto]];
  if(TEMAS[m].tiro){ const parab = m === 'parabolico';
    return { medidas: [['t', 'Tiempo', 's'], ...(parab ? [['x', 'Distancia x', 'm']] : []), ['y', 'Altura', 'm'], ['d', 'Recorrido', 'm'], ['v', 'Rapidez', 'm/s'], ...(parab ? [['vx', 'Vel. horizontal', 'm/s']] : []), ['vy', 'Vel. vertical', 'm/s'],
        ['a', 'Aceleración', 'm/s²', 1], ...(parab ? [['ax', 'Acel. horizontal', 'm/s²', 1]] : []), ['ay', 'Acel. vertical', 'm/s²', 1], ['Fa', 'Empuje del aire', 'N'], ['F', 'Fuerza neta', 'N'], ['p', 'Cant. de mov.', 'kg·m/s'], ['Ec', 'E. cinética', 'J'], ['Ep', 'E. potencial', 'J'], ['Em', 'E. total', 'J'], ...(parab ? [['ang', 'Dirección', '°']] : [])],
      graficas: [['pos', parab ? 'Posición (x y altura)' : 'Altura', 'm', parab ? [['x', 'x', C.naranja], ['y', 'altura', C.verde]] : [['y', 'altura', C.naranja]]],
        ...(parab ? [['tray', 'Trayectoria', 'm', [['y', 'altura', C.verde]], { x: 'x', xNombre: 'x (m)' }]] : []),
        ['vel', 'Velocidad', 'm/s', parab ? [['v', 'rapidez', C.azul], ['vx', 'horizontal', C.naranja], ['vy', 'vertical', C.lila]] : [['v', 'rapidez', C.azul], ['vy', 'vertical', C.lila]], { libre: true }],
        ['acel', 'Aceleración', 'm/s²', parab ? [['a', 'total', C.verde], ['ax', 'horizontal', C.naranja], ['ay', 'vertical', C.lila]] : [['a', 'total', C.verde], ['ay', 'vertical', C.lila]], { libre: true }],
        ['ener', 'Energía', 'J', E], ['fuerza', 'Fuerzas', 'N', [['F', 'neta', C.rojo], ['Fa', 'del aire', C.azul]]], ['mom', 'Cantidad de movimiento', 'kg·m/s', [['p', 'p = m·v', C.amarillo]]]] }; }
  if(m === 'mru' || m === 'mrua') return { medidas: [['t', 'Tiempo', 's'], ['x', 'Posición', 'm'], ['v', 'Velocidad', 'm/s'], ['a', 'Aceleración', 'm/s²', 1], ['F', 'Fuerza neta', 'N'], ['p', 'Cant. de mov.', 'kg·m/s'], ['Ec', 'E. cinética', 'J']],
    graficas: [['pos', 'Posición', 'm', [['x', 'x', C.naranja]], { libre: true }], ['vel', 'Velocidad', 'm/s', [['v', 'v', C.azul]], { libre: true }], ['acel', 'Aceleración', 'm/s²', [['a', 'a', C.verde]], { libre: true }], ['ener', 'Energía cinética', 'J', [['Ec', 'cinética', C.naranja]]], ['mom', 'Cantidad de movimiento', 'kg·m/s', [['p', 'p', C.amarillo]], { libre: true }]] };
  if(m === 'circular') return { medidas: [['t', 'Tiempo', 's'], ['ang', 'Ángulo', '°'], ['x', 'x', 'm'], ['y', 'y', 'm'], ['d', 'Recorrido', 'm'], ['v', 'Rapidez', 'm/s'], ['w', 'Vel. angular ω', 'rad/s'], ['a', 'Acel. centrípeta', 'm/s²', 1], ['F', 'Fuerza centrípeta', 'N'], ['p', 'Cant. de mov.', 'kg·m/s'], ['Ec', 'E. cinética', 'J']],
    graficas: [['pos', 'Posición', 'm', [['x', 'x', C.naranja], ['y', 'y', C.verde]], { libre: true }], ['vel', 'Velocidad', 'm/s', [['vx', 'vx', C.naranja], ['vy', 'vy', C.lila], ['v', 'rapidez', C.azul]], { libre: true }], ['acel', 'Aceleración', 'm/s²', [['ax', 'ax', C.naranja], ['ay', 'ay', C.lila], ['a', 'centrípeta', C.verde]], { libre: true }], ['ang', 'Ángulo', '°', [['ang', 'ángulo', C.lila]]], ['fuerza', 'Fuerza centrípeta', 'N', [['F', 'F = m·v²/r', C.rojo]]]] };
  if(m === 'plano') return { medidas: [['t', 'Tiempo', 's'], ['d', 'Recorrido', 'm'], ['h', 'Altura', 'm'], ['v', 'Velocidad', 'm/s'], ['a', 'Aceleración', 'm/s²', 1], ['F', 'Fuerza neta', 'N'], ['N', 'Normal', 'N'], ['fr', 'Fricción', 'N'], ['W', 'Trabajo de la fricción', 'J'], ['p', 'Cant. de mov.', 'kg·m/s'], ['Ec', 'E. cinética', 'J'], ['Ep', 'E. potencial', 'J'], ['Em', 'E. total', 'J']],
    graficas: [['pos', 'Recorrido', 'm', [['d', 'recorrido', C.naranja], ['h', 'altura', C.verde]]], ['vel', 'Velocidad', 'm/s', [['v', 'v', C.azul]]], ['acel', 'Aceleración', 'm/s²', [['a', 'a', C.verde]]], ['ener', 'Energía', 'J', E], ['fuerza', 'Fuerzas', 'N', [['F', 'neta', C.rojo], ['fr', 'fricción', C.naranja], ['N', 'normal', C.azul]]]] };
  if(m === 'pendulo') return { medidas: [['t', 'Tiempo', 's'], ['th', 'Ángulo', '°'], ['y', 'Altura', 'm'], ['d', 'Recorrido', 'm'], ['v', 'Rapidez', 'm/s'], ['a', 'Aceleración', 'm/s²', 1], ['at', 'Acel. tangencial', 'm/s²', 1], ['an', 'Acel. centrípeta', 'm/s²', 1], ['T', 'Tensión del hilo', 'N'], ['p', 'Cant. de mov.', 'kg·m/s'], ['Ec', 'E. cinética', 'J'], ['Ep', 'E. potencial', 'J'], ['Em', 'E. total', 'J']],
    graficas: [['ang', 'Ángulo', '°', [['th', 'θ', C.lila]], { libre: true }], ['vel', 'Rapidez', 'm/s', [['v', 'v', C.azul]]], ['acel', 'Aceleración', 'm/s²', [['a', 'total', C.verde], ['at', 'tangencial', C.naranja], ['an', 'centrípeta', C.lila]], { libre: true }], ['ener', 'Energía', 'J', E], ['fuerza', 'Fuerzas', 'N', [['T', 'tensión', C.azul], ['F', 'neta', C.rojo]]]] };
  if(m === 'resorte') return { medidas: [['t', 'Tiempo', 's'], ['x', 'Estiramiento', 'm'], ['d', 'Recorrido', 'm'], ['v', 'Velocidad', 'm/s'], ['a', 'Aceleración', 'm/s²', 1], ['F', 'Fuerza (−k·x)', 'N'], ['p', 'Cant. de mov.', 'kg·m/s'], ['Ec', 'E. cinética', 'J'], ['Ep', 'E. del resorte', 'J'], ['Em', 'E. total', 'J']],
    graficas: [['pos', 'Posición', 'm', [['x', 'x', C.naranja]], { libre: true }], ['vel', 'Velocidad', 'm/s', [['v', 'v', C.azul]], { libre: true }], ['acel', 'Aceleración', 'm/s²', [['a', 'a', C.verde]], { libre: true }], ['ener', 'Energía', 'J', E], ['fuerza', 'Fuerza', 'N', [['F', 'F = −k·x', C.rojo]], { libre: true }], ['mom', 'Cantidad de movimiento', 'kg·m/s', [['p', 'p', C.amarillo]], { libre: true }]] };
  if(m === 'choque') return { medidas: [['t', 'Tiempo', 's'], ['x1', 'Posición 1', 'm'], ['x2', 'Posición 2', 'm'], ['v1', 'Velocidad 1', 'm/s'], ['v2', 'Velocidad 2', 'm/s'], ['a1', 'Aceleración 1', 'm/s²', 1], ['a2', 'Aceleración 2', 'm/s²', 1], ['F', 'Fuerza del choque', 'N'], ['p1', 'Cant. mov. 1', 'kg·m/s'], ['p2', 'Cant. mov. 2', 'kg·m/s'], ['pt', 'Cant. mov. total', 'kg·m/s'], ['Ec1', 'E. cinética 1', 'J'], ['Ec2', 'E. cinética 2', 'J'], ['Ect', 'E. cinética total', 'J']],
    graficas: [['pos', 'Posición', 'm', [['x1', 'objeto 1', C.naranja], ['x2', 'objeto 2', C.azul]], { libre: true }], ['vel', 'Velocidad', 'm/s', [['v1', 'objeto 1', C.naranja], ['v2', 'objeto 2', C.azul]], { libre: true }], ['acel', 'Aceleración', 'm/s²', [['a1', 'objeto 1', C.naranja], ['a2', 'objeto 2', C.azul]], { libre: true }], ['mom', 'Cantidad de movimiento', 'kg·m/s', [['p1', 'objeto 1', C.naranja], ['p2', 'objeto 2', C.azul], ['pt', 'total', C.texto]], { libre: true }], ['ener', 'Energía cinética', 'J', [['Ec1', 'objeto 1', C.naranja], ['Ec2', 'objeto 2', C.azul], ['Ect', 'total', C.texto]]]] };
  if(m === 'cohete') return { medidas: [['t', 'Tiempo', 's'], ['h', 'Altura', 'km'], ['dx', 'Distancia', 'km'], ['v', 'Rapidez', 'm/s'], ['vy', 'Vel. vertical', 'm/s'], ['a', 'Aceleración', 'm/s²', 1], ['ag', 'Aceleración', 'g', 1], ['E', 'Empuje', 'kN'], ['Fg', 'Peso', 'kN'], ['Fd', 'Arrastre del aire', 'kN'],
      ['m', 'Masa', 'kg'], ['pc', 'Combustible', '%'], ['g', 'Gravedad', 'm/s²'], ['rho', 'Densidad del aire', 'kg/m³'], ['q', 'Presión dinámica', 'kPa'], ['mach', 'Mach', ''], ['ang', 'Inclinación', '°']],
    graficas: [['pos', 'Altura', 'km', [['h', 'altura', C.naranja]]], ['tray', 'Trayectoria', 'km', [['h', 'altura', C.verde]], { x: 'dx', xNombre: 'distancia (km)', libre: true }], ['vel', 'Velocidad', 'm/s', [['v', 'rapidez', C.azul], ['vy', 'vertical', C.lila]], { libre: true }],
      ['acel', 'Aceleración', 'm/s²', [['a', 'a', C.verde]]], ['fuerza', 'Fuerzas', 'kN', [['E', 'empuje', C.naranja], ['Fg', 'peso', C.rojo], ['Fd', 'aire', C.azul]]], ['masa', 'Masa (se quema el combustible)', 'kg', [['m', 'masa', C.amarillo]]], ['aire', 'Densidad del aire', 'kg/m³', [['rho', 'ρ', C.azul]]]] };
  if(m === 'solar') return { medidas: [['t', 'Día de su año', 'días', 0, 0], ['r', 'Distancia al Sol', 'UA'], ['rkm', 'Distancia', 'mill. km'], ['v', 'Rapidez', 'km/s'], ['a', 'Aceleración', 'mm/s²', 1], ['luz', 'Luz del Sol', 'min'], ['Ec', 'E. cinética/kg', 'MJ'], ['Ep', 'E. potencial/kg', 'MJ'], ['Em', 'E. total/kg', 'MJ']],
    graficas: [['dist', 'Distancia al Sol', 'UA', [['r', 'r', C.naranja]], { libre: true }], ['vel', 'Rapidez', 'km/s', [['v', 'v', C.azul]], { libre: true }], ['acel', 'Aceleración (gravedad del Sol)', 'mm/s²', [['a', 'a = G·M/r²', C.verde]], { libre: true }], ['ener', 'Energía por kilo', 'MJ/kg', [['Ec', 'cinética', C.naranja], ['Ep', 'potencial', C.lila], ['Em', 'total', C.texto]], { libre: true }]] };
}

/* ═══ RESULTADOS ═══ [nombre, valor, unidad, quién gana ('mayor' | 'menor')] y el veredicto de la comparación */
function resultados(l){
  const m = S.modo, s = S.sim[l], sr = s.serie.pts, maxDe = (k) => Math.max(...sr.map((q) => Math.abs(q[k] ?? 0)));
  if(TEMAS[m].tiro){ const c = s.c, Em0 = sr[0].Em, iL = sr.findIndex((q) => q.t >= s.tPrimero - 1e-6), EmL = (sr[iL] ?? sr.at(-1)).Em;
    const r = [['Tarda en tocar el piso', s.tPrimero, 's', 'menor']];
    if(m === 'parabolico') r.push(['Alcance', s.primero, 'm', 'mayor']);
    if(m !== 'caida') r.push(['Altura máxima', s.hMax, 'm', 'mayor'], ['Tarda en subir', s.puntos.reduce((b, q) => q.y > b.y ? q : b, s.puntos[0]).t, 's']);
    r.push(['Rapidez al llegar', s.vFinal, 'm/s', 'mayor'], ['Aceleración máxima', maxDe('a'), 'm/s²'], ['Velocidad terminal', vTerminal(c.objeto, c.rho, c.g), 'm/s'],
      ['Energía que se comió el aire', Math.max(0, Em0 - EmL), 'J'], ['Rebotes', s.botes, '']);
    if(s.sinAire) r.push(['Sin aire tardaría', s.sinAire.tPrimero, 's'], ...(m === 'parabolico' ? [['Sin aire llegaría a', s.sinAire.primero, 'm']] : []));
    r.push(['Masa', c.m, 'kg'], ['Gravedad', c.g, 'm/s²']);
    return r; }
  if(m === 'mru'){ const p = { ...P(l), m: s.c.m }; return [['Velocidad', p.v, 'm/s', 'mayor'], ['Aceleración', 0, 'm/s²'], ['Recorre en 5 s', p.v * 5, 'm', 'mayor'], ['Tarda en 10 m', 10 / p.v, 's', 'menor'], ['Cant. de movimiento', p.m * p.v, 'kg·m/s'], ['Energía cinética', .5 * p.m * p.v * p.v, 'J']]; }
  if(m === 'mrua'){ const p = { ...P(l), m: s.c.m }, r = [['Velocidad inicial', p.v0, 'm/s'], ['Aceleración', p.a, 'm/s²'], ['Fuerza neta', p.m * p.a, 'N']];
    if(s.resumen.tAlto) r.push(['Se detiene a los', s.resumen.tAlto, 's'], ['Distancia de frenado', s.resumen.distanciaAlto, 'm', 'menor']);
    else r.push(['Velocidad a los 5 s', p.v0 + p.a * 5, 'm/s', 'mayor'], ['Recorre en 5 s', p.v0 * 5 + .5 * p.a * 25, 'm', 'mayor']);
    const vf = Math.max(0, ...sr.map((q) => Math.abs(q.v))); r.push(['Energía cinética máx.', .5 * p.m * vf * vf, 'J']); return r; }
  if(m === 'circular'){ const p = P(l); return [['Periodo', p.T, 's', 'menor'], ['Frecuencia', s.f, 'Hz', 'mayor'], ['Rapidez', s.v, 'm/s', 'mayor'], ['Velocidad angular ω', s.w, 'rad/s'], ['Aceleración centrípeta', s.ac, 'm/s²', 'mayor'], ['Fuerza centrípeta', s.c.m * s.ac, 'N'], ['Vuelta completa', 2 * Math.PI * p.r, 'm'], ['Energía cinética', .5 * s.c.m * s.v * s.v, 'J']]; }
  if(m === 'plano'){ if(!s.semueve) return [['No se mueve: la fricción gana', 0, ''], ['Peso', s.P, 'N'], ['Lo que lo jala hacia abajo', s.Px + s.F_, 'N'], ['Fricción máxima', s.fr, 'N']];
    return [['Tarda en bajar', s.tBajar, 's', 'menor'], ['Aceleración', s.a, 'm/s²', 'mayor'], ['Llega a', s.vFin, 'm/s', 'mayor'], ['Peso', s.P, 'N'], ['Normal', s.N, 'N'], ['Fricción', s.fr, 'N'], ['Trabajo de la fricción', s.trabajoFr, 'J'], ['Energía al llegar', s.Ec, 'J'], ['Altura de la rampa', s.L * Math.sin(s.th), 'm']]; }
  if(m === 'pendulo') return [['Periodo', s.T, 's', 'menor'], ['Periodo con 2π√(L/g)', s.T0, 's'], ['Frecuencia', 1 / s.T, 'Hz'], ['Rapidez máxima', s.vMax, 'm/s', 'mayor'], ['Aceleración máxima', maxDe('a'), 'm/s²'], ['Tensión máxima', maxDe('T'), 'N'], ['Altura máxima', s.hMax, 'm'], ['Energía total', s.Etotal, 'J']];
  if(m === 'resorte') return [['Periodo', s.T, 's', 'menor'], ['Frecuencia', 1 / s.T, 'Hz'], ['Fuerza inicial', s.F0, 'N'], ['Rapidez máxima', s.vMax, 'm/s', 'mayor'], ['Aceleración máxima', s.F0 / s.c.m, 'm/s²', 'mayor'], ['Energía del resorte', s.Ep, 'J'], ['Masa', s.c.m, 'kg']];
  if(m === 'choque'){ if(!s.chocan) return [['No alcanzan a chocar', 0, '']];
    return [['Velocidad 1 después', s.u1, 'm/s'], ['Velocidad 2 después', s.u2, 'm/s'], ['Cant. de mov. antes', s.pAntes, 'kg·m/s'], ['Cant. de mov. después', s.pDespues, 'kg·m/s'], ['Energía antes', s.EcAntes, 'J'], ['Energía después', s.EcDespues, 'J'], ['Energía perdida', s.EcAntes - s.EcDespues, 'J', 'menor'],
      ['Impulso sobre el 1', s.m1 * (s.u1 - P(l).v1), 'N·s'], ['Fuerza media (choque de 0.06 s)', Math.abs(s.m1 * (s.u1 - P(l).v1)) / CHOQUE_DT, 'N', 'mayor'], ['Chocan a los', s.tChoque, 's', 'menor']]; }
  if(m === 'cohete'){ const A = s.A; if(s.noDespega) return [['No despega: el empuje no alcanza el peso', 0, ''], ['Empuje', A.E / 1000, 'kN'], ['Peso al despegar', A.m0 * s.c.g / 1000, 'kN'], ['Empuje / peso', s.twr, '']];
    return [['Altura máxima', s.hMax / 1000, 'km', 'mayor'], ['Empuje / peso al despegar', s.twr, ''], ['Δv ideal (Tsiolkovsky)', A.dv, 'm/s'], ['Quema el combustible en', A.tQuema, 's'], ['Rapidez al apagarse', s.vSeco ?? 0, 'm/s'], ['Rapidez máxima', s.vMax, 'm/s', 'mayor'], ['Mach máximo', s.machMax, ''],
      ['Aceleración máxima', s.aMax / 9.80665, 'g'], ['Presión dinámica máx.', s.qMax / 1000, 'kPa'], ['Llega a la cima a los', s.apogeo?.t ?? 0, 's'], ['Tiempo de vuelo', s.tFin, 's'], ['Rapidez al tocar suelo', s.vSuelo, 'm/s', 'menor'], ['Distancia al caer', s.alcance / 1000, 'km'],
      ['Masa al despegar', A.m0, 'kg'], ['Masa sin combustible', A.seca, 'kg'], ['Combustible', A.comb, 'kg']]; }
  if(m === 'solar'){ const p = s.p, aU = (r) => GM_SOL * P(l).ms / (r * UA) ** 2 * 1000;
    return [['Su año dura', s.T / 365.25, 'años', 'menor'], ['Distancia media', p.a, 'UA'], ['Más cerca', s.rp, 'UA'], ['Más lejos', s.ra, 'UA'], ['Rapidez media', s.vm, 'km/s', 'mayor'], ['Rapidez más cerca', s.vp, 'km/s'], ['Rapidez más lejos', s.va, 'km/s'],
      ['Acel. más cerca', aU(s.rp), 'mm/s²'], ['Acel. más lejos', aU(s.ra), 'mm/s²'], ['Excentricidad', p.e, ''], ['Gravedad en su suelo', p.g, 'm/s²'], ['La luz del Sol tarda', p.a * 499.005 / 60, 'min']]; }
}
function veredicto(){
  const m = S.modo, a = S.sim.A, b = S.sim.B, nA = nombreLado('A'), nB = nombreLado('B'); if(!b) return '';
  const gana = (va, vb, menor, frase, uni) => { if(Math.abs(va - vb) < 1e-6) return `Empatan: ${frase} igual (${fmt(va)} ${uni}).`;
    const ga = menor ? va < vb : va > vb; return `<b>${ga ? nA : nB}</b> ${frase} (${fmt(ga ? va : vb)} contra ${fmt(ga ? vb : va)} ${uni}).`; };
  if(TEMAS[m].tiro){ let t = gana(a.tPrimero, b.tPrimero, true, 'llega primero al piso', 's'); if(m === 'parabolico') t += ' ' + gana(a.primero, b.primero, false, 'llega más lejos', 'm'); return t; }
  if(m === 'mru') return gana(P('A').v, P('B').v, false, 'va más rápido', 'm/s');
  if(m === 'mrua'){ const xA = a.serie.pts.at(-1).x, xB = b.serie.pts.at(-1).x; return gana(xA, xB, false, `llega más lejos en ${fmt(a.tFin, 1)} s`, 'm'); }
  if(m === 'circular') return gana(P('A').T, P('B').T, true, 'da la vuelta más rápido', 's');
  if(m === 'plano'){ if(!a.semueve || !b.semueve) return !a.semueve && !b.semueve ? 'Ninguno se mueve: la fricción gana.' : `<b>${a.semueve ? nA : nB}</b> baja; el otro no se mueve.`; return gana(a.tBajar, b.tBajar, true, 'llega primero abajo', 's'); }
  if(m === 'pendulo' || m === 'resorte') return gana(a.T, b.T, true, 'oscila más rápido (periodo más corto)', 's');
  if(m === 'choque') return gana(a.EcAntes - a.EcDespues, b.EcAntes - b.EcDespues, true, 'pierde menos energía', 'J');
  if(m === 'solar') return gana(a.T, b.T, true, 'da la vuelta al Sol más rápido', 'días');
  if(m === 'cohete') return gana(a.hMax / 1000, b.hMax / 1000, false, 'sube más alto', 'km');
}
/* ═══ ADIVINA (predice → mira → explica) ═══ la investigación (PhET, estudios de «predecir-observar-explicar») dice que se
   aprende más si uno apuesta ANTES de ver. Al comparar: «¿quién gana?», y una racha de aciertos que se guarda. */
function quienGana(){
  const m = S.modo, a = S.sim.A, b = S.sim.B; if(!b) return null;
  const g = (va, vb, menor) => Math.abs(va - vb) < 1e-6 ? 'E' : (menor ? va < vb : va > vb) ? 'A' : 'B';
  if(TEMAS[m].tiro) return g(a.tPrimero, b.tPrimero, true); if(m === 'mru') return g(P('A').v, P('B').v, false);
  if(m === 'mrua') return g(a.serie.pts.at(-1).x, b.serie.pts.at(-1).x, false); if(m === 'circular') return g(P('A').T, P('B').T, true);
  if(m === 'plano') return !a.semueve && !b.semueve ? 'E' : !a.semueve ? 'B' : !b.semueve ? 'A' : g(a.tBajar, b.tBajar, true);
  if(m === 'pendulo' || m === 'resorte') return g(a.T, b.T, true); if(m === 'choque') return g(a.EcAntes - a.EcDespues, b.EcAntes - b.EcDespues, true);
  if(m === 'cohete') return g(a.hMax, b.hMax, false); return null;
}
const PREGUNTA = { parabolico: '¿Cuál toca el piso primero?', vertical: '¿Cuál toca el piso primero?', caida: '¿Cuál cae primero?', mru: '¿Cuál va más rápido?', mrua: '¿Cuál llega más lejos?', circular: '¿Cuál da la vuelta más rápido?', plano: '¿Cuál llega primero abajo?', pendulo: '¿Cuál oscila más rápido?', resorte: '¿Cuál oscila más rápido?', choque: '¿Cuál pierde menos energía?', cohete: '¿Cuál sube más alto?' };
try { S.racha = +localStorage.getItem('fisica-racha') || 0; } catch {}
function pintarAdivina(){
  const box = $('#reto'), q = PREGUNTA[S.modo], ver = S.comparar && !!q; box.classList.toggle('oculto', !ver); if(!ver) return;
  if(!box._armado){ box._armado = true; box.innerHTML = '<b></b><button data-g="A"></button><button data-g="B"></button><button data-g="E">Empate</button><span class="res"></span><small></small>';
    for(const b of box.querySelectorAll('button')) b.onclick = () => { if(S.corriendo || S.t > 0){ niega(b); return; } S.adivina = b.dataset.g; pintarAdivina(); }; }
  box.querySelector('b').textContent = q; const [bA, bB, bE] = box.querySelectorAll('button');
  bA.textContent = 'A · ' + nombreLado('A'); bB.textContent = 'B · ' + nombreLado('B');
  for(const b of [bA, bB, bE]){ const on = S.adivina === b.dataset.g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  const r = box.querySelector('.res'); if(!S.adivina || S.t < tFinal() - 1e-9){ r.textContent = S.adivina ? 'Ahora lánzalo' : 'Apuesta antes de lanzar'; r.className = 'res'; }
  box.querySelector('small').textContent = S.racha ? `racha ${S.racha}` : '';
}
function revisarAdivina(){
  if(!S.comparar || !S.adivina) return; const g = quienGana(), r = $('#reto .res'), bien = g === S.adivina;
  S.racha = bien ? S.racha + 1 : 0; try { localStorage.setItem('fisica-racha', S.racha); } catch {}
  r.textContent = bien ? '¡Le atinaste!' : `Nop: ${g === 'E' ? 'empataron' : 'ganó ' + g}`; r.className = 'res ' + (bien ? 'si' : 'no'); bien ? SON.exito() : SON.fallo();
  $('#reto small').textContent = S.racha ? `racha ${S.racha}` : ''; S.adivina = null;
}

/* ═══ DESCARGAR LOS DATOS ═══ una tabla para Excel (CSV con acentos) con cada instante de A y B */
function bajarDatos(){
  const D = definicion(S.modo), cols = D.medidas, filas = [['Lado', ...cols.map(([, n, u]) => u ? `${n} (${u})` : n)]];
  for(const l of lados()) for(const q of S.sim[l].serie.pts) filas.push([`${l} · ${nombreLado(l)}`, ...cols.map(([c]) => q[c] == null ? '' : Number(q[c].toPrecision(6)))]);
  const csv = '\ufeff' + filas.map((f) => f.map((v) => typeof v === 'string' && /[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `simulador-${S.modo}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); SON.exito();
}
function formula(){
  const m = S.modo, s = S.sim.A; if(m === 'cohete') return 'F = E − m·g(h) − ½·ρ(h)·Cd·A·v²\nṁ = E / (Isp·g₀)     Δv = Isp·g₀·ln(m₀ / m)\ng(h) = g₀·(R / (R + h))²     ρ(h) = ρ₀·e^(−h / H)'; if(m === 'solar') return 'T² = a³  (T en años, a en UA)\nv = √(G·M·(2/r − 1/a))     a = G·M / r²';
  if(TEMAS[m].tiro) return [s.resumen.formula, 'v = √(vx² + vy²)     a = −g − (k·|v|)·v     k = ρ·Cd·A / 2m', 'Ec = ½·m·v²     Ep = m·g·h     p = m·v'].join('\n');
  if(m === 'mru' || m === 'mrua') return [s.resumen.formula, s.resumen.formulaV, 'F = m·a     p = m·v     Ec = ½·m·v²'].filter(Boolean).join('\n');
  if(m === 'circular') return s.formula + '\nF = m·v² / r     ω = v / r';
  if(m === 'pendulo') return s.formula + '\naₜ = −g·senθ     aₙ = v² / L     T = m·g·cosθ + m·v² / L';
  if(m === 'resorte') return s.formula + '\na = −k·x / m     Ec + Ep = constante';
  if(m === 'choque') return s.formula + '\nJ = m·Δv = F·Δt';
  return s.formula + '\nEc = ½·m·v²     Ep = m·g·h     W = −f·d';
}
function nota(){
  const m = S.modo, L = conf('A'), lu = LUGARES[L.lugar];
  if(m === 'solar') return 'Distancias y órbitas reales (los tamaños de los planetas no: no se verían). Arranca con los planetas donde están hoy. Lo morado es el área que barre en 1/16 de su año: siempre la misma (2.ª ley de Kepler). Texturas: Solar System Scope, CC BY 4.0.';
  if(m === 'cohete'){ const s = S.sim.A; return `${s.noDespega ? 'Muy pesado: quita tanques o pon el motor Titán. ' : s.espacio ? '¡Llegó al espacio (más de 100 km)! ' : ''}${!s.noDespega && s.vSuelo > 30 ? `Se estrelló a ${f2(s.vSuelo)} m/s${L.cohete.paracaidas ? ' (bajaba tan rápido que el paracaídas no alcanzó a frenarlo)' : ''}. ` : ''}Viento estable de ${f2(P('A').viento)} m/s. Sin aletas el aire lo voltea. Piezas: Kenney Space Kit, CC0.`; }
  if(TEMAS[m].aire && lu.rho === 0 && L.aire > 0) return `En ${lu.nombre} no hay aire: cae igual que sin aire.`;
  if(TEMAS[m].tiro) return `Flecha azul: velocidad. Flecha verde: aceleración. ${lu.nombre}: g = ${f2(lu.g)} m/s².`;
  if(m === 'choque') return 'Se toma que el choque dura 0.06 s para sacar la aceleración y la fuerza media.';
  return TEMAS[m].lugar ? `Flecha azul: velocidad. Flecha verde: aceleración. ${lu.nombre}: g = ${f2(lu.g)} m/s².` : 'Flecha azul: velocidad. Flecha verde: aceleración.';
}

/* ═══ LOS CONTROLES (se crean una vez) ═══ */
const filas = {}, tilesDe = {}, resDe = {};
let filaRes = [];
function crearControles(){
  const nav = $('#temas');
  for(const [k, T] of Object.entries(TEMAS)){
    const b = document.createElement('button'); b.textContent = T.nombre; b.dataset.modo = k; b.onclick = () => cambiarModo(k); nav.append(b);
    const box = document.createElement('div'); box.dataset.modo = k; box.className = 'oculto';
    for(const [clave, nom, mn, mx, paso, uni, , comun] of T.params){
      const f = document.createElement('div'); f.className = 'param'; f.dataset.comun = comun ? '1' : ''; const id = `p-${k}-${clave}`;
      f.innerHTML = `<label for="${id}">${nom}</label><output></output><input id="${id}" type="range" min="${mn}" max="${mx}" step="${paso}">`;
      const inp = f.querySelector('input'); inp._clave = clave; inp._uni = uni;
      inp.oninput = () => { const l = comun ? 'A' : S.lado; S.X[l].p[k][clave] = +inp.value; const o = f.querySelector('output'); o.textContent = `${f2(+inp.value)} ${uni}`.trim(); relleno(inp); SON.tic(); o.classList.remove('salta'); void o.offsetWidth; o.classList.add('salta'); preparar(); };
      box.append(f);
    }
    $('#params').append(box); filas[k] = box;
  }
  const chips = (cont, lista, clave) => lista.forEach(([v, nom]) => { const b = document.createElement('button'); b.textContent = nom; b.dataset.v = v;
    b.onclick = () => { if(clave === 'vista') S.vista = +v; else conf()[clave] = clave === 'aire' ? +v : v; if(clave === 'planeta') verPlaneta(); marcarChips(); preparar(); }; $(cont).append(b); });
  chips('#objetos', Object.entries(OBJ).map(([k, o]) => [k, o.nombre]), 'objeto');
  chips('#lugares', Object.entries(LUGARES).map(([k, l]) => [k, l.nombre]), 'lugar');
  chips('#aires', AIRES.map(([, n], i) => [i, n]), 'aire');
  chips('#planetas', Object.entries(PLANETAS).map(([k, p]) => [k, p.nombre]), 'planeta');
  chips('#vistas', VISTAS.map(([, n], i) => [i, n]), 'vista');
  $('#rebote').onclick = () => { conf().rebote = !conf().rebote; marcarChips(); preparar(); };
  /* las piezas del cohete */
  const pieza = (cont, lista, clave) => lista.forEach(([v, nom]) => { const b = document.createElement('button'); b.textContent = nom; b.dataset.v = v; b.onclick = () => { conf().cohete[clave] = v; marcarChips(); preparar(); }; $(cont).append(b); });
  pieza('#motores', Object.entries(MOTORES).map(([k, o]) => [k, `${o.nombre} · ${f2(o.E / 1000)} kN`]), 'motor');
  pieza('#tanques', Object.entries(TANQUES).map(([k, o]) => [k, o.nombre]), 'tanque');
  for(const k of ['aletas', 'paracaidas']) $('#' + k).onclick = () => { conf().cohete[k] = !conf().cohete[k]; marcarChips(); preparar(); };
  for(const b of $('#lado').children) b.onclick = () => elegirLado(b.dataset.l);
  $('#lanzar').onclick = lanzar;
  $('#comparar').onclick = () => alternarComparar();
  for(const b of $('#vel').children) b.onclick = () => ponerVel(+b.dataset.v);
  $('#reloj').oninput = () => { if(S.modo === 'solar') return; S.t = +$('#reloj').value / 1000 * tFinal(); S.corriendo = false; cancelAnimationFrame(rafa); rafa = 0; SON.callar(); SON.tic(); textoLanzar(); pintar(); };
  $('#sonido').onclick = () => { const si = SON.alternar(); $('#sonido').classList.toggle('on', si); $('#sonido').setAttribute('aria-pressed', si); $('#sonido').textContent = si ? 'Sonido' : 'Sin sonido'; if(si){ SON.despertar(); SON.prende(); } };
  $('#bajar').onclick = bajarDatos;
  $('#borrar').onclick = () => { S.rastros = []; S.t = 0; S.corriendo = false; S.adivina = null; SON.callar(); if(S.modo === 'solar') S.corriendo = true; textoLanzar(); preparar(); };
  /* tocar un planeta en la escena lo elige (para el lado que se está ajustando) */
  caja.addEventListener('click', (e) => { if(S.modo !== 'solar') return; const b = caja.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if(E3){ const k = E3.elegir(x, y); if(k && k !== conf().planeta){ conf().planeta = k; marcarChips(); preparar(); } return; }
    if(!donde) return;
    let mejor = null, dm = 28; for(const [k, [px, py, r]] of Object.entries(donde)){ const d = Math.hypot(px - x, py - y) - r; if(d < dm){ dm = d; mejor = k; } }
    if(mejor && mejor !== conf().planeta){ conf().planeta = mejor; marcarChips(); preparar(); } });
}
function marcarChips(){
  const L = conf();
  for(const [cont, v] of [['#objetos', L.objeto], ['#lugares', L.lugar], ['#aires', L.aire], ['#planetas', L.planeta], ['#vistas', S.vista]])
    for(const b of $(cont).children){ const on = String(v) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  for(const [cont, v] of [['#motores', L.cohete.motor], ['#tanques', L.cohete.tanque]]) for(const b of $(cont).children){ const on = v === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  for(const k of ['aletas', 'paracaidas']){ $('#' + k).classList.toggle('on', L.cohete[k]); $('#' + k).setAttribute('aria-pressed', L.cohete[k]); }
  const T = TEMAS[S.modo]; $('#rebote').classList.toggle('on', L.rebote); $('#rebote').setAttribute('aria-pressed', L.rebote);
  $('#rebote').textContent = S.modo === 'choque' ? (L.rebote ? 'Rebotan' : 'Se pegan') : (L.rebote ? 'Con rebote' : 'Sin rebote');
  $('#reboteTit').textContent = T.rebote || 'Rebote';
  /* los deslizadores enseñan el valor del lado que se ajusta (el común, siempre el de A) */
  for(const f of filas[S.modo].children){ const inp = f.querySelector('input'), l = f.dataset.comun ? 'A' : S.lado, v = S.X[l].p[S.modo][inp._clave];
    if(+inp.value !== v) inp.value = v; relleno(inp); f.querySelector('output').textContent = `${f2(v)} ${inp._uni}`.trim();
    f.classList.toggle('oculto', !!f.dataset.comun && S.lado === 'B'); }
  $('#notaComun').classList.toggle('oculto', !(T.solar && S.lado === 'B'));
  for(const b of $('#lado').children){ const on = b.dataset.l === S.lado; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  $('#ladoA').textContent = 'A · ' + nombreLado('A'); $('#ladoB').textContent = 'B · ' + nombreLado('B');
  document.body.classList.toggle('ladoB', S.comparar && S.lado === 'B');
}
function elegirLado(l){ if(!S.comparar) l = 'A'; S.lado = l; marcarChips(); }
function alternarComparar(si = !S.comparar){
  S.comparar = si; document.body.classList.toggle('cmp', si);
  $('#comparar').classList.toggle('on', si); $('#comparar').setAttribute('aria-pressed', si); $('#lado').classList.toggle('oculto', !si);
  if(si){ /* B nace como copia de A con otro objeto (o planeta): lo clásico, ¿cuál cae más rápido? */
    const A = S.X.A, B = S.X.B = hacerLado(JSON.parse(JSON.stringify(A))), obs = Object.keys(OBJ), pls = Object.keys(PLANETAS), m = S.modo;
    B.objeto = TEMAS[m].linea ? (A.objeto === 'coche' ? 'camion' : 'coche') : A.objeto === 'piedra' ? 'balon' : 'piedra'; B.planeta = pls[(pls.indexOf(A.planeta) + 1) % pls.length];
    if(m === 'mru') B.p.mru.v = Math.min(10, A.p.mru.v * 1.5); if(m === 'mrua') B.p.mrua.a = A.p.mrua.a === 3 ? 1.5 : 3;
    if(m === 'pendulo') B.p.pendulo.L = A.p.pendulo.L === 4 ? 2 : 4; if(m === 'circular') B.p.circular.T = A.p.circular.T === 2 ? 4 : 2;
    if(m === 'choque') B.rebote = !A.rebote;
    if(m === 'cohete'){ B.cohete = { ...A.cohete, motor: A.cohete.motor === 'chispa' ? 'titan' : 'chispa' }; }
    if(obs.indexOf(B.objeto) < 0) B.objeto = 'balon';
    S.lado = 'B'; S.rastros = [];
  } else S.lado = 'A';
  verPlaneta(); marcarChips(); S.t = 0; S.corriendo = S.modo === 'solar'; textoLanzar(); medirLienzo(); preparar();
}
function cambiarModo(k){
  if(k === S.modo) return; cancelAnimationFrame(rafa); rafa = 0; cuentaAtras = 0; S.modo = k; S.rastros = []; S.t = 0; S.adivina = null; SON.callar(); $('#lanzar').classList.remove('corre');
  $('.tiempo #reloj').classList.toggle('oculto', k === 'solar');
  for(const b of $('#temas').children){ const on = b.dataset.modo === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  for(const [m, box] of Object.entries(filas)) box.classList.toggle('oculto', m !== k);
  const T = TEMAS[k]; $('#gObjeto').classList.toggle('oculto', !T.objeto); $('#gLugar').classList.toggle('oculto', !T.lugar);
  $('#gAire').classList.toggle('oculto', !T.aire); $('#gRebote').classList.toggle('oculto', !T.rebote);
  $('#gPlaneta').classList.toggle('oculto', !T.solar); $('#gVista').classList.toggle('oculto', !T.solar); $('#gCohete').classList.toggle('oculto', !T.cohete);
  $('#borrarTxt').textContent = T.solar ? 'Hoy' : 'Borrar';
  S.corriendo = !!T.solar;
  armarTemaUI();
  /* si venía comparando, B se vuelve a armar para este tema (después de crear sus tarjetas) */
  if(S.comparar){ S.comparar = false; alternarComparar(true); return; }
  textoLanzar(); marcarChips(); medirLienzo(); preparar();
}
/* si el planeta elegido no cabe en la vista, se abre la que sí lo enseña */
function verPlaneta(){ for(const l of lados()) if(VISTAS[S.vista][0] === 'interiores' && PLANETAS[S.X[l].planeta].a > 2) S.vista = 1; }
const textoLanzar = () => { $('#lanzarTxt').textContent = TEMAS[S.modo].solar ? (S.corriendo ? 'Pausa' : 'Seguir') : S.corriendo ? (TEMAS[S.modo].cohete ? 'Volando…' : 'Corriendo…') : S.t > 0 && S.t < tFinal() - 1e-9 ? 'Seguir' : TEMAS[S.modo].tiro || TEMAS[S.modo].cohete ? 'Lanzar' : 'Empezar'; };

/* las tarjetas de medidas, la tabla de resultados y las gráficas de cada tema: una vez por tema, luego sólo se muestran */
const grafs = {};
function armarTemaUI(){
  const m = S.modo, D = definicion(m);
  for(const [k, box] of Object.entries(tilesDe)) box.classList.toggle('oculto', k !== m);
  if(!tilesDe[m]){ const box = document.createElement('div'); box.className = 'tiles';
    box._t = D.medidas.map(([campo, nom, uni, acel, dec]) => { const d = document.createElement('div'); d.className = 'tile' + (acel ? ' a' : '');
      d.innerHTML = `<span class="tl"></span><b class="va"></b><b class="vb oculto"></b>`; d.querySelector('.tl').textContent = nom; d.title = nom; box.append(d);
      return { campo, uni, dec, a: d.querySelector('.va'), b: d.querySelector('.vb'), ya: '', yb: '' }; });
    $('#tiles').append(box); tilesDe[m] = box; }
  /* gráficas: una tarjeta por clave, compartida entre temas (su contenido cambia con el tema) */
  const vg = $('#verGraf'); const claves = D.graficas.map((q) => q[0]);
  for(const [key] of D.graficas) if(!grafs[key]) crearGrafica(key);
  for(const [key, gr] of Object.entries(grafs)){ const def = D.graficas.find((q) => q[0] === key); gr.def = def; gr.rango = null;
    gr.chip.classList.toggle('oculto', !def); gr.card.classList.toggle('oculto', !def || S.ver[key] === false);
    if(def){ gr.h3.textContent = def[1] + (def[2] ? ` (${def[2]})` : ''); gr.chip.textContent = G[key] === 'Trayectoria' ? 'Trayectoria' : def[1].split(' (')[0]; gr.chip.classList.toggle('on', S.ver[key] !== false); gr.chip.setAttribute('aria-pressed', S.ver[key] !== false); } }
  /* el orden de las tarjetas sigue el del tema */
  claves.forEach((k) => { vg.append(grafs[k].chip); $('#grafs').append(grafs[k].card); });
}
function crearGrafica(key){
  const card = document.createElement('div'); card.className = 'gcard';
  card.innerHTML = `<div class="ghead"><h3></h3><button aria-label="Quitar esta gráfica">×</button></div><canvas></canvas><div class="leg"></div>`;
  const chip = document.createElement('button'); chip.dataset.k = key;
  const gr = { key, card, chip, h3: card.querySelector('h3'), cv: card.querySelector('canvas'), leg: card.querySelector('.leg'), W: 0, H: 0, legTxt: '' };
  gr.ctx = gr.cv.getContext('2d');
  const ver = (si) => { S.ver[key] = si; try { localStorage.setItem('fisica-ver', JSON.stringify(S.ver)); } catch {}
    chip.classList.toggle('on', si); chip.setAttribute('aria-pressed', si); card.classList.toggle('oculto', !si); if(si){ medirGrafica(gr); pintarGrafica(gr); } };
  chip.onclick = () => ver(S.ver[key] === false); card.querySelector('.ghead button').onclick = () => ver(false);
  /* deslizar el dedo sobre la gráfica lleva todo a ese instante */
  let arrastra = false;
  const ir = (e) => { if(S.modo === 'solar' || gr.def?.[4]?.x) return; const b = gr.cv.getBoundingClientRect(), f = (e.clientX - b.left - gr.izq) / Math.max(1, b.width - gr.izq - 10);
    S.t = Math.max(0, Math.min(tFinal(), f * gr.xMax)); S.corriendo = false; cancelAnimationFrame(rafa); rafa = 0; $('#lanzar').disabled = false; pintar(); };
  gr.cv.addEventListener('pointerdown', (e) => { arrastra = true; ir(e); });
  gr.cv.addEventListener('pointermove', (e) => { if(arrastra) ir(e); });
  addEventListener('pointerup', () => { arrastra = false; }); addEventListener('pointercancel', () => { arrastra = false; });
  ro.observe(gr.cv); grafs[key] = gr;
}

/* ═══ PREPARAR, LANZAR Y EL RELOJ ═══ */
const tFinal = () => Math.max(...lados().map((l) => S.sim[l].tFin));
function preparar(){
  const solar = S.modo === 'solar', T = TEMAS[S.modo];
  S.sim = {}; for(const l of lados()) S.sim[l] = calcular(l);
  /* los periódicos y las rectas corren la misma ventana los dos (si no, uno se congelaría antes) */
  if(S.comparar && (T.periodico || T.linea || S.modo === 'choque')){ const dur = Math.max(S.sim.A.tFin, S.sim.B.tFin); for(const l of lados()) S.sim[l] = calcular(l, dur); }
  for(const l of lados()){ S.sim[l].serie = armarSerie(l); S.sim[l].eventos = eventosDe(l); }
  if(!solar){ S.t = Math.min(S.t, tFinal()); if(!S.corriendo) S.t = 0; } else andar();
  for(const gr of Object.values(grafs)) gr.rango = null;
  /* resultados: filas creadas una vez por tema y sólo se reescriben */
  const R = { A: resultados('A'), B: S.comparar ? resultados('B') : null }, tb = $('#res'), n = Math.max(R.A.length, R.B?.length ?? 0);
  while(filaRes.length < n){ const tr = document.createElement('tr'); tr.innerHTML = '<td></td><td class="va"></td><td class="vb"></td>'; tb.append(tr); filaRes.push(tr); }
  filaRes.forEach((tr, i) => { const a = R.A[i], b = R.B?.[i]; tr.classList.toggle('oculto', i >= n);
    if(i >= n) return; const [nom, va, uni, mejor] = a || b, td = tr.children;
    td[0].textContent = nom; const ta = a ? `${fmtR(a[1])} ${uni}`.trim() : '—', tb2 = b ? `${fmtR(b[1])} ${b[2]}`.trim() : '';
    for(const [td2, tx] of [[td[1], ta], [td[2], tb2]]) if(td2.textContent !== tx){ const viejo = td2.textContent; td2.textContent = tx; if(viejo){ td2.classList.remove('cambio'); void td2.offsetWidth; td2.classList.add('cambio'); } }
    td[2].classList.toggle('oculto', !S.comparar);
    const gA = S.comparar && a && b && mejor && Math.abs(a[1] - b[1]) > 1e-9 && (mejor === 'menor' ? a[1] < b[1] : a[1] > b[1]), gB = S.comparar && a && b && mejor && Math.abs(a[1] - b[1]) > 1e-9 && !gA;
    td[1].classList.toggle('gana', !!gA); td[2].classList.toggle('gana', !!gB);
    if(a && a[0].startsWith('No ')){ td[1].textContent = ''; } });
  $('#thA').textContent = S.comparar ? 'A · ' + nombreLado('A') : nombreLado('A'); $('#thB').textContent = 'B · ' + nombreLado('B'); $('#thB').classList.toggle('oculto', !S.comparar);
  const v = S.comparar ? veredicto() : ''; $('#veredicto').classList.toggle('oculto', !v); if(v) $('#veredicto').innerHTML = v;
  $('#formula').textContent = formula(); $('#nota').textContent = nota();
  for(const t of tilesDe[S.modo]._t) t.b.classList.toggle('oculto', !S.comparar);
  pintarAdivina(); marcarChips(); textoLanzar(); pintar();
}
/* el sistema solar anda solo: el reloj corre aunque esté en pausa (los planetas siguen girando sobre sí mismos) */
function andar(){ if(rafa && S.modo === 'solar') return; ultimo = performance.now(); cancelAnimationFrame(rafa); rafa = requestAnimationFrame(paso); }
let cuentaAtras = 0;
function lanzar(){ SON.despertar(); if(S.modo === 'solar'){ S.corriendo = !S.corriendo; textoLanzar(); andar(); S.corriendo ? SON.prende() : SON.apaga(); return; }
  /* ya va corriendo (o contando): no se puede, y se dice con la sacudida */
  if(S.corriendo || cuentaAtras){ niega($('#lanzar')); return; }
  if(S.t >= tFinal() - 1e-9 || S.t === 0){ S.t = 0; }
  const arranca = () => { cuentaAtras = 0; S.corriendo = true; $('#lanzar').classList.add('corre'); textoLanzar(); ultimo = performance.now(); ultT = S.t; cancelAnimationFrame(rafa); rafa = requestAnimationFrame(paso);
    if(S.modo === 'cohete') SON.despega(); else SON.lanzar(); };
  /* el cohete cuenta 3, 2, 1 */
  if(S.modo === 'cohete' && S.t === 0){ let n = 3; cuentaAtras = n; $('#lanzar').classList.add('corre'); const t1 = () => { if(!cuentaAtras) return; $('#lanzarTxt').textContent = n ? String(n) : '¡Despegue!'; SON.cuenta(!n); if(n === 0){ arranca(); return; } n--; cuentaAtras = n + 1; setTimeout(t1, 700); }; t1(); return; }
  arranca(); }
function niega(b){ SON.niega(); b.classList.remove('niega'); void b.offsetWidth; b.classList.add('niega'); }
const VELS = [.25, .5, 1, 2];
function ponerVel(v){ S.vel = v; for(const b of $('#vel').children){ const on = +b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
/* el relleno naranja del deslizador hasta donde va la perilla */
function relleno(inp){ const p = (inp.value - inp.min) / Math.max(1e-9, inp.max - inp.min) * 100; inp.style.setProperty('--p', p + '%'); }
/* ═══ LOS SONIDOS DE LA FÍSICA ═══ los golpes de cada tiro se apuntan al preparar; al correr suenan cuando el reloj los cruza */
let ultT = 0;
const MATERIAL = { balon: 'bola', basquet: 'bola', beisbol: 'bola', americano: 'bola', piedra: 'duro', manzana: 'blando', persona: 'blando', perro: 'blando', gato: 'blando', vaca: 'blando', coche: 'metal', camion: 'metal' };
function eventosDe(l){
  const m = S.modo, s = S.sim[l], ev = [];
  if(TEMAS[m].tiro){ const mat = MATERIAL[S.X[l].objeto] || 'bola'; s.puntos.forEach((p, i) => { if(i && p.y === 0 && p.vy <= 0) ev.push({ t: p.t, f: () => SON.golpe(Math.abs(p.vy), mat) }); }); }
  if(m === 'choque' && s.chocan) ev.push({ t: s.tChoque, f: () => SON.choque(Math.abs(P(l).v1 - P(l).v2)) });
  if(m === 'plano' && s.semueve) ev.push({ t: s.tBajar, f: () => SON.golpe(s.vFin * .6, MATERIAL[S.X[l].objeto] || 'duro') });
  if(m === 'cohete' && !s.noDespega){ if(s.tSeco) ev.push({ t: s.tSeco, f: () => SON.apaga() }); if(s.tPara) ev.push({ t: s.tPara, f: SON.paracaidas });
    ev.push({ t: s.tFin, f: () => s.vSuelo > 30 ? SON.explota() : SON.golpe(s.vSuelo, 'duro') }); }
  return ev;
}
function sonarCuadro(t0, t1){
  for(const l of lados()){ for(const e of S.sim[l].eventos || []) if(e.t > t0 && e.t <= t1) e.f(); }
  /* lo continuo: el aire por la rapidez, el motor del cohete, el motor del coche */
  const m = S.modo, md = enSerie('A', t1), s = S.sim.A, vMax = Math.max(1, ...s.serie.pts.map((q) => Math.abs(q.v ?? 0)));
  if(TEMAS[m].tiro || m === 'pendulo') SON.aire(Math.abs(md.v ?? 0) / Math.max(8, vMax), m === 'pendulo' ? .5 : (s.c?.rho ?? 1) > 0 ? 1 : 0);
  if(m === 'cohete'){ SON.motor(md.E > 0 ? 1 : 0, Math.min(1, (md.rho ?? 0) / 1.225 * 3)); SON.aire(Math.min(1, (md.v ?? 0) / 600), Math.min(1, (md.rho ?? 0) / 1.225 * 4)); }
  if(TEMAS[m].linea){ const o = S.X.A.objeto; if(o === 'coche' || o === 'camion') SON.coche(md.v, o === 'camion'); }
}
function paso(ahora){
  const dt = Math.min(.05, (ahora - ultimo) / 1000) * S.vel; ultimo = ahora;
  if(S.modo === 'solar'){ if(S.corriendo) S.t += dt * S.X.A.p.solar.vel; pintar(); rafa = requestAnimationFrame(paso); return; }
  const fin = tFinal(); S.t = Math.min(fin, S.t + dt * (S.modo === 'cohete' ? S.X.A.p.cohete.vel : 1));
  sonarCuadro(ultT, S.t); ultT = S.t;
  pintar();
  if(S.t >= fin){ S.corriendo = false; rafa = 0; $('#lanzar').classList.remove('corre'); SON.callar(); textoLanzar(); guardarRastro(); revisarAdivina(); pintar(); return; }
  rafa = requestAnimationFrame(paso);
}
function guardarRastro(){
  const T = TEMAS[S.modo]; if(S.comparar || !(T.tiro || T.linea)) return;
  const s = S.sim.A, pts = s.puntos.filter((_, i, a) => i % 3 === 0 || i === a.length - 1).map((q) => [q.x, q.y ?? 0]);
  S.rastros.push({ pts, color: COLORES[S.rastros.length % COLORES.length], cae: T.tiro ? s.primero : null, nombre: OBJ[S.X.A.objeto].nombre });
  if(S.rastros.length > 5) S.rastros.shift();
}

/* ═══ LIENZOS ═══ */
const cv = $('#escena'), g = cv.getContext('2d'), caja = $('#lienzo');
/* la escena con profundidad: si el teléfono no puede con WebGL, se queda el dibujo 2D */
let E3 = null; try { E3 = new URLSearchParams(location.search).has('2d') ? null : crearEscena3D($('#escena3d')); } catch(e){ console.warn('sin 3D', e); E3 = null; }
/* ═══ GIRAR LA CÁMARA ═══ arrastrar gira (de lado en el teléfono: lo vertical sigue bajando la página), pellizcar o la rueda
   acercan, «Centrar» la regresa. Se repinta sólo la escena, no las gráficas. */
{ const pts = new Map(); let d0 = 0, movio = 0;
  caja.addEventListener('pointerdown', (e) => { if(!E3) return; pts.set(e.pointerId, [e.clientX, e.clientY]); movio = 0; if(pts.size === 2){ const [a, b] = [...pts.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  caja.addEventListener('pointermove', (e) => { if(!E3 || !pts.has(e.pointerId)) return; const [x0, y0] = pts.get(e.pointerId), dx = e.clientX - x0, dy = e.clientY - y0; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if(pts.size === 2){ const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if(d0 > 0) E3.acercar(d0 / d); d0 = d; }
    else { movio += Math.abs(dx) + Math.abs(dy); E3.girar(dx, e.pointerType === 'mouse' ? dy : 0); caja.classList.add('gira'); }
    $('#centrar').classList.toggle('oculto', !E3.movida); pintarEscena(); });
  const fin = (e) => { pts.delete(e.pointerId); if(!pts.size){ caja.classList.remove('gira'); d0 = 0; } };
  caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin); caja.addEventListener('pointerleave', fin);
  caja.addEventListener('wheel', (e) => { if(!E3) return; e.preventDefault(); E3.acercar(Math.exp(e.deltaY * .0012)); $('#centrar').classList.toggle('oculto', !E3.movida); pintarEscena(); }, { passive: false });
  caja.addEventListener('click', (e) => { if(movio > 8) e.stopImmediatePropagation(); }, true);
  $('#centrar').onclick = () => { E3?.centrar(); $('#centrar').classList.add('oculto'); pintarEscena(); }; }
const quitarCarga = () => { const c = $('#cargando'); if(!c || c.style.opacity === '0') return; c.style.opacity = '0'; setTimeout(() => c.remove(), 450); };
if(E3){ caja.classList.add('tres'); E3.alListo(() => { quitarCarga(); pintar(); }); setTimeout(quitarCarga, 5000); } else quitarCarga();
let W = 0, H = 0, DPR = 1, ultimo = 0, rafa = 0, donde = null;
const PC = matchMedia('(min-width:1100px) and (min-height:620px)');
function medirLienzo(){
  DPR = Math.min(2, window.devicePixelRatio || 1); const pc = PC.matches, m = S.modo || 'parabolico', w = caja.clientWidth; if(!w) return;
  if(pc) caja.style.height = '';
  /* en el teléfono el alto sale del ancho: lo que se ve de pie (péndulo, sol) más alto; con dos aparte, el doble */
  const dos = S.comparar && TEMAS[m].aparte && w < 640;
  const k = m === 'solar' ? .95 : m === 'pendulo' || m === 'circular' || m === 'vertical' || m === 'caida' ? .78 : m === 'mru' || m === 'mrua' ? (S.comparar ? .64 : .42) : .62;
  /* en 3D todo cabe en el mismo cuadro (A y B van en carriles, uno detrás del otro): un poco más alto que ancho entre 3 y 4 */
  const h = pc ? Math.max(160, caja.clientHeight) : E3 ? Math.round(Math.min(600, Math.max(280, w * (S.comparar ? .98 : .86)))) : Math.round(Math.min(dos ? 720 : 520, Math.max(220, w * k * (dos ? 1.55 : 1))));
  if(Math.round(w * DPR) !== cv.width || Math.round(h * DPR) !== cv.height){ cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); }
  if(!pc) caja.style.height = h + 'px'; W = w; H = h;
  if(E3) E3.medir(w, h, DPR);
}
function medirGrafica(gr){
  const w = gr.cv.clientWidth, h = gr.cv.clientHeight; if(!w || !h) return false;
  if(Math.round(w * DPR) !== gr.cv.width || Math.round(h * DPR) !== gr.cv.height){ gr.cv.width = Math.round(w * DPR); gr.cv.height = Math.round(h * DPR); }
  gr.W = w; gr.H = h; return true;
}
const ro = new ResizeObserver((ents) => { for(const e of ents){ if(e.target === caja) medirLienzo(); else { const gr = Object.values(grafs).find((q) => q.cv === e.target); if(gr) medirGrafica(gr); } } pintar(); });
ro.observe(caja);
PC.addEventListener('change', () => { medirLienzo(); pintar(); });

/* ═══ DIBUJO DE LA ESCENA ═══ */
const pasoBonito = (rango, n = 5) => { const b = Math.max(1e-9, rango) / n, p = 10 ** Math.floor(Math.log10(b)), f = b / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
function flecha(x1, y1, x2, y2, color, ancho = 3, etiqueta = ''){
  const L = Math.hypot(x2 - x1, y2 - y1); if(L < 5) return; const a = Math.atan2(y2 - y1, x2 - x1), s = 6 + ancho * 1.6;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = ancho; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * s * .6, y2 - Math.sin(a) * s * .6); g.stroke();
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - s * Math.cos(a - .45), y2 - s * Math.sin(a - .45)); g.lineTo(x2 - s * Math.cos(a + .45), y2 - s * Math.sin(a + .45)); g.closePath(); g.fill();
  if(etiqueta) texto(etiqueta, x2 + Math.cos(a) * 9, y2 + Math.sin(a) * 9 + 4, color, 12, 'center');
}
function bola(x, y, r, color){ g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.stroke(); }
function texto(t, x, y, color = C.suave, tam = 12, al = 'left', peso = 600){ g.fillStyle = color; g.font = `${peso} ${tam}px system-ui,-apple-system,sans-serif`; g.textAlign = al; g.fillText(t, x, y); }
function pastilla(t, x, y, color){ g.font = '700 12px system-ui,-apple-system,sans-serif'; const w = g.measureText(t).width + 14; g.fillStyle = 'rgba(12,5,20,.75)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, 20, 10) : g.rect(x, y, w, 20); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x + 9, y + 10, 3.5, 0, 7); g.fill(); texto(t, x + 16, y + 14, C.texto, 12, 'left', 700); return w; }
/* mundo → pantalla. exag: cuánto se puede estirar lo vertical respecto a lo horizontal (para que un tiro chato se lea) */
function mundo(m, abajo = 30, izq = 30, arriba = 16, der = 14, exag = 1){
  const ancho = W - izq - der, alto = H - abajo - arriba, sx0 = ancho / Math.max(1e-6, m.maxX - m.minX), sy0 = alto / Math.max(1e-6, m.maxY - m.minY);
  const sx = Math.min(sx0, sy0 * exag), sy = Math.min(sy0, sx * exag);
  const ox = izq + (ancho - (m.maxX - m.minX) * sx) / 2 - m.minX * sx, oy = H - abajo + m.minY * sy;
  return { X: (x) => ox + x * sx, Y: (y) => oy - y * sy, sx, sy, s: Math.min(sx, sy) };
}
function reglaX(T, m, cada, y0 = T.Y(0), uni = 'm'){
  g.strokeStyle = C.linea; g.lineWidth = 1; g.beginPath(); g.moveTo(6, y0 + .5); g.lineTo(W - 6, y0 + .5); g.stroke();
  for(let x = Math.ceil(m.minX / cada) * cada; x <= m.maxX + 1e-9; x += cada){ const px = T.X(x); if(px > W - 26) continue; g.beginPath(); g.moveTo(px, y0); g.lineTo(px, y0 + 5); g.stroke(); texto(f2(x), px, y0 + 17, C.suave, 11, 'center'); }
  texto(uni, W - 8, y0 + 17, C.suave, 11, 'right');
}
function reglaY(T, maxY, x0 = 26){
  g.strokeStyle = C.linea; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + .5, T.Y(maxY)); g.lineTo(x0 + .5, T.Y(0)); g.stroke();
  const cada = pasoBonito(maxY, 5);
  for(let y = cada; y <= maxY + 1e-9; y += cada){ const py = T.Y(y); if(py < 12) continue; g.beginPath(); g.moveTo(x0, py); g.lineTo(x0 + 5, py); g.stroke(); texto(f2(y), x0 - 3, py + 4, C.suave, 11, 'right'); }
}
/* escala de las flechas: la rapidez y la aceleración más grandes de los dos lados miden lo mismo en pantalla */
function escalas(campoV = 'v', campoA = 'a'){
  let vM = 1e-9, aM = 1e-9; for(const l of lados()) for(const q of S.sim[l].serie.pts){ vM = Math.max(vM, Math.abs(q[campoV] ?? 0)); aM = Math.max(aM, Math.abs(q[campoA] ?? 0)); }
  const L = Math.min(W, H) * .2; return { kv: L / vM, ka: L * .8 / aM };
}
/* dibuja en un pedazo del lienzo como si fuera todo (para poner A y B aparte) */
function enVista(vp, fn){ const W0 = W, H0 = H; g.save(); g.translate(vp.x, vp.y); g.beginPath(); g.rect(0, 0, vp.w, vp.h); g.clip(); W = vp.w; H = vp.h; try { fn(); } finally { W = W0; H = H0; g.restore(); } }
const colDe = (l) => S.comparar ? LADO_COL[l] : OBJ[S.X[l].objeto].color;

function pintar(){
  if(!S.sim.A || !W) return;
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
  const m = S.modo, T = TEMAS[m];
  if(E3){ pintarEscena(true); }
  else if(m === 'solar') escenaSolar();
  else { g.fillStyle = C.fondo; g.fillRect(0, 0, W, H);
    if(T.tiro) escenaTiro(); else if(T.linea) escenaLinea(); else if(m === 'circular') escenaCircular();
    else { const ls = lados(), dos = ls.length === 2, vert = W < 640, vps = !dos ? [{ x: 0, y: 0, w: W, h: H }] : vert ? [{ x: 0, y: 0, w: W, h: H / 2 }, { x: 0, y: H / 2, w: W, h: H / 2 }] : [{ x: 0, y: 0, w: W / 2, h: H }, { x: W / 2, y: 0, w: W / 2, h: H }];
      const esc = m === 'choque' ? escalas('v1', 'a1') : escalas();
      ls.forEach((l, i) => enVista(vps[i], () => { dibujarTema(m, l, esc); if(dos) pastilla(`${l} · ${nombreLado(l)}`, 8, 8, LADO_COL[l]); }));
      if(dos){ g.strokeStyle = C.linea; g.lineWidth = 1; g.beginPath(); if(vert){ g.moveTo(0, H / 2 + .5); g.lineTo(W, H / 2 + .5); } else { g.moveTo(W / 2 + .5, 0); g.lineTo(W / 2 + .5, H); } g.stroke(); } }
    if(m !== 'solar'){ g.font = '700 13px system-ui,-apple-system,sans-serif'; const tt = `t = ${fmt(S.t, 2)} s`, tw = g.measureText(tt).width; texto(tt, W - 10, 20, C.texto, 13, 'right', 700); void tw; }
  }
  pintarMedidas();
  for(const gr of Object.values(grafs)) if(gr.def && S.ver[gr.key] !== false) pintarGrafica(gr);
  /* la barra del reloj y el avance dentro del botón de lanzar */
  if(m !== 'solar'){ const f = Math.min(1, S.t / Math.max(1e-9, tFinal())), r = $('#reloj'), v = Math.round(f * 1000); if(+r.value !== v){ r.value = v; relleno(r); } $('#lanzar').style.setProperty('--avance', (S.corriendo ? f * 100 : 0) + '%'); }
}

/* sólo la escena 3D y lo que va encima (para girar la cámara o dejar respirar a las personas sin redibujar las gráficas) */
function pintarEscena(yaLimpio){
  if(!E3 || !S.sim.A || !W) return; if(!yaLimpio){ g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); }
  armar3D(); E3.cuadro(S.t, OV); if(S.modo !== 'solar') rotulo(`t = ${fmt(S.t, 2)} s`, W - 10, 20, C.texto, 13, 'right'); else fecha3D();
}
/* las personas respiran aunque no corra nada (a 30 cuadros, sólo si la escena se ve y la pestaña está al frente) */
{ let vis = true, k = 0; new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(caja);
  const vivo = () => { requestAnimationFrame(vivo); if(!E3 || S.corriendo || !vis || document.hidden || !E3.vivos || S.modo === 'solar') return; if(++k % 2) return; pintarEscena(); }; requestAnimationFrame(vivo); }
/* ═══ LA ESCENA 3D ═══ lo que necesita saber de cada lado, y lo que se dibuja encima (números, velocímetro, energía) */
function armar3D(){
  const m = S.modo, tipo = TEMAS[m].tiro ? 'tiros' : TEMAS[m].linea ? 'linea' : m, coh = m === 'cohete';
  E3.armar({ modo: m, tipo, comparar: S.comparar, vista: VISTAS[S.vista][0], crudo, enSerie,
    lados: lados().map((l) => ({ l, objeto: m === 'solar' ? S.X[l].planeta : coh ? JSON.stringify(S.X[l].cohete) : S.X[l].objeto, cfg: S.X[l].cohete, motorModelo: MOTORES[S.X[l].cohete.motor].modelo, tanqueModelo: TANQUES[S.X[l].cohete.tanque].modelo, obj: OBJ[S.X[l].objeto], sim: S.sim[l], serie: S.sim[l].serie, P: P(l), col: colDe(l), nombre: nombreLado(l),
      firma: JSON.stringify([P(l), S.X[l].lugar, S.X[l].aire, S.X[l].rebote, S.sim[l].tFin]) })) });
}
function fecha3D(){ const f = new Date(Date.now() + S.t * 864e5).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }); texto(f, W - 10, H - 12, '#FFF7EC', 13, 'right', 700);
  if(S.comparar){ let y = 8; for(const l of ['A', 'B']){ pastilla(`${l} · ${nombreLado(l)}`, 8, y, LADO_COL[l]); y += 24; } } }
/* texto con contorno oscuro: se lee sobre pasto, asfalto o madera */
/* texto con contorno claro (la paleta nueva es clara): se lee sobre pasto, asfalto, madera y cielo */
function rotulo(t, x, y, color, tam = 12, al = 'left'){ g.font = `800 ${tam}px system-ui,-apple-system,sans-serif`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,250,242,.95)'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); }
const PANEL = 'rgba(255,250,242,.93)';
function tarjeta(x, y, w, h, r = 10){ g.save(); g.shadowColor = 'rgba(110,60,10,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = PANEL; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); g.restore(); g.strokeStyle = 'rgba(194,65,12,.25)'; g.lineWidth = 1; g.beginPath(); g.roundRect ? g.roundRect(x + .5, y + .5, w - 1, h - 1, r) : g.rect(x, y, w, h); g.stroke(); }
const OV = {
  flecha(F, t, color){ if(!F.g.visible || !F.tip) return; const [x, y, vis] = E3.proyectar(F.tip); if(!vis) return; const al = x > W - 70 ? 'right' : 'left'; rotulo(t, x + (al === 'left' ? 6 : -6), y - 4, color, 11.5, al); },
  etiqueta(v, t, color){ const [x, y, vis] = E3.proyectar(v); if(!vis) return; g.font = '700 12px system-ui,sans-serif'; const w = g.measureText(t).width + 18, x0 = Math.max(4, Math.min(W - w - 4, x - w / 2));
    tarjeta(x0, y - 22, w, 20, 10); g.fillStyle = color; g.beginPath(); g.arc(x0 + 9, y - 12, 3.5, 0, 7); g.fill(); texto(t, x0 + 16, y - 8, C.texto, 12, 'left', 800); },
  texto(v, t, color, al = 'center'){ const [x, y, vis] = E3.proyectar(v); if(!vis || x < 0 || x > W) return; rotulo(t, x + (al === 'right' ? -8 : 0), y + 4, color, 11, al); },
  /* el velocímetro (Carlos: «el carro de MRUA jamás se ve el aumento de velocidad») */
  velocimetro(s, v, vMax, i){ const R = Math.min(42, W * .11), cx = 12 + R + i * (2 * R + 20), cy = 34 + R, a0 = Math.PI * .8, a1 = Math.PI * 2.2, tope = Math.max(1, Math.ceil(vMax / 5) * 5), f = Math.min(1, Math.abs(v) / tope), an = a0 + (a1 - a0) * f;
    g.save(); g.shadowColor = 'rgba(110,60,10,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = PANEL; g.beginPath(); g.arc(cx, cy, R + 8, 0, 7); g.fill(); g.restore();
    g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#F1DDC3'; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke();
    g.strokeStyle = s.col; g.beginPath(); g.arc(cx, cy, R, a0, an); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(42,22,8,.45)'; for(let k = 0; k <= 5; k++){ const a = a0 + (a1 - a0) * k / 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 9), cy + Math.sin(a) * (R - 9)); g.lineTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4)); g.stroke(); }
    g.strokeStyle = C.texto; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * (R - 8), cy + Math.sin(an) * (R - 8)); g.stroke(); g.fillStyle = C.texto; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill();
    texto(fmt(v, 1), cx, cy + R * .55, C.texto, 15, 'center', 800); texto('m/s', cx, cy + R * .55 + 12, C.suave, 10, 'center'); if(S.comparar) texto(s.l, cx, cy - R * .3, s.col, 12, 'center', 800); },
  /* el tablero del cohete: altura, rapidez, combustible y qué está pasando */
  cohete(s, md, i, q, t){ const sim = s.sim, ancho = Math.min(168, (W - 24) / (S.comparar ? 2 : 1.6)), x0 = 8 + i * (ancho + 8), y0 = 30, alto = 92;
    let fase = t <= 0 ? 'En la torre' : sim.noDespega ? 'No despega: muy pesado' : t >= sim.tFin ? (sim.vSuelo > 30 ? `Se estrelló a ${f2(sim.vSuelo)} m/s` : 'Aterrizó') : md.E > 0 ? 'Motor encendido' : md.para > .5 ? 'Paracaídas abierto' : md.vy > 0 ? 'Sin combustible: sigue subiendo' : 'Cayendo';
    if(md.h >= 100 && t < sim.tFin) fase += ' · ¡en el espacio!';
    const capa = md.h < 12 ? 'Troposfera' : md.h < 50 ? 'Estratosfera' : md.h < 80 ? 'Mesosfera' : md.h < 100 ? 'Termosfera' : 'Espacio (más allá de la línea de Kármán)';
    if(S.modo === 'cohete' && LUGARES[S.X[s.l].lugar].rho > 0 && S.X[s.l].lugar === 'tierra') rotulo(capa, x0 + 10, y0 + alto + 14, '#2A1608', 11);
    tarjeta(x0, y0, ancho, alto, 12);
    if(S.comparar) texto(s.l, x0 + ancho - 10, y0 + 16, s.col, 12, 'right', 800);
    texto(md.h >= 1 ? `${fmt(md.h, 2)} km` : `${fmt(md.h * 1000, 0)} m`, x0 + 10, y0 + 26, C.texto, 20, 'left', 800);
    texto(`${fmt(md.v, 0)} m/s · Mach ${fmt(md.mach, 2)}`, x0 + 10, y0 + 44, C.azul, 12, 'left', 700);
    texto(`a ${fmt(md.ag, 2)} g`, x0 + 10, y0 + 60, C.verde, 12, 'left', 700);
    const bw = ancho - 20; g.fillStyle = '#F1DDC3'; g.fillRect(x0 + 10, y0 + 68, bw, 6); g.fillStyle = md.pc > 20 ? C.naranja : C.rojo; g.fillRect(x0 + 10, y0 + 68, bw * Math.max(0, md.pc) / 100, 6);
    texto(fase, x0 + 10, y0 + 86, C.texto, 11, 'left', 600); },
  energia(s, md, i){ const ancho = W < 420 ? 78 : 104, bx = i ? W - ancho - 6 : 6, bot = H - 30, top = bot - 74, bw = (ancho - 16) / 3, Et = Math.max(1e-9, S.sim[s.l].Etotal);
    tarjeta(bx, top - 18, ancho, bot - top + 46, 10);
    texto(S.comparar ? `Energía ${s.l} (J)` : 'Energía (J)', bx + ancho / 2, top - 5, S.comparar ? s.col : C.suave, 10.5, 'center', 700);
    [['Cin.', md.Ec, C.naranja], ['Pot.', md.Ep, C.lila], ['Total', md.Em, C.texto]].forEach(([nm, v, c], k) => { const x0 = bx + 5 + k * (bw + 3), h = (bot - top - 6) * Math.max(0, v) / Et; g.fillStyle = c; g.fillRect(x0, bot - h, bw, h); texto(nm, x0 + bw / 2, bot + 12, C.suave, 9.5, 'center'); texto(f2(v), x0 + bw / 2, bot + 24, C.texto, 10, 'center', 700); }); },
};
function escenaSolar(){
  const A = S.X.A, adap = { p: { solar: { ms: P('A').ms } }, vista: S.vista, planeta: A.planeta, t: S.t };
  g.fillStyle = '#0C0618'; g.fillRect(0, 0, W, H);
  donde = dibujarSolar(g, W, H, adap, performance.now(), C);
  if(S.comparar){ const M = marco(VISTAS[S.vista][0], W, H);
    for(const l of ['A', 'B']){ const pl = PLANETAS[S.X[l].planeta]; if(!M.visible(pl)) continue; const q = posicion(pl, S.t, { ms: P(l).ms }), [x, y] = M.P(q.x, q.y), r = (donde[S.X[l].planeta]?.[2] ?? 6) + 9;
      g.strokeStyle = LADO_COL[l]; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); texto(l, x + r + 2, y - r + 4, LADO_COL[l], 13, 'left', 800); }
    let y = 8; for(const l of ['A', 'B']){ pastilla(`${l} · ${nombreLado(l)}`, 8, y, LADO_COL[l]); y += 24; } }
  const fecha = new Date(Date.now() + S.t * 864e5).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  texto(fecha, W - 10, H - 12, C.texto, 13, 'right', 700);
}

function escenaTiro(){
  const m = S.modo, ls = lados(), parab = m === 'parabolico', esc = escalas();
  let mx = 1, my = 2;
  for(const l of ls) for(const p of S.sim[l].puntos){ if(p.x > mx) mx = p.x; if(p.y > my) my = p.y; }
  for(const r of S.rastros) for(const [x, y] of r.pts){ if(x > mx) mx = x; if(y > my) my = y; }
  /* vertical y caída: no hay x; cada lado va en su columna */
  const cols = parab ? null : ls.length === 2 ? { A: -1, B: 1 } : { A: 0 };
  const M = parab ? { minX: 0, maxX: mx * 1.06, minY: 0, maxY: my * 1.15 } : { minX: -2, maxX: 2, minY: 0, maxY: my * 1.15 };
  const T = parab ? mundo(M, 28, 34, 30, 14, 3.5) : mundo(M, 28, 34, 30, 14, 50);
  const X = (l, x) => parab ? T.X(x) : T.X(cols[l]);
  if(parab) reglaX(T, M, pasoBonito(M.maxX, W < 500 ? 4 : 7)); else { g.strokeStyle = C.linea; g.beginPath(); g.moveTo(6, T.Y(0) + .5); g.lineTo(W - 6, T.Y(0) + .5); g.stroke(); }
  reglaY(T, M.maxY, 30); texto('altura (m)', 36, 14, C.suave, 11);
  if(parab && T.sy > T.sx * 1.05) texto(`altura ×${f2(T.sy / T.sx)}`, 36, 28, C.suave, 10);
  /* los tiros de antes, para comparar con la misma regla */
  S.rastros.forEach((r, i) => { g.strokeStyle = r.color; g.globalAlpha = .45; g.lineWidth = 2; g.beginPath(); r.pts.forEach(([x, y], j) => j ? g.lineTo(T.X(x), T.Y(y)) : g.moveTo(T.X(x), T.Y(y))); g.stroke(); g.globalAlpha = 1;
    if(r.cae != null && parab){ const px = T.X(r.cae); g.fillStyle = r.color; g.fillRect(px - 1.5, T.Y(0) - 9, 3, 9); texto(`${r.nombre} ${f2(r.cae)} m`, px, T.Y(0) - 13 - i * 13, r.color, 11, 'center'); } });
  for(const l of ls){
    const s = S.sim[l], col = colDe(l), h = P(l).h ?? 0, tl = Math.min(S.t, s.tFin), q = crudo(l, tl), md = enSerie(l, S.t);
    if(h > 0){ const ph = T.Y(h), px = X(l, 0) - (parab ? 0 : 16); g.fillStyle = '#3A2258'; g.fillRect(px - 22, ph, 22, T.Y(0) - ph); g.fillStyle = C.morado; g.fillRect(px - 22, ph, 22, 3); }
    /* la foto estroboscópica: una marca cada décima de segundo; donde se separan, va más rápido (eso es la aceleración) */
    const cada = s.tFin > 6 ? .5 : s.tFin > 3 ? .2 : .1;
    for(let tt = 0; tt <= tl + 1e-9; tt += cada){ const e = crudo(l, tt); g.beginPath(); g.arc(X(l, e.x) + (parab ? 0 : (e.vy > 1e-6 ? -18 : 18)), T.Y(e.y), 3.6, 0, 7); g.fillStyle = C.fondo; g.fill(); g.strokeStyle = col; g.lineWidth = 1.8; g.stroke(); }
    if(parab && S.t > 0){ g.strokeStyle = col; g.lineWidth = 2.5; if(l === 'B') g.setLineDash([7, 5]); g.beginPath(); let prim = true; for(const p of s.puntos){ if(p.t > tl) break; prim ? g.moveTo(T.X(p.x), T.Y(p.y)) : g.lineTo(T.X(p.x), T.Y(p.y)); prim = false; } g.lineTo(T.X(q.x), T.Y(q.y)); g.stroke(); g.setLineDash([]); }
    const px = X(l, q.x), py = T.Y(q.y), rP = Math.max(7, Math.min(13, W / 55));
    bola(px, py - rP * .2, rP, col);
    if(S.t > 0 && S.t < s.tFin){ /* la dirección en pantalla sigue a la curva aunque la altura vaya estirada */
      const dir = (ux, uy, L) => { const sx = ux * T.sx, sy = -uy * T.sy, n = Math.hypot(sx, sy) || 1; return [sx / n * L, sy / n * L]; };
      const [vx, vy] = dir(q.vx, q.vy, md.v * esc.kv), [ax, ay] = dir(md.ax, md.ay, md.a * esc.ka);
      flecha(px, py, px + vx, py + vy, C.azul, 2.5, 'v'); flecha(px, py, px + ax, py + ay, C.verde, 2.5, 'a'); }
    if(ls.length === 2) texto(l, px, py - rP - 8, col, 13, 'center', 800);
    if(!parab && ls.length === 2) texto(nombreLado(l), X(l, 0), T.Y(0) + 18, col, 12, 'center', 700);
  }
  if(S.comparar) { let y = 8; for(const l of ls){ if(!parab) break; pastilla(`${l} · ${nombreLado(l)}`, W - 160, y + 20, LADO_COL[l]); y += 24; } }
}

function escenaLinea(){
  const ls = lados(), esc = escalas();
  let a = 0, b = 4; for(const l of ls) for(const p of S.sim[l].puntos){ a = Math.min(a, p.x); b = Math.max(b, p.x); } for(const r of S.rastros) b = Math.max(b, r.pts.at(-1)[0]);
  const M = { minX: a, maxX: b * 1.12 + .5, minY: 0, maxY: 1 }, T = mundo({ ...M, maxY: (M.maxX - M.minX) * (H / W) * .5 }, 30, 22, 30, 22);
  reglaX(T, M, pasoBonito(M.maxX - M.minX, W < 500 ? 4 : 7), H - 30);
  const carriles = ls.length === 2 ? [H * .42, H - 48] : [H - 48];
  S.rastros.forEach((r) => { const px = T.X(r.pts.at(-1)[0]); g.fillStyle = r.color; g.fillRect(px - 1.5, H - 40, 3, 10); });
  ls.forEach((l, i) => {
    const s = S.sim[l], q = crudo(l, S.t), md = enSerie(l, S.t), col = colDe(l), base = carriles[i], px = T.X(q.x), py = base - 14;
    g.strokeStyle = C.linea; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(6, base + 4.5); g.lineTo(W - 6, base + 4.5); g.stroke(); g.setLineDash([]);
    /* una marca cada medio segundo: si se separan, acelera; si se juntan, frena */
    g.fillStyle = col; for(let tt = 0; tt <= S.t + 1e-9; tt += .5){ const e = crudo(l, tt); g.globalAlpha = .6; g.fillRect(T.X(e.x) - 1.5, base + 8, 3, 9); } g.globalAlpha = 1;
    g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(px - 20, py - 12, 40, 18, 6) : g.rect(px - 20, py - 12, 40, 18); g.fill();
    bola(px - 11, py + 8, 5, '#2A1A3E'); bola(px + 11, py + 8, 5, '#2A1A3E');
    flecha(px, py - 20, px + md.v * esc.kv, py - 20, C.azul, 3, 'v');
    if(Math.abs(md.a) > 1e-9) flecha(px, py - 34, px + md.a * esc.ka, py - 34, C.verde, 3, 'a');
    if(ls.length === 2) pastilla(`${l} · ${nombreLado(l)}`, 8, base - 76, LADO_COL[l]);
    void s;
  });
}

function escenaCircular(){
  const ls = lados(), esc = escalas(), rM = Math.max(...ls.map((l) => S.sim[l].r)), T = mundo({ minX: -rM * 1.3, maxX: rM * 1.3, minY: -rM * 1.3, maxY: rM * 1.3 }, 14, 14, 14, 14);
  bola(T.X(0), T.Y(0), 4, C.suave);
  for(const l of ls){ const s = S.sim[l], q = crudo(l, S.t), md = enSerie(l, S.t), col = colDe(l), r = s.r * T.s;
    g.strokeStyle = ls.length === 2 ? col : '#7E6A96'; g.globalAlpha = ls.length === 2 ? .6 : 1; g.lineWidth = 2; if(l === 'B') g.setLineDash([7, 5]); g.beginPath(); g.arc(T.X(0), T.Y(0), r, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    const px = T.X(q.x), py = T.Y(q.y); g.strokeStyle = C.linea; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(T.X(0), T.Y(0)); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
    flecha(px, py, px + md.vx * esc.kv, py - md.vy * esc.kv, C.azul, 3, 'v');
    flecha(px, py, px + md.ax * esc.ka, py - md.ay * esc.ka, C.verde, 3, 'a');
    bola(px, py, 9, col); if(ls.length === 2) texto(l, px, py - 14, col, 13, 'center', 800); }
  if(S.comparar){ let y = 8; for(const l of ls){ pastilla(`${l} · ${nombreLado(l)}`, 8, y, LADO_COL[l]); y += 24; } }
}

function dibujarTema(m, l, esc){
  const s = S.sim[l], q = crudo(l, S.t), md = enSerie(l, S.t), col = colDe(l), arr = S.comparar ? 34 : 26;
  if(m === 'plano'){
    const th = s.th, L = s.L, T = mundo({ minX: -.4, maxX: L * Math.cos(th) + .6, minY: 0, maxY: Math.max(1.2, L * Math.sin(th) * 1.1) }, 22, 16, arr + 46, 16);
    g.fillStyle = '#3A2258'; g.beginPath(); g.moveTo(T.X(0), T.Y(0)); g.lineTo(T.X(0), T.Y(L * Math.sin(th))); g.lineTo(T.X(L * Math.cos(th)), T.Y(0)); g.closePath(); g.fill();
    g.strokeStyle = C.morado; g.lineWidth = 2; g.beginPath(); g.moveTo(T.X(0), T.Y(L * Math.sin(th))); g.lineTo(T.X(L * Math.cos(th) + .6), T.Y(0)); g.stroke();
    if(th > 0){ g.strokeStyle = C.suave; g.lineWidth = 1; g.beginPath(); g.arc(T.X(L * Math.cos(th)), T.Y(0), 26, Math.PI, Math.PI + th); g.stroke(); texto(`${f2(th / RAD)}°`, T.X(L * Math.cos(th)) - 32, T.Y(0) - 6, C.suave, 11, 'right'); }
    const lado = Math.max(18, Math.min(34, .45 * T.s)), sx = q.s * Math.cos(th), sy = (L - q.s) * Math.sin(th), nx = Math.sin(th), ny = Math.cos(th);
    const cx = T.X(sx) + nx * lado / 2, cy = T.Y(sy) - ny * lado / 2;
    g.save(); g.translate(cx, cy); g.rotate(th); g.fillStyle = col; g.fillRect(-lado / 2, -lado / 2, lado, lado); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(-lado / 2, -lado / 2, lado, lado); g.restore();
    /* fuerzas a escala entre sí (el peso mide lo mismo siempre) */
    const k = Math.min(W, H) * .2 / Math.max(s.P, s.F_, 1);
    flecha(cx, cy, cx, cy + s.P * k, C.rojo, 2.5); flecha(cx, cy, cx + nx * s.N * k, cy - ny * s.N * k, C.amarillo, 2.5);
    if(s.fr > 0) flecha(cx, cy, cx - Math.cos(th) * s.fr * k, cy - Math.sin(th) * s.fr * k, C.naranja, 2.5);
    if(s.F_ > 0) flecha(cx, cy, cx + Math.cos(th) * s.F_ * k, cy + Math.sin(th) * s.F_ * k, C.lila, 2.5);
    if(md.v > 1e-6) flecha(cx, cy - lado, cx + Math.cos(th) * md.v * esc.kv, cy - lado + Math.sin(th) * md.v * esc.kv, C.azul, 2.5, 'v');
    if(md.a > 1e-6) flecha(cx, cy - lado - 14, cx + Math.cos(th) * md.a * esc.ka, cy - lado - 14 + Math.sin(th) * md.a * esc.ka, C.verde, 2.5, 'a');
    const yl = arr + 2; let x = 10; for(const [t, c] of [[`Peso ${f2(s.P)} N`, C.rojo], [`Normal ${f2(s.N)} N`, C.amarillo], [`Fricción ${f2(s.fr)} N`, C.naranja], ...(s.F_ > 0 ? [[`Empuje ${f2(s.F_)} N`, C.lila]] : [])]){
      g.font = '600 11.5px system-ui,sans-serif'; const w = g.measureText(t).width; if(x + w > W - 8){ x = 10; } texto(t, x, yl + (x === 10 && t.startsWith('Fric') && W < 330 ? 15 : 0) + 12, c, 11.5); x += w + 12; }
    if(!s.semueve) texto('No se mueve: la fricción gana', W / 2, H - 6, C.texto, 13, 'center', 700);
  }
  if(m === 'pendulo'){
    const L = s.L, ancho = Math.max(L * Math.sin(P(l).th0 * RAD), L * .35), anchoB = W < 420 ? 96 : 130, W0 = W;
    W = W0 - anchoB; const T = mundo({ minX: -ancho * 1.2, maxX: ancho * 1.2, minY: -.08 * L, maxY: L * 1.06 }, 10, 10, arr, 10); W = W0;
    const px0 = T.X(0), py0 = T.Y(L), x = L * Math.sin(q.th), y = L - L * Math.cos(q.th), px = T.X(x), py = T.Y(y), rb = Math.max(9, Math.min(16, T.s * .12));
    g.strokeStyle = C.linea; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(px0, py0); g.lineTo(px0, T.Y(0)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#3A2258'; g.fillRect(px0 - 30, py0 - 6, 60, 6); g.strokeStyle = C.texto; g.lineWidth = 2; g.beginPath(); g.moveTo(px0, py0); g.lineTo(px, py); g.stroke(); bola(px, py, rb, col);
    /* velocidad tangente al arco y aceleración (tangencial + al centro) */
    const tx = Math.cos(q.th), ty = Math.sin(q.th), sgn = Math.sign(q.w) || 0;
    flecha(px, py, px + tx * md.v * sgn * esc.kv, py - ty * md.v * sgn * esc.kv, C.azul, 2.5, 'v');
    const ax = md.at * Math.cos(q.th) - md.an * Math.sin(q.th), ay = md.at * Math.sin(q.th) + md.an * Math.cos(q.th);
    flecha(px, py, px + ax * esc.ka, py - ay * esc.ka, C.verde, 2.5, 'a');
    /* barras de energía */
    const bx = W - anchoB, top = arr + 22, bot = H - 34, E = [['Cin.', md.Ec, C.naranja], ['Pot.', md.Ep, C.lila], ['Total', md.Em, C.texto]], bw = (anchoB - 26) / 3;
    texto('Energía (J)', bx + anchoB / 2, arr + 10, C.suave, 11, 'center');
    E.forEach(([n, v, c], i) => { const x0 = bx + 8 + i * (bw + 5), h = (bot - top) * Math.max(0, v) / Math.max(1e-9, s.Etotal); g.fillStyle = c; g.fillRect(x0, bot - h, bw, h); texto(n, x0 + bw / 2, bot + 13, C.suave, 10, 'center'); texto(f2(v), x0 + bw / 2, bot + 26, C.texto, 10.5, 'center', 700); });
  }
  if(m === 'resorte'){
    const EQ = 1.5, xm = s.x0, T = mundo({ minX: -.2, maxX: EQ + xm + .5, minY: 0, maxY: .7 }, 36, 14, arr + 6, 14), y0 = T.Y(0);
    const lado = Math.max(22, Math.min(36, T.s * .3)), x = EQ + q.x, px = T.X(x), alto = y0 - lado / 2 - 1;
    g.fillStyle = '#3A2258'; g.fillRect(T.X(0) - 10, y0 - lado * 2.2, 10, lado * 2.2); g.strokeStyle = C.linea; g.lineWidth = 1; g.beginPath(); g.moveTo(6, y0 + .5); g.lineTo(W - 6, y0 + .5); g.stroke();
    g.strokeStyle = C.verde; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(T.X(EQ), y0 - lado * 2); g.lineTo(T.X(EQ), y0 + 6); g.stroke(); g.setLineDash([]); texto('equilibrio', T.X(EQ), y0 + 18, C.verde, 11, 'center');
    const x1 = T.X(0), x2 = px - lado / 2, n = 14; g.strokeStyle = C.suave; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, alto);
    for(let i = 1; i < n; i++) g.lineTo(x1 + (x2 - x1) * i / n, alto + (i % 2 ? -lado * .3 : lado * .3)); g.lineTo(x2, alto); g.stroke();
    g.fillStyle = col; g.fillRect(px - lado / 2, y0 - lado - 1, lado, lado); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(px - lado / 2, y0 - lado - 1, lado, lado);
    const top = y0 - lado - 12;
    flecha(px, top, px + md.v * esc.kv, top, C.azul, 3, 'v'); flecha(px, top - 16, px + md.a * esc.ka, top - 16, C.verde, 3, 'a');
    texto(`F = −k·x = ${f2(md.F)} N`, 10, arr + 10, C.rojo, 12, 'left', 700);
  }
  if(m === 'choque'){
    let a = Infinity, b = -Infinity; for(const p of s.puntos){ a = Math.min(a, p.x1, p.x2); b = Math.max(b, p.x1, p.x2); }
    const T = mundo({ minX: a - .5, maxX: b + .5, minY: 0, maxY: (b - a + 1) * .3 }, 30, 14, arr + 30, 14), y0 = T.Y(0);
    reglaX(T, { minX: a - .5, maxX: b + .5 }, pasoBonito(b - a, 5));
    const r1 = 9 + Math.min(11, s.m1 * 8), r2 = 9 + Math.min(13, s.m2 * 3), p1 = T.X(q.x1), p2 = T.X(q.x2);
    bola(p1, y0 - r1, r1, col); bola(p2, y0 - r2, r2, '#D8C8E8'); texto('1', p1, y0 - r1 + 4, '#170A26', 11, 'center', 800); texto('2', p2, y0 - r2 + 4, '#170A26', 11, 'center', 800);
    flecha(p1, y0 - 2 * r1 - 8, p1 + md.v1 * esc.kv, y0 - 2 * r1 - 8, C.azul, 3, 'v'); flecha(p2, y0 - 2 * r2 - 8, p2 + md.v2 * esc.kv, y0 - 2 * r2 - 8, C.azul, 3, 'v');
    if(Math.abs(md.a1) > 1e-9){ const ka = Math.min(W, H) * .18 / Math.max(Math.abs(md.a1), Math.abs(md.a2)); flecha(p1, y0 - 2 * r1 - 24, p1 + md.a1 * ka, y0 - 2 * r1 - 24, C.verde, 3, 'a'); flecha(p2, y0 - 2 * r2 - 24, p2 + md.a2 * ka, y0 - 2 * r2 - 24, C.verde, 3, 'a'); }
    texto(`antes: p = ${f2(s.pAntes)} kg·m/s · Ec = ${f2(s.EcAntes)} J`, 10, arr + 12, C.texto, 12);
    if(q.t >= s.tChoque) texto(`después: p = ${f2(s.pDespues)} kg·m/s · Ec = ${f2(s.EcDespues)} J`, 10, arr + 28, C.verde, 12);
  }
}

/* ═══ MEDIDAS EN VIVO ═══ sólo se reescribe el texto que cambió */
function pintarMedidas(){
  const box = tilesDe[S.modo]; if(!box) return; const ms = { A: enSerie('A', S.t), B: S.comparar ? enSerie('B', S.t) : null };
  for(const t of box._t){ for(const l of lados()){ const v = ms[l][t.campo], s = `<span>${fmt(v, t.dec)}</span><small>${t.uni}</small>`, el = l === 'A' ? t.a : t.b, k = l === 'A' ? 'ya' : 'yb';
    if(t[k] !== s){ t[k] = s; el.innerHTML = s; } } }
  const tt = S.modo === 'solar' ? `día ${fmt(ms.A.t, 0)} de ${fmt(S.sim.A.T, 0)}` : `t = ${fmt(S.t, 2)} s`; if($('#medT').textContent !== tt) $('#medT').textContent = tt;
}

/* ═══ GRÁFICAS ═══ el rango se calcula una vez con la serie completa: los ejes no brincan mientras corre */
function pintarGrafica(gr){
  if(!gr.W && !medirGrafica(gr)) return; const [, , , series, op = {}] = gr.def, ctx = gr.ctx, GW = gr.W, GH = gr.H, ls = lados(), xf = op.x;
  const solar = S.modo === 'solar', tx = (l) => solar ? (((S.t % S.sim[l].T) + S.sim[l].T) % S.sim[l].T) : Math.min(S.t, S.sim[l].tFin);
  if(!gr.rango){ let y0 = Infinity, y1 = -Infinity, x1 = 0;
    for(const l of ls) for(const q of S.sim[l].serie.pts){ for(const [f] of series){ const v = q[f]; if(v == null) continue; if(v < y0) y0 = v; if(v > y1) y1 = v; } x1 = Math.max(x1, xf ? q[xf] : q.t); }
    if(!op.libre){ y0 = Math.min(0, y0); y1 = Math.max(0, y1); } if(y1 - y0 < 1e-9){ y0 -= 1; y1 += 1; } const pad = (y1 - y0) * .08; y1 += pad; if(op.libre || y0 < 0) y0 -= pad;
    let esc = 1, ejeX = xf ? op.xNombre : 't (s)'; if(solar && x1 > 730){ esc = 1 / 365.25; ejeX = 't (años)'; } else if(solar) ejeX = 't (días)';
    gr.rango = { y0, y1, x1: x1 * esc, esc, ejeX }; }
  const { y0, y1, x1, esc, ejeX } = gr.rango;
  const izq = 40, der = 10, arr = 8, aba = 20, w = GW - izq - der, h = GH - arr - aba, X2 = (v) => izq + v * esc / Math.max(1e-9, x1) * w, Y2 = (v) => arr + (y1 - v) / (y1 - y0) * h;
  gr.izq = izq; gr.xMax = x1 / esc;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, GW, GH);
  ctx.strokeStyle = C.linea; ctx.lineWidth = 1; ctx.font = '600 10.5px system-ui,-apple-system,sans-serif'; ctx.fillStyle = C.suave;
  const py = pasoBonito(y1 - y0, h < 120 ? 3 : 4); ctx.textAlign = 'right';
  for(let v = Math.ceil(y0 / py) * py; v <= y1 + 1e-9; v += py){ const yy = Math.round(Y2(v)) + .5; ctx.beginPath(); ctx.moveTo(izq, yy); ctx.lineTo(GW - der, yy); ctx.stroke(); ctx.fillText(f2(Math.abs(v) < py * 1e-6 ? 0 : v), izq - 4, yy + 3.5); }
  const px = pasoBonito(x1, GW < 330 ? 3 : 5); ctx.textAlign = 'center'; ctx.font = '600 10.5px system-ui,sans-serif'; const anchoEje = ctx.measureText(ejeX).width;
  for(let v = 0; v <= x1 + 1e-9; v += px){ const xx = izq + v / Math.max(1e-9, x1) * w; if(xx > GW - der - anchoEje - 12) continue; ctx.fillText(f2(v), xx, GH - 5); }
  ctx.textAlign = 'right'; ctx.fillText(ejeX, GW - der, GH - 5);
  if(y0 < 0 && y1 > 0){ ctx.strokeStyle = 'rgba(201,182,218,.6)'; ctx.beginPath(); ctx.moveTo(izq, Math.round(Y2(0)) + .5); ctx.lineTo(GW - der, Math.round(Y2(0)) + .5); ctx.stroke(); }
  /* el instante que se ve */
  if(!xf && !solar && S.t > 0){ const xx = X2(S.t); ctx.strokeStyle = 'rgba(244,238,242,.28)'; ctx.beginPath(); ctx.moveTo(xx, arr); ctx.lineTo(xx, arr + h); ctx.stroke(); }
  for(const l of ls){ const sr = S.sim[l].serie, tl = tx(l), varias = series.length > 1;
    for(const [f, , c] of series){ ctx.strokeStyle = S.comparar && !varias ? LADO_COL[l] : c; ctx.lineWidth = 2.2; ctx.setLineDash(l === 'B' ? [6, 4] : []); ctx.beginPath(); let prim = true;
      for(const q of sr.pts){ if(q.t > tl + 1e-9) break; if(q[f] == null) continue; const xx = X2(xf ? q[xf] : q.t), yy = Y2(q[f]); prim ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy); prim = false; }
      const qn = enSerie(l, solar ? S.t : tl); if(qn[f] != null && tl > 0){ ctx.lineTo(X2(xf ? qn[xf] : qn.t), Y2(qn[f])); } ctx.stroke(); ctx.setLineDash([]);
      if(qn[f] != null && (tl > 0 || solar)){ ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(X2(xf ? qn[xf] : qn.t), Y2(qn[f]), 3.2, 0, 7); ctx.fill(); } } }
  /* leyenda (html, sólo si cambió) */
  const varias = series.length > 1, partes = [];
  if(varias) for(const [, nom, c] of series) partes.push(`<span><i style="background:${c}"></i>${nom}</span>`);
  if(S.comparar) for(const l of ls) partes.push(`<span style="color:${LADO_COL[l]}"><i class="${l === 'B' ? 'dash' : ''}" style="background:${LADO_COL[l]}"></i>${l} · ${nombreLado(l)}</span>`);
  const txt = partes.join(''); if(gr.legTxt !== txt){ gr.legTxt = txt; gr.leg.innerHTML = txt; gr.leg.classList.toggle('oculto', !txt); }
}

cargarSprites(new URL('medios/planetas/', import.meta.url).href).then(() => pintar());
/* ═══ TODO BOTÓN SE SIENTE ═══ al poner el dedo baja (y suena), al soltar rebota; al prenderse, brinca y suena a «sí»;
   al apagarse, a «no». Sin tocar cada botón: se escucha a toda la página. */
let apretado = null;
document.addEventListener('pointerdown', (e) => { SON.despertar(); const b = e.target.closest('button'); if(!b) return; apretado = b; b.classList.add('apretado'); SON.toque(); }, { passive: true });
const soltar = () => { if(!apretado) return; const b = apretado; apretado = null; b.classList.remove('apretado'); b.classList.remove('rebota'); void b.offsetWidth; b.classList.add('rebota'); };
document.addEventListener('pointerup', soltar, { passive: true }); document.addEventListener('pointercancel', soltar, { passive: true });
document.addEventListener('animationend', (e) => { const c = e.target.classList; if(e.animationName === 'rebota') c.remove('rebota'); if(e.animationName === 'niega') c.remove('niega'); if(e.animationName === 'prende') c.remove('prende'); if(e.animationName === 'salta') c.remove('salta'); });
/* lo que se prende o se apaga, brinca (se ve en la clase «on», la ponga quien la ponga) */
new MutationObserver((ms) => { for(const m of ms){ const b = m.target; if(b.tagName !== 'BUTTON') continue; const on = b.classList.contains('on'), antes = (m.oldValue || '').split(' ').includes('on');
  if(on && !antes){ b.classList.add('prende'); if(b === apretado || b.matches(':hover')) SON.prende(); } else if(!on && antes && b.matches(':hover')) SON.apaga(); } })
  .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
{ const si = SON.sonando(); $('#sonido').classList.toggle('on', si); $('#sonido').setAttribute('aria-pressed', si); $('#sonido').textContent = si ? 'Sonido' : 'Sin sonido'; }
crearControles(); medirLienzo();
cambiarModo('parabolico');
window.__fisica = { S, TEMAS, E3, pintar, lanzar, cambiarModo, alternarComparar, elegirLado, preparar, enSerie, grafs };

/* ═══ TECLADO (para la computadora) ═══ Espacio o Enter lanza · L lento · B borra · C compara · X cambia de A a B ·
   ↑↓ o 1-0 cambian de tema. Si el foco está en un deslizador, las flechas son suyas (mueven el valor), no del tema. */
addEventListener('keydown', (e) => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const enRango = e.target.matches?.('input[type=range]'), enBoton = e.target.matches?.('button');
  const k = e.key.toLowerCase();
  if(k === ' ' || (k === 'enter' && !enBoton)){ e.preventDefault(); lanzar(); return; }
  if(k === 'l'){ ponerVel(VELS[(VELS.indexOf(S.vel) + 1) % VELS.length]); SON.toque(); return; }
  if(k === 'b'){ $('#borrar').click(); return; }
  if(k === 'c'){ alternarComparar(); return; }
  if(k === 'x' && S.comparar){ elegirLado(S.lado === 'A' ? 'B' : 'A'); return; }
  if(!enRango && (k === 'arrowdown' || k === 'arrowup')){ e.preventDefault(); const i = LISTA.indexOf(S.modo) + (k === 'arrowdown' ? 1 : -1); cambiarModo(LISTA[(i + LISTA.length) % LISTA.length]); $(`#temas [data-modo="${S.modo}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
  if(/^[0-9]$/.test(k)){ cambiarModo(LISTA[(+k + 9) % 10]); }
});
[...$('#temas').children].forEach((b, i) => { if(i < 10) b.title = `Tecla ${(i + 1) % 10}`; });

/* ═══ INSTALAR COMO APP ═══ en Chrome y Edge de la computadora queda como programa con su ícono y abre sin internet.
   El botón sale sólo cuando el navegador lo permite; en el iPhone es Compartir → Agregar a inicio. */
let pideInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pideInstalar = e; $('#instalar').classList.remove('oculto'); });
$('#instalar').onclick = async () => { if(!pideInstalar) return; pideInstalar.prompt(); await pideInstalar.userChoice.catch(() => {}); pideInstalar = null; $('#instalar').classList.add('oculto'); };
addEventListener('appinstalled', () => $('#instalar').classList.add('oculto'));
if('serviceWorker' in navigator && !navigator.webdriver) navigator.serviceWorker.register('sw.js').catch(() => {});   /* para las pruebas */
