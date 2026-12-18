// ── Todo tiene historia (regla de Carlos) ─────────────────────────────────
// Enemigos, libros, armas y objetos: todo existe por algo. Estas tablas arman
// el porqué. Con semilla: el mismo nombre siempre trae la misma historia.
import { semilla, uno, mayus } from './semilla.js';

const ORIGENES_ENEMIGO = [
  'nació del palomium que se derramó cuando la torre se construyó',
  'era un aventurero que se quedó demasiado tiempo en este piso',
  'fue creado por un mago que quería un guardián y luego lo abandonó',
  'llegó persiguiendo a una presa que nunca alcanzó',
  'cuida algo que ya no recuerda qué era',
  'es el último de una especie que vivía aquí antes de la torre',
  'escapó de un piso más abajo y no sabe volver',
  'fue mascota de un pueblo que desapareció',
  'come los sueños de los que duermen en este piso',
  'nació de una pelea entre dos dioses elementales',
  'era un vendedor que hizo un mal trato con el palomium',
  'protege a sus crías escondidas cerca de aquí',
  'busca venganza contra los aventureros que mataron a su manada',
  'fue maldito por romper una promesa',
  'es el reflejo de algo que alguien temió mucho en este piso',
];
const MOTIVOS = [
  'Ataca porque tiene hambre.', 'Ataca porque cree que vienes a robarle.', 'Ataca porque así lo programaron.',
  'Ataca por miedo, aunque no lo parezca.', 'Ataca porque le recuerdas a alguien.', 'Ataca porque le pagaron.',
  'En el fondo sólo quiere que lo dejen en paz.', 'Lleva siglos sin hablar con nadie.', 'Le encantan las cosas brillantes.',
  'Odia el ruido.', 'Colecciona dientes de sus rivales.', 'Tararea una canción que nadie más conoce.',
];
const SECRETOS = [
  'Guarda un objeto de un aventurero famoso.', 'Si lo tratas bien, podría ser tu amigo.', 'Tiene una cicatriz de un arma legendaria.',
  'Sabe dónde están las escaleras.', 'Le teme al fuego más que a nada.', 'Su madre es mucho más grande que él.',
  'Fue humano alguna vez.', 'Lleva un mapa tatuado en la piel.', 'No es tan fuerte como parece.', 'Es mucho más listo de lo que aparenta.',
];

export function historiaEnemigo(nombre, piso = 1) {
  const az = semilla('enemigo', nombre, piso);
  return `${mayus(nombre)} ${uno(ORIGENES_ENEMIGO, az)}. ${uno(MOTIVOS, az)} ${uno(SECRETOS, az)}`;
}

const TEMAS_LIBRO = ['la caída del primer reino', 'cómo domar un slime', 'los nueve dioses elementales', 'recetas con palomium', 'un amor imposible entre un orco y una elfa',
  'el aventurero que subió sin armas', 'los pisos que nadie ha visto', 'la guerra de los pueblos gemelos', 'cómo sobrevivir a un zombi', 'la figura de sombras de la casa',
  'el idioma de las bestias', 'las apuestas de los esqueletos', 'el mapa de las catacumbas', 'la corrupción del palomium', 'un diario de alguien que murió en el piso 4'];
const AUTORES = ['un slime morado', 'una sacerdotisa sin nombre', 'un enano borracho', 'un aventurero retirado', 'el bibliotecario del reino slime', 'un niño de un pueblo perdido',
  'un esqueleto apostador', 'alguien que firmó con sangre', 'tres hermanos que no se ponían de acuerdo', 'un dragón aburrido'];
const ESTADOS = ['con páginas arrancadas', 'escrito en un idioma que cambia al leerlo', 'con dibujos en los márgenes', 'manchado de algo verde', 'que huele a canela',
  'con una dedicatoria triste en la primera página', 'perfectamente conservado', 'que se cierra solo si no te gusta lo que lees'];

export function libro(az) {
  const tema = uno(TEMAS_LIBRO, az);
  return { titulo: `Sobre ${tema}`, texto: `Un libro sobre ${tema}, escrito por ${uno(AUTORES, az)}, ${uno(ESTADOS, az)}.` };
}

const FORJADORES = ['un herrero enano que nunca firmó su trabajo', 'una elfa que forjaba sólo en luna llena', 'un orco que perdió la vista forjándola', 'un esqueleto que la ganó en una apuesta',
  'un dios menor aburrido', 'una niña que aprendió sola', 'un gremio de alquimistas', 'el rey slime, con un pedazo de sí mismo', 'un aventurero antes de morir', 'nadie sabe quién',
  'una cofradía de ladrones', 'un monje que juró no volver a usarla', 'un mecánico loco de un piso alto', 'una bruja que la cambió por un recuerdo'];
const SUCESOS = ['mató a un jefe de piso', 'fue enterrada con su dueño y alguien la desenterró', 'cambió de manos en cien apuestas', 'salvó un pueblo entero',
  'estuvo cien años clavada en una piedra', 'la usaron para cocinar en una boda', 'traicionó a su primer dueño', 'cayó del cielo de un piso', 'sobrevivió a la caída de un reino',
  'la escondieron en la boca de un pez gigante', 'nunca ha perdido un duelo', 'la usaron una sola vez y la guardaron por miedo'];

export function historiaObjeto(nombre, n = 0) {
  const az = semilla('objeto', nombre, n);
  return `La hizo ${uno(FORJADORES, az)}. Dicen que ${uno(SUCESOS, az)}.`;
}
