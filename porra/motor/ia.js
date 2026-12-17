/* EL OJO CON CEREBRO: cuando el vigía nota algo (te moviste raro, tapaste la cara, abriste la boca, un ruido fuerte),
   se le mandan 4 cuadros a la IA de La Sala (Gemini, con respaldo de otras) y contesta qué hiciste y qué meme toca,
   con título tipo YouTube («Mundane Pen Flip Reaction»), el letrero, comentarios del chat en varios idiomas con su
   inglés, y si hay un detalle que circular en rojo, dónde está.
   La llave de La Sala se pega una vez en el panel y se queda en esta computadora. Sin llave, la porra sigue
   funcionando con sus textos de siempre. Lo que se manda son 4 fotitos de 320 px; no se guarda nada allá. */

export const SALA = 'https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/ia-texto';
export const PLANTILLAS_IA = ['reaccionan', 'edit5', 'diabolico', 'circulo', 'reaccion', 'replay', 'drama', 'glitch', 'anime', 'bass', 'rebobina', 'ninguna'];

const SISTEMA = `Eres el director de un canal de memes que transmite EN VIVO a una persona todo el día y hace clips
graciosos de lo que hace, con cariño (es para que se sienta acompañada, no para humillarla).
Te llegan 4 cuadros seguidos de su cámara (o de su pantalla). Contesta SÓLO un JSON con esta forma:
{"accion_en":"pen flip","accion_es":"aventar la pluma","titulo":"Mundane Pen Flip Reaction",
 "plantilla":"reaccionan|edit5|diabolico|circulo|reaccion|replay|drama|glitch|anime|bass|rebobina|ninguna",
 "letrero":{"texto":"...","ingles":"..."},
 "detalle":{"x":0.5,"y":0.5,"r":0.08,"que_es":"el collar","que_en":"the necklace"} ,
 "comentarios":[{"texto":"...","ingles":"..."}]}
Reglas:
- "titulo": en INGLÉS, estilo título de YouTube exagerado y absurdo sobre algo cotidiano («Mundane Pen Flip Reaction»,
  «Man Sneezes, Internet Loses It», «Unbelievable 5 Clips Before And During The Sip»).
- "plantilla": reaccionan = algo gracioso que merece gente reaccionando; edit5 = una acción con antes y después (aventar,
  cachar, voltear, girar, bailar); diabolico = toser, estornudar, taparse la cara, cara rara, algo «sospechoso» (en broma);
  circulo = hay un detalle chistoso que señalar (un objeto, un tatuaje, algo en el fondo); reaccion = una cara o gesto;
  replay = algo que merece verse tres veces; drama = una cara o momento serio que pide «dun dun dun»; glitch = algo caótico; anime = un momento épico o serio que pide líneas de velocidad; bass = algo que pide «bass boosted» (un grito, un baile, un golpe); rebobina = algo que hay que ver otra vez porque nadie lo creyó;
  ninguna = no pasa nada interesante.
- "detalle": sólo si plantilla es circulo o diabolico: dónde está (x, y del centro y r, de 0 a 1 en la imagen). Que NO sea siempre la
  cara: escoge al azar algo que trae puesto o que se ve (collar, gorra, audífonos, lentes, tatuaje, sudadera, taza, un objeto del fondo).
- "letrero" y "comentarios" (5 a 8): cultura pop de internet en VARIOS idiomas (español mexicano con groserías
  amistosas, inglés, japonés, coreano, portugués de Brasil, francés…), cortos, distintos cada vez. "ingles" es la
  traducción breve al inglés (vacía si ya está en inglés).
- Nunca te burles del cuerpo, la piel, la raza, la religión ni nada sensible. Nada sexual.`;

export function llave() { try { return localStorage.getItem('porra.llave') || ''; } catch { return ''; } }
export function ponerLlave(v) { try { localStorage.setItem('porra.llave', String(v || '').trim()); } catch {} }

/** Pregunta a la IA por un momento. `cuadros` = blobs JPEG. Devuelve el JSON o null (sin llave, sin red, o la IA no supo). */
export async function analizar(cuadros, { contexto = '' } = {}) {
  const k = llave(); if (!k || !cuadros.length) return null;
  const imagenes = await Promise.all(cuadros.slice(0, 4).map(async (b) => ({ mime: 'image/jpeg', data: await aBase64(await achicar(b, 320)) })));
  const cuerpo = { motor: 'gemini', sistema: SISTEMA, texto: `Lo que notó el vigía: ${contexto || 'algo se movió'}. ¿Qué hizo y qué meme toca?`, imagenes, json: true, tope: 1400, pensarPoco: true, espera: 40000 };
  try {
    const r = await fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify(cuerpo) });
    if (!r.ok) return null;
    const j = await r.json(); return leer(j.texto || j.respuesta || '');
  } catch { return null; }
}

/* lo que contesta la IA a veces trae basura alrededor o se corta: se rescata el objeto */
export function leer(t) {
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null;
  let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch { try { o = JSON.parse(t.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1')); } catch { return null; } }
  if (!PLANTILLAS_IA.includes(o.plantilla)) o.plantilla = 'reaccion';
  const par = (x) => (x && typeof x === 'object' ? { texto: String(x.texto || '').slice(0, 90), ingles: String(x.ingles || '').slice(0, 90) } : { texto: String(x || '').slice(0, 90), ingles: '' });
  o.letrero = par(o.letrero); o.comentarios = (Array.isArray(o.comentarios) ? o.comentarios : []).slice(0, 8).map(par).filter((c) => c.texto);
  o.titulo = String(o.titulo || '').slice(0, 70);
  if (o.detalle && !(o.detalle.x >= 0 && o.detalle.x <= 1 && o.detalle.y >= 0 && o.detalle.y <= 1)) o.detalle = null;
  return o;
}

async function achicar(blob, ancho) {
  const bm = await createImageBitmap(blob); const h = Math.round(bm.height * ancho / bm.width);
  const cv = new OffscreenCanvas(ancho, h); cv.getContext('2d').drawImage(bm, 0, 0, ancho, h); bm.close();
  return cv.convertToBlob({ type: 'image/jpeg', quality: .75 });
}
function aBase64(blob) { return new Promise((r) => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); }); }

/* LO QUE CAMBIÓ (Carlos, 16 dic: «si me cambio la gorra de lado, si la quito, si me quito la sudadera, si dejo la silla
   sola»): cada tanto se comparan dos fotos, la de hace un rato y la de ahora. */
const SISTEMA_CAMBIO = `Te llegan DOS fotos de la cámara de una persona que está en «live» todo el día: la primera es de hace un rato y la
segunda es de ahora. Di si cambió algo que valga un meme: se puso o quitó la gorra o la volteó de lado, se quitó o se puso
la sudadera o la chamarra, se puso lentes o audífonos, dejó la silla sola, llegó alguien más, trae comida o bebida nueva,
cambió de lugar o la luz. Contesta SÓLO un JSON:
{"cambio":true,"que_es":"se volteó la gorra","que_en":"turned his cap sideways","titulo":"Man Turns Cap, Gains +1000 Aura",
 "plantilla":"reaccionan|edit5|diabolico|circulo|reaccion|replay|drama|glitch|anime|bass|rebobina",
 "letrero":{"texto":"...","ingles":"..."},"detalle":{"x":0.5,"y":0.3,"r":0.1,"que_es":"la gorra","que_en":"the cap"},
 "comentarios":[{"texto":"...","ingles":"..."}]}
Si no cambió nada que valga la pena: {"cambio":false}. Los textos, cultura pop de internet en varios idiomas, con cariño;
nada sobre el cuerpo, la piel, la religión ni nada sensible. "detalle" (en la SEGUNDA foto) señala lo que cambió.`;
export async function analizarCambio(antes, ahora) {
  const k = llave(); if (!k || !antes || !ahora) return null;
  const imagenes = await Promise.all([antes, ahora].map(async (b) => ({ mime: 'image/jpeg', data: await aBase64(await achicar(b, 320)) })));
  try {
    const r = await fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify({ motor: 'gemini', sistema: SISTEMA_CAMBIO, texto: 'Primera: antes. Segunda: ahora. ¿Qué cambió?', imagenes, json: true, tope: 1200, pensarPoco: true, espera: 40000 }) });
    if (!r.ok) return null;
    const t = (await r.json()).texto || ''; const crudo = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    if (!crudo.cambio) return { cambio: false };
    const o = leer(t); if (!o) return null; o.cambio = true; o.que_es = String(crudo.que_es || ''); o.que_en = String(crudo.que_en || ''); return o;
  } catch { return null; }
}

/* EL CHAT CON OJOS: cada rato, una foto y lo último que dijiste, y la IA escribe 3 a 5 mensajes de chat sobre lo
   que de verdad está pasando (lo que haces, lo que traes, lo que dijiste). */
export async function chatConOjos(foto, dicho = '') {
  const k = llave(); if (!k || !foto) return null;
  const sistema = `Eres el chat de un live: varias personas de distintos países viendo a alguien en su cámara todo el día.
Escribe de 3 a 5 mensajes CORTOS reaccionando a lo que de verdad se ve en la foto (lo que hace, lo que trae puesto, lo que
hay atrás) y a lo que acaba de decir. Cultura pop de internet en varios idiomas, con cariño; nada sobre el cuerpo, la piel,
la religión ni nada sensible. SÓLO JSON: {"comentarios":[{"texto":"...","ingles":"traducción breve o vacío"}]}`;
  try {
    const r = await fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify({ motor: 'gemini', sistema, texto: dicho ? `Acaba de decir: «${dicho.slice(0, 200)}»` : 'No ha dicho nada.', imagenes: [{ mime: 'image/jpeg', data: await aBase64(await achicar(foto, 320)) }], json: true, tope: 700, pensarPoco: true, espera: 30000 }) });
    if (!r.ok) return null; const o = leer((await r.json()).texto || ''); return o?.comentarios || null;
  } catch { return null; }
}

/* EL CHAT TE CONTESTA (Carlos: «si hago preguntas, comentarios, que respondan, interactúen»): con Groq, que es la
   rápida, 2 o 3 mensajes del chat respondiendo a lo que acabas de decir, como gente de verdad. */
export async function chatResponde(frase, antes = '') {
  const k = llave(); if (!k || !frase) return null;
  const sistema = `Eres el chat de un live (gente de varios países, buena onda, con humor de internet). El streamer acaba de decir algo.
Contesta como 2 o 3 personas distintas del chat: si preguntó algo, respóndanle de verdad (opiniones, datos, consejos, chistes);
si comentó algo, síganle la plática. Mensajes cortos, en el idioma que se les ocurra (sobre todo español de México), y
nada sobre el cuerpo, la piel, la religión ni nada sensible. SÓLO JSON: {"comentarios":[{"texto":"...","ingles":"traducción breve o vacío"}]}`;
  try {
    const r = await fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify({ motor: 'groq', sistema, texto: (antes ? `Antes dijo: «${antes.slice(0, 300)}». ` : '') + `Acaba de decir: «${frase.slice(0, 300)}»`, json: true, tope: 500, espera: 20000 }) });
    if (!r.ok) return null; return leer((await r.json()).texto || '')?.comentarios || null;
  } catch { return null; }
}


/* A LA GENTE DE VERDAD (Carlos, 17 dic: «que se mezclen los usuarios con los nuestros»): alguien del chat real escribió;
   1 o 2 del chat inventado le contestan por su nombre, como compas del mismo chat. */
export async function chatAlEspectador(nombre, texto) {
  const k = llave(); if (!k || !texto) return null;
  const sistema = `Eres el chat de un live (gente de varios países, buena onda, con humor de internet). Una persona de verdad
del chat, llamada ${String(nombre).slice(0, 40)}, acaba de escribir algo. Contéstenle 1 o 2 personas del chat, empezando con @${String(nombre).slice(0, 40)}:
si preguntó, respóndanle de verdad; si comentó, síganle la plática. Mensajes cortos, sobre todo en español de México,
sin groserías fuertes y nada sobre el cuerpo, la piel, la religión ni nada sensible. Si pregunta si son bots o reales,
díganle la verdad con humor: son el chat de Porra, inventado. SÓLO JSON: {"comentarios":[{"texto":"...","ingles":"traducción breve o vacío"}]}`;
  try {
    const r = await fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify({ motor: 'groq', sistema, texto: `Escribió: «${String(texto).slice(0, 300)}»`, json: true, tope: 300, espera: 15000 }) });
    if (!r.ok) return null; return leer((await r.json()).texto || '')?.comentarios || null;
  } catch { return null; }
}
