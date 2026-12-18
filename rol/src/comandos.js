// Los comandos «/» del bot de rol. Lo usan el Worker (para saber qué llegó)
// y registrar.mjs (para darlos de alta en Discord). Un solo lugar.
import { REGLAS } from './motor.js';

const T = { SUB: 1, TEXTO: 3, ENTERO: 4, USUARIO: 6 };
const opcionesAtributo = REGLAS.atributos.map((a) => ({ name: a, value: a }));

export const COMANDOS = [
  {
    name: 'ficha',
    description: 'Tu personaje',
    options: [
      {
        type: T.SUB, name: 'crear', description: 'Crea tu personaje (reemplaza el anterior)',
        options: [
          { type: T.TEXTO, name: 'nombre', description: 'Nombre del personaje', required: true, max_length: 40 },
          { type: T.TEXTO, name: 'clase', description: 'Clase', required: true, choices: Object.keys(REGLAS.clases).map((c) => ({ name: c, value: c })) },
          ...REGLAS.atributos.map((a) => ({ type: T.ENTERO, name: a, description: `Puntos extra en ${a}`, min_value: 0, max_value: REGLAS.puntosIniciales })),
        ],
      },
      { type: T.SUB, name: 'ver', description: 'Ver una ficha', options: [{ type: T.USUARIO, name: 'jugador', description: 'De quién (vacío = tuya)' }] },
      { type: T.SUB, name: 'nota', description: 'Escribe la historia o notas de tu personaje', options: [{ type: T.TEXTO, name: 'texto', description: 'Nota', required: true, max_length: 300 }] },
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
