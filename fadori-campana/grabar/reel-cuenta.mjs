/* REEL DE FADORI · la app usándose de verdad (Carlos, 12 dic 2026: «créate un perfil, ábrelo… que se vea cómo lo
   abres, creas tu cuenta, pones tus datos, entras… muestra que pide la credencial, sáltatelo, entras a la app y
   muestra cómo está acomodado, qué puedes pedir»).

   Dos tomas:
     A · abrir Fadori (animación de entrada), escribir nombre y grupo, Empezar, aceptar y LLEGAR a la credencial.
     B · (la credencial se completa fuera de cámara con la mesa de pruebas) el menú, agregar, pedir, el turno, listo.
   Correr: ESCALA=2 node fadori-campana/grabar/reel-cuenta.mjs  →  marca/video/rec/fadori-a/ y fadori-b/ */
process.env.ESCALA ||= '2';
const { abrirMesa, ponerCuenta, PROD } = await import('../../fadori/mesa-de-pruebas.mjs');
import { grabar, dedo, tocar, deslizar, mover, lento } from './comun.mjs';
import path from 'path';
const K = Number(process.env.LENTO || 5);
const REC = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../marca/video/rec');
const ZONA = 'America/Mexico_City';
const hoy = new Date(); hoy.setUTCHours(15, 38, 0, 0); const desfase = hoy.getTime() - Date.now();
const M = await abrirMesa('reel');
const most = await M.mostrador({ desfase });
/* fila: dos compañeros pidieron antes */
for(const [n, g, i] of [['Beto Ruiz', '2B', 4], ['Caro Silva', '1A', 6]]){
  const pg = await M.aparato('/fadori/', { desfase }); await M.alumno(n, g, pg); await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate((i) => { const F = FADORI, d = F.productos(true).filter(p => p.disponible); F.pedir(F.yo().codigo, [{ prod: d[i % d.length].id, cant: 1 }], {}); }, i);
}

/* A · la cuenta en cámara */
const base = await M.aparato('/fadori/', { desfase, escala: 2, zona: ZONA, tema: 'claro' });
await base.evaluate(() => { try{ localStorage.clear(); }catch(e){} });
await lento(base.context(), K);
const pg = await base.context().newPage(); await base.close();
await dedo(pg);
let rec = await grabar(pg);
await pg.goto(PROD + '/fadori/');
await pg.waitForTimeout(4200 * K);
await tocar(pg, '#eNombre', K); await pg.locator('#eNombre').pressSequentially('Ana P', { delay: 120 * K });
await tocar(pg, '#eGrupo', K); await pg.locator('#eGrupo').pressSequentially('3.1', { delay: 140 * K });
await pg.waitForTimeout(300 * K);
await tocar(pg, '#bEntrar', K); await pg.waitForTimeout(1400 * K);
await deslizar(pg, 900, 1400); await pg.waitForTimeout(400 * K);
await tocar(pg, '#bAcepto', K); await pg.waitForTimeout(2200 * K);   /* la pantalla de la credencial */
await deslizar(pg, 260, 1000); await pg.waitForTimeout(900 * K);
console.log('✓ A:', await rec.parar(path.join(REC, 'fadori-a'), 60, K), 'cuadros');

/* fuera de cámara: la credencial y el correo (mesa de pruebas) */
await ponerCuenta(pg);
await pg.evaluate(() => { scrollTo(0, 0); });
await pg.reload(); await pg.waitForTimeout(5000 * K);

/* B · adentro de la app */
rec = await grabar(pg);
await pg.waitForTimeout(800 * K);
await mover(pg, 200, 560, K);
await deslizar(pg, 420, 1400); await pg.waitForTimeout(500 * K);
await tocar(pg, '#rejilla button[aria-label^="Agregar"] >> nth=1', K); await pg.waitForTimeout(700 * K);
await deslizar(pg, 520, 1300); await pg.waitForTimeout(400 * K);
await tocar(pg, '#rejilla button[aria-label^="Agregar"] >> nth=5', K); await pg.waitForTimeout(800 * K);
await tocar(pg, '#bPedir', K); await pg.waitForTimeout(1600 * K);
await tocar(pg, '#bConfirmar', K); await pg.waitForTimeout(3400 * K);
const id = await pg.evaluate(() => { const F = FADORI, c = F.yo().codigo; return F.estado().pedidos.filter(p => p.alumno === c).pop().id; });
await M.tarda(most, (i) => !!FADORI.pedido(i), id, 10000 * K);
await most.evaluate((i) => { const F = FADORI; F.estado().pedidos.filter(p => p.estado === 'en_cola' && p.id !== i).forEach(p => { F.tomar(p.id, 'S'); F.marcarListo(p.id); }); F.tomar(i, 'S'); }, id);
await pg.waitForTimeout(2400 * K);
await most.evaluate((i) => FADORI.marcarListo(i), id);
await M.tarda(pg, (i) => FADORI.pedido(i) && FADORI.pedido(i).estado === 'listo', id, 12000 * K);
await pg.waitForTimeout(3000 * K);
console.log('✓ B:', await rec.parar(path.join(REC, 'fadori-b'), 60, K), 'cuadros');
if(M.fallas.length) console.log('fallas:', M.fallas);
await M.cerrar();
