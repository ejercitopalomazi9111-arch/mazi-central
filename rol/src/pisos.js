// ── Los pisos de la torre ─────────────────────────────────────────────────
// Del 1 al 11 los inventó Carlos (día 4). El resto salen solos y con semilla:
// el piso 123 es el mismo para todos, con su mapa, sus enemigos de base, su
// historia y cómo se sale. Nada se guarda: se calcula al pedirlo.
import { semilla, uno, varios, mayus, sinAcentos } from './semilla.js';
import { historiaEnemigo } from './historias.js';

// ── Reino slime (piso 2) ──────────────────────────────────────────────────
export const SLIMES = {
  naranja: { emocion: 'destrucción', siente: 'unas ganas enormes de romperlo todo', pide: 'destruir un montón de cosas juntos', objeto: 'Slime naranja simbionte (destruye lo que toca)' },
  morado: { emocion: 'miedo y conocimiento', siente: 'miedo... y de pronto entiendes cosas que no sabías', pide: 'huir juntos de algo peligroso o estudiar con él', objeto: 'Slime morado simbionte (sabe idiomas y huele el peligro)' },
  rojo: { emocion: 'ira', siente: 'una furia que te sube por el pecho', pide: 'pelear a su lado', objeto: 'Slime rojo simbionte (se vuelve guante de furia)' },
  verde: { emocion: 'asco', siente: 'un asco tremendo por todo', pide: 'comer juntos algo asqueroso sin vomitar', objeto: 'Slime verde simbionte (nada te enferma)' },
  amarillo: { emocion: 'felicidad', siente: 'una felicidad tonta e inexplicable', pide: 'hacerlo reír de verdad', objeto: 'Slime amarillo simbionte (contagia alegría y cura un poco)' },
};
export const COLORES_SLIME = Object.keys(SLIMES);
export const colorDeSlime = (nombre) => COLORES_SLIME.find((c) => sinAcentos(nombre).includes(c)) || null;

// ── Cueva (piso 4) ────────────────────────────────────────────────────────
export const CAMINO_CUEVA = ['adelante', 'adelante', 'derecha', 'izquierda', 'adelante', 'adelante', 'subir', 'derecha', 'derecha', 'adelante', 'adelante', 'adelante', 'subir', 'adelante'];

// ── Desierto (piso 3) ─────────────────────────────────────────────────────
const AGUANTAN_CALOR = ['dracónido', 'draconido', 'tiefling', 'salamandra', 'genasi', 'azer', 'ifrit', 'yuan-ti', 'lagarto', 'hombre lagarto', 'dragón', 'darkita'];
export const aguantaCalor = (raza) => AGUANTAN_CALOR.some((r) => sinAcentos(raza).includes(sinAcentos(r)));

// ── Reino esqueleto (piso 11) ─────────────────────────────────────────────
export const META_ESQUELETOS = 300;
export const JUEGOS = ['blackjack', 'dados', 'caballos', 'cartas', 'coliseo'];

// Ganar está cabrón, pero se puede: todos los juegos favorecen a la casa.
export function apostar(juego, cantidad, azar = Math.random) {
  const c = Math.max(1, Math.trunc(cantidad));
  const carta = () => Math.min(10, 1 + Math.floor(azar() * 13));
  const d6 = () => 1 + Math.floor(azar() * 6);
  if (juego === 'blackjack') {
    const suma = (xs) => { let s = xs.reduce((a, b) => a + b, 0); if (xs.includes(1) && s + 10 <= 21) s += 10; return s; };
    const yo = [carta(), carta()], banca = [carta(), carta()];
    while (suma(yo) < 16) yo.push(carta());
    while (suma(banca) < 17) banca.push(carta());
    const a = suma(yo), b = suma(banca);
    const gana = a <= 21 && (b > 21 || a > b);
    return { gana, neto: gana ? c : -c, texto: `Tus cartas suman ${a}${a > 21 ? ' (te pasaste)' : ''}; la banca esqueleto, ${b}${b > 21 ? ' (se pasó)' : ''}. ${gana ? 'Ganas.' : a === b && a <= 21 ? 'Empate: la casa gana los empates.' : 'Pierdes.'}` };
  }
  if (juego === 'dados') {
    const x = d6(), y = d6(), s = x + y;
    const gana = s >= 8; // apuestas a «alto»; el 7 es de la casa
    return { gana, neto: gana ? c : -c, texto: `Los dados de hueso caen: ${x} y ${y}. ${gana ? 'Alto: ganas.' : s === 7 ? 'Siete: la casa se lo lleva.' : 'Bajo: pierdes.'}` };
  }
  if (juego === 'caballos') {
    const tuyo = d6(), ganador = d6();
    const gana = tuyo === ganador;
    return { gana, neto: gana ? c * 4 : -c, texto: `Apuestas al caballo esqueleto ${tuyo}. Gana el ${ganador}. ${gana ? '¡Pagan 4 a 1!' : 'Pierdes.'}` };
  }
  if (juego === 'cartas') {
    const a = 1 + Math.floor(azar() * 13), b = 1 + Math.floor(azar() * 13);
    const gana = a > b;
    return { gana, neto: gana ? c : -c, texto: `Sacas un ${a}; el esqueleto, un ${b}. ${gana ? 'Ganas.' : a === b ? 'Empate: gana la casa.' : 'Pierdes.'}` };
  }
  if (juego === 'coliseo') {
    const gana = azar() < 0.45; // el nivel del peleador es al azar
    return { gana, neto: gana ? c : -c, texto: `En el coliseo, tu peleador ${gana ? 'gana entre gritos de huesos.' : 'cae a la arena.'} ${gana ? 'Cobras.' : 'Pierdes tu apuesta.'}` };
  }
  throw new Error(`Juegos: ${JUEGOS.join(', ')}.`);
}

// ── Los pisos de Carlos ───────────────────────────────────────────────────
const FIJOS = {
  1: {
    nombre: 'El Piso Blanco', bioma: 'tutorial',
    descripcion: 'Todo es blanco, sin bordes ni horizonte. Por fin se oyen tus pasos, tu respiración, un zumbido suave en el aire. Un NPC te espera con una sonrisa.',
    historia: 'Aquí aprendieron todos los aventureros que alguna vez subieron. El NPC lleva tanto tiempo enseñando que ya no recuerda su propio nombre.',
    enemigos: [['Muñeco de muestra', 'basico', true]], salida: 'Las escaleras aparecen cuando terminas el tutorial.',
    peligro: 'Ninguno: es el único lugar seguro de verdad.', secreto: 'Si le preguntas al NPC por su nombre, se queda pensando mucho tiempo.',
  },
  2: {
    nombre: 'El Reino Slime', bioma: 'pradera de agujeros',
    descripcion: 'Una pradera inmensa sin un solo árbol. Cada metro y medio hay un agujero del tamaño de un perro grande, y encima de cada uno flota una nubecita. A lo lejos, desde cualquier punto, se ve una nube gigantesca.',
    historia: 'Los slimes vivían aquí antes que la torre. Cuando la torre los tragó, su rey cavó hacia abajo para salvarlos a todos, y se volvió tan grande como tres ciudades.',
    enemigos: [['Slime naranja', 'basico', true], ['Slime morado', 'basico', true], ['Slime rojo', 'basico', true], ['Slime verde', 'basico', true], ['Slime amarillo', 'basico', true], ['Slime morado oscuro', 'especial', true], ['Slime negro', 'jefe', true]],
    salida: 'Un slime amigo te guía al hoyo de la nube gigante; abajo, el rey slime quita la piedra de las escaleras si hiciste simbiosis.',
    peligro: 'Las catacumbas: ahí viven los morados oscuros y, más adentro, los slimes negros.',
    secreto: 'Un aventurero se hizo amigo de un slime negro y obtuvo una libreta que piensa.',
  },
  3: {
    nombre: 'El Desierto Sin Nombre', bioma: 'desierto',
    descripcion: 'Arena hasta donde alcanza la vista y un sol que no se mueve. Caminar quema. Un camello te mira con desprecio.',
    historia: 'El oasis es lo único que queda de un lago donde vivía un pez sagrado. El pez se volvió gigante comiéndose a todo el que bebía sin pedir permiso.',
    enemigos: [['Escorpión gigante', 'basico', false], ['Araña de arena', 'basico', false], ['Pez gigante del oasis', 'especial', false]],
    salida: 'Al fondo del oasis, cuando el pez gigante muere.', peligro: 'El calor: hace daño a quien camina, salvo a las razas que lo aguantan.',
    secreto: 'Si aguantas que el camello te escupa, te lleva sano hasta el oasis.',
  },
  4: {
    nombre: 'La Cueva Angosta', bioma: 'cueva',
    descripcion: 'Una cueva húmeda que se va cerrando. Gotea, huele a carne vieja y se escuchan alas.',
    historia: 'Muchos aventureros murieron aquí perdidos en los túneles. Algunos todavía caminan.',
    enemigos: [['Zombi', 'basico', false], ['Murciélago de cueva', 'basico', true], ['Esqueleto', 'basico', false], ['Aventurero zombificado', 'especial', false]],
    salida: 'Un camino exacto entre los túneles.', peligro: 'Los aventureros zombificados: traen armas de aventurero, a veces muy chetas.',
    secreto: 'Los murciélagos son los únicos que pueden ser tus amigos.',
  },
  5: {
    nombre: 'El Primer Pueblo', bioma: 'pueblo',
    descripcion: 'Una luz cegadora. Cuando abres los ojos: calles, gente, olor a pan. Un letrero: «Bienvenido a la Torre del Aventurero».',
    historia: 'Lo fundaron los primeros aventureros que lograron salir de la cueva. Juraron que nadie más llegaría aquí sin un lugar donde curarse.',
    enemigos: [], salida: 'Todo derecho: el camino principal lleva a las escaleras.', peligro: 'Los tenderos son muy fuertes: no te metas en problemas.',
    secreto: 'La fonda de la esquina vende más de lo que anuncia.',
    llegada: '☀️ Sales de la cueva y una **luz cegadora** te tapa la vista. Cuando vuelves a ver: calles, gente, olor a pan. **Has llegado al primer pueblo. Bienvenido a la Torre del Aventurero.** Aquí puedes comprar, vender, curarte y hay **hospital**.',
  },
  7: {
    nombre: 'El Bosque de los Lobos', bioma: 'bosque',
    descripcion: 'Un bosque de árboles negros. Se oyen aullidos que se responden de un lado a otro.',
    historia: 'Las manadas de este piso pelean entre ellas desde que la torre existe. Dicen que los lobos de lava son los hijos de un dios del fuego que se enamoró de una loba.',
    enemigos: [['Lobo gris', 'basico', true], ['Manada de lobos blancos', 'especial', true], ['Manada de lobos oscuros', 'especial', false], ['Manada de lobos de lava', 'jefe', false]],
    salida: 'Detrás del claro de las manadas.', peligro: 'Las manadas especiales.', secreto: 'Un lobo blanco solo, herido, espera a alguien que lo ayude.',
  },
  11: {
    nombre: 'El Reino Esqueleto', bioma: 'reino',
    descripcion: 'Una ciudad de hueso con luces de colores, música y gritos de apuestas. Los esqueletos te saludan con una reverencia y una baraja.',
    historia: 'Los esqueletos son aventureros que perdieron todo apostando en vida, y la torre los condenó a seguir apostando hasta recuperarlo. Es el único reino pacífico de enemigos al inicio.',
    enemigos: [['Esqueleto apostador', 'basico', true], ['Campeón del coliseo esqueleto', 'especial', false]],
    salida: `No te dejan irte hasta que ganes ${META_ESQUELETOS} monedas en sus juegos.`, peligro: 'Quedarte sin un peso.', secreto: 'El coliseo paga mejor si apuestas por tu compañero.',
  },
  99: {
    nombre: 'La Cámara de los Mil Ojos', bioma: 'jefe especial',
    descripcion: 'Una sala redonda cubierta de ojos que parpadean a destiempo. En el centro, algo que te mira con todos a la vez.',
    historia: 'El Tuerto de los Mil Ojos le robó a los dioses la capacidad de ver los números del mundo. Dicen que, muy rara vez, al morir suelta uno de sus ojos.',
    enemigos: [['El Tuerto de los Mil Ojos', 'jefe', false]], salida: 'Detrás de él.', peligro: 'Él.', secreto: 'Uno en diez millones de veces suelta el Ojo de la Verdad.',
  },
};

// ── Pisos procedurales ────────────────────────────────────────────────────
// [bioma, carácter del mapa, fauna, qué se ve, cómo se sale, peligro]
const BIOMAS = [
  ['bosque de hongos', '♣', ['Hongo saltarín', 'Escarabajo de esporas', 'Duende de setas'], 'Hongos gigantes que brillan cuando hablas.', 'Siguiendo el hongo que no brilla.', 'Las esporas te hacen alucinar.'],
  ['pantano', '~', ['Sapo venenoso', 'Cocodrilo de barro', 'Bruja del pantano'], 'Agua verde hasta las rodillas y árboles que se inclinan a escuchar.', 'Debajo del árbol más viejo.', 'Arenas movedizas.'],
  ['tundra', '*', ['Lobo de escarcha', 'Oso blanco', 'Espíritu de nieve'], 'Nieve sin fin y un viento que borra tus huellas.', 'En la cueva donde no entra la nieve.', 'El frío.'],
  ['volcán', '^', ['Salamandra', 'Gólem de lava', 'Murciélago de ceniza'], 'Ríos de lava y piedras que crujen.', 'En la boca del volcán, si te atreves.', 'La lava.'],
  ['ciudad en ruinas', '#', ['Rata gigante', 'Ladrón fantasma', 'Estatua viviente'], 'Calles vacías de una ciudad que alguien amó.', 'En la torre del reloj.', 'Los edificios se caen.'],
  ['selva', '♠', ['Pantera', 'Serpiente gigante', 'Mono ladrón'], 'Una selva tan densa que es de noche al mediodía.', 'Detrás de la cascada.', 'Todo te quiere comer.'],
  ['mar interior', '≈', ['Tiburón de agua dulce', 'Sirena triste', 'Cangrejo acorazado'], 'Un mar sin orillas dentro de la torre.', 'En el fondo, dentro de un barco hundido.', 'Ahogarte.'],
  ['islas flotantes', 'o', ['Grifo', 'Pájaro trueno', 'Pirata del cielo'], 'Islas que flotan sobre un vacío sin fondo.', 'En la isla más alta.', 'Caer.'],
  ['biblioteca infinita', '|', ['Libro mordelón', 'Bibliotecario sin rostro', 'Polilla gigante'], 'Estantes hasta el techo y más allá.', 'Leyendo el libro correcto.', 'Perderte entre los estantes.'],
  ['desierto de vidrio', ':', ['Escorpión de cristal', 'Serpiente de arena', 'Espejismo vivo'], 'Arena que es vidrio molido y refleja el sol en todas direcciones.', 'Donde el reflejo no te devuelve la imagen.', 'Quedarte ciego.'],
  ['catacumbas', '+', ['Esqueleto', 'Necrófago', 'Alma en pena'], 'Pasillos de huesos ordenados con cariño.', 'En la tumba sin nombre.', 'Despertar a los muertos.'],
  ['jardín colgante', '%', ['Planta carnívora', 'Abeja reina', 'Jardinero loco'], 'Flores enormes colgando de cadenas.', 'Subiendo por la enredadera más gruesa.', 'Las espinas.'],
  ['minas', 'x', ['Gólem de piedra', 'Enano renegado', 'Gusano de roca'], 'Túneles llenos de vetas brillantes.', 'En el pozo más profundo.', 'Derrumbes.'],
  ['castillo abandonado', 'H', ['Armadura vacía', 'Fantasma noble', 'Gárgola'], 'Un castillo con la mesa puesta para nadie.', 'En el salón del trono.', 'Las trampas del castillo.'],
  ['pradera de tormentas', '/', ['Elemental de rayo', 'Toro de trueno', 'Halcón de tormenta'], 'Rayos que caen sin parar sobre la hierba.', 'Donde nunca cae un rayo.', 'Los rayos.'],
  ['ciénaga de niebla', '░', ['Ahogado', 'Fuego fatuo', 'Garza gigante'], 'Una niebla que susurra tu nombre.', 'Siguiendo la luz que no se mueve.', 'Las voces.'],
  ['cañón rojo', '=', ['Buitre', 'Coyote de piedra', 'Bandido del cañón'], 'Paredes rojas altísimas y un río al fondo.', 'Bajando por el río.', 'Los derrumbes y los bandidos.'],
  ['bosque de cristal', '◊', ['Ciervo de cristal', 'Hada de vidrio', 'Golem de cuarzo'], 'Árboles de cristal que suenan con el viento.', 'En el árbol que está roto.', 'Cortarte.'],
  ['mercado fantasma', '$', ['Mercader fantasma', 'Ladrón de sombras', 'Gato negro'], 'Puestos vacíos que venden cosas imposibles.', 'Comprando la llave correcta.', 'Que te vendan tu alma.'],
  ['río de lava', '≈', ['Pez de lava', 'Barquero de fuego', 'Dragón joven'], 'Un río de lava con un barquero que cobra caro.', 'Al otro lado del río.', 'El calor y el barquero.'],
  ['nido de dragones', 'D', ['Cría de dragón', 'Dragón adulto', 'Cultista del dragón'], 'Huesos, oro y huevos enormes.', 'Debajo del montón de oro.', 'La madre.'],
  ['colmena', '⬡', ['Insecto obrero', 'Insecto soldado', 'Reina insecto'], 'Pasillos hexagonales que zumban.', 'En la cámara de la reina.', 'El enjambre.'],
  ['espejos', '□', ['Reflejo hostil', 'Gato de espejo', 'Doble'], 'Un laberinto de espejos donde tu reflejo tarda en moverse.', 'Rompiendo el espejo correcto.', 'Que tu reflejo salga.'],
  ['circo maldito', '★', ['Payaso', 'León de feria', 'Domador sin cabeza'], 'Una carpa enorme con función eterna.', 'Terminando la función.', 'Volverte parte del espectáculo.'],
  ['templo hundido', 'T', ['Sacerdote ahogado', 'Serpiente marina', 'Estatua del dios'], 'Un templo a medias bajo el agua.', 'En el altar sumergido.', 'Las trampas del templo.'],
  ['ciudad de relojes', '@', ['Autómata', 'Relojero loco', 'Péndulo vivo'], 'Engranes gigantes y un tic tac que no para.', 'Dando cuerda al reloj mayor.', 'Quedar atrapado en el tiempo.'],
  ['granja abandonada', '"', ['Espantapájaros', 'Gallina gigante', 'Granjero zombi'], 'Campos de maíz que se mueven sin viento.', 'En el granero.', 'Los espantapájaros.'],
  ['puerto pirata', '⚓', ['Pirata', 'Loro maldito', 'Capitán fantasma'], 'Barcos podridos y una taberna ruidosa.', 'En el barco del capitán.', 'Los piratas.'],
  ['cielo nocturno', '·', ['Estrella fugaz viva', 'Lechuza gigante', 'Ladrón de lunas'], 'Caminas sobre la noche misma.', 'En la luna pequeña.', 'Pisar donde no hay estrellas.'],
  ['bosque otoñal', '♧', ['Ciervo de hojas', 'Bruja de las hojas', 'Zorro de nueve colas'], 'Hojas rojas que caen y nunca terminan de caer.', 'Donde las hojas suben.', 'Perderte para siempre.'],
];
const NOMBRES_A = ['El', 'La'];
const SUSTANTIVOS = { El: ['Bosque', 'Valle', 'Laberinto', 'Reino', 'Jardín', 'Abismo', 'Mar', 'Paso', 'Templo', 'Mercado', 'Nido', 'Desierto', 'Castillo', 'Puerto', 'Cañón'], La: ['Ciudad', 'Cueva', 'Selva', 'Ciénaga', 'Isla', 'Biblioteca', 'Colmena', 'Cámara', 'Granja', 'Mina', 'Pradera', 'Torre', 'Ruina', 'Fosa', 'Feria'] };
const ADJETIVOS = ['de los Susurros', 'del Rey Olvidado', 'de las Mil Puertas', 'Sin Sol', 'del Eco', 'de Cristal', 'de las Sombras', 'del Hambre', 'de la Luna Roja', 'del Último Grito',
  'de los Gemelos', 'de la Lluvia Eterna', 'del Silencio', 'de los Huesos', 'del Oro Maldito', 'de la Niebla', 'de las Flores Negras', 'del Fuego Lento', 'de los Ahogados', 'de la Risa',
  'de las Campanas', 'del Viento Loco', 'de los Espejos', 'de la Reina Araña', 'del Dios Dormido', 'de las Ratas', 'del Gigante', 'de los Relojes', 'de la Sal', 'de la Ceniza'];
const ORIGENES_PISO = ['Lo creó un dios aburrido en una tarde.', 'Era un reino de verdad hasta que la torre se lo tragó.', 'Lo soñó un aventurero que murió aquí, y el sueño se quedó.',
  'Es la cárcel de algo muy antiguo.', 'Un mago lo diseñó como prueba para su hijo.', 'Nació del palomium derramado en una guerra de dioses.', 'Lo construyeron los habitantes del piso de abajo para escapar.',
  'Es el recuerdo de un mundo que ya no existe.', 'Aquí se refugiaron los que perdieron una guerra.', 'Es el estómago de una bestia tan grande que nadie la ha visto entera.'];
const SECRETOS_PISO = ['Hay un cofre enterrado donde el mapa marca ?.', 'Un NPC escondido vende mapas de pisos de arriba.', 'Hay una fogata antigua: buen lugar para fundar.', 'Un enemigo de aquí puede volverse aliado si lo ayudas.',
  'Las escaleras tienen una trampa: hay que bajar de espaldas.', 'Hay un libro con la historia del piso.', 'Una fuente cura si le das una moneda.', 'Un fantasma busca que alguien termine su misión.',
  'Hay un atajo a dos pisos más arriba, pero se paga caro.', 'Un arma legendaria está clavada en algún lugar.'];
const JEFES = ['Rey', 'Reina', 'Guardián', 'Devorador', 'Señor', 'Madre', 'Padre', 'Coloso', 'Tirano', 'Juez', 'Verdugo', 'Profeta'];

function mapa(az, simbolo, conPueblo, nombreSimbolo = 'terreno difícil') {
  const W = 15, H = 7;
  const g = Array.from({ length: H }, () => Array.from({ length: W }, () => (az() < 0.28 ? simbolo : '.')));
  const pon = (ch) => { const x = Math.floor(az() * W), y = Math.floor(az() * H); g[y][x] = ch; };
  g[Math.floor(H / 2)][0] = '@';
  g[Math.floor(az() * H)][W - 1] = 'E';
  pon('!'); pon('!'); pon('?');
  if (conPueblo) pon('P');
  return g.map((r) => r.join('')).join('\n') + '\n@ llegas · E escaleras · ! peligro · ? secreto' + (conPueblo ? ' · P pueblo' : '') + (simbolo === '.' ? '' : ` · ${simbolo} ${nombreSimbolo}`);
}

const cache = new Map();
export function piso(n) {
  n = Math.max(1, Math.trunc(n));
  if (cache.has(n)) return cache.get(n);
  const az = semilla('piso', n);
  let p;
  if (FIJOS[n]) {
    const F = FIJOS[n];
    p = { n, ...F, enemigos: F.enemigos.map(([nombre, tipo, amigable]) => ({ nombre, tipo, amigable, historia: historiaEnemigo(nombre, n) })), mapa: mapa(az, n === 2 ? 'o' : n === 3 ? ':' : n === 4 ? '#' : '.', n === 5, n === 2 ? 'agujero con nubecita' : n === 3 ? 'dunas' : 'roca') };
  } else {
    const B = BIOMAS[Math.floor(az() * BIOMAS.length)];
    const art = uno(NOMBRES_A, az);
    const reino = n >= 40 && n <= 60 && az() < 0.5; // los pisos cerca del 50 tienen grandes reinos
    const nombre = reino ? `El Gran Reino ${uno(ADJETIVOS, az)}` : `${art} ${uno(SUSTANTIVOS[art], az)} ${uno(ADJETIVOS, az)}`;
    const nivel = n < 20 ? '' : n < 100 ? ' veterano' : n < 1000 ? ' antiguo' : ' primordial';
    const enemigos = varios(B[2], 2, az).map((nom) => ({ nombre: `${nom}${nivel}`, tipo: 'basico', amigable: az() < 0.5 }));
    enemigos.push({ nombre: `${uno(B[2], az)} alfa${nivel}`, tipo: 'especial', amigable: az() < 0.2 });
    if (n % 10 === 0) enemigos.push({ nombre: `${uno(JEFES, az)} ${nombre.replace(/^(El|La) /, 'de ')}`.replace('de Gran', 'del Gran'), tipo: 'jefe', amigable: false });
    for (const e of enemigos) e.historia = historiaEnemigo(e.nombre, n);
    p = {
      n, nombre, bioma: reino ? `reino (${B[0]})` : B[0],
      descripcion: reino ? `Un reino enorme con murallas, mercados y ejército, construido sobre ${B[0]}. ${B[3]}` : B[3],
      historia: uno(ORIGENES_PISO, az), enemigos, salida: B[4], peligro: B[5], secreto: uno(SECRETOS_PISO, az),
      mapa: mapa(az, B[1], reino),
    };
  }
  if (cache.size > 200) cache.clear();
  cache.set(n, p);
  return p;
}

export function textoPiso(p) {
  return [
    `🗺️ **Piso ${p.n}: ${p.nombre}** (${p.bioma})`,
    p.descripcion,
    `*${p.historia}*`,
    `Se ven por aquí: ${p.enemigos.map((e) => e.nombre).join(', ') || 'nadie hostil'}.`,
    '```', p.mapa, '```',
  ].join('\n');
}

// La libreta que piensa: responde cualquier cosa, pero sólo de los 10 pisos donde estás.
export function preguntarLibreta(pisoActual, pregunta) {
  const palabras = sinAcentos(pregunta).split(/[^a-z0-9]+/).filter((x) => x.length > 3);
  const desde = Math.max(1, pisoActual - (pisoActual % 10 === 0 ? 9 : pisoActual % 10) + 1);
  const hasta = desde + 9;
  const numero = Number((String(pregunta).match(/piso\s*(\d+)/i) || [])[1]);
  if (numero && (numero < desde || numero > hasta)) return 'La libreta escribe sola: «Esa pregunta está muy lejana a tu curso actual».';
  const texto = (p) => sinAcentos([p.nombre, p.bioma, p.descripcion, p.historia, p.salida, p.peligro, p.secreto, ...p.enemigos.map((e) => `${e.nombre} ${e.historia}`)].join(' '));
  let mejor = null, puntos = 0;
  for (let k = desde; k <= hasta; k++) {
    const p = piso(k);
    const s = palabras.reduce((a, w) => a + (texto(p).includes(w) ? 1 : 0), 0) + (numero === k ? 3 : 0);
    if (s > puntos) { puntos = s; mejor = p; }
  }
  if (!mejor) {
    for (let k = hasta + 1; k <= hasta + 40; k++) if (palabras.some((w) => texto(piso(k)).includes(w))) return 'La libreta escribe sola: «Esa pregunta está muy lejana a tu curso actual».';
    return 'La libreta se queda en blanco un momento... «No sé de qué hablas. Pregunta por algo de estos pisos».';
  }
  const e = mejor.enemigos.find((x) => palabras.some((w) => sinAcentos(x.nombre).includes(w)));
  if (e) return `La libreta escribe sola: «${e.historia} Está en el piso ${mejor.n}.${e.amigable ? ' Puede ser tu amigo.' : ''}»`;
  if (palabras.some((w) => ['salir', 'salida', 'escaleras', 'bajar', 'subir'].includes(w))) return `La libreta escribe sola: «Piso ${mejor.n}: ${mejor.salida}»`;
  return `La libreta escribe sola: «Piso ${mejor.n}, ${mejor.nombre}. ${mejor.historia} Cuidado con esto: ${mejor.peligro.toLowerCase()} Secreto: ${mejor.secreto}»`;
}

export const TUTORIAL_PISO1 = [
  '⬜ Bajas las escaleras de la casa y llegas a un **piso totalmente blanco**. Y por fin: **se oyen tus pasos**, tu respiración, el ambiente. Un NPC sonriente se acerca.\n«¡Bienvenido! Estás en la Torre del Aventurero. Te secuestraron, sí, pero tranquilo: aquí todo tiene algo. Déjame enseñarte cómo conseguir cosas.» (Sigue con /explorar)',
  '«Mira, todo en la torre guarda algo. Los enemigos sueltan objetos y materiales; a los enemigos también te los puedes hacer amigos, y a veces te regalan cosas o se vuelven una. Vamos a practicar.» El NPC truena los dedos y aparece un **Muñeco de muestra**. «Pégale... o háblale, tú decide.»',
];
