// ── El bot de rol de Grupo Mazi · el Worker ──────────────────────────────
// Discord le manda cada «/comando» por HTTP a esta dirección. No hay proceso
// encendido 24/7 ni computadora de Carlos de por medio: Cloudflare lo despierta
// sólo cuando alguien juega, en el plan gratis.
//
// Las fichas viven en un Durable Object por servidor de Discord (SQLite,
// incluido gratis). Nada de llaves en el código: la llave pública de la app
// de Discord va en una variable (no es secreta) y el token de bot sólo lo usa
// registrar.mjs desde la compu de Carlos.
import { manejar, WHATSAPP } from './manejar.js';
import * as W from './whatsapp.js';
import * as IA from './ia.js';
import { anotarNovela } from './novela.js';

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

// compara llaves sin dar pistas por el tiempo que tarda
async function mismaLlave(a, b) {
  const h = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t))));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0;
  for (let k = 0; k < x.length; k++) d |= x[k] ^ y[k];
  return d === 0;
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

// respuesta con archivo adjunto (la novela en PDF): multipart como pide Discord
function respuesta(r) {
  if (!r?.archivo) return json(r);
  const { archivo, ...resto } = r;
  const fd = new FormData();
  fd.append('payload_json', JSON.stringify(resto));
  fd.append('files[0]', new Blob([archivo.bytes], { type: archivo.tipo }), archivo.nombre);
  return new Response(fd);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return new Response('Bot de rol de Grupo Mazi: vivo.');

    // ── WhatsApp (Meta) ──
    if (url.pathname === '/whatsapp') {
      if (req.method === 'GET') {
        // alta del webhook: Meta pregunta con la palabra que Carlos inventó
        const ok = env.WHATSAPP_VERIFICAR && url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === env.WHATSAPP_VERIFICAR;
        return ok ? new Response(url.searchParams.get('hub.challenge') || '') : new Response('No.', { status: 403 });
      }
      const cuerpo = await req.text();
      if (!(await W.firmaWhatsAppValida(cuerpo, req.headers.get('X-Hub-Signature-256'), env.WHATSAPP_APP_SECRET))) return new Response('Firma inválida.', { status: 401 });
      const mensajes = W.mensajesDe(JSON.parse(cuerpo));
      if (mensajes.length && env.ROL_SERVIDOR) {
        const mesa = env.MESA.get(env.MESA.idFromName(env.ROL_SERVIDOR));
        await mesa.fetch('https://mesa/whatsapp', { method: 'POST', body: JSON.stringify({ guildId: env.ROL_SERVIDOR, mensajes }) });
      }
      return new Response('ok'); // Meta sólo quiere un 200
    }

    // ── Secre: el grupo de WhatsApp de la torre (Baileys, en Render) ──
    if (url.pathname === '/puente' && req.method === 'POST') {
      const dada = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      const ok = (env.SECRE_LLAVE && (await mismaLlave(dada, env.SECRE_LLAVE))) || (await salaLaConoce(env, dada));
      if (!ok) return new Response('No.', { status: 401 });
      if (!env.ROL_SERVIDOR) return json({ envios: [{ privado: true, texto: 'El bot de rol todavía no sabe en qué servidor de Discord se juega (falta ROL_SERVIDOR).' }] });
      const { mensajes = [], secreUrl = '' } = await req.json();
      const mesa = env.MESA.get(env.MESA.idFromName(env.ROL_SERVIDOR));
      const limpia = /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(secreUrl) ? secreUrl : '';
      const r = await mesa.fetch('https://mesa/puente', { method: 'POST', body: JSON.stringify({ guildId: env.ROL_SERVIDOR, mensajes: mensajes.slice(0, 5), secreUrl: limpia }) });
      return new Response(r.body, { headers: { 'Content-Type': 'application/json' } });
    }

    if (req.method !== 'POST' || url.pathname !== '/interacciones') return new Response('No.', { status: 404 });

    const cuerpo = await req.text();
    if (!(await firmaValida(req, cuerpo, env.DISCORD_LLAVE_PUBLICA))) return new Response('Firma inválida.', { status: 401 });

    const i = JSON.parse(cuerpo);
    if (i.type === 1) return json({ type: 1 }); // PING de Discord al dar de alta la URL
    if (i.type !== 2 || !i.guild_id) return json({ type: 4, data: { content: 'Úsame dentro de un servidor.', flags: 64 } });

    // un objeto por servidor: las fichas de Grupo Mazi no se mezclan con otro
    const mesa = env.MESA.get(env.MESA.idFromName(i.guild_id));
    // Discord sólo espera 3 segundos. Si la jugada tarda más (crear canales,
    // Discord lento), se contesta «pensando…» y la respuesta llega después.
    const jugada = mesa.fetch('https://mesa/', { method: 'POST', body: cuerpo }).then(async (r) => ({ tipo: r.headers.get('Content-Type') || 'application/json', cuerpo: await r.arrayBuffer() }));
    const pronto = await Promise.race([jugada, new Promise((ok) => setTimeout(() => ok(null), 2300))]);
    if (pronto) return new Response(pronto.cuerpo, { headers: { 'Content-Type': pronto.tipo } });
    if (i.type !== 2 || !ctx?.waitUntil) return new Response((await jugada).cuerpo, { headers: { 'Content-Type': (await jugada).tipo } });
    ctx.waitUntil(terminarTarde(env, i, jugada));
    return json({ type: 5, data: { flags: 64 } });
  },
};

export class Mesa {
  constructor(state, env) {
    this.state = state;
    this.sql = state.storage.sql;
    this.env = env;
    this.sql.exec('CREATE TABLE IF NOT EXISTS fichas (usuario TEXT PRIMARY KEY, datos TEXT NOT NULL, cambio INTEGER NOT NULL)');
  }

  almacen() {
    return {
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
  }

  // El narrador con IA: cada /rol hacer deja su turno en la cola y la alarma lo
  // narra aparte (la rotación entera puede tardar ~7 min; una alarma aguanta 15).
  async encolarIA(trabajo) {
    const almacen = this.almacen();
    const cola = (await almacen.get(IA.COLA)) || [];
    cola.push(trabajo);
    await almacen.put(IA.COLA, cola.slice(-20));
    if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + 50);
  }

  async alarm() {
    const almacen = this.almacen();
    const cola = (await almacen.get(IA.COLA)) || [];
    const trabajo = cola.shift();
    await almacen.put(IA.COLA, cola);
    if (trabajo && this.env.DISCORD_TOKEN) {
      const env = this.env;
      const rol = env.ROL_NARRADOR;
      await IA.narrarTurno(trabajo, {
        almacen,
        proveedores: IA.proveedores(env),
        enviar: (canal, texto) => enviar(env, canal, texto),
        avisar: async (canal, texto) => {
          const content = `${rol ? `<@&${rol}> ` : ''}${texto}`.slice(0, 1990);
          await api(env, `/channels/${canal}/messages`, 'POST', { content, allowed_mentions: { parse: [], roles: rol ? [rol] : [] } });
        },
        anotar: (m) => anotarNovela(almacen, Date.now(), m),
      }).catch((e) => console.log('[ia]', e.message));
    }
    if (cola.length) await this.state.storage.setAlarm(Date.now() + 50);
  }

  async fetch(req) {
    const datos = await req.json();
    const almacen = this.almacen();
    const env = this.env;
    const discord = env.DISCORD_TOKEN ? {
      crearCanalPrivado: (g, u, n, cat) => crearCanalPrivado(env, g, u, n, cat),
      crearCanalGrupo: (g, us, n, cat) => crearCanalGrupo(env, g, us, n, cat),
      enviar: (canal, texto) => enviar(env, canal, texto),
      // si lo borraron, se puede abrir otro; cualquier otro error cuenta como que existe
      existeCanal: (canal) => api(env, `/channels/${canal}`).then(() => true, (e) => !/\(404/.test(e.message)),
      darRol: (g, u, rol) => api(env, `/guilds/${g}/members/${u}/roles/${rol}`, 'PUT'),
      preparar: (g, rolNarrador) => preparar(env, g, rolNarrador),
    } : null;
    const esperar = (p) => this.state.waitUntil?.(p);
    const usaIA = discord && ((env.SALA && env.SECRE_LLAVE) || env.AI);
    const deps = { almacen, rolNarrador: env.ROL_NARRADOR || '', discord, esperar, narradorIA: usaIA ? (t) => this.encolarIA(t) : null };

    const ruta = new URL(req.url).pathname;
    // API oficial de Meta (1 a 1): cada quien recibe por su número
    if (ruta === '/whatsapp') {
      for (const m of datos.mensajes) {
        const r = await this.desdeWhatsApp({ ...m, via: 'meta' }, datos.guildId, deps);
        if (r.privado) await W.enviarWhatsApp(env, m.tel, r.privado).catch(() => {});
        if (r.publico) await this.aWhatsApp(r.publico, { almacen, esperar: (p) => p, excepto: null, tel: m.tel, suyo: r.suyo });
      }
      return json({ ok: true });
    }
    // Secre (grupo de WhatsApp): lo público al grupo, lo privado a esa persona
    if (ruta === '/puente') {
      // Secre avisa dónde vive (su dirección en Render), así no hay que configurarla
      // y le da una ficha nueva con la que el bot le habla de regreso (POST /torre)
      let ficha;
      if (datos.secreUrl) {
        ficha = crypto.randomUUID() + crypto.randomUUID();
        await almacen.put('__secre_url', datos.secreUrl);
        await almacen.put('__secre_ficha', ficha);
      }
      const envios = [];
      for (const m of datos.mensajes) {
        const r = await this.desdeWhatsApp({ ...m, via: 'secre' }, datos.guildId, deps);
        if (r.privado) envios.push({ privado: true, texto: W.aWhatsApp(r.privado) });
        if (r.publico) {
          envios.push({ texto: W.aWhatsApp(r.suyo || r.publico) });
          await this.aWhatsApp(r.publico, { almacen, esperar, soloMeta: true });
        }
      }
      return json(ficha ? { envios, ficha } : { envios });
    }

    const i = datos;
    const r = await manejar(i, deps);
    // lo público del canal principal también llega a quienes juegan por WhatsApp
    try {
      const canales = (await almacen.get('__canales')) || {};
      if (r?.data?.content && !(r.data.flags & 64) && i.channel_id === canales.principal) {
        const yo = i.member?.user?.id;
        const f = yo ? await almacen.get(yo) : null;
        const cabeza = i.data?.name === 'rol' ? '' : `_${f?.nombre || 'Alguien'} (Discord) · /${i.data?.name}_\n`;
        await this.aWhatsApp(cabeza + r.data.content, { almacen, esperar, excepto: yo });
      }
    } catch { /* el puente nunca rompe la jugada */ }
    return respuesta(r);
  }

  // Manda algo a todo WhatsApp: al grupo de Secre (si hay) y a los números de
  // la API de Meta (menos a quien ya lo vio). soloMeta: el grupo ya lo recibe.
  async aWhatsApp(texto, { almacen, esperar, excepto = null, tel = null, suyo = null, soloMeta = false }) {
    const env = this.env;
    const envios = [];
    const secre = env.SECRE_URL || (await almacen.get('__secre_url'));
    const ficha = (await almacen.get('__secre_ficha')) || env.SECRE_LLAVE;
    if (!soloMeta && secre && ficha) {
      envios.push(fetch(`${secre.replace(/\/+$/, '')}/torre`, {
        method: 'POST', headers: { Authorization: `Bearer ${ficha}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: W.aWhatsApp(texto) }),
      }).catch(() => {}));
    }
    const w = (await almacen.get(WHATSAPP)) || { telefonos: {} };
    for (const [t, v] of Object.entries(w.telefonos || {})) {
      if (v.via !== 'meta' || v.usuario === excepto) continue;
      envios.push(W.enviarWhatsApp(env, t, t === tel && suyo ? suyo : texto).catch(() => {}));
    }
    if (envios.length) await esperar(Promise.all(envios));
  }

  // Un mensaje de WhatsApp se juega como si fuera un /comando de Discord.
  // Regresa { privado, publico, suyo }: lo público ya salió en Discord.
  async desdeWhatsApp({ tel, nombre, texto, via }, guildId, deps) {
    const { almacen, discord } = deps;
    const w = (await almacen.get(WHATSAPP)) || { codigos: {}, telefonos: {} };
    w.codigos ||= {}; w.telefonos ||= {};
    const v = /^\s*vincular\s+([a-z0-9]{6})\s*$/i.exec(String(texto));
    if (v) {
      const c = w.codigos[v[1].toUpperCase()];
      if (!c || Date.now() - c.t > 3600000) return { privado: 'Ese código no sirve o ya venció. Pide otro en Discord con /whatsapp vincular.' };
      for (const [t, x] of Object.entries(w.telefonos)) if (x.usuario === c.usuario && x.via === via) delete w.telefonos[t];
      w.telefonos[tel] = { usuario: c.usuario, via };
      delete w.codigos[v[1].toUpperCase()];
      await almacen.put(WHATSAPP, w);
      const f = await almacen.get(c.usuario);
      return { privado: `Listo: ya juegas como *${f?.nombre || 'tu personaje'}* desde WhatsApp. Lo que pase en Discord también te llega.\n\n${W.textoAyuda()}` };
    }
    const usuario = w.telefonos[tel]?.usuario;
    if (!usuario) {
      // en el grupo, a quien no se ha vinculado sólo se le explica una vez cada tanto
      if (via === 'secre' && Date.now() - (w.avisados?.[tel] || 0) < 6 * 3600000) return {};
      w.avisados = { ...(w.avisados || {}), [tel]: Date.now() };
      await almacen.put(WHATSAPP, w);
      return { privado: 'Hola. Para jugar La Torre del Aventurero desde WhatsApp: en Discord usa /whatsapp vincular y mándame aquí el código que te dé (vincular ABC123).' };
    }
    const comando = W.comandoDe(texto);
    if (!comando) return { privado: W.textoAyuda() };
    const canales = (await almacen.get('__canales')) || {};
    const f = await almacen.get(usuario);
    const quien = f?.nombre || nombre;
    const r = await manejar(W.interaccionDe(usuario, quien, guildId, canales.principal || '', comando), deps);
    const contenido = r?.data?.content;
    if (!contenido) return {};
    if (r.data.flags & 64) return { privado: contenido };
    const cabeza = comando.name === 'rol' ? '' : `📱 *${quien}* (WhatsApp): ${String(texto).replace(/[@`]/g, '').slice(0, 200)}\n`;
    if (discord && canales.principal) await discord.enviar(canales.principal, cabeza + contenido).catch(() => {});
    return { publico: cabeza + contenido, suyo: comando.name === 'rol' ? null : contenido };
  }
}

// ── Secre se presenta con la llave de La Sala ────────────────────────────────
// Así no hay que copiar ninguna llave entre Render y Cloudflare: si La Sala
// reconoce la llave como de su dueño, es Secre. Se recuerda 10 min por llave.
const conocidas = new Map();
async function salaLaConoce(env, llave) {
  if (!llave || llave.length < 8) return false;
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(llave)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const ya = conocidas.get(h);
  if (ya && ya.hasta > Date.now()) return ya.ok;
  const pedir = env.SALA ? (u, o) => env.SALA.fetch(u, o) : fetch;
  const r = await pedir('https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/secre?k=torre', { headers: { 'X-Llave': llave } }).catch(() => null);
  const ok = !!(r && r.status === 200);
  if (!ok) console.log(`[puente] La Sala no reconoció la llave (${r ? r.status : 'sin respuesta'})`);
  conocidas.set(h, { ok, hasta: Date.now() + (ok ? 600_000 : 60_000) });
  return ok;
}

// ── Discord ───────────────────────────────────────────────────────────────
// El token va en un secreto de Cloudflare (npx wrangler secret put DISCORD_TOKEN),
// nunca en el código. ROL_CATEGORIA (opcional) es la categoría donde se crean
// los chats; /narrador preparar la crea sola si no hay.
const VER = 1024n, ENVIAR = 2048n, HISTORIAL = 65536n, COMANDOS = 1n << 31n, GESTIONAR = 16n, GESTIONAR_MENSAJES = 8192n;
// Discord no deja que el bot reparta permisos que él mismo no tiene: sólo ver, escribir e historial
// (los /comandos ya los tiene todo el servidor por defecto).
const permitir = String(VER | ENVIAR | HISTORIAL);

// La respuesta que tardó: se borra el «pensando…» (privado) y llega como mensaje
// normal (o privado si era privado). Si algo falla, al menos se avisa.
async function terminarTarde(env, i, jugada) {
  const base = `https://discord.com/api/v10/webhooks/${i.application_id}/${i.token}`;
  try {
    const { tipo, cuerpo } = await jugada;
    let datos, archivo = null;
    if (tipo.includes('json')) datos = JSON.parse(new TextDecoder().decode(cuerpo)).data || {};
    else {
      const fd = await new Response(cuerpo, { headers: { 'Content-Type': tipo } }).formData();
      datos = JSON.parse(fd.get('payload_json') || '{}').data || {};
      archivo = fd.get('files[0]');
    }
    const privado = (datos.flags || 0) & 64;
    if (!privado) await fetch(`${base}/messages/@original`, { method: 'DELETE' }).catch(() => {});
    const envio = { ...datos, flags: privado ? 64 : 0 };
    const metodo = privado ? 'PATCH' : 'POST';
    const destino = privado ? `${base}/messages/@original` : base;
    let r;
    if (archivo) {
      const fd = new FormData();
      fd.append('payload_json', JSON.stringify(envio));
      fd.append('files[0]', archivo, archivo.name || 'archivo');
      r = await fetch(destino, { method: metodo, body: fd });
    } else r = await fetch(destino, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(envio) });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  } catch (e) {
    console.log('[tarde]', e.message);
    await fetch(`${base}/messages/@original`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: 'Algo falló al terminar tu jugada. Inténtalo otra vez.' }) }).catch(() => {});
  }
}

async function api(env, ruta, method = 'GET', cuerpo, intento = 0) {
  const r = await fetch(`https://discord.com/api/v10${ruta}`, {
    method,
    headers: { Authorization: `Bot ${env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  // Discord pide calma (429): se espera lo que diga, hasta 2 veces
  if (r.status === 429 && intento < 2) {
    const d = await r.json().catch(() => ({}));
    await new Promise((ok) => setTimeout(ok, Math.min(5000, Math.ceil((d.retry_after || 1) * 1000))));
    return api(env, ruta, method, cuerpo, intento + 1);
  }
  if (!r.ok) {
    const det = await r.text().catch(() => '');
    console.log(`[discord] ${method} ${ruta} → ${r.status} ${det.slice(0, 300)}`);
    throw new Error(`Discord no me dejó hacer eso (${r.status}${/"code":\s*(\d+)/.test(det) ? ' · ' + det.match(/"code":\s*(\d+)/)[1] : ''}). Avisa al narrador.`);
  }
  return r.status === 204 ? null : r.json();
}

const slug = (t, pre) => `${pre}${String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'nuevo'}`;

// quiénes ven un canal privado: la gente dada, el bot y los Maestros de Rol
// (los moderadores y el dueño lo ven siempre por sus permisos de servidor)
function privados(env, guildId, usuarios) {
  return [
    { id: guildId, type: 0, deny: String(VER) }, // @everyone tiene el mismo id que el servidor
    ...usuarios.map((id) => ({ id, type: 1, allow: permitir })),
    ...(env.DISCORD_APP_ID ? [{ id: env.DISCORD_APP_ID, type: 1, allow: String(BigInt(permitir) | GESTIONAR) }] : []),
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
  // se puede correr otra vez sin duplicar: reusa el rol, la categoría y los canales que ya existan
  const roles = await api(env, `/guilds/${guildId}/roles`);
  const rol = roles.find((r) => r.name === '🗡️ Aventurero') || await api(env, `/guilds/${guildId}/roles`, 'POST', { name: '🗡️ Aventurero', color: 0x8b5cf6, mentionable: false });
  const todos = await api(env, `/guilds/${guildId}/channels`);
  const cat = todos.find((c) => c.type === 4 && c.name === '🗼 Torre del Aventurero') || await api(env, `/guilds/${guildId}/channels`, 'POST', { name: '🗼 Torre del Aventurero', type: 4 });
  const bot = env.DISCORD_APP_ID ? [{ id: env.DISCORD_APP_ID, type: 1, allow: permitir }] : [];
  const narr = rolNarrador ? [{ id: rolNarrador, type: 0, allow: permitir }] : [];
  const soloLeer = [{ id: guildId, type: 0, allow: String(VER | HISTORIAL), deny: String(ENVIAR) }, ...bot, ...narr];
  const canal = async (name, topic, permission_overwrites) => {
    const ya = todos.find((c) => c.type === 0 && c.name === name && c.parent_id === cat.id);
    return ya ? ya.id : (await api(env, `/guilds/${guildId}/channels`, 'POST', { name, type: 0, topic, parent_id: cat.id, permission_overwrites })).id;
  };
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
