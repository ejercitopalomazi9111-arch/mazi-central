// Simulador: juega miles de jugadas al azar con TODOS los comandos, como si
// fueran varias personas en Discord, y revisa que cada respuesta sea algo que
// Discord acepta (si no, sale «la aplicación no respondió»):
//   · nada truena (excepción sin atrapar),
//   · el texto existe y no pasa de 2000 caracteres,
//   · ninguna mención suelta (@everyone) ni campo vacío.
// Uso: node rol/pruebas/simulador.mjs [jugadas] [semilla]
import { manejar } from '../src/manejar.js';
import { COMANDOS } from '../src/comandos.js';

const JUGADAS = Number(process.argv[2] || 4000);
let semilla = Number(process.argv[3] || 7);
const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
const elige = (l) => l[Math.floor(azar() * l.length)];

const db = new Map();
const almacen = {
  get: async (k) => (db.has(k) ? structuredClone(db.get(k)) : null),
  put: async (k, v) => { db.set(k, structuredClone(v)); },
  fichas: async () => [...db].filter(([k]) => !k.startsWith('__')).map(([id, ficha]) => ({ id, ficha: structuredClone(ficha) })),
};
const enviados = [];
const discord = {
  crearCanalPrivado: async () => 'priv' + Math.floor(azar() * 1e6),
  crearCanalGrupo: async () => 'grp' + Math.floor(azar() * 1e6),
  enviar: async (canal, t) => { enviados.push([canal, t]); },
  darRol: async () => null,
  preparar: async () => ({ torre: 't', principal: 'p', registro: 'r', personajes: 'pe', resumen: 're', rolAventurero: 'ra', categoria: 'cat' }),
};

const JUGADORES = ['101', '102', '103', '104'];
const NOMBRES = ['Ana', 'Beto', 'Ceci', 'Dani'];
const miembro = (id, narrador = false) => ({ user: { id, username: NOMBRES[JUGADORES.indexOf(id)] || 'Narra' }, roles: [], permissions: narrador ? String(1 << 5) : '0' });
const TEXTOS = ['lobo', 'fuego', 'espada', 'lo ataco con todo', 'hola', 'el slime', 'búho', 'Mi habilidad: grito sónico', '1d20', 'arco', 'mago', 'piso 3', 'pez', 'agua'];

function valor(o) {
  if (o.choices) return elige(o.choices).value;
  switch (o.type) {
    case 3: return o.name === 'dados' ? elige(['1d20', '2d6+1', '3d8']) : elige(TEXTOS).slice(0, o.max_length || 100);
    case 4: { const lo = o.min_value ?? 0, hi = o.max_value ?? 10; return lo + Math.floor(azar() * (Math.min(hi, lo + 20) - lo + 1)); }
    case 5: return azar() < 0.5;
    case 6: return elige(JUGADORES);
    case 10: return Math.round(azar() * 100) / 10;
    default: return 'x';
  }
}

function opcionesDe(lista = []) {
  return lista.filter((o) => o.required || azar() < 0.5).map((o) => ({ name: o.name, type: o.type, value: valor(o) }));
}

function interaccion(cmd, yo, narrador) {
  const subs = (cmd.options || []).filter((o) => o.type === 1);
  const data = { name: cmd.name, options: [] };
  if (subs.length) { const s = elige(subs); data.options = [{ type: 1, name: s.name, options: opcionesDe(s.options) }]; } else data.options = opcionesDe(cmd.options);
  return { type: 2, guild_id: 'g', channel_id: elige(['p', 'p', 'p', 'priv1', 'r']), member: miembro(yo, narrador), data };
}

const problemas = new Map();
const anota = (clave, detalle) => { if (!problemas.has(clave)) problemas.set(clave, { veces: 0, detalle }); problemas.get(clave).veces++; };
const ruta = (i) => [i.data.name, i.data.options?.[0]?.type === 1 ? i.data.options[0].name : ''].join(' ').trim();

async function jugar(i) {
  let r;
  try { r = await manejar(i, { almacen, azar, discord, ahora: 1_800_000_000_000 + jugadas * 60_000, esperar: (p) => p }); }
  catch (e) { anota(`truena · ${ruta(i)}`, e.stack?.split('\n').slice(0, 3).join(' | ')); return; }
  if (!r) { anota(`sin respuesta · ${ruta(i)}`, ''); return; }
  if (r.type === 9) return;
  const c = r.data?.content;
  if (typeof c !== 'string' || !c.trim()) { if (!r.archivo) anota(`texto vacío · ${ruta(i)}`, JSON.stringify(r).slice(0, 200)); return; }
  if (c.length > 2000) anota(`pasa de 2000 · ${ruta(i)}`, `${c.length} caracteres: ${c.slice(0, 120)}…`);
  if (/@(everyone|here)/.test(c) && !(r.data.allowed_mentions?.parse?.length === 0)) anota(`mención suelta · ${ruta(i)}`, c.slice(0, 120));
  if (/undefined|NaN|\[object Object\]/.test(c)) anota(`texto roto · ${ruta(i)}`, c.match(/.{0,60}(undefined|NaN|\[object Object\]).{0,60}/)?.[0]);
}

let jugadas = 0;
// arranque: el narrador prepara, todos crean personaje y entran
await jugar({ type: 2, guild_id: 'g', channel_id: 'p', member: miembro('900', true), data: { name: 'narrador', options: [{ type: 1, name: 'preparar', options: [] }] } });
const RAZAS = ['humano', 'elfo', 'enano', 'sharkita', 'palomita', 'darkita'];
for (const [n, id] of JUGADORES.entries()) {
  await jugar({ type: 2, guild_id: 'g', channel_id: 'r', member: miembro(id), data: { name: 'empezar', options: [] } });
  const reparto = { fuerza: 3, resistencia: 3, mana: 3, suerte: 2, palomium: 0, destreza: 2, velocidad: 2 };
  const raza = RAZAS[n % RAZAS.length];
  // lo que la raza ya trae al máximo no lleva puntos: se pasan a fuerza
  const R = (await import('../src/motor.js')).RAZAS[raza];
  for (const x of Object.keys(reparto)) if ((R.fijos || []).includes(x) || (x === 'palomium' && R.sinPalomium)) { reparto.fuerza += reparto[x]; reparto[x] = 0; }
  await jugar({ type: 2, guild_id: 'g', channel_id: 'priv', member: miembro(id), data: { name: 'ficha', options: [{ type: 1, name: 'crear', options: [
    { name: 'nombre', value: NOMBRES[n] }, { name: 'raza', value: raza }, { name: 'animal', value: 'lobo' }, { name: 'elemento', value: 'fuego' },
    ...Object.entries(reparto).map(([name, value]) => ({ name, value })),
  ] }] } });
  await jugar({ type: 2, guild_id: 'g', channel_id: 'p', member: miembro(id), data: { name: 'entrar', options: [] } });
}
const vivos = (await almacen.fichas()).length;
if (vivos < JUGADORES.length) console.log(`⚠️ Sólo se crearon ${vivos} de ${JUGADORES.length} personajes.`);

const usos = new Map();
for (jugadas = 0; jugadas < JUGADAS; jugadas++) {
  const narrador = azar() < 0.12;
  const cmd = narrador ? COMANDOS.find((c) => c.name === 'narrador') : elige(COMANDOS.filter((c) => c.name !== 'narrador' || azar() < 0.1));
  const i = interaccion(cmd, narrador ? '900' : elige(JUGADORES), narrador);
  usos.set(ruta(i), (usos.get(ruta(i)) || 0) + 1);
  await jugar(i);
}

const largos = enviados.filter(([, t]) => String(t).length > 2000 * 20);
if (largos.length) anota('envío gigante a un canal', `${largos.length} envíos de más de 40000 caracteres`);

console.log(`Simulador: ${JUGADAS} jugadas, ${usos.size} comandos distintos, ${(await almacen.fichas()).length} personajes, ${enviados.length} mensajes a canales.`);
if (problemas.size) {
  console.log(`\n${problemas.size} problemas:`);
  for (const [k, v] of [...problemas].sort((a, b) => b[1].veces - a[1].veces)) console.log(`· ${k} (×${v.veces})\n    ${v.detalle}`);
  process.exit(1);
}
console.log('Ninguna respuesta rota: todo lo que contesta el bot lo acepta Discord.');
