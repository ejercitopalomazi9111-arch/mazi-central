/* LA COMUNIDAD (Carlos, 16 dic: «ponle muchísimas más reacciones… que cada uno tenga una personalidad… encuestas,
   apuestas, sorteos… que salgan con groserías y los baneen los admin o les den time out y cuando vuelvan se disculpen
   o se vuelvan peores… que pidan jugar y si les digo que sí inventen mil excusas… que recuerden momentos graciosos de
   otros streams… que a veces la audiencia suba o baje»).
   Una sala de gente inventada con nombre, color, insignia y personalidad. Reaccionan a lo que se ve (cámara tapada o
   apagada, el techo, que no hay nadie), a lo que pasa (eventos del vigía), a lo que dices, y tienen sus propios
   ratos: encuestas, apuestas con puntos del canal, sorteos, raids, bajones, trolls que el mod castiga. Todo va con su
   traducción al inglés abajo, como el resto del chat. */
import { usuario, colorUsuario, azar, uno } from './memes.js';

const P = (es, en) => [es, en];
const ahora = () => performance.now() / 1000;
const entre = (a, b) => a + azar() * (b - a);

/* ── CÓMO HABLA CADA PERSONALIDAD ── */
const HABLA = {
  fan: [P('te amo bro', 'love you bro'), P('el mejor stream de la semana', 'best stream of the week'), P('ya llegué, ¿qué me perdí?', "just got here, what did I miss?"), P('saludos desde Querétaro', 'greetings from Querétaro'), P('no me pierdo ni uno', "I never miss one"), P('VAMOOOS', "LET'S GOOO"), P('este señor no falla', 'this man never misses'), P('apoyo moral desde el trabajo', 'moral support from work')],
  troll: [P('aburrido', 'boring'), P('ya me voy… mentira', "I'm leaving… just kidding"), P('el de ayer estuvo mejor', "yesterday's was better"), P('¿y el contenido?', 'and the content?'), P('L stream', 'L stream'), P('literal nadie preguntó', 'literally nobody asked'), P('cámara de papa', 'potato camera')],
  gamer: [P('ya juega algo', 'play something already'), P('¿qué juego vas a jugar hoy?', 'what game are you playing today?'), P('ese setup está bien', 'that setup is nice'), P('¿cuántos FPS te da?', 'how many FPS do you get?'), P('una partida y ya', 'one match and done')],
  lurker: [P('hola', 'hi'), P('…', '…'), P('jaja', 'haha'), P('primera vez que escribo', 'first time chatting'), P('sigo aquí', 'still here')],
  nostalgico: [P('esto me recuerda a los streams de antes', 'this reminds me of old streams'), P('cuando eras chiquito el canal…', 'back when the channel was tiny…'), P('los OG sabemos', 'the OGs know'), P('desde el primer stream aquí', 'here since the first stream')],
  apostador: [P('apuesto 500 puntos a que se ríe', 'betting 500 points he laughs'), P('all in', 'all in'), P('voy a perder todo otra vez', "I'm going to lose it all again"), P('confía en el proceso', 'trust the process')],
  hype: [P('AAAAAA', 'AAAAAA'), P('POGGERS', 'POGGERS'), P('FUEGO', 'FIRE'), P('ESTO ES CINE', 'THIS IS CINEMA'), P('W', 'W'), P('EPICO', 'EPIC'), P('KEKW', 'KEKW')],
  pregunton: [P('¿qué edad tienes?', 'how old are you?'), P('¿de dónde eres?', 'where are you from?'), P('¿a qué hora termina el stream?', 'when does the stream end?'), P('¿qué cámara usas?', 'what camera do you use?'), P('¿tienes Discord?', 'do you have Discord?'), P('¿por qué tan serio?', 'why so serious?')],
  gringo: [P('hello from Texas', 'hello from Texas'), P('no hablo español but this is fire', "I don't speak Spanish but this is fire"), P('what is he saying lol', 'what is he saying lol'), P('W streamer', 'W streamer'), P('translate pls', 'translate pls')],
};
const TIPOS = Object.keys(HABLA);
const PESO = { fan: 5, troll: 2, gamer: 3, lurker: 3, nostalgico: 1, apostador: 2, hype: 4, pregunton: 2, gringo: 2 };

/* ── LO QUE SE VE ── */
const VE = {
  oscuro: [P('apagaste la cámara?', 'did you turn off the camera?'), P('no se ve nada', "can't see anything"), P('modo murciélago', 'bat mode'), P('¿se fue la luz?', 'did the power go out?'), P('tapó la cámara jajaja', 'he covered the camera lmao'), P('pantalla negra = contenido premium', 'black screen = premium content'), P('¿hola? ¿hay alguien?', 'hello? anyone there?'), P('prende la luz bro', 'turn on the light bro')],
  techo: [P('puro techo', 'just ceiling'), P('qué bonito techo', 'nice ceiling'), P('stream del techo, 10/10', 'ceiling stream, 10/10'), P('el techo tiene más carisma', 'the ceiling has more charisma'), P('bájale a la cámara', 'lower the camera'), P('estamos viendo el foco', "we're looking at the lightbulb")],
  vacio: [P('¿a dónde fue?', 'where did he go?'), P('se fue por unos tacos', 'he went for tacos'), P('silla sola, contenido de calidad', 'empty chair, quality content'), P('lo secuestraron', 'he got kidnapped'), P('AFK', 'AFK'), P('aprovechen para ir al baño', 'go to the bathroom now'), P('el stream se maneja solo', 'the stream runs itself')],
  volvio: [P('VOLVIÓ', "HE'S BACK"), P('¿qué fuiste a hacer?', 'what did you go do?'), P('te extrañamos', 'we missed you'), P('¿y los tacos?', 'and the tacos?'), P('bienvenido de vuelta', 'welcome back')],
  luz: [P('ya se ve, gracias', 'we can see now, thanks'), P('hágase la luz', 'let there be light'), P('ya volvió la imagen', 'the picture is back')],
};

/* ── JUEGOS QUE RECOMIENDAN (de verdad existen) ── */
const JUEGOS = [
  ['Hollow Knight', 'está bien difícil, lo vas a sufrir', "it's really hard, you'll suffer"], ['Celeste', 'te va a hacer llorar y rabiar', "it'll make you cry and rage"],
  ['Stardew Valley', 'para un stream tranqui', 'for a chill stream'], ['Minecraft hardcore', 'a ver cuánto duras', "let's see how long you last"],
  ['Getting Over It', 'para ver cómo te enojas', 'so we can watch you rage'], ['Jump King', 'el juego de la rabia', 'the rage game'],
  ['Phasmophobia', 'con los de chat', 'with chat'], ['Lethal Company', 'con amigos es lo mejor', 'with friends it hits different'],
  ['Among Us', 'ya volvió a estar de moda', "it's back in style"], ['Fall Guys', 'para reírnos', 'for the laughs'],
  ['Elden Ring', 'sin morir, va', 'no deaths, go'], ['Hades', 'una run y ya', 'one run and done'], ['Terraria', 'un mundo nuevo', 'a fresh world'],
  ['Geometry Dash', 'el nivel más difícil', 'the hardest level'], ['Rocket League', 'una reta', 'one match'], ['GTA V', 'en modo historia otra vez', 'story mode again'],
  ['Pizza Tower', 'está bien loco', "it's crazy"], ['Cuphead', 'el jefe del dado', 'the dice boss'], ['Portal 2', 'en cooperativo', 'in co-op'], ['Undertale', 'ruta pacifista', 'pacifist route'],
];
/* ── VIDEOS QUE PIDEN QUE REACCIONES ── */
const VIDEOS = [
  ['el de la ardilla dramática', 'the dramatic chipmunk'], ['Charlie bit my finger', 'Charlie bit my finger'], ['el de «Gangnam Style»', 'Gangnam Style'],
  ['el de Nyan Cat 10 horas', 'Nyan Cat 10 hours'], ['el de «Never gonna give you up»', 'Never gonna give you up'], ['el de los gatos con pepinos', 'the cats vs cucumbers one'],
  ['el del «Leave Britney alone»', 'Leave Britney alone'], ['el de la cabra que grita', 'the screaming goat'], ['el de «Keyboard Cat»', 'Keyboard Cat'], ['el de «Harlem Shake»', 'Harlem Shake'],
];
/* ── MOMENTOS DE OTROS STREAMS (sucesos conocidos, sin inventar detalles) ── */
const RECUERDOS = [
  P('esto está más intenso que Twitch Plays Pokémon', 'this is more intense than Twitch Plays Pokémon'), P('me acordé de cuando Ninja jugó Fortnite con Drake', 'reminds me of Ninja playing Fortnite with Drake'),
  P('esto merece una Velada del Año', 'this deserves a Velada del Año'), P('más gritos que IShowSpeed', 'more screaming than IShowSpeed'),
  P('esto es nivel subathon de Kai Cenat', 'this is Kai Cenat subathon level'), P('igualito a cuando TheGrefg rompió el récord', 'just like when TheGrefg broke the record'),
  P('modo xQc: chat, is this real?', 'xQc mode: chat, is this real?'), P('se viene el clip del año como el de la Velada', 'clip of the year incoming, Velada style'),
  P('esto se va a clipear como los de Ibai', "this is getting clipped like Ibai's"), P('el «Kappa» original estaría orgulloso', 'the original Kappa would be proud'),
];
/* ── LOS TROLLS: groserías (de barrio, nunca contra nadie por quién es) y cómo regresan ── */
const MAJADERIAS = [P('¡pinche stream tan aburrido!', 'this damn stream is so boring!'), P('cállate wey, nadie te ve', 'shut up dude, nobody watches you'), P('ESTO ES UNA MIERDA', 'THIS IS GARBAGE'), P('vete a la verga con tu cámara', 'get lost with your camera'), P('streamer de quinta', 'bottom-tier streamer'), P('qué jeta tienes jajaja', "what a face lmao")];
const PERDON = [P('perdón, se me fue', 'sorry, I got carried away'), P('ya me calmé, lo siento', "I calmed down, sorry"), P('perdón mod, no vuelve a pasar', "sorry mod, won't happen again"), P('era broma, ¿sí?', 'it was a joke, ok?')];
const PEOR = [P('¿me callaste? JAJA aquí sigo', 'you muted me? LOL still here'), P('ni con timeout me van a callar', "not even a timeout will shut me up"), P('¡PINCHE MOD DE MIERDA!', 'DAMN GARBAGE MOD!'), P('me vale, sigo', "I don't care, still going")];
/* ── LAS EXCUSAS cuando les dices que sí juegas con ellos ── */
const EXCUSAS = [P('ah no, ahorita no puedo, mi mamá ocupa la compu', "ah no, can't right now, my mom needs the PC"), P('es que se me acabaron los datos', 'I ran out of data'), P('mi control no tiene pila jaja', "my controller has no battery lol"), P('ya me voy a dormir, mañana sí', "I'm going to sleep, tomorrow for sure"),
  P('no tengo el juego, pero luego lo compro', "I don't have the game, I'll buy it later"), P('es que me castigaron', "I'm grounded"), P('mi internet es de rancho', 'my internet is from the ranch'), P('jugaba pero me dio miedo que me ganes', 'I was going to but I got scared you would win'),
  P('se me olvidó mi contraseña', 'I forgot my password'), P('estoy en el camión', "I'm on the bus"), P('mi perro se comió el cable', 'my dog ate the cable'), P('ahorita no, tengo tarea', 'not now, I have homework')];
const PIDEN_JUGAR = [P('¿juegas conmigo?', 'will you play with me?'), P('agrégame, juguemos una', "add me, let's play one"), P('¿una reta? yo te gano', "one match? I'll beat you"), P('¿jugamos algo con el chat?', 'can we play something with chat?')];
/* ── ENCUESTAS Y APUESTAS (se resuelven con lo que de verdad pasa) ── */
const ENCUESTAS = [
  ['¿Qué juego sigue?', null], ['¿Se queda o se va la gorra?', ['Se queda', 'Se va']], ['¿Cuánto dura el stream?', ['1 hora', '3 horas', 'Hasta mañana']],
  ['¿Tacos o pizza?', ['Tacos', 'Pizza']], ['¿Le subimos a la música?', ['Sí', 'No', 'Más fuerte']], ['¿Quién es mejor?', ['El chat', 'El streamer']], ['¿Mejor meme?', ['Doge', 'Bonk', 'Lentes']],
];
const APUESTAS = [
  { q: '¿Se ríe en los próximos 2 minutos?', ev: ['risa'], si: 'Sí', no: 'No' }, { q: '¿Se va de la silla antes de 3 minutos?', ev: ['se_fue'], si: 'Se va', no: 'Aguanta' },
  { q: '¿Voltea a ver otra cosa en 1 minuto?', ev: ['izq', 'der'], si: 'Voltea', no: 'No voltea' }, { q: '¿Grita o hace ruido en 2 minutos?', ev: ['ruido'], si: 'Grita', no: 'Calladito' },
];
/* ── ENTRE ELLOS (Carlos: «que interactúen entre sí, que se hagan @ y hablen, se peleen»): pleitos de siempre ── */
const PLEITOS = [
  [P('los tacos de suadero son los mejores', 'suadero tacos are the best'), P('@{a} ni sabes, el pastor es rey', '@{a} you know nothing, al pastor is king'), P('@{b} pastor es para turistas', '@{b} al pastor is for tourists'), P('@{a} repite eso si te atreves', '@{a} say that again if you dare')],
  [P('la pizza con piña está buenísima', 'pineapple pizza is great'), P('@{a} borra eso', '@{a} delete that'), P('@{b} no la has probado bien', "@{b} you haven't tried it right"), P('@{a} me das asco jajaja', '@{a} you disgust me lol')],
  [P('Messi el mejor de la historia', 'Messi is the GOAT'), P('@{a} Cristiano le gana en todo', '@{a} Ronaldo beats him at everything'), P('@{b} ¿y los mundiales qué?', '@{b} and the World Cups?'), P('@{a} ya empezamos…', '@{a} here we go again…')],
  [P('iPhone > Android', 'iPhone > Android'), P('@{a} pagas el doble por menos', '@{a} you pay double for less'), P('@{b} al menos el mío no se traba', "@{b} at least mine doesn't lag"), P('@{a} cope', '@{a} cope')],
  [P('Minecraft es para niños', 'Minecraft is for kids'), P('@{a} dice el que pierde en Fortnite', '@{a} says the one who loses in Fortnite'), P('@{b} ¿quién te habló?', '@{b} who asked you?'), P('@{a} el chat te habló', '@{a} chat did')],
  [P('el streamer está mejor que ayer', 'streamer is better than yesterday'), P('@{a} lambiscón', '@{a} suck-up'), P('@{b} envidioso', '@{b} hater'), P('@{a} los dos cállense jajaja', '@{a} both of you shut up lol')],
];
const PLATICAS = [
  [P('¿alguien de Querétaro?', 'anyone from Querétaro?'), P('@{a} yo, de Corregidora', '@{a} me, from Corregidora'), P('@{b} ¡vecino!', '@{b} neighbor!')],
  [P('¿qué hora es allá?', 'what time is it there?'), P('@{a} las 3 de la mañana y aquí sigo', '@{a} 3 am and still here'), P('@{b} duérmete bro jajaja', '@{b} go to sleep bro lol')],
  [P('¿ya cenaron?', 'did you guys eat?'), P('@{a} unas quesadillas', '@{a} some quesadillas'), P('@{b} ¿con o sin queso?', '@{b} with or without cheese?'), P('@{a} no empieces', "@{a} don't start")],
  [P('primera vez aquí, ¿qué onda?', 'first time here, whats up?'), P('@{a} bienvenido, aquí puro caos', '@{a} welcome, pure chaos here'), P('@{b} ya veo jaja', '@{b} I can see lol')],
  [P('¿alguien juega Fortnite?', 'anyone play Fortnite?'), P('@{a} yo, agrégame', '@{a} me, add me'), P('@{b} ¿cuál es tu nombre?', "@{b} what's your name?"), P('@{a} el mismo de aquí', '@{a} same as here')],
];
const RESPUESTAS = [P('@{a} jajaja', '@{a} lmao'), P('@{a} x2', '@{a} x2'), P('@{a} literal', '@{a} literally'), P('@{a} nadie te preguntó', '@{a} nobody asked'), P('@{a} tienes razón', "@{a} you're right"), P('@{a} ¿neta?', '@{a} for real?'), P('@{a} no digas eso', "@{a} don't say that"), P('@{a} JAJAJA te pasas', '@{a} LMAO too much')];
const CALMA = [P('@{a} @{b} sin pelear, por favor', '@{a} @{b} no fighting please'), P('@{a} @{b} a la próxima es time out', '@{a} @{b} next time is a timeout')];
const EMOJIS = ['😂', '🤣', '💀', '🔥', '😭', '😳', '🤡', '👏', '💯', '❤️', '👀', '😎', '🥱', '🤯', '🥺', '😏', '😤', '🎉', '🐐', '🗿', '🫡', '🤓'];
/* LO QUE LES PIDES (Carlos: «que el chat pueda hacer lo que yo les diga, como un tren del hype; si les pido que manden
   un emoji, según su personalidad lo harán»): se oye por los subtítulos */
const EMOJI_DE = [[/fueg|lumbre|fire/, '🔥'], [/coraz|amor|love/, '❤️'], [/calaver|muert|skull/, '💀'], [/risa|jaja|rian|ríanse/, '😂'], [/payas|clown/, '🤡'], [/ojo/, '👀'],
  [/cabra|goat/, '🐐'], [/cien|100/, '💯'], [/aplau|clap/, '👏'], [/llor|tris/, '😭'], [/piedra|moai|roca/, '🗿'], [/saludo|salud|wave|hola/, '👋'], [/corona|rey|king/, '👑'], [/dinero|lana|varo/, '💸'], [/cohete/, '🚀'], [/fiesta|party/, '🎉'], [/rana|frog/, '🐸'], [/pato|duck/, '🦆']];
const TEXTO_DE = [[/(^|\s)efe?(\s|$)|\bF\b|pongan f\b/i, 'F'], [/\bW\b|doble ?u/i, 'W'], [/\bgg\b|ge ge/i, 'GG'], [/\bL\b/, 'L'], [/pog/i, 'POG']];
const QUIEN_HACE = { fan: .95, hype: 1, lurker: .3, troll: .35, gamer: .7, nostalgico: .6, apostador: .6, pregunton: .45, gringo: .7 };
const MODS = [{ nombre: 'MaziBot', color: '#46b3ff', insignia: 'BOT' }, { nombre: 'Moderadora_Luz', color: '#3ddc84', insignia: 'MOD' }];

export class Comunidad {
  constructor(escena) {
    this.escena = escena;
    this.gente = 250 + Math.floor(azar() * 1300); escena.gente = this.gente;
    /* los de siempre: cada uno con su nombre, color, personalidad e insignia */
    this.regulares = Array.from({ length: 34 }, () => this.persona());
    const t = ahora();
    this.prox = { chat: t + 2, audiencia: t + entre(40, 90), juego: t + entre(60, 140), video: t + entre(90, 200), recuerdo: t + entre(80, 180), troll: t + entre(70, 160),
      encuesta: t + entre(100, 200), apuesta: t + entre(150, 260), sorteo: t + entre(240, 420), jugar: t + entre(120, 260), ver: t + 3, entre: t + entre(25, 60) };
    /* el top de donadores del chat inventado (sólo en esta sesión; el de la gente de verdad vive en la mezcla) */
    this.donado = new Map();
    this.vista = 'normal'; this.castigados = new Map(); this.baneados = new Set(); this.esperaSi = null; this.apuesta = null; this.ronda = null;
  }
  persona(tipo) {
    tipo = tipo || this.sortearTipo();
    const ins = azar() < .12 ? 'VIP' : azar() < .35 ? `SUB ${1 + Math.floor(azar() * 30)}m` : '';
    return { nombre: usuario(), color: colorUsuario(), tipo, insignia: ins };
  }
  sortearTipo() { let s = 0; const tot = Object.values(PESO).reduce((a, b) => a + b, 0), r = azar() * tot; for (const k of TIPOS) { s += PESO[k]; if (r < s) return k; } return 'fan'; }
  /* alguien del chat: casi siempre un regular; a veces uno nuevo, que se queda */
  alguien(tipo) {
    const libres = this.regulares.filter((p) => !this.baneados.has(p.nombre) && !(this.castigados.get(p.nombre) > ahora()) && (!tipo || p.tipo === tipo));
    if (!libres.length || azar() < .15) { const p = this.persona(tipo); if (this.regulares.length < 80) this.regulares.push(p); return p; }
    return uno(libres);
  }
  /* las plantillas con @{a} y @{b} se llenan con quién dijo qué */
  con(m, a, b) { const f = (x) => x.replaceAll('{a}', a?.nombre || '').replaceAll('{b}', b?.nombre || ''); return [f(m[0]), f(m[1])]; }
  /** Un pleito o una plática: dos (o tres) se contestan con @; si se calienta, el mod pone orden. */
  entreEllos(pleito = azar() < .5) {
    const a = this.alguien(), b = this.alguien(), c = azar() < .35 ? this.alguien() : null, guion = uno(pleito ? PLEITOS : PLATICAS);
    guion.forEach((m, i) => setTimeout(() => this.decir(i % 2 ? b : a, this.con(m, i % 2 ? a : b, i % 2 ? a : b)), 700 + i * entre(1500, 2600)));
    const fin = 700 + guion.length * 2200;
    if (c) setTimeout(() => this.decir(c, this.con(uno(RESPUESTAS), uno([a, b]))), fin);
    if (pleito && azar() < .5) setTimeout(() => this.mod(...this.con(uno(CALMA), a, b)), fin + 1500);
  }
  /* con «Nada» de gente inventada se callan todos los inventados (hasta lo que ya venía en camino); los de verdad y los mods sí hablan */
  decir(p, [es, en], extra = {}) { if (this.callados && !p?.real && !MODS.includes(p)) return null;
    /* sin stream de verdad también hay trato especial: el top inventado en dorado y los subs en morado */
    /* sin dinero inventado: nadie inventado sale de sub ni de top donador */
    if (this.conDinero === false && p && !p.real && /^(SUB|TOP)/.test(p.insignia || '')) p = { ...p, insignia: '' };
    const v = this.conDinero !== false && p && !p.real && !MODS.includes(p) && !/sis|mod/.test(extra.clase || '') ? this.vipDe(p) : '';
    return this.escena.comentar({ texto: es, ingles: en, de: p, ...extra, ...(v ? { clase: [extra.clase, v].filter(Boolean).join(' ') } : {}) }); }
  /** TRATO ESPECIAL SIN STREAM (Carlos, 17 dic: «que también funcione desconectado»): lo que dona el chat inventado
      arma su propio top 3; esos salen con insignia TOP y burbuja dorada, y los subs con burbuja morada. */
  aportarSim(p, pesos) { const antes = this.lugarSim(p); this.donado.set(p.nombre, (this.donado.get(p.nombre) || 0) + pesos); this.ponerTops(); const l = this.lugarSim(p); return { lugar: l, subio: l && (!antes || l < antes), total: this.donado.get(p.nombre) }; }
  topSim(n = 3) { return [...this.donado.entries()].sort((a, b) => b[1] - a[1]).slice(0, n); }
  lugarSim(p) { return this.topSim().findIndex(([n]) => n === p.nombre) + 1; }
  ponerTops() { for (const p of this.regulares) { const l = this.lugarSim(p); if (l) { if (!/^TOP/.test(p.insignia || '')) p.subIns = p.insignia; p.insignia = `TOP ${l}`; } else if (/^TOP/.test(p.insignia || '')) p.insignia = p.subIns || ''; } }
  vipDe(p) { const l = this.lugarSim(p); return l ? `vip-top vip-${l}` : /^(SUB|MIEMBRO)/.test(p.insignia || '') ? 'vip-sub' : ''; }
  sistema(es, en) { return this.escena.comentar({ texto: es, ingles: en, de: { nombre: '', color: '#bba8ff' }, clase: 'sis' }); }
  /* en modo Twitch (sin gente inventada) sólo habla MaziBot, que dice que es bot: nada de mods inventados */
  mod(es, en) { return this.decir(this.callados ? MODS[0] : uno(MODS), [es, en], { clase: 'mod' }); }

  /** Cada segundo (lo llama el director). `vigia` dice si hay cara; `luz` la mide la escena de su propio lienzo. */
  tic(vigia) {
    const t = ahora(), e = this.escena;
    /* el chat corre más rápido entre más gente hay */
    if (t >= this.prox.chat) {
      const p = this.alguien(), pool = HABLA[p.tipo];
      if (this.vista !== 'normal' && azar() < .5) this.decir(p, uno(VE[this.vista]));
      else if (azar() < .08) this.decir(p, ['', ''], { sticker: this.sticker?.() });   /* un sticker solo */
      else if (azar() < .1) this.decir(p, [uno(EMOJIS).repeat(1 + Math.floor(azar() * 4)), '']);   /* puro emoji */
      else { const [es, en] = uno(pool); this.decir(p, [azar() < .22 ? es + ' ' + uno(EMOJIS) : es, en]); }
      /* a veces otro le contesta con @ */
      if (azar() < .22) { const q = this.alguien(); if (q !== p) setTimeout(() => this.decir(q, this.con(uno(RESPUESTAS), p)), entre(900, 2400)); }
      this.prox.chat = t + Math.max(1.1, 8 - Math.log10(this.gente) * 2) * entre(.6, 1.4) * (this.ritmo || 1);
    }
    /* lo que se ve: apagada o tapada, el techo, nadie en la silla */
    if (t >= this.prox.ver) {
      this.prox.ver = t + 3;
      const l = e.medirLuz?.(); let v = 'normal';
      if (l) { if (l.media < 22) v = 'oscuro'; else if (!vigia?.estado?.cara && l.desv < 14) v = 'techo'; else if (!vigia?.estado?.cara && vigia?.estado?.sinCaraDesde && t - vigia.estado.sinCaraDesde > 6) v = 'vacio'; }
      if (v !== this.vista) {
        const antes = this.vista; this.vista = v;
        const lista = v === 'normal' ? (antes === 'oscuro' ? VE.luz : antes === 'vacio' ? VE.volvio : VE.luz) : VE[v];
        const n = 2 + Math.floor(azar() * 3); for (let i = 0; i < n; i++) setTimeout(() => this.decir(this.alguien(), uno(lista)), 300 + i * entre(500, 1100));
        if (v === 'oscuro' || v === 'vacio') this.audiencia(-entre(.03, .12));
        if (v !== 'normal' && azar() < .5) setTimeout(() => this.alMeme?.(v === 'vacio' ? 'se_fue' : v), 2500);
        /* si te vas: el letrero de «vuelvo en 5 minutos»; si vuelves, se quita */
        this.alBrb?.(v === 'vacio');
      }
    }
    if (t >= this.prox.entre) { this.prox.entre = t + entre(35, 85); this.entreEllos(); }
    if (t >= this.prox.audiencia) { this.prox.audiencia = t + entre(35, 110); this.cambioAudiencia(); }
    if (t >= this.prox.juego) { this.prox.juego = t + entre(120, 260); const p = this.alguien('gamer'), [n, es, en] = uno(JUEGOS); this.decir(p, P(`juega ${n}, ${es}`, `play ${n}, ${en}`)); setTimeout(() => this.decir(this.alguien(), azar() < .5 ? P(`+1 a ${n}`, `+1 for ${n}`) : P(`nooo, ${n} no`, `nooo, not ${n}`)), 1800); }
    if (t >= this.prox.video) { this.prox.video = t + entre(150, 320); const [es, en] = uno(VIDEOS); this.decir(this.alguien(), P(`reacciona al video de ${es}`, `react to ${en}`)); if (azar() < .6) setTimeout(() => this.decir(this.alguien(), P('SÍ, ese', 'YES, that one')), 1400); }
    if (t >= this.prox.recuerdo) { this.prox.recuerdo = t + entre(160, 330); this.decir(this.alguien('nostalgico'), uno(RECUERDOS)); }
    if (t >= this.prox.troll) { this.prox.troll = t + entre(150, 330); this.troll(); }
    if (t >= this.prox.jugar && !this.esperaSi) { this.prox.jugar = t + entre(180, 360); const p = this.alguien(); this.decir(p, uno(PIDEN_JUGAR)); this.esperaSi = { p, hasta: t + 25 }; }
    if (this.esperaSi && t > this.esperaSi.hasta) { const p = this.esperaSi.p; this.esperaSi = null; if (azar() < .4) this.decir(p, P('bueno, otro día…', 'ok, some other day…')); }
    if (!this.ronda && t >= this.prox.encuesta) { this.prox.encuesta = t + entre(260, 460); this.encuesta(); }
    if (!this.ronda && !this.apuesta && t >= this.prox.apuesta) { this.prox.apuesta = t + entre(300, 520); this.abrirApuesta(); }
    if (!this.ronda && t >= this.prox.sorteo) { this.prox.sorteo = t + entre(420, 720); this.sorteo(); }
    if (this.apuesta && t > this.apuesta.hasta) this.cerrarApuesta(false);
    e.gente = this.gente;
  }

  /* ── LA AUDIENCIA sube y baja: raids, se van a comer, alguien te comparte ── */
  audiencia(k) { this.gente = Math.max(25, Math.round(this.gente * (1 + k))); }
  cambioAudiencia() {
    const r = azar();
    if (r < .18 && this.conAlertas !== false) { const de = usuario(), n = Math.round(entre(40, 600)); this.gente += n; this.escena.alerta?.({ tipo: 'raid', arriba: de, abajo: `llegó con ${n} personas` }); this.sistema(`¡RAID de ${de} con ${n} personas!`, `RAID from ${de} with ${n} viewers!`); this.alMeme?.('raid'); this.alMuro?.();
      for (let i = 0; i < 6; i++) setTimeout(() => this.decir(this.persona('hype'), uno([P('LLEGAMOS', 'WE ARRIVED'), P(`venimos de con ${de}`, `coming from ${de}`), P('hola a todos', 'hi everyone'), P('RAID RAID RAID', 'RAID RAID RAID')])), 400 + i * 600); }
    else if (this.conGente === false) {}
    else if (r < .32) { this.audiencia(-entre(.15, .3)); this.decir(this.alguien(), uno([P('se fue la mitad, ¿qué pasó?', 'half left, what happened?'), P('bajaron los viewers F', 'viewers dropped F'), P('se fueron a comer', 'they went to eat')])); }
    else if (r < .45) { this.audiencia(entre(.2, .45)); this.decir(this.alguien(), uno([P('alguien compartió el stream', 'someone shared the stream'), P('¡estamos creciendo!', "we're growing!"), P(`¡ya somos ${this.gente}!`, `we're ${this.gente} now!`)])); }
    else this.audiencia(entre(-.06, .08));
  }

  /* ── EL TROLL: grosería → el mod borra y castiga → regresa perdón o peor → ban ── */
  troll() {
    const p = this.alguien('troll'), el = this.decir(p, uno(MAJADERIAS));
    setTimeout(() => {
      this.escena.tachar?.(el);
      const ban = this.castigados.has(p.nombre);
      if (ban) { this.baneados.add(p.nombre); this.mod(`${p.nombre} fue baneado permanentemente.`, `${p.nombre} has been permanently banned.`); this.alMeme?.('ban'); this.decir(this.alguien(), uno([P('ADIÓS', 'BYE'), P('se lo ganó', 'he earned it'), P('F por el troll', 'F for the troll'), P('justicia', 'justice')])); return; }
      const seg = uno([60, 120, 300]); this.castigados.set(p.nombre, ahora() + 20);
      this.mod(`${p.nombre} recibió un time out de ${seg} s. Aquí se respeta.`, `${p.nombre} was timed out for ${seg}s. Respect here.`);
      setTimeout(() => this.decir(this.alguien(), uno([P('jajaja lo callaron', 'lmao he got muted'), P('el mod no perdona', 'the mod shows no mercy'), P('bien ahí mod', 'nice one mod')])), 1500);
      setTimeout(() => { if (azar() < .55) this.decir(p, uno(PERDON)); else { const otra = this.decir(p, uno(PEOR)); setTimeout(() => { this.escena.tachar?.(otra); this.baneados.add(p.nombre); this.mod(`${p.nombre} fue baneado. Se le advirtió.`, `${p.nombre} was banned. He was warned.`); }, 1600); } }, 20000);
    }, 1800);
  }

  /* ── ENCUESTA: 30 s votando, barras que se llenan, y el resultado ── */
  encuesta() {
    if (this.apuesta || this.ronda) return;   /* una tarjeta a la vez */
    let [q, ops] = uno(ENCUESTAS); if (!ops) ops = [0, 1, 2].map(() => uno(JUEGOS)[0]).filter((x, i, a) => a.indexOf(x) === i);
    const votos = ops.map(() => 0), fin = ahora() + 30; this.ronda = 'encuesta';
    /* la gente de verdad vota escribiendo 1, 2, 3 o la opción (mezcla.js) */
    this.encuestaViva = { ops, votos, votaron: new Set() };
    if (this.mezcla?.activos().length) this.sistema(`Vota escribiendo ${ops.map((o, i) => `${i + 1} = ${o}`).join(', ')}`, 'Vote with the number');
    this.sistema(`ENCUESTA: ${q}`, `POLL: ${q}`);
    const paso = () => { if (ahora() > fin) { const g = votos.indexOf(Math.max(...votos)); this.escena.tarjeta?.(null); this.encuestaViva = null; this.sistema(`Ganó «${ops[g]}» con ${votos[g]} votos`, `"${ops[g]}" won with ${votos[g]} votes`); this.ronda = null; return; }
      const n = Math.max(1, Math.round(this.gente / 120 * entre(.3, 1.2))); for (let i = 0; i < n; i++) votos[Math.floor(azar() ** 1.4 * ops.length)]++;
      this.escena.tarjeta?.({ titulo: 'Encuesta', q, ops, votos, resta: Math.ceil(fin - ahora()) }); setTimeout(paso, 900); };
    paso();
    setTimeout(() => { const o = uno(ops); this.decir(this.alguien(), P(`voté por ${o}`, `voted for ${o}`)); }, 3000);
  }
  /* ── APUESTA con puntos del canal: se resuelve con lo que el vigía ve ── */
  abrirApuesta() {
    const a = uno(APUESTAS), dur = /1 minuto/.test(a.q) ? 60 : /3 minutos/.test(a.q) ? 180 : 120;
    this.apuesta = { ...a, hasta: ahora() + dur, si: Math.round(entre(2000, 60000)), no: Math.round(entre(2000, 60000)) };
    this.sistema(`APUESTA: ${a.q}`, `PREDICTION: ${a.q}`);
    if (this.mezcla?.activos().length) this.sistema('Apuesta tus Migajas Z: !si 100 o !no 100', 'Bet your Z Crumbs: !si 100 or !no 100');
    const pinta = () => { if (!this.apuesta) return; const b = this.apuesta; this.escena.tarjeta?.({ titulo: 'Apuesta', q: b.q, ops: [a.si, a.no], votos: [b.si, b.no], resta: Math.ceil(b.hasta - ahora()), puntos: true });
      if (azar() < .5) b[azar() < .5 ? 'si' : 'no'] += Math.round(entre(100, 5000)); setTimeout(pinta, 1000); };
    pinta();
    for (let i = 0; i < 3; i++) setTimeout(() => this.decir(this.alguien('apostador'), uno(HABLA.apostador)), 2000 + i * 3500);
  }
  cerrarApuesta(paso) {
    const b = this.apuesta; if (!b) return; this.mezcla?.pagarApuesta(paso ? 'si' : 'no', b.reales || []); this.apuesta = null; this.escena.tarjeta?.(null);
    const gana = paso ? b.si : b.no, quien = paso ? HABLA.apostador : null;
    this.sistema(`Resultado: «${paso ? APUESTAS.find((x) => x.q === b.q).si : APUESTAS.find((x) => x.q === b.q).no}». Se repartieron ${(b.si + b.no).toLocaleString('es-MX')} puntos`, `Result: "${paso ? 'yes' : 'no'}". ${(b.si + b.no).toLocaleString('en-US')} points paid out`);
    this.decir(this.alguien('apostador'), uno(paso ? [P('LO SABÍA', 'I KNEW IT'), P('me hice rico', 'I got rich')] : [P('perdí todo otra vez', 'lost everything again'), P('nunca más apuesto', 'never betting again')]));
    void gana; void quien;
  }
  /* ── SORTEO: !sorteo y un ganador ── */
  sorteo() {
    if (this.ronda) return;
    const premio = uno(['un sub de regalo', 'un saludo en el próximo video', 'escoger el siguiente juego', 'un dibujo del streamer']), en = { 'un sub de regalo': 'a gift sub', 'un saludo en el próximo video': 'a shoutout in the next video', 'escoger el siguiente juego': 'picking the next game', 'un dibujo del streamer': "a drawing by the streamer" }[premio];
    this.ronda = 'sorteo'; this.entrantesReales = []; this.sistema(`SORTEO: escribe !sorteo para ganar ${premio}`, `GIVEAWAY: type !sorteo to win ${en}`);
    const n = 8 + Math.floor(azar() * 8); for (let i = 0; i < n; i++) setTimeout(() => this.decir(this.alguien(), P('!sorteo', '!sorteo')), 600 + i * entre(500, 1100));
    setTimeout(() => { const r = this.entrantesReales || [], g = r.length && azar() < .6 ? uno(r) : this.alguien(); this.sistema(`¡Ganó ${g.nombre}! Se lleva ${premio}`, `${g.nombre} won ${en}!`); setTimeout(() => this.decir(g, uno([P('NO MAMES GANÉ', 'NO WAY I WON'), P('gracias gracias gracias', 'thank you thank you'), P('primera vez que gano algo', 'first time I win anything')])), 1200);
      setTimeout(() => this.decir(this.alguien('troll'), P('arreglado', 'rigged')), 2600); this.ronda = null; }, 14000);
  }

  /* lo que el vigía ve: reacciones extra y resolver la apuesta */
  alEvento(tipo) {
    if (this.apuesta?.ev.includes(tipo)) this.cerrarApuesta(true);
    if (tipo === 'risa' && azar() < .5) this.decir(this.alguien('hype'), uno([P('se rió JAJAJA', 'he laughed LMAO'), P('esa risa es contagiosa', "that laugh is contagious")]));
  }
  /* lo que dices: órdenes al chat, y un «sí» a quien pidió jugar dispara las excusas */
  alFrase(f) {
    const s = f.toLowerCase();
    if (/tren del hype|hype train/.test(s)) this.trenHype();
    else if (/(manden|pongan|echen|escriban|tiren|spameen|spam|avienten|suelten|llenen)\b/.test(s)) {
      const e = EMOJI_DE.find(([r]) => r.test(s))?.[1] || TEXTO_DE.find(([r]) => r.test(f))?.[1] || (s.match(/\p{Extended_Pictographic}/u) || [])[0];
      if (e) this.obedecer(e);
    }
    else if (/(hagan|hacemos|vamos a hacer|abran) (una )?encuesta/.test(s)) this.encuesta();
    else if (/(hagan|hacemos|vamos a hacer) (un )?sorteo/.test(s)) this.sorteo();
    else if (/(hagan|abran) (una )?apuesta|apuesten/.test(s)) this.abrirApuesta();
    if (this.esperaSi && /(^|\s)(sí|si|va|dale|órale|orale|claro|juguemos|vamos|sale)(\s|$|[,.!])/.test(s)) {
      const p = this.esperaSi.p; this.esperaSi = null; const n = 1 + Math.floor(azar() * 3);
      for (let i = 0; i < n; i++) setTimeout(() => this.decir(p, i ? uno([P('pero en serio otro día sí', 'but for real another day'), P('y además…', 'and also…'), P('ya me hablaron, bye', "they're calling me, bye")]) : uno(EXCUSAS)), 1200 + i * 2600);
      setTimeout(() => this.decir(this.alguien(), uno([P('siempre lo mismo con este', 'always the same with this guy'), P('excusas premium', 'premium excuses'), P('JAJAJA se rajó', 'LMAO he chickened out')])), 1200 + n * 2600 + 800);
    }
  }
  /** Mandan lo que pediste, cada quien a su modo: el fan sí, el lurker casi no, el troll a veces se niega. */
  obedecer(e) {
    const n = Math.round(Math.min(16, 5 + this.gente / 150)), esp = e.length <= 2 || /\p{Extended_Pictographic}/u.test(e);
    for (let i = 0; i < n; i++) setTimeout(() => { const p = this.alguien();
      if (azar() > (QUIEN_HACE[p.tipo] ?? .6)) { if (p.tipo === 'troll' && azar() < .5) this.decir(p, uno([P('no quiero', "I don't want to"), P('oblígame', 'make me'), P(`${e}… mentira`, `${e}… jk`)])); return; }
      const veces = 1 + Math.floor(azar() * (p.tipo === 'hype' ? 6 : 3)), txt = esp ? e.repeat(veces) : (e + ' ').repeat(veces).trim();
      this.decir(p, p.tipo === 'gringo' ? [txt + ' lets gooo', txt + ' lets gooo'] : [azar() < .2 ? txt + ' ' + uno(['vamos', 'ahí va', 'arre', 'pa ti']) : txt, '']); }, 300 + i * entre(180, 520));
  }
  /** El tren del hype: 90 s; el chat se pone loco, llueven bits y subs, y la barra sube de nivel. */
  trenHype() {
    if (this.tren) return; const t0 = ahora(); this.tren = { nivel: 1, avance: 0 };
    this.sistema('¡EMPEZÓ EL TREN DEL HYPE!', 'HYPE TRAIN STARTED!'); this.alMuro?.();
    const paso = () => { const tr = this.tren; if (!tr) return; const resta = Math.ceil(90 - (ahora() - t0));
      if (resta <= 0) { this.escena.tren?.(null); this.sistema(`¡Tren del hype terminado en NIVEL ${tr.nivel}!`, `Hype train ended at LEVEL ${tr.nivel}!`); this.tren = null; return; }
      for (let i = 0; i < 2; i++) this.decir(this.alguien('hype'), uno([P('CHOO CHOO', 'CHOO CHOO'), P('🚂🚂🚂', ''), P('TREN TREN TREN', 'TRAIN TRAIN TRAIN'), P('SUBAN AL TREN', 'GET ON THE TRAIN'), P('🔥🔥🔥', ''), P('VAMOS NIVEL 5', "LET'S GO LEVEL 5")]));
      tr.avance += entre(.03, .09) + (azar() < .15 ? .2 : 0); if (azar() < .2) this.alBits?.();
      if (tr.avance >= 1 && tr.nivel < 5) { tr.nivel++; tr.avance = 0; this.escena.sonido?.('regalo'); this.sistema(`¡Tren del hype NIVEL ${tr.nivel}!`, `Hype train LEVEL ${tr.nivel}!`); this.alMuro?.(); } else if (tr.avance > 1) tr.avance = 1;
      this.escena.tren?.({ nivel: tr.nivel, avance: tr.avance, resta }); setTimeout(paso, 1500); };
    paso();
  }
  /* quién hizo el clip: un regular (a veces el VIP) */
  clipero() { const p = this.alguien(); setTimeout(() => this.decir(p, uno([P('CLIPEADO', 'CLIPPED'), P('ya lo clipeé', 'I clipped it'), P('eso va pa TikTok', 'that goes to TikTok')])), 500); return p; }
}

/* las frases de más (frases.js): se suman a cada lista */
import EXTRA from './frases.js';
for (const k in HABLA) if (EXTRA['HABLA.' + k]) HABLA[k].push(...EXTRA['HABLA.' + k]);
for (const k in VE) if (EXTRA['VE.' + k]) VE[k].push(...EXTRA['VE.' + k]);
for (const [k, l] of Object.entries({ MAJADERIAS, PERDON, PEOR, EXCUSAS, PIDEN_JUGAR, RESPUESTAS, CALMA, RECUERDOS, PLEITOS, PLATICAS })) if (EXTRA[k]) l.push(...EXTRA[k]);
