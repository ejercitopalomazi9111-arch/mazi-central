// node rol/pruebas/motor.test.mjs
import assert from 'node:assert/strict';
import * as M from '../src/motor.js';
import { manejar } from '../src/manejar.js';
import { COMANDOS } from '../src/comandos.js';
import * as N from '../src/narrador.js';
import * as C from '../src/clases.js';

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
// base sharkita (velocidad 20, fuerza 7, resistencia 6, lo demás 5) + reparto + 1 herrero
assert.deepEqual(f.atributos, { fuerza: 12, resistencia: 9, mana: 8, suerte: 8, palomium: 7, destreza: 5, velocidad: 20 });
assert.equal(f.vida, 28); assert.equal(f.mana, 21);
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
assert.equal(f.habilidad.estado, 'aprobada'); assert.equal(f.atributos.resistencia, 10);
M.ajustarHabilidad(f, null, 'fuerza'); assert.equal(f.atributos.fuerza, 12); // el bono se da una sola vez

// reputación entre razas (reglas de Carlos)
assert.equal(M.opinion('humano', 'darkita'), -1);
assert.equal(M.opinion('humano', 'palomita'), 1);
assert.equal(M.opinion('darkita', 'palomita'), -1);
assert.equal(M.opinion('palomita', 'darkita'), 1);
assert.equal(M.opinion('elfo', 'humano'), 0);
assert.equal(M.opinion('elfo', 'enano'), -1); assert.equal(M.opinion('enano', 'elfo'), -1);
assert.equal(M.opinion('orco', M.claveRaza('Duende')), -1);
assert.equal(M.opinion('humano', 'mediano'), 1);
assert.equal(M.precioPara(10, 'darkita'), 15);
assert.equal(M.precioPara(10, 'palomita'), 9);
assert.equal(M.precioPara(10, 'darkita', 'palomita'), 9);
assert.equal(M.pagaPara(100, 'darkita'), 70);

// pruebas
assert.equal(M.prueba(f, 'fuerza', 20, fijo(8)).exito, true);   // 8+12=20 ≥ 20
assert.equal(M.prueba(f, 'fuerza', 20, fijo(7)).exito, false);
assert.equal(M.prueba(f, 'suerte', 'heroica', fijo(20)).critico, true);
assert.equal(M.prueba(f, 'fuerza', 'facil', fijo(1)).exito, false);    // pifia

// vida y xp
assert.equal(M.cambiarVida(f, -100).caido, true);
M.cambiarVida(f, 5); assert.equal(f.vida, 5);
const x = M.darXp(f, 250); assert.equal(x.nivel, 3); assert.equal(x.subio, true);
assert.equal(M.vidaMaxima(f), 34); assert.equal(f.vida, 9);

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
assert.equal(db.get('1').atributos.mana, 12); // 8 elfo + 3 + 1 erudito
assert.equal(db.get('1').enJuego, false);
res = await manejar({ member: jugador, data: { name: 'explorar' } }, { almacen });
assert.match(res.data.content, /\/entrar/);

// el primero en entrar despierta en la casa de la figura de sombras
const casa = (accion, azar = fijo(15)) => manejar({ member: jugador, data: { name: 'casa', options: [{ name: 'accion', value: accion }] } }, { almacen, azar });
res = await manejar({ member: jugador, data: { name: 'entrar' } }, { almacen });
assert.match(res.data.content, /sin ventanas/);
res = await manejar({ member: jugador, data: { name: 'escaleras' } }, { almacen });
assert.match(res.data.content, /casa/);
res = await casa('salir'); assert.match(res.data.content, /no abre/);
await casa('romper'); await casa('explorar');
res = await casa('esperar'); assert.match(res.data.content, /figura de sombras/); assert.match(res.data.content, /No se escucha nada/);
res = await casa('seguir'); assert.match(res.data.content, /comedor/);
res = await casa('levantarse'); assert.match(res.data.content, /sienta/);
db.get('1').vida = 3;
res = await casa('comer'); assert.match(res.data.content, /pastel/); assert.equal(db.get('1').vida, M.vidaMaxima(db.get('1')));
res = await casa('guardar'); assert.match(res.data.content, /primer objeto/);
assert.equal(db.get('1').casa, null); assert.equal(db.get('1').piso, 1);
assert.ok(db.get('1').inventario.some((o) => o.nombre === 'Rebanada de pastel'));
res = await casa('comer'); assert.equal(res.data.flags, 64);
// la casa por su cuenta: si no la sigues, el almacén no deja sacar nada; robar puede salir mal
let ec = N.inicioCasa().estado;
for (const a of ['romper', 'romper', 'romper', 'salir', 'cajas']) ec = N.casa(ec, a, fijo(15), () => 'una espada').estado;
assert.equal(ec.lugar, 'almacen');
assert.match(N.casa(ec, 'cajas', fijo(15), () => 'una espada').texto, /una espada/);
assert.match(N.casa(ec, 'salir').texto, /barrera invisible/);
let rc = N.casa({ lugar: 'comedor', vioMueble: true, rehusos: 0, intentos: 0 }, 'robar', () => 0.1);
assert.equal(rc.efecto, 'robo-descubierto');

res = await manejar({ member: jugador, data: { name: 'prueba', options: [{ name: 'atributo', value: 'mana' }] } }, { almacen, azar: fijo(6) });
assert.match(res.data.content, /Lo logra/);

res = await manejar({ member: jugador, data: { name: 'narrador', options: sub('xp', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 100 }]) } }, { almacen });
assert.equal(res.data.flags, 64); // el jugador no puede narrar

res = await manejar({ member: narrador, data: { name: 'narrador', options: sub('xp', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 100 }]) } }, { almacen, rolNarrador: '99' });
assert.match(res.data.content, /más fuerte/);

res = await manejar({ member: narrador, data: { name: 'narrador', options: sub('escena', [{ name: 'texto', value: 'Llueve @everyone' }]) } }, { almacen, rolNarrador: '99' });
assert.ok(!res.data.content.includes('@everyone'));
assert.deepEqual(res.data.allowed_mentions, { parse: [], users: [] });

res = await manejar({ member: jugador, data: { name: 'tirar', options: [{ name: 'dados', value: 'xyz' }] } }, { almacen });
assert.equal(res.data.flags, 64);


// combate: dos jugadores, el narrador arranca, se atacan por turnos
const otro = { user: { id: '3', username: 'luis' }, roles: [], permissions: '0' };
const repartoD = { fuerza: 4, resistencia: 3, mana: 3, suerte: 3, destreza: 2 }; // los darkitas no usan palomium
res = await manejar({ member: otro, data: { name: 'ficha', options: sub('crear', [{ name: 'nombre', value: 'Brea' }, { name: 'raza', value: 'darkita' }, { name: 'animal', value: 'búho' }, { name: 'elemento', value: 'luz' }, ...Object.entries(reparto).map(([name, value]) => ({ name, value }))]) } }, { almacen });
assert.match(res.data.content, /no usan palomium/);
await manejar({ member: otro, data: { name: 'ficha', options: sub('crear', [{ name: 'nombre', value: 'Brea' }, { name: 'raza', value: 'darkita' }, { name: 'animal', value: 'búho' }, { name: 'elemento', value: 'luz' }, ...Object.entries(repartoD).map(([name, value]) => ({ name, value }))]) } }, { almacen });
assert.equal(db.get('3').raza, 'darkita');
// los demás entran con un evento (aquí el Gremio, la aventura, un enemigo o un huevo)
res = await manejar({ member: otro, data: { name: 'entrar' } }, { almacen, azar: () => 0.1 });
assert.match(res.data.content, /Gremio/); assert.equal(db.get('3').enJuego, true);
const cmb = (m, name, options = []) => manejar({ member: m, data: { name: 'combate', options: sub(name, options) } }, { almacen, rolNarrador: '99', azar: fijo(15) });
res = await cmb(jugador, 'iniciar'); assert.equal(res.data.flags, 64); // sólo narrador
await cmb(jugador, 'unirse'); await cmb(otro, 'unirse');
res = await cmb(narrador, 'iniciar'); assert.match(res.data.content, /Empieza el combate/);
const c0 = db.get('__combate'); assert.equal(c0.activo, true); assert.equal(c0.orden.length, 2);
const primero = c0.orden[0].id === '1' ? jugador : otro;
const segundo = primero === jugador ? otro : jugador;
res = await cmb(segundo, 'atacar', [{ name: 'objetivo', value: primero.user.id }]); assert.match(res.data.content, /No es tu turno/);
res = await cmb(primero, 'atacar', [{ name: 'objetivo', value: segundo.user.id }]);
assert.match(res.data.content, /le da a|falla|ataca/);
assert.deepEqual(res.data.allowed_mentions.users, [segundo.user.id]); // sólo avisa a quien sigue
assert.equal(db.get('__combate').orden[db.get('__combate').turno].id, segundo.user.id);
// a golpes hasta que alguien caiga
for (let k = 0; k < 40 && db.get('__combate').activo; k++) {
  const c = db.get('__combate'); const toca = c.orden[c.turno].id === '1' ? jugador : otro;
  res = await cmb(toca, 'atacar', [{ name: 'objetivo', value: toca === jugador ? '3' : '1' }]);
}
assert.match(res.data.content, /Gana/);
assert.equal(db.get('__combate').activo, false);

// golpe: crítico, creatividad, magia y destreza
const nueva = (raza, r = reparto) => M.crearFicha({ nombre: 'A', raza, animal: 'oso', elemento: 'fuego', reparto: r });
const a1 = nueva('orco'), d1 = nueva('elfo');
const g1 = M.golpe(a1, d1, { creatividad: 3 }, () => 0.999); assert.equal(g1.critico, true); assert.equal(g1.multiplicadores.critico, 2);
const vidaD = d1.vida;
const chafa = M.golpe(a1, M.crearFicha({ nombre: 'B', raza: 'elfo', animal: 'oso', elemento: 'fuego', reparto }), { creatividad: 1 }, fijo(15));
const epico = M.golpe(a1, M.crearFicha({ nombre: 'B', raza: 'elfo', animal: 'oso', elemento: 'fuego', reparto }), { creatividad: 5 }, fijo(15));
assert.ok(epico.dano >= chafa.dano * 6, `${epico.dano} vs ${chafa.dano}`); // creatividad 3 contra 0.25
assert.equal(M.golpe(a1, d1, {}, fijo(1)).acierta, false); assert.equal(d1.vida, vidaD);
const mago = nueva('elfo'); mago.mana = 3;
M.golpe(mago, d1, { elemento: 'fuego' }, fijo(10)); assert.equal(mago.mana, 1); assert.equal(mago.elementos[0].afinidad, 1);
assert.throws(() => M.golpe(mago, d1, { elemento: 'fuego' }, fijo(10)), /maná/);
assert.throws(() => M.golpe(nueva('elfo'), d1, { elemento: 'agua' }, fijo(10)), /pacto/);
const palo = nueva('palomita'); M.golpe(palo, d1, { elemento: 'agua' }, fijo(10)); assert.equal(palo.corrupcion, 1); // palomium: cualquier elemento
// más de 2 objetos: dado × destreza
const torpe = nueva('elfo'); torpe.atributos.destreza = 1;
const t1 = M.golpe(torpe, d1, { objetos: 4 }, fijo(10)); assert.equal(t1.excedidas, 2); assert.equal(t1.destreza.res, 'desastre'); assert.ok(t1.autodano > 0);
const enanoF = M.crearFicha({ nombre: 'Thor', raza: 'enano', animal: 'oso', elemento: 'tierra', reparto: { fuerza: 5, resistencia: 5, suerte: 5 } });
assert.equal(enanoF.atributos.destreza, 50);
assert.equal(M.golpe(enanoF, d1, { objetos: 5 }, fijo(5)).destreza.res, 'perfecto'); // 5 × 50 = 250
assert.match(M.textoGolpe(enanoF, d1, M.golpe(enanoF, d1, { creatividad: 4 }, fijo(18)), true), /creatividad ×2/); // con el Ojo de la Verdad
assert.doesNotMatch(M.textoGolpe(enanoF, d1, M.golpe(enanoF, d1, { creatividad: 4 }, fijo(18))), /\d/); // sin él: sólo palabras
assert.equal(M.creatividadDeTexto('lo mato'), 1);
assert.equal(M.creatividadDeTexto('tomo mi hermosa espada mata demonios, salto por la izquierda, subo tres pisos, activo oscurecer para que no me vea, cargo la espada con las tres lunas de Saturno y me tomo una poción de fuerza'), 4);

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
// el piso 1 es el tutorial de Carlos: el NPC enseña
db.get('1').piso = 1;
res = await cmd(jugador, 'explorar', []);
assert.match(res.data.content, /piso totalmente blanco/); assert.match(res.data.content, /se oyen tus pasos/);
res = await cmd(jugador, 'escaleras', []); assert.match(res.data.content, /no terminas el tutorial/);
db.get('1').piso = 6; // un piso normal
res = await cmd(jugador, 'explorar', []);
assert.match(res.data.content, /explora el piso 6/);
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
res = await pb(otro, 'unirse', [{ name: 'nombre', value: 'nueva mazi' }]); assert.match(res.data.content, /está en el piso/); // desde otro piso, no
db.get('3').piso = db.get('1').piso;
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
// topes de Discord: 25 opciones y 25 choices
const topes = (c) => { assert.ok((c.options || []).length <= 25, c.name); assert.ok((c.choices || []).length <= 25, c.name); (c.options || []).forEach(topes); };
COMANDOS.forEach(topes);
// las opciones obligatorias van antes que las opcionales
const orden = (c) => { const o = c.options || []; const k = o.findIndex((x) => !x.required); if (k >= 0) assert.ok(o.slice(k).every((x) => !x.required), c.name); o.forEach(orden); };
COMANDOS.forEach(orden);

// ── Día 2 ──────────────────────────────────────────────────────────────────
// razas con base propia
const dk = M.crearFicha({ nombre: 'D', raza: 'darkita', animal: 'cuervo', elemento: 'oscuridad', reparto: repartoD }, () => 0.5);
for (const [x, extra] of [['velocidad', 0], ['suerte', 3]]) assert.ok(dk.atributos[x] - extra >= 25 && dk.atributos[x] - extra <= 30, x);
assert.equal(dk.atributos.palomium, 0);
assert.throws(() => M.crearFicha({ nombre: 'E', raza: 'enano', animal: 'oso', elemento: 'tierra', reparto: { destreza: 5, fuerza: 10 } }), /máximo/);
const trol = M.crearFicha({ nombre: 'T', raza: 'troll', animal: 'oso', elemento: 'tierra', reparto });
const orc = M.crearFicha({ nombre: 'O', raza: 'orco', animal: 'oso', elemento: 'tierra', reparto });
assert.ok(M.vidaMaxima(trol) > 2 * M.vidaMaxima({ ...trol, raza: 'humano' }));
assert.equal(M.RAZAS.troll.dano, 2); assert.ok(orc.atributos.velocidad < 5);
assert.equal(nueva('sharkita').atributos.velocidad, 20);
assert.equal(M.claveRaza('Dracónido'), 'draconido'); assert.ok(M.RAZAS[M.claveRaza('Hombre lagarto')]);
assert.ok(Object.keys(M.RAZAS).length > 40);
// ficha vieja (antes del día 2) se completa
const vieja = { nombre: 'V', raza: 'elfo', animal: 'x', elemento: 'luz', atributos: { fuerza: 1, resistencia: 1, mana: 1, suerte: 1, palomium: 1 }, xp: 0, inventario: [], monedas: 0, piso: 1, vida: 5, mana: 5 };
M.normalizar(vieja); assert.equal(vieja.atributos.destreza, 8); assert.equal(vieja.elementos[0].nombre, 'luz'); assert.equal(vieja.fama, 0);

// pacto: los darkitas llevan 3 elementos; los demás cambian el suyo
M.pacto(dk, 'fuego'); M.pacto(dk, 'agua'); assert.equal(dk.elementos.length, 3);
assert.equal(M.pacto(dk, 'luz').soltado, 'oscuridad');
const hu = nueva('humano'); assert.equal(M.pacto(hu, 'agua', 'sacrificar su espada').soltado, 'fuego'); assert.equal(hu.elementos.length, 1);

// fama: cambia precios y se cuenta en otros pueblos
const heroe = nueva('humano');
assert.equal(M.rumor(heroe), null);
M.hazana(heroe, 'salvó a una niña en el bosque', 60);
assert.equal(M.precioPara(100, heroe, 'humano'), 85);
assert.match(M.rumor(heroe, () => 0), /salvó a una niña/);
const malo = nueva('darkita', repartoD); M.hazana(malo, 'quemó una granja', -80);
assert.equal(M.precioPara(10, malo, 'humano'), 20); assert.equal(M.pagaPara(100, malo, 'humano'), 50);

// mochila: lo mismo apilado cuenta como 1; las mochilas dan espacio
const carga = nueva('humano');
for (let k = 0; k < 10; k++) M.agregarObjeto(carga, `cosa ${k}`);
assert.throws(() => M.agregarObjeto(carga, 'otra'), /mochila/);
M.agregarObjeto(carga, 'cosa 1', 99); M.quitarObjeto(carga, 'cosa 0'); M.agregarObjeto(carga, 'Mochila grande');
assert.equal(M.espacio(carga), 30); M.agregarObjeto(carga, 'otra');

// muerte: 35 % de objetos, hospital de un piso de abajo, deuda y precio por tu cabeza
const muere = nueva('humano'); muere.piso = 12; muere.xp = 300; muere.monedas = 10;
for (let k = 0; k < 9; k++) muere.inventario.push({ nombre: `obj ${k}`, cantidad: 1 });
muere.inventario.push({ nombre: 'Carcaj', cantidad: 1 }, { nombre: 'Flechas', cantidad: 40 });
const dia = 86400000;
let m1 = M.morir(muere, [], fijo(3), 0);
assert.equal(m1.definitiva, false); assert.equal(m1.piso, 5); // el mercado del piso 5
assert.equal(m1.perdidos.length, 4); assert.ok(!m1.perdidos.includes('Flechas'));
assert.equal(muere.xp, 270); assert.equal(muere.monedas, 0); assert.equal(m1.deuda, 25 * 3 - 10);
assert.equal(M.revisarDeuda(muere, 5 * dia).castigos, 0);
assert.equal(M.revisarDeuda(muere, 8 * dia).castigos, 1); assert.equal(muere.fama, -20);
M.revisarDeuda(muere, 8 * dia); assert.equal(muere.fama, -20); // no castiga dos veces la misma semana
M.revisarDeuda(muere, 22 * dia); assert.equal(muere.fama, -60); assert.ok(muere.titulos.includes('se busca'));
muere.monedas = 1000; M.pagarDeuda(muere, 9999); assert.equal(muere.deuda, 0); assert.ok(!muere.titulos.includes('se busca'));
const novato = nueva('humano'); assert.equal(M.morir(novato, []).definitiva, true); assert.equal(novato.muerto, true); // piso 1: sin hospital abajo
const conPueblo = nueva('humano'); conPueblo.piso = 4;
assert.equal(M.morir(conPueblo, [{ piso: 2, puntos: 500 }]).piso, 2);

// zombi: 3 turnos, luego 2 en el siguiente combate, luego 1
const zb = nueva('humano'); M.morderZombi(zb);
assert.equal(M.zombiPasaTurno(zb), false); assert.equal(zb.zombi.turnos, 2);
M.zombiEntraACombate(zb); assert.equal(zb.zombi.turnos, 2); M.zombiEntraACombate(zb); assert.equal(zb.zombi.turnos, 1);
assert.equal(M.zombiPasaTurno(zb), true); assert.equal(M.destrezaEfectiva(zb), 0);

// escaleras: jefe cada 10 pisos, lobos del piso 7 tras una masacre
const sube = nueva('humano'); sube.piso = 10;
assert.equal(M.buscarEscaleras(sube, fijo(20)).jefe, true);
sube.jefes.push(10); assert.equal(M.buscarEscaleras(sube, fijo(20)).piso, 11);
sube.piso = 4; assert.equal(M.buscarEscaleras(sube, fijo(20)).puerta, "cueva"); sube.cueva = 99; assert.equal(M.buscarEscaleras(sube, fijo(20)).mercado, true);
sube.piso = 7; sube.masacres.push(7);
let k7 = 0; const lava = () => [0.999, 0.0005][k7++ % 2];
assert.match(M.buscarEscaleras(sube, lava).especial.nombre, /lava/);
k7 = 0; const nada = () => [0.999, 0.5][k7++ % 2];
assert.equal(M.buscarEscaleras(sube, nada).piso, 8);

// pueblos: máximo dos por piso (con guerra), no en mercados, alcalde, crece solo, coliseo
const ps = [];
M.fundarPueblo(ps, 'Alfa', 'a', 2, 0);
const beta = M.fundarPueblo(ps, 'Beta', 'b', 2, 0); // muy raro, pero se puede... y hay guerra
assert.deepEqual(beta.guerras, ['Alfa']); assert.deepEqual(ps[0].guerras, ['Beta']);
assert.throws(() => M.fundarPueblo(ps, 'Gama', 'c', 2, 0), /ya no cabe/);
ps.pop(); ps[0].guerras = [];
assert.throws(() => M.fundarPueblo(ps, 'Beta', 'b', 15, 0), /mercado/);
assert.equal(M.crecerSolo(ps[0], 3 * dia), 0); // sin alcalde no crece solo
ps[0].alcalde = 'Don Pepe'; assert.equal(M.crecerSolo(ps[0], 5 * dia), 2); // 2 días × 1 punto de campamento
assert.equal(M.sumarPuntos(ps[0], 2000, 'a').coliseo, true);
assert.equal(M.mayorSocio(ps[0]), null);

// el bot del día 2: pueblo con alcalde, visita, enemigo, botín, escaleras, narrador
const p2 = (m, name, options = [], extra = {}) => manejar({ member: m, data: { name: 'pueblo', options: sub(name, options) } }, { almacen, rolNarrador: '99', ...extra });
res = await p2(jugador, 'alcalde', [{ name: 'nombre', value: 'Kael' }]); assert.match(res.data.content, /otra persona/);
res = await p2(jugador, 'alcalde', [{ name: 'nombre', value: 'Doña Rosa' }]); assert.match(res.data.content, /alcalde/);
res = await p2(otro, 'alcalde', [{ name: 'nombre', value: 'Yo' }]); assert.match(res.data.content, /Sólo quien fundó/);
res = await p2(otro, 'visitar', [{ name: 'nombre', value: 'Nueva Mazi' }]); assert.match(res.data.content, /Te miran feo/); // un elfo fundó el pueblo; Brea es darkita
res = await p2(jugador, 'ver'); assert.match(res.data.content, /Mayor socio/); assert.match(res.data.content, /Doña Rosa/);
const pts = db.get('__pueblos')[0].puntos;
await p2(jugador, 'ver', [], { ahora: Date.now() + 3 * dia }); assert.ok(db.get('__pueblos')[0].puntos > pts); // creció solo
res = await p2(jugador, 'coliseo', [{ name: 'rival', value: '3' }]); assert.match(res.data.content, /coliseo/);

// combate contra enemigo con botín
const c2 = (m, name, options = []) => manejar({ member: m, data: { name: 'combate', options: sub(name, options) } }, { almacen, rolNarrador: '99', azar: fijo(17) });
await c2(narrador, 'terminar');
db.get('1').vida = 1000; db.get('1').atributos.velocidad = 50;
res = await c2(jugador, 'enemigo', [{ name: 'nombre', value: 'Slime' }]); assert.equal(res.data.flags, 64);
res = await c2(narrador, 'enemigo', [{ name: 'nombre', value: 'Slime' }, { name: 'piso', value: 1 }]); assert.match(res.data.content, /Aparece \*\*Slime/);
const pisoAntes = db.get('1').piso;
await c2(jugador, 'unirse');
const pisoOtro = db.get('3').piso; db.get('3').piso = pisoAntes + 1;
res = await c2(otro, 'unirse'); assert.match(res.data.content, /Ese combate es en el piso/); // otro piso: no se mete
db.get('3').piso = pisoOtro;
res = await c2(narrador, 'iniciar'); assert.match(res.data.content, /Turno de <@1>/);
res = await c2(jugador, 'accion', [{ name: 'tipo', value: 'defender' }]); assert.match(res.data.content, /turno completo/);
assert.match(res.data.content, /Slime/); // el enemigo juega solo
for (let k = 0; k < 30 && db.get('__combate').activo; k++) {
  res = await c2(jugador, 'atacar', [{ name: 'como', value: 'salto desde la roca, giro en el aire y le clavo la espada en el centro con todo mi peso' }]);
}
assert.match(res.data.content, /Victoria/); assert.match(res.data.content, /suelta/);
const bt = (m, name, options = []) => manejar({ member: m, data: { name: 'botin', options: sub(name, options) } }, { almacen });
res = await bt(jugador, 'ver'); assert.match(res.data.content, /orbe de habilidad/);
res = await bt(jugador, 'tomar', [{ name: 'objeto', value: 'orbe' }]); assert.match(res.data.content, /Orbe de habilidad/);
res = await bt(jugador, 'tomar', [{ name: 'objeto', value: db.get('__botin')[0].objetos[0] }]); assert.match(res.data.content, /ya tomaste/i);
assert.ok(db.get('1').inventario.some((o) => /Orbe/.test(o.nombre)));
db.get('1').piso = pisoAntes + 1; // en otro piso el botín ya no se alcanza
res = await bt(jugador, 'tomar', [{ name: 'objeto', value: 'materiales' }]); assert.match(res.data.content, /quedó en el piso/);
db.get('1').piso = pisoAntes;

// narrador: fama, pacto, masacre, jefe, guerra, muerte
const nr = (name, options) => manejar({ member: narrador, data: { name: 'narrador', options: sub(name, options) } }, { almacen, rolNarrador: '99', azar: fijo(3) });
res = await nr('fama', [{ name: 'jugador', value: '1' }, { name: 'cantidad', value: 40 }, { name: 'hazana', value: 'salvó a una niña de unos duendes' }]); assert.match(res.data.content, /fama crece/);
res = await nr('pacto', [{ name: 'jugador', value: '3' }, { name: 'elemento', value: 'fuego' }]); assert.match(res.data.content, /pacto con el dios del fuego/);
res = await nr('guerra', [{ name: 'pueblo', value: 'Nueva Mazi' }, { name: 'contra', value: 'nadie' }]); assert.equal(res.data.flags, 64);
res = await nr('jefe', [{ name: 'jugador', value: '1' }]); assert.match(res.data.content, /no es de jefe/);
res = await nr('estado', [{ name: 'jugador', value: '3' }, { name: 'estado', value: 'zombi' }]); assert.match(res.data.content, /muerde un zombi/);
res = await nr('muerte', [{ name: 'jugador', value: '3' }]); assert.match(res.data.content, /hospital|final/);
res = await manejar({ member: jugador, data: { name: 'ficha', options: sub('ver', []) } }, { almacen });
assert.match(res.data.content, /salvó a una niña/);
res = await manejar({ member: jugador, data: { name: 'escaleras' } }, { almacen, azar: fijo(20) });
assert.match(res.data.content, /sube al \*\*piso|último piso/);

// ── Día 3 ─────────────────────────────────────────────────────────────────
// tipos de piso: fijos por número, mercados y jefes primero
assert.equal(M.tipoPiso(5).tipo, 'mercado'); assert.equal(M.tipoPiso(10).tipo, 'jefe');
assert.deepEqual(M.tipoPiso(123), M.tipoPiso(123));
const conteo = { puzzle: 0, exterminio: 0, pueblo: 0 };
for (let p = 1; p <= 9111; p++) { const t = M.tipoPiso(p); if (t.tipo === 'puzzle') conteo.puzzle++; if (t.tipo === 'exterminio') conteo.exterminio++; if (t.pueblo && t.pueblo.puntos > 0) conteo.pueblo++; }
assert.ok(conteo.puzzle > 200 && conteo.puzzle < 500, `puzzles ${conteo.puzzle}`);
assert.ok(conteo.pueblo > 50 && conteo.pueblo < 250, `pueblos NPC ${conteo.pueblo}`); // rarísimos
const pisoNpc = [...Array(9111).keys()].map((k) => k + 1).find((p) => M.tipoPiso(p).pueblo?.puntos > 0);
const npc = M.puebloNpc(pisoNpc, 0);
assert.equal(npc.fundador, 'npc'); assert.ok(npc.razas.length >= 1 && !npc.razas.includes('darkita'));

// equipo: se equipa, pega más, se desgasta y se rompe
const guerrero = M.crearFicha({ nombre: 'G', raza: 'humano', animal: 'oso', elemento: 'fuego', reparto });
M.agregarObjeto(guerrero, 'Espada larga'); M.agregarObjeto(guerrero, 'Armadura de cuero'); M.agregarObjeto(guerrero, 'Poción');
assert.equal(guerrero.inventario[0].dur, 100); assert.equal(guerrero.inventario[2].dur, undefined);
assert.equal(M.equipar(guerrero, 'espada larga'), 'arma'); assert.equal(M.equipar(guerrero, 'Armadura de cuero'), 'armadura');
assert.throws(() => M.equipar(guerrero, 'Poción'), /no es arma/);
const rival = M.crearFicha({ nombre: 'R', raza: 'humano', animal: 'oso', elemento: 'fuego', reparto });
const conArma = M.golpe(guerrero, rival, { creatividad: 3 }, fijo(15, 3));
const sinArma = M.golpe(rival, M.crearFicha({ nombre: 'R2', raza: 'humano', animal: 'oso', elemento: 'fuego', reparto }), { creatividad: 3 }, fijo(15, 3));
assert.ok(conArma.dano > sinArma.dano, `${conArma.dano} vs ${sinArma.dano}`);
assert.equal(guerrero.inventario[0].dur, 98);
guerrero.inventario[0].dur = 2;
const rompe = M.golpe(guerrero, rival, { creatividad: 3 }, fijo(15, 3));
assert.ok(rompe.rotos.length === 1 && guerrero.equipo.arma === null);
assert.match(M.textoGolpe(guerrero, rival, rompe), /Se rompe/);
assert.throws(() => M.modificar(guerrero, 'Armadura de cuero', 'ligera'), /cuesta/);
guerrero.monedas = 50; M.modificar(guerrero, 'Armadura de cuero', 'ligera');
assert.match(M.textoInventario(guerrero, true), /Armadura de cuero — durabilidad \d+\/100 \[ligera\] \(equipado: armadura\)/);
assert.match(M.textoInventario(guerrero), /Armadura de cuero/); assert.match(M.textoInventario(guerrero), /todo tu maná/);

// amistad: a veces te dan un objeto, a veces se vuelven uno (deuda moral)
const slime = M.enemigo({ nombre: 'Slime', tipo: 'basico', piso: 3 });
assert.equal(M.hablar(guerrero, slime, 3, fijo(20)).deuda, true);
assert.equal(M.hablar(guerrero, slime, 3, fijo(1)).exito, false);
assert.match(N.regaloAmigo(slime, true, () => 0.1).objeto, /Huevo de Slime/);
M.hacerAliado(guerrero, slime, false, 'Pluma de Slime');
assert.deepEqual(guerrero.aliados[0], { nombre: 'Slime', piso: 3, deuda: false });

// materiales: todos para cada quien
const bm = M.crearBotin(slime, ['Daga'], 2, ['Hueso de Slime', 'Piel de Slime']);
assert.deepEqual(M.tomarMateriales(bm, 'a', guerrero), ['Hueso de Slime', 'Piel de Slime']);
assert.throws(() => M.tomarMateriales(bm, 'a', guerrero), /Ya tomaste/);
M.tomarMateriales(bm, 'b', rival); assert.equal(rival.inventario.length, 2);

// clases: oferta según cómo juegas, búsqueda por concepto, regalo de arma
assert.ok(C.CLASES.length >= 10);
for (const c of C.CLASES) { assert.equal(c.activas.length, 5, c.id); assert.ok(c.historia.length >= 4, c.id); assert.ok(c.rangos.length >= 4, c.id); }
const ladron = M.crearFicha({ nombre: 'L', raza: 'humano', animal: 'zorro', elemento: 'aire', reparto });
for (let k = 0; k < 10; k++) { M.anotarEstilo(ladron, 'sigilo'); M.anotarEstilo(ladron, 'velocidad'); }
assert.ok(C.ofrecerClases(ladron).some((c) => c.id === 'rey-ladron'));
const hablador = M.crearFicha({ nombre: 'H', raza: 'humano', animal: 'zorro', elemento: 'aire', reparto });
for (let k = 0; k < 10; k++) M.anotarEstilo(hablador, 'hablar');
assert.equal(C.ofrecerClases(hablador).length, 3);
assert.equal(C.buscarClases('guadaña')[0].id, 'nigromante-invierno');
assert.equal(C.buscarClases('quiero mascotas')[0].id, 'domadora-bestias');
assert.deepEqual(C.buscarClases('??'), []);
// el jefe del 10 abre el piso 0
ladron.piso = 10;
let jv = M.jefeVencido(ladron, 10);
assert.equal(jv.ofrecer, true); assert.equal(ladron.pisoCero, true);
assert.ok(ladron.inventario.some((o) => o.nombre === 'Encargo de jefe (piso 10)'));
const el = M.elegirClase(ladron, 'rey-ladron');
assert.equal(el.regalo, 'Daga de bandido'); assert.match(M.claseTexto(ladron), /Bandido — grado histórico \(recién ascendido\)/);
assert.throws(() => M.elegirClase(ladron, 'bardo-ultima-cancion'), /se mejora/);
// el del 20 obliga a mejorar en 10 pisos
jv = M.jefeVencido(ladron, 20);
assert.equal(jv.mejora, true); assert.deepEqual(ladron.clase.mejora, { desde: 20, limite: 30 });
ladron.piso = 30; ladron.jefes.push(30);
assert.equal(M.buscarEscaleras(ladron, fijo(20)).mejoraPendiente, true);
const mj = M.mejorarClase(ladron);
assert.equal(mj.rango, 2); assert.match(mj.capitulo, /callejón/); assert.equal(mj.regalo, null); // ya trae daga
const refl = M.espejo(ladron);
assert.equal(refl.tipo, 'espejo'); assert.ok(refl.atributos.velocidad > ladron.atributos.velocidad);
// encargos de jefe: el narrador los marca y el Gremio paga
assert.throws(() => M.canjearEncargos(ladron), /No tienes encargos/);
ladron.encargos[10] = 'cumplido';
const cj = M.canjearEncargos(ladron);
assert.deepEqual(cj.canjeados, [10]); assert.equal(cj.monedas, 100);
assert.ok(!ladron.inventario.some((o) => o.nombre === 'Encargo de jefe (piso 10)'));

// el bot del día 3: clase, reflejo, hablar, resumen, inventario al chat privado
const kael = db.get('1'); kael.piso = 10; kael.vida = M.vidaMaxima(kael); kael.muerto = false; db.set('1', kael);
res = await nr('jefe', [{ name: 'jugador', value: '1' }]); assert.match(res.data.content, /piso 0/);
const cl = (name, options = []) => manejar({ member: jugador, data: { name: 'clase', options: sub(name, options) } }, { almacen, azar: fijo(20) });
res = await cl('ver'); assert.match(res.data.content, /3 clases/);
res = await cl('buscar', [{ name: 'concepto', value: 'espada y velocidad' }]); assert.match(res.data.content, /espadachin-mil-cortes/);
res = await cl('elegir', [{ name: 'clase', value: 'espadachin-mil-cortes' }]); assert.match(res.data.content, /Espadachín/);
assert.equal(db.get('1').clase.id, 'espadachin-mil-cortes');
res = await cl('mejorar'); assert.equal(res.data.flags, 64); // todavía no hay mejora pendiente
const k2 = db.get('1'); k2.clase.mejora = { desde: 20, limite: 30 }; db.set('1', k2);
res = await cl('mejorar'); assert.match(res.data.content, /tu reflejo/);
assert.ok(db.get('__combate').prueba);
const ronda = (m, name, options = [], azar = fijo(20)) => manejar({ member: m, data: { name: 'combate', options: sub(name, options) } }, { almacen, rolNarrador: '99', azar });
for (let k = 0; k < 60 && db.get('__combate').activo; k++) {
  res = await ronda(jugador, 'atacar', [{ name: 'como', value: 'finto a la izquierda, giro sobre el talón y corto con todo desde abajo hacia el hombro' }]);
}
assert.match(res.data.content, /reflejo/);
assert.ok(!db.get('1').muerto); // la prueba del reflejo no mata
// hablar con un enemigo en un canal aparte (cada canal tiene su combate)
const enCanal = (m, name, options = [], azar = fijo(20)) => manejar({ channel_id: '55', member: m, data: { name: 'combate', options: sub(name, options) } }, { almacen, rolNarrador: '99', azar });
await enCanal(narrador, 'enemigo', [{ name: 'nombre', value: 'Lobo gris' }, { name: 'piso', value: 3 }]);
await enCanal(jugador, 'unirse');
res = await enCanal(narrador, 'iniciar'); assert.match(res.data.content, /Empieza el combate/);
assert.ok(db.get('__combate:55').activo); assert.ok(!db.get('__combate').activo);
res = await enCanal(jugador, 'hablar', [{ name: 'como', value: 'le ofrezco mi comida y le rasco detrás de la oreja' }]);
assert.match(res.data.content, /se hacen amigos/);
assert.ok(db.get('1').aliados.some((a) => a.nombre === 'Lobo gris'));
// resumen: desde la última vez y la historia
res = await manejar({ member: jugador, data: { name: 'resumen', options: sub('historia') } }, { almacen });
assert.equal(res.data.flags, 64); assert.match(res.data.content, /despierta en la casa/);
db.get('3').volvio = 0; db.set('3', { ...db.get('3'), volvio: 0, ultimoJuego: Date.now() });
res = await manejar({ member: otro, data: { name: 'resumen', options: sub('reciente') } }, { almacen });
assert.match(res.data.content, /Desde la última vez/); assert.match(res.data.content, /Lobo gris/);
// inventario al chat privado, sin llenarlo
const mandados = [];
const dsc = { enviar: async (canal, t) => { mandados.push([canal, t]); } };
const k3 = db.get('1'); k3.canal = '900'; db.set('1', k3);
await manejar({ member: jugador, data: { name: 'objeto', options: sub('usar', [{ name: 'nombre', value: 'Orbe de habilidad' }]) } }, { almacen, discord: dsc, ahora: 1e13 });
assert.equal(mandados.length, 1); assert.equal(mandados[0][0], '900'); assert.match(mandados[0][1], /Inventario de Kael/);
await manejar({ member: jugador, data: { name: 'ficha', options: sub('ver', []) } }, { almacen, discord: dsc, ahora: 1e13 + 1000 });
assert.equal(mandados.length, 1); // nada cambió y fue hace poco
// el pastel: te regresa al piso 1
res = await manejar({ member: jugador, data: { name: 'objeto', options: sub('usar', [{ name: 'nombre', value: 'Rebanada de pastel' }]) } }, { almacen });
assert.match(res.data.content, /piso 1/); assert.equal(db.get('1').piso, 1);
// narrador: preparar los canales y unir a alguien con un evento
const prep = [];
const dsc2 = { preparar: async () => ({ torre: 't', principal: 'p', registro: 'r', personajes: 'pe', resumen: 're', rolAventurero: 'ra', categoria: 'c' }), enviar: async (c, t) => prep.push([c, t]), darRol: async (g, u, r) => prep.push(['rol', u, r]) };
res = await manejar({ guild_id: 'g', member: narrador, data: { name: 'narrador', options: sub('preparar') } }, { almacen, rolNarrador: '99', discord: dsc2 });
assert.match(res.data.content, /Torre del Aventurero/); assert.equal(prep[0][0], 't'); assert.match(prep[0][1], /9111 pisos/);
const nuevo = { user: { id: '4', username: 'ana' }, roles: [], permissions: '0' };
await manejar({ member: nuevo, data: { name: 'ficha', options: sub('crear', [{ name: 'nombre', value: 'Ana' }, { name: 'raza', value: 'sharkita' }, { name: 'animal', value: 'gato' }, { name: 'elemento', value: 'agua' }, ...Object.entries(reparto).map(([name, value]) => ({ name, value }))]) } }, { almacen, discord: dsc2 });
assert.ok(prep.some(([c, t]) => c === 'pe' && /Nuevo personaje/.test(t)));
res = await manejar({ guild_id: 'g', member: narrador, data: { name: 'narrador', options: sub('unir', [{ name: 'jugador', value: '4' }, { name: 'forma', value: 'huevo' }]) } }, { almacen, rolNarrador: '99', discord: dsc2 });
assert.match(res.data.content, /huevo/); assert.equal(db.get('4').enJuego, true);
assert.ok(prep.some(([c, u, r]) => c === 'rol' && u === '4' && r === 'ra'));


// ── Día 4 ─────────────────────────────────────────────────────────────────
const A = await import('../src/armas.js');
const G = await import('../src/generador.js');
const P = await import('../src/pisos.js');
const V = await import('../src/vago.js');
const NV = await import('../src/novela.js');
const { crearPdf } = await import('../src/pdf.js');
const W = await import('../src/whatsapp.js');

// armas: más de 5000 por tipo, siempre las mismas, del sartén al destructor
assert.ok(A.ARMAS_POR_TIPO >= 5000, `${A.ARMAS_POR_TIPO}`);
assert.ok(A.TIPOS.length >= 200);
assert.deepEqual(A.arma('sartén', 4521), A.arma('sartén', 4521));
assert.notEqual(A.arma('sartén', 1).nombre, A.arma('sartén', 2).nombre);
const nombresSarten = new Set(Array.from({ length: A.ARMAS_POR_TIPO }, (_, n) => A.arma('sartén', n).nombre));
assert.equal(nombresSarten.size, A.ARMAS_POR_TIPO); // todas distintas
assert.ok(A.UNICAS.some((u) => /Destructor de Planetas Universales/.test(u.nombre) && /35 cabezas/.test(u.rasgo) && /diésel/.test(u.rasgo)));
assert.match(A.textoArma(A.armaAlAzar(() => 0.3)), /\*\*.+\*\*/);

// clases: miles, con historia de 4 capítulos y sin números
assert.ok(G.CLASES_GENERADAS > 10000);
const g5 = G.claseGenerada(5);
assert.equal(g5.activas.length, 5); assert.equal(g5.historia.length, 4); assert.equal(g5.rangos.length, 5);
assert.deepEqual(C.buscarClasePorId('g-5'), g5);
assert.equal(C.buscarClasePorId(`g-${G.CLASES_GENERADAS + 1}`), null);
assert.equal(C.ofrecerClases(M.crearFicha({ nombre: 'Z', raza: 'elfo', animal: 'gato', elemento: 'luz', reparto })).length, 3);
assert.ok(C.buscarClases('sartén cocina').length >= 1);
assert.ok(C.buscarClases('vaquero revólver').some((c) => /Pistolero/.test(c.rangos[1])));
assert.equal(C.gradoDe(1), 'histórico (recién ascendido)'); assert.equal(C.gradoDe(5), 'mítico (recién ascendido)');

// nadie ve números, salvo con el Ojo de la Verdad
const ojo = M.crearFicha({ nombre: 'O', raza: 'elfo', animal: 'gato', elemento: 'luz', reparto });
assert.doesNotMatch(M.textoFicha(ojo), /\d+\/\d+/);
assert.equal(V.veNumeros(ojo), false); ojo.inventario.push({ nombre: V.OJO, cantidad: 1 });
assert.equal(V.veNumeros(ojo), true); assert.match(M.textoFicha(ojo), /\d+\/\d+/);
assert.equal(V.cuantoDano(1, 100), 'hizo poco daño'); assert.equal(V.cuantoDano(60, 100), 'hizo un daño brutal');

// pisos: los de Carlos y 500+ procedurales con mapa
assert.match(P.piso(2).nombre, /Slime/); assert.match(P.piso(5).llegada, /Bienvenido a la Torre del Aventurero/);
assert.match(P.piso(11).salida, /monedas/);
for (let n = 1; n <= 520; n++) {
  const p = P.piso(n);
  assert.ok(p.nombre && p.mapa.includes('E') && p.mapa.includes('@') && p.enemigos.every((e) => e.historia), `piso ${n}`);
  if (n % 10 === 0 && ![10, 11].includes(n) && n !== 99) assert.ok(p.enemigos.some((e) => e.tipo === 'jefe') || n === 10, `jefe ${n}`);
}
assert.deepEqual(P.piso(333), P.piso(333));
assert.match(P.preguntarLibreta(3, 'cómo salgo del piso 3'), /oasis|pez/i);
assert.match(P.preguntarLibreta(3, 'qué hay en el piso 40'), /muy lejana a tu curso actual/);
const ap = P.apostar('dados', 10, fijo(20)); assert.equal(typeof ap.neto, 'number');
assert.throws(() => P.apostar('ruleta', 5), /Juegos/);
assert.equal(P.aguantaCalor('dracónido'), true); assert.equal(P.aguantaCalor('humano'), false);

// el bot en los pisos de Carlos
const d4 = new Map();
const alm4 = { get: async (k) => (d4.has(k) ? structuredClone(d4.get(k)) : null), put: async (k, v) => { d4.set(k, structuredClone(v)); }, fichas: async () => [...d4].filter(([k]) => !k.startsWith('__')).map(([id, ficha]) => ({ id, ficha })) };
const yo4 = { user: { id: '40', username: 'Ana' }, roles: [], permissions: '0' };
const ficha4 = M.crearFicha({ nombre: 'Ana', raza: 'humano', animal: 'zorro', elemento: 'luz', reparto });
ficha4.enJuego = true; ficha4.piso = 2; d4.set('40', ficha4);
const j4 = (name, options = [], azar = fijo(20)) => manejar({ member: yo4, channel_id: 'c1', data: { name, options } }, { almacen: alm4, azar, ahora: 1000 });
res = await j4('escaleras'); assert.match(res.data.content, /piedra gigante/);
res = await j4('explorar', [{ name: 'que', value: 'meto la pierna en un hoyo' }], () => 0.1);
assert.match(res.data.content, /slime naranja/i); assert.match(res.data.content, /bizco/);
res = await j4('combate', sub('hablar', [{ name: 'como', value: 'lo acaricio con la mano' }]), fijo(20));
assert.match(res.data.content, /simbiosis/); assert.match(res.data.content, /rey slime/);
assert.equal(d4.get('40').simbiosis, 1);
assert.ok(d4.get('40').inventario.some((o) => /Slime naranja/.test(o.nombre)));
res = await j4('escaleras'); assert.match(res.data.content, /piso 3/);
// piso 3: el camello y el pez
res = await j4('explorar', [{ name: 'que', value: 'aguanto al camello' }]); assert.match(res.data.content, /sin que el calor/);
res = await j4('escaleras', [], fijo(2)); assert.match(res.data.content, /pez gigantesco/);
assert.ok(d4.get('__combate:c1')?.activo || d4.get('__combate')?.activo);
// piso 4: el camino de la cueva
const f4 = d4.get('40'); f4.piso = 4; f4.jefes.push(3); d4.delete('__combate:c1'); d4.delete('__combate'); d4.set('40', f4);
for (const dir of P.CAMINO_CUEVA) res = await j4('camino', [{ name: 'direccion', value: dir }]);
assert.match(res.data.content, /salida de la cueva/);
res = await j4('escaleras'); assert.match(res.data.content, /Bienvenido a la Torre del Aventurero/);
// piso 11: los esqueletos
const f11 = d4.get('40'); f11.piso = 11; f11.monedas = 1000; d4.set('40', f11);
res = await j4('escaleras'); assert.match(res.data.content, /sombrero/);
res = await j4('apostar', [{ name: 'juego', value: 'caballos' }, { name: 'cantidad', value: 100 }], () => 0.1);
assert.match(res.data.content, /Pagan 4 a 1/); assert.equal(d4.get('40').esqueletos, 400);
res = await j4('escaleras'); assert.match(res.data.content, /piso 12/);
// mapa y libreta
res = await j4('mapa'); assert.equal(res.data.flags, 64); assert.match(res.data.content, /Piso 12/);
res = await j4('libreta', [{ name: 'pregunta', value: 'hola' }]); assert.match(res.data.content, /No tienes/);

// alguien nuevo termina el tutorial con la aventura ya empezada: la torre lo lleva con los principales
const beto = M.crearFicha({ nombre: 'Beto', raza: 'elfo', animal: 'búho', elemento: 'agua', reparto });
beto.enJuego = true; beto.piso = 1; beto.tutorial = true; d4.set('41', beto);
const yo41 = { user: { id: '41', username: 'Beto' }, roles: [], permissions: '0' };
const avisosPrincipal = [];
d4.set('__canales', { principal: 'cp' });
res = await manejar({ member: yo41, channel_id: 'c1', data: { name: 'escaleras', options: [] } }, { almacen: alm4, azar: fijo(20), ahora: 2000, discord: { enviar: async (c, t) => avisosPrincipal.push([c, t]) } });
assert.match(res.data.content, /Aventura en curso/); assert.match(res.data.content, /Aventureros principales:.*Ana/);
assert.match(res.data.content, /historia principal/); assert.match(res.data.content, /piso 12/);
assert.equal(d4.get('41').piso, 12); assert.equal(d4.get('41').incorporado, true); assert.equal(d4.get('41').simbiosis, 1);
assert.equal(avisosPrincipal[0][0], 'cp'); assert.match(avisosPrincipal[0][1], /Beto/);
// el primero de todos no tiene a quién alcanzar: sube normal al 2
const d5 = new Map([['50', Object.assign(M.crearFicha({ nombre: 'Uno', raza: 'elfo', animal: 'búho', elemento: 'agua', reparto }), { enJuego: true, piso: 1, tutorial: true })]]);
const alm5 = { get: async (k) => (d5.has(k) ? structuredClone(d5.get(k)) : null), put: async (k, v) => { d5.set(k, structuredClone(v)); }, fichas: async () => [...d5].filter(([k]) => !k.startsWith('__')).map(([id, ficha]) => ({ id, ficha })) };
res = await manejar({ member: { user: { id: '50' } }, data: { name: 'escaleras', options: [] } }, { almacen: alm5, azar: fijo(20) });
assert.match(res.data.content, /piso 2/); assert.equal(d5.get('50').piso, 2);

// nadie se salta pisos (18 dic): desde la casa del principio no se apuesta, ni se funda, ni se pelea
{
  const d = new Map();
  const al = { get: async (k) => (d.has(k) ? structuredClone(d.get(k)) : null), put: async (k, v) => { d.set(k, structuredClone(v)); }, fichas: async () => [...d].filter(([k]) => !k.startsWith('__')).map(([id, ficha]) => ({ id, ficha })) };
  const yo = { user: { id: '70', username: 'nuevo' }, roles: [], permissions: '0' };
  const jugar = (name, options = []) => manejar({ channel_id: 'p', member: yo, data: { name, options } }, { almacen: al, azar: () => 0.5 });
  const s1 = (n, o = []) => [{ type: 1, name: n, options: o }];
  await jugar('ficha', s1('crear', [{ name: 'nombre', value: 'Nuevo' }, { name: 'raza', value: 'humano' }, { name: 'animal', value: 'lobo' }, { name: 'elemento', value: 'agua' }, ...Object.entries({ fuerza: 3, resistencia: 3, mana: 3, suerte: 2, destreza: 2, velocidad: 2 }).map(([name, value]) => ({ name, value }))]));
  for (const [n, o] of [['apostar', [{ name: 'juego', value: 'dados' }, { name: 'cantidad', value: 1 }]], ['prueba', [{ name: 'atributo', value: 'fuerza' }]], ['combate', s1('unirse')], ['pueblo', s1('fundar', [{ name: 'nombre', value: 'Trampa' }])], ['explorar', []]]) {
    const r = await jugar(n, o); assert.equal(r.data.flags, 64, n); assert.match(r.data.content, /entras al juego/, n);
  }
  await jugar('entrar');
  assert.ok(d.get('70').casa);
  for (const [n, o] of [['apostar', [{ name: 'juego', value: 'dados' }, { name: 'cantidad', value: 1 }]], ['combate', s1('unirse')], ['pueblo', s1('fundar', [{ name: 'nombre', value: 'Trampa' }])], ['escaleras', []]]) {
    const r = await jugar(n, o); assert.equal(r.data.flags, 64, n); assert.match(r.data.content, /casa/, n);
  }
  assert.equal(d.get('__pueblos'), undefined);
}

// grados de historia (18 dic): para cruzar de grado tu historia tiene que pesar
{
  const C2 = await import('../src/clases.js');
  const f = M.crearFicha({ nombre: 'Gr', raza: 'humano', animal: 'lobo', elemento: 'agua', reparto: { fuerza: 5, resistencia: 5, mana: 5 } }, () => 0.5);
  f.clase = { id: C2.CLASES[0].id, rango: 2, desde: 10, mejora: { desde: 20, limite: 30 } };
  let r = M.mejorarClase(f); assert.ok(r.estancado); assert.equal(f.clase.rango, 2); assert.equal(f.clase.mejora, null);
  M.hazana(f, 'derrotó al dragón del piso 20', 100); M.jefeVencido(f, 20);
  assert.ok(M.pesoHistoria(f) >= 150);
  r = M.mejorarClase(f); assert.ok(!r.estancado); assert.equal(f.clase.rango, 3); assert.match(C2.gradoDe(3), /narrativo/);
  assert.deepEqual(C2.poderDeGrado(5, 10), { mult: C2.FORMA_REDUCIDA, reducida: true }); // un mítico en el piso 10: forma reducida
  assert.equal(C2.poderDeGrado(5, 60).mult, C2.PODER_GRADO[2]);
  f.piso = 5; assert.match(M.claseTexto(f), /forma reducida/);
}

// /empezar: un solo chat privado por persona (18 dic)
{
  const d = new Map(); let abiertos = 0; let borrado = false;
  const al = { get: async (k) => (d.has(k) ? structuredClone(d.get(k)) : null), put: async (k, v) => { d.set(k, structuredClone(v)); }, fichas: async () => [] };
  const dc = { crearCanalPrivado: async () => `c${++abiertos}`, enviar: async () => {}, existeCanal: async () => !borrado };
  const emp = () => manejar({ guild_id: 'g', channel_id: 'r', member: { user: { id: '80', username: 'x' }, roles: [], permissions: '0' }, data: { name: 'empezar' } }, { almacen: al, discord: dc });
  await emp(); let r = await emp(); await emp();
  assert.equal(abiertos, 1); assert.match(r.data.content, /Ya tienes tu chat privado: <#c1>/);
  borrado = true; r = await emp(); assert.equal(abiertos, 2); assert.match(r.data.content, /<#c2>/); // si lo borraron, otro
}

// bienvenida del chat privado (18 dic)
{
  const { bienvenidaPrivada } = await import('../src/manejar.js');
  const t = bienvenidaPrivada('5', 'Ana');
  assert.match(t, /\/ficha crear/); assert.match(t, /15 puntos/); assert.match(t, /\/entrar/);
  assert.ok(t.length < 1990, 'cabe en un mensaje');
}

// rol, novela y PDF
res = await j4('rol', sub('decir', [{ name: 'texto', value: 'Nadie se queda atrás' }])); assert.match(res.data.content, /«Nadie se queda atrás»/);
res = await j4('rol', sub('hacer', [{ name: 'texto', value: 'Toma su sartén y salta' }])); assert.match(res.data.content, /🎭 \*\*Ana\*\*: \*Toma su sartén y salta\*/);
const momentos = await NV.leerNovela(alm4);
assert.ok(momentos.length >= 10);
assert.ok(momentos.some((m) => m.tipo === 'decir' && m.texto === 'Nadie se queda atrás'));
const bloques = NV.escribirNovela(momentos);
const prosa = NV.novelaEnTexto(bloques);
assert.match(prosa, /—Nadie se queda atrás —\w+ Ana\./); assert.match(prosa, /CAPÍTULO/);
assert.doesNotMatch(prosa, /[\u{1F300}-\u{1FAFF}]/u); assert.doesNotMatch(prosa, /\*\*/);
const pdf = crearPdf(bloques, { titulo: 'La Torre del Aventurero' });
assert.equal(String.fromCharCode(...pdf.slice(0, 5)), '%PDF-'); assert.ok(pdf.length > 1500);
res = await j4('novela'); assert.equal(res.archivo.tipo, 'application/pdf'); assert.equal(res.data.attachments[0].filename, 'la-torre-del-aventurero.pdf');

// WhatsApp: código para vincular y textos que se vuelven comandos
res = await j4('whatsapp', sub('vincular')); assert.match(res.data.content, /vincular [A-Z0-9]{6}/); assert.equal(res.data.flags, 64);
assert.equal(Object.keys(d4.get('__whatsapp').codigos).length, 1);
assert.deepEqual(W.comandoDe('explorar el cofre'), { name: 'explorar', options: [{ name: 'que', value: 'el cofre' }] });
assert.equal(W.comandoDe('hola a todos').options[0].name, 'decir');
assert.equal(W.comandoDe('*desenvaina*').options[0].name, 'hacer');
assert.equal(W.comandoDe('ayuda'), null);
assert.equal(W.aWhatsApp('**Ana** ataca *fuerte*'), '*Ana* ataca _fuerte_');
const aviso = { entry: [{ changes: [{ value: { contacts: [{ wa_id: '52', profile: { name: 'Luis' } }], messages: [{ from: '52', type: 'text', text: { body: 'explorar' } }] } }] }] };
assert.deepEqual(W.mensajesDe(aviso), [{ tel: '52', nombre: 'Luis', texto: 'explorar' }]);
const llaveW = 'secreto-de-prueba';
const cuerpoW = JSON.stringify(aviso);
const { createHmac } = await import('node:crypto');
assert.equal(await W.firmaWhatsAppValida(cuerpoW, 'sha256=' + createHmac('sha256', llaveW).update(cuerpoW).digest('hex'), llaveW), true);
assert.equal(await W.firmaWhatsAppValida(cuerpoW, 'sha256=00', llaveW), false);
// una jugada desde WhatsApp entra a manejar() igual que una de Discord
res = await manejar(W.interaccionDe('40', 'Ana', 'g', 'c1', W.comandoDe('hola desde el teléfono')), { almacen: alm4, azar: fijo(10) });
assert.match(res.data.content, /hola desde el teléfono/);

console.log('Bot de rol: todas las pruebas pasan.');
