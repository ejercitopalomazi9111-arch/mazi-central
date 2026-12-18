// node secre/pruebas-torre.mjs — el puente del grupo de WhatsApp con La Torre del Aventurero
import assert from 'node:assert/strict';
import { crearTorre } from './torre.mjs';

const mandados = [];
const pedidos = [];
let n = 0;
const buscar = async (url, op) => {
  pedidos.push({ url, op, cuerpo: JSON.parse(op.body) });
  return { ok: true, json: async () => ({ envios: [{ texto: 'Ana explora y encuentra un cofre.' }, { privado: true, texto: 'tu ficha' }] }) };
};
const t = crearTorre({
  url: 'https://rol.ejemplo/', llave: 'llave-larga', grupo: 'Torre del Aventurero',
  enviar: async (j, txt) => { mandados.push([j, txt]); return `id${++n}`; },
  grupos: async () => [{ id: 'g1@g.us', nombre: 'Torre del Aventurero' }],
  yo: () => ['carlos@s.whatsapp.net'], buscar,
});

assert.equal(crearTorre({ url: '', llave: 'x', grupo: 'y' }), null); // sin variables, apagado
assert.equal(t.esDeLaTorre({ grupo: true, chat: 'otro@g.us', nombreChat: 'Tareas', texto: 'hola' }), false);
assert.equal(t.esDeLaTorre({ grupo: true, chat: 'g1@g.us', nombreChat: 'torre del aventurero', texto: 'explorar' }), true);
assert.equal(t.esDeLaTorre({ grupo: false, chat: 'luis@s', texto: 'vincular ABC123' }), true);
assert.equal(t.esDeLaTorre({ grupo: false, chat: 'luis@s', texto: 'hola' }), false); // los directos normales son de Secre
assert.equal(t.esDeLaTorre({ grupo: true, chat: 'g1@g.us', texto: 'x', historico: true }), false);

await t.recibir({ id: 'm1', grupo: true, chat: 'g1@g.us', de: '5214421112233@s.whatsapp.net', nombre: 'Ana', texto: 'explorar' });
assert.equal(pedidos[0].url, 'https://rol.ejemplo/puente');
assert.equal(pedidos[0].op.headers.Authorization, 'Bearer llave-larga');
assert.deepEqual(pedidos[0].cuerpo.mensajes[0], { tel: '5214421112233', nombre: 'Ana', texto: 'explorar', enGrupo: true });
assert.deepEqual(mandados, [['g1@g.us', 'Ana explora y encuentra un cofre.'], ['5214421112233@s.whatsapp.net', 'tu ficha']]);

// su propio eco no se vuelve a jugar
await t.recibir({ id: 'id1', grupo: true, chat: 'g1@g.us', mio: true, texto: 'Ana explora y encuentra un cofre.' });
assert.equal(pedidos.length, 1);
// Carlos jugando desde su número: lo privado le llega a su «Mensaje a ti mismo»
await t.recibir({ id: 'm2', grupo: true, chat: 'g1@g.us', mio: true, nombre: 'Carlos', texto: 'ficha' });
assert.equal(pedidos[1].cuerpo.mensajes[0].tel, 'yo');
assert.deepEqual(mandados.at(-1), ['carlos@s.whatsapp.net', 'tu ficha']);

// lo de Discord llega al grupo
assert.equal(await t.alAviso('Brea (Discord) ataca al lobo'), true);
assert.deepEqual(mandados.at(-1), ['g1@g.us', 'Brea (Discord) ataca al lobo']);

console.log('Secre · torre: todas las pruebas pasan.');
