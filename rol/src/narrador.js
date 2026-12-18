// ── El narrador automático de La Torre ────────────────────────────────────
// Cuando Carlos no está, el bot narra solo con estas tablas. Regla del
// juego: TODO TIENE ALGO. Cada hallazgo trae un trasfondo y una pista, y
// a veces un objeto. Cuando Carlos narra, esto pasa a segundo plano y sólo
// le sirve de inspiración (/narrador idea).
//
// Para agregar contenido basta con sumar líneas a las listas: el bot las
// combina, así que unas pocas líneas dan miles de resultados distintos.
import { tirarDado, REGLAS } from './motor.js';

export const TABLAS = {
  lugares: [
    'un bosque de árboles de cristal que zumban cuando sopla el viento',
    'las ruinas de una biblioteca cuyas páginas flotan como hojas secas',
    'un mercado abandonado donde las balanzas siguen pesando algo invisible',
    'una playa de arena negra con conchas que susurran nombres',
    'un puente colgante sobre un abismo que huele a palomium quemado',
    'un pueblo de casas al revés, con las chimeneas hacia el suelo',
    'una cueva cuyas paredes laten despacio, como un corazón dormido',
    'un campo de flores que se cierran cuando alguien miente cerca',
    'una torre de vigilancia dentro de la torre, con la escalera rota',
    'un lago congelado con siluetas atrapadas bajo el hielo',
    'una forja apagada con el yunque todavía tibio',
    'un jardín de estatuas que no estaban ahí hace un momento',
  ],
  objetos: [
    'una daga con la hoja astillada', 'una llave de hueso', 'un amuleto de cobre ennegrecido', 'un diario sin tapas',
    'una brújula que no apunta al norte', 'un frasco con humo que se mueve solo', 'una moneda de un reino que no existe',
    'un guante de cuero de una sola garra', 'una flauta tallada en coral', 'un anillo partido a la mitad',
    'una lámpara sin mecha que aún da luz', 'un mapa de un piso que nadie ha visitado',
  ],
  origenes: [
    'perteneció a un secuestrado que llegó antes que tú',
    'la forjó alguien que intentó escapar de la torre',
    'fue un regalo entre dos amantes de razas enemigas',
    'la usaba un guardia que nunca terminó su turno',
    'está hecha con palomium cristalizado de un piso caído',
    'la dejó un niño que juraba que la torre le hablaba',
    'era la ofrenda de un templo que ya no existe',
    'la escondió un darkita para que nadie le cobrara de más por ella',
    'la bendijo una palomita antes de que su aureola se rompiera',
    'llegó flotando desde un piso de arriba',
  ],
  detalles: [
    'tiene un nombre grabado que se borra cuando lo lees en voz alta',
    'huele a sal aunque estás lejos del mar',
    'vibra un poco cuando te acercas a una puerta',
    'tiene una mancha de sangre seca que no se quita',
    'está tibia, como si alguien la acabara de soltar',
    'brilla débil con el color de un elemento',
    'trae una nota doblada: «no confíes en la escalera»',
    'tiene marcas de dientes de algo muy grande',
  ],
  eventos: [
    'Escuchas pasos que se detienen cuando tú te detienes.',
    'Una voz pide ayuda desde algún lugar cercano.',
    'El suelo tiembla y algo se abre a unos metros.',
    'Una criatura pequeña te observa y huye con algo brillante.',
    'El aire se llena de palomium y por un momento todo se ve en otro color.',
    'Encuentras huellas frescas que no son de ninguna raza que conozcas.',
    'Una puerta que no estaba ahí se entreabre.',
    'Un aventurero herido descansa junto a una fogata apagada.',
  ],
  pnj: {
    oficios: ['mercader', 'guardia', 'ermitaño', 'cazadora', 'alquimista', 'niño perdido', 'cartógrafa', 'herrero', 'sacerdotisa', 'ladrón'],
    rasgos: ['cojea de una pierna', 'habla en susurros', 'tiene un ojo de cristal', 'se ríe de todo', 'no deja de mirar arriba', 'lleva una cicatriz de quemadura', 'colecciona dientes', 'tararea siempre la misma canción'],
    secretos: [
      'sabe dónde está la escalera al siguiente piso',
      'le debe dinero a alguien peligroso',
      'fue secuestrado igual que tú y finge ser de aquí',
      'es espía de otro pueblo',
      'esconde un objeto de palomium puro',
      'busca a su hermana, perdida en un piso de abajo',
    ],
  },
};

const uno = (lista, azar) => lista[tirarDado(lista.length, azar) - 1];
const razas = () => Object.keys(REGLAS.razas);

// Algo con trasfondo: lo que da el juego cuando revisas cualquier cosa.
export function hallazgo(azar = Math.random) {
  const objeto = uno(TABLAS.objetos, azar);
  return { objeto, texto: `${objeto[0].toUpperCase() + objeto.slice(1)}: ${uno(TABLAS.origenes, azar)}; ${uno(TABLAS.detalles, azar)}.` };
}

export function personaje(azar = Math.random) {
  const P = TABLAS.pnj;
  return `Un ${uno(razas(), azar)} (${uno(P.oficios, azar)}) que ${uno(P.rasgos, azar)}. Secreto: ${uno(P.secretos, azar)}.`;
}

// Exploración narrada sola: un lugar, un evento y, con suerte, un hallazgo.
// La suerte del personaje sube la probabilidad de encontrar algo.
export function explorar(ficha, azar = Math.random) {
  const lugar = uno(TABLAS.lugares, azar);
  const evento = uno(TABLAS.eventos, azar);
  const dado = tirarDado(20, azar);
  const total = dado + (ficha.atributos.suerte || 0);
  const encuentra = dado === 20 || (dado !== 1 && total >= 12);
  const h = encuentra ? hallazgo(azar) : null;
  const lineas = [
    `**${ficha.nombre}** explora el piso ${ficha.piso} y llega a ${lugar}.`,
    evento,
    `Suerte: d20 (${dado}) + ${ficha.atributos.suerte || 0} = ${total} contra 12 → ${encuentra ? 'encuentra algo.' : 'no encuentra nada esta vez.'}`,
  ];
  if (h) lineas.push(`🔎 ${h.texto}`);
  return { texto: lineas.join('\n'), objeto: h?.objeto || null };
}

// ── Botín y pactos ────────────────────────────────────────────────────────
// Lo que suelta un enemigo depende de él: sus partes y lo que traía encima.
export const BOTIN = {
  partes: ['Colmillo', 'Garra', 'Piel', 'Hueso', 'Escama', 'Ojo', 'Corazón', 'Cuerno', 'Pluma', 'Sangre'],
  cosas: ['Monedas viejas', 'Poción rota', 'Daga oxidada', 'Mapa rasgado', 'Anillo sin piedra', 'Fragmento de palomium', 'Pergamino ilegible', 'Madera', 'Hierro', 'Cuerda'],
};

export function botin(enemigo, cantidad, azar = Math.random) {
  const sale = new Set();
  const base = String(enemigo.nombre).replace(/^Manada de /i, '').split(' ').slice(0, 3).join(' ');
  for (let k = 0; k < cantidad * 3 && sale.size < cantidad; k++) {
    sale.add(azar() < 0.6 ? `${uno(BOTIN.partes, azar)} de ${base}` : uno(BOTIN.cosas, azar));
  }
  return [...sale].map((x) => x.slice(0, 40));
}

// Lo que piden los dioses de los elementos por un pacto (reglas de Carlos).
export const CONDICIONES_PACTO = [
  'ser su encarnación: a veces usará tu cuerpo',
  'cumplir las misiones que te mande para seguir usando su elemento',
  'sacrificar tu mejor arma',
  'infundir el elemento en una herramienta que debes cargar siempre',
];
export const condicionPacto = (azar = Math.random) => uno(CONDICIONES_PACTO, azar);
