// Los comandos «/» del bot de rol. Lo usan el Worker (para saber qué llegó)
// y registrar.mjs (para darlos de alta en Discord). Un solo lugar.
import { REGLAS } from './motor.js';

const T = { SUB: 1, TEXTO: 3, ENTERO: 4, USUARIO: 6 };
const opcionesAtributo = REGLAS.atributos.map((a) => ({ name: a, value: a }));
const lista = (xs) => xs.map((x) => ({ name: x, value: x }));
const opcionesRaza = lista(Object.keys(REGLAS.razas));

export const COMANDOS = [
  {
    name: 'ficha',
    description: 'Tu personaje',
    options: [
      {
        type: T.SUB, name: 'crear', description: `Crea tu personaje: reparte ${REGLAS.puntosIniciales} puntos (reemplaza el anterior)`,
        options: [
          { type: T.TEXTO, name: 'nombre', description: 'Nombre del personaje', required: true, max_length: 40 },
          { type: T.TEXTO, name: 'raza', description: 'Raza', required: true, choices: opcionesRaza },
          { type: T.TEXTO, name: 'animal', description: 'Animal del que tomas rasgos (ej. lobo, búho)', required: true, max_length: 30 },
          { type: T.TEXTO, name: 'elemento', description: 'Elemento que controlas con maná', required: true, choices: lista(REGLAS.elementos) },
          ...REGLAS.atributos.map((a) => ({ type: T.ENTERO, name: a, description: `Puntos en ${a} (entre todos suman ${REGLAS.puntosIniciales})`, required: true, min_value: 0, max_value: REGLAS.maxAtributoInicial })),
          { type: T.TEXTO, name: 'oficio', description: 'A qué te dedicabas antes de la torre (+1 a un atributo)', choices: lista(Object.keys(REGLAS.oficios)) },
        ],
      },
      { type: T.SUB, name: 'habilidad', description: 'Inventa tu habilidad (el narrador la ajusta)', options: [
        { type: T.TEXTO, name: 'nombre', description: 'Nombre de la habilidad', required: true, max_length: 40 },
        { type: T.TEXTO, name: 'descripcion', description: 'Qué hace', required: true, max_length: 300 },
      ] },
      { type: T.SUB, name: 'trasfondo', description: 'Tu vida antes de que la torre te secuestrara', options: [
        { type: T.TEXTO, name: 'texto', description: 'Trasfondo', required: true, max_length: 300 },
      ] },
      { type: T.SUB, name: 'ver', description: 'Ver una ficha', options: [{ type: T.USUARIO, name: 'jugador', description: 'De quién (vacío = tuya)' }] },
    ],
  },
  { name: 'empezar', description: 'Entra a la torre: te abre un chat privado para crear tu personaje' },
  {
    name: 'explorar', description: 'Explora tu piso: todo tiene algo',
    options: [{ type: T.TEXTO, name: 'que', description: 'Qué quieres revisar (opcional)', max_length: 120 }],
  },
  {
    name: 'pueblo', description: 'Pueblos de la torre',
    options: [
      { type: T.SUB, name: 'lista', description: 'Todos los pueblos' },
      { type: T.SUB, name: 'ver', description: 'Cómo va un pueblo', options: [{ type: T.TEXTO, name: 'nombre', description: 'Pueblo (vacío = el tuyo)', max_length: 30 }] },
      { type: T.SUB, name: 'fundar', description: 'Apaga la fogata y funda tu pueblo', options: [{ type: T.TEXTO, name: 'nombre', description: 'Nombre del pueblo', required: true, max_length: 30 }] },
      { type: T.SUB, name: 'unirse', description: 'Múdate a un pueblo', options: [{ type: T.TEXTO, name: 'nombre', description: 'Pueblo', required: true, max_length: 30 }] },
      { type: T.SUB, name: 'aportar', description: 'Dale materiales a tu pueblo para que crezca', options: [
        { type: T.TEXTO, name: 'material', description: 'Objeto de tu inventario', required: true, max_length: 30 },
        { type: T.ENTERO, name: 'cantidad', description: 'Cuántos', min_value: 1, max_value: 999 },
      ] },
      { type: T.SUB, name: 'gremio', description: 'Inscríbete en el Gremio de Aventureros de tu pueblo' },
    ],
  },
  {
    name: 'tirar', description: 'Tira dados (ej. 2d6+1)',
    options: [{ type: T.TEXTO, name: 'dados', description: 'Expresión de dados', required: true, max_length: 20 }],
  },
  {
    name: 'prueba', description: 'Intenta algo: d20 + atributo contra la dificultad',
    options: [
      { type: T.TEXTO, name: 'atributo', description: 'Atributo', required: true, choices: opcionesAtributo },
      { type: T.TEXTO, name: 'dificultad', description: 'Dificultad (normal si no dices)', choices: Object.keys(REGLAS.dificultades).map((d) => ({ name: d, value: d })) },
      { type: T.TEXTO, name: 'que', description: 'Qué intentas hacer', max_length: 120 },
    ],
  },
  {
    name: 'objeto', description: 'Tu inventario',
    options: [
      { type: T.SUB, name: 'usar', description: 'Usa o tira un objeto', options: [
        { type: T.TEXTO, name: 'nombre', description: 'Objeto', required: true, max_length: 30 },
        { type: T.ENTERO, name: 'cantidad', description: 'Cuántos', min_value: 1, max_value: 99 },
      ] },
    ],
  },
  {
    name: 'combate', description: 'Combate por turnos',
    options: [
      { type: T.SUB, name: 'unirse', description: 'Entra al próximo combate' },
      { type: T.SUB, name: 'ver', description: 'Orden de turnos y vida' },
      { type: T.SUB, name: 'atacar', description: 'Ataca en tu turno', options: [
        { type: T.USUARIO, name: 'objetivo', description: 'A quién', required: true },
        { type: T.TEXTO, name: 'atributo', description: 'Con qué (fuerza si no dices)', choices: opcionesAtributo },
      ] },
      { type: T.SUB, name: 'pasar', description: 'Termina tu turno sin atacar' },
      { type: T.SUB, name: 'iniciar', description: '(Narrador) Tira iniciativa y empieza' },
      { type: T.SUB, name: 'siguiente', description: '(Narrador) Salta al siguiente turno' },
      { type: T.SUB, name: 'terminar', description: '(Narrador) Acaba el combate' },
    ],
  },
  {
    name: 'tienda', description: 'La tienda del pueblo',
    options: [
      { type: T.SUB, name: 'ver', description: 'Qué hay a la venta' },
      { type: T.SUB, name: 'comprar', description: 'Compra algo', options: [
        { type: T.TEXTO, name: 'objeto', description: 'Objeto', required: true, max_length: 30 },
        { type: T.ENTERO, name: 'cantidad', description: 'Cuántos', min_value: 1, max_value: 99 },
      ] },
      { type: T.SUB, name: 'poner', description: '(Narrador) Pone o cambia un precio', options: [
        { type: T.TEXTO, name: 'objeto', description: 'Objeto', required: true, max_length: 30 },
        { type: T.ENTERO, name: 'precio', description: 'Monedas', required: true, min_value: 0, max_value: 100000 },
      ] },
      { type: T.SUB, name: 'vendedor', description: '(Narrador) Raza de quien atiende (cambia precios)', options: [
        { type: T.TEXTO, name: 'raza', description: 'Raza', required: true, choices: opcionesRaza },
      ] },
      { type: T.SUB, name: 'quitar', description: '(Narrador) Quita un objeto de la tienda', options: [
        { type: T.TEXTO, name: 'objeto', description: 'Objeto', required: true, max_length: 30 },
      ] },
    ],
  },
  { name: 'ranking', description: 'Los 10 personajes con más experiencia' },
  {
    name: 'mision', description: 'Tablón de misiones',
    options: [
      { type: T.SUB, name: 'ver', description: 'Misiones abiertas' },
      { type: T.SUB, name: 'unirse', description: 'Apúntate a una misión', options: [
        { type: T.ENTERO, name: 'numero', description: 'Número de misión', required: true, min_value: 1 },
      ] },
      { type: T.SUB, name: 'publicar', description: '(Narrador) Publica una misión', options: [
        { type: T.TEXTO, name: 'titulo', description: 'De qué trata', required: true, max_length: 100 },
        { type: T.ENTERO, name: 'xp', description: 'XP de recompensa', required: true, min_value: 0, max_value: 10000 },
        { type: T.ENTERO, name: 'monedas', description: 'Monedas de recompensa', min_value: 0, max_value: 100000 },
        { type: T.TEXTO, name: 'paga', description: 'Raza de quien paga (cambia la paga)', choices: opcionesRaza },
        { type: T.TEXTO, name: 'pueblo', description: 'Pueblo que gana puntos al cumplirla', max_length: 30 },
      ] },
      { type: T.SUB, name: 'completar', description: '(Narrador) Da la recompensa a quienes se apuntaron', options: [
        { type: T.ENTERO, name: 'numero', description: 'Número de misión', required: true, min_value: 1 },
      ] },
      { type: T.SUB, name: 'cancelar', description: '(Narrador) Quita una misión sin recompensa', options: [
        { type: T.ENTERO, name: 'numero', description: 'Número de misión', required: true, min_value: 1 },
      ] },
    ],
  },
  {
    name: 'narrador', description: 'Herramientas del Maestro de Rol',
    default_member_permissions: '32', // «Gestionar servidor» lo ve por defecto; se puede abrir al rol en Integraciones
    options: [
      { type: T.SUB, name: 'escena', description: 'Narra una escena', options: [
        { type: T.TEXTO, name: 'texto', description: 'Lo que pasa', required: true, max_length: 1500 },
      ] },
      { type: T.SUB, name: 'modo', description: 'Tú narras, o la torre se narra sola', options: [
        { type: T.TEXTO, name: 'modo', description: 'Quién narra', required: true, choices: [
          { name: 'yo narro (el bot a segundo plano)', value: 'narrador' },
          { name: 'se narra solo', value: 'solo' },
        ] },
      ] },
      { type: T.SUB, name: 'idea', description: 'Te da un objeto con trasfondo y un personaje (sólo tú lo ves)' },
      { type: T.SUB, name: 'habilidad', description: 'Ajusta y aprueba la habilidad de un jugador', options: [
        { type: T.USUARIO, name: 'jugador', description: 'De quién', required: true },
        { type: T.TEXTO, name: 'ajuste', description: 'Cómo queda (vacío = como la propuso)', max_length: 300 },
        { type: T.TEXTO, name: 'bono', description: '+1 a un atributo por la habilidad', choices: opcionesAtributo },
      ] },
      { type: T.SUB, name: 'descanso', description: 'Recupera toda la vida y el maná de un jugador', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
      ] },
      { type: T.SUB, name: 'piso', description: 'Mueve a un jugador a otro piso', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.ENTERO, name: 'numero', description: 'Piso', required: true, min_value: 1, max_value: REGLAS.pisos },
      ] },
      { type: T.SUB, name: 'vida', description: 'Daño (negativo) o curación (positivo)', options: [
        { type: T.USUARIO, name: 'jugador', description: 'A quién', required: true },
        { type: T.ENTERO, name: 'cantidad', description: 'Ej. -3 o 5', required: true, min_value: -999, max_value: 999 },
      ] },
      { type: T.SUB, name: 'xp', description: 'Dar experiencia', options: [
        { type: T.USUARIO, name: 'jugador', description: 'A quién', required: true },
        { type: T.ENTERO, name: 'cantidad', description: 'XP', required: true, min_value: -10000, max_value: 10000 },
      ] },
      { type: T.SUB, name: 'dar', description: 'Dar un objeto', options: [
        { type: T.USUARIO, name: 'jugador', description: 'A quién', required: true },
        { type: T.TEXTO, name: 'objeto', description: 'Objeto', required: true, max_length: 30 },
        { type: T.ENTERO, name: 'cantidad', description: 'Cuántos', min_value: 1, max_value: 99 },
      ] },
      { type: T.SUB, name: 'monedas', description: 'Dar o quitar monedas', options: [
        { type: T.USUARIO, name: 'jugador', description: 'A quién', required: true },
        { type: T.ENTERO, name: 'cantidad', description: 'Ej. -5 o 20', required: true, min_value: -100000, max_value: 100000 },
      ] },
      { type: T.SUB, name: 'prueba', description: 'Pide una prueba a un jugador', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.TEXTO, name: 'atributo', description: 'Atributo', required: true, choices: opcionesAtributo },
        { type: T.TEXTO, name: 'dificultad', description: 'Dificultad', choices: Object.keys(REGLAS.dificultades).map((d) => ({ name: d, value: d })) },
      ] },
    ],
  },
];
