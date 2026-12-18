// ── El motor del juego de rol de Grupo Mazi ──────────────────────────────
// Reglas puras: sin Discord, sin red, sin base de datos. Recibe datos y un
// generador de azar, regresa datos. Así se prueba en Node con dados fijos y
// se cambian las reglas sin tocar lo demás.
//
// Juego: La Torre del Aventurero (reglas de Carlos en rol/JUEGO.md). Los
// números marcados PROPUESTA los ajusta Carlos aquí, sin tocar el bot.

export const REGLAS = {
  // los 5 atributos de La Torre del Aventurero
  atributos: ['fuerza', 'resistencia', 'mana', 'suerte', 'palomium'],
  // al crear se reparten EXACTAMENTE estos puntos (luego se suman raza, oficio y habilidad)
  puntosIniciales: 15,
  maxAtributoInicial: 10,
  vidaBase: 10,
  vidaPorResistencia: 2,
  manaBase: 5,
  manaPorMana: 2,
  costoMagia: 2,
  dadoPrueba: 20,
  dificultades: { facil: 8, normal: 12, dificil: 16, heroica: 20 },
  xpPorNivel: 100,
  maxInventario: 30,
  pisos: 9111,
  // los 9 elementos que nacen del palomium
  elementos: ['agua', 'fuego', 'tierra', 'planta', 'aire', 'sangre', 'luz', 'veneno', 'oscuridad'],
  // bonos de raza: PROPUESTA, Carlos los ajusta
  razas: {
    sharkita: { bono: { fuerza: 1, resistencia: 1 }, rasgos: 'aletas, branquias, nada muy bien' },
    palomita: { bono: { palomium: 2 }, rasgos: 'como ángel, piel agrietada por palomium, aureola rota' },
    darkita: { bono: { fuerza: 2 }, rasgos: 'piel agrietada por palomium, cuernos' },
    humano: { bono: { suerte: 2 }, rasgos: '' },
    elfo: { bono: { mana: 2 }, rasgos: 'orejas largas' },
    enano: { bono: { resistencia: 2 }, rasgos: 'bajo y fornido' },
    mediano: { bono: { suerte: 1, resistencia: 1 }, rasgos: 'pequeño y ágil' },
    orco: { bono: { fuerza: 2 }, rasgos: 'colmillos' },
  },
  // a qué se dedicaba antes de que la torre lo secuestrara: PROPUESTA (+1 a un atributo)
  oficios: {
    herrero: 'fuerza', cazador: 'fuerza', soldado: 'resistencia', granjero: 'resistencia', marinero: 'resistencia',
    erudito: 'mana', alquimista: 'mana', apostador: 'suerte', ladron: 'suerte', comerciante: 'suerte',
    sacerdote: 'palomium', curandero: 'palomium', otro: null,
  },
  // reputación: cómo ve una raza (quien) a otra (a quién): -1 odio, 0 neutral, +1 aprecio
  // multiplicadores de precio y de paga según esa opinión: PROPUESTA
  precioPorOpinion: { '-1': 1.5, 0: 1, 1: 0.85 },
  pagaPorOpinion: { '-1': 0.7, 0: 1, 1: 1.15 },
  // pueblos: puntos para cada nivel. Al llegar a Villa abre el Gremio.
  nivelesPueblo: [
    { nombre: 'Fogata', puntos: -1 }, { nombre: 'Campamento', puntos: 0 }, { nombre: 'Aldea', puntos: 50 },
    { nombre: 'Pueblo', puntos: 150 }, { nombre: 'Villa', puntos: 400 }, { nombre: 'Ciudad', puntos: 1000 },
  ],
  nivelGremio: 4,
  puntosPorMaterial: 1,
  puntosPorMision: 10,
};

// Reglas de Carlos: todos odian a los darkitas; todos aman a las palomitas
// menos los darkitas; las palomitas aman a todos pero no le agradan a los darkitas.
export function opinion(quien, aQuien) {
  if (quien === 'palomita') return 1;
  if (aQuien === 'darkita') return quien === 'darkita' ? 0 : -1;
  if (aQuien === 'palomita') return quien === 'darkita' ? -1 : 1;
  return 0;
}
export const precioPara = (base, raza, vendedor = 'humano') => Math.ceil(base * REGLAS.precioPorOpinion[opinion(vendedor, raza)]);
export const pagaPara = (base, raza, quienPaga = 'humano') => Math.floor(base * REGLAS.pagaPorOpinion[opinion(quienPaga, raza)]);

const limpio = (t, max = 40) => String(t ?? '').replace(/[@#`*_~|<>]/g, '').trim().slice(0, max);

// azar: función que da un número en [0,1). Por defecto Math.random; en las
// pruebas se pasa una fija.
export function tirarDado(caras, azar = Math.random) {
  return 1 + Math.floor(azar() * caras);
}

// "2d6+1", "d20", "3d8-2", "4" → { tiradas, modificador, total }
export function tirar(expresion, azar = Math.random) {
  const e = String(expresion ?? '').toLowerCase().replace(/\s+/g, '');
  const m = e.match(/^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/) || e.match(/^()()([+-]?\d{1,3})$/);
  if (!m) throw new Error('No entendí los dados. Usa algo como 2d6+1 o d20.');
  const cantidad = m[2] ? Number(m[1] || 1) : 0;
  const caras = Number(m[2] || 0);
  const modificador = Number(m[3] || 0);
  if (m[2] && (cantidad < 1 || cantidad > 50)) throw new Error('De 1 a 50 dados.');
  if (m[2] && (caras < 2 || caras > 1000)) throw new Error('Los dados van de 2 a 1000 caras.');
  const tiradas = Array.from({ length: cantidad }, () => tirarDado(caras, azar));
  return { tiradas, modificador, total: tiradas.reduce((a, b) => a + b, 0) + modificador, caras };
}

export function nivelDe(xp) {
  return 1 + Math.floor(Math.max(0, xp) / REGLAS.xpPorNivel);
}

export function vidaMaxima(f) {
  return REGLAS.vidaBase + REGLAS.vidaPorResistencia * (f.atributos.resistencia || 0) + 2 * (nivelDe(f.xp) - 1);
}

export function manaMaximo(f) {
  return REGLAS.manaBase + REGLAS.manaPorMana * (f.atributos.mana || 0);
}

export function crearFicha({ nombre, raza, animal, elemento, oficio = 'otro', reparto = {} }) {
  const n = limpio(nombre);
  if (!n) throw new Error('La ficha necesita nombre.');
  const r = String(raza || '').toLowerCase();
  if (!REGLAS.razas[r]) throw new Error(`Raza desconocida. Hay: ${Object.keys(REGLAS.razas).join(', ')}.`);
  const el = String(elemento || '').toLowerCase();
  if (!REGLAS.elementos.includes(el)) throw new Error(`Elemento desconocido. Hay: ${REGLAS.elementos.join(', ')}.`);
  const an = limpio(animal, 30);
  if (!an) throw new Error('Elige un animal.');
  const of = String(oficio || 'otro').toLowerCase();
  if (!(of in REGLAS.oficios)) throw new Error(`Oficio desconocido. Hay: ${Object.keys(REGLAS.oficios).join(', ')}.`);
  const atributos = Object.fromEntries(REGLAS.atributos.map((x) => [x, 0]));
  let gastados = 0;
  for (const [x, v] of Object.entries(reparto)) {
    if (!REGLAS.atributos.includes(x)) throw new Error(`Atributo desconocido: ${x}.`);
    const p = Math.max(0, Math.floor(Number(v) || 0));
    if (p > REGLAS.maxAtributoInicial) throw new Error(`Máximo ${REGLAS.maxAtributoInicial} puntos en ${x}.`);
    gastados += p;
    atributos[x] += p;
  }
  if (gastados !== REGLAS.puntosIniciales) throw new Error(`Reparte exactamente ${REGLAS.puntosIniciales} puntos (llevas ${gastados}).`);
  for (const [x, v] of Object.entries(REGLAS.razas[r].bono)) atributos[x] += v;
  if (REGLAS.oficios[of]) atributos[REGLAS.oficios[of]] += 1;
  const f = {
    nombre: n, raza: r, animal: an, elemento: el, oficio: of, atributos,
    habilidad: null, trasfondo: '', xp: 0, inventario: [], monedas: 10, piso: 1, pueblo: null, gremio: null,
  };
  f.vida = vidaMaxima(f);
  f.mana = manaMaximo(f);
  return f;
}

// La habilidad que inventa el jugador queda «por revisar» hasta que el
// narrador la ajusta para que no desbalancee el juego.
export function proponerHabilidad(f, nombre, descripcion) {
  const n = limpio(nombre, 40), d = limpio(descripcion, 300);
  if (!n || !d) throw new Error('La habilidad necesita nombre y descripción.');
  f.habilidad = { nombre: n, descripcion: d, estado: 'por revisar', bono: null };
  return f.habilidad;
}

export function ajustarHabilidad(f, descripcion, bono) {
  if (!f.habilidad) throw new Error('Ese personaje no ha propuesto habilidad.');
  if (descripcion) f.habilidad.descripcion = limpio(descripcion, 300);
  if (bono && !f.habilidad.bono) {
    if (!REGLAS.atributos.includes(bono)) throw new Error(`Atributo desconocido: ${bono}.`);
    f.habilidad.bono = bono;
    f.atributos[bono] += 1;
  }
  f.habilidad.estado = 'aprobada';
  return f.habilidad;
}

export function descansar(f) {
  f.vida = vidaMaxima(f);
  f.mana = manaMaximo(f);
}

// Prueba: d20 + atributo contra una dificultad. 20 natural siempre pasa
// (crítico), 1 natural siempre falla (pifia).
export function prueba(ficha, atributo, dificultad = 'normal', azar = Math.random) {
  if (!REGLAS.atributos.includes(atributo)) throw new Error(`Atributo desconocido: ${atributo}.`);
  const cd = typeof dificultad === 'number' ? dificultad : REGLAS.dificultades[dificultad];
  if (!cd) throw new Error(`Dificultad desconocida. Hay: ${Object.keys(REGLAS.dificultades).join(', ')}.`);
  const dado = tirarDado(REGLAS.dadoPrueba, azar);
  const bono = ficha.atributos[atributo] || 0;
  const total = dado + bono;
  const critico = dado === REGLAS.dadoPrueba;
  const pifia = dado === 1;
  const exito = critico || (!pifia && total >= cd);
  return { dado, bono, total, cd, exito, critico, pifia };
}

export function cambiarVida(ficha, cantidad) {
  const max = vidaMaxima(ficha);
  const antes = ficha.vida;
  ficha.vida = Math.max(0, Math.min(max, ficha.vida + Math.trunc(cantidad)));
  return { antes, despues: ficha.vida, max, caido: ficha.vida === 0 };
}

export function darXp(ficha, xp) {
  const antes = nivelDe(ficha.xp);
  const maxAntes = vidaMaxima(ficha);
  ficha.xp = Math.max(0, ficha.xp + Math.trunc(xp));
  const despues = nivelDe(ficha.xp);
  // subir de nivel también sube la vida máxima: se suma la diferencia
  if (despues > antes) ficha.vida += vidaMaxima(ficha) - maxAntes;
  ficha.vida = Math.min(ficha.vida, vidaMaxima(ficha));
  return { nivelAntes: antes, nivel: despues, subio: despues > antes };
}

export function agregarObjeto(ficha, objeto, cantidad = 1) {
  const n = limpio(objeto, 30);
  if (!n) throw new Error('¿Qué objeto?');
  const c = Math.max(1, Math.trunc(cantidad));
  const hay = ficha.inventario.find((o) => o.nombre.toLowerCase() === n.toLowerCase());
  if (hay) hay.cantidad += c;
  else {
    if (ficha.inventario.length >= REGLAS.maxInventario) throw new Error('Inventario lleno.');
    ficha.inventario.push({ nombre: n, cantidad: c });
  }
}

export function quitarObjeto(ficha, objeto, cantidad = 1) {
  const n = limpio(objeto, 30).toLowerCase();
  const i = ficha.inventario.findIndex((o) => o.nombre.toLowerCase() === n);
  if (i < 0) throw new Error('No tienes eso.');
  const c = Math.max(1, Math.trunc(cantidad));
  if (ficha.inventario[i].cantidad < c) throw new Error(`Solo tienes ${ficha.inventario[i].cantidad}.`);
  ficha.inventario[i].cantidad -= c;
  if (ficha.inventario[i].cantidad === 0) ficha.inventario.splice(i, 1);
}

// ── Textos para Discord ───────────────────────────────────────────────────
export function textoTirada(r, quien = '') {
  const det = r.tiradas.length ? `[${r.tiradas.join(', ')}]` : '';
  const mod = r.modificador ? (r.modificador > 0 ? ` +${r.modificador}` : ` ${r.modificador}`) : '';
  return `${quien ? quien + ' tira ' : ''}${det}${mod} = **${r.total}**`;
}

export function textoPrueba(nombre, atributo, r) {
  const res = r.critico ? '¡CRÍTICO!' : r.pifia ? '¡Pifia!' : r.exito ? 'Lo logra.' : 'Falla.';
  return `**${nombre}** prueba ${atributo}: d20 (${r.dado}) + ${r.bono} = **${r.total}** contra ${r.cd} → ${res}`;
}

export function textoFicha(f) {
  const attrs = REGLAS.atributos.map((x) => `${x} ${f.atributos[x]}`).join(' · ');
  const inv = f.inventario.length ? f.inventario.map((o) => `${o.nombre}${o.cantidad > 1 ? ' ×' + o.cantidad : ''}`).join(', ') : 'vacío';
  const hab = f.habilidad ? `${f.habilidad.nombre} (${f.habilidad.estado}): ${f.habilidad.descripcion}` : 'sin proponer (/ficha habilidad)';
  return [
    `**${f.nombre}** — ${f.raza} con rasgos de ${f.animal}, elemento ${f.elemento}. Nivel ${nivelDe(f.xp)} (${f.xp} XP)`,
    `Antes de la torre: ${f.oficio}${f.trasfondo ? ` — ${f.trasfondo}` : ''}`,
    `Vida ${f.vida}/${vidaMaxima(f)} · Maná ${f.mana}/${manaMaximo(f)} · Monedas ${f.monedas} · Piso ${f.piso}`,
    attrs,
    `Habilidad: ${hab}`,
    `Inventario: ${inv}`,
    f.pueblo ? `Pueblo: ${f.pueblo}${f.gremio ? ` · Gremio, rango ${f.gremio}` : ''}` : '',
  ].filter(Boolean).join('\n');
}

// ── Combate ───────────────────────────────────────────────────────────────
// Iniciativa: d20 + suerte, de mayor a menor. Ataque: d20 + atributo contra
// la defensa del otro (10 + resistencia). Daño: d6 + la mitad del atributo.
// Atacar con maná es magia de tu elemento y gasta maná.
export function defensa(f) {
  return 10 + (f.atributos.resistencia || 0);
}

export function iniciativa(participantes, azar = Math.random) {
  return participantes
    .map((p) => ({ ...p, ini: tirarDado(20, azar) + (p.ficha.atributos.suerte || 0) }))
    .sort((a, b) => b.ini - a.ini);
}

export function ataque(atacante, defensor, atributo = 'fuerza', azar = Math.random) {
  if (!REGLAS.atributos.includes(atributo)) throw new Error(`Atributo desconocido: ${atributo}.`);
  if (atributo === 'mana') {
    if ((atacante.mana ?? 0) < REGLAS.costoMagia) throw new Error(`No te alcanza el maná (cuesta ${REGLAS.costoMagia}).`);
    atacante.mana -= REGLAS.costoMagia;
  }
  const dado = tirarDado(20, azar);
  const total = dado + (atacante.atributos[atributo] || 0);
  const cd = defensa(defensor);
  const critico = dado === 20;
  const acierta = critico || (dado !== 1 && total >= cd);
  let dano = 0;
  if (acierta) {
    dano = tirarDado(6, azar) + Math.floor((atacante.atributos[atributo] || 0) / 2);
    if (critico) dano *= 2;
    dano = Math.max(1, dano);
  }
  const vida = acierta ? cambiarVida(defensor, -dano) : null;
  return { dado, total, cd, acierta, critico, dano, vida };
}

// ── Tienda ────────────────────────────────────────────────────────────────
// el precio depende de cómo ve la raza del vendedor a la del comprador
export function comprar(ficha, tienda, objeto, cantidad = 1, vendedor = 'humano') {
  const n = limpio(objeto, 30).toLowerCase();
  const art = tienda.find((a) => a.nombre.toLowerCase() === n);
  if (!art) throw new Error('Eso no se vende aquí.');
  const c = Math.max(1, Math.trunc(cantidad));
  const costo = precioPara(art.precio, ficha.raza, vendedor) * c;
  if (ficha.monedas < costo) throw new Error(`Cuesta ${costo} y tienes ${ficha.monedas}.`);
  agregarObjeto(ficha, art.nombre, c);
  ficha.monedas -= costo;
  return { costo, nombre: art.nombre };
}

export function ponerEnTienda(tienda, objeto, precio) {
  const n = limpio(objeto, 30);
  if (!n) throw new Error('¿Qué objeto?');
  const p = Math.max(0, Math.trunc(precio));
  const hay = tienda.find((a) => a.nombre.toLowerCase() === n.toLowerCase());
  if (hay) hay.precio = p;
  else {
    if (tienda.length >= 25) throw new Error('La tienda está llena (25).');
    tienda.push({ nombre: n, precio: p });
  }
  return tienda;
}

// ── Pueblos ───────────────────────────────────────────────────────────────
// Llegas y hay una fogata. Al fundar, la destruyes y nace tu pueblo; crece con
// materiales y misiones hasta que abre una sede del Gremio de Aventureros.
export function nivelPueblo(puntos) {
  let k = 0;
  REGLAS.nivelesPueblo.forEach((n, i) => { if (puntos >= n.puntos) k = i; });
  return k;
}

export function fundarPueblo(pueblos, nombre, fundador, piso) {
  const n = limpio(nombre, 30);
  if (!n) throw new Error('¿Cómo se llama tu pueblo?');
  if (pueblos.some((p) => p.nombre.toLowerCase() === n.toLowerCase())) throw new Error('Ya hay un pueblo con ese nombre.');
  if (pueblos.length >= 50) throw new Error('Ya hay demasiados pueblos.');
  const p = { nombre: n, fundador, piso, puntos: 0, habitantes: [fundador], materiales: {} };
  pueblos.push(p);
  return p;
}

export function aportar(pueblo, ficha, material, cantidad) {
  quitarObjeto(ficha, material, cantidad);
  const antes = nivelPueblo(pueblo.puntos);
  const m = limpio(material, 30).toLowerCase();
  pueblo.materiales[m] = (pueblo.materiales[m] || 0) + cantidad;
  pueblo.puntos += cantidad * REGLAS.puntosPorMaterial;
  const despues = nivelPueblo(pueblo.puntos);
  return { subio: despues > antes, nivel: despues, gremio: antes < REGLAS.nivelGremio && despues >= REGLAS.nivelGremio };
}

export function textoPueblo(p) {
  const k = nivelPueblo(p.puntos);
  const sig = REGLAS.nivelesPueblo[k + 1];
  const mats = Object.entries(p.materiales).map(([m, c]) => `${m} ×${c}`).join(', ') || 'nada aún';
  return [
    `**${p.nombre}** — ${REGLAS.nivelesPueblo[k].nombre} del piso ${p.piso} (${p.puntos} puntos${sig ? `, ${sig.nombre} a los ${sig.puntos}` : ''})`,
    `Habitantes: ${p.habitantes.length} · Gremio de Aventureros: ${k >= REGLAS.nivelGremio ? 'abierto' : 'todavía no'}`,
    `Materiales: ${mats}`,
  ].join('\n');
}
