/* ══════════════════════════════════════════════════════════════════════════
   LA PUERTA · La Sala por la misma dirección de la Central
   ──────────────────────────────────────────────────────────────────────────
   Por qué existe: Presentaciones le hablaba a La Sala en OTRA dirección
   (sala.palomazi9111.workers.dev). Para el iPhone eso es «otro sitio», y
   cuando algo entre los dos se atraviesa —un bloqueador, el relevo privado,
   una respuesta sin permiso de CORS— Safari no dice qué pasó: dice
   «Load failed» y ya. El 30 de septiembre Carlos tenía Gemini, Groq y el
   banco caídos con ese letrero y el servidor contestando bien desde aquí.

   Con esta puerta la página pide `/api/sala/…` a su PROPIA dirección y esta
   pieza se lo pasa a La Sala por dentro de Cloudflare (enlace de servicio,
   no internet). Para el teléfono ya no hay otro sitio, ni CORS, ni pregunta
   previa: es la misma casa.

   Todo lo demás lo sirven los archivos de `dist/` como siempre: esta pieza
   sólo se despierta para lo que NO es un archivo (Cloudflare sirve primero
   los archivos que existen). Si algún día falta el enlace, contesta un
   error que se lee, y la página vuelve a la dirección de siempre sola.
   ═════════════════════════════════════════════════════════════════════════ */
/* 'sala' = contestó La Sala; 'sin-sala' = la puerta misma no pudo pasar el recado. */
const MARCA = { 'X-Puerta': 'sin-sala' };

function error(status, texto){
  return Response.json({ bien: false, error: texto }, { status, headers: MARCA });
}

/* Videos por pedazos (3 dic 2026). Safari del iPhone pide un video con «Range: bytes=0-1» y después por partes; si
   el servidor contesta 200 con el archivo entero, en el iPhone el video puede no reproducirse. Los archivos estáticos
   de Cloudflare contestaron 200 a un Range (medido con curl), así que para /vitalia/video/ y los dos MP4 de /anuncio-monarch/ (5 dic) la puerta corre primero
   (`run_worker_first` en wrangler.jsonc) y corta ella el pedazo: 206 con Content-Range. */
const RANGO = /^bytes=(\d*)-(\d*)$/;
export async function video(pedido, env){
  const h0 = new Headers(pedido.headers); h0.delete('Range');
  const r = await env.ASSETS.fetch(new Request(pedido.url, { method: 'GET', headers: h0 }));
  if(!r.ok) return r;
  const h = new Headers(r.headers); h.set('Accept-Ranges', 'bytes');
  const m = RANGO.exec(pedido.headers.get('Range') || '');
  if(!m || (m[1] === '' && m[2] === '')) return new Response(pedido.method === 'HEAD' ? null : r.body, { status: 200, headers: h });
  const buf = await r.arrayBuffer(), n = buf.byteLength;
  const a = m[1] === '' ? Math.max(0, n - Number(m[2])) : Number(m[1]);
  const b = m[1] === '' || m[2] === '' ? n - 1 : Math.min(Number(m[2]), n - 1);
  if(a > b || a >= n){ h.set('Content-Range', `bytes */${n}`); h.delete('Content-Length'); return new Response(null, { status: 416, headers: h }); }
  h.set('Content-Range', `bytes ${a}-${b}/${n}`); h.set('Content-Length', String(b - a + 1));
  return new Response(pedido.method === 'HEAD' ? null : buf.slice(a, b + 1), { status: 206, headers: h });
}

/* TRANSCRIBIR (10 dic 2026, para el Apuntador): Carlos graba en el teléfono y el iPhone no deja reconocer voz mientras
   graba. Aquí llega un pedazo de audio (WAV en base64, ~18 s) y Whisper de Cloudflare (binding AI, sin llaves) devuelve
   el texto y el tiempo de cada palabra. Cuesta ~$0.0005 por minuto de audio (lo gratis de Workers AI alcanza para horas).
   CANDADO para que nadie más gaste la cuota: sólo páginas de esta misma dirección, pedazos de hasta ~45 s, y un tope de
   pedidos por minuto (por aparato y en total; al grabar, el apuntador pide uno cada 2.5 s). */
const MODELO = '@cf/openai/whisper-large-v3-turbo';
export async function transcribir(pedido, env, url){
  if(pedido.method !== 'POST') return error(405, 'Usa POST.');
  if(pedido.headers.get('Origin') !== url.origin) return error(403, 'Desde ahí no.');
  if(!env.AI) return error(503, 'La Central no tiene Workers AI conectado.');
  const ip = pedido.headers.get('CF-Connecting-IP') || 'x';
  for(const [lim, k] of [[env.LIMITE, 'ip:' + ip], [env.LIMITE_TODO, 'todo']]){
    if(lim && !(await lim.limit({ key: k })).success) return error(429, 'Muchas transcripciones seguidas; espera un minuto.');
  }
  if(+(pedido.headers.get('Content-Length') || 0) > 2e6) return error(413, 'Pedazo muy grande.');
  let audio;
  try{ ({ audio } = await pedido.json()); }catch{ return error(400, 'No llegó el audio.'); }
  if(typeof audio !== 'string' || audio.length < 100 || audio.length > 2e6) return error(400, 'Audio inválido.');
  try{
    const r = await env.AI.run(MODELO, { audio, task: 'transcribe', language: 'es', vad_filter: true });
    const palabras = (r.segments || []).flatMap((sg) => sg.words || []).map((w) => ({ w: String(w.word).trim(), a: +w.start, b: +w.end })).filter((w) => w.w);
    return Response.json({ bien: true, texto: r.text || '', palabras }, { headers: { 'Cache-Control': 'no-store' } });
  }catch(e){ return error(502, 'La nube no pudo transcribir: ' + (e.message || e)); }
}

/* BUSCAR CANCIÓN (17 dic 2026, para !sr de la música del stream): Carlos quiere que el chat pida por nombre, sin link
   («si ponen nombre ponga la primera que salga con ese nombre»). Se busca en la página de resultados de YouTube (sólo
   videos) y se devuelve el primero. Sin llaves. Candado: el mismo tope por minuto del Apuntador, y lo ya buscado se
   guarda una hora en la caché de Cloudflare. */
export async function buscarCancion(pedido, env, url){
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
  if(q.length < 2) return error(400, 'Falta el nombre.');
  const llave = new Request('https://cache.mazi/buscar?q=' + encodeURIComponent(q.toLowerCase()));
  const guardada = await caches.default.match(llave); if(guardada) return guardada;
  const ip = pedido.headers.get('CF-Connecting-IP') || 'x';
  for(const [lim, k] of [[env.LIMITE, 'yt:' + ip], [env.LIMITE_TODO, 'yt']]){
    if(lim && !(await lim.limit({ key: k })).success) return error(429, 'Muchas búsquedas seguidas; espera un minuto.');
  }
  let html;
  try{
    const r = await fetch('https://www.youtube.com/results?sp=EgIQAQ%253D%253D&search_query=' + encodeURIComponent(q),
      { headers: { 'Accept-Language': 'es-MX,es;q=0.9', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', Cookie: 'CONSENT=YES+1' } });
    html = await r.text();
  }catch(e){ return error(502, 'YouTube no contestó.'); }
  const m = html.match(/"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]{0,1500}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
  if(!m) return error(404, 'No encontré esa canción.');
  let titulo = m[2]; try{ titulo = JSON.parse('"' + m[2] + '"'); }catch{}
  const resp = Response.json({ bien: true, id: m[1], titulo }, { headers: { 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': url.origin } });
  await caches.default.put(llave, resp.clone());
  return resp;
}

export default {
  async fetch(pedido, env){
    const url = new URL(pedido.url);
    if(url.pathname === '/api/buscar-cancion') return buscarCancion(pedido, env, url);
    if(/\.(mp4|webm|mov)$/i.test(url.pathname) && (pedido.method === 'GET' || pedido.method === 'HEAD')) return video(pedido, env);
    if(url.pathname === '/api/transcribir') return transcribir(pedido, env, url);
    if(url.pathname.startsWith('/api/sala/')){
      if(!env.SALA) return error(503, 'La puerta de la Central no tiene enlace con La Sala.');
      /* Lo que llega de una página de ESTA misma dirección es de casa: se le
         quita el Origin para que La Sala no lo compare contra su lista (una
         vista previa o un dominio nuevo no deben dar «Desde ahí no»). Lo de
         otro sitio pasa con su Origin y La Sala lo revisa como siempre. */
      const h0 = new Headers(pedido.headers);
      if(h0.get('Origin') === url.origin) h0.delete('Origin');
      let r;
      try{ r = await env.SALA.fetch(new Request(pedido, { headers: h0 })); }
      catch(e){ return error(502, `La Sala no contestó por la puerta: ${e.message}`); }
      /* El websocket de la mesa se entrega tal cual: una respuesta 101 no se
         puede volver a armar. */
      if(r.status === 101 || r.webSocket) return r;
      const h = new Headers(r.headers);
      h.set('X-Puerta', 'sala');
      h.set('Cache-Control', h.get('Cache-Control') || 'no-store');
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
    }
    return env.ASSETS.fetch(pedido);
  },
};
