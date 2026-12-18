// node rol/pruebas/motor.test.mjs
import assert from 'node:assert/strict';
import * as M from '../src/motor.js';
import { manejar } from '../src/manejar.js';
import { COMANDOS } from '../src/comandos.js';
import * as N from '../src/narrador.js';

// azar fijo: devuelve los valores en orden, convertidos a cara de dado
const fijo = (...caras) => { let k = 0; return () => (caras[k++ % caras.length] - 0.5) / 20; };

// dados
let r = M.tirar('2d6+1', () => 0.5);
assert.equal(r.tiradas.length, 2); assert.equal(r.total, 4 + 4 + 1);
assert.equal(M.tirar('d20', () => 0.999).total, 20);
assert.equal(M.tirar('5').total, 5);
assert.throws(() => M.tirar('hola'));
assert.throws(() => M.tirar('99d6'));

// ficha de La Torre: 15 puntos exactos + raza + oficio
const reparto = { fuerza: 4, resistencia: 3, mana: 3, suerte: 3, palomium: 2 };
const f = M.crearFicha({ nombre: 'Kael @everyone', raza: 'sharkita', animal: 'lobo', elemento: 'agua', oficio: 'herrero', reparto });
assert.equal(f.nombre, 'Kael everyone');
assert.deepEqual(f.atributos, { fuerza: 6, resistencia: 4, mana: 3, suerte: 3, palomium: 2 }); // +1+1 sharkita, +1 herrero
assert.equal(f.vida, 18); assert.equal(f.mana, 11);
assert.throws(() => M.crearFicha({ nombre: 'X', raza: 'sharkita', animal: 'lobo', elemento: 'agua', reparto: { fuerza: 5 } }), /exactamente 15/);
assert.throws(() => M.crearFicha({ nombre: 'X', raza: 'ninja', animal: 'lobo', elemento: 'agua', reparto }), /Raza/);
assert.throws(() => M.crearFicha({ nombre: 'X', raza: 'elfo', animal: 'lobo', elemento: 'rayo', reparto }), /Elemento/);
assert.throws(() => M.crearFicha({ nombre: 'X', raza: 'elfo', animal: '', elemento: 'luz', reparto }), /animal/);
assert.throws(() => M.crearFicha({ nombre: 'X', raza: 'elfo', animal: 'gato', elemento: 'luz', reparto: { ...reparto, fuerza: 11, resistencia: 0, mana: 0, suerte: 2, palomium: 2 } }), /Máximo/);
assert.equal(M.REGLAS.elementos.length, 9);

// habilidad: queda por revisar hasta que el narrador la ajusta
M.proponerHabilidad(f, 'Mordida abisal', 'Muerde y roba toda la vida del enemigo');
assert.equal(f.habilidad.estado, 'por revisar');
M.ajustarHabilidad(f, 'Muerde y recupera 2 de vida', 'resistencia');
assert.equal(f.habilidad.estado, 'aprobada'); assert.equal(f.atributos.resistencia, 5);
M.ajustarHabilidad(f, null, 'fuerza'); assert.equal(f.atributos.fuerza, 6); // el bono se da una sola vez

// reputación entre razas (reglas de Carlos)
assert.equal(M.opinion('humano', 'darkita'), -1);
assert.equal(M.opinion('humano', 'palomita'), 1);
assert.equal(M.opinion('darkita', 'palomita'), -1);
assert.equal(M.opinion('palomita', 'darkita'), 1);
assert.equal(M.opinion('elfo', 'enano'), 0);
assert.equal(M.precioPara(10, 'darkita'), 15);
assert.equal(M.precioPara(10, 'palomita'), 9);
assert.equal(M.precioPara(10, 'darkita', 'palomita'), 9);
assert.equal(M.pagaPara(100, 'darkita'), 70);

// pruebas
assert.equal(M.prueba(f, 'fuerza', 'normal', fijo(6)).exito, true);   // 6+6=12 ≥ 12
assert.equal(M.prueba(f, 'fuerza', 'normal', fijo(5)).exito, false);
assert.equal(M.prueba(f, 'suerte', 'heroica', fijo(20)).critico, true);
assert.equal(M.prueba(f, 'fuerza', 'facil', fijo(1)).exito, false);    // pifia

// vida y xp
assert.equal(M.cambiarVida(f, -100).caido, true);
M.cambiarVida(f, 5); assert.equal(f.vida, 5);
const x = M.darXp(f, 250); assert.equal(x.nivel, 3); assert.equal(x.subio, true);
assert.equal(M.vidaMaxima(f), 24); assert.equal(f.vida, 9);

// inventario
M.agregarObjeto(f, 'Poción', 2); M.agregarObjeto(f, 'poción');
assert.equal(f.inventario[0].cantidad, 3);
M.quitarObjeto(f, 'POCIÓN', 3); assert.equal(f.inventario.length, 0);
assert.throws(() => M.quitarObjeto(f, 'espada'));

// el bot completo con un almacén en memoria
const db = new Map();
const almacen = { get: async (u) => db.get(u) ?? null, put: async (u, v) => db.set(u, structuredClone(v)),
  fichas: async () => [...db].filter(([k]) => !k.startsWith('__')).map(([id, ficha]) => ({ id, ficha })) };
const jugador = { user: { id: '1', username: 'carlos' }, roles: [], permissions: '0' };
const narrador = { user: { id: '2', username: 'mazi' }, roles: ['99'], permissions: '0' };
const sub = (name, options) => [{ type: 1, name, options }];

let res = await manejar({ member: jugador, data: { name: 'ficha', options: sub('crear', [{ name: 'nombre', value: 'Kael' }, { name: 'raza', value: 'elfo' }, { name: 'animal', value: 'búho' }, { name: 'elemento', value: 'luz' }, ...Object.entries(reparto).map(([name, value]) => ({ name, value })), { name: 'oficio', value: 'erudito' }]) } }, { almacen });
assert.match(res.data.content, /Personaje creado/);
assert.equal(db.get('1').atributos.mana, 6); // 3 + 2 elfo + 1 erudito

res = await manejar({ member: jugador, data: { name: 'prueba', options: [{ name: 'atributo', value: 'mana' }] } }, { almacen, azar: fijo(6) });
assert.match(res.data.content, /Lo logra/);

res = await manejar({ member: jugador, data: { name: 'narrador', options: sub('xp', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 100 }]) } }, { almacen });
assert.equal(res.data.flags, 64); // el jugador no puede narrar

res = await manejar({ member: narrador, data: { name: 'narrador', options: sub('xp', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 100 }]) } }, { almacen, rolNarrador: '99' });
assert.match(res.data.content, /nivel 2/);

res = await manejar({ member: narrador, data: { name: 'narrador', options: sub('escena', [{ name: 'texto', value: 'Llueve @everyone' }]) } }, { almacen, rolNarrador: '99' });
assert.ok(!res.data.content.includes('@everyone'));
assert.deepEqual(res.data.allowed_mentions, { parse: [], users: [] });

res = await manejar({ member: jugador, data: { name: 'tirar', options: [{ name: 'dados', value: 'xyz' }] } }, { almacen });
assert.equal(res.data.flags, 64);


// combate: dos jugadores, el narrador arranca, se atacan por turnos
const otro = { user: { id: '3', username: 'luis' }, roles: [], permissions: '0' };
await manejar({ member: otro, data: { name: 'ficha', options: sub('crear', [{ name: 'nombre', value: 'Brea' }, { name: 'raza', value: 'darkita' }, { name: 'animal', value: 'búho' }, { name: 'elemento', value: 'luz' }, ...Object.entries(reparto).map(([name, value]) => ({ name, value }))]) } }, { almacen });
assert.equal(db.get('3').raza, 'darkita');
const cmb = (m, name, options = []) => manejar({ member: m, data: { name: 'combate', options: sub(name, options) } }, { almacen, rolNarrador: '99', azar: fijo(15) });
res = await cmb(jugador, 'iniciar'); assert.equal(res.data.flags, 64); // sólo narrador
await cmb(jugador, 'unirse'); await cmb(otro, 'unirse');
res = await cmb(narrador, 'iniciar'); assert.match(res.data.content, /Empieza el combate/);
const c0 = db.get('__combate'); assert.equal(c0.activo, true); assert.equal(c0.orden.length, 2);
const primero = c0.orden[0].id === '1' ? jugador : otro;
const segundo = primero === jugador ? otro : jugador;
res = await cmb(segundo, 'atacar', [{ name: 'objetivo', value: primero.user.id }]); assert.match(res.data.content, /No es tu turno/);
res = await cmb(primero, 'atacar', [{ name: 'objetivo', value: segundo.user.id }]);
assert.match(res.data.content, /ataca a/);
assert.deepEqual(res.data.allowed_mentions.users, [segundo.user.id]); // sólo avisa a quien sigue
assert.equal(db.get('__combate').orden[db.get('__combate').turno].id, segundo.user.id);
// a golpes hasta que alguien caiga
for (let k = 0; k < 40 && db.get('__combate').activo; k++) {
  const c = db.get('__combate'); const toca = c.orden[c.turno].id === '1' ? jugador : otro;
  res = await cmb(toca, 'atacar', [{ name: 'objetivo', value: toca === jugador ? '3' : '1' }]);
}
assert.match(res.data.content, /Gana/);
assert.equal(db.get('__combate').activo, false);

// ataque directo: el crítico duplica el daño
const nueva = (raza) => M.crearFicha({ nombre: 'A', raza, animal: 'oso', elemento: 'fuego', reparto });
const a1 = nueva('orco'), d1 = nueva('elfo');
const at = M.ataque(a1, d1, 'fuerza', () => 0.999); assert.equal(at.critico, true); assert.equal(at.dano, (6 + 3) * 2); // fuerza 6 → +3
// magia de elemento: gasta maná y sin maná no se puede
const mago = nueva('elfo'); mago.mana = 3;
M.ataque(mago, d1, 'mana', fijo(10)); assert.equal(mago.mana, 1);
assert.throws(() => M.ataque(mago, d1, 'mana', fijo(10)), /maná/);
assert.equal(M.ataque(a1, d1, 'fuerza', fijo(1)).acierta, false);

// tienda
const tnd = (m, name, options = []) => manejar({ member: m, data: { name: 'tienda', options: sub(name, options) } }, { almacen, rolNarrador: '99' });
res = await tnd(jugador, 'poner', [{ name: 'objeto', value: 'Poción' }, { name: 'precio', value: 4 }]); assert.equal(res.data.flags, 64);
assert.equal(db.get('__tienda'), undefined);
await tnd(narrador, 'poner', [{ name: 'objeto', value: 'Poción' }, { name: 'precio', value: 4 }]);
res = await tnd(jugador, 'comprar', [{ name: 'objeto', value: 'poción' }, { name: 'cantidad', value: 2 }]);
assert.match(res.data.content, /Le quedan 2 monedas/);
res = await tnd(jugador, 'comprar', [{ name: 'objeto', value: 'poción' }]); assert.match(res.data.content, /Cuesta 4 y tienes 2/);
res = await tnd(jugador, 'ver'); assert.match(res.data.content, /Poción — 4/);
db.get('3').monedas = 100;
res = await tnd(otro, 'ver'); assert.match(res.data.content, /Poción — 6/); assert.match(res.data.content, /te mira mal/);
await tnd(narrador, 'vendedor', [{ name: 'raza', value: 'palomita' }]);
res = await tnd(otro, 'ver'); assert.match(res.data.content, /Poción — 4/); // las palomitas aman a todos


// misiones
const mis = (m, name, options = []) => manejar({ member: m, data: { name: 'mision', options: sub(name, options) } }, { almacen, rolNarrador: '99' });
res = await mis(jugador, 'publicar', [{ name: 'titulo', value: 'x' }, { name: 'xp', value: 5 }]); assert.equal(res.data.flags, 64);
res = await mis(narrador, 'publicar', [{ name: 'titulo', value: 'Rescatar al @herrero' }, { name: 'xp', value: 150 }, { name: 'monedas', value: 10 }]);
assert.match(res.data.content, /Nueva misión 1:\*\* Rescatar al herrero/);
await mis(jugador, 'unirse', [{ name: 'numero', value: 1 }]);
res = await mis(jugador, 'unirse', [{ name: 'numero', value: 1 }]); assert.match(res.data.content, /Ya estás/);
const xpAntes = db.get('1').xp, monAntes = db.get('1').monedas;
res = await mis(narrador, 'completar', [{ name: 'numero', value: 1 }]);
assert.match(res.data.content, /Misión cumplida/);
assert.equal(db.get('1').xp, xpAntes + 150); assert.equal(db.get('1').monedas, monAntes + 10);
// a un darkita le pagan menos
res = await mis(narrador, 'publicar', [{ name: 'titulo', value: 'Cazar ratas' }, { name: 'xp', value: 0 }, { name: 'monedas', value: 10 }]);
await mis(otro, 'unirse', [{ name: 'numero', value: 2 }]);
const monOtro = db.get('3').monedas;
await mis(narrador, 'completar', [{ name: 'numero', value: 2 }]);
assert.equal(db.get('3').monedas, monOtro + 7);
res = await mis(jugador, 'ver'); assert.match(res.data.content, /No hay misiones/);

// ranking
res = await manejar({ member: jugador, data: { name: 'ranking' } }, { almacen });
assert.match(res.data.content, /^\*\*Ranking\*\*\n1\. /);
assert.doesNotMatch(res.data.content, /__/);


// narración: modo solo y modo narrador
const cmd = (m, name, options) => manejar({ member: m, data: { name, options } }, { almacen, rolNarrador: '99', azar: fijo(18, 3, 15, 7, 2, 4) });
res = await cmd(jugador, 'explorar', []);
assert.match(res.data.content, /explora el piso 1/);
assert.match(res.data.content, /encuentra algo/); assert.match(res.data.content, /🔎/);
assert.ok(db.get('1').inventario.length >= 1);
res = await cmd(jugador, 'narrador', sub('modo', [{ name: 'modo', value: 'narrador' }])); assert.equal(res.data.flags, 64);
res = await cmd(narrador, 'narrador', sub('modo', [{ name: 'modo', value: 'narrador' }])); assert.match(res.data.content, /segundo plano/);
const invAntes = db.get('1').inventario.length;
res = await cmd(jugador, 'explorar', [{ name: 'que', value: 'la estatua' }]);
assert.match(res.data.content, /El Narrador está en la mesa/); assert.equal(db.get('1').inventario.length, invAntes);
res = await cmd(narrador, 'narrador', sub('idea', [])); assert.equal(res.data.flags, 64); assert.match(res.data.content, /Secreto/);
await cmd(narrador, 'narrador', sub('modo', [{ name: 'modo', value: 'solo' }]));
assert.match((await cmd(jugador, 'explorar', [])).data.content, /explora/);
for (let k = 0; k < 50; k++) { assert.ok(N.hallazgo().texto.length > 20); assert.match(N.personaje(), /Secreto/); }

// habilidad por el bot
res = await cmd(jugador, 'ficha', sub('habilidad', [{ name: 'nombre', value: 'Luz cegadora' }, { name: 'descripcion', value: 'Ciega a todos para siempre' }]));
assert.match(res.data.content, /por revisar/);
res = await cmd(narrador, 'narrador', sub('habilidad', [{ name: 'jugador', value: '1' }, { name: 'ajuste', value: 'Ciega a uno por un turno' }, { name: 'bono', value: 'palomium' }]));
assert.match(res.data.content, /aprobada/); assert.equal(db.get('1').habilidad.descripcion, 'Ciega a uno por un turno');
res = await cmd(narrador, 'narrador', sub('piso', [{ name: 'jugador', value: '1' }, { name: 'numero', value: 9111 }]));
assert.equal(db.get('1').piso, 9111);

// pueblos: fogata → pueblo → gremio
const pb = (m, name, options = []) => manejar({ member: m, data: { name: 'pueblo', options: sub(name, options) } }, { almacen });
res = await pb(jugador, 'lista'); assert.match(res.data.content, /sólo fogatas/);
res = await pb(jugador, 'fundar', [{ name: 'nombre', value: 'Nueva Mazi' }]); assert.match(res.data.content, /funda \*\*Nueva Mazi/);
res = await pb(jugador, 'gremio'); assert.match(res.data.content, /todavía no/);
db.get('1').inventario.push({ nombre: 'Madera', cantidad: 500 });
res = await pb(jugador, 'aportar', [{ name: 'material', value: 'madera' }, { name: 'cantidad', value: 400 }]);
assert.match(res.data.content, /Villa/); assert.match(res.data.content, /Gremio/);
res = await pb(jugador, 'gremio'); assert.match(res.data.content, /Rango F/);
res = await pb(otro, 'unirse', [{ name: 'nombre', value: 'nueva mazi' }]); assert.match(res.data.content, /se muda/);
res = await pb(otro, 'ver'); assert.match(res.data.content, /Habitantes: 2/);
assert.throws(() => M.aportar(db.get('__pueblos')[0], db.get('3'), 'oro', 1), /No tienes/);
// una misión del pueblo le da puntos
await mis(narrador, 'publicar', [{ name: 'titulo', value: 'Muralla' }, { name: 'xp', value: 1 }, { name: 'pueblo', value: 'Nueva Mazi' }]);
const ptsAntes = db.get('__pueblos')[0].puntos;
await mis(narrador, 'completar', [{ name: 'numero', value: 3 }]);
assert.equal(db.get('__pueblos')[0].puntos, ptsAntes + 10);

// /empezar: crea el chat privado con el discord que da el Worker
const creados = [];
const discord = { crearCanalPrivado: async (g, u, n) => { creados.push([g, u, n]); return '777'; } };
res = await manejar({ guild_id: '55', member: jugador, data: { name: 'empezar' } }, { almacen, discord });
assert.match(res.data.content, /<#777>/); assert.deepEqual(creados, [['55', '1', 'carlos']]);
res = await manejar({ guild_id: '55', member: jugador, data: { name: 'empezar' } }, { almacen });
assert.match(res.data.content, /todavía no deja/);

// los comandos son válidos para Discord: nombres en minúscula y ≤ 32, descripciones ≤ 100
const revisar = (c) => {
  assert.match(c.name, /^[a-z0-9_-]{1,32}$/, c.name);
  assert.ok(c.description.length >= 1 && c.description.length <= 100, c.name);
  (c.options || []).forEach(revisar);
};
COMANDOS.forEach(revisar);

console.log('Bot de rol: todas las pruebas pasan.');
