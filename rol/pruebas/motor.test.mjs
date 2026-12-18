// node rol/pruebas/motor.test.mjs
import assert from 'node:assert/strict';
import * as M from '../src/motor.js';
import { manejar } from '../src/manejar.js';
import { COMANDOS } from '../src/comandos.js';

// azar fijo: devuelve los valores en orden, convertidos a cara de dado
const fijo = (...caras) => { let k = 0; return () => (caras[k++ % caras.length] - 0.5) / 20; };

// dados
let r = M.tirar('2d6+1', () => 0.5);
assert.equal(r.tiradas.length, 2); assert.equal(r.total, 4 + 4 + 1);
assert.equal(M.tirar('d20', () => 0.999).total, 20);
assert.equal(M.tirar('5').total, 5);
assert.throws(() => M.tirar('hola'));
assert.throws(() => M.tirar('99d6'));

// ficha
const f = M.crearFicha({ nombre: 'Kael @everyone', clase: 'guerrero', reparto: { fuerza: 2, mente: 2 } });
assert.equal(f.nombre, 'Kael everyone');
assert.deepEqual(f.atributos, { fuerza: 4, agilidad: 1, mente: 2, carisma: 0 });
assert.equal(f.vida, 18);
assert.throws(() => M.crearFicha({ nombre: 'X', clase: 'guerrero', reparto: { fuerza: 5 } }));
assert.throws(() => M.crearFicha({ nombre: 'X', clase: 'ninja' }));

// pruebas
assert.equal(M.prueba(f, 'fuerza', 'normal', fijo(8)).exito, true);   // 8+4=12 ≥ 12
assert.equal(M.prueba(f, 'fuerza', 'normal', fijo(7)).exito, false);
assert.equal(M.prueba(f, 'carisma', 'heroica', fijo(20)).critico, true);
assert.equal(M.prueba(f, 'fuerza', 'facil', fijo(1)).exito, false);    // pifia

// vida y xp
assert.equal(M.cambiarVida(f, -100).caido, true);
M.cambiarVida(f, 5); assert.equal(f.vida, 5);
const x = M.darXp(f, 250); assert.equal(x.nivel, 3); assert.equal(x.subio, true);
assert.equal(M.vidaMaxima(f), 22); assert.equal(f.vida, 9);

// inventario
M.agregarObjeto(f, 'Poción', 2); M.agregarObjeto(f, 'poción');
assert.equal(f.inventario[0].cantidad, 3);
M.quitarObjeto(f, 'POCIÓN', 3); assert.equal(f.inventario.length, 0);
assert.throws(() => M.quitarObjeto(f, 'espada'));

// el bot completo con un almacén en memoria
const db = new Map();
const almacen = { get: async (u) => db.get(u) ?? null, put: async (u, v) => db.set(u, structuredClone(v)) };
const jugador = { user: { id: '1', username: 'carlos' }, roles: [], permissions: '0' };
const narrador = { user: { id: '2', username: 'mazi' }, roles: ['99'], permissions: '0' };
const sub = (name, options) => [{ type: 1, name, options }];

let res = await manejar({ member: jugador, data: { name: 'ficha', options: sub('crear', [{ name: 'nombre', value: 'Kael' }, { name: 'clase', value: 'mago' }, { name: 'mente', value: 2 }]) } }, { almacen });
assert.match(res.data.content, /Personaje creado/);
assert.equal(db.get('1').atributos.mente, 4);

res = await manejar({ member: jugador, data: { name: 'prueba', options: [{ name: 'atributo', value: 'mente' }] } }, { almacen, azar: fijo(10) });
assert.match(res.data.content, /Lo logra/);

res = await manejar({ member: jugador, data: { name: 'narrador', options: sub('xp', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 100 }]) } }, { almacen });
assert.equal(res.data.flags, 64); // el jugador no puede narrar

res = await manejar({ member: narrador, data: { name: 'narrador', options: sub('xp', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 100 }]) } }, { almacen, rolNarrador: '99' });
assert.match(res.data.content, /nivel 2/);

res = await manejar({ member: narrador, data: { name: 'narrador', options: sub('escena', [{ name: 'texto', value: 'Llueve @everyone' }]) } }, { almacen, rolNarrador: '99' });
assert.ok(!res.data.content.includes('@everyone'));
assert.deepEqual(res.data.allowed_mentions, { parse: [] });

res = await manejar({ member: jugador, data: { name: 'tirar', options: [{ name: 'dados', value: 'xyz' }] } }, { almacen });
assert.equal(res.data.flags, 64);

// los comandos son válidos para Discord: nombres en minúscula y ≤ 32, descripciones ≤ 100
const revisar = (c) => {
  assert.match(c.name, /^[a-z0-9_-]{1,32}$/, c.name);
  assert.ok(c.description.length >= 1 && c.description.length <= 100, c.name);
  (c.options || []).forEach(revisar);
};
COMANDOS.forEach(revisar);

console.log('Bot de rol: todas las pruebas pasan.');
