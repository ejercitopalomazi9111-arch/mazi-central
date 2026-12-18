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
    const discord = this.env.DISCORD_TOKEN ? { crearCanalPrivado: (g, u, n) => crearCanalPrivado(this.env, g, u, n) } : null;
    return json(await manejar(i, { almacen, rolNarrador: this.env.ROL_NARRADOR || '', discord }));
  }
}

// Chat privado para crear el personaje: sólo lo ven el jugador y el bot.
// El token va en un secreto de Cloudflare (npx wrangler secret put DISCORD_TOKEN),
// nunca en el código. ROL_CATEGORIA (opcional) es la categoría donde se crean.
const VER = 1024n, ENVIAR = 2048n, HISTORIAL = 65536n, COMANDOS = 1n << 31n;
export async function crearCanalPrivado(env, guildId, userId, nombre) {
  const permitir = String(VER | ENVIAR | HISTORIAL | COMANDOS);
  const cuerpo = {
    name: `personaje-${String(nombre).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'nuevo'}`,
    type: 0,
    topic: 'Crea aquí tu personaje de La Torre del Aventurero con /ficha crear.',
    permission_overwrites: [
      { id: guildId, type: 0, deny: String(VER) }, // @everyone tiene el mismo id que el servidor
      { id: userId, type: 1, allow: permitir },
      ...(env.DISCORD_APP_ID ? [{ id: env.DISCORD_APP_ID, type: 1, allow: permitir }] : []),
    ],
    ...(env.ROL_CATEGORIA ? { parent_id: env.ROL_CATEGORIA } : {}),
  };
  const r = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
    method: 'POST',
    headers: { Authorization: `Bot ${env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error('No pude crear tu chat privado. Avisa al narrador.');
  return (await r.json()).id;
}
