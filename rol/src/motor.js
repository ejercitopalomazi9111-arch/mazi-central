// ── El motor del juego de rol de Grupo Mazi ──────────────────────────────
// Reglas puras: sin Discord, sin red, sin base de datos. Recibe datos y un
// generador de azar, regresa datos. Así se prueba en Node con dados fijos y
// se cambian las reglas sin tocar lo demás.
//
import { buscarClasePorId, nombreClase, gradoDe, RANGO_MAX, PESO_PARA, poderDeGrado, nivelGrado, PISO_PLENO } from './clases.js';
import * as V from './vago.js';
import { historiaEnemigo } from './historias.js';
import { CAMINO_CUEVA, META_ESQUELETOS } from './pisos.js';
export { OJO, veNumeros } from './vago.js';

// Juego: La Torre del Aventurero (reglas de Carlos en rol/JUEGO.md). Los
// números marcados PROPUESTA los ajusta Carlos aquí, sin tocar el bot.

// atributos con base común (5) y cambios por raza: PROPUESTA salvo lo que dijo Carlos
// (orco, troll, enano, sharkita y darkita vienen de sus reglas).
const raza = (base = {}, extra = {}) => ({ base, ...extra });
export const RAZAS = {
  // las de la torre
  sharkita: raza({ velocidad: 20, fuerza: 7, resistencia: 6 }, { rasgos: 'aletas, branquias, nada muy bien' }),
  palomita: raza({ palomium: 15, mana: 8 }, { rasgos: 'como ángel, piel agrietada por palomium, halo roto', usaPalomium: true }),
  darkita: raza({ palomium: 0 }, { rasgos: 'piel agrietada por palomium, cuernos, sin halo', aleatorio: [25, 30], sinPalomium: true, maxElementos: 3 }),
  troll: raza({ fuerza: 15, resistencia: 1, velocidad: 2 }, { rasgos: 'enorme y regenera', vidaX: 3, dano: 2, tamano: 2 }),
  // las de Dungeons and Dragons (todas las ediciones oficiales)
  humano: raza({ suerte: 7 }),
  elfo: raza({ destreza: 8, velocidad: 8, mana: 8, fuerza: 3, resistencia: 3 }, { rasgos: 'orejas largas' }),
  semielfo: raza({ destreza: 6, mana: 6, suerte: 6 }),
  enano: raza({ destreza: 50, resistencia: 9, fuerza: 7, velocidad: 3 }, { rasgos: 'bajo y fornido', fijos: ['destreza'] }),
  mediano: raza({ suerte: 9, velocidad: 6, fuerza: 3 }, { rasgos: 'pequeño', tamano: 0.5 }),
  gnomo: raza({ mana: 8, destreza: 7, fuerza: 2 }, { tamano: 0.5 }),
  orco: raza({ fuerza: 15, resistencia: 8, velocidad: 2 }, { rasgos: 'colmillos, raza guerrera' }),
  semiorco: raza({ fuerza: 10, resistencia: 6, velocidad: 4 }),
  goblin: raza({ velocidad: 9, destreza: 7, suerte: 6, fuerza: 2, resistencia: 3 }, { rasgos: 'duende', tamano: 0.5 }),
  hobgoblin: raza({ resistencia: 7, fuerza: 7 }),
  bugbear: raza({ fuerza: 9, destreza: 6 }),
  kobold: raza({ destreza: 6, velocidad: 7, fuerza: 2 }, { tamano: 0.5 }),
  draconido: raza({ fuerza: 8, resistencia: 7 }, { rasgos: 'escamas, aliento' }),
  tiefling: raza({ mana: 8, suerte: 6 }, { rasgos: 'cuernos y cola' }),
  aasimar: raza({ mana: 7, resistencia: 6 }),
  goliat: raza({ fuerza: 11, resistencia: 8, velocidad: 3 }, { tamano: 1.5 }),
  firbolg: raza({ fuerza: 8, mana: 7 }),
  genasi: raza({ mana: 8 }),
  githyanki: raza({ fuerza: 7, destreza: 7 }),
  githzerai: raza({ mana: 7, velocidad: 7 }),
  tabaxi: raza({ velocidad: 12, destreza: 7 }, { rasgos: 'felino' }),
  leonino: raza({ fuerza: 9, velocidad: 7 }),
  aarakocra: raza({ velocidad: 10, fuerza: 3 }, { rasgos: 'alas, vuela' }),
  kenku: raza({ destreza: 7, suerte: 6 }),
  'hombre-lagarto': raza({ resistencia: 8, fuerza: 7 }),
  triton: raza({ resistencia: 6, mana: 6 }, { rasgos: 'respira bajo el agua' }),
  tortle: raza({ resistencia: 11, velocidad: 2 }, { rasgos: 'caparazón' }),
  minotauro: raza({ fuerza: 11, resistencia: 6, velocidad: 4 }),
  centauro: raza({ velocidad: 11, fuerza: 8 }, { tamano: 1.5 }),
  satiro: raza({ velocidad: 8, suerte: 6 }),
  changeling: raza({ suerte: 7, destreza: 6 }, { rasgos: 'cambia de cara' }),
  shifter: raza({ velocidad: 7, fuerza: 7 }),
  forjado: raza({ resistencia: 10, mana: 2 }, { rasgos: 'cuerpo de metal' }),
  kalashtar: raza({ mana: 9, fuerza: 3 }),
  'yuan-ti': raza({ mana: 7, resistencia: 6 }),
  hada: raza({ mana: 9, suerte: 7, fuerza: 1, resistencia: 2 }, { rasgos: 'alas pequeñas', tamano: 0.3 }),
  harengon: raza({ velocidad: 9, suerte: 6 }),
  owlin: raza({ destreza: 6, velocidad: 6 }, { rasgos: 'plumas, vuela' }),
  plasmoide: raza({ resistencia: 7 }),
  'thri-kreen': raza({ velocidad: 8, destreza: 7 }, { rasgos: 'cuatro brazos' }),
  hadozee: raza({ destreza: 7, velocidad: 7 }),
  giff: raza({ fuerza: 9, resistencia: 7 }),
  autognomo: raza({ resistencia: 7, destreza: 7 }, { tamano: 0.5 }),
  loxodon: raza({ resistencia: 10, fuerza: 8, velocidad: 3 }, { tamano: 1.5 }),
  vedalken: raza({ mana: 8, destreza: 6 }),
  locathah: raza({ resistencia: 7, velocidad: 6 }),
  grung: raza({ velocidad: 7, destreza: 6 }, { tamano: 0.5 }),
  verdan: raza({ suerte: 7, resistencia: 6 }),
};

// Relaciones entre razas: -1 se odian, 1 se llevan bien, el resto neutral.
// Valen para los dos lados salvo palomitas y darkitas (reglas de Carlos en opinion()).
// PROPUESTA salvo enanos-elfos y orcos-duendes, que dijo Carlos.
export const RELACIONES = [
  ['enano', 'elfo', -1], ['orco', 'goblin', -1], ['orco', 'elfo', -1], ['orco', 'enano', -1], ['enano', 'goblin', -1],
  ['gnomo', 'kobold', -1], ['gnomo', 'goblin', -1], ['aasimar', 'tiefling', -1], ['githyanki', 'githzerai', -1],
  ['enano', 'gnomo', 1], ['humano', 'mediano', 1], ['elfo', 'semielfo', 1], ['humano', 'semielfo', 1], ['orco', 'semiorco', 1],
  ['goblin', 'hobgoblin', 1], ['goblin', 'bugbear', 1], ['hobgoblin', 'bugbear', 1], ['elfo', 'hada', 1], ['firbolg', 'hada', 1],
  ['kobold', 'draconido', 1], ['centauro', 'satiro', 1], ['tabaxi', 'leonino', 1], ['sharkita', 'triton', 1],
  ['troll', 'orco', 1], ['troll', 'enano', -1], ['elfo', 'troll', -1], ['hombre-lagarto', 'tortle', -1],
];

export const REGLAS = {
  // atributos de La Torre del Aventurero (destreza y velocidad, día 2)
  atributos: ['fuerza', 'resistencia', 'mana', 'suerte', 'palomium', 'destreza', 'velocidad'],
  baseComun: 5,
  // al crear se reparten EXACTAMENTE estos puntos encima de la base de la raza
  puntosIniciales: 15,
  maxAtributoInicial: 10,
  maxAtributo: 50,
  vidaBase: 10,
  vidaPorResistencia: 2,
  manaBase: 5,
  manaPorMana: 2,
  costoMagia: 2,
  dadoPrueba: 20,
  dificultades: { facil: 8, normal: 12, dificil: 16, heroica: 20 },
  xpPorNivel: 100,
  // mochila: lo mismo apilado cuenta como 1. Mochilas más grandes dan espacio (PROPUESTA)
  espacioBase: 10,
  mochilas: { 'mochila enorme': 40, 'mochila grande': 20, mochila: 10 },
  pisos: 9111,
  pisosMercado: [5, 15, 25, 35],
  cadaJefe: 10,
  elementos: ['agua', 'fuego', 'tierra', 'planta', 'aire', 'sangre', 'luz', 'veneno', 'oscuridad'],
  razas: RAZAS,
  // a qué se dedicaba antes de la torre: +1 a un atributo (PROPUESTA)
  oficios: {
    herrero: 'fuerza', cazador: 'velocidad', soldado: 'resistencia', granjero: 'resistencia', marinero: 'resistencia',
    erudito: 'mana', alquimista: 'mana', apostador: 'suerte', ladron: 'destreza', comerciante: 'suerte',
    sacerdote: 'palomium', curandero: 'palomium', artesano: 'destreza', mensajero: 'velocidad', otro: null,
  },
  // opinión total de -2 a 2 (raza + fama + lo que hiciste por ese pueblo): PROPUESTA
  precioPorOpinion: { '-2': 2, '-1': 1.5, 0: 1, 1: 0.85, 2: 0.7 },
  pagaPorOpinion: { '-2': 0.5, '-1': 0.7, 0: 1, 1: 1.15, 2: 1.3 },
  famaParaNotarse: 30,
  famaParaOpinion: 50,
  // combate (día 2): 1 ataque + 2 objetos + 1 habilidad por turno
  objetosPorTurno: 2,
  suertePorPunto: 0.1,
  fuerzaPorPunto: 0.05,
  resistenciaPorPunto: 0.05,
  // creatividad de 1 (bien chafa) a 5 (épico): el multiplicador más fuerte. PROPUESTA
  creatividad: { 1: 0.25, 2: 0.5, 3: 1, 4: 2, 5: 3 },
  // dado × destreza cuando te pasas de acciones: PROPUESTA
  destreza: [{ hasta: 40, res: 'desastre', mult: 0 }, { hasta: 100, res: 'falla', mult: 0 }, { hasta: 200, res: 'a medias', mult: 0.5 }, { hasta: Infinity, res: 'perfecto', mult: 1 }],
  // enemigos: Carlos dijo jefes 1000 veces más poderosos; en vida lo dejé en 50 para que se pueda matar en Discord
  enemigos: {
    basico: { atributos: 1, vida: 1, botin: [1, 2], orbes: 'uno' },
    especial: { atributos: 2, vida: 5, botin: [2, 6], orbes: 'uno' },
    jefe: { atributos: 3, vida: 50, botin: [5, 10], orbes: 'por jugador' },
    gremio: { atributos: 5, vida: 3, botin: [1, 3], orbes: 'uno' },
  },
  // pueblos: puntos para cada nivel
  nivelesPueblo: [
    { nombre: 'Fogata', puntos: -1 }, { nombre: 'Campamento', puntos: 0 }, { nombre: 'Aldea', puntos: 50 },
    { nombre: 'Pueblo', puntos: 150 }, { nombre: 'Villa', puntos: 400 }, { nombre: 'Ciudad', puntos: 1000 },
  ],
  nivelGremio: 4,
  nivelHospital: 4,
  nivelColiseo: 5,
  edificios: { 2: 'botica', 3: 'herrería y tienda', 4: 'Gremio de Aventureros y hospital', 5: 'coliseo' },
  puntosPorMaterial: 1,
  puntosPorMision: 10,
  // crece solo cada día si tiene alcalde (PROPUESTA), según su nivel
  crecimientoDiario: [0, 1, 3, 5, 8, 12],
  // muerte y deudas (PROPUESTA salvo el 35 %)
  pierdeObjetos: 0.35,
  pierdeXp: 0.1,
  pierdeAfinidad: 0.2,
  hospitalPorNivel: 25,
  plazoDeudaDias: 7,
  famaPorSemanaDeuda: -20,
  // equipo: se desgasta con el uso (PROPUESTA)
  durabilidad: 100,
  desgastePorGolpe: 2,
  danoArma: 2,
  armaduraReduce: 0.15,
  costoModificador: 20,
  // amistad con enemigos: d20 + suerte/2 + creatividad contra esto (PROPUESTA)
  amistad: { basico: 14, especial: 19, jefe: 25, gremio: 30, espejo: 99 },
  // tipos de piso (puzzle y exterminio: PROPUESTA) y pueblos de NPC (Carlos)
  probPuzzle: 1 / 25,
  probExterminio: 1 / 20,
  pueblosNpc: [
    { prob: 1 / 500, nivel: 'muy avanzado', puntos: 400 },
    { prob: 1 / 250, nivel: 'avanzado', puntos: 150 },
    { prob: 1 / 150, nivel: 'poco avanzado', puntos: 50 },
    { prob: 1 / 1000, nivel: 'fogata antigua', puntos: -1 },
  ],
  maxPueblosPorPiso: 2,
  recompensaEncargo: 100,
};

const DIA = 86400000;
const sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, '-');
export const claveRaza = (t) => {
  const k = sinAcentos(t);
  const alias = { duende: 'goblin', dragonborn: 'draconido', 'dracónido': 'draconido', warforged: 'forjado', 'lizardfolk': 'hombre-lagarto', lagarto: 'hombre-lagarto', tortuga: 'tortle', fairy: 'hada', yuanti: 'yuan-ti', 'thrikreen': 'thri-kreen' };
  return alias[k] || k;
};
const deRaza = (r) => RAZAS[r] || {};
export const esMercado = (piso) => REGLAS.pisosMercado.includes(piso);
export const esPisoJefe = (piso) => piso % REGLAS.cadaJefe === 0;
const EQUIPO = ['espada', 'daga', 'cuchillo', 'hacha', 'martillo', 'arco', 'ballesta', 'lanza', 'escudo', 'armadura', 'casco', 'baston', 'baculo', 'guadana', 'katana', 'latigo', 'laud', 'flauta', 'estoque', 'varita', 'guantelete', 'pico', 'vendas', 'frascos'];
export const esEquipo = (n) => EQUIPO.some((e) => sinAcentos(n).includes(e));
export const esArmadura = (n) => /armadura|casco|escudo/.test(sinAcentos(n));

// Cómo ve una raza (quien) a otra (aQuien): -1, 0 o 1.
// Carlos: todos odian a los darkitas; todos aman a las palomitas menos los
// darkitas; las palomitas aman a todos pero no le agradan a los darkitas.
export function opinion(quien, aQuien) {
  if (quien === 'palomita') return 1;
  if (aQuien === 'darkita') return quien === 'darkita' ? 0 : -1;
  if (aQuien === 'palomita') return quien === 'darkita' ? -1 : 1;
  for (const [a, b, v] of RELACIONES) if ((a === quien && b === aQuien) || (b === quien && a === aQuien)) return v;
  return 0;
}

// Opinión total (-2 a 2): la de la raza, más tu fama, más lo que has hecho por ese pueblo.
export function opinionDe(observador, quien, pueblo = null, id = null) {
  if (typeof quien === 'string') return opinion(observador, quien);
  let o = opinion(observador, quien.raza);
  const fama = quien.fama || 0;
  if (fama >= REGLAS.famaParaOpinion) o += 1; else if (fama <= -REGLAS.famaParaOpinion) o -= 1;
  const rep = pueblo && id ? (pueblo.reputacion?.[id] || 0) : 0;
  if (rep >= REGLAS.famaParaOpinion) o += 1; else if (rep <= -REGLAS.famaParaOpinion) o -= 1;
  return Math.max(-2, Math.min(2, o));
}
export const precioPara = (base, quien, vendedor = 'humano', pueblo = null, id = null) => Math.ceil(base * REGLAS.precioPorOpinion[opinionDe(vendedor, quien, pueblo, id)]);
export const pagaPara = (base, quien, quienPaga = 'humano', pueblo = null, id = null) => Math.floor(base * REGLAS.pagaPorOpinion[opinionDe(quienPaga, quien, pueblo, id)]);

const limpio = (t, max = 40) => String(t ?? '').replace(/[@#`*_~|<>]/g, '').trim().slice(0, max);

// azar: función que da un número en [0,1). Por defecto Math.random; en las
// pruebas se pasa una fija.
export function tirarDado(caras, azar = Math.random) {
  return 1 + Math.floor(azar() * caras);
}

// "2d6+1", "d20", "3d8-2", "4" → { tiradas, modificador, total }
export function tirar(expresion, azar = Math.random) {
  const e = String(expresion ?? '').toLowerCase().replace(/\s+/g, '');
  const m = e.match(/^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/) || e.match(/^()()([+-]?\d{1,3})$/);
  if (!m) throw new Error('No entendí los dados. Usa algo como 2d6+1 o d20.');
  const cantidad = m[2] ? Number(m[1] || 1) : 0;
  const caras = Number(m[2] || 0);
  const modificador = Number(m[3] || 0);
  if (m[2] && (cantidad < 1 || cantidad > 50)) throw new Error('De 1 a 50 dados.');
  if (m[2] && (caras < 2 || caras > 1000)) throw new Error('Los dados van de 2 a 1000 caras.');
  const tiradas = Array.from({ length: cantidad }, () => tirarDado(caras, azar));
  return { tiradas, modificador, total: tiradas.reduce((a, b) => a + b, 0) + modificador, caras };
}

export function nivelDe(xp) {
  return 1 + Math.floor(Math.max(0, xp) / REGLAS.xpPorNivel);
}

export function vidaMaxima(f) {
  if (f.vidaMax) return f.vidaMax; // enemigos
  const v = REGLAS.vidaBase + REGLAS.vidaPorResistencia * (f.atributos.resistencia || 0) + 2 * (nivelDe(f.xp) - 1);
  return Math.round(v * (deRaza(f.raza).vidaX || 1));
}

export function manaMaximo(f) {
  return REGLAS.manaBase + REGLAS.manaPorMana * (f.atributos.mana || 0);
}

export const destrezaEfectiva = (f) => (f.zombi?.convertido ? 0 : f.atributos.destreza || 0);

// Fichas viejas (de antes del día 2) se completan con lo nuevo.
export function normalizar(f) {
  if (!f || f.enemigo) return f;
  const base = deRaza(f.raza).base || {};
  for (const x of REGLAS.atributos) if (f.atributos[x] == null) f.atributos[x] = base[x] ?? REGLAS.baseComun;
  if (!f.elementos) f.elementos = f.elemento ? [{ nombre: f.elemento, afinidad: 0, dios: null, condicion: '' }] : [];
  f.peso ??= 0; f.fama ??= 0; f.hazanas ??= []; f.titulos ??= []; f.masacres ??= []; f.jefes ??= [];
  f.deuda ??= 0; f.corrupcion ??= 0; f.zombi ??= null;
  f.tutorial ??= false; f.simbiosis ??= 0; f.cueva ??= 0; f.esqueletos ??= 0;
  f.estilo ??= {}; f.aliados ??= []; f.encargos ??= {}; f.equipo ??= {}; f.clase ??= null;
  return f;
}

export function crearFicha({ nombre, raza: r0, animal, elemento, oficio = 'otro', reparto = {} }, azar = Math.random) {
  const n = limpio(nombre);
  if (!n) throw new Error('La ficha necesita nombre.');
  const r = claveRaza(r0);
  if (!RAZAS[r]) throw new Error(`Raza desconocida. Hay: ${Object.keys(RAZAS).join(', ')}.`);
  const R = RAZAS[r];
  const el = String(elemento || '').toLowerCase();
  if (!REGLAS.elementos.includes(el)) throw new Error(`Elemento desconocido. Hay: ${REGLAS.elementos.join(', ')}.`);
  const an = limpio(animal, 30);
  if (!an) throw new Error('Elige un animal.');
  const of = String(oficio || 'otro').toLowerCase();
  if (!(of in REGLAS.oficios)) throw new Error(`Oficio desconocido. Hay: ${Object.keys(REGLAS.oficios).join(', ')}.`);
  // base de la raza (los darkitas nacen con todo entre 25 y 30)
  const atributos = {};
  for (const x of REGLAS.atributos) {
    if (R.base[x] != null) atributos[x] = R.base[x];
    else if (R.aleatorio) atributos[x] = R.aleatorio[0] + Math.floor(azar() * (R.aleatorio[1] - R.aleatorio[0] + 1));
    else atributos[x] = REGLAS.baseComun;
  }
  let gastados = 0;
  for (const [x, v] of Object.entries(reparto)) {
    if (!REGLAS.atributos.includes(x)) throw new Error(`Atributo desconocido: ${x}.`);
    const p = Math.max(0, Math.floor(Number(v) || 0));
    if (p > REGLAS.maxAtributoInicial) throw new Error(`Máximo ${REGLAS.maxAtributoInicial} puntos en ${x}.`);
    if (p && (R.fijos || []).includes(x)) throw new Error(`Un ${r} ya nace con ${x} al máximo: no le puedes poner puntos.`);
    if (p && x === 'palomium' && R.sinPalomium) throw new Error('Los darkitas no usan palomium: pon esos puntos en otra cosa.');
    gastados += p;
    atributos[x] += p;
  }
  if (gastados !== REGLAS.puntosIniciales) throw new Error(`Reparte exactamente ${REGLAS.puntosIniciales} puntos (llevas ${gastados}).`);
  const ofA = REGLAS.oficios[of];
  if (ofA && !(R.fijos || []).includes(ofA) && !(ofA === 'palomium' && R.sinPalomium)) atributos[ofA] += 1;
  for (const x of REGLAS.atributos) atributos[x] = Math.min(REGLAS.maxAtributo, atributos[x]);
  const f = normalizar({
    nombre: n, raza: r, animal: an, elemento: el, oficio: of, atributos,
    habilidad: null, trasfondo: '', xp: 0, inventario: [], monedas: 10, piso: 1, pueblo: null, gremio: null, enJuego: false,
  });
  f.vida = vidaMaxima(f);
  f.mana = manaMaximo(f);
  return f;
}

// La habilidad que inventa el jugador queda «por revisar» hasta que el
// narrador la ajusta para que no desbalancee el juego.
export function proponerHabilidad(f, nombre, descripcion) {
  const n = limpio(nombre, 40), d = limpio(descripcion, 300);
  if (!n || !d) throw new Error('La habilidad necesita nombre y descripción.');
  f.habilidad = { nombre: n, descripcion: d, estado: 'por revisar', bono: null };
  return f.habilidad;
}

export function ajustarHabilidad(f, descripcion, bono) {
  if (!f.habilidad) throw new Error('Ese personaje no ha propuesto habilidad.');
  if (descripcion) f.habilidad.descripcion = limpio(descripcion, 300);
  if (bono && !f.habilidad.bono) {
    if (!REGLAS.atributos.includes(bono)) throw new Error(`Atributo desconocido: ${bono}.`);
    f.habilidad.bono = bono;
    f.atributos[bono] = Math.min(REGLAS.maxAtributo, f.atributos[bono] + 1);
  }
  f.habilidad.estado = 'aprobada';
  return f.habilidad;
}

export function descansar(f) {
  f.vida = vidaMaxima(f);
  f.mana = manaMaximo(f);
}

// ── Elementos y pactos con los dioses ─────────────────────────────────────
// Las palomitas usan palomium: cualquier elemento, pero se corrompen.
// Los darkitas llevan hasta 3 elementos; los demás, uno. Cambiar = pacto.
export function puedeUsar(f, el) {
  if (deRaza(f.raza).usaPalomium) return true;
  return (f.elementos || []).some((e) => e.nombre === el);
}

export function pacto(f, elemento, condicion = '') {
  const el = String(elemento || '').toLowerCase();
  if (!REGLAS.elementos.includes(el)) throw new Error(`Elemento desconocido. Hay: ${REGLAS.elementos.join(', ')}.`);
  if (f.elementos.some((e) => e.nombre === el)) throw new Error(`Ya tiene ${el}.`);
  const max = deRaza(f.raza).maxElementos || 1;
  const nuevo = { nombre: el, afinidad: 0, dios: `dios del ${el}`, condicion: limpio(condicion, 200) };
  let soltado = null;
  if (f.elementos.length >= max) soltado = f.elementos.shift().nombre; // el dios anterior se lo quita
  f.elementos.push(nuevo);
  f.elemento = f.elementos[0].nombre;
  return { soltado, nuevo };
}

// ── Fama ──────────────────────────────────────────────────────────────────
export function hazana(f, texto, puntos, piso = f.piso) {
  const t = limpio(texto, 200);
  f.fama = Math.max(-1000, Math.min(1000, (f.fama || 0) + Math.trunc(puntos)));
  f.peso = (f.peso || 0) + Math.abs(Math.trunc(puntos)); // buena o mala, una hazaña es historia
  if (t) {
    f.hazanas.push({ texto: t, puntos: Math.trunc(puntos), piso });
    f.hazanas = f.hazanas.slice(-10);
  }
  return f.fama;
}

export function ponerTitulo(f, t) {
  if (!f.titulos.includes(t)) f.titulos.push(t);
}

// Lo que se cuenta de ti en otros pueblos: te reconocen por tu cuerpo y tu forma de pelear.
export function rumor(f, azar = Math.random) {
  if (Math.abs(f.fama || 0) < REGLAS.famaParaNotarse || !f.hazanas.length) return null;
  const buena = f.fama > 0;
  const cand = f.hazanas.filter((h) => (h.puntos >= 0) === buena);
  const h = (cand.length ? cand : f.hazanas)[Math.floor(azar() * (cand.length || f.hazanas.length))];
  const señas = [`un ${f.raza} con rasgos de ${f.animal}`, `alguien que pelea con ${f.elemento}`];
  if (f.habilidad?.estado === 'aprobada') señas.push(`quien usa «${f.habilidad.nombre}»`);
  const quien = señas[Math.floor(azar() * señas.length)];
  return buena
    ? `Dicen que ${quien}, **${f.nombre}**, ${h.texto}.`
    : `Cuidado: dicen que ${quien}, **${f.nombre}**, ${h.texto}.`;
}

// Prueba: d20 + atributo contra una dificultad. 20 natural siempre pasa
// (crítico), 1 natural siempre falla (pifia).
export function prueba(ficha, atributo, dificultad = 'normal', azar = Math.random) {
  if (!REGLAS.atributos.includes(atributo)) throw new Error(`Atributo desconocido: ${atributo}.`);
  const cd = typeof dificultad === 'number' ? dificultad : REGLAS.dificultades[dificultad];
  if (!cd) throw new Error(`Dificultad desconocida. Hay: ${Object.keys(REGLAS.dificultades).join(', ')}.`);
  const dado = tirarDado(REGLAS.dadoPrueba, azar);
  const bono = atributo === 'destreza' ? destrezaEfectiva(ficha) : ficha.atributos[atributo] || 0;
  const total = dado + bono;
  const critico = dado === REGLAS.dadoPrueba;
  const pifia = dado === 1;
  const exito = critico || (!pifia && total >= cd);
  return { dado, bono, total, cd, exito, critico, pifia };
}

export function cambiarVida(ficha, cantidad) {
  const max = vidaMaxima(ficha);
  const antes = ficha.vida;
  ficha.vida = Math.max(0, Math.min(max, ficha.vida + Math.trunc(cantidad)));
  return { antes, despues: ficha.vida, max, caido: ficha.vida === 0 };
}

export function darXp(ficha, xp) {
  const antes = nivelDe(ficha.xp);
  const maxAntes = vidaMaxima(ficha);
  ficha.xp = Math.max(0, ficha.xp + Math.trunc(xp));
  const despues = nivelDe(ficha.xp);
  if (despues > antes) ficha.vida += vidaMaxima(ficha) - maxAntes;
  ficha.vida = Math.min(ficha.vida, vidaMaxima(ficha));
  return { nivelAntes: antes, nivel: despues, subio: despues > antes };
}

// ── Inventario ────────────────────────────────────────────────────────────
// Un montón de lo mismo cuenta como 1. Las mochilas dan más espacio.
export function espacio(f) {
  let extra = 0;
  for (const o of f.inventario) {
    const k = Object.keys(REGLAS.mochilas).find((m) => o.nombre.toLowerCase().startsWith(m));
    if (k) extra = Math.max(extra, REGLAS.mochilas[k]);
  }
  return REGLAS.espacioBase + extra;
}

export function agregarObjeto(ficha, objeto, cantidad = 1) {
  const n = limpio(objeto, 40);
  if (!n) throw new Error('¿Qué objeto?');
  const c = Math.max(1, Math.trunc(cantidad));
  const hay = ficha.inventario.find((o) => o.nombre.toLowerCase() === n.toLowerCase());
  if (hay) hay.cantidad += c;
  else {
    if (ficha.inventario.length >= espacio(ficha)) throw new Error('La mochila está llena. Consigue una más grande.');
    ficha.inventario.push(esEquipo(n) ? { nombre: n, cantidad: c, dur: REGLAS.durabilidad, mods: [] } : { nombre: n, cantidad: c });
  }
}

export function quitarObjeto(ficha, objeto, cantidad = 1) {
  const n = limpio(objeto, 40).toLowerCase();
  const i = ficha.inventario.findIndex((o) => o.nombre.toLowerCase() === n);
  if (i < 0) throw new Error('No tienes eso.');
  const c = Math.max(1, Math.trunc(cantidad));
  if (ficha.inventario[i].cantidad < c) throw new Error(`Solo tienes ${ficha.inventario[i].cantidad}.`);
  ficha.inventario[i].cantidad -= c;
  if (ficha.inventario[i].cantidad === 0) {
    const nombre = ficha.inventario[i].nombre;
    ficha.inventario.splice(i, 1);
    for (const k of ['arma', 'armadura']) if (ficha.equipo?.[k] === nombre) ficha.equipo[k] = null;
  }
}

// ── Textos para Discord ───────────────────────────────────────────────────
export function textoTirada(r, quien = '') {
  const det = r.tiradas.length ? `[${r.tiradas.join(', ')}]` : '';
  const mod = r.modificador ? (r.modificador > 0 ? ` +${r.modificador}` : ` ${r.modificador}`) : '';
  return `${quien ? quien + ' tira ' : ''}${det}${mod} = **${r.total}**`;
}

export function textoPrueba(nombre, atributo, r, ver = false) {
  const res = r.critico ? '¡Le sale perfecto!' : r.pifia ? '¡Le sale fatal!' : r.exito ? 'Lo logra.' : 'Falla.';
  if (!ver) return `**${nombre}** lo intenta (${atributo}) → ${res}`;
  return `**${nombre}** prueba ${atributo}: d20 (${r.dado}) + ${r.bono} = **${r.total}** contra ${r.cd} → ${res}`;
}

export function textoFicha(f, ver = V.veNumeros(f)) {
  normalizar(f);
  if (!ver) return textoFichaVaga(f);
  const attrs = REGLAS.atributos.map((x) => `${x} ${f.atributos[x]}`).join(' · ');
  const inv = f.inventario.length ? f.inventario.map((o) => `${o.nombre}${o.cantidad > 1 ? ' ×' + o.cantidad : ''}`).join(', ') : 'vacío';
  const hab = f.habilidad ? `${f.habilidad.nombre} (${f.habilidad.estado}): ${f.habilidad.descripcion}` : 'sin proponer (/ficha habilidad)';
  const els = deRaza(f.raza).usaPalomium
    ? `palomium: cualquier elemento (corrupción ${f.corrupcion})`
    : f.elementos.map((e) => `${e.nombre} (afinidad ${e.afinidad})`).join(', ');
  return [
    `**${f.nombre}** — ${f.raza} con rasgos de ${f.animal}. Nivel ${nivelDe(f.xp)} (${f.xp} XP)${f.titulos.length ? ` · ${f.titulos.join(', ')}` : ''}`,
    `Antes de la torre: ${f.oficio}${f.trasfondo ? ` — ${f.trasfondo}` : ''}`,
    `Vida ${f.vida}/${vidaMaxima(f)} · Maná ${f.mana}/${manaMaximo(f)} · Monedas ${f.monedas}${f.deuda ? ` · Debe ${f.deuda}` : ''} · Piso ${f.piso} · Fama ${f.fama}`,
    attrs,
    `Elementos: ${els}`,
    `Habilidad: ${hab}`,
    `Mochila (${f.inventario.length}/${espacio(f)}): ${inv}`,
    f.zombi ? (f.zombi.convertido ? '🧟 Zombificado: no controla su cuerpo.' : `🧟 Mordido por zombi: ${f.zombi.turnos} turnos en combate antes de zombificarse. Ve a un hospital.`) : '',
    f.pueblo ? `Pueblo: ${f.pueblo}${f.gremio ? ` · Gremio, rango ${f.gremio}` : ''}` : '',
    f.muerto ? '💀 Murió de verdad: no había ningún hospital en los pisos de abajo.' : '',
  ].filter(Boolean).join('\n');
}

// Lo que ve el jugador de sí mismo: sólo palabras (reglas del día 4).
function textoFichaVaga(f) {
  const attrs = REGLAS.atributos.map((x) => `${x} ${V.nivelAtributo(f.atributos[x])}`).join(' · ');
  const inv = f.inventario.length ? f.inventario.map((o) => `${o.nombre}${o.cantidad > 1 ? ' ×' + o.cantidad : ''}`).join(', ') : 'vacío';
  const hab = f.habilidad ? `${f.habilidad.nombre} (${f.habilidad.estado}): ${f.habilidad.descripcion}` : 'sin proponer (/ficha habilidad)';
  const els = deRaza(f.raza).usaPalomium
    ? `palomium: cualquier elemento (${V.comoVaCorrupcion(f.corrupcion)})`
    : f.elementos.map((e) => `${e.nombre} (${V.comoVaAfinidad(e.afinidad)})`).join(', ');
  return [
    `**${f.nombre}** — ${f.raza} con rasgos de ${f.animal}. ${V.comoVaXp(nivelDe(f.xp))}${f.titulos.length ? ` · ${f.titulos.join(', ')}` : ''}`,
    `Antes de la torre: ${f.oficio}${f.trasfondo ? ` — ${f.trasfondo}` : ''}`,
    `${V.cuantoQueda(f.vida, vidaMaxima(f))} · ${V.cuantoQueda(f.mana, manaMaximo(f), 'maná')} · Monedas ${f.monedas}${f.deuda ? ` · Debe ${f.deuda}` : ''} · Piso ${f.piso} · Fama: ${V.comoVaFama(f.fama)}`,
    attrs,
    `Elementos: ${els}`,
    `Habilidad: ${hab}`,
    f.clase ? `Clase: ${claseTexto(f)}` : '',
    `Mochila: ${inv}`,
    f.zombi ? (f.zombi.convertido ? '🧟 Zombificado: no controla su cuerpo.' : '🧟 Mordido por zombi: le queda poco antes de zombificarse. Ve a un hospital.') : '',
    f.pueblo ? `Pueblo: ${f.pueblo}${f.gremio ? ` · Gremio, rango ${f.gremio}` : ''}` : '',
    f.muerto ? '💀 Murió de verdad: no había ningún hospital en los pisos de abajo.' : '',
  ].filter(Boolean).join('\n');
}

// ── Combate ───────────────────────────────────────────────────────────────
// Turno (Carlos): 1 ataque + 2 objetos + 1 habilidad, todo junto en un ataque.
// Moverse, esquivar, defenderse, prepararse o cambiar equipo es turno completo.
// Si te pasas de acciones: dado × destreza. Multiplicadores: creatividad,
// suerte (0.1 por punto), fuerza, elemento; la resistencia del otro lo baja.
// Todos se miden con la estadística y lo que salió en el dado.
export function enemigo({ nombre, tipo = 'basico', piso = 1 }) {
  const T = REGLAS.enemigos[tipo];
  if (!T) throw new Error(`Tipo de enemigo desconocido. Hay: ${Object.keys(REGLAS.enemigos).join(', ')}.`);
  const n = limpio(nombre, 40) || 'Criatura';
  // los del Gremio que te cazan pelean como de 5 veces su piso
  const base = Math.min(REGLAS.maxAtributo, Math.round((REGLAS.baseComun + Math.floor(piso / 2)) * T.atributos));
  const atributos = Object.fromEntries(REGLAS.atributos.map((x) => [x, base]));
  const vidaMax = Math.round((REGLAS.vidaBase + REGLAS.vidaPorResistencia * base) * T.vida);
  return { nombre: n, raza: 'monstruo', tipo, piso, atributos, vidaMax, vida: vidaMax, mana: 0, xp: 0, enemigo: true, inventario: [], historia: historiaEnemigo(n, piso) };
}

export function iniciativa(participantes, azar = Math.random) {
  return participantes
    .map((p) => ({ ...p, ini: p.ficha.atributos.velocidad || 0, desempate: tirarDado(20, azar) }))
    .sort((a, b) => b.ini - a.ini || b.desempate - a.desempate);
}

// Sin narrador, el bot calcula la creatividad por lo detallado del ataque (PROPUESTA).
export function creatividadDeTexto(t) {
  const palabras = String(t || '').trim().split(/\s+/).filter(Boolean).length;
  return palabras < 6 ? 1 : palabras < 15 ? 2 : palabras < 35 ? 3 : palabras < 70 ? 4 : 5;
}

export function chequeoDestreza(f, azar = Math.random) {
  const dado = tirarDado(20, azar);
  const valor = dado * destrezaEfectiva(f);
  const fila = REGLAS.destreza.find((d) => valor < d.hasta);
  return { dado, valor, ...fila };
}

export function golpe(atacante, defensor, { creatividad = 3, elemento = null, objetos = 0, extra = 0, defendiendo = false } = {}, azar = Math.random) {
  if (elemento) {
    if (!REGLAS.elementos.includes(elemento)) throw new Error('Elemento desconocido.');
    if (!atacante.enemigo && !puedeUsar(atacante, elemento)) throw new Error(`No controlas ${elemento}: haz un pacto con su dios.`);
    if (!atacante.enemigo && (atacante.mana ?? 0) < REGLAS.costoMagia) throw new Error(`No te alcanza el maná (cuesta ${REGLAS.costoMagia}).`);
  }
  const excedidas = atacante.enemigo ? 0 : Math.max(0, objetos - REGLAS.objetosPorTurno) + Math.max(0, extra);
  const destreza = excedidas ? chequeoDestreza(atacante, azar) : null;
  if (elemento && !atacante.enemigo) {
    atacante.mana -= REGLAS.costoMagia;
    // usar palomium corrompe aunque falles
    if (deRaza(atacante.raza).usaPalomium) atacante.corrupcion = (atacante.corrupcion || 0) + 1;
  }
  const r = { excedidas, destreza, acierta: false, critico: false, dano: 0, autodano: 0, creatividad, multiplicadores: {} };
  if (destreza && destreza.mult === 0) {
    if (destreza.res === 'desastre') { r.autodano = tirarDado(6, azar); cambiarVida(atacante, -r.autodano); }
    return r;
  }
  const A = atacante.atributos, D = defensor.atributos;
  const dado = tirarDado(20, azar);
  r.dado = dado;
  r.critico = dado === 20;
  const cd = 10 + Math.floor((D.resistencia || 0) / 2) + (defendiendo ? 5 : 0);
  r.cd = cd;
  r.total = dado + Math.floor(destrezaEfectiva(atacante) / 2);
  r.acierta = r.critico || (dado !== 1 && r.total >= cd);
  if (!r.acierta) return r;
  const k = dado / 20;
  const m = r.multiplicadores;
  m.creatividad = REGLAS.creatividad[creatividad] ?? 1;
  m.suerte = 1 + REGLAS.suertePorPunto * (A.suerte || 0) * k;
  m.fuerza = 1 + REGLAS.fuerzaPorPunto * (A.fuerza || 0) * k;
  if (elemento && !atacante.enemigo) {
    const e = atacante.elementos.find((x) => x.nombre === elemento);
    m.elemento = 1 + (e ? e.afinidad : 0) / 100;
  }
  if (deRaza(atacante.raza).dano) m.raza = deRaza(atacante.raza).dano;
  if (destreza) m.destreza = destreza.mult;
  if (!atacante.enemigo && atacante.clase) {
    const g = poderDeGrado(atacante.clase.rango, atacante.piso ?? 1);
    if (g.mult !== 1) m.grado = g.mult;
    if (g.reducida) r.formaReducida = true;
  }
  if (r.critico) m.critico = 2;
  const res = 1 + REGLAS.resistenciaPorPunto * (D.resistencia || 0) * (defendiendo ? 2 : 1);
  const arma = !atacante.enemigo && atacante.equipo?.arma ? atacante.inventario.find((o) => o.nombre === atacante.equipo.arma) : null;
  const armadura = !defensor.enemigo && defensor.equipo?.armadura ? defensor.inventario.find((o) => o.nombre === defensor.equipo.armadura) : null;
  const base = tirarDado(6, azar) + (arma ? REGLAS.danoArma : 0);
  r.dano = Math.max(1, Math.round(base * Object.values(m).reduce((a, b) => a * b, 1) / res * (armadura ? 1 - REGLAS.armaduraReduce : 1)));
  r.rotos = [];
  for (const [o, dueno, slot] of [[arma, atacante, 'arma'], [armadura, defensor, 'armadura']]) {
    if (!o) continue;
    o.dur = (o.dur ?? REGLAS.durabilidad) - REGLAS.desgastePorGolpe;
    if (o.dur <= 0) { r.rotos.push(`${dueno.nombre}: ${o.nombre}`); dueno.inventario = dueno.inventario.filter((x) => x !== o); dueno.equipo[slot] = null; }
  }
  r.vida = cambiarVida(defensor, -r.dano);
  // la afinidad sube al usar el elemento, más con creatividad
  if (elemento && !atacante.enemigo) {
    let e = atacante.elementos.find((x) => x.nombre === elemento);
    if (!e && deRaza(atacante.raza).usaPalomium) { e = { nombre: elemento, afinidad: 0, dios: null, condicion: '' }; atacante.elementos.push(e); }
    if (e) e.afinidad = Math.min(100, e.afinidad + 1 + Math.max(0, creatividad - 3));
  }
  return r;
}

export function textoGolpe(a, d, r, ver = V.veNumeros(a)) {
  if (!ver) return textoGolpeVago(a, d, r);
  const partes = [];
  if (r.destreza) partes.push(`Hace ${r.excedidas} acciones de más: destreza d20 (${r.destreza.dado}) × ${destrezaEfectiva(a)} = ${r.destreza.valor} → ${r.destreza.res}.`);
  if (r.autodano) return `${partes.join(' ')} **${a.nombre}** se tropieza y se lastima: ${r.autodano} de daño.`;
  if (r.destreza && r.destreza.mult === 0) return `${partes.join(' ')} **${a.nombre}** no logra hacer el ataque.`;
  if (!r.acierta) return `${partes.join(' ')} **${a.nombre}** ataca a **${d.nombre}**: d20 (${r.dado}) = ${r.total} contra ${r.cd} → falla.`.trim();
  const mult = Object.entries(r.multiplicadores).map(([k, v]) => `${k} ×${Math.round(v * 100) / 100}`).join(', ');
  const rotos = r.rotos?.length ? ` 💥 Se rompe: ${r.rotos.join(', ')}.` : '';
  return `${partes.join(' ')} **${a.nombre}** ataca a **${d.nombre}**: d20 (${r.dado}) = ${r.total} contra ${r.cd} → ${r.critico ? '¡CRÍTICO! ' : ''}**${r.dano}** de daño (${mult}). Queda en ${r.vida.despues}/${r.vida.max}${r.vida.caido ? ' — ¡cae!' : ''}${rotos}`.trim();
}

function textoGolpeVago(a, d, r) {
  const partes = [];
  if (r.destreza) partes.push({ desastre: 'Intenta hacer demasiado y le sale un desastre.', falla: 'Intenta hacer demasiado y no le sale.', 'a medias': 'Intenta hacer de más y le sale a medias.', perfecto: 'Hace de más y le sale perfecto.' }[r.destreza.res] || '');
  if (r.autodano) return `${partes.join(' ')} **${a.nombre}** se tropieza y se lastima.`.trim();
  if (r.destreza && r.destreza.mult === 0) return `${partes.join(' ')} **${a.nombre}** no logra hacer el ataque.`.trim();
  if (!r.acierta) return `${partes.join(' ')} **${a.nombre}** ataca a **${d.nombre}**... y falla.`.trim();
  const rotos = r.rotos?.length ? ` 💥 Se rompe: ${r.rotos.join(', ')}.` : '';
  const estado = d.enemigo ? `**${d.nombre}** ${V.comoSeVe(r.vida.despues, r.vida.max)}` : `A **${d.nombre}** ${V.cuantoQueda(r.vida.despues, r.vida.max)}`;
  return `${partes.join(' ')} **${a.nombre}** le da a **${d.nombre}**${r.critico ? ' de lleno: ¡golpe perfecto!' : '.'} ${V.cuantoDano(r.dano, r.vida.max).replace(/^h/, 'H')}. ${estado}${r.vida.caido && !d.enemigo ? ' — ¡cae!' : '.'}${rotos}`.trim();
}

// Botín: cada jugador toma UN objeto (o el orbe) por enemigo, diciéndolo. Lo demás desaparece.
// Los materiales (partes del enemigo) se los lleva TODOS cada quien; los objetos, uno.
export function crearBotin(e, objetos, jugadores, materiales = []) {
  const T = REGLAS.enemigos[e.tipo] || REGLAS.enemigos.basico;
  return { enemigo: e.nombre, objetos: [...objetos], materiales: [...materiales], orbes: T.orbes === 'por jugador' ? jugadores : 1, tomaron: [], materialesDe: [] };
}

export function tomarMateriales(b, id, f) {
  if (!b.materiales?.length) throw new Error(`${b.enemigo} no soltó materiales.`);
  if (b.materialesDe.includes(id)) throw new Error(`Ya tomaste los materiales de ${b.enemigo}.`);
  for (const m of b.materiales) agregarObjeto(f, m);
  b.materialesDe.push(id);
  return b.materiales;
}

export function tomarBotin(b, id, f, objeto) {
  if (b.tomaron.includes(id)) throw new Error(`Ya tomaste algo de ${b.enemigo}.`);
  const n = limpio(objeto, 40).toLowerCase();
  let nombre;
  if (n.startsWith('orbe')) {
    if (b.orbes < 1) throw new Error('Ya no queda orbe.');
    nombre = `Orbe de habilidad (${b.enemigo})`;
    agregarObjeto(f, nombre);
    b.orbes -= 1;
  } else {
    const k = b.objetos.findIndex((o) => o.toLowerCase() === n);
    if (k < 0) throw new Error(`${b.enemigo} no soltó eso.`);
    nombre = b.objetos[k];
    agregarObjeto(f, nombre);
    b.objetos.splice(k, 1);
  }
  b.tomaron.push(id);
  return nombre;
}

// ── Zombificación ─────────────────────────────────────────────────────────
// Mordida: 3 turnos para salir del combate. En el siguiente combate, 2; luego 1.
export function morderZombi(f) {
  f.zombi = { turnos: 3, combates: 1, convertido: false };
}
export function zombiEntraACombate(f) {
  if (!f.zombi || f.zombi.convertido) return;
  f.zombi.combates += 1;
  f.zombi.turnos = Math.max(1, 4 - f.zombi.combates);
}
export function zombiPasaTurno(f) {
  if (!f.zombi || f.zombi.convertido) return false;
  f.zombi.turnos -= 1;
  if (f.zombi.turnos <= 0) { f.zombi.convertido = true; return true; }
  return false;
}

// ── Muerte, hospital y deudas ─────────────────────────────────────────────
export function hospitales(pueblos) {
  return [...REGLAS.pisosMercado, ...pueblos.filter((p) => nivelPueblo(p.puntos) >= REGLAS.nivelHospital).map((p) => p.piso)];
}

export function morir(f, pueblos = [], azar = Math.random, ahora = Date.now()) {
  normalizar(f);
  // pierde el 35 % de sus objetos al azar; con carcaj no pierde las flechas
  const conCarcaj = f.inventario.some((o) => /carcaj/i.test(o.nombre));
  const candidatos = f.inventario.filter((o) => !(conCarcaj && /^flecha/i.test(o.nombre)));
  const n = Math.round(candidatos.length * REGLAS.pierdeObjetos);
  const perdidos = [];
  for (let k = 0; k < n; k++) {
    const o = candidatos.splice(Math.floor(azar() * candidatos.length), 1)[0];
    perdidos.push(o.nombre);
    f.inventario = f.inventario.filter((x) => x !== o);
  }
  f.xp = Math.floor(f.xp * (1 - REGLAS.pierdeXp));
  for (const e of f.elementos) e.afinidad = Math.floor(e.afinidad * (1 - REGLAS.pierdeAfinidad));
  f.zombi = null;
  const abajo = hospitales(pueblos).filter((p) => p < f.piso);
  if (!abajo.length) {
    f.muerto = true;
    f.vida = 0;
    return { definitiva: true, perdidos };
  }
  f.piso = Math.max(...abajo);
  const costo = REGLAS.hospitalPorNivel * nivelDe(f.xp);
  const paga = Math.min(f.monedas, costo);
  f.monedas -= paga;
  if (costo > paga) {
    if (!f.deuda) { f.deudaDesde = ahora; f.deudaCastigos = 0; }
    f.deuda += costo - paga;
  }
  f.vida = Math.max(1, Math.floor(vidaMaxima(f) / 2));
  f.mana = manaMaximo(f);
  return { definitiva: false, perdidos, piso: f.piso, costo, deuda: f.deuda };
}

// Si tardas en pagar, baja tu fama; con mala fama ponen precio por tu cabeza.
export function revisarDeuda(f, ahora = Date.now()) {
  if (!f.deuda || f.deudaDesde == null) return { castigos: 0, seBusca: false };
  const pasado = ahora - f.deudaDesde - REGLAS.plazoDeudaDias * DIA;
  if (pasado < 0) return { castigos: 0, seBusca: false };
  const semanas = 1 + Math.floor(pasado / (7 * DIA));
  const nuevas = semanas - (f.deudaCastigos || 0);
  if (nuevas > 0) {
    f.deudaCastigos = semanas;
    hazana(f, `no le pagó al hospital (${f.deuda} monedas)`, REGLAS.famaPorSemanaDeuda * nuevas);
  }
  const seBusca = f.fama <= -REGLAS.famaParaOpinion;
  if (seBusca) ponerTitulo(f, 'se busca');
  return { castigos: Math.max(0, nuevas), seBusca };
}

export function pagarDeuda(f, cantidad) {
  if (!f.deuda) throw new Error('No debes nada.');
  const c = Math.min(f.deuda, Math.max(1, Math.trunc(cantidad)), f.monedas);
  if (c < 1) throw new Error('No tienes monedas.');
  f.monedas -= c;
  f.deuda -= c;
  if (!f.deuda) { f.deudaDesde = null; f.deudaCastigos = 0; f.titulos = f.titulos.filter((t) => t !== 'se busca'); }
  return c;
}

// ── Escaleras y encuentros especiales ─────────────────────────────────────
// Piso 7 (bosque): si hiciste una masacre, al acercarte a las escaleras se oye
// un aullido. 1 de 10 lobos blancos, 1 de 100 oscuros, 1 de 1000 de lava.
export const ESPECIALES = {
  7: {
    aviso: 'Se escucha un aullido a lo lejos...',
    tabla: [
      { prob: 0.001, nombre: 'Manada de lobos de lava', descripcion: 'sangre de lava y garras de magma: cortan, queman y hacen sangrar' },
      { prob: 0.01, nombre: 'Manada de lobos oscuros', descripcion: 'tres veces más grandes, mordida venenosa y siempre sangrado' },
      { prob: 0.1, nombre: 'Manada de lobos blancos', descripcion: 'son 4 y cuentan como 1: se reparten para atacar e inmovilizar' },
    ],
  },
};

export function encuentroEspecial(f, azar = Math.random) {
  const E = ESPECIALES[f.piso];
  if (!E || !f.masacres.includes(f.piso)) return null;
  const x = azar();
  const t = E.tabla.find((e) => x < e.prob);
  return t ? { aviso: E.aviso, ...t } : null;
}

export function buscarEscaleras(f, azar = Math.random) {
  if (f.piso >= REGLAS.pisos) return { tope: true };
  const tipo = tipoPiso(f.piso).tipo;
  if (['jefe', 'puzzle', 'exterminio'].includes(tipo) && !f.jefes.includes(f.piso)) return { bloqueado: tipo, jefe: tipo === 'jefe' };
  if (f.clase?.mejora && f.piso >= f.clase.mejora.limite) return { mejoraPendiente: true };
  const puerta = puertaFija(f);
  if (puerta) return { puerta };
  const fijo = ['tutorial', 'slimes', 'desierto', 'cueva', 'esqueletos'].includes(tipo);
  const r = fijo ? { exito: true, dado: 20, bono: 0, total: 20, cd: 0 } : prueba(f, 'suerte', 'normal', azar);
  if (!r.exito) return { encontro: false, prueba: r };
  const especial = encuentroEspecial(f, azar);
  if (especial) return { encontro: true, especial, prueba: r };
  const desdeJefe = esPisoJefe(f.piso);
  f.piso += 1;
  const t = tipoPiso(f.piso);
  return { encontro: true, piso: f.piso, tipo: t, mercado: t.tipo === 'mercado', jefeAdelante: t.tipo === 'jefe', pisoCero: desdeJefe, prueba: r };
}

// Lo que pide cada piso de Carlos para dejarte bajar.
export function puertaFija(f) {
  if (f.piso === 1 && !f.tutorial) return 'tutorial';
  if (f.piso === 2 && f.simbiosis < 1) return 'simbiosis';
  if (f.piso === 3 && !f.jefes.includes(3)) return 'pez';
  if (f.piso === 4 && f.cueva < CAMINO_CUEVA.length) return 'cueva';
  if (f.piso === 11 && f.esqueletos < META_ESQUELETOS) return 'esqueletos';
  return null;
}

// ── Tienda ────────────────────────────────────────────────────────────────
export function comprar(ficha, tienda, objeto, cantidad = 1, vendedor = 'humano') {
  const n = limpio(objeto, 40).toLowerCase();
  const art = tienda.find((a) => a.nombre.toLowerCase() === n);
  if (!art) throw new Error('Eso no se vende aquí.');
  const c = Math.max(1, Math.trunc(cantidad));
  const costo = precioPara(art.precio, ficha, vendedor) * c;
  if (ficha.monedas < costo) throw new Error(`Cuesta ${costo} y tienes ${ficha.monedas}.`);
  agregarObjeto(ficha, art.nombre, c);
  ficha.monedas -= costo;
  return { costo, nombre: art.nombre };
}

export function ponerEnTienda(tienda, objeto, precio) {
  const n = limpio(objeto, 40);
  if (!n) throw new Error('¿Qué objeto?');
  const p = Math.max(0, Math.trunc(precio));
  const hay = tienda.find((a) => a.nombre.toLowerCase() === n.toLowerCase());
  if (hay) hay.precio = p;
  else {
    if (tienda.length >= 25) throw new Error('La tienda está llena (25).');
    tienda.push({ nombre: n, precio: p });
  }
  return tienda;
}

// ── Pueblos ───────────────────────────────────────────────────────────────
// Fogata → tu pueblo. Uno grande por piso. Crece con materiales, misiones y
// solo con el tiempo. Tú no eres el alcalde (eres aventurero), pero puedes
// ser el mayor socio. En lo más grande abre el coliseo.
export function nivelPueblo(puntos) {
  let k = 0;
  REGLAS.nivelesPueblo.forEach((n, i) => { if (puntos >= n.puntos) k = i; });
  return k;
}

export function normalizarPueblo(p, ahora = Date.now()) {
  p.alcalde ??= null; p.aportes ??= {}; p.reputacion ??= {}; p.guerras ??= [];
  p.actualizado ??= ahora;
  return p;
}

export function fundarPueblo(pueblos, nombre, fundador, piso, ahora = Date.now()) {
  const n = limpio(nombre, 30);
  if (!n) throw new Error('¿Cómo se llama tu pueblo?');
  if (esMercado(piso)) throw new Error(`El piso ${piso} es un mercado: ahí no se puede construir.`);
  const vecinos = pueblos.filter((p) => p.piso === piso);
  if (vecinos.length >= REGLAS.maxPueblosPorPiso) throw new Error(`En el piso ${piso} ya no cabe otro pueblo.`);
  if (pueblos.some((p) => p.nombre.toLowerCase() === n.toLowerCase())) throw new Error('Ya hay un pueblo con ese nombre.');
  const p = normalizarPueblo({ nombre: n, fundador, piso, puntos: 0, habitantes: [fundador], materiales: {} }, ahora);
  // dos pueblos en el mismo piso: tarde o temprano hay guerra
  for (const v of vecinos) { normalizarPueblo(v, ahora); v.guerras.push(p.nombre); p.guerras.push(v.nombre); }
  pueblos.push(p);
  return p;
}

export function crecerSolo(p, ahora = Date.now()) {
  normalizarPueblo(p, ahora);
  const dias = Math.floor((ahora - p.actualizado) / DIA);
  if (dias < 1) return 0;
  p.actualizado += dias * DIA;
  if (!p.alcalde) return 0;
  const gano = dias * REGLAS.crecimientoDiario[nivelPueblo(p.puntos)];
  p.puntos += gano;
  return gano;
}

export function sumarPuntos(p, puntos, id = null) {
  const antes = nivelPueblo(p.puntos);
  p.puntos += puntos;
  if (id) p.reputacion[id] = Math.min(1000, (p.reputacion[id] || 0) + puntos);
  const despues = nivelPueblo(p.puntos);
  return { subio: despues > antes, nivel: despues, gremio: antes < REGLAS.nivelGremio && despues >= REGLAS.nivelGremio, coliseo: antes < REGLAS.nivelColiseo && despues >= REGLAS.nivelColiseo };
}

export function aportar(pueblo, ficha, material, cantidad, id = null) {
  normalizarPueblo(pueblo);
  quitarObjeto(ficha, material, cantidad);
  const m = limpio(material, 40).toLowerCase();
  pueblo.materiales[m] = (pueblo.materiales[m] || 0) + cantidad;
  if (id) pueblo.aportes[id] = (pueblo.aportes[id] || 0) + cantidad;
  return sumarPuntos(pueblo, cantidad * REGLAS.puntosPorMaterial, id);
}

export function mayorSocio(p) {
  const e = Object.entries(p.aportes || {}).sort((a, b) => b[1] - a[1]);
  return e.length ? e[0][0] : null;
}

export function textoPueblo(p, nombres = {}) {
  normalizarPueblo(p);
  const k = nivelPueblo(p.puntos);
  const sig = REGLAS.nivelesPueblo[k + 1];
  const mats = Object.entries(p.materiales).map(([m, c]) => `${m} ×${c}`).join(', ') || 'nada aún';
  const eds = Object.entries(REGLAS.edificios).filter(([n]) => k >= Number(n)).map(([, e]) => e).join(', ') || 'sólo tiendas de campaña';
  const socio = mayorSocio(p);
  return [
    `**${p.nombre}** — ${REGLAS.nivelesPueblo[k].nombre} del piso ${p.piso} (${p.puntos} puntos${sig ? `, ${sig.nombre} a los ${sig.puntos}` : ''})`,
    `Alcalde: ${p.alcalde || 'nadie todavía (sin alcalde no crece solo)'}${socio ? ` · Mayor socio: ${nombres[socio] || `<@${socio}>`}` : ''}`,
    `Habitantes: ${p.habitantes.length} · Edificios: ${eds}`,
    p.guerras.length ? `⚔️ En guerra con: ${p.guerras.join(', ')}` : '',
    `Materiales: ${mats}`,
  ].filter(Boolean).join('\n');
}

// ── Tipos de piso ─────────────────────────────────────────────────────────
// Fijos por número de piso: todos ven la misma torre.
const azarDePiso = (piso, sal) => { const x = Math.sin(piso * 12.9898 + sal * 78.233) * 43758.5453; return x - Math.floor(x); };
const RAZAS_NPC = () => Object.keys(RAZAS).filter((r) => r !== 'darkita');
// Del 1 al 11 son los pisos de Carlos; el 99 es el del jefe especial.
const FIJOS_TIPO = { 1: 'tutorial', 2: 'slimes', 3: 'desierto', 4: 'cueva', 6: 'normal', 7: 'normal', 8: 'normal', 9: 'normal', 11: 'esqueletos', 99: 'jefe' };
export function tipoPiso(piso) {
  if (FIJOS_TIPO[piso]) return { tipo: FIJOS_TIPO[piso], pueblo: null };
  if (esMercado(piso)) return { tipo: 'mercado', pueblo: null };
  if (esPisoJefe(piso)) return { tipo: 'jefe', pueblo: null };
  if (piso > 1 && azarDePiso(piso, 1) < REGLAS.probPuzzle) return { tipo: 'puzzle', pueblo: null };
  if (piso > 1 && azarDePiso(piso, 2) < REGLAS.probExterminio) return { tipo: 'exterminio', pueblo: null };
  const x = azarDePiso(piso, 3);
  let acum = 0;
  for (const t of REGLAS.pueblosNpc) {
    acum += t.prob;
    if (x < acum) {
      const rs = RAZAS_NPC();
      const mixta = azarDePiso(piso, 4) < 0.5;
      const razas = mixta ? [0, 5, 6].map((k) => rs[Math.floor(azarDePiso(piso, k + 10) * rs.length)]) : [rs[Math.floor(azarDePiso(piso, 9) * rs.length)]];
      return { tipo: 'normal', pueblo: { ...t, razas: [...new Set(razas)] } };
    }
  }
  return { tipo: 'normal', pueblo: null };
}

const NOMBRES_PUEBLO = ['Bruma', 'Ceniza', 'Roble', 'Faro', 'Ancla', 'Espiga', 'Cuervo', 'Hondo', 'Alba', 'Vado', 'Musgo', 'Sal'];
export function puebloNpc(piso, ahora = Date.now()) {
  const t = tipoPiso(piso).pueblo;
  if (!t || t.puntos < 0) return null;
  const nombre = `${NOMBRES_PUEBLO[Math.floor(azarDePiso(piso, 20) * NOMBRES_PUEBLO.length)]} del ${piso}`;
  return normalizarPueblo({ nombre, fundador: 'npc', piso, puntos: t.puntos, habitantes: [], materiales: {}, razas: t.razas, alcalde: 'un NPC' }, ahora);
}

// ── Estilo de juego (para ofrecer clases) ─────────────────────────────────
export function anotarEstilo(f, clave, n = 1) {
  f.estilo ??= {};
  f.estilo[clave] = (f.estilo[clave] || 0) + n;
}

// ── Equipo y modificadores ────────────────────────────────────────────────
export function equipar(f, objeto) {
  const n = limpio(objeto, 40).toLowerCase();
  const o = f.inventario.find((x) => x.nombre.toLowerCase() === n);
  if (!o) throw new Error('No tienes eso.');
  if (!esEquipo(o.nombre)) throw new Error(`${o.nombre} no es arma ni armadura.`);
  const slot = esArmadura(o.nombre) ? 'armadura' : 'arma';
  f.equipo[slot] = o.nombre;
  return slot;
}

export function modificar(f, objeto, mod) {
  const n = limpio(objeto, 40).toLowerCase();
  const o = f.inventario.find((x) => x.nombre.toLowerCase() === n);
  if (!o) throw new Error('No tienes eso.');
  const m = limpio(mod, 40);
  if (!m) throw new Error('¿Qué modificador?');
  if (f.monedas < REGLAS.costoModificador) throw new Error(`Cambiar un modificador cuesta ${REGLAS.costoModificador}.`);
  f.monedas -= REGLAS.costoModificador;
  o.mods = [...(o.mods || []), m].slice(-3);
  return o;
}

export function textoInventario(f, ver = V.veNumeros(f)) {
  normalizar(f);
  const lineas = f.inventario.map((o) => {
    const eq = Object.entries(f.equipo || {}).find(([, v]) => v === o.nombre);
    const dur = o.dur == null ? '' : ver ? ` — durabilidad ${o.dur}/${REGLAS.durabilidad}` : ` — ${V.comoVaDurabilidad(o.dur, REGLAS.durabilidad)}`;
    return `· ${o.nombre}${o.cantidad > 1 ? ` ×${o.cantidad}` : ''}${dur}${o.mods?.length ? ` [${o.mods.join(', ')}]` : ''}${eq ? ` (equipado: ${eq[0]})` : ''}`;
  });
  const estado = ver ? `vida ${f.vida}/${vidaMaxima(f)} · maná ${f.mana}/${manaMaximo(f)}` : `${V.teQueda(f.vida, vidaMaxima(f))} · ${V.teQueda(f.mana, manaMaximo(f), 'maná')}`;
  return [
    `📦 **Inventario de ${f.nombre}** — ${estado} · monedas ${f.monedas}${f.deuda ? ` · debe ${f.deuda}` : ''} · piso ${f.piso}`,
    f.clase ? `Clase: ${claseTexto(f)}` : '',
    ver ? `Mochila ${f.inventario.length}/${espacio(f)}` : `Mochila: ${f.inventario.length >= espacio(f) ? 'llena' : f.inventario.length >= espacio(f) * 0.7 ? 'casi llena' : 'con espacio'}`,
    ...(lineas.length ? lineas : ['· vacía']),
    f.aliados.length ? `Aliados: ${f.aliados.map((a) => `${a.nombre} (piso ${a.piso})`).join(', ')}` : '',
  ].filter(Boolean).join('\n');
}

// ── Amistad con enemigos ──────────────────────────────────────────────────
// Si le caes bien, te da un objeto suyo. Si queda en deuda moral contigo
// (crítico, o le salvaste algo), se transforma en un objeto para ayudarte; a
// veces es un huevo de mascota. Y queda de aliado en su piso.
export function hablar(f, e, creatividad = 3, azar = Math.random) {
  const cd = REGLAS.amistad[e.tipo] ?? REGLAS.amistad.basico;
  const dado = tirarDado(20, azar);
  const total = dado + Math.floor((f.atributos.suerte || 0) / 2) + (creatividad - 3) * 2;
  const deuda = dado === 20 || total >= cd + 8;
  const exito = deuda || (dado !== 1 && total >= cd);
  return { dado, total, cd, exito, deuda };
}

export function hacerAliado(f, e, deuda, regalo) {
  f.aliados.push({ nombre: e.nombre, piso: e.piso, deuda });
  f.aliados = f.aliados.slice(-20);
  if (regalo) agregarObjeto(f, regalo);
}

// ── Clases ────────────────────────────────────────────────────────────────
export const claseTexto = (f) => {
  const c = f.clase && buscarClasePorId(f.clase.id);
  if (!c) return 'sin clase';
  const n = nivelGrado(f.clase.rango);
  const reducida = n > 0 && (f.piso ?? 1) < PISO_PLENO[n] ? ` (en este piso sólo baja su forma reducida; poder completo desde el piso ${PISO_PLENO[n]})` : '';
  return `${nombreClase(c, f.clase.rango)} — grado ${gradoDe(f.clase.rango)}${reducida}`;
};

// Al vencer a un jefe: la primera vez se ofrecen clases; luego la mejora es
// obligatoria en ese piso o en los siguientes 10.
export function jefeVencido(f, piso) {
  if (!f.jefes.includes(piso)) { f.jefes.push(piso); f.peso = (f.peso || 0) + (esPisoJefe(piso) ? 5 * piso : piso); }
  if (!esPisoJefe(piso)) return {};
  const items = [];
  const pergamino = `Encargo de jefe (piso ${piso})`;
  if (!f.encargos[piso]) { f.encargos[piso] = 'pendiente'; try { agregarObjeto(f, pergamino); items.push(pergamino); } catch { /* mochila llena */ } }
  if (!f.clase) { f.pisoCero = true; return { ofrecer: true, items }; }
  if (!f.clase.mejora && piso > (f.clase.desde || 0)) f.clase.mejora = { desde: piso, limite: piso + REGLAS.cadaJefe };
  return { mejora: !!f.clase.mejora, items };
}

export function elegirClase(f, id) {
  const c = buscarClasePorId(id);
  if (!c) throw new Error('Esa clase no existe.');
  if (f.clase) throw new Error('Ya tienes clase: se mejora, no se cambia.');
  f.clase = { id: c.id, rango: 1, desde: f.jefes.filter(esPisoJefe).reduce((a, b) => Math.max(a, b), 0), mejora: null };
  f.pisoCero = false;
  return { clase: c, regalo: regalarArma(f, c) };
}

function regalarArma(f, c) {
  const tiene = f.inventario.some((o) => c.armas.some((a) => sinAcentos(o.nombre).includes(a)));
  if (tiene) return null;
  try { agregarObjeto(f, c.regalo); } catch { f.inventario.push({ nombre: c.regalo, cantidad: 1, dur: REGLAS.durabilidad, mods: [] }); }
  return c.regalo;
}

// Cuánto pesa la historia de alguien (lo acumulado, aunque la lista de hazañas se recorte)
export const pesoHistoria = (f) => f.peso || 0;

export function mejorarClase(f) {
  const c = buscarClasePorId(f.clase?.id);
  if (!c) throw new Error('No tienes clase.');
  const necesita = PESO_PARA[f.clase.rango + 1];
  if (necesita && pesoHistoria(f) < necesita) {
    // la mejora se cumple, pero el grado no se cruza: sigue como veterano
    f.clase.desde = f.clase.mejora?.desde ?? f.clase.desde;
    f.clase.mejora = null;
    return { clase: c, rango: f.clase.rango, capitulo: null, regalo: null, estancado: true, falta: necesita - pesoHistoria(f) };
  }
  const capitulo = c.historia[Math.min(f.clase.rango - 1, c.historia.length - 1)];
  if (f.clase.rango < RANGO_MAX) f.clase.rango += 1;
  f.clase.desde = f.clase.mejora?.desde ?? f.clase.desde;
  f.clase.mejora = null;
  return { clase: c, rango: f.clase.rango, capitulo, regalo: regalarArma(f, c) };
}

// El reflejo: tu mismo equipo y habilidades, pero sabe usarlos y es más creativo.
export function espejo(f) {
  const atributos = Object.fromEntries(REGLAS.atributos.map((x) => [x, Math.round((f.atributos[x] || 0) * 1.3)]));
  const vidaMax = vidaMaxima(f) * 2;
  return { nombre: `Reflejo de ${f.nombre}`, raza: f.raza, tipo: 'espejo', piso: f.piso, atributos, vidaMax, vida: vidaMax, mana: 0, xp: f.xp, enemigo: true, inventario: [], creatividad: 5, espejoDe: f.nombre };
}

// Encargos de jefe: se cumplen (lo marca el narrador) y se canjean en el Gremio.
export function canjearEncargos(f) {
  let monedas = 0, xp = 0;
  const canjeados = [];
  for (const [piso, estado] of Object.entries(f.encargos)) {
    const nombre = `Encargo de jefe (piso ${piso})`;
    if (estado !== 'cumplido' || !f.inventario.some((o) => o.nombre === nombre)) continue;
    quitarObjeto(f, nombre);
    f.encargos[piso] = 'canjeado';
    monedas += REGLAS.recompensaEncargo * Number(piso) / 10;
    xp += 10 * Number(piso);
    canjeados.push(Number(piso));
  }
  if (!canjeados.length) throw new Error('No tienes encargos cumplidos para canjear.');
  f.monedas += monedas;
  darXp(f, xp);
  return { canjeados, monedas, xp };
}
