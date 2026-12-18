/* LAS CONEXIONES (Carlos, 17 dic: «prepáralo para conectarlo con TODAS las herramientas de streaming, chat, donaciones,
   etc., para que se mezclen los usuarios con los nuestros»).
   Cada red entra por su adaptador y todos hablan el mismo idioma: un evento con { tipo, red, quien, texto, monto… }.
   La comunidad los mezcla con la gente inventada; nada de esto le escribe a la red de verdad (no hay bots ni vistas
   falsas en Twitch o YouTube: lo inventado vive sólo en la pantalla de Porra).
   Lo que se pega aquí (llaves y tokens) se guarda sólo en esta computadora.

   Twitch      chat, bits, subs, regalos, raids y lo que borren los mods · sin cuenta (lectura anónima por IRC)
   YouTube     chat, Super Chats, Super Stickers, miembros · con una llave de la API de YouTube
   Kick        chat, subs, regalos, hosts y lo borrado · sin cuenta
   TikTok      chat, regalos, seguidores, likes · a través de TikFinity abierto en esta compu (ws://localhost:21213)
   Streamlabs  donaciones (PayPal, tarjeta…), seguidores · con el «token de socket» de Streamlabs
   StreamElements  propinas, seguidores · con el «JWT» de StreamElements
   OBS         cambia a la escena de «vuelvo» cuando te vas y guarda el replay cuando sale un clip (obs-websocket 5)
   Discord     cada clip se manda a un canal con un webhook */

const CLAVE = 'porra.conexiones';
export const REDES = ['twitch', 'youtube', 'kick', 'tiktok', 'streamlabs', 'streamelements', 'obs', 'discord'];
export const NOMBRE_RED = { twitch: 'Twitch', youtube: 'YouTube', kick: 'Kick', tiktok: 'TikTok', streamlabs: 'Streamlabs', streamelements: 'StreamElements', obs: 'OBS', discord: 'Discord' };
/* la insignia chiquita con la que se reconoce de dónde viene cada quien (texto, sin emojis) */
export const MARCA = { twitch: ['TW', '#9146ff'], youtube: ['YT', '#ff0033'], kick: ['KICK', '#53fc18'], tiktok: ['TT', '#fe2c55'], streamlabs: ['SL', '#80f5d2'], streamelements: ['SE', '#3d6cff'] };

export function leerConexiones() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch { return {}; } }
export function guardarConexiones(c) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch {} }
/** ¿Hay algo que conectar? (para encender el chat aunque esté apagado) */
export const hayConexiones = (c = leerConexiones()) => REDES.some((r) => listo(r, c[r] || {}));
function listo(red, o) {
  return { twitch: !!o.canal, youtube: !!(o.llave && o.video), kick: !!o.canal, tiktok: !!o.si, streamlabs: !!o.token, streamelements: !!o.token, obs: !!o.si, discord: /^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\//.test(o.webhook || '') }[red];
}

const color = (c, sino = '#bba8ff') => /^#[0-9a-f]{6}$/i.test(c || '') ? c : sino;
const limpio = (t, n = 300) => String(t ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const dinero = (monto, moneda) => { const n = Number(monto); if (!isFinite(n)) return String(monto || ''); try { return n.toLocaleString('es-MX', { style: 'currency', currency: moneda || 'MXN' }); } catch { return `$${n.toFixed(2)} ${moneda || ''}`.trim(); } };

/* ── un WebSocket que se vuelve a abrir solo, con espera creciente (hasta 30 s) ── */
class Toma {
  constructor(url, { abierto, mensaje, cerrado } = {}) { Object.assign(this, { url, abierto, mensaje, cerrado, espera: 1000, vivo: true }); this.abrir(); }
  abrir() {
    if (!this.vivo) return;
    let ws; try { ws = new WebSocket(typeof this.url === 'function' ? this.url() : this.url); } catch (e) { this.cerrado?.(String(e)); return this.otraVez(); }
    this.ws = ws;
    ws.onopen = () => { this.espera = 1000; this.abierto?.(ws); };
    ws.onmessage = (e) => { try { this.mensaje?.(e.data, ws); } catch (x) { console.warn('Porra: mensaje raro', x); } };
    ws.onclose = (e) => { if (this.ws !== ws) return; this.cerrado?.(e.reason || `cerró (${e.code})`); this.otraVez(); };
    ws.onerror = () => {};
  }
  otraVez() { if (!this.vivo) return; clearTimeout(this.t); this.t = setTimeout(() => this.abrir(), this.espera); this.espera = Math.min(30000, this.espera * 2); }
  mandar(x) { if (this.ws?.readyState === 1) this.ws.send(typeof x === 'string' ? x : JSON.stringify(x)); }
  cerrar() { this.vivo = false; clearTimeout(this.t); try { this.ws?.close(); } catch {} }
}

/* ── socket.io v2 (EIO=3) en lo mínimo: Streamlabs y StreamElements lo usan ── */
class SocketIO {
  constructor(url, { conectado, evento, cerrado }) {
    this.toma = new Toma(url, {
      mensaje: (d) => {
        if (d[0] === '0') { const o = JSON.parse(d.slice(1)); clearInterval(this.ping); this.ping = setInterval(() => this.toma.mandar('2'), o.pingInterval || 25000); }
        else if (d === '40') conectado?.(this);
        else if (d.startsWith('42')) { const [n, x] = JSON.parse(d.slice(2)); evento?.(n, x); }
        else if (d.startsWith('41') || d.startsWith('44')) cerrado?.(d.slice(2) || 'desconectado');
      },
      cerrado: (r) => { clearInterval(this.ping); cerrado?.(r); },
    });
  }
  emitir(n, x) { this.toma.mandar('42' + JSON.stringify([n, x])); }
  cerrar() { clearInterval(this.ping); this.toma.cerrar(); }
}

/* ═════════════ TWITCH: IRC por WebSocket, lectura anónima (justinfan) ═════════════ */
export function leerIRC(linea) {
  let tags = {}, resto = linea;
  if (resto[0] === '@') { const i = resto.indexOf(' '); for (const kv of resto.slice(1, i).split(';')) { const j = kv.indexOf('='); tags[kv.slice(0, j)] = (kv.slice(j + 1) || '').replace(/\\s/g, ' ').replace(/\\:/g, ';').replace(/\\\\/g, '\\'); } resto = resto.slice(i + 1); }
  let prefijo = ''; if (resto[0] === ':') { const i = resto.indexOf(' '); prefijo = resto.slice(1, i); resto = resto.slice(i + 1); }
  const k = resto.indexOf(' :'), texto = k >= 0 ? resto.slice(k + 2) : '', partes = (k >= 0 ? resto.slice(0, k) : resto).split(' ');
  return { tags, prefijo, cmd: partes[0], args: partes.slice(1), texto };
}
function twitch(o, dar) {
  const canal = String(o.canal || '').replace(/^.*twitch\.tv\//, '').replace(/[^\w]/g, '').toLowerCase();
  const insignias = (b) => (b || '').split(',').map((x) => x.split('/')[0]).filter(Boolean)
    .map((x) => ({ broadcaster: 'DUEÑO', moderator: 'MOD', vip: 'VIP', subscriber: 'SUB', founder: 'SUB', partner: '' }[x])).filter(Boolean);
  const quien = (t, prefijo) => ({ nombre: t['display-name'] || prefijo.split('!')[0], color: color(t.color, '#a970ff'), insignias: insignias(t.badges), id: t['user-id'] });
  const toma = new Toma('wss://irc-ws.chat.twitch.tv:443', {
    abierto: (ws) => { ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + canal); },
    mensaje: (d) => {
      for (const l of String(d).split('\r\n').filter(Boolean)) {
        const m = leerIRC(l), t = m.tags;
        if (m.cmd === 'PING') { toma.mandar('PONG :' + m.texto); continue; }
        if (m.cmd === 'JOIN') dar({ tipo: 'estado', red: 'twitch', bien: true, texto: '#' + canal });
        if (m.cmd === 'PRIVMSG') {
          const q = quien(t, m.prefijo), txt = m.texto.replace(/^\u0001ACTION (.*)\u0001$/, '$1');
          if (t.bits) dar({ tipo: 'bits', red: 'twitch', quien: q, cantidad: +t.bits, texto: limpio(txt.replace(/\b(cheer|biblethump|kappa|pogchamp|cheerwhal)\d+\b/gi, '')) });
          dar({ tipo: 'chat', red: 'twitch', quien: q, texto: limpio(txt), id: t.id, primero: t['first-msg'] === '1' });
        }
        if (m.cmd === 'USERNOTICE') {
          const q = quien(t, m.prefijo), id = t['msg-id'];
          if (id === 'sub' || id === 'resub') dar({ tipo: 'sub', red: 'twitch', quien: q, meses: +t['msg-param-cumulative-months'] || 1, texto: limpio(m.texto) });
          else if (id === 'subgift') dar({ tipo: 'regalo', red: 'twitch', quien: q, cantidad: 1, para: t['msg-param-recipient-display-name'] });
          else if (id === 'submysterygift') dar({ tipo: 'regalo', red: 'twitch', quien: q, cantidad: +t['msg-param-mass-gift-count'] || 1 });
          else if (id === 'raid') dar({ tipo: 'raid', red: 'twitch', quien: { nombre: t['msg-param-displayName'] || q.nombre, color: q.color, insignias: [] }, cantidad: +t['msg-param-viewerCount'] || 0 });
          else if (id === 'announcement' && m.texto) dar({ tipo: 'chat', red: 'twitch', quien: q, texto: limpio(m.texto), id: t.id, anuncio: true });
        }
        if (m.cmd === 'CLEARMSG') dar({ tipo: 'borrar', red: 'twitch', id: t['target-msg-id'] });
        if (m.cmd === 'CLEARCHAT' && m.texto) dar({ tipo: 'borrarUsuario', red: 'twitch', nombre: m.texto });
        if (m.cmd === 'NOTICE' && /improperly|login|suspended|does not exist/i.test(m.texto)) dar({ tipo: 'estado', red: 'twitch', bien: false, texto: m.texto });
      }
    },
    cerrado: (r) => dar({ tipo: 'estado', red: 'twitch', bien: false, texto: r }),
  });
  return () => toma.cerrar();
}

/* ═════════════ TWITCH CON CUENTA: los puntos del canal de verdad y quién te sigue (EventSub por WebSocket) ═════════════
   El IRC no ve los canjes de puntos ni a los nuevos seguidores. Para eso se entra con Twitch una vez (Client ID de una
   app propia en dev.twitch.tv; el token se queda sólo en esta compu) y Twitch avisa por EventSub. */
export const TWITCH_PERMISOS = ['channel:read:redemptions', 'moderator:read:followers', 'user:write:chat', 'moderator:manage:banned_users'];
export function urlEntrarTwitch(cliente, regreso) {
  return 'https://id.twitch.tv/oauth2/authorize?' + new URLSearchParams({ response_type: 'token', client_id: cliente, redirect_uri: regreso, scope: TWITCH_PERMISOS.join(' '), state: 'porra' });
}
function twitchCuenta(o, dar, ctl = {}) {
  const H = { Authorization: 'Bearer ' + o.token, 'Client-Id': o.cliente };
  let vivo = true, toma = null, yo = '';
  /* el bot escribe en el chat de verdad como Carlos (17 dic: «un bot que cada cierto tiempo avise de los comandos»).
     Pide el permiso user:write:chat: quien entró antes de esto tiene que volver a entrar con Twitch una vez. */
  ctl.decir = (texto) => yo && fetch('https://api.twitch.tv/helix/chat/messages', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ broadcaster_id: yo, sender_id: yo, message: String(texto).slice(0, 490) }) }).catch(() => {});
  /* banear a quien vende bots de views (Carlos, 17 dic). Pide moderator:manage:banned_users: hay que volver a entrar con Twitch una vez */
  ctl.banear = (id, razon) => yo && id && fetch('https://api.twitch.tv/helix/moderation/bans?' + new URLSearchParams({ broadcaster_id: yo, moderator_id: yo }), { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { user_id: String(id), reason: String(razon || 'spam').slice(0, 400) } }) }).catch(() => {});
  const mal = (txt) => dar({ tipo: 'estado', red: 'twitchcuenta', bien: false, texto: txt });
  const suscribir = async (sesion) => {
    const pedir = (type, version, condition) => fetch('https://api.twitch.tv/helix/eventsub/subscriptions', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ type, version, condition, transport: { method: 'websocket', session_id: sesion } }) });
    const r = await Promise.all([pedir('channel.channel_points_custom_reward_redemption.add', '1', { broadcaster_user_id: yo }), pedir('channel.follow', '2', { broadcaster_user_id: yo, moderator_user_id: yo })]);
    if (r.some((x) => x.status === 401)) return mal('Vuelve a entrar con Twitch');
    dar({ tipo: 'estado', red: 'twitchcuenta', bien: r[0].ok, texto: r[0].ok ? 'puntos del canal' : 'Twitch no dejó leer los canjes (' + r[0].status + ')' });
  };
  const abrir = (url) => {
    toma?.cerrar();
    toma = new Toma(url, {
      mensaje: (d) => {
        const m = JSON.parse(d), tipo = m.metadata?.message_type;
        if (tipo === 'session_welcome') suscribir(m.payload.session.id).catch((e) => mal(e.message));
        else if (tipo === 'session_reconnect') abrir(m.payload.session.reconnect_url);
        else if (tipo === 'revocation') mal('Twitch quitó el permiso: vuelve a entrar');
        else if (tipo === 'notification') {
          const s = m.payload.subscription?.type, e = m.payload.event || {}, q = { nombre: e.user_name || e.user_login || 'Twitch', color: '#a970ff', insignias: [] };
          if (s === 'channel.channel_points_custom_reward_redemption.add') dar({ tipo: 'canje', red: 'twitch', quien: q, que: limpio(e.reward?.title, 60), costo: +e.reward?.cost || 0, texto: limpio(e.user_input, 200) });
          if (s === 'channel.follow') dar({ tipo: 'seguir', red: 'twitch', quien: q });
        }
      },
      cerrado: () => {},
    });
  };
  fetch('https://api.twitch.tv/helix/users', { headers: H }).then((r) => r.status === 401 ? Promise.reject(new Error('Vuelve a entrar con Twitch')) : r.json())
    .then((j) => { yo = j.data?.[0]?.id; if (!yo) throw new Error('Twitch no dijo quién eres'); if (vivo) abrir('wss://eventsub.wss.twitch.tv/ws'); })
    .catch((e) => mal(e.message));
  return () => { vivo = false; toma?.cerrar(); };
}

/* ═════════════ KICK: Pusher, sin cuenta ═════════════ */
const KICK_PUSHER = 'wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0&flash=false';
export const sinEmotesKick = (t) => String(t || '').replace(/\[emote:\d+:([^\]]+)\]/g, '$1');
function kick(o, dar) {
  const slug = String(o.canal || '').replace(/^.*kick\.com\//, '').replace(/[^\w-]/g, '').toLowerCase();
  let toma = null, vivo = true;
  const empezar = (sala) => {
    if (!vivo) return;
    toma = new Toma(KICK_PUSHER, {
      mensaje: (d) => {
        const m = JSON.parse(d), x = typeof m.data === 'string' ? (() => { try { return JSON.parse(m.data); } catch { return {}; } })() : m.data || {};
        if (m.event === 'pusher:connection_established') { toma.mandar({ event: 'pusher:subscribe', data: { auth: '', channel: `chatrooms.${sala}.v2` } }); return; }
        if (m.event === 'pusher:ping') { toma.mandar({ event: 'pusher:pong', data: {} }); return; }
        if (m.event === 'pusher_internal:subscription_succeeded') dar({ tipo: 'estado', red: 'kick', bien: true, texto: slug });
        const ev = String(m.event).split('\\').pop();
        if (ev === 'ChatMessageEvent') {
          const s = x.sender || {}, ins = (s.identity?.badges || []).map((b) => ({ broadcaster: 'DUEÑO', moderator: 'MOD', vip: 'VIP', subscriber: 'SUB', og: 'OG' }[b.type])).filter(Boolean);
          dar({ tipo: 'chat', red: 'kick', quien: { nombre: s.username || 'kick', color: color(s.identity?.color, '#53fc18'), insignias: ins }, texto: limpio(sinEmotesKick(x.content)), id: x.id });
        }
        else if (ev === 'SubscriptionEvent') dar({ tipo: 'sub', red: 'kick', quien: { nombre: x.username, color: '#53fc18', insignias: [] }, meses: +x.months || 1 });
        else if (ev === 'GiftedSubscriptionsEvent') dar({ tipo: 'regalo', red: 'kick', quien: { nombre: x.gifter_username || 'Anónimo', color: '#53fc18', insignias: [] }, cantidad: (x.gifted_usernames || []).length || 1 });
        else if (ev === 'StreamHostEvent') dar({ tipo: 'raid', red: 'kick', quien: { nombre: x.host_username, color: '#53fc18', insignias: [] }, cantidad: +x.number_viewers || 0 });
        else if (ev === 'MessageDeletedEvent') dar({ tipo: 'borrar', red: 'kick', id: x.message?.id });
        else if (ev === 'UserBannedEvent') dar({ tipo: 'borrarUsuario', red: 'kick', nombre: x.user?.username });
      },
      cerrado: (r) => dar({ tipo: 'estado', red: 'kick', bien: false, texto: r }),
    });
  };
  /* el número de la sala de chat: lo da la API pública; si no contesta, se usa el que se haya pegado */
  if (/^\d+$/.test(o.sala || '')) empezar(o.sala);
  else fetch(`https://kick.com/api/v2/channels/${slug}`).then((r) => r.ok ? r.json() : Promise.reject(new Error('Kick ' + r.status)))
    .then((c) => { if (!c?.chatroom?.id) throw new Error('sin sala'); empezar(c.chatroom.id); })
    .catch((e) => dar({ tipo: 'estado', red: 'kick', bien: false, texto: `No encontré el canal (${e.message}). Pega el número de la sala de chat.` }));
  return () => { vivo = false; toma?.cerrar(); };
}

/* ═════════════ YOUTUBE: la API de datos, preguntando cada tantos segundos ═════════════ */
export function idVideoYouTube(t) { t = String(t || '').trim(); const m = t.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(t) ? t : ''; }
function youtube(o, dar) {
  const API = 'https://www.googleapis.com/youtube/v3/', k = encodeURIComponent(o.llave), vid = idVideoYouTube(o.video);
  let vivo = true, pagina = '', primera = true, t = 0;
  const parar = (txt) => { dar({ tipo: 'estado', red: 'youtube', bien: false, texto: txt }); };
  const ciclo = async (chat) => {
    if (!vivo) return;
    let espera = 10000;
    try {
      const r = await fetch(`${API}liveChat/messages?liveChatId=${encodeURIComponent(chat)}&part=snippet,authorDetails&maxResults=200&key=${k}${pagina ? '&pageToken=' + pagina : ''}`);
      const j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || r.status);
      pagina = j.nextPageToken || pagina;
      /* la cuota diaria es chica (10,000): nunca más seguido que cada 8 s, aunque YouTube diga menos */
      espera = Math.max(8000, j.pollingIntervalMillis || 0);
      if (!primera) for (const it of j.items || []) {
        const s = it.snippet || {}, a = it.authorDetails || {};
        const q = { nombre: a.displayName || 'YouTube', color: a.isChatOwner ? '#ffd23f' : a.isChatModerator ? '#5e84f1' : a.isChatSponsor ? '#2ba640' : '#ff4e45', insignias: [a.isChatOwner && 'DUEÑO', a.isChatModerator && 'MOD', a.isChatSponsor && 'MIEMBRO'].filter(Boolean) };
        if (s.type === 'textMessageEvent') dar({ tipo: 'chat', red: 'youtube', quien: q, texto: limpio(s.textMessageDetails?.messageText ?? s.displayMessage), id: it.id });
        else if (s.type === 'superChatEvent') { const d = s.superChatDetails || {}; dar({ tipo: 'dinero', red: 'youtube', quien: q, monto: d.amountMicros / 1e6, moneda: d.currency, cuanto: d.amountDisplayString, texto: limpio(d.userComment), que: 'Super Chat' }); }
        else if (s.type === 'superStickerEvent') { const d = s.superStickerDetails || {}; dar({ tipo: 'dinero', red: 'youtube', quien: q, monto: d.amountMicros / 1e6, moneda: d.currency, cuanto: d.amountDisplayString, texto: limpio(d.superStickerMetadata?.altText), que: 'Super Sticker' }); }
        else if (s.type === 'newSponsorEvent') dar({ tipo: 'sub', red: 'youtube', quien: q, meses: 1, que: 'miembro' });
        else if (s.type === 'memberMilestoneChatEvent') dar({ tipo: 'sub', red: 'youtube', quien: q, meses: +s.memberMilestoneChatDetails?.memberMonth || 1, texto: limpio(s.memberMilestoneChatDetails?.userComment), que: 'miembro' });
        else if (s.type === 'membershipGiftingEvent') dar({ tipo: 'regalo', red: 'youtube', quien: q, cantidad: +s.membershipGiftingDetails?.giftMembershipsCount || 1, que: 'membresía' });
        else if (s.type === 'messageDeletedEvent') dar({ tipo: 'borrar', red: 'youtube', id: s.messageDeletedDetails?.deletedMessageId });
        else if (s.type === 'userBannedEvent') dar({ tipo: 'borrarUsuario', red: 'youtube', nombre: s.userBannedDetails?.bannedUserDetails?.displayName });
      }
      if (primera) dar({ tipo: 'estado', red: 'youtube', bien: true, texto: vid });
      primera = false;
    } catch (e) { parar('YouTube: ' + e.message); espera = 30000; }
    t = setTimeout(() => ciclo(chat), espera);
  };
  if (!vid) parar('No reconozco el enlace del live');
  else fetch(`${API}videos?part=liveStreamingDetails&id=${vid}&key=${k}`).then((r) => r.json()).then((j) => {
    if (j.error) throw new Error(j.error.message);
    const chat = j.items?.[0]?.liveStreamingDetails?.activeLiveChatId; if (!chat) throw new Error('ese video no está en vivo');
    ciclo(chat);
  }).catch((e) => parar('YouTube: ' + e.message));
  return () => { vivo = false; clearTimeout(t); };
}

/* ═════════════ TIKTOK: por TikFinity (corre en esta compu y reparte el live por un WebSocket local) ═════════════ */
function tiktok(o, dar) {
  const toma = new Toma(o.url || 'ws://localhost:21213/', {
    abierto: () => dar({ tipo: 'estado', red: 'tiktok', bien: true, texto: 'TikFinity' }),
    mensaje: (d) => {
      const m = JSON.parse(d), ev = String(m.event || m.type || '').toLowerCase(), x = m.data || m;
      const q = { nombre: x.nickname || x.uniqueId || 'tiktok', color: '#fe2c55', insignias: [x.isModerator && 'MOD', x.isSubscriber && 'SUB'].filter(Boolean) };
      if (ev === 'chat') dar({ tipo: 'chat', red: 'tiktok', quien: q, texto: limpio(x.comment), id: x.msgId });
      /* los regalos en racha llegan uno por golpe; sólo se cuenta cuando termina la racha */
      else if (ev === 'gift' && (x.giftType !== 1 || x.repeatEnd)) dar({ tipo: 'regaloTT', red: 'tiktok', quien: q, cantidad: +x.repeatCount || 1, que: x.giftName || 'regalo', diamantes: (+x.diamondCount || 0) * (+x.repeatCount || 1) });
      else if (ev === 'follow') dar({ tipo: 'seguir', red: 'tiktok', quien: q });
      else if (ev === 'share') dar({ tipo: 'compartir', red: 'tiktok', quien: q });
      else if (ev === 'subscribe') dar({ tipo: 'sub', red: 'tiktok', quien: q, meses: 1 });
      else if (ev === 'like') dar({ tipo: 'likes', red: 'tiktok', quien: q, cantidad: +x.likeCount || 1 });
    },
    cerrado: () => dar({ tipo: 'estado', red: 'tiktok', bien: false, texto: 'Abre TikFinity en esta compu' }),
  });
  return () => toma.cerrar();
}

/* ═════════════ STREAMLABS: el socket de alertas (token de socket, en Ajustes → Tokens de la API) ═════════════ */
function streamlabs(o, dar, conectadas) {
  const io = new SocketIO(`wss://sockets.streamlabs.com/socket.io/?token=${encodeURIComponent(o.token)}&EIO=3&transport=websocket`, {
    conectado: () => dar({ tipo: 'estado', red: 'streamlabs', bien: true, texto: 'alertas' }),
    evento: (n, x) => {
      if (n !== 'event' || !x) return;
      for (const d of [].concat(x.message || [])) {
        const q = { nombre: d.name || d.from || 'Anónimo', color: '#80f5d2', insignias: [] };
        /* lo que ya llega directo de Twitch o YouTube no se repite */
        const yaDirecto = (x.for === 'twitch_account' && conectadas.twitch) || (x.for === 'youtube_account' && conectadas.youtube);
        if (x.type === 'donation') dar({ tipo: 'dinero', red: 'streamlabs', quien: q, monto: d.amount, moneda: d.currency, cuanto: d.formatted_amount, texto: limpio(d.message), que: 'donación' });
        else if (x.type === 'follow' && !yaDirecto) dar({ tipo: 'seguir', red: x.for === 'youtube_account' ? 'youtube' : 'twitch', quien: q });
        else if (yaDirecto) continue;
        else if (x.type === 'subscription') dar({ tipo: 'sub', red: 'twitch', quien: q, meses: +d.months || 1 });
        else if (x.type === 'bits') dar({ tipo: 'bits', red: 'twitch', quien: q, cantidad: +d.amount || 0, texto: limpio(d.message) });
        else if (x.type === 'raid' || x.type === 'host') dar({ tipo: 'raid', red: 'twitch', quien: q, cantidad: +(d.raiders ?? d.viewers) || 0 });
        else if (x.type === 'superchat') dar({ tipo: 'dinero', red: 'youtube', quien: q, monto: d.amount / 1e6, moneda: d.currency, cuanto: d.displayString, texto: limpio(d.comment), que: 'Super Chat' });
      }
    },
    cerrado: (r) => dar({ tipo: 'estado', red: 'streamlabs', bien: false, texto: r }),
  });
  return () => io.cerrar();
}

/* ═════════════ STREAMELEMENTS: socket de tiempo real con el JWT (Cuenta → Canales → «Show secrets») ═════════════ */
function streamelements(o, dar, conectadas) {
  const io = new SocketIO('wss://realtime.streamelements.com/socket.io/?cluster=main&EIO=3&transport=websocket', {
    conectado: (s) => s.emitir('authenticate', { method: 'jwt', token: o.token }),
    evento: (n, x) => {
      if (n === 'authenticated') return dar({ tipo: 'estado', red: 'streamelements', bien: true, texto: 'alertas' });
      if (n === 'unauthorized') return dar({ tipo: 'estado', red: 'streamelements', bien: false, texto: 'El JWT no sirve' });
      /* «event» es lo de verdad; «event:test» es el botón de probar del panel de StreamElements */
      let tipo, d;
      if (n === 'event') { tipo = x?.type; d = x?.data || {}; }
      else if (n === 'event:test') { tipo = String(x?.listener || '').replace(/-latest$/, ''); d = x?.event || {}; }
      else return;
      const q = { nombre: d.displayName || d.username || d.name || 'Anónimo', color: '#3d6cff', insignias: [] };
      if (tipo === 'tip') dar({ tipo: 'dinero', red: 'streamelements', quien: q, monto: d.amount, moneda: d.currency, texto: limpio(d.message), que: 'propina' });
      else if (tipo === 'follower') dar({ tipo: 'seguir', red: 'twitch', quien: q });   /* IRC no ve a quien te sigue */
      else if (conectadas.twitch) return;   /* subs, bits y raids ya llegan directo de Twitch */
      else if (tipo === 'subscriber') dar({ tipo: 'sub', red: 'twitch', quien: q, meses: +d.amount || 1 });
      else if (tipo === 'cheer') dar({ tipo: 'bits', red: 'twitch', quien: q, cantidad: +d.amount || 0, texto: limpio(d.message) });
      else if (tipo === 'raid') dar({ tipo: 'raid', red: 'twitch', quien: q, cantidad: +d.amount || 0 });
    },
    cerrado: (r) => dar({ tipo: 'estado', red: 'streamelements', bien: false, texto: r }),
  });
  return () => io.cerrar();
}

/* ═════════════ OBS: obs-websocket 5 (Herramientas → Ajustes del servidor WebSocket) ═════════════ */
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function firmaOBS(clave, sal, reto) {
  const sha = (t) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return b64(await sha(b64(await sha(clave + sal)) + reto));
}
export class OBS {
  constructor(o, dar) {
    this.o = o; this.n = 0; this.listo = false;
    this.toma = new Toma(`ws://127.0.0.1:${+o.puerto || 4455}`, {
      mensaje: async (d) => {
        const m = JSON.parse(d);
        if (m.op === 0) { const a = m.d.authentication; this.toma.mandar({ op: 1, d: { rpcVersion: 1, eventSubscriptions: 0, ...(a ? { authentication: await firmaOBS(o.clave || '', a.salt, a.challenge) } : {}) } }); }
        else if (m.op === 2) { this.listo = true; dar({ tipo: 'estado', red: 'obs', bien: true, texto: 'OBS' }); }
        else if (m.op === 7 && m.d?.requestType === 'GetCurrentProgramScene') this.antes = m.d.responseData?.currentProgramSceneName || m.d.responseData?.sceneName;
      },
      cerrado: (r) => { this.listo = false; dar({ tipo: 'estado', red: 'obs', bien: false, texto: /4009/.test(r) ? 'La contraseña de OBS no es' : 'Abre OBS y prende el servidor WebSocket' }); },
    });
  }
  pedir(tipo, datos) { if (this.listo) this.toma.mandar({ op: 6, d: { requestType: tipo, requestId: 'p' + (++this.n), ...(datos ? { requestData: datos } : {}) } }); }
  /** Te fuiste: a la escena de «vuelvo»; regresaste: a la de antes. */
  brb(si) {
    if (!this.o.escena) return;
    if (si) { this.pedir('GetCurrentProgramScene'); setTimeout(() => this.pedir('SetCurrentProgramScene', { sceneName: this.o.escena }), 300); }
    else if (this.antes && this.antes !== this.o.escena) this.pedir('SetCurrentProgramScene', { sceneName: this.antes });
  }
  replay() { if (this.o.replay) this.pedir('SaveReplayBuffer'); }
  cerrar() { this.toma.cerrar(); }
}

/* ═════════════ DISCORD: el clip al canal, por webhook ═════════════ */
export async function mandarDiscord(webhook, blob, titulo) {
  const f = new FormData(), nombre = `porra-${Date.now()}.webm`;
  f.append('payload_json', JSON.stringify({ username: 'Porra', content: `Clip: ${limpio(titulo || 'nuevo', 150)}` }));
  /* el tope sin mejoras del servidor es de 10 MB: si pesa más, sólo va el aviso */
  if (blob && blob.size < 9.5e6) f.append('files[0]', blob, nombre);
  const r = await fetch(webhook, { method: 'POST', body: f }); if (!r.ok) throw new Error('Discord ' + r.status);
}

/* ═════════════ todas juntas ═════════════ */
export class Conexiones {
  constructor(alEvento) { this.alEvento = alEvento; this.paradas = []; this.estado = {}; }
  encender(c = leerConexiones()) {
    this.apagar(); this.c = c;
    const conectadas = Object.fromEntries(REDES.map((r) => [r, listo(r, c[r] || {})]));
    const dar = (e) => { if (e.tipo === 'estado') { this.estado[e.red] = { bien: e.bien, texto: e.texto }; this.alEstado?.(this.estado); } this.alEvento?.(e); };
    const F = { twitch, youtube, kick, tiktok, streamlabs, streamelements };
    if (conectadas.twitch && c.twitch.token && c.twitch.cliente) { this.estado.twitchcuenta = { bien: false, texto: 'conectando…' }; this.paradas.push(twitchCuenta(c.twitch, dar, this.twitchCtl = {})); }
    for (const red of Object.keys(F)) if (conectadas[red]) { this.estado[red] = { bien: false, texto: 'conectando…' }; try { this.paradas.push(F[red](c[red], dar, conectadas)); } catch (e) { dar({ tipo: 'estado', red, bien: false, texto: String(e.message || e) }); } }
    if (conectadas.obs) { this.obs = new OBS(c.obs, dar); this.paradas.push(() => this.obs.cerrar()); }
    this.discord = conectadas.discord ? c.discord.webhook : '';
    this.alEstado?.(this.estado);
    return Object.values(conectadas).some(Boolean);
  }
  apagar() { for (const p of this.paradas) try { p(); } catch {} this.paradas = []; this.obs = null; this.estado = {}; this.twitchCtl = null; }
  /** Escribir en el chat de Twitch de verdad (sólo si Carlos entró con su cuenta); si no, no hace nada. */
  decirTwitch(texto) { return this.twitchCtl?.decir?.(texto) || false; }
  banearTwitch(id, razon) { return this.twitchCtl?.banear?.(id, razon) || false; }
  clip(blob, titulo) { this.obs?.replay(); if (this.discord) mandarDiscord(this.discord, blob, titulo).catch((e) => this.alEvento?.({ tipo: 'estado', red: 'discord', bien: false, texto: e.message })); }
}
export { dinero };
