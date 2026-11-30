/* El sistema solar del simulador contra los datos de la NASA y las leyes de Kepler.
     node fisica/pruebas-solar.mjs */
import { PLANETAS, posicion, periodoDias, rapidez, simSolar } from '../vr/fisica/solar.js';
let ok = 0, mal = 0; const sí = (c, t) => { c ? ok++ : mal++; console.log(c ? '✓' : '✗', t); };
const cerca = (a, b, e) => Math.abs(a - b) <= e;
const lon = (q) => ((Math.atan2(q.y, q.x) * 180 / Math.PI) + 360) % 360;

/* 3.ª ley: T² = a³ (años y UA) para los ocho */
for(const [k, p] of Object.entries(PLANETAS)) sí(cerca(p.T ** 2 / p.a ** 3, 1, .01), `${p.nombre}: T² / a³ = ${(p.T ** 2 / p.a ** 3).toFixed(4)} ≈ 1`);
/* el año de la Tierra */
sí(cerca(periodoDias(PLANETAS.tierra), 365.26, .05), `el año de la Tierra dura ${periodoDias(PLANETAS.tierra).toFixed(2)} días`);
/* con el doble de masa el año dura 1/√2 */
sí(cerca(periodoDias(PLANETAS.tierra, 2), 365.26 / Math.SQRT2, .1), 'con el Sol al doble de masa, el año dura 1/√2');
/* rapidez media de la Tierra ≈ 29.78 km/s (NASA) y en perihelio/afelio 30.29 / 29.29 */
const st = simSolar('tierra', 1);
sí(cerca(st.vm, 29.78, .05) && cerca(st.vp, 30.29, .05) && cerca(st.va, 29.29, .05), `la Tierra: media ${st.vm.toFixed(2)}, perihelio ${st.vp.toFixed(2)}, afelio ${st.va.toFixed(2)} km/s`);
/* 2.ª ley: más cerca, más rápido (en toda la vuelta de Mercurio) */
const sm = simSolar('mercurio', 1); let orden = true;
for(let i = 1; i < sm.puntos.length; i++){ const a = sm.puntos[i - 1], b = sm.puntos[i]; if((b.r - a.r) * (b.v - a.v) > 1e-9) orden = false; }
sí(orden, 'Mercurio: cuando se acerca acelera y cuando se aleja frena (vis-viva)');
/* 2.ª ley: áreas iguales en tiempos iguales */
const areas = []; const p = PLANETAS.mercurio, T = periodoDias(p);
for(let k = 0; k < 8; k++){ let A = 0; const n = 200; for(let i = 0; i < n; i++){ const q1 = posicion(p, T * (k + i / n) / 8), q2 = posicion(p, T * (k + (i + 1) / n) / 8); A += (q1.x * q2.y - q2.x * q1.y) / 2; } areas.push(A); }
sí(Math.max(...areas) / Math.min(...areas) < 1.001, `Mercurio barre la misma área en cada octavo de su año (máx/mín ${(Math.max(...areas) / Math.min(...areas)).toFixed(5)})`);
/* la Tierra en el perihelio (≈ 3 de enero) está a 0.983 UA y en el afelio (≈ 4 de julio) a 1.017 */
const hoy = Date.UTC(2026, 0, 3, 12), j = Date.UTC(2026, 6, 4, 12);
sí(cerca(posicion(PLANETAS.tierra, 0, { hoy }).r, .9833, .0015) && cerca(posicion(PLANETAS.tierra, 0, { hoy: j }).r, 1.0167, .0015), 'la Tierra: 0.983 UA el 3 de enero y 1.017 UA el 4 de julio');
/* el equinoccio de marzo: el Sol en longitud 0°, la Tierra en 180° */
sí(cerca(lon(posicion(PLANETAS.tierra, 0, { hoy: Date.UTC(2026, 2, 20, 14) })), 180, 1.5), 'en el equinoccio de marzo la Tierra está a 180° (el Sol a 0° visto desde aquí)');
/* posiciones del 30 nov 2026 contra el cielo: Saturno y Neptuno cerca del punto vernal, Urano en Tauro */
const n30 = { hoy: Date.UTC(2026, 10, 30, 12) };
sí(cerca(lon(posicion(PLANETAS.neptuno, 0, n30)), 2.5, 3) && cerca(lon(posicion(PLANETAS.urano, 0, n30)), 63, 3), 'Neptuno (~2°) y Urano (~63°) donde están el 30 de noviembre de 2026');
/* nada se dispara aunque corran mil años */
const lejos = posicion(PLANETAS.mercurio, 365250); sí(Number.isFinite(lejos.r) && lejos.r > .3 && lejos.r < .47, `después de mil años Mercurio sigue en su órbita (${lejos.r.toFixed(3)} UA)`);
sí(cerca(rapidez(PLANETAS.tierra, 1), 29.78, .1), 'vis-viva a 1 UA da ~29.8 km/s');
console.log(`${ok} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
