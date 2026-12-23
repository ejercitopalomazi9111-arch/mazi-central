// Los comandos «/» del bot de rol. Lo usan el Worker (para saber qué llegó)
// y registrar.mjs (para darlos de alta en Discord). Un solo lugar.
import { REGLAS } from './motor.js';
import { ACCIONES_CASA } from './narrador.js';

const T = { SUB: 1, TEXTO: 3, ENTERO: 4, BOOL: 5, USUARIO: 6 };
const opcionesAtributo = REGLAS.atributos.map((a) => ({ name: a, value: a }));
const lista = (xs) => xs.map((x) => ({ name: x, value: x }));
// hay más de 25 razas (el tope de Discord para opciones): se escribe y el bot la revisa
const textoRaza = (description, required = true) => ({ type: T.TEXTO, name: 'raza', description, required, max_length: 20 });

export const COMANDOS = [
  {
    name: 'ficha',
    description: 'Tu personaje',
    options: [
      {
        type: T.SUB, name: 'crear', description: `Crea tu personaje: reparte ${REGLAS.puntosIniciales} puntos (reemplaza el anterior)`,
        options: [
          { type: T.TEXTO, name: 'nombre', description: 'Nombre del personaje', required: true, max_length: 40 },
          textoRaza('Raza: sharkita, palomita, darkita, troll o cualquiera de DyD (elfo, enano, orco...)'),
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
  { name: 'entrar', description: 'Entra al juego (los primeros despiertan en la casa)' },
  { name: 'casa', description: 'Haz algo en la casa del inicio', options: [
    { type: T.TEXTO, name: 'accion', description: 'Qué haces', required: true, choices: lista(ACCIONES_CASA) },
  ] },
  { name: 'resumen', description: 'Ponte al día', options: [
    { type: T.SUB, name: 'reciente', description: 'Lo que pasó desde la última vez que jugaste' },
    { type: T.SUB, name: 'historia', description: 'Todo lo importante de la torre' },
  ] },
  { name: 'clase', description: 'Tu clase (se elige en el piso 0)', options: [
    { type: T.SUB, name: 'ver', description: 'Tu clase, o las 3 que te ofrece la voz' },
    { type: T.SUB, name: 'buscar', description: 'Pide otra arma o concepto', options: [{ type: T.TEXTO, name: 'concepto', description: 'Ej. guadaña, mascotas, música', required: true, max_length: 60 }] },
    { type: T.SUB, name: 'elegir', description: 'Elige tu clase', options: [{ type: T.TEXTO, name: 'clase', description: 'Id de la clase (ej. rey-ladron)', required: true, max_length: 40 }] },
    { type: T.SUB, name: 'mejorar', description: 'Pelea contra tu reflejo para subir de rango' },
  ] },
  { name: 'grupo', description: 'Divide el grupo: abre un canal aparte', options: [
    { type: T.TEXTO, name: 'nombre', description: 'Nombre del canal', required: true, max_length: 30 },
    { type: T.USUARIO, name: 'jugador1', description: 'Quién va contigo' },
    { type: T.USUARIO, name: 'jugador2', description: 'Quién más' },
    { type: T.USUARIO, name: 'jugador3', description: 'Quién más' },
    { type: T.USUARIO, name: 'jugador4', description: 'Quién más' },
  ] },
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
      { type: T.SUB, name: 'visitar', description: 'Llega a un pueblo: te tratan según tu raza y tu fama', options: [{ type: T.TEXTO, name: 'nombre', description: 'Pueblo', required: true, max_length: 30 }] },
      { type: T.SUB, name: 'alcalde', description: 'Nombra al alcalde de tu pueblo (no puedes ser tú)', options: [{ type: T.TEXTO, name: 'nombre', description: 'Nombre del alcalde', required: true, max_length: 40 }] },
      { type: T.SUB, name: 'hospital', description: 'Cúrate (y quita la zombificación) si tu piso tiene hospital' },
      { type: T.SUB, name: 'canjear', description: 'Canjea tus encargos de jefe cumplidos en el Gremio' },
      { type: T.SUB, name: 'coliseo', description: 'Reta a otro jugador en el coliseo de tu pueblo', options: [{ type: T.USUARIO, name: 'rival', description: 'A quién', required: true }] },
    ],
  },
  { name: 'escaleras', description: 'Busca las escaleras al siguiente piso' },
  { name: 'mapa', description: 'El mapa y la historia de tu piso' },
  { name: 'camino', description: 'Avanza por los túneles de la cueva', options: [
    { type: T.TEXTO, name: 'direccion', description: 'Hacia dónde', required: true, choices: lista(['adelante', 'derecha', 'izquierda', 'subir', 'bajar']) },
  ] },
  { name: 'apostar', description: 'Apuesta con los esqueletos', options: [
    { type: T.TEXTO, name: 'juego', description: 'A qué', required: true, choices: lista(['blackjack', 'dados', 'caballos', 'cartas', 'coliseo']) },
    { type: T.ENTERO, name: 'cantidad', description: 'Cuántas monedas', required: true, min_value: 1, max_value: 100000 },
  ] },
  { name: 'libreta', description: 'Pregúntale a la libreta que piensa', options: [
    { type: T.TEXTO, name: 'pregunta', description: 'Qué quieres saber', required: true, max_length: 200 },
  ] },
  { name: 'rol', description: 'Habla o actúa como tu personaje', options: [
    { type: T.SUB, name: 'decir', description: 'Lo que dice tu personaje', options: [{ type: T.TEXTO, name: 'texto', description: 'Qué dice', required: true, max_length: 1000 }] },
    { type: T.SUB, name: 'hacer', description: 'Lo que hace tu personaje', options: [{ type: T.TEXTO, name: 'texto', description: 'Qué hace', required: true, max_length: 1000 }] },
  ] },
  { name: 'novela', description: 'Descarga la historia como novela (PDF)' },
  { name: 'whatsapp', description: 'Juega también desde WhatsApp', options: [
    { type: T.SUB, name: 'vincular', description: 'Te da un código para mandar al WhatsApp del juego' },
  ] },
  { name: 'pagar', description: 'Paga tu deuda del hospital', options: [{ type: T.ENTERO, name: 'cantidad', description: 'Cuánto (todo si no dices)', min_value: 1 }] },
  {
    name: 'botin', description: 'Lo que soltaron los enemigos: una cosa por enemigo',
    options: [
      { type: T.SUB, name: 'ver', description: 'Qué hay' },
      { type: T.SUB, name: 'tomar', description: 'Toma un objeto o el orbe (hay que decirlo o se pierde)', options: [
        { type: T.TEXTO, name: 'objeto', description: 'Objeto, u «orbe»', required: true, max_length: 40 },
        { type: T.TEXTO, name: 'enemigo', description: 'De qué enemigo', max_length: 40 },
      ] },
    ],
  },
  {
    name: 'tirar', description: 'Tira dados (ej. 2d6+1)',
    options: [{ type: T.TEXTO, name: 'dados', description: 'Expresión de dados', required: true, max_length: 20 }],
  },
  {
    name: 'prueba', description: 'Intenta algo arriesgado',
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
      { type: T.SUB, name: 'atacar', description: 'Tu ataque del turno: 1 ataque + 2 objetos + 1 habilidad', options: [
        { type: T.TEXTO, name: 'como', description: 'Descríbelo: entre más creativo, más daño', max_length: 1000 },
        { type: T.TEXTO, name: 'enemigo', description: 'A qué enemigo (nombre)', max_length: 40 },
        { type: T.USUARIO, name: 'objetivo', description: 'O a qué jugador' },
        { type: T.TEXTO, name: 'elemento', description: 'Magia de elemento (gasta maná)', choices: lista(REGLAS.elementos) },
        { type: T.ENTERO, name: 'objetos', description: 'Objetos que usas en el ataque (más de 2 = prueba de destreza)', min_value: 0, max_value: 20 },
        { type: T.BOOL, name: 'habilidad', description: 'Usas tu habilidad' },
        { type: T.ENTERO, name: 'extra', description: 'Acciones de más (prueba de destreza)', min_value: 0, max_value: 20 },
      ] },
      { type: T.SUB, name: 'accion', description: 'Algo que gasta el turno completo', options: [
        { type: T.TEXTO, name: 'tipo', description: 'Qué haces', required: true, choices: [
          { name: 'moverse', value: 'mover' }, { name: 'esquivar', value: 'esquivar' }, { name: 'defenderse', value: 'defender' },
          { name: 'prepararse', value: 'preparar' }, { name: 'cambiar arma o armadura', value: 'equipar' }, { name: 'cambiar objetos equipados', value: 'objetos' },
        ] },
        { type: T.TEXTO, name: 'objeto', description: 'Qué arma o armadura te equipas', max_length: 40 },
      ] },
      { type: T.SUB, name: 'hablar', description: 'Intenta hacerte amigo de un enemigo (gasta tu turno)', options: [
        { type: T.TEXTO, name: 'como', description: 'Qué le dices o haces', max_length: 1000 },
        { type: T.TEXTO, name: 'enemigo', description: 'A qué enemigo (nombre)', max_length: 40 },
      ] },
      { type: T.SUB, name: 'pasar', description: 'Termina tu turno sin hacer nada' },
      { type: T.SUB, name: 'enemigo', description: '(Narrador) Agrega un enemigo', options: [
        { type: T.TEXTO, name: 'nombre', description: 'Nombre', required: true, max_length: 40 },
        { type: T.TEXTO, name: 'tipo', description: 'Tipo (básico si no dices)', choices: [
          { name: 'básico', value: 'basico' }, { name: 'especial', value: 'especial' }, { name: 'jefe', value: 'jefe' }, { name: 'cazador del Gremio', value: 'gremio' },
        ] },
        { type: T.ENTERO, name: 'piso', description: 'Piso del que es (el del grupo si no dices)', min_value: 1, max_value: REGLAS.pisos },
      ] },
      { type: T.SUB, name: 'iniciar', description: '(Narrador) Empieza: el orden va por velocidad' },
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
        textoRaza('Raza de quien atiende'),
      ] },
      { type: T.SUB, name: 'modificar', description: `Cámbiale un modificador a tu objeto (${REGLAS.costoModificador} monedas)`, options: [
        { type: T.TEXTO, name: 'objeto', description: 'Tu objeto', required: true, max_length: 40 },
        { type: T.TEXTO, name: 'modificador', description: 'Ej. filo de fuego, ligera, +suerte', required: true, max_length: 40 },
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
        { type: T.TEXTO, name: 'paga', description: 'Raza de quien paga (cambia la paga)', max_length: 20 },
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
      { type: T.SUB, name: 'ia', description: 'Cómo va el narrador con IA', options: [
        { type: T.TEXTO, name: 'accion', description: 'Qué hacer', choices: [
          { name: 'ver', value: 'ver' },
          { name: 'prender', value: 'prender' },
        ] },
      ] },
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
      { type: T.SUB, name: 'fama', description: 'Anota una hazaña (o fechoría) y cambia la fama', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.ENTERO, name: 'cantidad', description: 'Fama (+ buena, - mala)', required: true, min_value: -500, max_value: 500 },
        { type: T.TEXTO, name: 'hazana', description: 'Qué hizo (así se contará en otros pueblos)', required: true, max_length: 200 },
      ] },
      { type: T.SUB, name: 'pacto', description: 'Pacto con el dios de un elemento', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.TEXTO, name: 'elemento', description: 'Elemento nuevo', required: true, choices: lista(REGLAS.elementos) },
        { type: T.TEXTO, name: 'condicion', description: 'Qué pide el dios (al azar si no dices)', max_length: 200 },
      ] },
      { type: T.SUB, name: 'estado', description: 'Zombificación', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.TEXTO, name: 'estado', description: 'Qué le pasa', required: true, choices: [
          { name: 'mordido por zombi', value: 'zombi' }, { name: 'zombificado', value: 'zombificado' }, { name: 'curado', value: 'curar' },
        ] },
      ] },
      { type: T.SUB, name: 'muerte', description: 'Muere: pierde objetos y despierta en un hospital', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
      ] },
      { type: T.SUB, name: 'masacre', description: 'Marca una masacre en su piso (puede traer enemigos especiales)', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
      ] },
      { type: T.SUB, name: 'jefe', description: 'Superó su piso de jefe, puzzle o exterminio', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
      ] },
      { type: T.SUB, name: 'encargo', description: 'Cumplió su encargo de jefe (lo canjea en el Gremio)', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.ENTERO, name: 'piso', description: 'Piso del jefe', required: true, min_value: 10, max_value: REGLAS.pisos },
      ] },
      { type: T.SUB, name: 'unir', description: 'Mete a alguien al juego con un evento', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.TEXTO, name: 'forma', description: 'Cómo llega', required: true, choices: [
          { name: 'sale de un huevo', value: 'huevo' }, { name: 'lo recluta el Gremio', value: 'gremio' }, { name: 'lo encuentran', value: 'aventura' }, { name: 'enemigo que se une', value: 'enemigo' },
        ] },
      ] },
      { type: T.SUB, name: 'preparar', description: 'Crea los canales de la torre y el rol de aventurero' },
      { type: T.SUB, name: 'ficha', description: 'Ve los números de un jugador (sólo tú)', options: [{ type: T.USUARIO, name: 'jugador', description: 'Quién', required: true }] },
      { type: T.SUB, name: 'creatividad', description: 'Califica la creatividad de su próximo ataque', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.ENTERO, name: 'nivel', description: '1 bien chafa, 3 normal, 5 épico', required: true, min_value: 1, max_value: 5 },
      ] },
      { type: T.SUB, name: 'guerra', description: 'Declara (o termina) una guerra entre pueblos', options: [
        { type: T.TEXTO, name: 'pueblo', description: 'Un pueblo', required: true, max_length: 30 },
        { type: T.TEXTO, name: 'contra', description: 'El otro', required: true, max_length: 30 },
      ] },
      { type: T.SUB, name: 'prueba', description: 'Pide una prueba a un jugador', options: [
        { type: T.USUARIO, name: 'jugador', description: 'Quién', required: true },
        { type: T.TEXTO, name: 'atributo', description: 'Atributo', required: true, choices: opcionesAtributo },
        { type: T.TEXTO, name: 'dificultad', description: 'Dificultad', choices: Object.keys(REGLAS.dificultades).map((d) => ({ name: d, value: d })) },
      ] },
    ],
  },
];
