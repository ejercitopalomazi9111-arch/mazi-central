// ── La novela de la torre ─────────────────────────────────────────────────
// Todo lo público que pasa en el rol se guarda (__novela) y aquí se reescribe
// como novela: capítulos por piso, diálogos con raya, narración en pasado y
// sin emojis ni números de juego. La idea: si ganan, de aquí sale el anime.
import { semilla, uno } from './semilla.js';

export const NOVELA = '__novela';
const POR_PAGINA = 150;

// guarda un momento; las páginas evitan valores gigantes en el almacén
export async function anotarNovela(almacen, ahora, momento) {
  const idx = (await almacen.get(NOVELA)) || { paginas: 1, total: 0 };
  const clave = `${NOVELA}:${idx.paginas}`;
  const pag = (await almacen.get(clave)) || [];
  pag.push({ t: ahora, ...momento, texto: String(momento.texto || '').slice(0, 1500) });
  await almacen.put(clave, pag);
  idx.total += 1;
  if (pag.length >= POR_PAGINA) idx.paginas += 1;
  await almacen.put(NOVELA, idx);
}

export async function leerNovela(almacen) {
  const idx = (await almacen.get(NOVELA)) || { paginas: 0 };
  const todo = [];
  for (let k = 1; k <= idx.paginas; k++) todo.push(...((await almacen.get(`${NOVELA}:${k}`)) || []));
  return todo;
}

// quita lo que es de Discord y de juego: emojis, negritas, menciones, «usa /comando»
export function limpiar(t) {
  return String(t)
    .replace(/<@!?\d+>/g, 'alguien')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\([^)]*\/[a-záéíóú]+[^)]*\)/gi, '')
    .replace(/(Usa|Prueba|Sigue con)\s+\/[^.\n]*[.\n]?/gi, '')
    .replace(/\/[a-z]+( [a-z]+)?/g, '')
    .replace(/[*_~`>|#]/g, '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
}

const VERBOS_DECIR = ['dijo', 'murmuró', 'soltó', 'respondió', 'gritó', 'susurró', 'añadió', 'contestó'];
const PUENTES = ['Entonces', 'En ese momento', 'Poco después', 'Sin perder tiempo', 'De pronto', 'Mientras tanto', 'Al instante'];
const ABRE_CAPITULO = [
  (p) => `El piso ${p} los recibió en silencio, como si los hubiera estado esperando.`,
  (p) => `Nadie habló al llegar al piso ${p}. Todos sabían que lo difícil apenas empezaba.`,
  (p) => `Las escaleras terminaron, y con ellas la poca calma que les quedaba. Piso ${p}.`,
  (p) => `Dicen que cada piso de la torre tiene su propia voluntad. El ${p} no fue la excepción.`,
];

const primeraMayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const conPunto = (t) => (/[.!?…»”]$/.test(t) ? t : `${t}.`);

// un momento → párrafo(s) de novela
function aProsa(m, az) {
  const quien = m.quien || 'Alguien';
  const t = limpiar(m.texto);
  if (!t) return [];
  if (m.tipo === 'decir') return [`—${conPunto(primeraMayus(t)).replace(/\.$/, '')} —${uno(VERBOS_DECIR, az)} ${quien}.`];
  if (m.tipo === 'hacer') {
    const accion = /^(yo |me |le |lo |la )/i.test(t) ? t.replace(/^yo /i, '') : t;
    return [conPunto(`${az() < 0.35 ? `${uno(PUENTES, az)}, ` : ''}${quien} ${accion.charAt(0).toLowerCase()}${accion.slice(1)}`)];
  }
  // lo que narró el bot: se parte en párrafos y se le quita lo de juego
  return t.split(/\n+/).map((x) => x.trim()).filter((x) => x.length > 2).map((x) => conPunto(primeraMayus(x)));
}

// momentos → bloques para el PDF (o texto)
export function escribirNovela(momentos, { titulo = 'La Torre del Aventurero' } = {}) {
  const az = semilla('novela', momentos.length);
  const bloques = [{ tipo: 'titulo', texto: titulo }, { tipo: 'centro', texto: 'Una historia escrita por quienes la vivieron' }, { tipo: 'centro', texto: 'Grupo Mazi' }];
  let piso = null, cap = 0, ultimo = '';
  for (const m of momentos) {
    if (m.piso !== undefined && m.piso !== piso) {
      piso = m.piso;
      cap += 1;
      bloques.push({ tipo: 'capitulo', texto: `Capítulo ${cap}${piso === 0 ? ': La casa' : `: Piso ${piso}`}` });
      if (piso > 0) bloques.push({ tipo: 'parrafo', texto: uno(ABRE_CAPITULO, az)(piso) });
    }
    for (const p of aProsa(m, az)) {
      if (p === ultimo) continue; // nada repetido
      bloques.push({ tipo: 'parrafo', texto: p });
      ultimo = p;
    }
  }
  if (cap === 0) bloques.push({ tipo: 'capitulo', texto: 'Capítulo 1' }, { tipo: 'parrafo', texto: 'La historia todavía no empieza. La torre espera.' });
  return bloques;
}

export const novelaEnTexto = (bloques) => bloques.map((b) => (b.tipo === 'parrafo' ? `    ${b.texto}` : `\n${b.texto.toUpperCase()}\n`)).join('\n');
