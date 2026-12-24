// node porra/pruebas-conexiones.mjs — Porra conectada a TODO a la vez, contra servidores de mentira que hablan como los
// de verdad (IRC de Twitch, Pusher de Kick, la API de YouTube, TikFinity, socket.io de Streamlabs y StreamElements,
// obs-websocket 5 con contraseña y el webhook de Discord). Revisa que la gente de verdad salga con su marca, que las
// donaciones salgan, que !bonk gaste puntos, que lo que borra un mod se borre, que OBS guarde el replay y que el clip
// llegue a Discord. Sin internet: todo se contesta aquí.
import { createRequire } from 'module'; import crypto from 'crypto';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:8761/porra/index.html';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['camera', 'microphone'] });
let bien = 0, mal = 0; const ok = (c, n) => { if (c) { bien++; console.log('✓', n); } else { mal++; console.log('✗', n); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const errores = [];

/* ── Twitch ── */
let twitch; await ctx.routeWebSocket(/irc-ws\.chat\.twitch\.tv/, (ws) => { twitch = ws; ws.onMessage((m) => { if (String(m).startsWith('JOIN')) ws.send(':justinfan1!justinfan1@justinfan1.tmi.twitch.tv JOIN #prueba\r\n'); }); });
const tw = (l) => twitch.send(l + '\r\n');
/* ── Twitch con cuenta: Helix y EventSub ── */
const subsTw = []; let eventsub = null;
await ctx.route(/api\.twitch\.tv\/helix\/users/, (r) => r.fulfill({ json: { data: [{ id: '777', login: 'prueba' }] }, headers: { 'access-control-allow-origin': '*' } }));
await ctx.route(/api\.twitch\.tv\/helix\/eventsub\/subscriptions/, (r) => { const b = JSON.parse(r.request().postData() || '{}'); subsTw.push({ type: b.type, sesion: b.transport?.session_id, auth: r.request().headers().authorization, id: r.request().headers()['client-id'] }); r.fulfill({ status: 202, json: { data: [{}] }, headers: { 'access-control-allow-origin': '*' } }); });
await ctx.routeWebSocket(/eventsub\.wss\.twitch\.tv/, (ws) => { eventsub = ws; ws.send(JSON.stringify({ metadata: { message_type: 'session_welcome' }, payload: { session: { id: 'SES1' } } })); });
const evsub = (type, event) => eventsub.send(JSON.stringify({ metadata: { message_type: 'notification' }, payload: { subscription: { type }, event } }));
/* ── Kick ── */
await ctx.route(/kick\.com\/api\/v2\/channels\/prueba/, (r) => r.fulfill({ json: { id: 1, chatroom: { id: 99 } }, headers: { 'access-control-allow-origin': '*' } }));
let kick, kickSub = ''; await ctx.routeWebSocket(/ws-us2\.pusher\.com/, (ws) => { kick = ws; ws.send(JSON.stringify({ event: 'pusher:connection_established', data: JSON.stringify({ socket_id: '1.1' }) }));
  ws.onMessage((m) => { const o = JSON.parse(m); if (o.event === 'pusher:subscribe') { kickSub = o.data.channel; ws.send(JSON.stringify({ event: 'pusher_internal:subscription_succeeded', channel: o.data.channel, data: '{}' })); } }); });
/* ── YouTube ── */
let ytVueltas = 0;
await ctx.route(/googleapis\.com\/youtube\/v3\/videos/, (r) => r.fulfill({ json: { items: [{ liveStreamingDetails: { activeLiveChatId: 'CHAT1' } }] }, headers: { 'access-control-allow-origin': '*' } }));
await ctx.route(/googleapis\.com\/youtube\/v3\/liveChat\/messages/, (r) => { ytVueltas++;
  const items = ytVueltas === 1 ? [{ id: 'viejo', snippet: { type: 'textMessageEvent', textMessageDetails: { messageText: 'mensaje viejo' } }, authorDetails: { displayName: 'Viejo' } }]
    : ytVueltas === 2 ? [{ id: 'y1', snippet: { type: 'textMessageEvent', textMessageDetails: { messageText: 'hola desde youtube' } }, authorDetails: { displayName: 'Yutubera' } },
      { id: 'y2', snippet: { type: 'superChatEvent', superChatDetails: { amountMicros: 100000000, currency: 'MXN', amountDisplayString: 'MX$100.00', userComment: 'para las papas' } }, authorDetails: { displayName: 'Yutubera' } }] : [];
  r.fulfill({ json: { items, nextPageToken: 'p' + ytVueltas, pollingIntervalMillis: 1000 }, headers: { 'access-control-allow-origin': '*' } }); });
/* ── TikFinity ── */
let tiktok; await ctx.routeWebSocket(/localhost:21213/, (ws) => { tiktok = ws; });
/* ── Streamlabs (socket.io v2) ── */
let sl; await ctx.routeWebSocket(/sockets\.streamlabs\.com/, (ws) => { sl = ws; ws.send('0{"sid":"x","pingInterval":25000,"pingTimeout":5000}'); ws.send('40'); });
/* ── StreamElements: sólo da eventos después de autenticar ── */
let se, seAuth = null; await ctx.routeWebSocket(/realtime\.streamelements\.com/, (ws) => { se = ws; ws.send('0{"sid":"y","pingInterval":25000}'); ws.send('40');
  ws.onMessage((m) => { if (String(m).startsWith('42')) { const [n, d] = JSON.parse(String(m).slice(2)); if (n === 'authenticate') { seAuth = d; ws.send(d.token === 'jwt-bueno' ? '42["authenticated",{}]' : '42["unauthorized",{}]'); } } }); });
/* ── OBS: obs-websocket 5 con contraseña (la firma se comprueba de verdad) ── */
const sal = 'sal123', reto = 'reto456', sha = (t) => crypto.createHash('sha256').update(t).digest('base64');
let obsAuth = null; const obsPedidos = [];
await ctx.routeWebSocket(/127\.0\.0\.1:4455/, (ws) => { ws.send(JSON.stringify({ op: 0, d: { obsWebSocketVersion: '5.5.0', rpcVersion: 1, authentication: { challenge: reto, salt: sal } } }));
  ws.onMessage((m) => { const o = JSON.parse(m); if (o.op === 1) { obsAuth = o.d.authentication; if (obsAuth === sha(sha('secreta' + sal) + reto)) ws.send(JSON.stringify({ op: 2, d: { negotiatedRpcVersion: 1 } })); else ws.close({ code: 4009, reason: 'auth' }); }
    if (o.op === 6) { obsPedidos.push(o.d.requestType); ws.send(JSON.stringify({ op: 7, d: { requestType: o.d.requestType, requestId: o.d.requestId, requestStatus: { result: true, code: 100 }, responseData: o.d.requestType === 'GetCurrentProgramScene' ? { currentProgramSceneName: 'Juego' } : {} } })); } }); });
/* ── Discord ── */
const discord = []; await ctx.route(/discord\.com\/api\/webhooks/, async (r) => { discord.push(r.request().postDataBuffer()?.length || 0); r.fulfill({ status: 200, json: {}, headers: { 'access-control-allow-origin': '*' } }); });
await ctx.route(/i\.redd\.it|imgur\.com/, (r) => r.fulfill({ path: new URL('./arte/bate.png', import.meta.url).pathname, contentType: 'image/png' }));

const p = await ctx.newPage();
p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/wasm|TensorFlow|XNNPACK|Failed to load resource|ERR_/.test(m.text())) errores.push(m.text()); });
await p.goto(URL_);
await p.evaluate(() => {
  localStorage.setItem('porra.ajustes', JSON.stringify({ fuente: 'camara', ia: false, frecuencia: 'poco', gags: false, npc: 'poco', perfil: 'todo', fCuanto: 'poco', v: 2 }));
  localStorage.removeItem('porra.puntos'); localStorage.setItem('porra.peticiones', 'Sentadillas = 100\nCanta una canción = 5000');
  localStorage.setItem('porra.conexiones', JSON.stringify({ twitch: { canal: 'Prueba', cliente: 'cliente-prueba', token: 'token-prueba' }, kick: { canal: 'prueba' }, youtube: { llave: 'AIza-prueba', video: 'https://www.youtube.com/live/abcdefghijk' }, tiktok: { si: true }, streamlabs: { token: 'sl-token' }, streamelements: { token: 'jwt-bueno' }, obs: { si: true, clave: 'secreta', escena: 'BRB', replay: true }, discord: { webhook: 'https://discord.com/api/webhooks/1/abc' } }));
});
await p.reload();
ok(/Twitch/.test(await p.textContent('#redesNota')), 'la nota dice qué redes están guardadas');
/* la pantalla de redes: ocho secciones, cada una con sus campos */
await p.click('#bRedes0'); ok((await p.locator('#redes details[data-red]').count()) === 8 && (await p.locator('#peticiones').count()) === 1, 'la pantalla de redes trae las 8 y las peticiones');
await p.locator('#redes details[data-red=twitch] summary').click(); ok((await p.inputValue('#redes details[data-red=twitch] input')) === 'Prueba', 'el canal guardado sale en su campo');
await p.screenshot({ path: '/tmp/porra-redes.png' });
await p.click('#guardarRedes');
/* lo que sale en el chat y en las alertas se apunta para revisarlo (el chat sólo enseña 7) */
await p.evaluate(() => { const e = window.porra.escena; window.__chat = []; window.__alertas = [];
  const c = e.comentar.bind(e); e.comentar = (m) => { const el = c(m); if (el) window.__chat.push({ texto: m.texto, marca: m.de?.marca?.[0] || '', de: m.de?.nombre || '', el }); return el; };
  const a = e.alerta.bind(e); e.alerta = (x) => { window.__alertas.push(x.arriba + ' | ' + x.abajo); return a(x); }; });
await p.click('#empezar'); await espera(5000);
const chat = () => p.evaluate(() => window.__chat.map((x) => ({ texto: x.texto, marca: x.marca, de: x.de })));
const alertas = () => p.evaluate(() => window.__alertas);
ok(!!twitch, 'Twitch: abrió el IRC'); ok(kickSub === 'chatrooms.99.v2', 'Kick: encontró la sala y se suscribió');
ok(!!seAuth && seAuth.method === 'jwt', 'StreamElements: se autenticó con el JWT'); ok(obsAuth === sha(sha('secreta' + sal) + reto), 'OBS: la firma de la contraseña es la buena');
await espera(1500);
const estado = await p.evaluate(() => window.porra.conexiones.estado);
for (const r of ['twitch', 'kick', 'streamelements', 'obs', 'streamlabs']) ok(estado[r]?.bien, `${r}: conectado (${estado[r]?.texto})`);

/* ── gente de verdad en el chat ── */
tw('@badges=subscriber/12;color=#FF4500;display-name=Lalo_TW;id=m1;first-msg=1;user-id=5 :lalo_tw!lalo_tw@lalo_tw.tmi.twitch.tv PRIVMSG #prueba :hola Porra, qué tal');
kick.send(JSON.stringify({ event: 'App\\Events\\ChatMessageEvent', channel: 'chatrooms.99.v2', data: JSON.stringify({ id: 'k1', content: 'saludos desde kick [emote:37226:KEKW]', sender: { username: 'kicker', identity: { color: '#00ff99', badges: [{ type: 'vip' }] } } }) }));
tiktok?.send(JSON.stringify({ event: 'chat', data: { uniqueId: 'tiktokero', nickname: 'TikTokero', comment: 'hola de tiktok', msgId: 't1' } }));
await espera(1500);
let c = await chat();
ok(c.some((x) => x.marca === 'TW' && x.de === 'Lalo_TW' && /hola Porra/.test(x.texto)), 'Twitch: el mensaje sale con su marca TW');
ok(c.some((x) => x.marca === 'KICK' && x.texto === 'saludos desde kick KEKW'), 'Kick: sale con su marca y el emote como texto');
ok(c.some((x) => x.marca === 'TT' && x.texto === 'hola de tiktok'), 'TikTok: sale con su marca TT');
await espera(3500); c = await chat();
ok(c.some((x) => !x.marca && /@Lalo_TW/.test(x.texto)), 'alguien inventado saluda a la gente de verdad con @');
await p.screenshot({ path: process.env.FOTO || '/tmp/porra-chat.png' });

/* ── YouTube: lo viejo no se repite, lo nuevo sí, y el Super Chat es alerta ── */
await p.waitForFunction(() => window.__chat.some((x) => x.marca === 'YT'), null, { timeout: 25000 }).catch(() => {});
c = await chat(); ok(c.some((x) => x.marca === 'YT' && x.texto === 'hola desde youtube'), 'YouTube: el mensaje nuevo sale con YT'); ok(!c.some((x) => x.texto === 'mensaje viejo'), 'YouTube: lo de antes de conectar no sale');
ok((await alertas()).some((a) => /Yutubera donó MX\$100\.00/.test(a)), 'YouTube: el Super Chat sale como alerta');

/* ── donaciones, bits, subs, raid, regalos de TikTok ── */
sl.send('42' + JSON.stringify(['event', { type: 'donation', for: 'streamlabs', message: [{ name: 'Ana', amount: 50, currency: 'MXN', formatted_amount: '$50.00', message: 'para el refresco' }] }]));
se.send('42' + JSON.stringify(['event', { type: 'tip', data: { username: 'beto', displayName: 'Beto', amount: 5, currency: 'USD', message: 'buen stream' } }]));
tw('@badges=;bits=500;color=#1E90FF;display-name=Bitero;id=m2 :bitero!bitero@bitero.tmi.twitch.tv PRIVMSG #prueba :cheer500 tómala');
tw('@badges=subscriber/0;display-name=Subby;msg-id=resub;msg-param-cumulative-months=7;id=m3 :tmi.twitch.tv USERNOTICE #prueba :siete meses');
tw('@display-name=Raider;msg-id=raid;msg-param-displayName=Raider;msg-param-viewerCount=42 :tmi.twitch.tv USERNOTICE #prueba');
tiktok?.send(JSON.stringify({ event: 'gift', data: { uniqueId: 'tt2', nickname: 'Regalona', giftName: 'Rosa', giftType: 1, repeatCount: 5, repeatEnd: true, diamondCount: 1 } }));
await espera(1500);
const al = (await alertas()).join('\n');
ok(/Ana donó \$50\.00/.test(al), 'Streamlabs: la donación sale'); ok(/Beto donó/.test(al) && /5/.test(al), 'StreamElements: la propina sale');
ok(/Bitero donó 500 bits/.test(al), 'Twitch: los bits salen'); ok(/Subby \| se suscribió 7 meses/.test(al), 'Twitch: el resub sale con sus meses');
ok(/Regalona \| mandó 5 × Rosa/.test(al), 'TikTok: el regalo sale al terminar la racha');
c = await chat(); ok(c.some((x) => /RAID de Raider con 42/.test(x.texto)), 'Twitch: el raid entra con su número');

/* ── puntos Porra: !bonk gasta, sin puntos no alcanza, !puntos contesta ── */
tw('@color=#FF4500;display-name=Lalo_TW;id=m4 :lalo_tw!lalo_tw@lalo_tw.tmi.twitch.tv PRIVMSG #prueba :!bonk');
await espera(2500);
ok((await alertas()).some((a) => /Lalo_TW canjeó «Bonk»/.test(a)), '!bonk de alguien de verdad dispara el canje');
const saldo = await p.evaluate(() => JSON.parse(localStorage.getItem('porra.puntos') || '{}')['twitch:lalo_tw']);
ok(saldo === 175, `!bonk le quitó 25 puntos: es sub y paga la mitad (le quedan ${saldo})`);
tw('@display-name=Lalo_TW;id=m5 :lalo_tw!lalo_tw@lalo_tw.tmi.twitch.tv PRIVMSG #prueba :!puntos'); await espera(600);
{ const cc = await chat(); ok(cc.some((x) => /@Lalo_TW tienes 1[78][05] (puntos|Migajas Z)/.test(x.texto)), '!puntos le dice cuántos tiene' + JSON.stringify(cc.filter((x) => /Lalo|puntos/.test(x.texto)).slice(-4))); }
tw('@display-name=Pobre;id=m6 :pobre!pobre@pobre.tmi.twitch.tv PRIVMSG #prueba :hola'); await espera(300);
tw('@display-name=Pobre;id=m7 :pobre!pobre@pobre.tmi.twitch.tv PRIVMSG #prueba :!clip'); await espera(700);
{ const cc = await chat(); ok(cc.some((x) => /@Pobre te faltan 300 (puntos|Migajas Z)/.test(x.texto)), 'sin puntos suficientes, el bot le dice cuántos faltan' + JSON.stringify(cc.filter((x) => /Pobre/.test(x.texto + x.de)))); }
tw('@display-name=Curioso;id=m8 :curioso!c@c.tmi.twitch.tv PRIVMSG #prueba :!bots'); await espera(500);
ok((await chat()).some((x) => /son gente de verdad; los demás son el chat de Porra/.test(x.texto)), '!bots dice con honestidad quién es inventado');

/* ── puntos del canal de verdad (EventSub) y peticiones ── */
ok(subsTw.length === 2 && subsTw.every((s) => s.sesion === 'SES1' && s.auth === 'Bearer token-prueba' && s.id === 'cliente-prueba'), 'Twitch con cuenta: pide canjes y seguidores con su token');
ok(subsTw.some((s) => s.type === 'channel.channel_points_custom_reward_redemption.add'), 'se suscribe a los canjes de puntos del canal');
evsub('channel.channel_points_custom_reward_redemption.add', { user_name: 'Canjeador', reward: { title: 'Meme en pantalla', cost: 1000 }, user_input: '' }); await espera(700);
ok((await alertas()).some((a) => /Canjeador canjeó «Meme en pantalla» \| 1,000 puntos del canal/.test(a)), 'un canje de Twitch llamado como algo de Porra lo hace');
evsub('channel.channel_points_custom_reward_redemption.add', { user_name: 'Pedidor', reward: { title: 'Haz 10 sentadillas', cost: 500 }, user_input: 'ya' }); await espera(700);
ok((await alertas()).some((a) => /Pedidor pidió: Sentadillas/.test(a)), 'un canje que se llama como una petición es petición');
evsub('channel.channel_points_custom_reward_redemption.add', { user_name: 'Otro', reward: { title: 'Cuenta un chiste', cost: 300 }, user_input: 'de pollitos' }); await espera(700);
ok((await alertas()).some((a) => /Otro pidió: Cuenta un chiste \| de pollitos/.test(a)), 'un canje desconocido le llega a Carlos como petición con lo que escribieron');
evsub('channel.follow', { user_name: 'Seguidora' }); await espera(500);
ok((await alertas()).some((a) => /Seguidora \| te empezó a seguir/.test(a)), 'Twitch con cuenta: los seguidores salen');
tw('@display-name=Pedro;id=m10 :pedro!pedro@pedro.tmi.twitch.tv PRIVMSG #prueba :!sentadillas 20 por favor'); await espera(800);
ok((await alertas()).some((a) => /Pedro pidió: Sentadillas \| 20 por favor/.test(a)), '!sentadillas con puntos Porra pide la petición');
ok(await p.evaluate(() => window.porra.mezcla.pedidos.length) === 3, 'quedan 3 peticiones pendientes');
/* ── lo que borra un mod de verdad se borra en Porra ── */
tw('@login=kicker;target-msg-id=m1 :tmi.twitch.tv CLEARMSG #prueba :hola Porra, qué tal'); await espera(300);
ok(await p.evaluate(() => window.__chat.find((x) => x.texto === 'hola Porra, qué tal').el.classList.contains('borrado')), 'CLEARMSG de Twitch tacha el mensaje');
kick.send(JSON.stringify({ event: 'App\\Events\\UserBannedEvent', channel: 'chatrooms.99.v2', data: JSON.stringify({ user: { username: 'kicker' } }) })); await espera(300);
ok(await p.evaluate(() => window.__chat.find((x) => x.marca === 'KICK').el.classList.contains('borrado')), 'un ban en Kick tacha todo lo de esa persona');

/* ── encuesta: la gente de verdad vota con el número ── */
await p.evaluate(() => { const c = window.porra.comunidad; c.ronda = null; c.apuesta = null; c.encuesta(); });
const antes = await p.evaluate(() => window.porra.comunidad.encuestaViva?.votos.reduce((a, b) => a + b, 0));
tw('@display-name=Votante;id=m9 :votante!v@v.tmi.twitch.tv PRIVMSG #prueba :2'); await espera(200);
ok(await p.evaluate(() => window.porra.comunidad.encuestaViva?.votaron.has('Votante')), 'un «2» en el chat de verdad cuenta como voto');
void antes;

/* ── OBS: te vas → escena BRB; clip → replay; Discord recibe el clip ── */
await p.evaluate(() => window.porra.comunidad.alBrb(true)); await espera(800);
ok(obsPedidos.includes('SetCurrentProgramScene'), 'OBS: al irte cambia a la escena de «vuelvo»');
await p.evaluate(() => window.porra.comunidad.alBrb(false)); await espera(400);
await p.evaluate(() => { const s = window.porra.stream; for (const k in s.prox) s.prox[k] = 1e9; });
await p.evaluate(() => window.porra.escena.alClipGuardado(new Blob([new Uint8Array(2048)], { type: 'video/webm' }), { titulo: 'prueba' })); await espera(1500);
ok(obsPedidos.includes('SaveReplayBuffer'), 'OBS: con cada clip guarda el replay');
ok(discord.length === 1 && discord[0] > 2048, 'Discord: el clip llega por el webhook');

/* ── «Nada» de gente inventada: sólo hablan los de verdad ── */
await p.evaluate(() => { window.porra.aj.npc = 'nada'; }); await espera(1500); await p.evaluate(() => { window.__chat.length = 0; }); await espera(9000);
c = await chat(); { const otros = c.filter((x) => !x.marca && x.de && !['MaziBot', 'Moderadora_Luz', ''].includes(x.de)); ok(!otros.length, 'con «Nada», nadie inventado escribe' + (otros.length ? ': ' + JSON.stringify(otros.slice(0, 3)) : '')); }
await p.screenshot({ path: '/tmp/porra-conectada.png' });
ok(!errores.length, 'sin errores de consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
console.log(`\n${bien} pasan · ${mal} fallan`); await b.close(); process.exit(mal ? 1 : 0);
