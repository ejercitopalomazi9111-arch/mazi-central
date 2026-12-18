// ── El motor del juego de rol de Grupo Mazi ──────────────────────────────
// Reglas puras: sin Discord, sin red, sin base de datos. Recibe datos y un
// generador de azar, regresa datos. Así se prueba en Node con dados fijos y
// se cambian las reglas sin tocar lo demás.
//
// Son BASES: Carlos todavía no describe su juego. Lo que aquí hay es lo que
// casi todo juego de rol de mesa comparte (ficha, atributos, vida, dados,
// pruebas contra dificultad, inventario, experiencia). Cuando lleguen sus
// reglas se ajustan REGLAS y las funciones de abajo, no el bot.

export const REGLAS = {
  atributos: ['fuerza', 'agilidad', 'mente', 'carisma'],
  // puntos para repartir al crear la ficha (cada atributo empieza en 0)
  puntosIniciales: 4,
  maxAtributo: 5,
  vidaBase: 10,
  vidaPorFuerza: 2,
  // dado de las pruebas: d20 + atributo contra dificultad
  dadoPrueba: 20,
  dificultades: { facil: 8, normal: 12, dificil: 16, heroica: 20 },
  xpPorNivel: 100,
  maxInventario: 20,
  clases: {
    guerrero: { fuerza: 2, agilidad: 1 },
    picaro: { agilidad: 2, carisma: 1 },
    mago: { mente: 2, carisma: 1 },
    bardo: { carisma: 2, mente: 1 },
  },
};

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
  return REGLAS.vidaBase + REGLAS.vidaPorFuerza * (f.atributos.fuerza || 0) + 2 * (nivelDe(f.xp) - 1);
}

export function crearFicha({ nombre, clase, reparto = {} }) {
  const n = limpio(nombre);
  if (!n) throw new Error('La ficha necesita nombre.');
  const c = String(clase || '').toLowerCase();
  const base = REGLAS.clases[c];
  if (!base) throw new Error(`Clase desconocida. Hay: ${Object.keys(REGLAS.clases).join(', ')}.`);
  const atributos = Object.fromEntries(REGLAS.atributos.map((a) => [a, base[a] || 0]));
  let gastados = 0;
  for (const [a, v] of Object.entries(reparto)) {
    if (!REGLAS.atributos.includes(a)) throw new Error(`Atributo desconocido: ${a}.`);
    const p = Math.max(0, Math.floor(Number(v) || 0));
    gastados += p;
    atributos[a] += p;
  }
  if (gastados > REGLAS.puntosIniciales) throw new Error(`Solo tienes ${REGLAS.puntosIniciales} puntos para repartir.`);
  for (const a of REGLAS.atributos) if (atributos[a] > REGLAS.maxAtributo) throw new Error(`${a} no puede pasar de ${REGLAS.maxAtributo}.`);
  const f = { nombre: n, clase: c, atributos, xp: 0, inventario: [], monedas: 10, notas: '' };
  f.vida = vidaMaxima(f);
  return f;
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
  const attrs = REGLAS.atributos.map((a) => `${a} ${f.atributos[a]}`).join(' · ');
  const inv = f.inventario.length ? f.inventario.map((o) => `${o.nombre}${o.cantidad > 1 ? ' ×' + o.cantidad : ''}`).join(', ') : 'vacío';
  return [
    `**${f.nombre}** — ${f.clase}, nivel ${nivelDe(f.xp)} (${f.xp} XP)`,
    `Vida ${f.vida}/${vidaMaxima(f)} · Monedas ${f.monedas}`,
    attrs,
    `Inventario: ${inv}`,
  ].join('\n');
}

// ── Combate ───────────────────────────────────────────────────────────────
// Iniciativa: d20 + agilidad, de mayor a menor. Ataque: d20 + atributo contra
// la defensa del otro (10 + agilidad). Daño: d6 + la mitad del atributo.
export function defensa(f) {
  return 10 + (f.atributos.agilidad || 0);
}

export function iniciativa(participantes, azar = Math.random) {
  return participantes
    .map((p) => ({ ...p, ini: tirarDado(20, azar) + (p.ficha.atributos.agilidad || 0) }))
    .sort((a, b) => b.ini - a.ini);
}

export function ataque(atacante, defensor, atributo = 'fuerza', azar = Math.random) {
  if (!REGLAS.atributos.includes(atributo)) throw new Error(`Atributo desconocido: ${atributo}.`);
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
export function comprar(ficha, tienda, objeto, cantidad = 1) {
  const n = limpio(objeto, 30).toLowerCase();
  const art = tienda.find((a) => a.nombre.toLowerCase() === n);
  if (!art) throw new Error('Eso no se vende aquí.');
  const c = Math.max(1, Math.trunc(cantidad));
  const costo = art.precio * c;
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
