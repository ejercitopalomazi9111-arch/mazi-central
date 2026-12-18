// Recibe una interacción de Discord (ya verificada) y regresa la respuesta.
// No sabe de red: el almacén (get/put de fichas) y el azar se le pasan, así
// las pruebas corren en Node sin Discord ni Cloudflare.
import * as M from './motor.js';
import * as N from './narrador.js';

const RESPUESTA = 4; // CHANNEL_MESSAGE_WITH_SOURCE
const EFIMERO = 64;
const GESTIONAR_SERVIDOR = 1n << 5n;

// menciona sólo a quien se pasa en `avisar` (p. ej. a quien le toca turno)
const decir = (content, privado = false, avisar = []) => ({
  type: RESPUESTA,
  data: { content, flags: privado ? EFIMERO : 0, allowed_mentions: { parse: [], users: avisar } },
});

function opciones(lista = []) {
  const o = {};
  for (const x of lista) o[x.name] = x.value;
  return o;
}

export function esNarrador(i, rolNarrador) {
  const m = i.member;
  if (!m) return false;
  if (rolNarrador && (m.roles || []).includes(rolNarrador)) return true;
  try { return (BigInt(m.permissions || '0') & GESTIONAR_SERVIDOR) !== 0n; } catch { return false; }
}

// discord: { crearCanalPrivado(guildId, userId, nombre) → id } — lo pone el
// Worker con el token del bot; en las pruebas es falso.
export async function manejar(i, { almacen, azar = Math.random, rolNarrador = '', discord = null }) {
  const yo = i.member?.user?.id || i.user?.id;
  const nombreYo = i.member?.nick || i.member?.user?.global_name || i.member?.user?.username || 'Alguien';
  const cmd = i.data?.name;
  const sub = i.data?.options?.[0]?.type === 1 ? i.data.options[0] : null;
  const op = opciones(sub ? sub.options : i.data?.options);

  try {
    if (cmd === 'tirar') {
      return decir(M.textoTirada(M.tirar(op.dados, azar), `**${nombreYo}**`));
    }

    if (cmd === 'ficha') {
      if (sub.name === 'crear') {
        const reparto = {};
        for (const x of M.REGLAS.atributos) reparto[x] = op[x] || 0;
        const f = M.crearFicha({ nombre: op.nombre, raza: op.raza, animal: op.animal, elemento: op.elemento, oficio: op.oficio, reparto });
        await almacen.put(yo, f);
        return decir(`Personaje creado. Llegas al piso 1 de la torre.\n${M.textoFicha(f)}\n\nFalta: inventa tu habilidad con /ficha habilidad y cuenta a qué te dedicabas con /ficha trasfondo.`);
      }
      if (sub.name === 'habilidad') {
        const f = await almacen.get(yo);
        if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
        const h = M.proponerHabilidad(f, op.nombre, op.descripcion);
        await almacen.put(yo, f);
        return decir(`**${f.nombre}** propone su habilidad «${h.nombre}»: ${h.descripcion}\nQueda por revisar: el narrador la ajusta para que no desbalancee el juego.`);
      }
      if (sub.name === 'trasfondo') {
        const f = await almacen.get(yo);
        if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
        f.trasfondo = String(op.texto).replace(/[@`]/g, '').slice(0, 300);
        await almacen.put(yo, f);
        return decir('Trasfondo guardado.', true);
      }
      if (sub.name === 'ver') {
        const quien = op.jugador || yo;
        const f = await almacen.get(quien);
        if (!f) return decir(quien === yo ? 'Aún no tienes personaje. Usa /ficha crear.' : 'Esa persona no tiene personaje.', true);
        return decir(M.textoFicha(f));
      }
    }

    if (cmd === 'prueba') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.vida === 0) return decir(`**${f.nombre}** está caído y no puede actuar.`);
      const r = M.prueba(f, op.atributo, op.dificultad || 'normal', azar);
      const que = op.que ? ` — *${String(op.que).replace(/[@`*]/g, '')}*` : '';
      return decir(M.textoPrueba(f.nombre, op.atributo, r) + que);
    }

    if (cmd === 'objeto' && sub.name === 'usar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      M.quitarObjeto(f, op.nombre, op.cantidad || 1);
      await almacen.put(yo, f);
      return decir(`**${f.nombre}** usa ${op.cantidad || 1} × ${op.nombre}.`);
    }

    if (cmd === 'empezar') {
      if (!discord || !i.guild_id) return decir('Este servidor todavía no deja crear chats privados. Usa /ficha crear aquí.', true);
      const id = await discord.crearCanalPrivado(i.guild_id, yo, nombreYo);
      return decir(`Te abrí un chat privado para crear tu personaje: <#${id}>. Ahí usa /ficha crear.`, true);
    }

    if (cmd === 'explorar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.vida === 0) return decir(`**${f.nombre}** está caído y no puede explorar.`);
      const mesa = (await almacen.get(MESA)) || { modo: 'solo' };
      if (mesa.modo === 'narrador') {
        const que = op.que ? `: *${String(op.que).replace(/[@`*]/g, '')}*` : '.';
        return decir(`📖 **${f.nombre}** quiere explorar${que}\nEl Narrador está en la mesa y te va a narrar.`);
      }
      const r = N.explorar(f, azar);
      let extra = '';
      if (r.objeto) {
        try { M.agregarObjeto(f, r.objeto); extra = '\nLo guardas en tu inventario.'; } catch { extra = '\nTu inventario está lleno: lo dejas ahí.'; }
        await almacen.put(yo, f);
      }
      return decir(r.texto + extra);
    }

    if (cmd === 'pueblo') return await pueblo(i, sub.name, op, { almacen, rolNarrador, yo });

    if (cmd === 'combate') return await combate(i, sub.name, op, { almacen, azar, rolNarrador, yo });
    if (cmd === 'tienda') return await tienda(i, sub.name, op, { almacen, rolNarrador, yo });
    if (cmd === 'mision') return await mision(i, sub.name, op, { almacen, rolNarrador, yo });
    if (cmd === 'ranking') {
      const todas = almacen.fichas ? await almacen.fichas() : [];
      if (!todas.length) return decir('Todavía no hay personajes.', true);
      const top = todas.sort((a, b) => b.ficha.xp - a.ficha.xp).slice(0, 10);
      return decir(`**Ranking**\n${top.map((r, k) => `${k + 1}. ${r.ficha.nombre} — nivel ${M.nivelDe(r.ficha.xp)} (${r.ficha.xp} XP)`).join('\n')}`);
    }

    if (cmd === 'narrador') {
      if (!esNarrador(i, rolNarrador)) return decir('Solo el Maestro de Rol puede usar esto.', true);
      if (sub.name === 'escena') {
        return decir(`📜 ${String(op.texto).replace(/@(everyone|here)/g, '@\u200b$1')}`);
      }
      if (sub.name === 'modo') {
        const modo = op.modo === 'narrador' ? 'narrador' : 'solo';
        await almacen.put(MESA, { modo });
        return decir(modo === 'narrador'
          ? '📖 El Narrador llegó a la mesa. El bot pasa a segundo plano: sólo tira dados y lleva las fichas.'
          : '🌙 El Narrador se fue. La torre se narra sola: usa /explorar.');
      }
      if (sub.name === 'idea') {
        return decir(`**Ideas para narrar**\n🔎 ${N.hallazgo(azar).texto}\n🧍 ${N.personaje(azar)}`, true);
      }
      const f = await almacen.get(op.jugador);
      if (!f) return decir('Esa persona no tiene personaje.', true);
      let txt = '';
      if (sub.name === 'vida') {
        const r = M.cambiarVida(f, op.cantidad);
        txt = `**${f.nombre}**: vida ${r.antes} → ${r.despues}/${r.max}${r.caido ? ' — ¡cae al suelo!' : ''}`;
      } else if (sub.name === 'xp') {
        const r = M.darXp(f, op.cantidad);
        txt = `**${f.nombre}** recibe ${op.cantidad} XP${r.subio ? ` — ¡sube a nivel ${r.nivel}!` : ''}`;
      } else if (sub.name === 'dar') {
        M.agregarObjeto(f, op.objeto, op.cantidad || 1);
        txt = `**${f.nombre}** recibe ${op.cantidad || 1} × ${op.objeto}.`;
      } else if (sub.name === 'monedas') {
        f.monedas = Math.max(0, f.monedas + Math.trunc(op.cantidad));
        txt = `**${f.nombre}** ahora tiene ${f.monedas} monedas.`;
      } else if (sub.name === 'habilidad') {
        const h = M.ajustarHabilidad(f, op.ajuste, op.bono);
        txt = `✅ Habilidad de **${f.nombre}** aprobada: «${h.nombre}» — ${h.descripcion}${h.bono ? ` (+1 ${h.bono})` : ''}`;
      } else if (sub.name === 'descanso') {
        M.descansar(f);
        txt = `**${f.nombre}** descansa: vida ${f.vida} y maná ${f.mana} al máximo.`;
      } else if (sub.name === 'piso') {
        f.piso = Math.max(1, Math.min(M.REGLAS.pisos, Math.trunc(op.numero)));
        txt = `**${f.nombre}** llega al piso ${f.piso}.`;
      } else if (sub.name === 'prueba') {
        const r = M.prueba(f, op.atributo, op.dificultad || 'normal', azar);
        return decir(M.textoPrueba(f.nombre, op.atributo, r));
      }
      await almacen.put(op.jugador, f);
      return decir(txt);
    }

    return decir('No conozco ese comando.', true);
  } catch (e) {
    return decir(e.message || 'Algo salió mal.', true);
  }
}

// ── Combate por turnos ────────────────────────────────────────────────────
// El estado del combate se guarda junto a las fichas, con una llave que no
// puede ser un id de Discord.
const COMBATE = '__combate';
const TIENDA = '__tienda';
const VENDEDOR = '__vendedor';
const MESA = '__mesa';
const PUEBLOS = '__pueblos';

function textoOrden(c, fichas) {
  return c.orden
    .map((p, k) => `${k === c.turno ? '▶' : '·'} ${fichas[p.id]?.nombre || p.nombre} (${fichas[p.id]?.vida ?? '?'} vida, ini ${p.ini})`)
    .join('\n');
}

async function fichasDe(almacen, ids) {
  const r = {};
  for (const id of ids) r[id] = await almacen.get(id);
  return r;
}

function avanzar(c, fichas) {
  // salta a quien ya está caído; si nadie queda en pie, se queda donde está
  for (let k = 0; k < c.orden.length; k++) {
    c.turno = (c.turno + 1) % c.orden.length;
    if ((fichas[c.orden[c.turno].id]?.vida ?? 0) > 0) return;
  }
}

async function combate(i, sub, op, { almacen, azar, rolNarrador, yo }) {
  const c = (await almacen.get(COMBATE)) || { activo: false, unidos: [], orden: [], turno: 0 };
  const narra = esNarrador(i, rolNarrador);

  if (sub === 'unirse') {
    const f = await almacen.get(yo);
    if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
    if (c.activo) return decir('Ya hay un combate en curso.', true);
    if (!c.unidos.includes(yo)) c.unidos.push(yo);
    await almacen.put(COMBATE, c);
    return decir(`**${f.nombre}** entra al combate. Van ${c.unidos.length}.`);
  }

  if (sub === 'ver') {
    if (!c.activo) return decir(c.unidos.length ? `Esperando al narrador. Unidos: ${c.unidos.length}.` : 'No hay combate.', true);
    return decir(`**Combate**\n${textoOrden(c, await fichasDe(almacen, c.orden.map((p) => p.id)))}`);
  }

  if (sub === 'iniciar' || sub === 'siguiente' || sub === 'terminar') {
    if (!narra) return decir('Solo el Maestro de Rol puede hacer eso.', true);
    if (sub === 'terminar') {
      await almacen.put(COMBATE, { activo: false, unidos: [], orden: [], turno: 0 });
      return decir('⚔️ Se acaba el combate.');
    }
    if (sub === 'iniciar') {
      if (c.activo) return decir('Ya hay un combate en curso.', true);
      if (c.unidos.length < 2) return decir('Hacen falta al menos 2 con /combate unirse.', true);
      const fichas = await fichasDe(almacen, c.unidos);
      const vivos = c.unidos.filter((id) => fichas[id] && fichas[id].vida > 0);
      if (vivos.length < 2) return decir('Hacen falta al menos 2 personajes en pie.', true);
      c.orden = M.iniciativa(vivos.map((id) => ({ id, ficha: fichas[id] })), azar).map((p) => ({ id: p.id, nombre: p.ficha.nombre, ini: p.ini }));
      c.turno = 0;
      c.activo = true;
      await almacen.put(COMBATE, c);
      return decir(`⚔️ **¡Empieza el combate!**\n${textoOrden(c, fichas)}\nTurno de <@${c.orden[0].id}>.`, false, [c.orden[0].id]);
    }
    if (!c.activo) return decir('No hay combate.', true);
    const fichas = await fichasDe(almacen, c.orden.map((p) => p.id));
    avanzar(c, fichas);
    await almacen.put(COMBATE, c);
    return decir(`Turno de <@${c.orden[c.turno].id}>.`, false, [c.orden[c.turno].id]);
  }

  if (sub === 'atacar' || sub === 'pasar') {
    if (!c.activo) return decir('No hay combate.', true);
    if (c.orden[c.turno].id !== yo) return decir('No es tu turno.', true);
    const ids = c.orden.map((p) => p.id);
    const fichas = await fichasDe(almacen, ids);
    let txt = `**${fichas[yo].nombre}** pasa.`;
    if (sub === 'atacar') {
      if (!ids.includes(op.objetivo)) return decir('Esa persona no está en el combate.', true);
      if (op.objetivo === yo) return decir('No te puedes atacar a ti.', true);
      const def = fichas[op.objetivo];
      if (def.vida === 0) return decir(`${def.nombre} ya está caído.`, true);
      const atr = op.atributo || 'fuerza';
      const r = M.ataque(fichas[yo], def, atr, azar);
      await almacen.put(op.objetivo, def);
      await almacen.put(yo, fichas[yo]);
      txt = `**${fichas[yo].nombre}** ataca a **${def.nombre}** con ${atr}: d20 (${r.dado}) = ${r.total} contra ${r.cd} → ` +
        (r.acierta ? `${r.critico ? '¡CRÍTICO! ' : ''}${r.dano} de daño (queda en ${r.vida.despues}/${r.vida.max})${r.vida.caido ? ' — ¡cae!' : ''}` : 'falla.');
    }
    const enPie = ids.filter((id) => fichas[id].vida > 0);
    if (enPie.length <= 1) {
      await almacen.put(COMBATE, { activo: false, unidos: [], orden: [], turno: 0 });
      return decir(`${txt}\n🏆 Gana **${fichas[enPie[0]]?.nombre || 'nadie'}**. Se acaba el combate.`);
    }
    avanzar(c, fichas);
    await almacen.put(COMBATE, c);
    return decir(`${txt}\nTurno de <@${c.orden[c.turno].id}>.`, false, [c.orden[c.turno].id]);
  }
  return decir('No conozco ese comando.', true);
}

// ── Tienda ────────────────────────────────────────────────────────────────
async function tienda(i, sub, op, { almacen, rolNarrador, yo }) {
  const t = (await almacen.get(TIENDA)) || [];
  const vendedor = (await almacen.get(VENDEDOR)) || 'humano';
  if (sub === 'ver') {
    if (!t.length) return decir('La tienda está vacía.', true);
    // cada quien ve SU precio: depende de cómo ve el vendedor a su raza
    const f = await almacen.get(yo);
    const precio = (a) => (f ? M.precioPara(a.precio, f.raza, vendedor) : a.precio);
    const op0 = f ? M.opinion(vendedor, f.raza) : 0;
    const nota = op0 < 0 ? '\n*El vendedor te mira mal: a ti te cobra más.*' : op0 > 0 ? '\n*Al vendedor le caes bien: te hace descuento.*' : '';
    return decir(`**Tienda** (atiende un ${vendedor})\n${t.map((a) => `· ${a.nombre} — ${precio(a)} monedas`).join('\n')}${nota}`, true);
  }
  if (sub === 'comprar') {
    const f = await almacen.get(yo);
    if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
    const r = M.comprar(f, t, op.objeto, op.cantidad || 1, vendedor);
    await almacen.put(yo, f);
    return decir(`**${f.nombre}** compra ${op.cantidad || 1} × ${r.nombre} por ${r.costo}. Le quedan ${f.monedas} monedas.`);
  }
  if (!esNarrador(i, rolNarrador)) return decir('Solo el Maestro de Rol puede hacer eso.', true);
  if (sub === 'poner') {
    M.ponerEnTienda(t, op.objeto, op.precio);
    await almacen.put(TIENDA, t);
    return decir(`En la tienda: ${op.objeto} a ${op.precio} monedas.`, true);
  }
  if (sub === 'vendedor') {
    if (!M.REGLAS.razas[op.raza]) return decir('Raza desconocida.', true);
    await almacen.put(VENDEDOR, op.raza);
    return decir(`Ahora atiende la tienda un ${op.raza}.`, true);
  }
  if (sub === 'quitar') {
    const k = t.findIndex((a) => a.nombre.toLowerCase() === String(op.objeto).toLowerCase());
    if (k < 0) return decir('Eso no está en la tienda.', true);
    t.splice(k, 1);
    await almacen.put(TIENDA, t);
    return decir('Quitado.', true);
  }
  return decir('No conozco ese comando.', true);
}

// ── Misiones ──────────────────────────────────────────────────────────────
const MISIONES = '__misiones';

async function mision(i, sub, op, { almacen, rolNarrador, yo }) {
  const m = (await almacen.get(MISIONES)) || { siguiente: 1, abiertas: [] };
  const buscar = () => {
    const x = m.abiertas.find((a) => a.n === op.numero);
    if (!x) throw new Error(`No hay misión ${op.numero} abierta.`);
    return x;
  };
  if (sub === 'ver') {
    if (!m.abiertas.length) return decir('No hay misiones abiertas.', true);
    return decir(`**Misiones**\n${m.abiertas.map((a) => `**${a.n}.** ${a.titulo} — ${a.xp} XP${a.monedas ? ` y ${a.monedas} monedas` : ''} (${a.grupo.length} apuntados)`).join('\n')}`);
  }
  if (sub === 'unirse') {
    const f = await almacen.get(yo);
    if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
    const a = buscar();
    if (a.grupo.includes(yo)) return decir('Ya estás en esa misión.', true);
    if (a.grupo.length >= 10) return decir('Esa misión ya está llena (10).', true);
    a.grupo.push(yo);
    await almacen.put(MISIONES, m);
    return decir(`**${f.nombre}** se apunta a «${a.titulo}».`);
  }
  if (!esNarrador(i, rolNarrador)) return decir('Solo el Maestro de Rol puede hacer eso.', true);
  if (sub === 'publicar') {
    if (m.abiertas.length >= 10) return decir('Ya hay 10 misiones abiertas.', true);
    const titulo = String(op.titulo).replace(/[@#`*_~|<>]/g, '').trim().slice(0, 100);
    if (!titulo) return decir('¿De qué trata?', true);
    if (op.paga && !M.REGLAS.razas[op.paga]) return decir('Raza desconocida.', true);
    const pueblos = (await almacen.get(PUEBLOS)) || [];
    const pb = op.pueblo ? pueblos.find((p) => p.nombre.toLowerCase() === String(op.pueblo).toLowerCase()) : null;
    if (op.pueblo && !pb) return decir('No hay un pueblo con ese nombre.', true);
    const a = { n: m.siguiente++, titulo, xp: Math.max(0, Math.trunc(op.xp)), monedas: Math.max(0, Math.trunc(op.monedas || 0)), grupo: [], paga: op.paga || 'humano', pueblo: pb?.nombre || null };
    m.abiertas.push(a);
    await almacen.put(MISIONES, m);
    return decir(`📜 **Nueva misión ${a.n}:** ${a.titulo} — ${a.xp} XP${a.monedas ? ` y ${a.monedas} monedas` : ''}. Apúntate con /mision unirse ${a.n}.`);
  }
  if (sub === 'completar' || sub === 'cancelar') {
    const a = buscar();
    m.abiertas = m.abiertas.filter((x) => x !== a);
    if (sub === 'cancelar') {
      await almacen.put(MISIONES, m);
      return decir(`Se cancela la misión ${a.n}.`, true);
    }
    const lineas = [];
    for (const id of a.grupo) {
      const f = await almacen.get(id);
      if (!f) continue;
      const r = M.darXp(f, a.xp);
      // la paga depende de cómo ve quien paga a la raza del aventurero
      const paga = M.pagaPara(a.monedas, f.raza, a.paga || 'humano');
      f.monedas += paga;
      await almacen.put(id, f);
      lineas.push(`· ${f.nombre}${a.monedas ? `: ${paga} monedas` : ''}${r.subio ? ` — ¡sube a nivel ${r.nivel}!` : ''}`);
    }
    let extraPueblo = '';
    if (a.pueblo) {
      const pueblos = (await almacen.get(PUEBLOS)) || [];
      const pb = pueblos.find((p) => p.nombre === a.pueblo);
      if (pb) {
        const antes = M.nivelPueblo(pb.puntos);
        pb.puntos += M.REGLAS.puntosPorMision;
        const despues = M.nivelPueblo(pb.puntos);
        await almacen.put(PUEBLOS, pueblos);
        extraPueblo = `\n${pb.nombre} gana ${M.REGLAS.puntosPorMision} puntos.` + (despues > antes ? ` ¡Ahora es ${M.REGLAS.nivelesPueblo[despues].nombre}!` : '') + (antes < M.REGLAS.nivelGremio && despues >= M.REGLAS.nivelGremio ? ' 🏛️ ¡Abre una sede del Gremio de Aventureros!' : '');
      }
    }
    await almacen.put(MISIONES, m);
    return decir(`🏆 **Misión cumplida: ${a.titulo}**\nCada quien recibe ${a.xp} XP${a.monedas ? ` y hasta ${a.monedas} monedas (según cómo los vea quien paga)` : ''}.\n${lineas.join('\n') || 'Nadie se había apuntado.'}${extraPueblo}`);
  }
  return decir('No conozco ese comando.', true);
}

// ── Pueblos y Gremio ──────────────────────────────────────────────────────
async function pueblo(i, sub, op, { almacen, yo }) {
  const pueblos = (await almacen.get(PUEBLOS)) || [];
  const f = await almacen.get(yo);
  const buscar = (n) => pueblos.find((p) => p.nombre.toLowerCase() === String(n || '').toLowerCase());
  if (sub === 'lista') {
    if (!pueblos.length) return decir('Todavía no hay pueblos: sólo fogatas. Funda uno con /pueblo fundar.', true);
    return decir(`**Pueblos**\n${pueblos.map((p) => `· ${p.nombre} — ${M.REGLAS.nivelesPueblo[M.nivelPueblo(p.puntos)].nombre}, piso ${p.piso}`).join('\n')}`);
  }
  if (sub === 'ver') {
    const p = buscar(op.nombre || f?.pueblo);
    if (!p) return decir(op.nombre ? 'No hay un pueblo con ese nombre.' : 'No vives en ningún pueblo. Ve /pueblo lista.', true);
    return decir(M.textoPueblo(p));
  }
  if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
  if (sub === 'fundar') {
    if (f.pueblo) return decir(`Ya vives en ${f.pueblo}.`, true);
    const p = M.fundarPueblo(pueblos, op.nombre, yo, f.piso);
    f.pueblo = p.nombre;
    await almacen.put(PUEBLOS, pueblos);
    await almacen.put(yo, f);
    return decir(`🔥 **${f.nombre}** apaga la fogata del piso ${f.piso} y funda **${p.nombre}**. Por ahora es un campamento: llévale materiales y haz sus misiones para que crezca.`);
  }
  if (sub === 'unirse') {
    const p = buscar(op.nombre);
    if (!p) return decir('No hay un pueblo con ese nombre.', true);
    if (f.pueblo === p.nombre) return decir('Ya vives ahí.', true);
    const viejo = buscar(f.pueblo);
    if (viejo) viejo.habitantes = viejo.habitantes.filter((h) => h !== yo);
    if (!p.habitantes.includes(yo)) p.habitantes.push(yo);
    f.pueblo = p.nombre;
    f.gremio = null;
    await almacen.put(PUEBLOS, pueblos);
    await almacen.put(yo, f);
    return decir(`**${f.nombre}** se muda a **${p.nombre}**.`);
  }
  if (sub === 'aportar') {
    const p = buscar(f.pueblo);
    if (!p) return decir('Primero únete a un pueblo o funda uno.', true);
    const c = Math.max(1, Math.trunc(op.cantidad || 1));
    const r = M.aportar(p, f, op.material, c);
    await almacen.put(PUEBLOS, pueblos);
    await almacen.put(yo, f);
    return decir(`**${f.nombre}** aporta ${c} × ${op.material} a ${p.nombre}.` +
      (r.subio ? ` ¡Ahora es ${M.REGLAS.nivelesPueblo[r.nivel].nombre}!` : '') +
      (r.gremio ? ' 🏛️ ¡Abre una sede del Gremio de Aventureros!' : ''));
  }
  if (sub === 'gremio') {
    const p = buscar(f.pueblo);
    if (!p || M.nivelPueblo(p.puntos) < M.REGLAS.nivelGremio) return decir('Tu pueblo todavía no tiene sede del Gremio de Aventureros.', true);
    if (f.gremio) return decir(`Ya estás inscrito, rango ${f.gremio}.`, true);
    f.gremio = 'F';
    await almacen.put(yo, f);
    return decir(`🏛️ **${f.nombre}** se inscribe en el Gremio de Aventureros de ${p.nombre}. Rango F.`);
  }
  return decir('No conozco ese comando.', true);
}
