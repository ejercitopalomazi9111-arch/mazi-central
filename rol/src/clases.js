// ── Las clases de La Torre ────────────────────────────────────────────────
// Cada clase es la historia de un aventurero antiguo que murió, se retiró o
// dejó su marca (reglas de Carlos). Se ofrecen en el piso 0 al vencer a un
// jefe: las 3 que mejor encajan con cómo ha jugado cada quien.
//
// Al mejorar, la clase sube de rango y el jugador VIVE un pedazo de su
// historia (capítulo), sin que se la narren de golpe.
//
// Para agregar una clase basta con sumar un objeto a CLASES. Están inspiradas
// en arquetipos de videojuegos, animes, películas y series, con nombres propios.
// «estilo» dice qué forma de jugar la atrae (ver M.estilo): fuerza, magia,
// objetos, defensa, hablar, creatividad, velocidad, sigilo.

export const CLASES = [
  {
    id: 'rey-ladron',
    rangos: ['Bandido', 'Ladrón del Callejón', 'Asesino del Clan', 'Bandido Temido', 'Rey Ladrón'],
    armas: ['daga', 'cuchillo'],
    regalo: 'Daga de bandido',
    estilo: { sigilo: 2, velocidad: 2, objetos: 1 },
    concepto: 'ladrón, asesino, sigilo, robar, rapidez, venganza',
    activas: [
      ['Mano ligera', 'Roba un objeto equipado del enemigo sin que se dé cuenta.'],
      ['Paso de sombra', 'Desapareces y reapareces detrás de tu objetivo.'],
      ['Corte del callejón', 'Ataque doble con dagas: el segundo golpe ignora la resistencia.'],
      ['Bomba de humo', 'Nadie te puede apuntar hasta tu siguiente turno.'],
      ['Marca del clan', 'Marcas a un enemigo: tus golpes contra él hacen +50 %.'],
    ],
    pasiva: ['Nadie me quiso', 'Mientras menos aliados en pie, más velocidad y suerte tienes.'],
    ultimate: ['El reino es mío', 'Por un turno, cada enemigo que caiga te deja su mejor objeto y te da otro ataque.'],
    historia: [
      'Hace frío. Tienes ocho años y el callejón huele a lluvia vieja. Las botas de los guardias pasan frente a ti y nadie te mira: tu raza no les gusta. Un guardia se detiene. Deja una manta, pan y una caja de madera para que no duermas en el suelo. No dice nada. Vuelve al día siguiente.',
      'El guardia llega una noche sangrando. No era guardia. Te toma la mano y te dice que va a morir, que ese reino necesita a alguien que lo saque adelante aunque cueste cosas negras. «Es mi último deseo», dice. Asientes. Al amanecer, una chica de tu edad con capa oscura aparece en la entrada del callejón: «Él me mandó por ti».',
      'Aprendes a moverte sin ruido, a cortar donde duele, a robar antes de que te vean. Ella se ríe cuando fallas y te venda las manos cuando sangras. Creces. Te das cuenta de que la miras distinto. Una noche vuelves de un encargo y el escondite está en silencio. Demasiado silencio. El clan enemigo llegó primero. Ella está en el suelo.',
      'No recuerdas esa noche, sólo el después. Calles enteras en silencio. El castillo abierto. Los guardias que te escupían, de rodillas. Te sientas en el trono porque nadie más se atreve. Lo haces prosperar. Mueres de viejo, y en el reino todavía cuentan que empezaste robando pan.',
    ],
  },
  {
    id: 'nigromante-invierno',
    rangos: ['Aprendiz de Huesos', 'Velador de Tumbas', 'Nigromante', 'Señor del Último Invierno', 'Puerta del Inframundo'],
    armas: ['baston', 'guadana'],
    regalo: 'Bastón de hueso',
    estilo: { magia: 2, creatividad: 1, objetos: 1 },
    concepto: 'muertos, revivir, inframundo, oscuridad, invocar, magia',
    activas: [
      ['Levantar caído', 'Un enemigo derrotado se levanta un rato y pelea a tu lado.'],
      ['Toque del invierno', 'Congela la sangre: el objetivo pierde velocidad dos turnos.'],
      ['Muro de huesos', 'Levantas un muro que aguanta un golpe por un aliado.'],
      ['Susurro de tumba', 'Le preguntas una cosa a un muerto del piso. Contesta la verdad.'],
      ['Cosecha', 'Absorbes vida de todos los enemigos heridos.'],
    ],
    pasiva: ['Nadie se va del todo', 'Cada enemigo que cae cerca de ti te da 1 de maná.'],
    ultimate: ['Abrir el inframundo', 'Se abre una grieta: todos los caídos del combate se levantan a pelear por ti tres turnos.'],
    historia: [
      'Eres curandera en una aldea de nieve. La fiebre llega en invierno y tus hierbas no alcanzan. Cuentas los techos con humo cada mañana. Cada día hay menos.',
      'Encuentras un libro bajo el hielo del lago. Habla de una puerta que no debe abrirse. Esa noche entierras a tu hermano.',
      'Lo abres. Él vuelve: frío, callado, pero vuelve. Luego los demás. La aldea tiene gente otra vez, aunque ya nadie respira.',
      'Los aventureros llegan a quemar la aldea de los muertos. Tú te paras frente a la puerta abierta y no los dejas pasar. Dicen que todavía sigue abierta, en algún piso, y que tú la cuidas.',
    ],
  },
  {
    id: 'espadachin-mil-cortes',
    rangos: ['Espadachín', 'Espada Errante', 'Filo del Viento', 'Maestro de los Mil Cortes', 'El que Cortó la Estrella'],
    armas: ['espada', 'katana'],
    regalo: 'Espada de práctica',
    estilo: { fuerza: 1, velocidad: 2, creatividad: 2 },
    concepto: 'espada, duelo, velocidad, honor, cortes',
    activas: [
      ['Desenvaine', 'El primer ataque del combate siempre va primero y hace doble daño.'],
      ['Mil cortes', 'Divides tu ataque en muchos cortes pequeños: imposible de bloquear del todo.'],
      ['Contra', 'Si te atacan cuerpo a cuerpo, devuelves la mitad del daño.'],
      ['Corte al aire', 'Tu corte viaja lejos y alcanza a quien esté a distancia.'],
      ['Postura del río', 'Este turno esquivas todo lo que no sea un crítico.'],
    ],
    pasiva: ['Una sola hoja', 'Con una sola espada y nada en la otra mano, +20 % de daño.'],
    ultimate: ['Cortar la estrella', 'Un corte que parte lo que sea: armaduras, barreras y hechizos incluidos.'],
    historia: [
      'Una estrella cae sobre tu pueblo cuando eres niño. Tu maestro sale con su espada y la parte en dos antes de que toque el suelo. Él muere esa noche.',
      'Practicas el mismo corte diez mil veces al día, bajo la lluvia, hasta que el agua se abre antes de tocar la hoja.',
      'Te retan cien espadachines. Ganas noventa y nueve. El último te deja una cicatriz y te pregunta para qué cortas.',
      'Otra estrella cae. Ya eres viejo. Sales con tu espada y entiendes al fin la respuesta.',
    ],
  },
  {
    id: 'caballero-juramento-roto',
    rangos: ['Escudero', 'Caballero', 'Caballero Sin Señor', 'Juramento Roto', 'Muralla Viviente'],
    armas: ['espada', 'escudo', 'lanza'],
    regalo: 'Escudo de madera reforzada',
    estilo: { defensa: 3, fuerza: 1 },
    concepto: 'proteger, escudo, defensa, tanque, honor',
    activas: [
      ['Provocar', 'Todos los enemigos te atacan a ti el siguiente turno.'],
      ['Escudo alzado', 'Bloqueas por completo un ataque dirigido a un aliado.'],
      ['Carga', 'Corres y derribas a tu objetivo: pierde su siguiente acción.'],
      ['Juramento', 'Eliges a un aliado: mientras estés en pie, no puede caer.'],
      ['Golpe de escudo', 'Aturde y rompe la postura de defensa del enemigo.'],
    ],
    pasiva: ['Aún de pie', 'La primera vez que caerías en un combate, te quedas con 1 de vida.'],
    ultimate: ['Muralla', 'Tres turnos en los que ningún aliado detrás de ti recibe daño.'],
    historia: [
      'Juras proteger al rey con tu vida. Tienes dieciséis años y la armadura te queda grande.',
      'El rey ordena quemar un pueblo rebelde. Ves a una niña en una ventana.',
      'Rompes tu juramento. La sacas de ahí y das la espalda a tu señor. Te declaran traidor.',
      'Durante años proteges caminos y pueblos sin escudo de armas. Mueres frente a la puerta de un orfanato. Ninguno de los niños de adentro sale herido.',
    ],
  },
  {
    id: 'arquera-viento',
    rangos: ['Cazadora', 'Arquera', 'Ojo de Halcón', 'Arquera del Viento Cortante', 'La Flecha que No Cae'],
    armas: ['arco', 'ballesta'],
    regalo: 'Arco corto',
    estilo: { velocidad: 1, objetos: 1, magia: 1, sigilo: 1 },
    concepto: 'arco, distancia, flechas, viento, precisión',
    activas: [
      ['Disparo certero', 'Este disparo no falla.'],
      ['Lluvia de flechas', 'Golpea a todos los enemigos un poco.'],
      ['Flecha de viento', 'La flecha dobla esquinas y alcanza a quien se esconde.'],
      ['Trampa', 'Dejas una trampa: el primero que se acerque queda atrapado.'],
      ['Salto atrás', 'Disparas y te alejas: nadie te alcanza cuerpo a cuerpo este turno.'],
    ],
    pasiva: ['El viento me ayuda', 'Tus flechas no se gastan con un carcaj; sin él, la mitad vuelven a ti.'],
    ultimate: ['La flecha que no cae', 'Una flecha que sigue a su objetivo por todo el piso hasta darle.'],
    historia: [
      'Tu padre te enseña a cazar en un bosque donde el viento habla.',
      'Una bestia destruye el bosque. Disparas y fallas. Él no falla, y muere.',
      'Pasas años escuchando el viento hasta que te dice dónde va a estar todo.',
      'Encuentras a la bestia. Disparas una sola flecha. Dicen que todavía vuela.',
    ],
  },
  {
    id: 'puno-celeste',
    rangos: ['Novicio', 'Monje', 'Puño de Piedra', 'Puño Celeste', 'El que No Necesitó Pelear'],
    armas: ['punos', 'guantelete'],
    regalo: 'Vendas de monje',
    estilo: { hablar: 2, velocidad: 1, defensa: 1 },
    concepto: 'puños, monje, paz, hablar, cuerpo a cuerpo, meditación',
    activas: [
      ['Ráfaga', 'Cinco golpes rapidísimos.'],
      ['Palma serena', 'Calmas a un enemigo: deja de atacar un turno y es más fácil hacerlo tu amigo.'],
      ['Desviar', 'Rediriges un ataque hacia otro enemigo.'],
      ['Meditar', 'Recuperas vida y maná este turno.'],
      ['Golpe al centro', 'Ignora la armadura y quita resistencia.'],
    ],
    pasiva: ['Manos vacías', 'Sin armas haces daño como si tuvieras una buena.'],
    ultimate: ['Cielo abierto', 'Ningún enemigo puede atacar un turno; los que puedan, se rinden o se vuelven amigos.'],
    historia: [
      'Llegas al monasterio peleando con todos. Te dan una escoba.',
      'Barres el patio cinco años. Un día notas que esquivas las hojas antes de que caigan.',
      'Un ejército llega al monasterio. Sales solo.',
      'Hablas con su general toda la noche. Al amanecer, se van. Nadie peleó.',
    ],
  },
  {
    id: 'alquimista-errante',
    rangos: ['Ayudante de Botica', 'Alquimista', 'Alquimista Errante', 'Maestra de Transmutación', 'La Piedra Viva'],
    armas: ['frasco', 'daga'],
    regalo: 'Juego de frascos',
    estilo: { objetos: 3, creatividad: 1 },
    concepto: 'pociones, alquimia, objetos, fabricar, materiales, bombas',
    activas: [
      ['Lanzar frasco', 'Una poción explosiva del elemento que elijas.'],
      ['Mezcla rápida', 'Usas dos objetos más este turno sin prueba de destreza.'],
      ['Transmutar', 'Conviertes un material en otro del mismo valor.'],
      ['Antídoto', 'Quitas veneno, sangrado o quemadura a un aliado.'],
      ['Niebla ácida', 'Una nube que baja la resistencia de todos los enemigos.'],
    ],
    pasiva: ['Nada se desperdicia', 'Tus pociones curan y dañan el doble y a veces no se gastan.'],
    ultimate: ['Gran obra', 'Fabricas en un instante cualquier objeto con los materiales que traigas.'],
    historia: [
      'La botica de tu abuela huele a canela y azufre. Ella te deja mezclar sólo lo que no explota.',
      'Explota. Te corren del pueblo. Te llevas los cuadernos.',
      'Cruzas pisos vendiendo pociones a cambio de recetas. Una de ellas habla de una piedra.',
      'La haces. Te das cuenta de que la piedra eres tú. Sigues caminando.',
    ],
  },
  {
    id: 'domadora-bestias',
    rangos: ['Cuidadora', 'Domadora', 'Amiga de las Bestias', 'Señora de la Manada', 'Corazón Salvaje'],
    armas: ['latigo', 'lanza'],
    regalo: 'Látigo de cuero',
    estilo: { hablar: 3, objetos: 1 },
    concepto: 'mascotas, bestias, amistad, enemigos aliados, huevos, invocar',
    activas: [
      ['Llamar compañero', 'Tu mascota o aliado más fuerte llega al combate.'],
      ['Lenguaje salvaje', 'Hablas con cualquier bestia: hacerte su amiga es mucho más fácil.'],
      ['Orden de ataque', 'Todos tus aliados atacan juntos.'],
      ['Domar', 'Una bestia debilitada se vuelve tu aliada.'],
      ['Rugido', 'Los enemigos pequeños huyen.'],
    ],
    pasiva: ['Nunca sola', 'Cada aliado que tengas te da +1 a todo.'],
    ultimate: ['Estampida', 'Todas las bestias amigas que tengas en la torre llegan a pelear.'],
    historia: [
      'Encuentras un huevo tibio en el lodo. Lo cuidas en tu cama.',
      'Lo que nace es enorme y te sigue a todos lados. El pueblo lo quiere matar.',
      'Te vas con él. En el camino se les unen otros.',
      'Cuando caes, dicen que la manada cuidó tu cuerpo un año entero.',
    ],
  },
  {
    id: 'berserker-sangre',
    rangos: ['Guerrero', 'Furia', 'Berserker', 'Berserker de Sangre', 'El que No Dejaba de Pelear'],
    armas: ['hacha', 'martillo'],
    regalo: 'Hacha de leñador',
    estilo: { fuerza: 3 },
    concepto: 'fuerza, furia, hacha, martillo, sangre, daño',
    activas: [
      ['Furia', 'Doble fuerza dos turnos, pero no puedes defenderte.'],
      ['Golpe que tumba', 'Un golpe tan fuerte que derriba al enemigo.'],
      ['Sed de sangre', 'Lo que dañes, te cura la mitad.'],
      ['Giro', 'Golpeas a todos los que estén cerca.'],
      ['Grito de guerra', 'Tus aliados hacen +30 % de daño este turno.'],
    ],
    pasiva: ['Entre más duele', 'Mientras menos vida tengas, más daño haces.'],
    ultimate: ['No dejar de pelear', 'Por tres turnos no puedes caer, pase lo que pase.'],
    historia: [
      'Tu tribu pelea por todo, y tú eres el que más.',
      'Pierdes el control en una batalla. Cuando despiertas, ganaste solo. Tus amigos te tienen miedo.',
      'Te alejas para no lastimarlos. Peleas sólo contra lo que nadie más puede.',
      'Te encuentran de pie después de la última batalla, sin vida, todavía con el hacha en la mano.',
    ],
  },
  {
    id: 'bardo-ultima-cancion',
    rangos: ['Juglar', 'Bardo', 'Voz de la Taberna', 'Bardo de la Última Canción', 'La Canción que la Torre Recuerda'],
    armas: ['laud', 'flauta', 'estoque'],
    regalo: 'Laúd viejo',
    estilo: { hablar: 2, creatividad: 2 },
    concepto: 'música, apoyo, suerte, hablar, inspirar, historias',
    activas: [
      ['Canción de valor', 'Tus aliados ganan suerte y creatividad.'],
      ['Burla', 'El enemigo se enoja y falla más.'],
      ['Nana', 'Duerme a un enemigo un turno.'],
      ['Contar la historia', 'Todos en el pueblo conocen tu hazaña: +fama.'],
      ['Nota rota', 'Un sonido que rompe cristales, barreras y concentración.'],
    ],
    pasiva: ['Todo tiene una historia', 'Cuando exploras, encuentras más cosas y mejores.'],
    ultimate: ['La última canción', 'Los aliados caídos se levantan con la mitad de vida.'],
    historia: [
      'En la torre no hay sonido al principio. Tú recuerdas cómo sonaba tu casa.',
      'Haces tu primera canción con un hueso y una cuerda. La gente llora.',
      'Viajas contando las hazañas de otros. Nadie cuenta las tuyas.',
      'En tu último concierto canta toda la torre. Todavía hay pisos donde se oye.',
    ],
  },
  {
    id: 'guardian-montana',
    rangos: ['Picapedrero', 'Guardián', 'Roca Andante', 'Guardián de la Montaña', 'La Montaña Misma'],
    armas: ['martillo', 'escudo', 'pico'],
    regalo: 'Martillo de piedra',
    estilo: { defensa: 2, fuerza: 2 },
    concepto: 'tierra, martillo, resistencia, montaña, construir',
    activas: [
      ['Temblor', 'Todos los enemigos caen al suelo.'],
      ['Piel de piedra', 'Tu resistencia se duplica dos turnos.'],
      ['Muro de tierra', 'Levantas una pared donde quieras.'],
      ['Martillazo', 'Rompe armaduras y escudos.'],
      ['Forjar en batalla', 'Reparas un objeto de un aliado en pleno combate.'],
    ],
    pasiva: ['Raíces', 'Nada te puede mover de donde estás parado.'],
    ultimate: ['La montaña despierta', 'El piso entero tiembla a tu favor tres turnos.'],
    historia: [
      'Picas piedra en una mina que nunca termina.',
      'La mina se derrumba con todos adentro. Sostienes el techo con la espalda.',
      'Salen todos. Tú te quedas un poco más, hasta que la montaña te acepta.',
      'Dicen que en ese piso hay una montaña con forma de alguien que sigue sosteniendo algo.',
    ],
  },
  {
    id: 'hechicero-nueve',
    rangos: ['Estudiante', 'Mago', 'Hechicero', 'Hechicero de los Nueve', 'El que Habló con los Dioses'],
    armas: ['baculo', 'libro', 'varita'],
    regalo: 'Varita de aprendiz',
    estilo: { magia: 3, creatividad: 1 },
    concepto: 'magia, elementos, hechizos, dioses, maná, palomium',
    activas: [
      ['Mezclar elementos', 'Un hechizo de dos elementos a la vez.'],
      ['Contrahechizo', 'Anulas la siguiente magia del enemigo.'],
      ['Pozo de maná', 'Recuperas maná de golpe.'],
      ['Escudo arcano', 'Una barrera que se come el siguiente golpe.'],
      ['Tormenta', 'Golpea a todos con tu elemento.'],
    ],
    pasiva: ['Los nueve me escuchan', 'Usar un elemento sube su afinidad el doble.'],
    ultimate: ['Voz de los dioses', 'Por un turno usas los 9 elementos a la vez.'],
    historia: [
      'Lees todos los libros de la biblioteca de tu ciudad. Te aburres.',
      'Vas a ver a un dios para pedirle su elemento. Te pide un recuerdo a cambio. Se lo das.',
      'Vas por los nueve. Cada vez recuerdas menos de dónde vienes.',
      'Al final hablas con todos a la vez. Ya no recuerdas tu nombre, pero ellos sí.',
    ],
  },
];

import { claseGenerada, clasesPorConcepto, muestraDeClases, CLASES_GENERADAS } from './generador.js';

const sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// las de CLASES las escribí a mano; las «g-1234» salen del generador (miles)
export const buscarClasePorId = (id) => {
  const m = /^g-(\d+)$/.exec(String(id || '').trim());
  if (m) return Number(m[1]) < CLASES_GENERADAS ? claseGenerada(Number(m[1])) : null;
  return CLASES.find((c) => c.id === id) || null;
};
export const nombreClase = (c, rango = 1) => c.rangos[Math.min(rango, c.rangos.length) - 1];

// Rangos de historia (como en Lector Omnisciente, reglas del día 4): histórico,
// narrativo (fábula) y mítico, cada uno con recién ascendido y veterano. Arriba
// de todo, «una sola historia».
export const GRADOS = ['histórico (recién ascendido)', 'histórico (veterano)', 'narrativo (recién ascendido)', 'narrativo (veterano)', 'mítico (recién ascendido)', 'mítico (veterano)', 'una sola historia'];
export const RANGO_MAX = GRADOS.length;
export const gradoDe = (rango = 1) => GRADOS[Math.max(1, Math.min(RANGO_MAX, rango)) - 1];

// 18 dic (Carlos): el grado sale del PESO de tu historia, no sólo de subir de
// rango. Para cruzar de un grado al siguiente (histórico → narrativo → mítico →
// una sola historia) tu historia tiene que pesar lo suficiente: jefes vencidos,
// hazañas que el narrador reconoce, encargos cumplidos. Si no pesa, te quedas
// como veterano de tu grado aunque mejores.
export const PESO_PARA = { 3: 150, 5: 600, 7: 2000 };
// 0 histórico, 1 narrativo, 2 mítico, 3 una sola historia
export const nivelGrado = (rango = 1) => (rango >= 7 ? 3 : rango >= 5 ? 2 : rango >= 3 ? 1 : 0);
// Un grado alto pesa demasiado para los pisos bajos: ahí sólo baja una forma
// reducida de su poder.
export const PISO_PLENO = [0, 20, 50, 100];
export const PODER_GRADO = [1, 1.15, 1.35, 1.6];
export const FORMA_REDUCIDA = 0.8;
export function poderDeGrado(rango, piso) {
  const n = nivelGrado(rango);
  if (n === 0) return { mult: 1, reducida: false };
  return piso < PISO_PLENO[n] ? { mult: FORMA_REDUCIDA, reducida: true } : { mult: PODER_GRADO[n], reducida: false };
}

// Las 3 clases básicas que mejor encajan con cómo jugó (estilo) y sus atributos.
export function ofrecerClases(f) {
  const e = f.estilo || {};
  const total = Object.values(e).reduce((a, b) => a + b, 0) || 1;
  const at = f.atributos || {};
  const deAtributos = { fuerza: at.fuerza, velocidad: at.velocidad, magia: at.mana, defensa: at.resistencia, sigilo: at.destreza, hablar: at.suerte, objetos: at.destreza, creatividad: at.suerte };
  const puntaje = (c) => Object.entries(c.estilo).reduce((s, [k, w]) => s + w * ((e[k] || 0) / total * 3 + (deAtributos[k] || 0) / 50), 0);
  const pool = [...CLASES, ...muestraDeClases(`${f.nombre}|${f.piso}`)];
  const vistos = new Set();
  return pool.sort((a, b) => puntaje(b) - puntaje(a) || a.id.localeCompare(b.id))
    .filter((c) => { const base = c.rangos[1].split(' ')[0]; if (vistos.has(base)) return false; vistos.add(base); return true; })
    .slice(0, 3);
}

// Si no le convencen: busca por arma o concepto (o lo más parecido).
export function buscarClases(concepto) {
  const palabras = sinAcentos(concepto).split(/[^a-z0-9]+/).filter((p) => p.length > 2);
  if (!palabras.length) return [];
  const puntaje = (c) => {
    const texto = sinAcentos([c.id, ...c.rangos, ...c.armas, c.concepto, ...c.activas.flat(), ...c.pasiva, ...c.ultimate].join(' '));
    return palabras.reduce((s, p) => s + (texto.includes(p) ? 1 : texto.includes(p.slice(0, 4)) ? 0.5 : 0), 0);
  };
  const hechas = CLASES.map((c) => [c, puntaje(c)]).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  return [...hechas, ...clasesPorConcepto(concepto, 3)].slice(0, 3);
}

export function textoClase(c, rango = 1) {
  return [
    `**${nombreClase(c, rango)}** · grado ${gradoDe(rango)} · armas: ${c.armas.join(', ')}${c.inspiracion ? ` · inspirada en ${c.inspiracion}` : ''}`,
    ...c.activas.map(([n, d]) => `· ${n}: ${d}`),
    `Pasiva — ${c.pasiva[0]}: ${c.pasiva[1]}`,
    `Ultimate — ${c.ultimate[0]}: ${c.ultimate[1]}`,
  ].join('\n');
}
