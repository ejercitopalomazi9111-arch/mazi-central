// ── Habilidades y clases procedurales (reglas del día 4) ──────────────────
// Las clases se inspiran en miles de arquetipos de videojuegos, mitología,
// anime, series, películas, libros y religiones (más unas de mi cosecha), sin
// copiar a nadie: son historias propias de aventureros de la torre.
// Con semilla: la clase «g-1234» siempre es la misma.
import { semilla, uno, varios, mayus, sinAcentos } from './semilla.js';
import { TIPOS } from './armas.js';

// ── Habilidades ───────────────────────────────────────────────────────────
const FORMAS = ['Golpe', 'Corte', 'Lluvia', 'Danza', 'Prisión', 'Grito', 'Muro', 'Espiral', 'Lanza', 'Ola', 'Paso', 'Mirada', 'Abrazo', 'Rugido', 'Eco', 'Marca', 'Pacto', 'Sello',
  'Tormenta', 'Puño', 'Salto', 'Velo', 'Cadena', 'Flor', 'Estallido', 'Susurro', 'Juicio', 'Canto', 'Colmillo', 'Ala', 'Raíz', 'Corona', 'Llave', 'Espejo', 'Herida', 'Bendición'];
const DE = ['de ceniza', 'de hielo', 'del trueno', 'de sombras', 'de luz', 'de sangre', 'de palomium', 'de las mareas', 'del viento', 'de la tierra', 'de huesos', 'de mil hojas',
  'del vacío', 'de la luna', 'del sol', 'de las estrellas', 'del dragón', 'del lobo', 'del cuervo', 'de la serpiente', 'del rey', 'del mendigo', 'del verdugo', 'del santo', 'de la risa',
  'del miedo', 'de la ira', 'de la alegría', 'del asco', 'del olvido', 'del destino', 'del azar', 'de cristal', 'de acero', 'de humo', 'de niebla', 'de lava', 'de espinas', 'de plumas', 'de slime'];
const EFECTOS = [
  'pega a todos los enemigos cercanos', 'deja aturdido al objetivo un turno', 'roba un poco de vida', 'cura a un aliado', 'levanta una barrera que aguanta un golpe',
  'baja la resistencia del enemigo', 'hace que el siguiente ataque no falle', 'empuja lejos al objetivo', 'ciega al enemigo un rato', 'duplica tu velocidad un turno',
  'invoca una criatura que pelea un turno', 'roba un objeto del enemigo', 'refleja la siguiente magia', 'quema, congela o electrocuta según el elemento', 'atrae a todos los enemigos hacia ti',
  'te vuelve invisible hasta que ataques', 'marca al enemigo: todos le pegan más', 'hace que el enemigo dude y pierda su turno', 'despierta a un aliado caído con poca vida', 'rompe el arma del enemigo',
];
const PASIVAS = ['Mientras menos vida tengas, más daño haces', 'Los enemigos te temen un poco más', 'Tus objetos casi nunca se rompen', 'Encuentras más cosas al explorar',
  'Los animales confían en ti', 'Tus aliados pegan un poco más si estás cerca', 'Te curas un poco cada turno', 'Nunca te sorprenden por la espalda', 'Tu primer ataque del combate siempre va primero',
  'Aprendes el idioma de cualquier criatura', 'La suerte te favorece cuando todo va mal', 'Tus hechizos cuestan menos', 'Cada enemigo que cae te da fuerzas', 'Te mueves sin hacer ruido'];
const ULTIMATES = ['Por tres turnos nada puede tocarte', 'Un ataque que parte en dos lo que sea', 'Todos los aliados caídos se levantan', 'Detienes el tiempo un turno para todos menos para ti',
  'Invocas a la leyenda en la que se basa tu clase para pelear contigo', 'El piso entero pelea de tu lado tres turnos', 'Cada enemigo pierde su mejor arma', 'Te vuelves gigante tres turnos',
  'Todo lo que toques este turno se vuelve tu aliado', 'Un golpe por cada enemigo en el piso', 'Cambias de lugar con cualquier cosa que veas', 'Tu elemento cubre el piso entero'];

export function habilidad(az) {
  const nombre = `${uno(FORMAS, az)} ${uno(DE, az)}`;
  return [nombre, mayus(uno(EFECTOS, az)) + '.'];
}

// ── Arquetipos ────────────────────────────────────────────────────────────
// [nombre base, de dónde viene la inspiración, estilo, armas (tipos), palabras para buscar]
const A = [
  ['Berserker', 'sagas nórdicas', { fuerza: 3 }, ['hacha', 'hacha doble', 'martillo'], 'furia vikingo norse sangre hacha'],
  ['Valquiria', 'mitología nórdica', { fuerza: 1, velocidad: 1, defensa: 1 }, ['lanza', 'escudo', 'espada'], 'valquiria guerrera alada muerte honor'],
  ['Hijo del Trueno', 'mitos de dioses del rayo', { fuerza: 2, magia: 1 }, ['martillo', 'martillo de guerra'], 'trueno rayo dios martillo tormenta'],
  ['Embaucador', 'dioses tramposos de muchos pueblos', { creatividad: 2, hablar: 1, sigilo: 1 }, ['daga', 'baraja de tarot'], 'truco engaño ilusion bromista tramposo'],
  ['Semidiós', 'héroes griegos', { fuerza: 2, defensa: 1 }, ['espada', 'escudo redondo', 'lanza'], 'heroe griego semidios pruebas monstruos'],
  ['Hoplita', 'falanges de la antigua Grecia', { defensa: 2, fuerza: 1 }, ['lanza', 'escudo'], 'falange escudo lanza soldado esparta'],
  ['Gladiador', 'arenas de Roma', { fuerza: 2, velocidad: 1 }, ['gladius', 'tridente', 'red'], 'arena coliseo publico combate roma'],
  ['Faraón Eterno', 'mitología egipcia', { magia: 2, hablar: 1 }, ['cetro', 'khopesh'], 'egipto momia sol piramide faraon'],
  ['Juez de las Almas', 'inframundos de muchas culturas', { magia: 2, defensa: 1 }, ['guadaña', 'linterna de almas'], 'juez muerte almas inframundo balanza'],
  ['Samurái', 'Japón feudal', { velocidad: 2, fuerza: 1 }, ['katana', 'wakizashi', 'yari'], 'samurai honor katana bushido'],
  ['Ronin', 'samuráis sin señor', { velocidad: 2, sigilo: 1 }, ['katana', 'botella rota'], 'ronin vagabundo sin amo espada'],
  ['Ninja de la Niebla', 'shinobi del folclor japonés', { sigilo: 3 }, ['kunai', 'shuriken', 'kusarigama'], 'ninja sigilo shinobi sombra asesino'],
  ['Onmyōji', 'exorcistas de Japón', { magia: 2, creatividad: 1 }, ['talismán', 'abanico de guerra'], 'exorcista espiritus talisman youkai'],
  ['Monje del Puño Sagrado', 'monasterios de artes marciales', { velocidad: 1, hablar: 1, defensa: 1 }, ['vendas de pelea', 'bō'], 'monje kung fu artes marciales puño'],
  ['Rey Mono', 'leyendas de viajes al oeste', { velocidad: 2, creatividad: 1 }, ['bastón', 'bō'], 'mono baston nube rebelde inmortal'],
  ['Caballero Andante', 'novelas de caballería', { defensa: 2, hablar: 1 }, ['espada larga', 'lanza de caballería', 'escudo'], 'caballero honor dama gigantes molinos'],
  ['Paladín', 'cruzadas y juegos de rol', { defensa: 2, magia: 1 }, ['martillo de guerra', 'escudo torre', 'espada'], 'paladin sagrado luz proteger curar'],
  ['Nigromante', 'magia oscura de mil cuentos', { magia: 3 }, ['báculo', 'guadaña', 'grimorio'], 'muertos esqueletos revivir oscuridad no muerto'],
  ['Brujo del Pacto', 'leyendas de pactos con demonios', { magia: 2, hablar: 1 }, ['libro de hechizos', 'anillo'], 'pacto demonio brujo patrono alma'],
  ['Druida', 'sacerdotes celtas', { magia: 1, hablar: 2 }, ['vara de combate', 'tótem'], 'naturaleza bosque animales transformarse'],
  ['Chamán', 'tradiciones de muchos pueblos', { magia: 1, hablar: 1, creatividad: 1 }, ['tambor chamánico', 'máscara ritual'], 'espiritus ancestros chaman trance'],
  ['Bruja del Caldero', 'cuentos de hadas', { objetos: 2, magia: 1 }, ['escoba', 'cáliz', 'muñeco vudú'], 'bruja pociones caldero maldicion'],
  ['Alquimista', 'alquimia medieval', { objetos: 3 }, ['granada', 'cristal de palomium'], 'pociones alquimia transmutar bombas'],
  ['Mago Arcano', 'magos de mil leyendas', { magia: 3 }, ['varita', 'báculo', 'orbe'], 'mago hechizos arcano elementos'],
  ['Hechicera de Hielo', 'reinas de las nieves de los cuentos', { magia: 2, defensa: 1 }, ['cetro', 'orbe'], 'hielo nieve invierno congelar reina'],
  ['Señor del Fuego', 'dioses volcánicos', { magia: 2, fuerza: 1 }, ['lanzallamas', 'báculo'], 'fuego lava volcan llamas'],
  ['Bardo', 'juglares y trovadores', { hablar: 2, creatividad: 1 }, ['laúd', 'flauta encantada', 'estoque'], 'musica cancion bardo inspirar'],
  ['Pícaro', 'novelas picarescas', { sigilo: 2, hablar: 1 }, ['daga', 'navaja'], 'ladron picaro robar engañar'],
  ['Asesino de la Hermandad', 'órdenes secretas de asesinos', { sigilo: 3 }, ['karambit', 'cerbatana', 'aguja envenenada'], 'asesino hermandad sigilo encapuchado'],
  ['Pirata', 'leyendas de los mares', { velocidad: 1, objetos: 1, hablar: 1 }, ['sable', 'trabuco', 'ancla'], 'pirata barco tesoro mar saqueo'],
  ['Cazador de Monstruos', 'leyendas de cazadores de bestias', { objetos: 2, fuerza: 1 }, ['espada', 'ballesta', 'red'], 'cazador monstruos bestias contratos'],
  ['Cazadora de Vampiros', 'novelas góticas', { velocidad: 1, objetos: 1, magia: 1 }, ['ballesta de repetición', 'estaca', 'rosario'], 'vampiros noche estaca gotico'],
  ['Pistolero', 'el viejo oeste', { velocidad: 2, objetos: 1 }, ['revólver', 'escopeta'], 'vaquero oeste duelo pistola revolver'],
  ['Francotirador', 'guerras modernas', { sigilo: 2, objetos: 1 }, ['rifle de francotirador'], 'francotirador distancia rifle precision'],
  ['Soldado del Futuro', 'ciencia ficción', { objetos: 2, defensa: 1 }, ['rifle de plasma', 'cañón de riel'], 'futuro laser plasma armadura soldado espacial'],
  ['Caballero de la Energía', 'óperas espaciales', { velocidad: 1, magia: 1, defensa: 1 }, ['sable de energía'], 'sable energia espacio orden caballero'],
  ['Mecánico Loco', 'inventores de la ciencia ficción', { objetos: 2, creatividad: 1 }, ['llave inglesa', 'espada sierra', 'martillo-cohete'], 'inventor maquinas mecanico vapor'],
  ['Piloto de Gólem', 'animes de robots gigantes', { fuerza: 1, objetos: 2 }, ['puño de gólem'], 'robot gigante golem piloto mecha'],
  ['Héroe de Otro Mundo', 'historias de isekai', { creatividad: 2, hablar: 1 }, ['espada'], 'isekai otro mundo invocado reencarnado'],
  ['Elegido de la Profecía', 'mil sagas de fantasía', { magia: 1, fuerza: 1, hablar: 1 }, ['espada larga'], 'elegido profecia destino heroe'],
  ['Domador de Bestias', 'entrenadores de criaturas', { hablar: 3 }, ['látigo', 'red'], 'mascotas bestias criaturas domar entrenar huevos'],
  ['Jinete de Dragones', 'leyendas de dragones', { hablar: 1, fuerza: 1, velocidad: 1 }, ['lanza de caballería'], 'dragon jinete volar fuego'],
  ['Cambiaformas', 'leyendas de licántropos', { fuerza: 1, velocidad: 1, sigilo: 1 }, ['garra de combate'], 'hombre lobo transformarse bestia luna'],
  ['Vampiro Noble', 'novelas de vampiros', { magia: 1, hablar: 1, sigilo: 1 }, ['estoque', 'cáliz'], 'vampiro sangre noche noble'],
  ['Ángel Caído', 'textos religiosos y sus leyendas', { magia: 2, fuerza: 1 }, ['espada', 'corona'], 'angel caido alas cielo rebelion'],
  ['Arcángel', 'tradiciones abrahámicas', { defensa: 2, magia: 1 }, ['espada larga', 'lanza'], 'arcangel juicio cielo alas luz'],
  ['Asura', 'mitologías hindú y budista', { fuerza: 3 }, ['espada colosal', 'chakram'], 'asura brazos furia guerra'],
  ['Avatar del Equilibrio', 'leyendas de elegidos de los elementos', { magia: 2, hablar: 1 }, ['bastón', 'abanico de guerra'], 'avatar cuatro elementos equilibrio'],
  ['Iluminado', 'tradiciones de meditación', { hablar: 2, defensa: 1 }, ['rosario', 'bō'], 'iluminacion paz meditar desapego'],
  ['Guerrero Azteca', 'mitología mexica', { fuerza: 2, velocidad: 1 }, ['macuahuitl', 'lanza'], 'azteca jaguar aguila guerrero sol'],
  ['Sacerdote de la Serpiente Emplumada', 'mitología mesoamericana', { magia: 2, hablar: 1 }, ['cetro', 'máscara ritual'], 'serpiente emplumada viento conocimiento'],
  ['Nahual', 'folclor mexicano', { sigilo: 2, magia: 1 }, ['garra de combate'], 'nahual transformarse animal noche'],
  ['Charro Negro', 'leyendas mexicanas', { hablar: 1, sigilo: 1, magia: 1 }, ['revólver', 'látigo'], 'charro leyenda pacto caballo noche'],
  ['Llorona', 'leyendas de Latinoamérica', { magia: 2, sigilo: 1 }, ['espejo maldito'], 'llanto rio fantasma lamento'],
  ['Luchador Enmascarado', 'lucha libre', { fuerza: 2, hablar: 1 }, ['silla', 'vendas de pelea'], 'luchador mascara lucha libre llave'],
  ['Cocinero de Batalla', 'animes de cocina', { objetos: 2, creatividad: 1 }, ['sartén', 'cucharón', 'cuchillo'], 'cocina chef sarten comida'],
  ['Mago de las Cartas', 'animes de juegos de cartas', { creatividad: 2, magia: 1 }, ['baraja de tarot'], 'cartas juego duelo apuestas'],
  ['Apostador', 'casinos y leyendas de tahúres', { hablar: 2, creatividad: 1 }, ['baraja de tarot', 'bolsa de monedas'], 'apuesta suerte dados casino'],
  ['Detective', 'novelas de misterio', { hablar: 2, objetos: 1 }, ['bastón', 'pistola'], 'detective misterio pistas deducir'],
  ['Espadachín del Fin', 'animes de espadachines', { velocidad: 2, fuerza: 1 }, ['katana', 'espada'], 'espada tres espadas corte'],
  ['Puño Estelar', 'animes de peleas', { fuerza: 2, velocidad: 1 }, ['guantelete'], 'poder pelea energia transformacion grito'],
  ['Shinigami', 'dioses de la muerte del anime', { magia: 1, velocidad: 1, sigilo: 1 }, ['guadaña', 'katana'], 'dios muerte almas guadaña'],
  ['Invocador', 'juegos de rol', { magia: 2, hablar: 1 }, ['pergamino de invocación', 'grimorio'], 'invocar criaturas llamado'],
  ['Titiritero', 'cuentos de marionetas', { creatividad: 2, objetos: 1 }, ['cuerda de estrangular'], 'marionetas hilos control'],
  ['Herrero de Guerra', 'dioses herreros', { fuerza: 1, objetos: 2 }, ['martillo', 'yunque con cadena'], 'herrero forja fabricar armas'],
  ['Sanadora', 'clérigos de los juegos de rol', { magia: 1, defensa: 1, hablar: 1 }, ['báculo', 'rosario'], 'curar sanar apoyo clerigo'],
  ['Templario Oscuro', 'órdenes caídas', { defensa: 2, magia: 1 }, ['mandoble', 'escudo de púas'], 'oscuro caballero corrupto'],
  ['Rey Bárbaro', 'novelas de espada y brujería', { fuerza: 3 }, ['espada colosal', 'hacha'], 'barbaro rey conquista musculo'],
  ['Arquero Élfico', 'fantasía clásica', { velocidad: 1, sigilo: 1, objetos: 1 }, ['arco largo'], 'elfo arco bosque flechas'],
  ['Guardián Enano', 'fantasía clásica', { defensa: 2, fuerza: 1 }, ['hacha de guerra', 'escudo'], 'enano montaña mina defender'],
  ['Hechicero de Sangre', 'magia prohibida', { magia: 2, fuerza: 1 }, ['daga', 'cáliz'], 'sangre sacrificio poder prohibido'],
  ['Profeta Ciego', 'oráculos antiguos', { magia: 1, hablar: 2 }, ['bastón', 'ojo de cristal'], 'profeta oraculo vision futuro'],
  ['Viajero del Tiempo', 'ciencia ficción', { creatividad: 2, magia: 1 }, ['reloj de arena'], 'tiempo viajar paradoja reloj'],
  ['Hacker de la Realidad', 'cyberpunk', { creatividad: 2, objetos: 1 }, ['teclado', 'pistola láser'], 'hacker codigo realidad virtual cyberpunk'],
  ['Superhéroe', 'cómics', { fuerza: 1, velocidad: 1, defensa: 1 }, ['puño americano'], 'heroe capa poderes salvar'],
  ['Villano Elegante', 'cómics y películas', { hablar: 2, creatividad: 1 }, ['bastón', 'paraguas'], 'villano plan elegante malvado'],
  ['Payaso del Caos', 'circos malditos', { creatividad: 2, sigilo: 1 }, ['bate', 'yoyo de guerra'], 'payaso caos risa circo'],
  ['Sobreviviente', 'historias de apocalipsis', { objetos: 2, defensa: 1 }, ['bate', 'motosierra', 'escopeta'], 'zombis apocalipsis sobrevivir'],
  ['Explorador de Ruinas', 'películas de aventuras', { objetos: 1, velocidad: 1, hablar: 1 }, ['látigo', 'revólver'], 'ruinas tesoro explorador trampas'],
  ['Caballero Dragón', 'leyendas de matadragones', { defensa: 1, fuerza: 2 }, ['lanza', 'escudo torre'], 'matadragones caballero dragon'],
  ['Señora de las Arañas', 'mitos de tejedoras', { sigilo: 2, objetos: 1 }, ['red', 'aguja envenenada'], 'arañas telaraña veneno tejer'],
  ['Hijo del Mar', 'dioses marinos', { magia: 2, fuerza: 1 }, ['tridente', 'arpón'], 'mar agua oceano tridente'],
  ['Danzante de Espadas', 'danzas guerreras', { velocidad: 2, creatividad: 1 }, ['cimitarra', 'abanico de guerra'], 'danza baile espadas gracia'],
  ['Guardián del Umbral', 'mitos de porteros del más allá', { defensa: 3 }, ['alabarda', 'pavés'], 'puerta guardian umbral proteger'],
  ['Slime Simbionte', 'de mi cosecha: el reino slime', { hablar: 2, creatividad: 1 }, ['gelatina de slime'], 'slime simbiosis emociones'],
  ['Hijo de la Casa Silenciosa', 'de mi cosecha: la figura de sombras', { sigilo: 2, magia: 1 }, ['abrecartas de oro', 'daga'], 'silencio sombra casa figura'],
  ['Cartógrafo de la Torre', 'de mi cosecha: los que mapean pisos', { objetos: 1, hablar: 1, creatividad: 1 }, ['compás', 'pluma que escribe destinos'], 'mapa pisos explorar cartografo'],
  ['Corrupto del Palomium', 'de mi cosecha: palomitas que se pasaron', { magia: 3 }, ['cristal de palomium'], 'palomium corrupcion poder'],
  ['Esqueleto Tahúr', 'de mi cosecha: el reino esqueleto', { hablar: 1, creatividad: 2 }, ['baraja de tarot', 'dados'], 'esqueleto apuesta casino'],
  ['Caminante del Desierto', 'de mi cosecha: el piso 3', { defensa: 1, objetos: 1, velocidad: 1 }, ['cimitarra', 'honda'], 'desierto arena calor oasis camello'],
  ['Pescador del Abismo', 'de mi cosecha: el pez del oasis', { objetos: 2, fuerza: 1 }, ['caña de pescar', 'arpón'], 'pescar pez abismo agua'],
];
const ORIGENES = ['de las Dunas', 'del Norte Helado', 'de la Ciudad Hundida', 'del Pueblo Quemado', 'de las Catacumbas', 'del Reino Slime', 'del Primer Pueblo', 'de la Montaña Hueca',
  'del Bosque que Susurra', 'de los Pisos Altos', 'del Mercado Negro', 'de la Isla Flotante', 'del Coliseo', 'del Gremio Perdido', 'de la Luna de Abajo', 'del Abismo', 'de la Torre Invertida',
  'del Valle de los Huesos', 'de las Mil Escaleras', 'del Lago de Espejos', 'del Imperio Caído', 'de la Selva de Cristal', 'del Mar de Arena', 'de las Minas Eternas', 'de la Casa Silenciosa',
  'del Cielo Roto', 'de la Ciénaga', 'de los Jardines Colgantes', 'del Faro Muerto', 'de la Tormenta Perpetua', 'del Ocaso', 'del Amanecer', 'de los Nueve Dioses', 'sin Nombre', 'de Nadie',
  'del Último Piso', 'de la Primera Fogata', 'de los Gemelos', 'de la Biblioteca Infinita', 'del Desierto de Vidrio', 'de la Nieve Roja', 'del Río de Lava', 'de la Ciudad de los Relojes',
  'de los Pantanos', 'de la Corte Esqueleto', 'de las Nubes', 'de las Raíces', 'del Volcán Dormido', 'de la Arena Negra', 'del Reino de Abajo'];
const RANGOS_PRE = ['Aprendiz', 'Novato', 'Iniciado', 'Escudero', 'Discípulo'];
const RANGOS_POST = ['Temido', 'Legendario', 'Supremo', 'Eterno', 'Sin Igual', 'de las Mil Batallas', 'que Venció a la Muerte', 'Inmortal'];
const PERDIDAS = ['tus padres mueren frente a ti', 'tu pueblo desaparece en una sola noche', 'tu mejor amigo te traiciona', 'pierdes a quien amabas', 'te expulsan de tu orden',
  'descubres que naciste con una maldición', 'te venden como esclavo', 'despiertas en la torre sin recuerdos', 'tu maestro muere protegiéndote', 'pierdes una apuesta que te cuesta todo'];
const GIROS = ['encuentras a alguien que cree en ti', 'descubres un poder que no pediste', 'juras venganza', 'decides proteger a los que no pueden', 'aprendes de tus enemigos',
  'haces un pacto que no debiste hacer', 'te vuelves leyenda sin quererlo', 'cargas con un secreto que nadie más sabe', 'subes la torre sin mirar atrás', 'te pierdes a ti mismo para salvar a otros'];
const FINALES = ['Mueres de viejo, rodeado de quienes salvaste.', 'Desapareces en un piso alto y nadie sabe más de ti.', 'Caes peleando contra algo que nadie más se atrevió a enfrentar.',
  'Te retiras a un pueblo y abres una tienda.', 'Dicen que todavía sigues vivo en algún piso.', 'Te sacrificas para cerrar una puerta que no debía abrirse.',
  'Lo ganas todo... y lo regalas.', 'Te vuelves parte de la torre.'];

export const ARQUETIPOS = A.length;
export const CLASES_GENERADAS = A.length * ORIGENES.length * 4; // 4 variantes por par

export function claseGenerada(n) {
  const k = ((Math.trunc(n) % CLASES_GENERADAS) + CLASES_GENERADAS) % CLASES_GENERADAS;
  const [base, fuente, estilo, armasBase, palabras] = A[k % A.length];
  const origen = ORIGENES[Math.floor(k / A.length) % ORIGENES.length];
  const az = semilla('clase', k);
  const extra = varios(TIPOS.filter((t) => !armasBase.includes(t.nombre)), 1, az).map((t) => t.nombre);
  const nombre = `${base} ${origen}`;
  const post = varios(RANGOS_POST, 2, az);
  const activas = [];
  while (activas.length < 5) { const h = habilidad(az); if (!activas.some((x) => x[0] === h[0])) activas.push(h); }
  const perdida = uno(PERDIDAS, az), giro = uno(GIROS, az);
  return {
    id: `g-${k}`,
    rangos: [`${uno(RANGOS_PRE, az)} ${base}`, nombre, `${base} ${post[0]}`, `${base} ${post[1]} ${origen}`, `Leyenda ${origen}`],
    armas: [...armasBase, ...extra],
    regalo: `${mayus(armasBase[0])} de principiante`,
    estilo,
    concepto: `${palabras} ${sinAcentos(origen)}`,
    inspiracion: fuente,
    activas,
    pasiva: [uno(['Sangre vieja', 'Lo que aprendió', 'Cicatriz', 'Instinto', 'Herencia'], az), uno(PASIVAS, az) + '.'],
    ultimate: [`${uno(FORMAS, az)} ${origen}`, uno(ULTIMATES, az) + '.'],
    historia: [
      `Eres un niño ${origen}. Un día ${perdida}. Lo recuerdas como si fuera hoy: el olor, el frío, el silencio después.`,
      `Años después ${giro}. Tus manos aprenden solas a usar tu ${armasBase[0]}. Por primera vez sientes que la torre te mira.`,
      `Te llaman ${base}. Los pueblos cuentan historias tuyas que no son ciertas, y las ciertas nadie se atreve a contarlas.`,
      `Llega el día que siempre temiste. Lo enfrentas. ${uno(FINALES, az)}`,
    ],
  };
}

// varias clases que encajan con un concepto (arma, idea o palabra)
export function clasesPorConcepto(concepto, n = 3) {
  const palabras = sinAcentos(concepto).split(/[^a-z0-9]+/).filter((p) => p.length > 2);
  if (!palabras.length) return [];
  const puntos = A.map((a, k) => {
    const texto = sinAcentos(`${a[0]} ${a[1]} ${a[3].join(' ')} ${a[4]}`);
    return [k, palabras.reduce((s, p) => s + (texto.includes(p) ? 1 : texto.includes(p.slice(0, 4)) ? 0.5 : 0), 0)];
  }).filter(([, p]) => p > 0).sort((x, y) => y[1] - x[1]);
  // si piden un arma que ningún arquetipo usa, se le da a los más cercanos
  return puntos.slice(0, n).map(([k], j) => claseGenerada(k + A.length * ((j * 7 + palabras[0].length) % ORIGENES.length)));
}

// clases al azar pero fijas para una persona y un piso (para la oferta del piso 0)
export function muestraDeClases(clave, n = 40) {
  const az = semilla('muestra', clave);
  return Array.from({ length: n }, () => claseGenerada(Math.floor(az() * CLASES_GENERADAS)));
}
