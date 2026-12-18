// ── WhatsApp ↔ Discord (sólo el rol) ──────────────────────────────────────
// Unos juegan en WhatsApp y otros en Discord, en la misma partida. Lo que pasa
// en un lado aparece en el otro, diciendo quién dijo qué.
// Usa la API oficial de WhatsApp Cloud (Meta). Nada de llaves en el código:
//   WHATSAPP_TOKEN       token de la app de Meta           (secreto)
//   WHATSAPP_APP_SECRET  para comprobar que quien llama es Meta (secreto)
//   WHATSAPP_VERIFICAR   palabra que Carlos inventa para dar de alta el webhook (secreto)
//   WHATSAPP_NUMERO_ID   id del número del juego (variable, no es secreto)
//   ROL_SERVIDOR         id del servidor de Discord donde se juega (variable)

const hexDe = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// Meta firma cada aviso con la app secret (cabecera X-Hub-Signature-256)
export async function firmaWhatsAppValida(cuerpo, cabecera, secreto) {
  if (!cabecera || !secreto) return false;
  const llave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = 'sha256=' + hexDe(await crypto.subtle.sign('HMAC', llave, new TextEncoder().encode(cuerpo)));
  if (firma.length !== cabecera.length) return false;
  let dif = 0;
  for (let k = 0; k < firma.length; k++) dif |= firma.charCodeAt(k) ^ cabecera.charCodeAt(k);
  return dif === 0;
}

// los mensajes de texto que llegaron en un aviso de Meta
export function mensajesDe(aviso) {
  const out = [];
  for (const e of aviso?.entry || []) for (const c of e.changes || []) {
    const v = c.value || {};
    const nombres = Object.fromEntries((v.contacts || []).map((x) => [x.wa_id, x.profile?.name]));
    for (const m of v.messages || []) if (m.type === 'text') out.push({ tel: m.from, nombre: nombres[m.from] || 'Alguien', texto: m.text?.body || '' });
  }
  return out;
}

const AYUDA = [
  '*La Torre del Aventurero* por WhatsApp. Escribe:',
  '• cualquier cosa → tu personaje lo dice',
  '• *hago ...* → tu personaje lo hace',
  '• explorar [qué] · escaleras · mapa · ficha',
  '• atacar [cómo] · hablar [enemigo] · unirse · combate',
  '• camino [adelante|derecha|izquierda|subir] · apostar [juego] [cantidad]',
  '• libreta [pregunta] · resumen',
].join('\n');
export const textoAyuda = () => AYUDA;

const op = (name, value) => (value === undefined || value === '' ? [] : [{ name, value }]);
const sub = (name, options = []) => [{ type: 1, name, options }];

// texto de WhatsApp → { name, options } como lo manda Discord (null = ayuda)
export function comandoDe(texto) {
  const t = String(texto || '').trim().replace(/^\//, '');
  const [cabeza, ...resto] = t.split(/\s+/);
  const c = (cabeza || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const r = resto.join(' ');
  if (!t) return null;
  if (['ayuda', 'help', 'comandos', 'menu'].includes(c)) return null;
  if (c === 'explorar') return { name: 'explorar', options: op('que', r) };
  if (c === 'escaleras' || c === 'bajar') return { name: 'escaleras', options: [] };
  if (c === 'mapa') return { name: 'mapa', options: [] };
  if (c === 'ficha' || c === 'inventario') return { name: 'ficha', options: sub('ver') };
  if (c === 'resumen') return { name: 'resumen', options: sub('reciente') };
  if (c === 'atacar' || c === 'ataco') return { name: 'combate', options: sub('atacar', op('como', r)) };
  if (c === 'hablar' || c === 'hablo') return { name: 'combate', options: sub('hablar', op('enemigo', resto[0] ? r : undefined)) };
  if (c === 'unirse' || c === 'unirme') return { name: 'combate', options: sub('unirse') };
  if (c === 'combate') return { name: 'combate', options: sub('ver') };
  if (c === 'camino') return { name: 'camino', options: op('direccion', (resto[0] || '').toLowerCase()) };
  if (c === 'apostar') return { name: 'apostar', options: [...op('juego', (resto[0] || '').toLowerCase()), ...op('cantidad', Number(resto[1]) || 0)] };
  if (c === 'libreta') return { name: 'libreta', options: op('pregunta', r) };
  if (c === 'hago' || c === 'hacer' || /^\*.+\*$/.test(t)) return { name: 'rol', options: sub('hacer', op('texto', c === 'hago' || c === 'hacer' ? r : t.slice(1, -1))) };
  return { name: 'rol', options: sub('decir', op('texto', t)) };
}

// la interacción que entiende manejar(), hecha desde WhatsApp
export function interaccionDe(usuario, nombre, guildId, canal, comando) {
  return {
    type: 2, guild_id: guildId, channel_id: canal, origen: 'whatsapp',
    member: { user: { id: usuario, username: nombre, global_name: nombre }, roles: [], permissions: '0' },
    data: comando,
  };
}

// negritas de Discord (**x**) → WhatsApp (*x*); cursivas *x* → _x_
export function aWhatsApp(t) {
  return String(t)
    .replace(/\*\*([^*]+)\*\*/g, '\u0000$1\u0000')
    .replace(/\*([^*\n]+)\*/g, '_$1_')
    .replace(/\u0000/g, '*')
    .replace(/<@!?\d+>/g, '@alguien')
    .slice(0, 4000);
}

export async function enviarWhatsApp(env, tel, texto) {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_NUMERO_ID) return;
  await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_NUMERO_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: tel, type: 'text', text: { body: aWhatsApp(texto), preview_url: false } }),
  });
}
