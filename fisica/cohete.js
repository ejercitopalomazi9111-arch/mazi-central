/* EL COHETE (Carlos, 1 dic: «algo así como lo que tiene Space Flight Simulator, pero muy básico, que te permita crear un
   cohete y hacerlo despegar. Que tenga uno de muestra… y se vea cómo sale volando, los cálculos que lleva: la resistencia
   del aire, las velocidades, la gravedad… todo se calcula con viento estable»).
   Sólo cuentas (se prueban en fisica/pruebas-cohete.mjs). Plano vertical: x horizontal (a favor del viento), y hacia arriba.
   En cada instante actúan:
     · empuje  E (a lo largo del cohete) mientras hay combustible; el combustible se gasta a ṁ = E / (Isp · g₀)
     · peso    m · g(h), con g(h) = g₀ · (R / (R + h))²  (la gravedad baja conforme sube)
     · aire    ½ · ρ(h) · Cd · A · |v − viento| · (v − viento), con ρ(h) = ρ₀ · e^(−h/H)  (el aire se adelgaza al subir)
   La masa cambia (cohete de masa variable), así que no hay fórmula cerrada: se suma paso a paso (Runge-Kutta 4, 1/100 s).
   Con aletas, la punta se acomoda sola contra el aire (como veleta); sin aletas, el aire la tuerce y el cohete se voltea. */

export const G0 = 9.80665;
export const MOTORES = {
  chispa: { nombre: 'Chispa', E: 90e3, isp: 260, m: 400, modelo: 'rocket_baseB' },
  titan: { nombre: 'Titán', E: 230e3, isp: 290, m: 900, modelo: 'rocket_baseA' },
};
export const TANQUES = {
  chico: { nombre: 'Chico', seco: 150, comb: 1500, modelo: 'rocket_fuelA', alto: .5 },
  grande: { nombre: 'Grande', seco: 280, comb: 3200, modelo: 'rocket_fuelB', alto: 1 },
};
export const CAPSULA = { m: 800 }, ALETAS = { m: 120 }, PARACAIDAS = { m: 60, area: 80, cd: 1.3, abreBajo: 9000 };
export const DIAMETRO = 1.2;
/* el aire y el planeta: radio (m), altura de escala del aire H (m) y velocidad del sonido abajo (m/s). NASA Fact Sheets */
export const PLANETA = {
  tierra: { R: 6371e3, H: 8500, sonido: 340 }, luna: { R: 1737e3, H: 1, sonido: 1 }, marte: { R: 3390e3, H: 11100, sonido: 240 },
  venus: { R: 6052e3, H: 15900, sonido: 410 }, jupiter: { R: 69911e3, H: 27000, sonido: 1080 },
};

/* lo que pesa y lo que lleva un cohete armado */
export function armado(c){
  const mo = MOTORES[c.motor], ta = TANQUES[c.tanque], n = c.tanques;
  const seca = CAPSULA.m + mo.m + n * ta.seco + (c.aletas ? ALETAS.m : 0) + (c.paracaidas ? PARACAIDAS.m : 0), comb = n * ta.comb;
  return { seca, comb, m0: seca + comb, E: mo.E, isp: mo.isp, mdot: mo.E / (mo.isp * G0), tQuema: comb / (mo.E / (mo.isp * G0)), dv: mo.isp * G0 * Math.log((seca + comb) / seca), alto: 1.6 + 1.1 + n * ta.alto * DIAMETRO };
}

/* c: { motor, tanque, tanques, aletas, paracaidas, inclinacion (°, desde la vertical), viento (m/s) }  lugar: { g, rho } y clave */
export function simCohete(c, lugar, clave = 'tierra', { dt = .01, tMax = 900, cada = .1 } = {}){
  const A = armado(c), pl = PLANETA[clave] || PLANETA.tierra, g0 = lugar.g, rho0 = lugar.rho, area = Math.PI * (DIAMETRO / 2) ** 2;
  const gDe = (h) => g0 * (pl.R / (pl.R + Math.max(0, h))) ** 2, rhoDe = (h) => rho0 > 0 ? rho0 * Math.exp(-Math.max(0, h) / pl.H) : 0;
  const torre = 15;   /* los primeros 15 m va guiado por la torre */
  let tAhora = 0, x = 0, y = 0, vx = 0, vy = 0, comb = A.comb, ang = (c.inclinacion || 0) * Math.PI / 180, t = 0, para = false, despego = false, apogeo = null, tSeco = null, tPara = null;
  const puntos = [], viento = c.viento || 0;
  /* las fuerzas en un estado (sin cambiar nada) */
  function fuerzas(x, y, vx, vy, comb, ang){
    const m = A.seca + comb, g = gDe(y), rho = rhoDe(y), rx = vx - viento, ry = vy, vr = Math.hypot(rx, ry);
    const quema = comb > 0, E = quema ? A.E : 0;
    /* arrastre: más si va de lado (sin aletas) y mucho más con paracaídas */
    const ataque = vr > .5 ? Math.abs(Math.sin(Math.atan2(rx, ry) - ang)) : 0;
    /* el paracaídas se abre poco a poco, en 10 s (si se abriera de golpe, el tirón pasaría de 100 g) */
    const abierto = para ? Math.min(1, ((tAhora - tPara) / 10) ** 3) : 0;
    const cd = para ? PARACAIDAS.cd : (c.aletas ? .55 : .45) + 1.1 * ataque, ar = para ? Math.max(area, PARACAIDAS.area * abierto) : area * (1 + 2.5 * ataque);
    const D = .5 * rho * cd * ar * vr * vr, dx = vr > 1e-9 ? -D * rx / vr : 0, dy = vr > 1e-9 ? -D * ry / vr : 0;
    const Ex = E * Math.sin(ang), Ey = E * Math.cos(ang);
    let fy = Ey + dy - m * g; const fx = Ex + dx;
    return { m, g, rho, E, D, fx, fy, vr, q: .5 * rho * vr * vr, mdot: quema ? A.mdot : 0 };
  }
  const guardar = (f) => { const v = Math.hypot(vx, vy), a = Math.hypot(f.fx / f.m, f.fy / f.m);
    puntos.push({ t, x, y, vx, vy, v, ax: f.fx / f.m, ay: f.fy / f.m, a, m: f.m, comb, pc: comb / Math.max(1, A.comb) * 100, E: f.E, Fg: f.m * f.g, Fd: f.D, rho: f.rho, g: f.g, q: f.q, mach: f.vr / pl.sonido, ang: ang * 180 / Math.PI, para: para ? 1 : 0 }); };
  let f = fuerzas(x, y, vx, vy, comb, ang);
  /* ¿alcanza el empuje a levantarlo? */
  if(A.E < A.m0 * g0){ guardar(f); for(let k = 1; k <= 30; k++){ t = k * .1; guardar(f); } return { puntos, tFin: 3, noDespega: true, A, twr: A.E / (A.m0 * g0), hMax: 0, vMax: 0, aMax: 0, alcance: 0, tSeco: null, apogeo: null }; }
  guardar(f); let proxima = cada;
  while(t < tMax){
    /* RK4 sobre (x, y, vx, vy, comb); el ángulo se acomoda aparte */
    const der = (s) => { const ff = fuerzas(s[0], s[1], s[2], s[3], s[4], ang); let ay = ff.fy / ff.m, ax = ff.fx / ff.m; if(s[1] <= 0 && ay < 0 && !despego){ ay = 0; ax = 0; } return [s[2], s[3], ax, ay, -ff.mdot]; };
    const s0 = [x, y, vx, vy, comb], k1 = der(s0), k2 = der(s0.map((v, i) => v + k1[i] * dt / 2)), k3 = der(s0.map((v, i) => v + k2[i] * dt / 2)), k4 = der(s0.map((v, i) => v + k3[i] * dt));
    const s1 = s0.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    const vyAntes = vy; [x, y, vx, vy, comb] = s1; comb = Math.max(0, comb); t += dt; tAhora = t;
    if(y > .05) despego = true;
    if(comb <= 0 && tSeco == null) tSeco = t;
    /* la punta: en la torre, derecha a la inclinación; luego con aletas sigue al aire; sin aletas el aire la tuerce */
    if(y > torre){ const rx = vx - viento, vr = Math.hypot(rx, vy), dirAire = Math.atan2(rx, vy);
      if(c.aletas){ if(vr > 2) ang += (dirAire - ang) * Math.min(1, dt * 3); }
      else { const ff = fuerzas(x, y, vx, vy, comb, ang); ang += (ang >= 0 ? 1 : -1) * Math.min(.8, 2e-5 * ff.q + .02) * dt; } }
    if(vyAntes > 0 && vy <= 0 && apogeo == null) apogeo = { t, y, x };
    if(c.paracaidas && !para && apogeo && vy < 0 && y < PARACAIDAS.abreBajo && Math.hypot(vx, vy) < 320 && rhoDe(y) > 0){ para = true; tPara = t; }
    f = fuerzas(x, y, vx, vy, comb, ang);
    if(despego && y <= 0){ /* tocó el suelo: el último instante, justo en y = 0 */
      const fr = y / (y - (y - vy * dt)); void fr; y = 0; guardar(f); break; }
    if(t >= proxima - 1e-9){ guardar(f); proxima += cada; }
  }
  const P = puntos, ult = P.at(-1), maxDe = (k) => Math.max(...P.map((p) => Math.abs(p[k])));
  const qMax = P.reduce((b, p) => p.q > b.q ? p : b, P[0]);
  return { puntos, tFin: ult.t, A, twr: A.E / (A.m0 * g0), hMax: Math.max(...P.map((p) => p.y)), vMax: maxDe('v'), aMax: maxDe('a'), machMax: maxDe('mach'), qMax: qMax.q, tQMax: qMax.t,
    alcance: ult.x, vSuelo: Math.hypot(ult.vx, ult.vy), tSeco, apogeo, tPara, vSeco: tSeco != null ? (P.find((p) => p.t >= tSeco) ?? ult).v : null, aterrizo: ult.y <= 0 && despego, espacio: Math.max(...P.map((p) => p.y)) >= 100e3 };
}
