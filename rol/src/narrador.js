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

// ── Amistad: qué te da un enemigo que se hace tu amigo ────────────────────
export function regaloAmigo(e, deuda, azar = Math.random) {
  const base = String(e.nombre).replace(/^Manada de /i, '').split(' ').slice(0, 3).join(' ');
  if (deuda) {
    return azar() < 0.4
      ? { objeto: `Huevo de ${base}`.slice(0, 40), texto: `queda en deuda contigo y se transforma en un **huevo de mascota**` }
      : { objeto: `Espíritu de ${base}`.slice(0, 40), texto: `queda en deuda contigo y se transforma en un objeto que te acompañará` };
  }
  const aprecio = ['Amuleto', 'Recuerdo', 'Piedra pulida', 'Pluma', 'Diente de leche', 'Juguete viejo'];
  return { objeto: `${uno(aprecio, azar)} de ${base}`.slice(0, 40), texto: 'le caes bien y te regala algo que aprecia' };
}

// ── Entrar al juego de forma orgánica ─────────────────────────────────────
export const FORMAS_ENTRADA = {
  huevo: (n) => `🥚 Un huevo de compañero se agrieta... y de él sale **${n}**, parpadeando. Ahora es parte del grupo.`,
  gremio: (n) => `🏛️ En el Gremio de Aventureros, la recepcionista les presenta a **${n}**: busca grupo y el Gremio lo recomienda.`,
  aventura: (n) => `🌲 En pleno camino encuentran a **${n}**, perdido y herido. Despierta, los mira y decide seguirlos.`,
  enemigo: (n) => `⚔️ El enemigo baja el arma. Es **${n}**: algo de este grupo lo convenció de cambiar de bando.`,
};

// ── Tutorial (en el chat privado del jugador) ─────────────────────────────
export const TUTORIAL = [
  '**Tutorial rápido de la Torre**',
  '· Este chat es tuyo: tu inventario y tu lugar para preguntarle al bot. Aquí te mando tu inventario actualizado cuando dejas de jugar un rato.',
  '· `/entrar` te mete al juego. Los primeros despiertan en la casa; los demás llegan con un evento.',
  '· `/explorar` revisa el piso: todo tiene algo. `/escaleras` busca la subida.',
  '· En combate tu turno es **1 ataque + 2 objetos + 1 habilidad**. Descríbelo en `como`: entre más creativo, más daño.',
  '· A los enemigos también los puedes hacer amigos con `/combate hablar`.',
  '· `/resumen` te cuenta lo que pasó desde la última vez que jugaste.',
].join('\n');

// ── La explicación de la torre (canal «la-torre») ─────────────────────────
export const EXPLICACION = [
  '# 🗼 La Torre del Aventurero',
  'Te secuestraron. Despiertas en una torre de **9111 pisos**, y cada piso es un mundo entero.',
  '**Todo tiene algo:** cada cosa guarda una historia, y casi todo puede darte algo.',
  '',
  '**Cómo se juega**',
  '1. En #registro usa `/empezar`: se abre tu chat privado y ahí creas tu personaje.',
  '2. Tu personaje aparece en #personajes.',
  '3. Entras al juego con `/entrar` y juegas en #rol-principal.',
  '4. Si no pudiste jugar, en #resumen pide `/resumen` y te pones al día.',
  '',
  '**Lo básico**',
  '· Razas de todo tipo: sharkitas, palomitas, darkitas y las de Dungeons and Dragons. Unas se odian y otras se quieren.',
  '· El **palomium** es lo que compone todo. De él nacen 9 elementos.',
  '· Funda pueblos, haz que crezcan y gana fama: lo que hagas se cuenta en otros pisos.',
  '· Cada 10 pisos hay un **jefe**. Al vencerlo bajas al **piso 0**, donde una voz te ofrece una **clase**: la historia de un aventurero legendario.',
  '· Si mueres pierdes cosas y despiertas en un hospital... si hay uno.',
].join('\n');

// ── La casa del inicio ────────────────────────────────────────────────────
// Libertad absoluta que no lleva a ningún lado, hasta el pastel.
export const ACCIONES_CASA = ['explorar', 'romper', 'esperar', 'seguir', 'salir', 'cajas', 'bajar', 'beber', 'comer', 'rehusar', 'levantarse', 'inspeccionar', 'robar', 'atacar', 'guardar', 'probar'];

export function inicioCasa() {
  return {
    estado: { lugar: 'habitacion', intentos: 0, rehusos: 0, vioMueble: false },
    texto: 'Despiertas en una cama. Es una habitación rústica de madera, **sin ventanas**. Muy, muy arriba, en un techo altísimo, cuelga un pequeño candelabro. No hay nada más... ¿y la puerta?\n*Usa `/casa` para hacer lo que quieras.*',
  };
}

// azar sólo para las cajas; regresa { texto, estado, efecto }
export function casa(estado, accion, azar = Math.random, objetoAlAzar = () => 'algo') {
  const e = { ...estado };
  const r = (texto, efecto = null) => ({ texto, estado: e, efecto });
  const silencio = ' No se escucha nada: ni tu voz, ni tus pasos.';
  switch (e.lugar) {
    case 'habitacion':
      if (accion === 'salir' || accion === 'seguir') return r('La puerta no abre. Ni empujando ni jalando. ' + (e.intentos ? 'Parece que no hay forma.' : ''));
      e.intentos += 1;
      if (e.intentos < 3) {
        const t = { romper: 'Rompes lo que puedes: la cama cruje, las tablas se astillan. No lleva a ningún lado.', explorar: 'Revisas cada tabla de madera. Nada. Ni una rendija.', esperar: 'Esperas. Nada cambia.' }[accion] || 'Lo intentas, pero no sirve de nada.';
        return r(t);
      }
      e.lugar = 'figura';
      return r(`Unos pasos se acercan a la puerta. La puerta se abre sola y aparece una **figura de sombras**. Te saluda con la mano... y entonces te das cuenta:${silencio} Nada, en todo este tiempo, como si estuvieras en el vacío.\nLa figura te hace un gesto: que la sigas.`);
    case 'figura':
      if (accion === 'seguir') { e.lugar = 'comedor'; return r(comedor()); }
      if (accion === 'atacar') return r('Tu golpe atraviesa la sombra como si fuera humo. La figura ladea la cabeza y vuelve a hacerte el gesto.');
      e.lugar = 'pasillo';
      return r('No la sigues. Sales de la habitación: hay un pasillo con **otras 3 puertas** y unas escaleras hacia abajo. La figura ya no está.');
    case 'pasillo':
      if (accion === 'cajas' || accion === 'salir' || accion === 'explorar') {
        e.lugar = 'almacen';
        return r('De las 3 puertas sólo abre una: un **almacén** lleno de cajas de madera. Puedes abrirlas (`cajas`).');
      }
      if (accion === 'bajar') { e.lugar = 'abajo'; return r(abajo()); }
      return r('Las otras dos puertas no se mueven ni un milímetro.');
    case 'almacen':
      if (accion === 'cajas') return r(`Abres una caja: dentro hay **${objetoAlAzar(azar)}**. Puede ser cualquier cosa de la torre.`);
      if (accion === 'salir' || accion === 'bajar') {
        if (accion === 'salir') return r('Intentas salir con lo que encontraste: una **barrera invisible** no te deja. Ni la caja ni el objeto pueden salir de aquí. Lo dejas.');
        e.lugar = 'abajo';
        return r('Dejas todo (la barrera no te deja sacar nada) y bajas.\n' + abajo());
      }
      return r('Cajas y más cajas.');
    case 'abajo':
      if (accion === 'beber') return r('Te sirven algo. Una bandeja flota sola, sostenida por un traje vacío. Sabe bien. No pasa nada más.');
      if (accion === 'bajar' || accion === 'seguir') { e.lugar = 'comedor'; return r(comedor()); }
      return r('En la carnicería, cuchillos invisibles trabajan solos. En el bar, los vasos suben y se beben solos. Nadie tiene cuerpo.');
    case 'comedor':
      if (accion === 'comer') { e.lugar = 'pastel'; return r('Comes. Todos comen. Se acaban la comida de todos los platillos del mundo. Te sientes **al máximo**: vida, maná, todo.\nLa figura vuelve a tocar la campanilla. Un mesero trae una sola bandeja de **plata pura**. Al destaparla: un pastel que huele a tu sabor favorito. La figura te da una bolsita: que cortes una rebanada... y **no te la comas**. (`guardar` o `probar`)', 'curar'); }
      if (accion === 'rehusar') {
        e.rehusos += 1;
        return r(e.rehusos < 2 ? 'No comes. La figura espera, inmóvil, mirándote. No va a comer hasta que tú comas.' : 'Tardas tanto que la figura empieza a comer, despacio, para que veas que no pasa nada.');
      }
      if (accion === 'levantarse') return r('Te levantas... y una fuerza invisible te sienta otra vez en tu silla. La figura señala tu plato.');
      if (accion === 'inspeccionar' || accion === 'explorar') { e.vioMueble = true; return r('Muy al fondo hay un mueble. Dentro: **charolas de oro** y un **abrecartas de oro**.'); }
      if (accion === 'robar') {
        if (!e.vioMueble) return r('¿Robar qué? Primero revisa el lugar.');
        if (azar() < 0.5) { e.lugar = 'fin'; return r('Tomas el oro... y la figura se da cuenta. Se ríe sin sonido. Todo se vuelve negro. Despiertas tirado en el **piso 1**, con 1 de vida y el oro en las manos.', 'robo-descubierto'); }
        return r('Tomas una charola de oro y el abrecartas sin que la figura lo note. Por ahora.', 'robo');
      }
      if (accion === 'atacar') { e.lugar = 'fin'; return r('Te lanzas contra la figura. Ella alza un dedo. Todo se vuelve negro. Despiertas en el **piso 1**, con 1 de vida.', 'expulsado'); }
      return r('La mesa sigue llena. La figura te invita a comer.');
    case 'pastel':
      if (accion === 'guardar') { e.lugar = 'fin'; return r('Cortas una rebanada y la guardas en la bolsita. Es tu **primer objeto**. La figura asiente... y señala unas escaleras que bajan.\n*(Continuará: bajas...)*', 'pastel'); }
      if (accion === 'probar') { e.lugar = 'fin'; return r('Te la comes. Sabe exactamente a tu sabor favorito. La figura suspira sin sonido y señala unas escaleras que bajan. No te llevas nada.\n*(Continuará: bajas...)*', 'sin-pastel'); }
      return r('El pastel espera. `guardar` o `probar`.');
    default:
      return r('Ya saliste de la casa.');
  }
}

function comedor() {
  return 'Bajan unas escaleras larguísimas, pasando varios pisos de la casa, hasta un **comedor enorme**, para mil personas. La figura se sienta en el asiento más grande. Levanta una campanilla y la hace sonar... sin sonido. Llegan meseros invisibles y llenan la mesa de comida. La figura te invita a comer.';
}
function abajo() {
  return 'Bajas al segundo piso de la casa: hay una **carnicería** y un **bar**. Cuchillos que se mueven solos; bartenders que son sólo un traje y una bandeja flotando; vasos que suben y se beben solos.';
}
