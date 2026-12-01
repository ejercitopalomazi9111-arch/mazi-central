/* La física del cohete contra lo que dicen los libros.   node fisica/pruebas-cohete.mjs */
import { simCohete, armado, G0 } from './cohete.js';
let ok = 0, mal = 0; const sí = (c, t) => { c ? ok++ : mal++; console.log(c ? '✓' : '✗', t); };
const base = { motor: 'chispa', tanque: 'chico', tanques: 1, aletas: true, paracaidas: true, inclinacion: 0, viento: 0 };
const tierra = { g: 9.81, rho: 1.225 }, vacio = { g: 9.81, rho: 0 };

/* sin aire y sin gravedad, la rapidez al apagarse es la de Tsiolkovsky: Δv = Isp·g₀·ln(m₀/m) */
const A = armado(base), s0 = simCohete(base, { g: 1e-9, rho: 0 }, 'luna', { tMax: A.tQuema + 1 });
sí(Math.abs(s0.vSeco - A.dv) / A.dv < .005, `sin gravedad ni aire, al apagarse va a ${s0.vSeco.toFixed(1)} m/s; Tsiolkovsky da ${A.dv.toFixed(1)} m/s`);
/* sin aire, con gravedad: pierde g·t de rapidez durante la quema (pérdida por gravedad) */
const s1 = simCohete(base, vacio, 'tierra'), esperado = A.dv - 9.81 * A.tQuema;
sí(Math.abs(s1.vSeco - esperado) / esperado < .03, `sin aire: al apagarse ${s1.vSeco.toFixed(0)} m/s ≈ Δv − g·t = ${esperado.toFixed(0)} m/s (la gravedad baja poquito con la altura)`);
/* el aire frena: sube menos que en el vacío */
const s2 = simCohete(base, tierra, 'tierra');
sí(s2.hMax < s1.hMax * .9, `con aire sube ${(s2.hMax / 1000).toFixed(1)} km; sin aire ${(s1.hMax / 1000).toFixed(1)} km`);
/* la masa baja al quemar y el combustible se acaba cuando debe */
sí(Math.abs(s2.tSeco - A.tQuema) < .05, `el combustible dura ${s2.tSeco.toFixed(2)} s (ṁ = E / (Isp·g₀) → ${A.tQuema.toFixed(2)} s)`);
const pm = s2.puntos.find((p) => p.t >= A.tQuema / 2);
sí(Math.abs(pm.m - (A.m0 - A.comb / 2)) < 30, `a media quema pesa ${pm.m.toFixed(0)} kg (empezó con ${A.m0}, lleva la mitad del combustible)`);
/* la gravedad baja con la altura */
const alto = s2.puntos.reduce((b, p) => p.y > b.y ? p : b);
sí(alto.g < 9.81 && Math.abs(alto.g - 9.81 * (6371e3 / (6371e3 + alto.y)) ** 2) < 1e-6, `arriba (${(alto.y / 1000).toFixed(1)} km) la gravedad es ${alto.g.toFixed(3)} m/s²`);
/* el aire se adelgaza: e^(−h/H) */
sí(Math.abs(alto.rho - 1.225 * Math.exp(-alto.y / 8500)) < 1e-9, `y el aire pesa ${alto.rho.toFixed(4)} kg/m³ (abajo 1.225)`);
/* con paracaídas aterriza despacio; sin él, se estrella */
const sinPara = simCohete({ ...base, paracaidas: false }, tierra, 'tierra');
sí(s2.aterrizo && s2.vSuelo < 25 && sinPara.vSuelo > 100, `con paracaídas toca el suelo a ${s2.vSuelo.toFixed(1)} m/s; sin él, a ${sinPara.vSuelo.toFixed(0)} m/s`);
/* muy pesado: no despega */
const pesado = simCohete({ ...base, tanque: 'grande', tanques: 4 }, tierra, 'tierra');
sí(pesado.noDespega && pesado.twr < 1, `con 4 tanques grandes y el motor chico no despega (empuje/peso ${pesado.twr.toFixed(2)})`);
/* el viento estable lo empuja: la punta se acomoda contra el aire y la distancia cambia */
const conViento = simCohete({ ...base, inclinacion: 0, viento: 15 }, tierra, 'tierra');
sí(Math.abs(conViento.alcance) > 200, `con viento de 15 m/s termina a ${(conViento.alcance / 1000).toFixed(2)} km de la torre (sin viento, ${(s2.alcance / 1000).toFixed(2)} km)`);
/* sin aletas se descontrola */
const sinAletas = simCohete({ ...base, aletas: false, inclinacion: 2 }, tierra, 'tierra');
sí(sinAletas.hMax < s2.hMax * .3, `sin aletas el aire lo voltea: sube ${(sinAletas.hMax / 1000).toFixed(1)} km contra ${(s2.hMax / 1000).toFixed(1)} km`);
/* en la Luna no hay aire ni paracaídas que sirva, y con menos gravedad sube mucho más */
const luna = simCohete(base, { g: 1.62, rho: 0 }, 'luna');
sí(luna.hMax > s1.hMax * 2, `en la Luna sube ${(luna.hMax / 1000).toFixed(0)} km`);
console.log(`${ok} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
