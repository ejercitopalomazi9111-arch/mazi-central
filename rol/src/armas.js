// ── Armas infinitas (reglas del día 4) ────────────────────────────────────
// Cualquier cosa que sirva de arma: reales, de ficción e improvisadas, desde un
// sartén hasta el Destructor de Planetas Universales. Se generan solas y con
// semilla: «la sartén 4521» siempre es la misma. Cada tipo tiene más de 5000.
import { semilla, uno, mayus, sinAcentos, hash } from './semilla.js';
import { historiaObjeto } from './historias.js';

// grupo: cómo pega. ligera, pesada, asta, distancia, fuego (de pólvora o
// energía), magia, improvisada, escudo, absurda.
const G = {
  ligera: ['daga', 'cuchillo', 'estilete', 'navaja', 'kunai', 'tantō', 'sai', 'cuchillo arrojadizo', 'garra de combate', 'puño americano', 'tonfa', 'abanico de guerra', 'estoque', 'florete', 'sable', 'cimitarra', 'katana', 'wakizashi', 'machete', 'kukri', 'espada corta', 'espada', 'espada larga', 'espada bastarda', 'rapier', 'jian', 'dao', 'khopesh', 'gladius', 'falcata', 'kris', 'karambit', 'shuriken', 'chakram', 'látigo', 'látigo de cadenas', 'nunchaku', 'kusarigama', 'cuerda de estrangular', 'aguja envenenada', 'guantelete', 'vendas de pelea'],
  pesada: ['hacha', 'hacha de guerra', 'hacha doble', 'mandoble', 'claymore', 'zweihänder', 'espada colosal', 'martillo', 'martillo de guerra', 'mazo', 'maza', 'maza de púas', 'lucero del alba', 'mangual', 'garrote', 'tetsubō', 'clava', 'pico', 'pala de guerra', 'ancla', 'yunque con cadena', 'rueda de molino', 'espada de carnicero', 'hacha de verdugo', 'pilar de piedra'],
  asta: ['lanza', 'pica', 'alabarda', 'guja', 'naginata', 'tridente', 'guadaña', 'bastón', 'bō', 'vara de combate', 'partesana', 'bisarma', 'lanza de caballería', 'jabalina', 'arpón', 'hoz de guerra', 'bardiche', 'yari', 'qiang', 'horca de granjero'],
  distancia: ['arco corto', 'arco largo', 'arco compuesto', 'ballesta', 'ballesta de repetición', 'honda', 'cerbatana', 'boomerang', 'atlatl', 'bolas', 'red', 'tirachinas', 'arco de hueso', 'lanzadardos', 'catapulta de mano', 'piedras afiladas'],
  fuego: ['pistola', 'revólver', 'escopeta', 'escopeta recortada', 'rifle', 'rifle de francotirador', 'mosquete', 'arcabuz', 'trabuco', 'ametralladora', 'subfusil', 'lanzagranadas', 'lanzacohetes', 'bazuca', 'lanzallamas', 'cañón de mano', 'granada', 'dinamita', 'mina', 'cóctel incendiario', 'rifle de plasma', 'pistola láser', 'sable de energía', 'cañón de riel', 'rayo congelante', 'pistola de clavos', 'cañón de vapor', 'arma de agujero negro', 'pistola de burbujas ácidas', 'espada sierra'],
  magia: ['báculo', 'varita', 'grimorio', 'orbe', 'cetro', 'talismán', 'amuleto', 'libro de hechizos', 'cristal de palomium', 'campana ritual', 'tambor chamánico', 'baraja de tarot', 'espejo maldito', 'pluma que escribe destinos', 'cáliz', 'rosario', 'máscara ritual', 'flauta encantada', 'laúd', 'arpa', 'violín', 'tótem', 'muñeco vudú', 'reloj de arena', 'linterna de almas', 'ojo de cristal', 'corona', 'anillo', 'brazalete rúnico', 'pergamino de invocación'],
  improvisada: ['sartén', 'olla', 'cucharón', 'rodillo de cocina', 'tenedor gigante', 'silla', 'mesa plegable', 'escoba', 'trapeador', 'paraguas', 'bate', 'palo', 'tubo de metal', 'llave inglesa', 'martillo de carpintero', 'destornillador', 'motosierra', 'taladro', 'pala', 'rastrillo', 'machete de jardinero', 'botella rota', 'ladrillo', 'piedra', 'guitarra', 'teclado', 'zapato', 'cinturón', 'cadena de bicicleta', 'tapa de basurero', 'extintor', 'llanta', 'señal de tráfico', 'remo', 'caña de pescar', 'pescado congelado', 'baguette dura', 'libro gordo', 'almohada', 'peluche', 'regla', 'compás', 'lápiz afilado', 'bolsa de monedas', 'cacerola', 'plancha', 'secadora de pelo', 'manguera', 'tabla de surf', 'muleta'],
  escudo: ['escudo', 'escudo redondo', 'escudo torre', 'rodela', 'pavés', 'broquel', 'escudo de púas', 'escudo espejo', 'puerta arrancada', 'tapa de barril'],
  absurda: ['látigo-martillo', 'espada-escopeta', 'hacha-guitarra', 'lanza-paraguas', 'martillo-cohete', 'guadaña-motosierra', 'arco-ballesta-cañón', 'sartén-escudo', 'yoyo de guerra', 'trompo asesino', 'ancla voladora', 'espada que es un dragón dormido', 'pez espada vivo', 'lanza hecha de rayos', 'cuchara del fin del mundo', 'puño de gólem', 'cadena de mil eslabones', 'bumerán que no regresa', 'martillo de 35 cabezas', 'tostadora de batalla'],
};
export const TIPOS = Object.entries(G).flatMap(([grupo, xs]) => xs.map((nombre) => ({ nombre, grupo })));
export const tipoDe = (nombre) => TIPOS.find((t) => sinAcentos(t.nombre) === sinAcentos(nombre)) || null;

const MATERIALES = ['hierro', 'acero', 'bronce', 'cobre', 'plata', 'oro', 'obsidiana', 'hueso', 'madera de roble', 'madera de fresno', 'cristal', 'piedra', 'mithril', 'adamantita', 'palomium',
  'palomium oscuro', 'escamas de dragón', 'colmillo de lobo de lava', 'hielo eterno', 'coral', 'perla negra', 'meteorito', 'acero de Damasco', 'jade', 'marfil', 'ébano', 'gelatina de slime',
  'arena endurecida', 'sombra sólida', 'luz congelada', 'vidrio volcánico', 'titanio', 'chatarra', 'plástico de otro mundo', 'carbón prensado', 'ámbar', 'cuarzo', 'rubí', 'zafiro', 'esmeralda',
  'hueso de gigante', 'caparazón de escorpión', 'diente de pez gigante', 'ala de murciélago', 'plomo', 'estaño', 'acero negro', 'metal estelar', 'raíz petrificada', 'concha de tortuga',
  'pluma de fénix', 'telaraña trenzada', 'sal compacta', 'nube sólida', 'oricalco', 'cerámica', 'papel doblado mil veces', 'caramelo endurecido', 'carne de rey slime', 'nada (es invisible)'];
const EPITETOS = ['del Último Invierno', 'de la Viuda', 'del Rey Ladrón', 'que No Perdona', 'del Primer Piso', 'de los Mil Cortes', 'de la Luna Rota', 'del Tuerto', 'de la Madre Slime',
  'del Desierto Sin Nombre', 'de las Catacumbas', 'del Juramento Roto', 'de la Risa', 'del Silencio', 'que Canta', 'que Llora', 'del Hambre', 'de la Suerte', 'del Apostador', 'de la Plaga',
  'de los Nueve Dioses', 'del Fuego Tranquilo', 'de la Marea', 'de la Tormenta', 'del Abismo', 'de la Aurora', 'del Ocaso', 'del Eclipse', 'del Pez Gigante', 'del Camello Rencoroso',
  'del Zombi Educado', 'de la Biblioteca', 'del Verdugo', 'del Santo', 'del Hereje', 'del Niño Perdido', 'del Héroe Olvidado', 'del Cobarde', 'del Valiente', 'del Loco', 'del Sabio',
  'del Gremio', 'del Coliseo', 'del Mercado', 'de la Fogata', 'del Pueblo Quemado', 'del Último Aliento', 'del Primer Beso', 'de la Venganza', 'del Perdón', 'de la Mentira', 'de la Verdad',
  'del Rayo Lento', 'del Trueno Mudo', 'de la Sombra Larga', 'del Sol Cansado', 'de la Estrella Caída', 'del Cometa', 'del Vacío', 'de los Gemelos', 'de la Hermandad', 'del Traidor',
  'del Dragón Dormido', 'del Lobo Blanco', 'del Lobo de Lava', 'del Cuervo', 'de la Serpiente', 'del Oso', 'del Halcón', 'del Escorpión', 'de la Araña Reina', 'del Murciélago Ciego',
  'de los Esqueletos', 'de la Banca', 'del Dado Cargado', 'de la Última Carta', 'del Destino', 'del Azar', 'del Caos', 'del Orden', 'del Equilibrio', 'del Principio', 'del Fin',
  'de Nadie', 'de Todos', 'del Abuelo', 'de la Abuela', 'del Cocinero', 'del Herrero Ciego', 'del Bardo', 'del Monje', 'de la Bruja', 'del Nigromante', 'del Paladín', 'del Bandido',
  'de la Reina', 'del Príncipe', 'del Mendigo', 'del Pirata', 'del Náufrago', 'del Explorador', 'del Cartógrafo', 'del Alquimista', 'del Domador'];
const CALIDADES = [['común', 0.55], ['fina', 0.25], ['rara', 0.12], ['épica', 0.06], ['legendaria', 0.019], ['mítica', 0.001]];
const RASGOS = {
  ligera: ['corta tan rápido que pega dos veces', 'se esconde en la ropa sin que nadie la note', 'envenena un poco con cada corte', 'vuelve a tu mano si la lanzas', 'busca los puntos débiles sola'],
  pesada: ['tumba al suelo a quien golpea', 'rompe armaduras y escudos', 'hace temblar el piso al caer', 'entre más pesada te sientes, más pega', 'aplasta varias cosas de un golpe'],
  asta: ['alcanza a quien está lejos', 'mantiene a raya a los que se acercan', 'atraviesa a dos en línea', 'sirve para saltar muy alto', 'gira como molino y desvía flechas'],
  distancia: ['sus proyectiles doblan esquinas', 'no hace ruido al disparar', 'dispara tres a la vez', 'nunca se le acaban los proyectiles del todo', 'acierta aunque no veas'],
  fuego: ['hace un ruido que asusta a los débiles', 'deja todo en llamas', 'atraviesa paredes delgadas', 'se recalienta si abusas', 'empuja hacia atrás a quien dispara y a quien recibe'],
  magia: ['aumenta tu afinidad con un elemento', 'guarda un hechizo para después', 'cura un poco al que la usa', 'susurra consejos (no siempre buenos)', 'mezcla dos elementos a la vez'],
  improvisada: ['nadie se la espera y eso confunde', 'sirve también para lo que era antes', 'se rompe en el peor momento... o en el mejor', 'hace reír al enemigo y baja su guardia', 'pega más de lo que debería'],
  escudo: ['regresa parte del golpe', 'protege a quien está detrás', 'refleja la magia', 'sirve de trineo', 'aguanta un golpe que te mataría'],
  absurda: ['hace todo a la vez y nada bien', 'asusta hasta a los dioses', 'necesita dos manos y un milagro', 'tiene vida propia y opiniones', 'cambia de forma cuando se aburre'],
};

// cada tipo: MATERIALES × EPITETOS = más de 6000 armas distintas
export const ARMAS_POR_TIPO = MATERIALES.length * EPITETOS.length;

const calidadDe = (az) => { let x = az(); for (const [c, p] of CALIDADES) { if (x < p) return c; x -= p; } return 'común'; };

// la n-ésima arma de un tipo (0 ≤ n < ARMAS_POR_TIPO); siempre la misma
export function arma(tipo, n = 0) {
  const t = typeof tipo === 'string' ? (tipoDe(tipo) || { nombre: tipo, grupo: 'improvisada' }) : tipo;
  const total = ARMAS_POR_TIPO;
  const k = ((Math.trunc(n) % total) + total) % total;
  // mezcla: números seguidos no dan armas parecidas
  const idx = (k * 7919 + hash(t.nombre)) % total;
  const material = MATERIALES[idx % MATERIALES.length];
  const epiteto = EPITETOS[Math.floor(idx / MATERIALES.length) % EPITETOS.length];
  const az = semilla('arma', t.nombre, k);
  const calidad = calidadDe(az);
  const nombre = `${mayus(t.nombre)} de ${material} ${epiteto}`;
  return { nombre, tipo: t.nombre, grupo: t.grupo, material, calidad, rasgo: uno(RASGOS[t.grupo] || RASGOS.improvisada, az), historia: historiaObjeto(nombre, k), n: k };
}

export function armaAlAzar(azar = Math.random, tipo = null) {
  const t = tipo ? (tipoDe(tipo) || { nombre: tipo, grupo: 'improvisada' }) : TIPOS[Math.floor(azar() * TIPOS.length)];
  return arma(t, Math.floor(azar() * ARMAS_POR_TIPO));
}

// Las armas únicas: sólo hay una de cada una en toda la torre.
export const UNICAS = [
  { nombre: 'Destructor de Planetas Universales', tipo: 'látigo-martillo', grupo: 'absurda', calidad: 'mítica',
    rasgo: 'un látigo martillo de 35 cabezas con 2 escopetas, 3 pistones y motor a diésel: cada golpe es un terremoto',
    historia: 'Lo armó un mecánico de un piso altísimo que quería «un arma para cualquier ocasión». Cuando lo encendió por primera vez, el piso entero se quedó sin montañas.' },
  { nombre: 'Sartén de la Abuela Eterna', tipo: 'sartén', grupo: 'improvisada', calidad: 'legendaria',
    rasgo: 'cocina mientras pega; lo que golpea queda bien cocido',
    historia: 'Una abuela del primer pueblo la usó setenta años para cocinar y defender su fonda. Nadie le ganó una pelea ni un guiso.' },
];

export function textoArma(a) {
  return `**${a.nombre}** (${a.tipo}, ${a.calidad}) — ${a.rasgo}.\n*${a.historia}*`;
}
