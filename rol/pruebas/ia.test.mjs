// El narrador con IA: rotación Gemini → Groq → Cloudflare → Gemini largo,
// el «no hay uso» cuando ninguna contesta y lo que hace /rol con y sin IA.
// Todo con IAs falsas: aquí no sale nada a internet.
import assert from 'node:assert/strict';
import * as IA from '../src/ia.js';
import { manejar } from '../src/manejar.js';

const ahora0 = Date.parse('2026-12-18T20:00:00Z'); // 14:00 en México
const nunca = () => new Promise(() => {});
const yaEs = () => Promise.resolve(); // el reloj «se acaba» al instante

function almacenFalso(datos = {}) {
  const m = new Map(Object.entries(datos));
  return {
    get: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null),
    put: async (k, v) => { m.set(k, structuredClone(v)); },
    fichas: async () => [...m].filter(([k]) => !k.startsWith('__')).map(([id, ficha]) => ({ id, ficha })),
    m,
  };
}
const vesper = () => ({ nombre: 'Vesper', raza: 'palomita', animal: 'búho', elemento: 'aire', oficio: 'mensajero', atributos: {}, vida: 20, mana: 10, inventario: [{ nombre: 'Báculo de saúco', cantidad: 1 }], piso: 2, enJuego: true, casa: null });

// 1 · ninguna contesta a tiempo: se prueban las cuatro, con 90/90/90/150 s
{
  const esperas = [];
  const prov = Object.fromEntries(['gemini', 'groq', 'nube'].map((id) => [id, (s, m, espera) => { esperas.push([id, espera]); return nunca(); }]));
  const r = await IA.rotar(prov, 's', [], { dormir: yaEs });
  assert.equal(r.bien, false);
  assert.deepEqual(esperas, [['gemini', 90000], ['groq', 90000], ['nube', 90000], ['gemini', 150000]]);
  assert.ok(r.intentos.every((x) => x.error === 'tardó demasiado'));
}

// 2 · Gemini sin saldo, Groq contesta: narra Groq y no se sigue
{
  const llamadas = [];
  const prov = {
    gemini: async () => { llamadas.push('gemini'); return { bien: false, error: 'cuota agotada' }; },
    groq: async () => { llamadas.push('groq'); return { bien: true, texto: 'El viento te despeina.' }; },
    nube: async () => { llamadas.push('nube'); return { bien: true, texto: 'no' }; },
  };
  const r = await IA.rotar(prov, 's', [], { dormir: () => nunca() });
  assert.equal(r.quien, 'groq');
  assert.deepEqual(llamadas, ['gemini', 'groq']);
}

// 3 · una IA que no existe (sin enlace) se salta; una que truena cuenta como falla
{
  const prov = { gemini: async () => { throw new Error('se cayó'); }, nube: async () => ({ bien: true, texto: 'La nube habla.' }) };
  const r = await IA.rotar(prov, 's', [], { dormir: () => nunca() });
  assert.equal(r.quien, 'nube');
  assert.deepEqual(r.intentos.map((x) => x.id), ['gemini', 'groq']);
}

// 4 · narrarTurno: si todas fallan, «no hay uso» una hora y se llama al narrador; la segunda vez del día, hasta mañana
{
  const almacen = almacenFalso({ u1: vesper() });
  const avisos = [], envios = [];
  let t = ahora0;
  const deps = { almacen, proveedores: {}, enviar: async (c, x) => envios.push([c, x]), avisar: async (c, x) => avisos.push([c, x]), ahora: () => t, dormir: yaEs };
  const trabajo = { usuario: 'u1', nombre: 'Vesper', tipo: 'hacer', texto: 'dibujo un Venti con cuatro Sutia', canal: 'c1', piso: 2 };
  await IA.narrarTurno(trabajo, deps);
  let e = await almacen.get(IA.ESTADO);
  assert.equal(e.sinUsoHasta, ahora0 + 3600000);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0][1], /Narrador.*te toca continuar/);
  assert.match(avisos[0][1], /15:00/);
  assert.equal(envios.length, 0);
  // mientras descansa, ni se pregunta
  assert.deepEqual(await IA.narrarTurno(trabajo, deps), { omitido: true });
  // pasa la hora, vuelve a fallar: hasta la medianoche de México
  t = ahora0 + 2 * 3600000;
  await IA.narrarTurno(trabajo, deps);
  e = await almacen.get(IA.ESTADO);
  assert.equal(e.sinUsoHasta, Date.parse('2026-12-19T06:00:00Z'));
  assert.match(avisos[1][1], /Hasta mañana/);
}

// 5 · narrarTurno con éxito: publica en el canal y el prompt lleva lo de Carlos
{
  const almacen = almacenFalso({ u1: vesper() });
  let visto = null;
  const envios = [], notas = [];
  const prov = { gemini: async (sistema, mensajes) => { visto = { sistema, mensajes }; return { bien: true, texto: 'El aire responde a tu círculo. @everyone' }; } };
  await IA.narrarTurno({ usuario: 'u1', nombre: 'Vesper', tipo: 'decir', texto: 'Hola, Milly', canal: 'c9', piso: 2 }, {
    almacen, proveedores: prov, enviar: async (c, x) => envios.push([c, x]), avisar: async () => assert.fail('no debía avisar'), anotar: async (m) => notas.push(m), dormir: () => nunca(),
  });
  assert.equal(envios[0][0], 'c9');
  assert.match(envios[0][1], /^📖 El aire responde/);
  assert.ok(!/@everyone/.test(envios[0][1]), 'nada de @everyone');
  assert.match(visto.sistema, /La torre BAJA/);
  assert.match(visto.sistema, /NO se le da ninguna pista/);
  assert.match(visto.sistema, /Una acción por turno/);
  assert.match(visto.sistema, /Un objeto por enemigo/);
  assert.match(visto.sistema, /SÓLO narras/);
  assert.match(visto.sistema, /Nombre: Vesper/);
  assert.match(visto.sistema, /Báculo de saúco/);
  assert.match(visto.sistema, /Piso 2:/);
  assert.match(visto.mensajes[0].texto, /Vesper dice: «Hola, Milly»/);
  assert.equal(notas[0].tipo, 'narra');
  assert.equal((await almacen.get(IA.ESTADO)).ultima, 'gemini');
}

// 6 · /rol hacer: con IA encola el turno; sin uso o con narrador humano, sólo la acción
{
  const rolHacer = (texto) => ({ type: 2, guild_id: 'g', channel_id: 'canal-1', member: { user: { id: 'u1', username: 'carlos' }, permissions: '0' }, data: { name: 'rol', options: [{ type: 1, name: 'hacer', options: [{ name: 'texto', value: texto }] }] } });
  const almacen = almacenFalso({ u1: vesper() });
  const cola = [];
  let r = await manejar(rolHacer('hago una reverencia'), { almacen, narradorIA: async (t) => cola.push(t), ahora: ahora0 });
  assert.match(r.data.content, /🎭 \*\*Vesper\*\*: \*hago una reverencia\*/);
  assert.match(r.data.content, /El narrador piensa/);
  assert.equal(cola.length, 1);
  assert.equal(cola[0].canal, 'canal-1');
  assert.equal(cola[0].piso, 2);

  await almacen.put(IA.ESTADO, { sinUsoHasta: ahora0 + 3600000 });
  r = await manejar(rolHacer('salto'), { almacen, narradorIA: async (t) => cola.push(t), ahora: ahora0 });
  assert.match(r.data.content, /descansa hasta las 15:00/);
  assert.equal(cola.length, 1);

  await almacen.put(IA.ESTADO, {});
  await almacen.put('__mesa', { modo: 'narrador' });
  r = await manejar(rolHacer('salto'), { almacen, narradorIA: async (t) => cola.push(t), ahora: ahora0 });
  assert.ok(!/narrador piensa/.test(r.data.content));
  assert.equal(cola.length, 1);

  // sin IA conectada, como antes
  r = await manejar(rolHacer('salto'), { almacen: almacenFalso({ u1: vesper() }), ahora: ahora0 });
  assert.equal(r.data.content, '🎭 **Vesper**: *salto*');
}

// 7 · /narrador ia: el Maestro de Rol ve el estado y lo puede prender
{
  const narr = (accion) => ({ type: 2, guild_id: 'g', channel_id: 'c', member: { user: { id: 'n1' }, permissions: String(1n << 5n) }, data: { name: 'narrador', options: [{ type: 1, name: 'ia', options: accion ? [{ name: 'accion', value: accion }] : [] }] } });
  const almacen = almacenFalso({ [IA.ESTADO]: { sinUsoHasta: ahora0 + 3600000, intentos: [{ id: 'gemini', error: 'cuota' }] } });
  let r = await manejar(narr(), { almacen, ahora: ahora0 });
  assert.match(r.data.content, /descansa hasta las 15:00/);
  assert.match(r.data.content, /gemini \(cuota\)/);
  r = await manejar(narr('prender'), { almacen, ahora: ahora0 });
  assert.match(r.data.content, /vuelve a la mesa/);
  assert.equal(IA.sinUso(await almacen.get(IA.ESTADO), ahora0), false);
}

console.log('ia.test: todo bien');
