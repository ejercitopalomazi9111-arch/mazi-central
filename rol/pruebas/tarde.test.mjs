// Si una jugada tarda más de lo que Discord espera (3 s), el Worker contesta
// «pensando…» y manda la respuesta después por el webhook de la interacción.
import assert from 'node:assert/strict';
import { webcrypto as wc } from 'node:crypto';
const { default: worker } = await import('../src/index.js');

const par = await wc.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const pub = Buffer.from(await wc.subtle.exportKey('raw', par.publicKey)).toString('hex');
async function peticion(obj) {
  const cuerpo = JSON.stringify(obj), sello = '1';
  const firma = Buffer.from(await wc.subtle.sign('Ed25519', par.privateKey, new TextEncoder().encode(sello + cuerpo))).toString('hex');
  return new Request('https://x/interacciones', { method: 'POST', body: cuerpo, headers: { 'X-Signature-Ed25519': firma, 'X-Signature-Timestamp': sello } });
}
const llamadas = [];
globalThis.fetch = async (u, o = {}) => { llamadas.push([o.method || 'GET', String(u), o.body ? String(o.body) : '']); return new Response(null, { status: 204 }); };
const mesaQueTarda = (ms, data) => ({ idFromName: () => 'id', get: () => ({ fetch: () => new Promise((ok) => setTimeout(() => ok(new Response(JSON.stringify({ type: 4, data }), { headers: { 'Content-Type': 'application/json' } })), ms)) }) });
const pend = [];
const ctx = { waitUntil: (p) => pend.push(p) };
const i = { type: 2, guild_id: 'g', application_id: 'app', token: 'tok', data: { name: 'empezar' } };

// rápida: respuesta directa
let r = await worker.fetch(await peticion(i), { DISCORD_LLAVE_PUBLICA: pub, MESA: mesaQueTarda(10, { content: 'hola' }) }, ctx);
assert.equal((await r.json()).data.content, 'hola');

// lenta y privada: «pensando…» privado y luego se edita
r = await worker.fetch(await peticion(i), { DISCORD_LLAVE_PUBLICA: pub, MESA: mesaQueTarda(3000, { content: 'tu canal', flags: 64 }) }, ctx);
assert.deepEqual(await r.json(), { type: 5, data: { flags: 64 } });
await Promise.all(pend.splice(0));
assert.ok(llamadas.some(([m, u, b]) => m === 'PATCH' && u.endsWith('/webhooks/app/tok/messages/@original') && b.includes('tu canal')));

// lenta y pública: se borra el «pensando…» y llega como mensaje normal
llamadas.length = 0;
r = await worker.fetch(await peticion(i), { DISCORD_LLAVE_PUBLICA: pub, MESA: mesaQueTarda(3000, { content: 'el piso tiembla', flags: 0 }) }, ctx);
assert.equal((await r.json()).type, 5);
await Promise.all(pend.splice(0));
assert.ok(llamadas.some(([m, u]) => m === 'DELETE' && u.endsWith('@original')));
assert.ok(llamadas.some(([m, u, b]) => m === 'POST' && u.endsWith('/webhooks/app/tok') && b.includes('el piso tiembla')));
console.log('Respuestas tardías: bien.');
