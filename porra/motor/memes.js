/* LOS TEXTOS DE LA PORRA (Carlos, 16 dic: «como si tuviera una comunidad viéndome y apoyándome… miles de memes,
   con textos diferentes cada vez», y luego: «enfócate en cultura popular en todos los idiomas, y siempre con una
   breve traducción al inglés abajo del texto»).
   Cada pieza viene en pareja [texto, inglés]: el texto se arma al momento juntando piezas, y la traducción se arma
   igual, pieza por pieza, así que nunca falta. Si el texto ya está en inglés, no lleva traducción.
   Sin emojis (regla de la casa): «XD», «JAJAJA» y «!!!» hacen ese trabajo. */

let sem = (Date.now() % 2147483646) + 1;
export const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
export const uno = (l) => l[Math.floor(azar() * l.length)];
const P = (es, en) => [es, en];
const junta = (...ps) => [ps.map((p) => p[0]).filter(Boolean).join(' '), ps.map((p) => p[1]).filter(Boolean).join(' ')];

/* ── español de México ── */
const INTER = [P('oh', 'oh'), P('nmms', 'no way'), P('no mames', 'no way'), P('wey', 'dude'), P('ALV', 'damn'), P('uff', 'oof'), P('órale', 'whoa'), P('a la verga', 'holy crap'), P('chale', 'dang'), P('híjole', 'yikes'), P('ah caray', 'well well'), P('aguas', 'heads up'), P('ya valió', "it's over"), P('mira nomás', 'just look')];
const RISA = [P('JAJAJA', 'LOL'), P('JAJAJAJA', 'LMAO'), P('XD', 'XD'), P('XDDD', 'XD'), P('jsjsjs', 'lol'), P('JAJSJAJS', 'LMAO'), P('KJSKJSKJS', 'LMAO'), P('me meo', "I'm dying")];
const ELOGIO = [P('la mera verga', 'the absolute GOAT'), P('bien cool', 'so cool'), P('bien guapo', 'so handsome'), P('un crack', 'a legend'), P('un rey', 'a king'), P('el más chingón', 'the best of the best'), P('bien perrón', 'super dope'), P('otro nivel', 'another level'), P('bien mamado', 'jacked'), P('el GOAT', 'the GOAT'), P('bien facherito', 'drip check passed'), P('el patrón', 'the boss')];
const INSULTO = [P('un pendejo', 'an idiot'), P('un menso', 'a dummy'), P('un baboso', 'a fool'), P('un payaso', 'a clown'), P('un caso perdido', 'a lost cause'), P('un tontito', 'a silly goose'), P('un mamón', 'a show-off'), P('un cabezón', 'a bighead')];
const CAGADA = [P('la cagó', 'messed up'), P('valió verga', "it's so over"), P('valió madre', 'it went to hell'), P('ya se chingó', "he's done for"), P('se le cayó el sistema', 'system crashed'), P('mal ahí', 'not great'), P('se le quemó el arroz', 'burned the rice')];
const SUJETO = [P('este wey', 'this guy'), P('el compa', 'my guy'), P('el patrón', 'the boss'), P('mi rey', 'my king'), P('el jefe', 'the chief'), P('el morro', 'the kid'), P('el bro', 'bro'), P('el palomazi', 'Palomazi'), P('nuestro héroe', 'our hero'), P('el protagonista', 'the main character')];
const MIREN = [P('mírenlo', 'look at him'), P('chequen', 'check it'), P('vean esto', 'watch this'), P('graben esto', 'clip this'), P('atención con', 'eyes on')];

/* ── cultura pop de todo el mundo: [texto, inglés] ── */
const MUNDO = [
  // inglés (internet)
  P('SHEEEESH', ''), P('W RIZZ', ''), P('skill issue', ''), P('EMOTIONAL DAMAGE', ''), P("it's so over", ''), P("we're so back", ''), P('main character energy', ''), P('the rizzler', ''),
  P('sigma moment', ''), P('NPC behavior', ''), P('+1000 aura', ''), P('-1000 aura', ''), P('this is fine', ''), P('Ohio moment', ''), P('touch grass', ''), P('big brain time', ''),
  P('STONKS', ''), P('not stonks', ''), P('suffering from success', ''), P('to be continued...', ''), P('MISSION PASSED', ''), P('WASTED', ''), P('he\'s cooking', ''), P('let him cook', ''),
  P('caught in 4K', ''), P('no thoughts, head empty', ''), P('built different', ''), P('ate and left no crumbs', ''), P('bro really said', ''), P('the audacity', ''), P('certified classic', ''),
  // japonés
  P('なに?!', 'what?!'), P('すごい!', 'amazing!'), P('かわいい', 'cute'), P('お前はもう死んでいる', "you're already dead"), P('やめて!', 'stop it!'), P('バカ!', 'idiot!'), P('頑張って!', 'you got this!'), P('やった!', 'I did it!'), P('マジで?', 'for real?'), P('草', 'lol (lit. «grass»)'),
  // coreano
  P('대박!', 'awesome!'), P('아이고~', 'oh my~'), P('화이팅!', 'fighting! (go!)'), P('헐', 'OMG'), P('ㅋㅋㅋㅋ', 'lololol'), P('진짜?', 'really?'),
  // portugués de Brasil (el funk)
  P('que isso, meu filho, calma', 'whoa son, calm down'), P('é o pai!', "it's the GOAT (lit. «it's dad»)"), P('brabo demais', 'way too savage'), P('olha ele!', 'look at him!'), P('receba!', 'take that!'), P('tá pegando fogo, bicho!', "it's on fire, dude!"), P('kkkkkk', 'lololol'), P('ninguém liga', 'nobody cares'),
  // francés, italiano, alemán
  P('oh là là', 'oh my'), P("c'est magnifique", "it's magnificent"), P('quoi?!', 'what?!'), P('incroyable', 'incredible'), P('mamma mia!', 'oh my god!'), P('che cosa?!', 'what?!'), P('bellissimo', 'gorgeous'), P('wunderbar!', 'wonderful!'), P('was ist los?', "what's going on?"), P('genau!', 'exactly!'),
  // ruso, chino, hindi, árabe, turco
  P('давай!', "let's go!"), P('блин!', 'damn!'), P('ну погоди!', 'just you wait!'), P('牛逼!', 'badass!'), P('加油!', 'go for it!'), P('哈哈哈哈', 'hahaha'), P('666', 'so skilled (Chinese slang)'),
  P('arre bhai!', 'hey bro!'), P('kya baat hai!', 'what a moment!'), P('يلا!', "let's go!"), P('حبيبي', 'my dear'), P('helal olsun!', 'well done!'),
];
const REMATE = [P('', ''), P('', ''), P('XD', 'XD'), P('jaja', 'lol'), P('alv', 'damn'), P('wey', 'dude'), P('!!!', '!!!'), P('XDD', 'XD'), P('bro', 'bro')];
const CHAT = [P('W', ''), P('L', ''), P('GG', ''), P('F', ''), P('+1', ''), P('CLIP IT', ''), P('quién es él', 'who is he'), P('sus', ''), P('no way', ''), P('saludos', 'greetings'), P('te amo bro', 'love you bro'), P('momentazo', 'huge moment'),
  P('documental', 'documentary'), P('contexto?', 'context?'), P('el aura', 'the aura'), P('ratio', ''), P('cine', 'cinema'), P('qué acabo de ver', 'what did I just watch'), P('replay', ''), P('otra vez', 'again'), P('sí le sabe', 'he knows his stuff'), P('aplausos', 'applause')];

/* ── qué decir según lo que pasó ── */
const MOTIVO = {
  volteos: [P('buscando a su ex', 'looking for his ex'), P('buscando el wifi', 'looking for wifi'), P('buscando su dignidad', 'looking for his dignity'), P('buscando la salida', 'looking for the exit'), P('buscando problemas', 'looking for trouble'), P('buscando al Uber', 'looking for the Uber')],
  risa: [P('se mató de risa', 'died laughing'), P('no aguantó', "couldn't hold it"), P('tiene alma', 'has a soul'), P('se ríe solo', 'laughs alone')],
  sonrie: [P('qué sonrisa', 'what a smile'), P('enamoró a todos', 'made everyone fall in love'), P('qué carisma', 'such charisma'), P('sonrisa de comercial', 'commercial smile')],
  sorpresa: [P('vio su saldo', 'saw his bank balance'), P('se enteró del chisme', 'heard the gossip'), P('leyó el chat', 'read the chat'), P('vio el precio', 'saw the price')],
  boca: [P('está cantando', "he's singing"), P('se echó un bostezo', 'yawned'), P('va a decir algo importante', 'about to say something big')],
  dormido: [P('entró en modo ahorro', 'battery saver mode'), P('cargando...', 'loading...'), P('se apagó', 'shut down'), P('está meditando', "he's meditating")],
  se_fue: [P('abandonó el stream', 'left the stream'), P('fue por cigarros', 'went out for cigarettes'), P('desapareció', 'vanished'), P('salió por papas', 'went for chips')],
  regreso: [P('VOLVIÓ', "HE'S BACK"), P('regresó el rey', 'the king returns'), P('resucitó', 'he respawned'), P('apareció', 'he appeared')],
  movimiento: [P('se puso a bailar', 'started dancing'), P('está poseído', "he's possessed"), P('trae energía', 'got energy'), P('tiene ritmo', 'got rhythm')],
  cambio: [P('cambió de misión', 'switched missions'), P('multitarea nivel dios', 'god-tier multitasking'), P('speedrun de pestañas', 'tab speedrun'), P('ya se aburrió', 'already bored')],
  accion: [P('se puso intenso', 'got intense'), P('qué cine', 'pure cinema'), P('está pasando algo', 'something is happening')],
  quieto: [P('concentradísimo', 'locked in'), P('en la zona', 'in the zone'), P('ni parpadea', "doesn't even blink"), P('trabajando duro', 'working hard')],
};
const ALIAS = { izq: 'volteos', der: 'volteos', centro: 'volteos' };

function crudo(evento) {
  const tipo = ALIAS[evento] || evento, mot = MOTIVO[tipo];
  const r = azar();
  if (r < .42) return uno(MUNDO);                                                   // cultura pop de cualquier idioma
  if (mot && r < .72) return junta(uno(INTER), uno(SUJETO), uno(mot), uno(REMATE));
  if (r < .82) return junta(uno(MIREN), uno(SUJETO), P(',', ','), uno(uno([ELOGIO, INSULTO])));
  if (r < .9) return junta(uno(INTER), uno(SUJETO), uno(CAGADA));
  return junta(uno(RISA), uno(REMATE));
}
/** El letrero grande del clip: { texto, ingles } (ingles vacío si ya está en inglés). Nunca repite el último. */
let ultimo = '';
export function meme(evento = 'cualquiera') {
  let t; for (let i = 0; i < 8; i++) { t = crudo(evento); if (t[0] !== ultimo) break; }
  ultimo = t[0];
  const texto = t[0].replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
  const ingles = (t[1] || '').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
  return { texto, ingles: ingles && ingles.toLowerCase() !== texto.toLowerCase() ? ingles : '' };
}
/** Un comentario de la porra, también con su inglés. */
export function comentario(evento = 'cualquiera') {
  const r = azar(); let t;
  if (r < .2) t = uno(RISA); else if (r < .45) t = uno(CHAT); else if (r < .8) t = uno(MUNDO); else return meme(evento);
  return { texto: t[0], ingles: t[1] && t[1].toLowerCase() !== t[0].toLowerCase() ? t[1] : '' };
}

/* nombres de la porra: de todos lados, como un chat de verdad */
const N1 = ['Tacos', 'Pollo', 'Gato', 'Dark', 'Xx', 'Don', 'Toxico', 'Rey', 'Lobo', 'Neko', 'Kawaii', 'Sakura', 'Mochi', 'Oppa', 'Brabo', 'Mlk', 'Habibi', 'Baguette', 'Pasta', 'Vodka', 'Panda', 'Elote', 'Ganso', 'Sigma', 'Npc', 'Ohio'];
const N2 = ['Gamer', 'Loco', 'Mx', 'BR', 'JP', 'KR', 'Fan', 'Killer', '777', 'Uwu', 'Ninja', 'Pro', 'XD', 'Real', 'Oficial', 'Chan', 'San', 'Kun', 'Lord', 'Main'];
export function usuario() { return uno(N1) + uno(['', '_', '']) + uno(N2) + (azar() < .6 ? Math.floor(azar() * 999) : ''); }
export function colorUsuario() { return `hsl(${Math.floor(azar() * 360)} 85% ${62 + Math.floor(azar() * 14)}%)`; }

export const ESTILOS = ['impacto', 'caja', 'subtitulo', 'grito'];
export function estilo() { return uno(ESTILOS); }

/* los gags (pat pat, bonk…) traen su propio letrero */
export const GAGS = {
  pat: [P('pat pat', ''), P('buen chico', 'good boy'), P('ya, ya, todo bien', "there there, it's okay"), P('よしよし', 'there there'), P('잘했어', 'good job'), P('tadinho', 'poor thing'), P('quién es un buen niño?', "who's a good boy?")],
  bonk: [P('BONK', ''), P('BONK! a la cárcel', 'BONK! go to jail'), P('ponte a chambear', 'get back to work'), P('ひどい!', 'how cruel!'), P('toma!', 'take that!'), P('reinicio forzado', 'forced reboot'), P('critical hit!', '')],
};
export function gag(tipo) { const t = uno(GAGS[tipo]); return { texto: t[0], ingles: t[1] }; }

/* EL CHAT QUE SÍ TE VE (Carlos: «que el chat reaccione a cosas que realmente pasan»): una reacción por evento */
const CHAT_EVENTO = {
  ruido: [P('salud!', 'bless you!'), P('¿estás bien?', 'you ok?'), P('qué fue eso', 'what was that'), P('お大事に', 'take care'), P('saúde!', 'bless you!'), P('el demonio salió', 'the demon came out')],
  risa: [P('JAJAJA qué pasó', 'LOL what happened'), P('se rió solo', 'he laughed alone'), P('cuenta el chiste', 'tell us the joke'), P('esa risa', 'that laugh'), P('ㅋㅋㅋㅋ', 'lololol')],
  izq: [P('qué ves??', 'what are you looking at??'), P('hay alguien ahí?', 'is someone there?'), P('a la izquierda', 'to the left')], der: [P('qué hay a la derecha', "what's on the right"), P('le hablaron?', 'did someone call him?'), P('radar activado', 'radar on')],
  centro: [P('ya regresó la mirada', 'eyes back on us'), P('nos ve', 'he sees us')],
  se_fue: [P('F', ''), P('se fue :(', 'he left :('), P('a dónde fue', 'where did he go'), P('la silla sola', 'the chair alone')],
  regreso: [P('VOLVIÓ', "HE'S BACK"), P('wb', 'welcome back'), P('ya llegó el rey', 'the king is here'), P('おかえり', 'welcome back')],
  sonrie: [P('qué sonrisa', 'what a smile'), P('está feliz', "he's happy"), P('esa sonrisa vale oro', "that smile's gold")],
  sorpresa: [P('QUÉ PASÓ', 'WHAT HAPPENED'), P('esa cara', 'that face'), P('vio algo', 'he saw something'), P('なに?!', 'what?!')],
  boca: [P('está cantando?', 'is he singing?'), P('ese bostezo', 'that yawn'), P('tiene hambre', "he's hungry")],
  dormido: [P('zzz', ''), P('despierten al rey', 'wake up the king'), P('se durmió en vivo', 'fell asleep live')],
  movimiento: [P('baila baila', 'dance dance'), P('qué energía', 'such energy'), P('se emocionó', 'he got hyped')],
  cambio: [P('qué abriste?', 'what did you open?'), P('cambió de ventana', 'switched windows'), P('enséñanos', 'show us')],
  accion: [P('se puso bueno', 'it got good'), P('qué está pasando', "what's happening"), P('cine', 'cinema')],
  quieto: [P('sigue vivo?', 'is he alive?'), P('modo concentrado', 'focus mode'), P('no se mueve', "he's not moving")],
};
export function reaccionChat(tipo) { const l = CHAT_EVENTO[tipo]; if (!l) return null; const t = uno(l); return { texto: t[0], ingles: t[1] }; }

/* y a lo que DICES (con los subtítulos en vivo) */
export function reaccionDicho(frase) {
  const f = frase.toLowerCase(), pal = frase.split(/\s+/).filter((w) => w.length > 3);
  if (/\b(hola|qué onda|que onda|buenas)\b/.test(f)) return uno([{ texto: 'holaaa', ingles: 'hiii' }, { texto: 'qué onda!', ingles: "what's up!" }, { texto: 'buenaaas', ingles: 'heyyy' }]);
  if (/\?|(^|\s)(qué|cómo|como|por qué|porque|dónde|cuándo)(\s|$)/.test(f)) return uno([{ texto: 'buena pregunta', ingles: 'good question' }, { texto: 'nadie sabe', ingles: 'nobody knows' }, { texto: 'pregúntale a Google', ingles: 'ask Google' }, { texto: '42', ingles: 'the answer is 42' }]);
  if (/\b(jaja|jsjs|xd)\b/.test(f)) return uno([{ texto: 'JAJAJA', ingles: 'LOL' }, { texto: 'se rió en voz alta', ingles: 'he laughed out loud' }]);
  if (/\b(no mames|wey|güey|verga|chale)\b/.test(f)) return uno([{ texto: 'lenguaje!!', ingles: 'language!!' }, { texto: 'así se habla', ingles: "that's the spirit" }, { texto: 'mexicano detectado', ingles: 'mexican detected' }]);
  if (pal.length && azar() < .6) { const w = uno(pal); return uno([{ texto: `"${w}" XD`, ingles: '' }, { texto: `dijo ${w} jajaja`, ingles: `he said ${w} lol` }, { texto: `${w.toUpperCase()}!!!`, ingles: '' }, { texto: `alguien más escuchó "${w}"?`, ingles: `did anyone else hear "${w}"?` }]); }
  return uno([{ texto: 'cierto', ingles: 'true' }, { texto: 'facts', ingles: '' }, { texto: 'sí sí', ingles: 'yeah yeah' }, { texto: 'mmm ok', ingles: '' }]);
}


/* las frases de más (frases.js): se suman a cada lista */
import EXTRA from './frases.js';
for (const [k, l] of Object.entries({ INTER, RISA, ELOGIO, INSULTO, CAGADA, SUJETO, MIREN, REMATE, CHAT })) if (EXTRA[k]) l.push(...EXTRA[k]);
for (const k in CHAT_EVENTO) if (EXTRA['EVENTO.' + k]) CHAT_EVENTO[k].push(...EXTRA['EVENTO.' + k]);
