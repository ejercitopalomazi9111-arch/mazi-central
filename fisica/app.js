/* SIMULADOR DE FÍSICA PARA TELÉFONO (Carlos, 30 nov: «termina el simulador, pero la app para teléfono… no solamente en
   VR, sino también en app normal»). Los mismos 10 temas de Mazi VR con EL MISMO MOTOR (../vr/fisica/motor.js, probado en
   vr/pruebas-fisica.mjs): aquí sólo cambia la pantalla, 2D y para el dedo.
   · Cada tiro deja su rastro de su color y su marca donde cayó (hasta 5) para comparar, como en la VR.
   · Nada se dibuja antes: el rastro y la gráfica aparecen conforme pasa el tiempo.
   · Los controles se crean UNA vez y sólo se muestran, ocultan o repintan (regla 13: cero parpadeo). */
import { PLANETAS, VISTAS, periodoDias, posicion, simSolar, dibujarSolar, cargarSprites, marco } from '../vr/fisica/solar.js';
import { estado, resumen, trayectoria, simular, enInstante, enTiempo, circular, plano, pendulo, resorte, choque, OBJETOS, LUGARES } from '../vr/fisica/motor.js';

const RAD = Math.PI / 180;
const C = { fondo: '#1C0E30', linea: '#3E2862', suave: '#C9B6DA', texto: '#F4EEF2', naranja: '#F7A23B', azul: '#5BC0EB', verde: '#9BE564', rojo: '#FF5A6E', lila: '#C77DFF', morado: '#AC27FF' };
const COLORES = ['#F7A23B', '#5BC0EB', '#9BE564', '#FF5A6E', '#C77DFF'];
const f2 = (n) => (Math.abs(n) >= 100 ? n.toFixed(0) : Math.abs(n) >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1');
const $ = (s) => document.querySelector(s);
const AIRES = [[0, 'Sin aire'], [1, 'Normal'], [5, 'Espeso'], [25, 'Muy espeso']];
const TIROS = ['parabolico', 'vertical', 'caida'];

/* ═══ LOS TEMAS ═══ params: [clave, nombre, mín, máx, paso, unidad, valor] */
const TEMAS = {
  parabolico: { nombre: 'Tiro parabólico', params: [['v0', 'Velocidad', 1, 30, 1, 'm/s', 15], ['angulo', 'Ángulo', 5, 85, 5, '°', 45], ['h', 'Altura', 0, 20, 1, 'm', 0]], tiro: true },
  vertical: { nombre: 'Tiro vertical', params: [['v0', 'Velocidad', 1, 30, 1, 'm/s', 15], ['h', 'Altura', 0, 20, 1, 'm', 0]], tiro: true },
  caida: { nombre: 'Caída libre', params: [['h', 'Altura', 1, 60, 1, 'm', 20]], tiro: true },
  mrua: { nombre: 'MRUA', params: [['v0', 'Velocidad inicial', 0, 20, 1, 'm/s', 2], ['a', 'Aceleración', -5, 5, .5, 'm/s²', 1.5]], linea: true },
  mru: { nombre: 'MRU', params: [['v', 'Velocidad', .5, 10, .5, 'm/s', 3]], linea: true },
  circular: { nombre: 'Circular (MCU)', params: [['r', 'Radio', .5, 5, .5, 'm', 2], ['T', 'Periodo', 1, 10, .5, 's', 4]] },
  plano: { nombre: 'Plano inclinado', params: [['ang', 'Ángulo', 0, 60, 5, '°', 30], ['mu', 'Fricción μ', 0, 1, .05, '', .2], ['F', 'Empuje', 0, 50, 5, 'N', 0]], lugar: true, objeto: true },
  pendulo: { nombre: 'Péndulo y energía', params: [['L', 'Largo', .5, 5, .5, 'm', 2], ['th0', 'Ángulo', 5, 80, 5, '°', 30]], lugar: true, objeto: true },
  resorte: { nombre: 'Resorte (Hooke)', params: [['k', 'Constante k', 5, 200, 5, 'N/m', 40], ['x0', 'Estirado', .1, 1, .1, 'm', .4]], objeto: true },
  solar: { nombre: 'Sistema solar', params: [['vel', 'Velocidad del tiempo', 1, 365, 1, 'días/s', 20], ['ms', 'Masa del Sol', .5, 3, .1, '×', 1]], solar: true },
  choque: { nombre: 'Choques', params: [['v1', 'Velocidad 1', 0, 10, 1, 'm/s', 3], ['m2', 'Masa del 2', .1, 5, .1, 'kg', 1], ['v2', 'Velocidad 2', -5, 5, 1, 'm/s', 0]], objeto: true, rebote: 'Al chocar' },
};
for(const k of TIROS) Object.assign(TEMAS[k], { lugar: true, objeto: true, aire: true, rebote: 'Al caer' });

{ const sol = TEMAS.solar; delete TEMAS.solar; TEMAS.solar = sol; }
const S = { modo: 'parabolico', planeta: 'tierra', vista: 0, objeto: 'balon', lugar: 'tierra', aire: 1, rebote: true, lento: false, p: {}, sim: null, t: 0, corriendo: false, rastros: [], grafica: 0 };
for(const [m, T] of Object.entries(TEMAS)) S.p[m] = Object.fromEntries(T.params.map((q) => [q[0], q[6]]));
const ctxSim = () => { const L = LUGARES[S.lugar], o = OBJETOS[S.objeto]; return { g: L.g, rho: L.rho * AIRES[S.aire][0], objeto: o, m: o.m, rebote: S.rebote }; };

/* ═══ LAS CUENTAS (todas del motor) ═══ cada sim trae puntos con t y lo que se dibuja; tFin; y lo de la tarjeta */
function calcular(){
  const m = S.modo, p = S.p[m], c = ctxSim();
  if(m === 'solar') return simSolar(S.planeta, p.ms);
  if(TIROS.includes(m)){
    const r = simular(m, { ...p, g: c.g, rho: c.rho, objeto: c.objeto, rebote: c.rebote });
    const sinAire = c.rho > 0 ? simular(m, { ...p, g: c.g, rho: 0, objeto: c.objeto, rebote: false }) : null;
    return { ...r, tFin: r.puntos.at(-1).t, sinAire, resumen: resumen(m, { ...p, g: c.g }) };
  }
  if(m === 'mru' || m === 'mrua'){
    const res = resumen(m, p), tFin = m === 'mrua' && res.tAlto ? Math.min(8, res.tAlto + 1) : 5;
    return { puntos: trayectoria(m, p, 300, tFin).map((q) => ({ ...q, v: q.vx })), tFin, resumen: res };
  }
  if(m === 'circular'){ const s = circular({ r: p.r, T: p.T }); return { ...s, tFin: s.tVuelo }; }
  if(m === 'plano'){ const L = 5, s = plano({ angulo: p.ang, mu: p.mu, m: c.m, F: p.F, L, g: c.g }); return { ...s, L, th: p.ang * RAD, F_: p.F, tFin: s.tVuelo }; }
  if(m === 'pendulo'){ const s = pendulo({ L: p.L, angulo: p.th0, m: c.m, g: c.g }); return { ...s, L: p.L, tFin: s.tVuelo }; }
  if(m === 'resorte'){ const s = resorte({ k: p.k, m: c.m, x0: p.x0 }); return { ...s, x0: p.x0, tFin: s.tVuelo }; }
  if(m === 'choque'){ const s = choque({ m1: c.m, m2: p.m2, v1: p.v1, v2: p.v2, pegan: !c.rebote }); return { ...s, m1: c.m, m2: p.m2, pegan: !c.rebote, tFin: s.tVuelo }; }
}
const enT = (t) => S.modo === 'solar' ? solarEn(t) : TIROS.includes(S.modo) ? enInstante(S.sim, t) : enTiempo(S.sim, t);

/* el punto de la gráfica del sistema solar: la vuelta se repite, así que se lee el tiempo módulo el año del planeta */
const solarEn = (t) => { const s = S.sim, tt = ((t % s.T) + s.T) % s.T, q = posicion(s.p, tt, { ms: S.p.solar.ms }); return { t: tt, r: q.r, v: q.v }; };
const fechaDe = (dias) => new Date(Date.now() + dias * 864e5).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const anios = (d) => d >= 730 ? `${f2(d / 365.25)} años` : `${f2(d)} días`;

/* ═══ LO QUE DICE LA TARJETA ═══ */
function resultados(){
  const s = S.sim, m = S.modo, o = OBJETOS[S.objeto].nombre, L = LUGARES[S.lugar].nombre;
  if(m === 'solar'){ const p = s.p, luz = p.a * 499.005 / 60;
    return [`${p.nombre}: a ${f2(p.a)} UA (${f2(p.a * 149.6)} millones de km)`, `su año dura ${anios(s.T)}${S.p.solar.ms !== 1 ? ' (con el Sol real: ' + anios(periodoDias(p)) + ')' : ''}`,
      `rapidez media ${f2(s.vm)} km/s`, `más cerca ${f2(s.rp)} UA a ${f2(s.vp)} km/s · más lejos ${f2(s.ra)} UA a ${f2(s.va)} km/s`,
      `gravedad en su superficie ${f2(p.g)} m/s²`, `la luz del Sol tarda ${luz >= 60 ? f2(luz / 60) + ' h' : f2(luz) + ' min'} en llegar`]; }
  if(TIROS.includes(m)){
    const r = [`${o} en ${L}`, `tardó ${f2(s.tPrimero)} s en tocar el piso`];
    if(m === 'parabolico') r.push(`alcance ${f2(s.primero)} m`);
    if(m !== 'caida') r.push(`altura máxima ${f2(s.hMax)} m`);
    r.push(`llegó a ${f2(s.vFinal)} m/s`);
    if(s.sinAire) r.push(`sin aire: ${m === 'parabolico' ? 'alcance ' + f2(s.sinAire.primero) + ' m, ' : ''}${f2(s.sinAire.tPrimero)} s`);
    if(s.botes) r.push(`rebotó ${s.botes} ${s.botes === 1 ? 'vez' : 'veces'}`);
    return r;
  }
  if(m === 'mru') return [`v = ${f2(S.p.mru.v)} m/s, siempre la misma`, `en 5 s recorre ${f2(S.p.mru.v * 5)} m`];
  if(m === 'mrua'){ const p = S.p.mrua, r = [`v₀ = ${f2(p.v0)} m/s · a = ${f2(p.a)} m/s²`];
    if(s.resumen.tAlto) r.push(`se detiene a los ${f2(s.resumen.tAlto)} s`, `frenó en ${f2(s.resumen.distanciaAlto)} m`);
    else r.push(`a los 5 s va a ${f2(p.v0 + p.a * 5)} m/s`, `recorrió ${f2(p.v0 * 5 + .5 * p.a * 25)} m`);
    return r; }
  if(m === 'circular') return [`v = ${f2(s.v)} m/s`, `ω = ${f2(s.w)} rad/s`, `a centrípeta = ${f2(s.ac)} m/s²`, `f = ${f2(s.f)} Hz`];
  if(m === 'plano') return s.semueve ? [`${o}: a = ${f2(s.a)} m/s²`, `bajó ${s.L} m en ${f2(s.tBajar)} s`, `llegó a ${f2(s.vFin)} m/s`, `peso ${f2(s.P)} N · normal ${f2(s.N)} N · fricción ${f2(s.fr)} N`] : [`${o}: no se mueve`, `la fricción (hasta ${f2(s.fr)} N) gana`, 'sube el ángulo o baja μ'];
  if(m === 'pendulo') return [`periodo ${f2(s.T)} s`, `con la fórmula 2π√(L/g): ${f2(s.T0)} s`, `v máx. ${f2(s.vMax)} m/s`, `energía ${f2(s.Etotal)} J, siempre la misma`];
  if(m === 'resorte') return [`fuerza inicial ${f2(s.F0)} N`, `periodo ${f2(s.T)} s`, `energía del resorte ${f2(s.Ep)} J`, `v máx. ${f2(s.vMax)} m/s`];
  if(m === 'choque') return !s.chocan ? ['No alcanzan a chocar', 'sube la velocidad 1'] : [`${s.pegan ? 'Se pegan' : 'Rebotan'}: v₁′ = ${f2(s.u1)} m/s`, `v₂′ = ${f2(s.u2)} m/s`, `p antes ${f2(s.pAntes)} = p después ${f2(s.pDespues)} kg·m/s`, s.pegan ? `se pierden ${f2(s.EcAntes - s.EcDespues)} J de energía` : 'la energía también se conserva'];
}
function formula(){
  const s = S.sim; if(S.modo === 'solar') return 'T² = a³  (T en años, a en UA)\nv = √(G·M·(2/r − 1/a))     F = G·M·m / r²'; if(s.formula) return s.formula; const r = s.resumen || {};
  return [r.formula, r.formulaV].filter(Boolean).join('\n');
}

/* ═══ GRÁFICAS ═══ [título, eje y, series [[f, color, nombre]], con negativos] */
function graficas(){
  const m = S.modo, vel = (q) => Math.hypot(q.vx ?? q.v ?? 0, q.vy ?? 0);
  if(TIROS.includes(m)) return [['Altura contra tiempo', 'y (m)', [[(q) => q.y, C.naranja, 'altura']]], ['Rapidez contra tiempo', 'v (m/s)', [[vel, C.azul, 'rapidez']]]]
    .concat(m === 'parabolico' ? [['Trayectoria (y contra x)', 'y (m)', [[(q) => q.y, C.verde, 'y']], false, (q) => q.x, 'x (m)']] : []);
  if(m === 'mru' || m === 'mrua') return [['Posición contra tiempo', 'x (m)', [[(q) => q.x, C.naranja, 'x']]], ['Velocidad contra tiempo', 'v (m/s)', [[(q) => q.vx, C.azul, 'v']], true]];
  if(m === 'circular') return [['Posición contra tiempo', 'x, y (m)', [[(q) => q.x, C.naranja, 'x'], [(q) => q.y, C.azul, 'y']], true]];
  if(m === 'plano') return [['Velocidad contra tiempo', 'v (m/s)', [[(q) => q.v, C.azul, 'v']]], ['Distancia contra tiempo', 's (m)', [[(q) => q.s, C.naranja, 'recorrido']]]];
  if(m === 'pendulo') return [['Energía contra tiempo', 'E (J)', [[(q) => q.Ec, C.naranja, 'cinética'], [(q) => q.Ep, C.lila, 'potencial'], [(q) => q.Ec + q.Ep, C.texto, 'total']]]];
  if(m === 'resorte') return [['Posición contra tiempo', 'x (m)', [[(q) => q.x, C.naranja, 'x']], true], ['Fuerza contra tiempo', 'F (N)', [[(q) => q.F, C.rojo, 'F = −kx']], true]];
  /* sin forzar el cero: así se ve que la órbita es elipse (más cerca = más rápido). Los lentos, en años */
  if(m === 'solar'){ const largo = S.sim.T > 730, fx = largo ? (q) => q.t / 365.25 : null, ex = largo ? 't (años)' : 't (días)';
    return [['Distancia al Sol contra tiempo', 'r (UA)', [[(q) => q.r, C.naranja, 'distancia']], true, fx, ex], ['Rapidez contra tiempo', 'v (km/s)', [[(q) => q.v, C.azul, 'rapidez']], true, fx, ex]]; }
  if(m === 'choque') return [['Velocidades contra tiempo', 'v (m/s)', [[(q) => q.v1, C.naranja, 'objeto 1'], [(q) => q.v2, C.azul, 'objeto 2']], true]];
}

/* ═══ LOS CONTROLES (se crean una vez) ═══ */
const filas = {};
function crearControles(){
  const nav = $('#temas');
  for(const [k, T] of Object.entries(TEMAS)){
    const b = document.createElement('button'); b.textContent = T.nombre; b.dataset.modo = k; b.onclick = () => cambiarModo(k); nav.append(b);
    const box = document.createElement('div'); box.dataset.modo = k;
    for(const [clave, nom, mn, mx, paso, uni] of T.params){
      const f = document.createElement('div'); f.className = 'param'; const id = `p-${k}-${clave}`;
      f.innerHTML = `<label for="${id}">${nom}</label><output></output><input id="${id}" type="range" min="${mn}" max="${mx}" step="${paso}">`;
      const inp = f.querySelector('input'), out = f.querySelector('output'); inp.value = S.p[k][clave]; out.textContent = `${f2(+inp.value)} ${uni}`.trim();
      inp.oninput = () => { S.p[k][clave] = +inp.value; out.textContent = `${f2(+inp.value)} ${uni}`.trim(); preparar(); };
      box.append(f);
    }
    $('#params').append(box); filas[k] = box;
  }
  const chips = (cont, lista, clave) => lista.forEach(([v, nom]) => { const b = document.createElement('button'); b.textContent = nom; b.dataset.v = v;
    b.onclick = () => { S[clave] = clave === 'aire' || clave === 'vista' ? +v : v; if(clave === 'planeta') verPlaneta(); marcarChips(); preparar(); }; $(cont).append(b); });
  chips('#objetos', Object.entries(OBJETOS).map(([k, o]) => [k, o.nombre]), 'objeto');
  chips('#lugares', Object.entries(LUGARES).map(([k, l]) => [k, l.nombre]), 'lugar');
  chips('#aires', AIRES.map(([v, n], i) => [i, n]), 'aire');
  chips('#planetas', Object.entries(PLANETAS).map(([k, p]) => [k, p.nombre]), 'planeta');
  chips('#vistas', VISTAS.map(([, n], i) => [i, n]), 'vista');
  $('#rebote').onclick = () => { S.rebote = !S.rebote; marcarChips(); preparar(); };
  $('#lanzar').onclick = lanzar;
  $('#lento').onclick = () => { S.lento = !S.lento; $('#lento').classList.toggle('on', S.lento); $('#lento').setAttribute('aria-pressed', S.lento); };
  $('#borrar').onclick = () => { S.rastros = []; if(S.modo === 'solar') S.t = 0; preparar(); };
  /* tocar un planeta en la escena lo elige */
  cv.addEventListener('click', (e) => { if(S.modo !== 'solar' || !donde) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let mejor = null, dm = 28; for(const [k, [px, py, r]] of Object.entries(donde)){ const d = Math.hypot(px - x, py - y) - r; if(d < dm){ dm = d; mejor = k; } }
    if(mejor && mejor !== S.planeta){ S.planeta = mejor; marcarChips(); preparar(); } });
}
function marcarChips(){
  for(const [cont, clave] of [['#objetos', 'objeto'], ['#lugares', 'lugar'], ['#aires', 'aire'], ['#planetas', 'planeta'], ['#vistas', 'vista']])
    for(const b of $(cont).children) b.classList.toggle('on', String(S[clave]) === b.dataset.v);
  const T = TEMAS[S.modo]; $('#rebote').classList.toggle('on', S.rebote); $('#rebote').setAttribute('aria-pressed', S.rebote);
  $('#rebote').textContent = S.modo === 'choque' ? (S.rebote ? 'Rebotan' : 'Se pegan') : (S.rebote ? 'Con rebote' : 'Sin rebote');
  $('#reboteTit').textContent = T.rebote || 'Rebote';
  /* en la Luna no hay aire: los botones del aire se ven pero no cambian nada, y se dice */
}
function cambiarModo(k){
  if(k === S.modo) return; cancelAnimationFrame(rafa); rafa = 0; S.modo = k; S.rastros = []; S.grafica = 0; medir();
  for(const b of $('#temas').children) b.classList.toggle('on', b.dataset.modo === k);
  for(const [m, box] of Object.entries(filas)) box.classList.toggle('oculto', m !== k);
  const T = TEMAS[k]; $('#gObjeto').classList.toggle('oculto', !T.objeto); $('#gLugar').classList.toggle('oculto', !T.lugar);
  $('#gAire').classList.toggle('oculto', !T.aire); $('#gRebote').classList.toggle('oculto', !T.rebote);
  $('#gPlaneta').classList.toggle('oculto', !T.solar); $('#gVista').classList.toggle('oculto', !T.solar);
  $('#borrarTxt').textContent = T.solar ? 'Hoy' : 'Borrar';
  if(T.solar){ S.t = 0; S.corriendo = true; } else S.corriendo = false;
  textoLanzar();
  marcarChips(); armarBotonesGrafica(); preparar();
}
function armarBotonesGrafica(){
  const box = $('#grafBotones'), G = graficas() || [];
  while(box.children.length < 3){ const b = document.createElement('button'); b.onclick = () => { S.grafica = +b.dataset.i; marcarGrafica(); pintar(); }; box.append(b); }
  [...box.children].forEach((b, i) => { b.dataset.i = i; b.classList.toggle('oculto', G.length < 2 || i >= G.length); if(G[i]) b.textContent = G[i][0].split(' contra')[0].replace('Trayectoria (y', 'Trayectoria').replace(' x)', ''); });
  marcarGrafica();
}
function marcarGrafica(){ [...$('#grafBotones').children].forEach((b, i) => b.classList.toggle('on', i === S.grafica)); }

/* si el planeta elegido no cabe en la vista, se abre la que sí lo enseña */
function verPlaneta(){ const p = PLANETAS[S.planeta]; if(VISTAS[S.vista][0] === 'interiores' && p.a > 2) S.vista = 1; }
const textoLanzar = () => { $('#lanzarTxt').textContent = TEMAS[S.modo].solar ? (S.corriendo ? 'Pausa' : 'Seguir') : TEMAS[S.modo].tiro ? 'Lanzar' : 'Empezar'; };

/* ═══ PREPARAR, LANZAR Y EL RELOJ ═══ */
function preparar(){
  /* en el sistema solar mover un control NO detiene ni regresa el tiempo: el sistema sigue girando */
  const solar = S.modo === 'solar';
  S.sim = calcular(); if(!solar){ S.t = 0; S.corriendo = false; } $('#lanzar').disabled = false;
  if(solar){ andar(); if(VISTAS[S.vista][0] === 'interiores' && PLANETAS[S.planeta].a > 2) S.vista = 1; }
  const r = resultados(), ul = $('#resultado');
  while(ul.children.length < r.length) ul.append(document.createElement('li'));
  [...ul.children].forEach((li, i) => { li.classList.toggle('oculto', i >= r.length); if(r[i]) li.textContent = r[i]; });
  $('#formula').textContent = formula();
  const L = LUGARES[S.lugar]; $('#nota').textContent = solar ? 'Distancias y órbitas reales (los tamaños de los planetas no: no se verían). Arranca con los planetas donde están hoy. Lo morado es el área que barre en 1/16 de su año: siempre la misma (2.ª ley de Kepler). Texturas: Solar System Scope, CC BY 4.0.' : TEMAS[S.modo].aire && L.rho === 0 && S.aire > 0 ? `En ${L.nombre} no hay aire: cae igual que sin aire.` : TEMAS[S.modo].lugar ? `${L.nombre}: g = ${f2(L.g)} m/s²` : '';
  pintar();
}
/* el sistema solar anda solo: el reloj corre aunque esté en pausa (los planetas siguen girando sobre sí mismos) */
function andar(){ if(rafa && S.modo === 'solar') return; ultimo = performance.now(); cancelAnimationFrame(rafa); rafa = requestAnimationFrame(paso); }
function lanzar(){ if(S.modo === 'solar'){ S.corriendo = !S.corriendo; textoLanzar(); andar(); return; }
  if(S.corriendo) return; S.sim = calcular(); S.t = 0; S.corriendo = true; $('#lanzar').disabled = true; ultimo = performance.now(); cancelAnimationFrame(rafa); rafa = requestAnimationFrame(paso); }
function paso(ahora){
  const dt = Math.min(.05, (ahora - ultimo) / 1000) * (S.lento ? .25 : 1); ultimo = ahora;
  if(S.modo === 'solar'){ if(S.corriendo) S.t += dt * S.p.solar.vel; pintar(); rafa = requestAnimationFrame(paso); return; }
  S.t = Math.min(S.sim.tFin, S.t + dt);
  pintar();
  if(S.t >= S.sim.tFin){ S.corriendo = false; rafa = 0; $('#lanzar').disabled = false; guardarRastro(); pintar(); return; }
  rafa = requestAnimationFrame(paso);
}
function guardarRastro(){
  if(!TEMAS[S.modo].tiro && !TEMAS[S.modo].linea) return;
  const pts = S.sim.puntos.filter((_, i, a) => i % 3 === 0 || i === a.length - 1).map((q) => [q.x, q.y]);
  S.rastros.push({ pts, color: COLORES[S.rastros.length % COLORES.length], cae: TIROS.includes(S.modo) ? S.sim.primero : null, nombre: OBJETOS[S.objeto].nombre });
  if(S.rastros.length > 5) S.rastros.shift();
}

/* ═══ DIBUJO ═══ */
const cv = $('#escena'), g = cv.getContext('2d'), cg = $('#grafica'), gg = cg.getContext('2d');
let W = 0, H = 0, GW = 0, GH = 0, DPR = 1;
let ultimo = 0, rafa = 0;
const PC = matchMedia('(min-width:1100px) and (min-height:600px)');
function medir(){
  DPR = Math.min(2, window.devicePixelRatio || 1);
  /* en computadora el alto lo pone el acomodo (pantalla completa); en el teléfono sale del ancho */
  const pc = PC.matches;
  const ajusta = (c, alto) => { if(pc) c.style.height = ''; const w = c.clientWidth, h = pc ? Math.max(120, c.clientHeight) : alto(w);
    /* asignar width BORRA el lienzo aunque sea el mismo número (regla 12): sólo si cambió */
    if(Math.round(w * DPR) !== c.width || Math.round(h * DPR) !== c.height){ c.width = Math.round(w * DPR); c.height = Math.round(h * DPR); }
    if(!pc) c.style.height = h + 'px'; return [w, h]; };
  [W, H] = ajusta(cv, (w) => S.modo === 'solar' ? Math.round(Math.min(560, Math.max(280, w * .95))) : Math.round(Math.min(440, Math.max(230, w * .62))));
  [GW, GH] = ajusta(cg, (w) => Math.round(Math.min(260, Math.max(170, w * .45))));
}
const ro = new ResizeObserver(() => { medir(); pintar(); }); ro.observe(cv); ro.observe(cg);
PC.addEventListener('change', () => { medir(); pintar(); });

const pasoBonito = (rango, n = 5) => { const b = rango / n, p = 10 ** Math.floor(Math.log10(b)), f = b / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
function flecha(x1, y1, x2, y2, color, ancho = 3){
  const L = Math.hypot(x2 - x1, y2 - y1); if(L < 4) return; const a = Math.atan2(y2 - y1, x2 - x1), s = 7 + ancho * 1.5;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = ancho; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * s * .6, y2 - Math.sin(a) * s * .6); g.stroke();
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - s * Math.cos(a - .45), y2 - s * Math.sin(a - .45)); g.lineTo(x2 - s * Math.cos(a + .45), y2 - s * Math.sin(a + .45)); g.closePath(); g.fill();
}
function bola(x, y, r, color){ g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.stroke(); }
function texto(t, x, y, color = C.suave, tam = 12, al = 'left'){ g.fillStyle = color; g.font = `600 ${tam}px system-ui,-apple-system,sans-serif`; g.textAlign = al; g.fillText(t, x, y); }

/* marco de mundo → pantalla: m = { minX, maxX, minY, maxY } con márgenes y la misma escala en x y y */
function mundo(m, abajo = 34, izq = 30){
  const ancho = W - izq - 16, alto = H - abajo - 18, sx = ancho / Math.max(1e-6, m.maxX - m.minX), sy = alto / Math.max(1e-6, m.maxY - m.minY), s = Math.min(sx, sy);
  const ox = izq + (ancho - (m.maxX - m.minX) * s) / 2 - m.minX * s, oy = H - abajo + m.minY * s;
  return { X: (x) => ox + x * s, Y: (y) => oy - y * s, s };
}
function regla(T, m, cada){
  g.strokeStyle = C.linea; g.lineWidth = 1; const y0 = T.Y(0);
  g.beginPath(); g.moveTo(8, y0 + .5); g.lineTo(W - 8, y0 + .5); g.stroke();
  for(let x = Math.ceil(m.minX / cada) * cada; x <= m.maxX + 1e-9; x += cada){ const px = T.X(x); g.beginPath(); g.moveTo(px, y0); g.lineTo(px, y0 + 5); g.stroke(); texto(f2(x), px, y0 + 18, C.suave, 11, 'center'); }
  texto('m', W - 12, y0 + 18, C.suave, 11, 'right');
}

/* tiro vertical y caída: lo que importa es la altura, así que la regla va de pie a la izquierda */
function reglaV(T, M){
  g.strokeStyle = C.linea; g.lineWidth = 1; const y0 = T.Y(0), x0 = 26;
  g.beginPath(); g.moveTo(8, y0 + .5); g.lineTo(W - 8, y0 + .5); g.stroke();
  g.beginPath(); g.moveTo(x0 + .5, T.Y(M.maxY)); g.lineTo(x0 + .5, y0); g.stroke();
  const cada = pasoBonito(M.maxY, 5);
  for(let y = 0; y <= M.maxY + 1e-9; y += cada){ const py = T.Y(y); g.beginPath(); g.moveTo(x0, py); g.lineTo(x0 + 6, py); g.stroke(); texto(f2(y), x0 - 4, py + 4, C.suave, 11, 'right'); }
  texto('altura (m)', x0 + 10, 14, C.suave, 11);
}
let donde = null;
function pintar(){
  if(!S.sim || !W) return;
  if(S.modo === 'solar'){ g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#0C0618'; g.fillRect(0, 0, W, H);
    donde = dibujarSolar(g, W, H, S, performance.now(), C); const q = posicion(S.sim.p, S.t, { ms: S.p.solar.ms });
    $('#lectura').textContent = `${fechaDe(S.t)} · ${S.sim.p.nombre} a ${f2(q.r)} UA · ${f2(q.v)} km/s`; pintarGrafica(); return; }
  const m = S.modo, s = S.sim, q = enT(S.t);
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = C.fondo; g.fillRect(0, 0, W, H);
  const o = OBJETOS[S.objeto], col = o.color;
  if(TEMAS[m].tiro){
    /* el marco crece con lo más lejos y lo más alto de los tiros que hay en pantalla, para compararlos con la misma regla */
    let mx = Math.max(8, ...S.rastros.map((r) => Math.max(...r.pts.map((p) => p[0]))), ...s.puntos.map((p) => p.x)), my = Math.max(4, ...S.rastros.map((r) => Math.max(...r.pts.map((p) => p[1]))), ...s.puntos.map((p) => p.y));
    if(m !== 'parabolico') mx = Math.max(4, my * .5);
    const M = { minX: m === 'parabolico' ? 0 : -mx / 2, maxX: m === 'parabolico' ? mx * 1.06 : mx / 2, minY: 0, maxY: my * 1.12 }, T = mundo(M);
    if(m === 'parabolico') regla(T, M, pasoBonito(M.maxX - M.minX, W < 500 ? 4 : 7)); else reglaV(T, M);
    const dX = 0;
    S.rastros.forEach((r, i) => { g.strokeStyle = r.color; g.globalAlpha = .55; g.lineWidth = 2.5; g.beginPath(); r.pts.forEach(([x, y], j) => j ? g.lineTo(T.X(x + dX), T.Y(y)) : g.moveTo(T.X(x + dX), T.Y(y))); g.stroke(); g.globalAlpha = 1;
      if(r.cae != null && m === 'parabolico'){ const px = T.X(r.cae); g.fillStyle = r.color; g.fillRect(px - 1.5, T.Y(0) - 10, 3, 10); texto(`${r.nombre} ${f2(r.cae)} m`, px, T.Y(0) - 14 - i * 13, r.color, 11, 'center'); } });
    /* el rastro de este tiro, hasta donde va */
    if(S.t > 0){ g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); let prim = true; for(const p of s.puntos){ if(p.t > S.t) break; prim ? g.moveTo(T.X(p.x), T.Y(p.y)) : g.lineTo(T.X(p.x), T.Y(p.y)); prim = false; } g.lineTo(T.X(q.x), T.Y(q.y)); g.stroke(); }
    if((S.p[m].h ?? 0) > 0){ g.fillStyle = '#3A2258'; const ph = T.Y(S.p[m].h), px = T.X(0); g.fillRect(px - 22, ph, 22, T.Y(0) - ph); }
    const rP = Math.max(7, Math.min(14, W / 50)); bola(T.X(q.x), T.Y(q.y) - rP * .2, rP, col);
    if(S.t > 0 && S.t < s.tFin) flecha(T.X(q.x), T.Y(q.y), T.X(q.x) + q.vx * 3, T.Y(q.y) - q.vy * 3, C.texto, 2);
    $('#lectura').textContent = `t ${f2(q.t)} s · ${m === 'parabolico' ? `x ${f2(q.x)} m · ` : ''}altura ${f2(q.y)} m · v ${f2(Math.hypot(q.vx, q.vy))} m/s`;
  } else if(TEMAS[m].linea){
    const xs = s.puntos.map((p) => p.x), M = { minX: Math.min(0, ...xs), maxX: Math.max(4, ...xs, ...S.rastros.map((r) => r.pts.at(-1)[0])) * 1.14, minY: 0, maxY: 1 }, T = mundo({ ...M, maxY: (M.maxX - M.minX) * .25 });
    regla(T, M, pasoBonito(M.maxX - M.minX, W < 500 ? 4 : 7));
    S.rastros.forEach((r, i) => { const px = T.X(r.pts.at(-1)[0]); g.fillStyle = r.color; g.fillRect(px - 1.5, T.Y(0) - 10, 3, 10); });
    const px = T.X(q.x), py = T.Y(0) - 14; g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(px - 18, py - 12, 36, 18, 6) : g.rect(px - 18, py - 12, 36, 18); g.fill();
    bola(px - 10, py + 8, 5, '#2A1A3E'); bola(px + 10, py + 8, 5, '#2A1A3E');
    flecha(px, py - 22, px + q.vx * 9, py - 22, C.azul, 3);
    $('#lectura').textContent = `t ${f2(q.t)} s · x ${f2(q.x)} m · v ${f2(q.vx)} m/s${s.puntos.at(-1).detenido && S.t >= s.resumen.tAlto ? ' · detenido' : ''}`;
  } else dibujarTema(m, s, q, col);
  pintarGrafica();
}

function dibujarTema(m, s, q, col){
  if(m === 'circular'){
    const r = s.puntos[0].x, T = mundo({ minX: -r * 1.25, maxX: r * 1.25, minY: -r * 1.25, maxY: r * 1.25 }, 16, 16);
    g.strokeStyle = '#7E6A96'; g.lineWidth = 2; g.beginPath(); g.arc(T.X(0), T.Y(0), r * T.s, 0, 7); g.stroke(); bola(T.X(0), T.Y(0), 4, C.suave);
    const px = T.X(q.x), py = T.Y(q.y); g.strokeStyle = C.linea; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(T.X(0), T.Y(0)); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
    const L = Math.min(70, 25 + s.v * 6); flecha(px, py, px - Math.sin(q.th) * L, py - Math.cos(q.th) * L, C.naranja);
    const A = Math.min(r * T.s * .8, 20 + s.ac * 4); flecha(px, py, px - Math.cos(q.th) * A, py + Math.sin(q.th) * A, C.azul);
    bola(px, py, 9, col); texto('v velocidad', 10, 18, C.naranja); texto('a al centro', 10, 34, C.azul);
    $('#lectura').textContent = `t ${f2(q.t)} s · ángulo ${f2((q.th / RAD) % 360)}° · vuelta ${Math.floor(q.th / (2 * Math.PI)) + 1}`;
  }
  if(m === 'plano'){
    const th = s.th, L = s.L, T = mundo({ minX: -.3, maxX: L * Math.cos(th) + .5, minY: 0, maxY: Math.max(1.2, L * Math.sin(th) * 1.15) }, 24, 16);
    g.fillStyle = '#3A2258'; g.beginPath(); g.moveTo(T.X(0), T.Y(0)); g.lineTo(T.X(0), T.Y(L * Math.sin(th))); g.lineTo(T.X(L * Math.cos(th)), T.Y(0)); g.closePath(); g.fill();
    g.strokeStyle = C.morado; g.lineWidth = 2; g.beginPath(); g.moveTo(T.X(0), T.Y(L * Math.sin(th))); g.lineTo(T.X(L * Math.cos(th)), T.Y(0)); g.stroke();
    const sx = q.s * Math.cos(th), sy = (L - q.s) * Math.sin(th), nx = Math.sin(th), ny = Math.cos(th), lado = 26;
    const cx = T.X(sx) + nx * lado / 2, cy = T.Y(sy) - ny * lado / 2;
    g.save(); g.translate(cx, cy); g.rotate(th); g.fillStyle = col; g.fillRect(-lado / 2, -lado / 2, lado, lado); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(-lado / 2, -lado / 2, lado, lado); g.restore();
    const k = 70 / Math.max(s.P, 1);
    flecha(cx, cy, cx, cy + s.P * k, C.rojo); flecha(cx, cy, cx + nx * s.N * k, cy - ny * s.N * k, C.azul);
    if(s.fr > 0) flecha(cx, cy, cx - Math.cos(th) * s.fr * k, cy - Math.sin(th) * s.fr * k, C.naranja);
    if(s.F_ > 0) flecha(cx, cy, cx + Math.cos(th) * s.F_ * k, cy + Math.sin(th) * s.F_ * k, C.verde);
    texto(`Peso ${f2(s.P)} N`, W - 10, 18, C.rojo, 12, 'right'); texto(`Normal ${f2(s.N)} N`, W - 10, 34, C.azul, 12, 'right'); texto(`Fricción ${f2(s.fr)} N`, W - 10, 50, C.naranja, 12, 'right');
    if(s.F_ > 0) texto(`Empuje ${f2(s.F_)} N`, W - 10, 66, C.verde, 12, 'right');
    $('#lectura').textContent = s.semueve ? `t ${f2(q.t)} s · recorrió ${f2(q.s)} m · v ${f2(q.v)} m/s` : 'No se mueve: la fricción gana';
  }
  if(m === 'pendulo'){
    const L = s.L, a = Math.max(...s.puntos.map((p) => Math.abs(L * Math.sin(p.th)))), anchoB = W < 500 ? 110 : 150;
    const W0 = W; W = W0 - anchoB; const T = mundo({ minX: -Math.max(a, L * .3) * 1.15, maxX: Math.max(a, L * .3) * 1.15, minY: -.05 * L, maxY: L * 1.08 }, 12, 12); W = W0;
    const px0 = T.X(0), py0 = T.Y(L), x = L * Math.sin(q.th), y = L - L * Math.cos(q.th), px = T.X(x), py = T.Y(y);
    g.fillStyle = '#3A2258'; g.fillRect(px0 - 30, py0 - 6, 60, 6); g.strokeStyle = C.texto; g.lineWidth = 2; g.beginPath(); g.moveTo(px0, py0); g.lineTo(px, py); g.stroke(); bola(px, py, 11, col);
    /* barras de energía */
    const bx = W - anchoB, top = 34, bot = H - 40, E = [['Cinética', q.Ec, C.naranja], ['Potencial', q.Ep, C.lila], ['Total', q.Ec + q.Ep, C.texto]], bw = (anchoB - 30) / 3;
    texto('Energía (J)', bx + anchoB / 2, 18, C.naranja, 12, 'center');
    E.forEach(([n, v, c], i) => { const x0 = bx + 10 + i * (bw + 5), h = (bot - top) * Math.max(0, v) / s.Etotal; g.fillStyle = c; g.fillRect(x0, bot - h, bw, h); texto(n.slice(0, 4) + '.', x0 + bw / 2, bot + 14, C.suave, 10, 'center'); texto(f2(v), x0 + bw / 2, bot + 28, C.texto, 11, 'center'); });
    $('#lectura').textContent = `t ${f2(q.t)} s · ${f2(q.th / RAD)}° · v ${f2(Math.abs(L * q.w))} m/s`;
  }
  if(m === 'resorte'){
    const EQ = 1.5, T = mundo({ minX: -.15, maxX: EQ + s.x0 + .5, minY: 0, maxY: .6 }, 40, 16), y0 = T.Y(0), x = EQ + q.x, px = T.X(x), lado = 30, alto = y0 - lado / 2 - 4;
    g.fillStyle = '#3A2258'; g.fillRect(T.X(0) - 10, y0 - 70, 10, 70); g.strokeStyle = C.linea; g.beginPath(); g.moveTo(8, y0 + .5); g.lineTo(W - 8, y0 + .5); g.stroke();
    g.strokeStyle = C.verde; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(T.X(EQ), y0 - 60); g.lineTo(T.X(EQ), y0 + 6); g.stroke(); g.setLineDash([]); texto('equilibrio', T.X(EQ), y0 + 20, C.verde, 11, 'center');
    const x1 = T.X(0), x2 = px - lado / 2, n = 14; g.strokeStyle = C.suave; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, alto);
    for(let i = 1; i < n; i++) g.lineTo(x1 + (x2 - x1) * i / n, alto + (i % 2 ? -9 : 9)); g.lineTo(x2, alto); g.stroke();
    g.fillStyle = col; g.fillRect(px - lado / 2, y0 - lado - 1, lado, lado); g.strokeStyle = '#fff'; g.strokeRect(px - lado / 2, y0 - lado - 1, lado, lado);
    flecha(px, y0 - lado - 12, px - Math.sign(q.x) * Math.min(80, Math.abs(q.F) / s.F0 * 70), y0 - lado - 12, C.rojo);
    $('#lectura').textContent = `t ${f2(q.t)} s · x ${f2(q.x)} m · F = −kx = ${f2(q.F)} N · v ${f2(q.v)} m/s`;
  }
  if(m === 'choque'){
    let a = Infinity, b = -Infinity; for(const p of s.puntos){ a = Math.min(a, p.x1, p.x2); b = Math.max(b, p.x1, p.x2); }
    const T = mundo({ minX: a - .4, maxX: b + .4, minY: 0, maxY: (b - a + .8) * .28 }, 40, 16), y0 = T.Y(0);
    regla(T, { minX: a - .4, maxX: b + .4 }, pasoBonito(b - a, 5));
    const r1 = 10 + Math.min(10, s.m1 * 8), r2 = 10 + Math.min(12, s.m2 * 3), p1 = T.X(q.x1), p2 = T.X(q.x2);
    bola(p1, y0 - r1, r1, col); bola(p2, y0 - r2, r2, '#D8C8E8');
    flecha(p1, y0 - 2 * r1 - 10, p1 + q.v1 * 10, y0 - 2 * r1 - 10, C.naranja); flecha(p2, y0 - 2 * r2 - 10, p2 + q.v2 * 10, y0 - 2 * r2 - 10, C.azul);
    texto(`antes: p = ${f2(s.pAntes)} kg·m/s · Ec = ${f2(s.EcAntes)} J`, 10, 18, C.texto, 12);
    if(q.t >= s.tChoque) texto(`después: p = ${f2(s.pDespues)} kg·m/s · Ec = ${f2(s.EcDespues)} J`, 10, 34, C.verde, 12);
    $('#lectura').textContent = `t ${f2(q.t)} s · v₁ ${f2(q.v1)} m/s · v₂ ${f2(q.v2)} m/s`;
  }
}

function pintarGrafica(){
  const G = graficas(); if(!G || !GW) return; const [titulo, ejeY, series, neg, fx, ejeX] = G[Math.min(S.grafica, G.length - 1)];
  $('#grafTitulo').textContent = titulo;
  const leg = $('#leyenda'); while(leg.children.length < 3) leg.append(document.createElement('span'));
  [...leg.children].forEach((sp, i) => { sp.classList.toggle('oculto', i >= series.length || series.length < 2); if(series[i]) sp.innerHTML = `<i style="background:${series[i][1]}"></i>${series[i][2]}`; });
  const P = S.sim.puntos, X = fx || ((q) => q.t), tG = S.modo === 'solar' ? solarEn(S.t).t : S.t;
  let y0 = Infinity, y1 = -Infinity, x1 = 0; for(const q of P){ for(const [f] of series){ const v = f(q); if(v < y0) y0 = v; if(v > y1) y1 = v; } x1 = Math.max(x1, X(q)); }
  if(!neg) y0 = Math.min(0, y0); if(y1 - y0 < 1e-6){ y1 = y0 + 1; } const pad = (y1 - y0) * .08; y1 += pad; if(neg) y0 -= pad;
  const izq = 44, der = 12, arr = 24, aba = 30, w = GW - izq - der, h = GH - arr - aba, X2 = (v) => izq + v / Math.max(1e-6, x1) * w, Y2 = (v) => arr + (y1 - v) / (y1 - y0) * h;
  gg.setTransform(DPR, 0, 0, DPR, 0, 0); gg.clearRect(0, 0, GW, GH); gg.fillStyle = C.fondo; gg.fillRect(0, 0, GW, GH);
  gg.strokeStyle = C.linea; gg.lineWidth = 1; gg.font = '600 11px system-ui,-apple-system,sans-serif'; gg.fillStyle = C.suave;
  const py = pasoBonito(y1 - y0, 4); gg.textAlign = 'right';
  for(let v = Math.ceil(y0 / py) * py; v <= y1 + 1e-9; v += py){ const yy = Y2(v); gg.beginPath(); gg.moveTo(izq, yy); gg.lineTo(GW - der, yy); gg.stroke(); gg.fillText(f2(v), izq - 5, yy + 4); }
  const px = pasoBonito(x1, GW < 500 ? 4 : 6); gg.textAlign = 'center';
  for(let v = 0; v <= x1 + 1e-9; v += px){ gg.fillText(f2(v), X2(v), GH - aba + 15); }
  gg.textAlign = 'left'; gg.fillText(ejeY, 6, 13); gg.textAlign = 'right'; gg.fillText(ejeX || 't (s)', GW - der, GH - 4);
  if(y0 < 0 && y1 > 0){ gg.strokeStyle = C.suave; gg.beginPath(); gg.moveTo(izq, Y2(0)); gg.lineTo(GW - der, Y2(0)); gg.stroke(); }
  for(const [f, c] of series){ gg.strokeStyle = c; gg.lineWidth = 2.5; gg.beginPath(); let prim = true;
    for(const q of P){ if(q.t > tG + 1e-9) break; const xx = X2(X(q)), yy = Y2(f(q)); prim ? gg.moveTo(xx, yy) : gg.lineTo(xx, yy); prim = false; }
    if(tG > 0){ const q = enT(S.t); gg.lineTo(X2(X(q)), Y2(f(q))); } gg.stroke();
    /* en el sistema solar la vuelta se repite: un punto marca dónde va */
    if(S.modo === 'solar'){ const q = enT(S.t); gg.fillStyle = c; gg.beginPath(); gg.arc(X2(X(q)), Y2(f(q)), 4, 0, 7); gg.fill(); } }
}

cargarSprites(new URL('medios/planetas/', import.meta.url).href).then(() => pintar());
crearControles(); medir();
S.modo = ''; cambiarModo('parabolico');
window.__fisica = { S, TEMAS, lanzar, cambiarModo };

/* ═══ TECLADO (para la computadora) ═══ Espacio o Enter lanza · L lento · B borra · ↑↓ o 1-0 cambian de tema.
   Si el foco está en un deslizador, las flechas son suyas (mueven el valor), no del tema. */
const LISTA = Object.keys(TEMAS);
addEventListener('keydown', (e) => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const enRango = e.target.matches?.('input[type=range]'), enBoton = e.target.matches?.('button');
  const k = e.key.toLowerCase();
  if(k === ' ' || (k === 'enter' && !enBoton)){ e.preventDefault(); lanzar(); return; }
  if(k === 'l'){ $('#lento').click(); return; }
  if(k === 'b'){ $('#borrar').click(); return; }
  if(!enRango && (k === 'arrowdown' || k === 'arrowup')){ e.preventDefault(); const i = LISTA.indexOf(S.modo) + (k === 'arrowdown' ? 1 : -1); cambiarModo(LISTA[(i + LISTA.length) % LISTA.length]); $(`#temas [data-modo="${S.modo}"]`).scrollIntoView({ block: 'nearest' }); return; }
  if(/^[0-9]$/.test(k)){ cambiarModo(LISTA[(+k + 9) % 10]); }
});
/* los atajos se dicen en cada botón de tema (title) para descubrirlos con el ratón */
[...$('#temas').children].forEach((b, i) => { if(i < 10) b.title = `Tecla ${(i + 1) % 10}`; });

/* ═══ INSTALAR COMO APP ═══ en Chrome y Edge de la computadora queda como programa con su ícono y abre sin internet.
   El botón sale sólo cuando el navegador lo permite; en el iPhone es Compartir → Agregar a inicio. */
let pideInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pideInstalar = e; $('#instalar').classList.remove('oculto'); });
$('#instalar').onclick = async () => { if(!pideInstalar) return; pideInstalar.prompt(); await pideInstalar.userChoice.catch(() => {}); pideInstalar = null; $('#instalar').classList.add('oculto'); };
addEventListener('appinstalled', () => $('#instalar').classList.add('oculto'));
if('serviceWorker' in navigator && !navigator.webdriver) navigator.serviceWorker.register('sw.js').catch(() => {});   /* para las pruebas */
