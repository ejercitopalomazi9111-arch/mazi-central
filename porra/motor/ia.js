/* EL OJO CON CEREBRO: cuando el vigía nota algo (te moviste raro, tapaste la cara, abriste la boca, un ruido fuerte),
   se le mandan 4 cuadros a la IA de La Sala (Gemini, con respaldo de otras) y contesta qué hiciste y qué meme toca,
   con título tipo YouTube («Mundane Pen Flip Reaction»), el letrero, comentarios del chat en varios idiomas con su
   inglés, y si hay un detalle que circular en rojo, dónde está.
   La llave de La Sala se pega una vez en el panel y se queda en esta computadora. Sin llave, la porra sigue
   funcionando con sus textos de siempre. Lo que se manda son 4 fotitos de 320 px; no se guarda nada allá. */

const SALA = 'https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/ia-texto';
export const PLANTILLAS_IA = ['reaccionan', 'edit5', 'diabolico', 'circulo', 'reaccion', 'replay', 'drama', 'glitch', 'ninguna'];

const SISTEMA = `Eres el director de un canal de memes que transmite EN VIVO a una persona todo el día y hace clips
graciosos de lo que hace, con cariño (es para que se sienta acompañada, no para humillarla).
Te llegan 4 cuadros seguidos de su cámara (o de su pantalla). Contesta SÓLO un JSON con esta forma:
{"accion_en":"pen flip","accion_es":"aventar la pluma","titulo":"Mundane Pen Flip Reaction",
 "plantilla":"reaccionan|edit5|diabolico|circulo|reaccion|replay|drama|glitch|ninguna",
 "letrero":{"texto":"...","ingles":"..."},
 "detalle":{"x":0.5,"y":0.5,"r":0.08,"que_es":"tatuaje"} ,
 "comentarios":[{"texto":"...","ingles":"..."}]}
Reglas:
- "titulo": en INGLÉS, estilo título de YouTube exagerado y absurdo sobre algo cotidiano («Mundane Pen Flip Reaction»,
  «Man Sneezes, Internet Loses It», «Unbelievable 5 Clips Before And During The Sip»).
- "plantilla": reaccionan = algo gracioso que merece gente reaccionando; edit5 = una acción con antes y después (aventar,
  cachar, voltear, girar, bailar); diabolico = toser, estornudar, taparse la cara, cara rara, algo «sospechoso» (en broma);
  circulo = hay un detalle chistoso que señalar (un objeto, un tatuaje, algo en el fondo); reaccion = una cara o gesto;
  replay = algo que merece verse tres veces; drama = una cara o momento serio que pide «dun dun dun»; glitch = algo caótico;
  ninguna = no pasa nada interesante.
- "detalle": sólo si plantilla es circulo o diabolico: dónde está (x, y del centro y r, de 0 a 1 en la imagen).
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
