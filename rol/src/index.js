// ── El bot de rol de Grupo Mazi · el Worker ──────────────────────────────
// Discord le manda cada «/comando» por HTTP a esta dirección. No hay proceso
// encendido 24/7 ni computadora de Carlos de por medio: Cloudflare lo despierta
// sólo cuando alguien juega, en el plan gratis.
//
// Las fichas viven en un Durable Object por servidor de Discord (SQLite,
// incluido gratis). Nada de llaves en el código: la llave pública de la app
// de Discord va en una variable (no es secreta) y el token de bot sólo lo usa
// registrar.mjs desde la compu de Carlos.
import { manejar } from './manejar.js';

const hex = (s) => new Uint8Array((s.match(/../g) || []).map((h) => parseInt(h, 16)));

async function firmaValida(req, cuerpo, llavePublica) {
  const firma = req.headers.get('X-Signature-Ed25519');
  const sello = req.headers.get('X-Signature-Timestamp');
  if (!firma || !sello || !llavePublica) return false;
  try {
    const llave = await crypto.subtle.importKey('raw', hex(llavePublica), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify('Ed25519', llave, hex(firma), new TextEncoder().encode(sello + cuerpo));
  } catch {
    return false;
  }
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return new Response('Bot de rol de Grupo Mazi: vivo.');
    if (req.method !== 'POST' || url.pathname !== '/interacciones') return new Response('No.', { status: 404 });

    const cuerpo = await req.text();
    if (!(await firmaValida(req, cuerpo, env.DISCORD_LLAVE_PUBLICA))) return new Response('Firma inválida.', { status: 401 });

    const i = JSON.parse(cuerpo);
    if (i.type === 1) return json({ type: 1 }); // PING de Discord al dar de alta la URL
    if (i.type !== 2 || !i.guild_id) return json({ type: 4, data: { content: 'Úsame dentro de un servidor.', flags: 64 } });

    // un objeto por servidor: las fichas de Grupo Mazi no se mezclan con otro
    const mesa = env.MESA.get(env.MESA.idFromName(i.guild_id));
    const r = await mesa.fetch('https://mesa/', { method: 'POST', body: cuerpo });
    return new Response(r.body, { headers: { 'Content-Type': 'application/json' } });
  },
};

export class Mesa {
  constructor(state, env) {
    this.state = state;
    this.sql = state.storage.sql;
    this.env = env;
    this.sql.exec('CREATE TABLE IF NOT EXISTS fichas (usuario TEXT PRIMARY KEY, datos TEXT NOT NULL, cambio INTEGER NOT NULL)');
  }

  async fetch(req) {
    const i = await req.json();
    const almacen = {
      get: async (u) => {
        const fila = this.sql.exec('SELECT datos FROM fichas WHERE usuario = ?', String(u)).toArray()[0];
        return fila ? JSON.parse(fila.datos) : null;
      },
      put: async (u, f) => {
        this.sql.exec('INSERT OR REPLACE INTO fichas (usuario, datos, cambio) VALUES (?, ?, ?)', String(u), JSON.stringify(f), Date.now());
      },
      // sólo personajes: las llaves internas empiezan con "__"
      fichas: async () => this.sql.exec("SELECT usuario, datos FROM fichas WHERE usuario NOT LIKE '\\_\\_%' ESCAPE '\\'").toArray()
        .map((r) => ({ id: r.usuario, ficha: JSON.parse(r.datos) })),
    };
    const env = this.env;
    const discord = env.DISCORD_TOKEN ? {
      crearCanalPrivado: (g, u, n, cat) => crearCanalPrivado(env, g, u, n, cat),
      crearCanalGrupo: (g, us, n, cat) => crearCanalGrupo(env, g, us, n, cat),
      enviar: (canal, texto) => enviar(env, canal, texto),
      darRol: (g, u, rol) => api(env, `/guilds/${g}/members/${u}/roles/${rol}`, 'PUT'),
      preparar: (g, rolNarrador) => preparar(env, g, rolNarrador),
    } : null;
    const esperar = (p) => this.state.waitUntil?.(p);
    return json(await manejar(i, { almacen, rolNarrador: env.ROL_NARRADOR || '', discord, esperar }));
  }
}

// ── Discord ───────────────────────────────────────────────────────────────
// El token va en un secreto de Cloudflare (npx wrangler secret put DISCORD_TOKEN),
// nunca en el código. ROL_CATEGORIA (opcional) es la categoría donde se crean
// los chats; /narrador preparar la crea sola si no hay.
const VER = 1024n, ENVIAR = 2048n, HISTORIAL = 65536n, COMANDOS = 1n << 31n, GESTIONAR = 16n, GESTIONAR_MENSAJES = 8192n;
const permitir = String(VER | ENVIAR | HISTORIAL | COMANDOS);

async function api(env, ruta, method = 'GET', cuerpo) {
  const r = await fetch(`https://discord.com/api/v10${ruta}`, {
    method,
    headers: { Authorization: `Bot ${env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!r.ok) throw new Error('Discord no me dejó hacer eso. Avisa al narrador.');
  return r.status === 204 ? null : r.json();
}

const slug = (t, pre) => `${pre}${String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'nuevo'}`;

// quiénes ven un canal privado: la gente dada, el bot y los Maestros de Rol
// (los moderadores y el dueño lo ven siempre por sus permisos de servidor)
function privados(env, guildId, usuarios) {
  return [
    { id: guildId, type: 0, deny: String(VER) }, // @everyone tiene el mismo id que el servidor
    ...usuarios.map((id) => ({ id, type: 1, allow: permitir })),
    ...(env.DISCORD_APP_ID ? [{ id: env.DISCORD_APP_ID, type: 1, allow: String(BigInt(permitir) | GESTIONAR | GESTIONAR_MENSAJES) }] : []),
    ...(env.ROL_NARRADOR ? [{ id: env.ROL_NARRADOR, type: 0, allow: permitir }] : []),
  ];
}

// Chat privado del registro: ahí se crea el personaje y luego es su inventario.
export async function crearCanalPrivado(env, guildId, userId, nombre, categoria) {
  const c = await api(env, `/guilds/${guildId}/channels`, 'POST', {
    name: slug(nombre, 'personaje-'),
    type: 0,
    topic: 'Tu chat privado de La Torre del Aventurero: crea tu personaje con /ficha crear. Aquí te llega tu inventario.',
    permission_overwrites: privados(env, guildId, [userId]),
    ...((categoria || env.ROL_CATEGORIA) ? { parent_id: categoria || env.ROL_CATEGORIA } : {}),
  });
  return c.id;
}

// Canal secundario para cuando el grupo se divide.
export async function crearCanalGrupo(env, guildId, usuarios, nombre, categoria) {
  const c = await api(env, `/guilds/${guildId}/channels`, 'POST', {
    name: slug(nombre, 'grupo-'),
    type: 0,
    topic: 'Una parte del grupo de La Torre del Aventurero. Aquí pelean y exploran aparte.',
    permission_overwrites: privados(env, guildId, usuarios),
    ...((categoria || env.ROL_CATEGORIA) ? { parent_id: categoria || env.ROL_CATEGORIA } : {}),
  });
  return c.id;
}

export async function enviar(env, canal, texto) {
  const partes = String(texto).match(/[\s\S]{1,1990}/g) || [];
  for (const content of partes) await api(env, `/channels/${canal}/messages`, 'POST', { content, allowed_mentions: { parse: [] } });
}

// /narrador preparar: la categoría completa de la torre.
// · la-torre y resumen: sólo el bot escribe (en resumen se piden los /resumen y la
//   respuesta llega sólo a quien pregunta, así que no se llena de mensajes).
// · rol-principal: todos ven; escriben sólo los aventureros (rol que da /entrar).
// · registro: todos escriben /empezar.  · personajes: sólo el bot publica.
export async function preparar(env, guildId, rolNarrador) {
  const rol = await api(env, `/guilds/${guildId}/roles`, 'POST', { name: '🗡️ Aventurero', color: 0x8b5cf6, mentionable: false });
  const cat = await api(env, `/guilds/${guildId}/channels`, 'POST', { name: '🗼 Torre del Aventurero', type: 4 });
  const bot = env.DISCORD_APP_ID ? [{ id: env.DISCORD_APP_ID, type: 1, allow: String(BigInt(permitir) | GESTIONAR_MENSAJES) }] : [];
  const narr = rolNarrador ? [{ id: rolNarrador, type: 0, allow: permitir }] : [];
  const soloLeer = [{ id: guildId, type: 0, allow: String(VER | HISTORIAL | COMANDOS), deny: String(ENVIAR) }, ...bot, ...narr];
  const canal = async (name, topic, permission_overwrites) => (await api(env, `/guilds/${guildId}/channels`, 'POST', { name, type: 0, topic, parent_id: cat.id, permission_overwrites })).id;
  return {
    categoria: cat.id,
    rolAventurero: rol.id,
    torre: await canal('🗼・la-torre', 'Qué es la torre y cómo se juega.', soloLeer),
    principal: await canal('⚔️・rol-principal', 'Aquí se juega. Todos pueden ver; escriben los aventureros.', [...soloLeer, { id: rol.id, type: 0, allow: permitir }]),
    registro: await canal('📝・registro', 'Usa /empezar para abrir tu chat privado y crear tu personaje.', [{ id: guildId, type: 0, allow: permitir }, ...bot]),
    personajes: await canal('🧙・personajes', 'Cada personaje nuevo aparece aquí.', soloLeer),
    resumen: await canal('📜・resumen', 'Usa /resumen reciente o /resumen historia: la respuesta sólo la ves tú.', soloLeer),
  };
}
