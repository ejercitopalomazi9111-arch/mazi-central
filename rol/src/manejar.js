// Recibe una interacción de Discord (ya verificada) y regresa la respuesta.
// No sabe de red: el almacén (get/put de fichas) y el azar se le pasan, así
// las pruebas corren en Node sin Discord ni Cloudflare.
import * as M from './motor.js';
import * as N from './narrador.js';
import * as C from './clases.js';
import * as V from './vago.js';
import * as P from './pisos.js';
import * as A from './armas.js';
import { libro } from './historias.js';
import { anotarNovela, leerNovela, escribirNovela } from './novela.js';
import { crearPdf } from './pdf.js';
import * as IA from './ia.js';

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
// Después de jugar, el chat privado de cada quien recibe su inventario al día
// (durabilidad incluida), sin llenar el chat: como mucho cada 5 minutos y sólo si cambió.
// lo que no es historia: no entra a la novela
const FUERA_DE_NOVELA = new Set(['ficha', 'resumen', 'tirar', 'mapa', 'libreta', 'novela', 'whatsapp', 'empezar', 'pueblo', 'narrador', 'botin', 'objeto', 'pagar', 'tienda']);

export async function manejar(i, deps) {
  const r = await manejarTurno(i, deps);
  const { discord, almacen, ahora = Date.now() } = deps;
  const yo = i.member?.user?.id || i.user?.id;
  // la novela: todo lo público del rol, con quién y en qué piso
  try {
    const cmd = i.data?.name;
    const publico = r?.type === RESPUESTA && !(r.data.flags & EFIMERO) && r.data.content;
    if (yo && publico && !FUERA_DE_NOVELA.has(cmd)) {
      const f = await almacen.get(yo);
      const sub = i.data?.options?.[0];
      const momento = cmd === 'rol'
        ? { tipo: sub?.name === 'hacer' ? 'hacer' : 'decir', quien: f?.nombre || 'Alguien', texto: sub?.options?.find((o) => o.name === 'texto')?.value || '' }
        : { tipo: 'narra', quien: f?.nombre || 'Alguien', texto: r.data.content };
      if (f) momento.piso = f.casa ? 0 : f.piso;
      await anotarNovela(almacen, ahora, momento);
    }
  } catch { /* la novela es un extra: nunca rompe la jugada */ }
  if (discord?.enviar && yo) {
    try {
      const f = await almacen.get(yo);
      if (f?.canal && !String(yo).startsWith('__')) {
        M.normalizar(f);
        const huella = JSON.stringify([f.inventario, f.equipo, f.vida, f.monedas]);
        if (huella !== f.huellaInventario && ahora - (f.inventarioEnviado || 0) > 5 * 60000) {
          f.huellaInventario = huella;
          f.inventarioEnviado = ahora;
          await almacen.put(yo, f);
          const envio = discord.enviar(f.canal, M.textoInventario(f)).catch(() => {});
          if (deps.esperar) deps.esperar(envio); else await envio;
        }
      }
    } catch { /* el inventario es un extra: nunca rompe la jugada */ }
  }
  return r;
}

async function manejarTurno(i, { almacen: crudo, azar = Math.random, rolNarrador = '', discord = null, ahora = Date.now(), narradorIA = null }) {
  // las fichas viejas se completan con lo nuevo al leerlas
  const almacen = { ...crudo, get: async (k) => { const v = await crudo.get(k); return v && !String(k).startsWith('__') ? M.normalizar(v) : v; } };
  const yo = i.member?.user?.id || i.user?.id;
  const nombreYo = i.member?.nick || i.member?.user?.global_name || i.member?.user?.username || 'Alguien';
  const cmd = i.data?.name;
  const sub = i.data?.options?.[0]?.type === 1 ? i.data.options[0] : null;
  const op = opciones(sub ? sub.options : i.data?.options);
  const fuera = (f) => (f && f.enJuego === false ? 'Todavía no entras al juego: usa /entrar.' : null);

  // ── Dónde está cada quien ── (18 dic, Carlos: «si estás en el piso 1, ¿cómo
  // vas a apostar con el esqueleto?»). Lo que pasa dentro de la torre sólo lo
  // hace quien ya entró, salió de la casa y sigue vivo; y los combates y el
  // botín son de cada piso: dos jugadores en pisos distintos nunca se cruzan.
  const narra = esNarrador(i, rolNarrador);
  const fLugar = yo ? await crudo.get(yo) : null;
  const soloVer = ['ver', 'lista'].includes(sub?.name);
  if (EN_LA_TORRE.has(cmd) && !soloVer && !(narra && !fLugar)) {
    const no = lugarNoDeja(fLugar, narra);
    if (no) return decir(no, true);
  }

  try {
    // para el resumen «desde la última vez que jugaste»
    const f0 = yo ? await almacen.get(yo) : null;
    if (f0 && ahora - (f0.ultimoJuego || 0) > 10 * 60000) {
      if (ahora - (f0.ultimoJuego || 0) > 3 * 3600000) f0.volvio = f0.ultimoJuego || 0;
      f0.ultimoJuego = ahora;
      await almacen.put(yo, f0);
    }

    if (cmd === 'tirar') {
      return decir(M.textoTirada(M.tirar(op.dados, azar), `**${nombreYo}**`));
    }

    if (cmd === 'ficha') {
      if (sub.name === 'crear') {
        const reparto = {};
        for (const x of M.REGLAS.atributos) reparto[x] = op[x] || 0;
        const f = M.crearFicha({ nombre: op.nombre, raza: op.raza, animal: op.animal, elemento: op.elemento, oficio: op.oficio, reparto }, azar);
        const viejo = await almacen.get(yo);
        f.canal = (await almacen.get(`__registro:${yo}`)) || viejo?.canal || i.channel_id || null;
        await almacen.put(yo, f);
        await anotar(almacen, ahora, `Llega a la torre ${f.nombre}, ${f.raza} con rasgos de ${f.animal}.`, true);
        const canales = (await almacen.get(CANALES)) || {};
        if (discord?.enviar && canales.personajes) await discord.enviar(canales.personajes, `🆕 **Nuevo personaje** de <@${yo}>\n${M.textoFicha(f)}`);
        return decir(`Personaje creado.\n${M.textoFicha(f)}\n\nFalta: inventa tu habilidad con /ficha habilidad y cuenta a qué te dedicabas con /ficha trasfondo. Cuando estés listo, /entrar.\n\n${N.TUTORIAL}`);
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
        const d = M.revisarDeuda(f, ahora);
        if (d.castigos) await almacen.put(quien, f);
        const ultimas = f.hazanas.slice(-3).map((h) => `· ${h.texto} (${h.puntos > 0 ? '+' : ''}${h.puntos})`).join('\n');
        return decir(M.textoFicha(f) + (ultimas ? `\nHazañas:\n${ultimas}` : ''));
      }
    }

    if (cmd === 'prueba') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.vida === 0) return decir(`**${f.nombre}** está caído y no puede actuar.`);
      const r = M.prueba(f, op.atributo, op.dificultad || 'normal', azar);
      const que = op.que ? ` — *${String(op.que).replace(/[@`*]/g, '')}*` : '';
      return decir(M.textoPrueba(f.nombre, op.atributo, r, V.veNumeros(f)) + que);
    }

    if (cmd === 'objeto' && sub.name === 'usar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      M.quitarObjeto(f, op.nombre, op.cantidad || 1);
      if (/pastel/i.test(op.nombre)) {
        f.piso = 1;
        M.descansar(f);
        await almacen.put(yo, f);
        await anotar(almacen, ahora, `${f.nombre} se comió su rebanada de pastel y volvió al principio.`, true);
        return decir(`🍰 **${f.nombre}** se come la rebanada. Sabe a su sabor favorito... y todo da vueltas. Despierta de vuelta en el **piso 1**, con todo lo que traía.`);
      }
      await almacen.put(yo, f);
      return decir(`**${f.nombre}** usa ${op.cantidad || 1} × ${op.nombre}.`);
    }

    if (cmd === 'empezar') {
      if (!discord || !i.guild_id) return decir('Este servidor todavía no deja crear chats privados. Usa /ficha crear aquí.', true);
      // uno por persona: si ya tiene su chat (y sigue existiendo), se le manda ahí
      const yaTiene = (await almacen.get(`__registro:${yo}`)) || (await almacen.get(yo))?.canal;
      if (yaTiene && (!discord.existeCanal || await discord.existeCanal(yaTiene).catch(() => true))) {
        return decir(`Ya tienes tu chat privado: <#${yaTiene}>. Ahí sigue todo.`, true);
      }
      const id = await discord.crearCanalPrivado(i.guild_id, yo, nombreYo, ((await almacen.get(CANALES)) || {}).categoria);
      await almacen.put(`__registro:${yo}`, id);
      if (discord.enviar) await discord.enviar(id, bienvenidaPrivada(yo, nombreYo)).catch(() => {});
      return decir(`Te abrí un chat privado para crear tu personaje: <#${id}>. Ahí te explico cómo.`, true);
    }

    if (cmd === 'explorar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.muerto) return decir(`**${f.nombre}** está muerto.`, true);
      if (fuera(f)) return decir(fuera(f), true);
      if (f.casa) return decir('Sigues en la casa: usa /casa.', true);
      if (f.vida === 0) return decir(`**${f.nombre}** está caído y no puede explorar.`);
      const mesa = (await almacen.get(MESA)) || { modo: 'solo' };
      if (mesa.modo === 'narrador') {
        const que = op.que ? `: *${String(op.que).replace(/[@`*]/g, '')}*` : '.';
        return decir(`📖 **${f.nombre}** quiere explorar${que}\nEl Narrador está en la mesa y te va a narrar.`);
      }
      const fijo = await explorarFijo(i, f, yo, op, { almacen, azar, ahora });
      if (fijo) return fijo;
      const r = N.explorar(f, azar);
      let extra = '';
      if (r.objeto) {
        try { M.agregarObjeto(f, r.objeto); extra = '\nLo guardas en tu inventario.'; } catch { extra = '\nTu inventario está lleno: lo dejas ahí.'; }
        await almacen.put(yo, f);
      }
      return decir(r.texto + extra);
    }

    if (cmd === 'escaleras') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.muerto) return decir(`**${f.nombre}** está muerto.`, true);
      if (fuera(f)) return decir(fuera(f), true);
      if (f.casa) return decir('Sigues en la casa: usa /casa.', true);
      if (f.vida === 0) return decir(`**${f.nombre}** está caído y no puede moverse.`);
      const mesa = (await almacen.get(MESA)) || { modo: 'solo' };
      if (mesa.modo === 'narrador') return decir(`📖 **${f.nombre}** busca las escaleras al piso ${f.piso + 1}. El Narrador te dice qué encuentras.`);
      const r = M.buscarEscaleras(f, azar);
      if (r.tope) return decir('Ya estás en el último piso de la torre.', true);
      if (r.jefe) return decir(`👹 Las escaleras del piso ${f.piso} están detrás del **jefe del piso**. Hay que vencerlo primero.`);
      if (r.bloqueado === 'puzzle') return decir(`🧩 El piso ${f.piso} es un **puzzle**: las escaleras no aparecen hasta resolverlo.`);
      if (r.bloqueado === 'exterminio') return decir(`☠️ El piso ${f.piso} pide **exterminio**: hay que acabar con todo lo vivo en una sola run, sin morir ni irse.`);
      if (r.mejoraPendiente) return decir('⬜ La voz del piso 0 te detiene: «Todavía no intentas mejorar tu clase». Usa /clase mejorar.');
      if (r.puerta === 'tutorial') return decir('⬜ El NPC te detiene con una sonrisa: «Todavía no terminas el tutorial». Usa /explorar.');
      if (r.puerta === 'simbiosis') return decir('🪨 Una **piedra gigante** tapa las escaleras. Sólo el rey slime puede moverla, y antes quiere que hagas **simbiosis** con al menos un slime. Usa /explorar para encontrar slimes y /combate hablar para hacerte su amigo.');
      if (r.puerta === 'cueva') return decir('🦇 La cueva es un laberinto de túneles. Avanza con /camino.');
      if (r.puerta === 'esqueletos') return decir(`💀 Un esqueleto con sombrero te cierra el paso: «Nadie se va del reino sin ganar ${P.META_ESQUELETOS} monedas en nuestros juegos. Llevas ${f.esqueletos}». Usa /apostar.`);
      if (r.puerta === 'pez') {
        const k = claves(i);
        const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
        if (c.activo) return decir('Ya hay un combate en curso.', true);
        let calor = '';
        if (!f.camello && !P.aguantaCalor(f.raza)) { M.cambiarVida(f, -Math.ceil(M.vidaMaxima(f) * 0.2)); calor = 'Caminas sin ayuda bajo el sol y la arena te quema. '; await almacen.put(yo, f); }
        const e = { ...M.enemigo({ nombre: 'Pez gigante del oasis', tipo: 'especial', piso: 3 }), desbloquea: 3 };
        e.vidaMax *= 3; e.vida = e.vidaMax;
        Object.assign(c, nuevoCombate(), { unidos: [yo], enemigos: { e1: e }, siguienteEnemigo: 2, piso: f.piso });
        const ar = await arrancar(c, almacen, azar, ahora);
        return decir(`🐫 ${calor}Llegas al **oasis**. Escorpiones gigantes, arañas y bestias de todo tipo beben en paz. De pronto el agua estalla: un **pez gigantesco** sale y se traga de un bocado a un escorpión. Te mira a ti.\n${ar.texto}`, false, ar.avisar);
      }
      const pr = V.veNumeros(f) ? `Suerte: d20 (${r.prueba.dado}) + ${r.prueba.bono} = ${r.prueba.total} contra ${r.prueba.cd}` : (r.prueba.critico ? 'La suerte le sonríe' : r.prueba.exito ? 'Tiene suerte' : 'No tiene suerte');
      if (!r.encontro) return decir(`**${f.nombre}** busca las escaleras y no las encuentra. ${pr}.`);
      if (r.especial) {
        const k = claves(i);
        const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
        if (c.activo) return decir(`${r.especial.aviso}\nPero ya hay un combate en curso.`);
        const e = M.enemigo({ nombre: r.especial.nombre, tipo: 'especial', piso: f.piso });
        Object.assign(c, nuevoCombate(), { unidos: [yo], enemigos: { e1: e }, siguienteEnemigo: 2 });
        const txt = await arrancar(c, almacen, azar, ahora);
        return decir(`**${f.nombre}** encuentra las escaleras... ${r.especial.aviso}\n🐺 **${e.nombre}**: ${r.especial.descripcion}.\n${txt.texto}`, false, txt.avisar);
      }
      let extra = r.mercado ? '\n🏪 Es un **mercado**: zona segura, puras tiendas. Aquí no se construye, y los tenderos son muy fuertes: no te metas en problemas.'
        : r.jefeAdelante ? '\n👹 Aquí vive un **jefe de piso**. Sus escaleras no se abren hasta vencerlo.'
        : r.tipo.tipo === 'puzzle' ? '\n🧩 Todo el piso es un **puzzle**.'
        : r.tipo.tipo === 'exterminio' ? '\n☠️ Una voz retumba: «Nadie sale de aquí mientras quede algo vivo». Piso de **exterminio**.' : '';
      // pueblos de NPC: rarísimos
      if (r.tipo.pueblo) {
        const pueblos = (await almacen.get(PUEBLOS)) || [];
        if (r.tipo.pueblo.puntos < 0) extra += '\n🔥 Hay una **fogata antigua**: un buen lugar para fundar un pueblo.';
        else if (!pueblos.some((p) => p.piso === f.piso)) {
          const p = M.puebloNpc(f.piso, ahora);
          pueblos.push(p);
          await almacen.put(PUEBLOS, pueblos);
          await anotar(almacen, ahora, `${f.nombre} descubre ${p.nombre}, un pueblo ${r.tipo.pueblo.nivel} en el piso ${f.piso}.`, true);
          extra += `\n🏘️ ¡Un pueblo! **${p.nombre}** (${r.tipo.pueblo.nivel}), de ${p.razas.join(', ')}. Es rarísimo encontrar uno.`;
        }
      }
      // quien termina el tutorial cuando ya hay una aventura en curso se une a ella
      if (f.piso === 2 && !f.incorporado && almacen.fichas) {
        const inc = await incorporar(f, yo, { almacen, ahora, azar, i, discord });
        if (inc) { await almacen.put(yo, f); return decir(inc.texto); }
        f.incorporado = true; // fue de los primeros: no hay a quién alcanzar
      }
      const llegada = P.piso(f.piso).llegada;
      if (llegada) extra = `\n${llegada}` + extra;
      if (r.pisoCero) extra = `\n⬜ Antes de llegar, las escaleras te dejan en el **piso 0**: todo es blanco. Una voz aparece frente a ti como una interfaz.${f.pisoCero ? ' «Elige tu clase». Usa /clase ver.' : f.clase?.mejora ? ' «Es hora de mejorar tu clase». Usa /clase mejorar (puedes esperar hasta 10 pisos).' : ''}` + extra;
      await almacen.put(yo, f);
      if (f.piso > ((await almacen.get('__record')) || 0)) { await almacen.put('__record', f.piso); await anotar(almacen, ahora, `${f.nombre} llega al piso ${f.piso}: nadie había subido tanto.`, true); }
      else await anotar(almacen, ahora, `${f.nombre} sube al piso ${f.piso}.`);
      return decir(`🪜 **${f.nombre}** encuentra las escaleras y sube al **piso ${f.piso}**. ${pr}.${extra}`);
    }

    if (cmd === 'pagar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      const c = M.pagarDeuda(f, op.cantidad ?? f.deuda);
      await almacen.put(yo, f);
      return decir(`**${f.nombre}** paga ${c} al hospital.${f.deuda ? ` Aún debe ${f.deuda}.` : ' Ya no debe nada.'}`);
    }

    if (cmd === 'botin') {
      const kb = claves(i).claveBotin;
      const b = (await almacen.get(kb)) || [];
      const vivos = b.filter((x) => x.objetos.length || x.orbes || x.materiales?.length);
      if (sub.name === 'ver') {
        if (!vivos.length) return decir('No hay botín. Lo que nadie tomó ya desapareció.', true);
        return decir(`**Botín** (cada quien toma UNA cosa por enemigo con /botin tomar; los materiales, todos con /botin tomar materiales)\n${vivos.map((x) => `· ${x.enemigo}: ${[...x.objetos, ...(x.orbes ? [`orbe de habilidad${x.orbes > 1 ? ` ×${x.orbes}` : ''}`] : [])].join(', ')}${x.materiales?.length ? ` · materiales: ${x.materiales.join(', ')}` : ''}`).join('\n')}`);
      }
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      const lejos = vivos.filter((x) => x.piso != null && x.piso !== f.piso);
      for (const x of lejos) vivos.splice(vivos.indexOf(x), 1);
      if (!vivos.length && lejos.length) return decir(`Ese botín quedó en el piso ${lejos[0].piso}.`, true);
      if (/^materiales?$/i.test(String(op.objeto).trim())) {
        const lista = vivos.filter((x) => x.materiales?.length && !x.materialesDe.includes(yo) && (!op.enemigo || x.enemigo.toLowerCase() === String(op.enemigo).toLowerCase()));
        if (!lista.length) return decir('No quedan materiales para ti.', true);
        const tomados = [];
        for (const x of lista) tomados.push(...M.tomarMateriales(x, yo, f));
        await almacen.put(yo, f);
        await almacen.put(kb, b);
        return decir(`**${f.nombre}** junta todos los materiales: ${tomados.join(', ')}.`);
      }
      const quien = op.enemigo ? vivos.find((x) => x.enemigo.toLowerCase() === String(op.enemigo).toLowerCase()) : vivos.find((x) => !x.tomaron.includes(yo) && (x.objetos.some((o) => o.toLowerCase() === String(op.objeto).toLowerCase()) || /^orbe/i.test(op.objeto)));
      if (!quien) return decir('Eso no está en el botín (o ya tomaste de ese enemigo).', true);
      const nombre = M.tomarBotin(quien, yo, f, op.objeto);
      await almacen.put(yo, f);
      await almacen.put(kb, b);
      return decir(`**${f.nombre}** toma ${nombre} de ${quien.enemigo}.`);
    }

    if (cmd === 'entrar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.casa) return decir('Sigues en la casa: usa /casa.', true);
      if (f.enJuego !== false) return decir('Ya estás en el juego.', true);
      const todas = almacen.fichas ? await almacen.fichas() : [];
      const enJuego = todas.filter((r) => r.id !== yo && r.ficha.enJuego !== false && !r.ficha.muerto);
      if (!enJuego.length) {
        // los primeros aventureros despiertan en la casa
        const c = N.inicioCasa();
        f.casa = c.estado;
        f.enJuego = true;
        await almacen.put(yo, f);
        await anotar(almacen, ahora, `${f.nombre} despierta en la casa de la figura de sombras.`, true);
        if (discord?.darRol) await darRolAventurero(almacen, discord, i.guild_id, yo);
        return decir(`🕯️ **${f.nombre}**\n${c.texto}`);
      }
      return decir(await unir(almacen, f, yo, enJuego, ['gremio', 'aventura', 'enemigo', 'huevo'][Math.floor(azar() * 4)], ahora, discord, i.guild_id));
    }

    if (cmd === 'casa') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (!f.casa) return decir('No estás en la casa.', true);
      const mesa = (await almacen.get(MESA)) || { modo: 'solo' };
      if (mesa.modo === 'narrador') return decir(`📖 **${f.nombre}** en la casa: *${op.accion}*. El Narrador te cuenta qué pasa.`);
      const r = N.casa(f.casa, op.accion, azar, (az) => N.hallazgo(az).objeto);
      f.casa = r.estado;
      if (r.efecto === 'curar') M.descansar(f);
      if (r.efecto === 'robo' || r.efecto === 'robo-descubierto') { for (const o of ['Charola de oro', 'Abrecartas de oro']) { try { M.agregarObjeto(f, o); } catch { /* llena */ } } }
      if (r.efecto === 'robo-descubierto' || r.efecto === 'expulsado') f.vida = 1;
      if (r.efecto === 'pastel') M.agregarObjeto(f, 'Rebanada de pastel');
      if (f.casa.lugar === 'fin') { f.casa = null; f.piso = 1; await anotar(almacen, ahora, `${f.nombre} sale de la casa y llega al piso 1.`, true); }
      await almacen.put(yo, f);
      return decir(`🕯️ **${f.nombre}** — *${op.accion}*\n${r.texto}`);
    }

    if (cmd === 'resumen') {
      const f = await almacen.get(yo);
      const b = (await almacen.get(BITACORA)) || [];
      const fecha = (t) => new Date(t).toISOString().slice(5, 10).split('-').reverse().join('/');
      if (sub.name === 'historia') {
        const imp = b.filter((x) => x.imp);
        if (!imp.length) return decir('Todavía no pasa nada importante en la torre.', true);
        const lineas = imp.slice(-30).map((x) => `· ${fecha(x.t)} — ${x.texto}`);
        return decir(`📜 **Historia de la torre** (${imp.length} momentos importantes)\n${imp.length > 30 ? '· …y antes de eso, mucho más.\n' : ''}${lineas.join('\n')}`.slice(0, 1990), true);
      }
      const desde = f?.volvio ?? 0;
      const nuevos = b.filter((x) => x.t > desde);
      if (!nuevos.length) return decir('No ha pasado nada desde la última vez que jugaste.', true);
      const lineas = nuevos.slice(-25).map((x) => `${x.imp ? '⭐' : '·'} ${x.texto}`);
      return decir(`📰 **Desde la última vez que jugaste** (${nuevos.length} cosas)\n${nuevos.length > 25 ? '· …\n' : ''}${lineas.join('\n')}`.slice(0, 1990), true);
    }

    if (cmd === 'clase') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (sub.name === 'ver') {
        if (f.clase) return decir(`${C.textoClase(C.buscarClasePorId(f.clase.id), f.clase.rango)}${f.clase.mejora ? `\n⬜ Mejora pendiente: hazla antes de pasar del piso ${f.clase.mejora.limite}.` : ''}`, true);
        if (!f.pisoCero) return decir('Las clases se ofrecen en el piso 0, al vencer al jefe del piso 10.', true);
        const ofertas = C.ofrecerClases(f);
        return decir(`⬜ La voz te muestra **3 clases**, según cómo has jugado:\n\n${ofertas.map((c) => `**${c.id}**\n${C.textoClase(c)}`).join('\n\n')}\n\nElige con /clase elegir. ¿Ninguna te convence? Pregunta por otra arma o concepto con /clase buscar.`.slice(0, 1990), true);
      }
      if (sub.name === 'buscar') {
        if (!f.pisoCero && !f.clase) return decir('Las clases se ofrecen en el piso 0.', true);
        const r = C.buscarClases(op.concepto);
        if (!r.length) return decir('La voz no encuentra ninguna clase así. Prueba con otra arma o idea.', true);
        return decir(`⬜ Lo más parecido a «${String(op.concepto).replace(/[@`*]/g, '')}»:\n\n${r.map((c) => `**${c.id}** — ${C.nombreClase(c)} (armas: ${c.armas.join(', ')})`).join('\n')}`, true);
      }
      if (sub.name === 'elegir') {
        if (!f.pisoCero) return decir('Sólo en el piso 0 puedes elegir clase.', true);
        const r = M.elegirClase(f, op.clase);
        await almacen.put(yo, f);
        await anotar(almacen, ahora, `${f.nombre} toma la clase ${C.nombreClase(r.clase)}.`, true);
        return decir(`⬜ «Que así sea». **${f.nombre}** ahora es **${C.nombreClase(r.clase)}**.${r.regalo ? ` Como no traía arma para su clase, la voz le da: ${r.regalo}.` : ''}`);
      }
      if (sub.name === 'mejorar') {
        if (!f.clase?.mejora) return decir('No tienes una mejora pendiente. Llega con cada jefe vencido.', true);
        const k = claves(i);
        const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
        if (c.activo) return decir('Ya hay un combate en curso en este canal.', true);
        Object.assign(c, nuevoCombate(), { unidos: [yo], enemigos: { e1: M.espejo(f) }, siguienteEnemigo: 2, prueba: { id: yo } });
        const r = await arrancar(c, almacen, azar, ahora);
        return decir(`⬜ La voz: «Demuestra que mereces más». Frente a ti aparece **tu reflejo**: tu mismo equipo, tus mismas habilidades... pero sabe usarlas.\n${r.texto}`, false, r.avisar);
      }
    }

    if (cmd === 'rol') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (fuera(f)) return decir(fuera(f), true);
      const texto = String(op.texto || '').replace(/[@`]/g, '').trim().slice(0, 1000);
      if (!texto) return decir('¿Qué dice o hace tu personaje?', true);
      const dicho = sub.name === 'hacer' ? `🎭 **${f.nombre}**: *${texto}*` : `🗨️ **${f.nombre}**: «${texto}»`;
      // con el narrador humano en la mesa, o sin IA disponible, sólo queda la acción escrita
      const mesa = (await almacen.get(MESA)) || { modo: 'solo' };
      const estadoIA = (await almacen.get(IA.ESTADO)) || {};
      if (!narradorIA || mesa.modo === 'narrador' || !i.channel_id) return decir(dicho);
      if (IA.sinUso(estadoIA, ahora)) return decir(`${dicho}
-# El narrador con IA descansa hasta las ${IA.horaMx(estadoIA.sinUsoHasta)}: un narrador continúa la historia.`);
      await narradorIA({ usuario: yo, nombre: f.nombre, tipo: sub.name === 'hacer' ? 'hacer' : 'decir', texto, canal: i.channel_id, piso: f.casa ? 0 : f.piso, t: ahora });
      return decir(`${dicho}
-# El narrador piensa…`);
    }

    if (cmd === 'novela') {
      const momentos = await leerNovela(almacen);
      if (!momentos.length) return decir('Todavía no hay historia que contar: jueguen primero.', true);
      const bytes = crearPdf(escribirNovela(momentos), { titulo: 'La Torre del Aventurero' });
      return { type: RESPUESTA, data: { content: `📖 La historia hasta hoy, escrita como novela (${momentos.length} momentos).`, flags: EFIMERO, attachments: [{ id: 0, filename: 'la-torre-del-aventurero.pdf' }] }, archivo: { nombre: 'la-torre-del-aventurero.pdf', tipo: 'application/pdf', bytes } };
    }

    if (cmd === 'whatsapp') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      const w = (await almacen.get(WHATSAPP)) || { codigos: {}, telefonos: {} };
      const codigo = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(azar() * 32)]).join('');
      for (const [k, v] of Object.entries(w.codigos)) if (v.usuario === yo || ahora - v.t > 3600000) delete w.codigos[k];
      w.codigos[codigo] = { usuario: yo, t: ahora };
      await almacen.put(WHATSAPP, w);
      return decir(`📱 Manda este mensaje al WhatsApp del juego: **vincular ${codigo}**\nEl código dura 1 hora. Desde ahí juegas como **${f.nombre}** y ves todo lo que pasa en Discord.`, true);
    }

    if (cmd === 'mapa') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      return decir(P.textoPiso(P.piso(f.piso)), true);
    }

    if (cmd === 'camino') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.piso !== 4) return decir('Aquí no hay túneles que recorrer.', true);
      if (f.cueva >= P.CAMINO_CUEVA.length) return decir('Ya encontraste la salida: usa /escaleras.', true);
      const bien = P.CAMINO_CUEVA[f.cueva] === op.direccion;
      if (bien) {
        f.cueva += 1;
        await almacen.put(yo, f);
        if (f.cueva >= P.CAMINO_CUEVA.length) return decir(`🔦 **${f.nombre}** va hacia ${op.direccion}... y al fondo se ve **luz**. Encontraste la salida de la cueva. Usa /escaleras.`);
        const angosto = ['El túnel se cierra un poco más.', 'Tienes que agacharte.', 'Las paredes rozan tus hombros.', 'Se oyen alas encima de ti.', 'Huele a carne vieja.'][f.cueva % 5];
        return decir(`🔦 **${f.nombre}** va hacia ${op.direccion}. ${angosto} Parece el camino correcto.`);
      }
      f.cueva = Math.max(0, f.cueva - 2);
      await almacen.put(yo, f);
      if (azar() < 0.5) {
        const k = claves(i);
        const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
        if (!c.activo) {
          const nombre = ['Zombi', 'Murciélago de cueva', 'Esqueleto', 'Aventurero zombificado'][Math.floor(azar() * 4)];
          const e = M.enemigo({ nombre, tipo: nombre === 'Aventurero zombificado' ? 'especial' : 'basico', piso: 4 });
          if (nombre === 'Aventurero zombificado') e.arma = A.armaAlAzar(azar).nombre;
          Object.assign(c, nuevoCombate(), { unidos: [yo], enemigos: { e1: e }, siguienteEnemigo: 2 });
          const ar = await arrancar(c, almacen, azar, ahora);
          return decir(`🔦 **${f.nombre}** va hacia ${op.direccion}... y se pierde. Algo se mueve en la oscuridad: **${nombre}**${e.arma ? `, con ${e.arma} en la mano` : ''}.\n${ar.texto}`, false, ar.avisar);
        }
      }
      return decir(`🔦 **${f.nombre}** va hacia ${op.direccion}... y el túnel no lleva a ningún lado. Tiene que regresar un poco.`);
    }

    if (cmd === 'apostar') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (f.piso !== 11) return decir('Aquí nadie quiere apostar contigo.', true);
      if (f.monedas < op.cantidad) return decir(`No te alcanza: tienes ${f.monedas} monedas.`, true);
      const r = P.apostar(op.juego, op.cantidad, azar);
      f.monedas += r.neto;
      if (r.neto > 0) f.esqueletos += r.neto;
      await almacen.put(yo, f);
      const meta = f.esqueletos >= P.META_ESQUELETOS ? '\n💀 El esqueleto del sombrero aplaude: «Ganaste lo suficiente. Puedes irte cuando quieras».' : `\nLlevas ${f.esqueletos} de ${P.META_ESQUELETOS} ganadas.`;
      return decir(`🎲 **${f.nombre}** apuesta ${op.cantidad} monedas a ${op.juego}. ${r.texto}${meta}`);
    }

    if (cmd === 'libreta') {
      const f = await almacen.get(yo);
      if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
      if (!f.inventario.some((o) => o.nombre === 'Libreta que piensa')) return decir('No tienes ninguna libreta que piense.', true);
      return decir(`📓 ${P.preguntarLibreta(f.piso, op.pregunta)}`, true);
    }

    if (cmd === 'grupo') {
      if (!discord?.crearCanalGrupo) return decir('Este servidor todavía no deja crear canales.', true);
      const ids = [yo, op.jugador1, op.jugador2, op.jugador3, op.jugador4].filter(Boolean);
      const fYo = await almacen.get(yo);
      for (const otro of new Set(ids)) {
        if (otro === yo) continue;
        const fo = await almacen.get(otro);
        if (!fo || fo.enJuego === false || fo.casa) return decir(`<@${otro}> todavía no anda en la torre.`, true);
        if (fo.muerto) return decir(`**${fo.nombre}** está muerto.`, true);
        if (fo.piso !== fYo.piso) return decir(`**${fo.nombre}** está en el piso ${fo.piso} y tú en el ${fYo.piso}: sólo se separan los que van juntos.`, true);
      }
      const id = await discord.crearCanalGrupo(i.guild_id, [...new Set(ids)], op.nombre, ((await almacen.get(CANALES)) || {}).categoria);
      await anotar(almacen, ahora, `El grupo se divide: ${ids.length} aventureros se van por su lado.`);
      return decir(`🧭 El grupo se divide. Su canal: <#${id}>. Ahí pueden pelear y explorar aparte.`);
    }

    if (cmd === 'pueblo') return await pueblo(i, sub.name, op, { almacen, rolNarrador, yo, ahora, azar });

    if (cmd === 'combate') return await combate(i, sub.name, op, { almacen, azar, rolNarrador, yo, ahora });
    if (cmd === 'tienda') return await tienda(i, sub.name, op, { almacen, rolNarrador, yo });
    if (cmd === 'mision') return await mision(i, sub.name, op, { almacen, rolNarrador, yo, ahora });
    if (cmd === 'ranking') {
      const todas = almacen.fichas ? await almacen.fichas() : [];
      if (!todas.length) return decir('Todavía no hay personajes.', true);
      const top = todas.sort((a, b) => b.ficha.xp - a.ficha.xp).slice(0, 10);
      return decir(`**Ranking**\n${top.map((r, k) => `${k + 1}. ${r.ficha.nombre} — ${V.comoVaXp(M.nivelDe(r.ficha.xp))}`).join('\n')}`);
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
      if (sub.name === 'ia') {
        const e = (await almacen.get(IA.ESTADO)) || {};
        if (op.accion === 'prender') {
          await almacen.put(IA.ESTADO, { ...e, sinUsoHasta: 0, veces: 0 });
          return decir('🔮 El narrador con IA vuelve a la mesa.', true);
        }
        const cola = (await almacen.get(IA.COLA)) || [];
        const estado = IA.sinUso(e, ahora) ? `descansa hasta las ${IA.horaMx(e.sinUsoHasta)} (hora de México)` : 'encendido';
        const ult = e.ultima ? `\nÚltima que contestó: ${e.ultima} a las ${IA.horaMx(e.ultimaVez)}.` : '';
        const fallos = e.intentos?.length ? `\nÚltimo fallo: ${e.intentos.map((x) => `${x.id} (${String(x.error).slice(0, 60)})`).join(' · ')}` : '';
        return decir(`🔮 **Narrador con IA**: ${estado}. Turnos esperando: ${cola.length}.${ult}${fallos}\nRotación: Gemini → Groq → Cloudflare (90 s cada una) y otra vez Gemini con 150 s.`, true);
      }
      if (sub.name === 'idea') {
        return decir(`**Ideas para narrar**\n🔎 ${N.hallazgo(azar).texto}\n🧍 ${N.personaje(azar)}`, true);
      }
      if (sub.name === 'guerra') {
        const pueblos = (await almacen.get(PUEBLOS)) || [];
        const a = pueblos.find((p) => p.nombre.toLowerCase() === String(op.pueblo).toLowerCase());
        const b = pueblos.find((p) => p.nombre.toLowerCase() === String(op.contra).toLowerCase());
        if (!a || !b || a === b) return decir('Necesito dos pueblos distintos que existan.', true);
        M.normalizarPueblo(a); M.normalizarPueblo(b);
        const ya = a.guerras.includes(b.nombre);
        if (ya) { a.guerras = a.guerras.filter((x) => x !== b.nombre); b.guerras = b.guerras.filter((x) => x !== a.nombre); }
        else { a.guerras.push(b.nombre); b.guerras.push(a.nombre); }
        await almacen.put(PUEBLOS, pueblos);
        return decir(ya ? `🕊️ ${a.nombre} y ${b.nombre} hacen las paces.` : `⚔️ **¡Guerra!** ${a.nombre} contra ${b.nombre}.`);
      }
      if (sub.name === 'preparar') {
        if (!discord?.preparar) return decir('Falta el token del bot para crear canales.', true);
        const canales = await discord.preparar(i.guild_id, rolNarrador);
        await almacen.put(CANALES, canales);
        await discord.enviar(canales.torre, N.EXPLICACION);
        return decir(`🗼 Listo: categoría La Torre del Aventurero con <#${canales.torre}>, <#${canales.principal}>, <#${canales.registro}>, <#${canales.personajes}> y <#${canales.resumen}>. Rol de aventurero creado.`, true);
      }
      if (sub.name === 'unir') {
        const f = await almacen.get(op.jugador);
        if (!f) return decir('Esa persona no tiene personaje.', true);
        if (f.enJuego !== false) return decir('Ya está en el juego.', true);
        const todas = almacen.fichas ? await almacen.fichas() : [];
        const enJuego = todas.filter((r) => r.id !== op.jugador && r.ficha.enJuego !== false && !r.ficha.muerto);
        return decir(await unir(almacen, f, op.jugador, enJuego, op.forma, ahora, discord, i.guild_id));
      }
      const f = await almacen.get(op.jugador);
      if (!f) return decir('Esa persona no tiene personaje.', true);
      if (sub.name === 'ficha') return decir(`${M.textoFicha(f, true)}\n${M.textoInventario(f, true)}`.slice(0, 1990), true);
      let txt = '';
      if (sub.name === 'vida') {
        const r = M.cambiarVida(f, op.cantidad);
        txt = `**${f.nombre}** ${r.despues > r.antes ? 'se recupera' : r.despues < r.antes ? 'recibe daño' : 'sigue igual'}: ${V.cuantoQueda(r.despues, r.max)}${r.caido ? ' — ¡cae al suelo!' : '.'}`;
      } else if (sub.name === 'xp') {
        const r = M.darXp(f, op.cantidad);
        txt = `**${f.nombre}** gana experiencia${r.subio ? ' — ¡se siente más fuerte!' : '.'}`;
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
        txt = `**${f.nombre}** descansa: recupera toda su vida y su maná.`;
      } else if (sub.name === 'piso') {
        f.piso = Math.max(1, Math.min(M.REGLAS.pisos, Math.trunc(op.numero)));
        txt = `**${f.nombre}** llega al piso ${f.piso}.`;
      } else if (sub.name === 'fama') {
        M.hazana(f, op.hazana, op.cantidad);
        txt = `${op.cantidad >= 0 ? '🌟' : '🩸'} **${f.nombre}**: ${String(op.hazana).replace(/[@`*]/g, '')}. ${op.cantidad >= 0 ? 'Su fama crece' : 'Su fama cae'}: ${V.comoVaFama(f.fama).replace(/^(te|tienes|eres)\b/, (x) => ({ te: 'lo', tienes: 'tiene', eres: 'es' })[x])}.`;
      } else if (sub.name === 'pacto') {
        const cond = op.condicion || N.condicionPacto(azar);
        const r = M.pacto(f, op.elemento, cond);
        txt = `🔱 **${f.nombre}** hace un pacto con el dios del ${op.elemento}${r.soltado ? ` (el dios del ${r.soltado} le quita su poder)` : ''}. A cambio: ${r.nuevo.condicion}.`;
      } else if (sub.name === 'estado') {
        if (op.estado === 'zombi') { M.morderZombi(f); txt = `🧟 A **${f.nombre}** lo muerde un zombi. Tiene 3 turnos para salir del combate y luego debe llegar a un hospital.`; }
        else if (op.estado === 'zombificado') { M.morderZombi(f); f.zombi.convertido = true; txt = `🧟 **${f.nombre}** se zombifica: pierde el control y ataca a todos.`; }
        else { f.zombi = null; txt = `**${f.nombre}** queda curado.`; }
      } else if (sub.name === 'muerte') {
        txt = textoMuerte(f, M.morir(f, (await almacen.get(PUEBLOS)) || [], azar, ahora));
      } else if (sub.name === 'masacre') {
        if (!f.masacres.includes(f.piso)) f.masacres.push(f.piso);
        M.hazana(f, `cometió una masacre en el piso ${f.piso}`, -15);
        txt = `🩸 **${f.nombre}** comete una masacre en el piso ${f.piso}. El piso lo recuerda.`;
      } else if (sub.name === 'jefe') {
        const tipo = M.tipoPiso(f.piso).tipo;
        if (!['jefe', 'puzzle', 'exterminio'].includes(tipo)) return decir(`El piso ${f.piso} no es de jefe, puzzle ni exterminio.`, true);
        const r = M.jefeVencido(f, f.piso);
        if (tipo === 'jefe') M.hazana(f, `venció al jefe del piso ${f.piso}`, 30);
        txt = tipo === 'jefe'
          ? `👑 **${f.nombre}** vence al jefe del piso ${f.piso}. Se abren las escaleras: al bajar llegará al piso 0.${r.items?.length ? ` Recibe un pergamino: ${r.items.join(', ')}.` : ''}`
          : `✅ **${f.nombre}** supera el piso ${f.piso} (${tipo}). Aparecen las escaleras.`;
        await anotar(almacen, ahora, txt, true);
      } else if (sub.name === 'encargo') {
        const piso = op.piso;
        if (!f.encargos[piso]) return decir('No tiene ese encargo.', true);
        f.encargos[piso] = 'cumplido';
        txt = `📜 **${f.nombre}** cumple el encargo del jefe del piso ${piso}. Ya lo puede canjear en el Gremio (/pueblo canjear).`;
      } else if (sub.name === 'creatividad') {
        const k = claves(i);
        const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}) };
        c.creatividad[op.jugador] = op.nivel;
        await almacen.put(k.clave, c);
        return decir(`Creatividad del próximo ataque de **${f.nombre}**: ${op.nivel} (×${M.REGLAS.creatividad[op.nivel]}).`, true);
      } else if (sub.name === 'prueba') {
        const r = M.prueba(f, op.atributo, op.dificultad || 'normal', azar);
        return decir(M.textoPrueba(f.nombre, op.atributo, r));
      }
      await almacen.put(op.jugador, f);
      if (['fama', 'pacto', 'muerte', 'masacre'].includes(sub.name)) await anotar(almacen, ahora, txt, true);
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
const BOTIN = '__botin';
const BITACORA = '__bitacora';
export const WHATSAPP = '__whatsapp';
const SLIME_TOCA = /toc|acarici|abraz|agarr|sob|mano/i;
const CANALES = '__canales';
// cada canal tiene su propio combate: si el grupo se divide, cada parte pelea aparte
const claves = (i) => ({ clave: i.channel_id ? `${COMBATE}:${i.channel_id}` : COMBATE, claveBotin: i.channel_id ? `${BOTIN}:${i.channel_id}` : BOTIN });

// lo que sólo se puede hacer estando dentro de la torre (no en la casa, no muerto)
const EN_LA_TORRE = new Set(['explorar', 'escaleras', 'camino', 'apostar', 'combate', 'botin', 'pueblo', 'tienda', 'mision', 'grupo', 'prueba']);
function lugarNoDeja(f, narra) {
  if (!f) return narra ? null : 'Primero crea tu personaje con /ficha crear.';
  if (f.enJuego === false) return 'Todavía no entras al juego: usa /entrar.';
  if (f.muerto) return `**${f.nombre}** está muerto.`;
  if (f.casa) return 'Sigues encerrado en la casa del principio: usa /casa para salir de ahí.';
  return null;
}

async function anotar(almacen, ahora, texto, importante = false) {
  const b = (await almacen.get(BITACORA)) || [];
  b.push({ t: ahora, texto: String(texto).replace(/[*_`]/g, '').slice(0, 200), imp: importante });
  await almacen.put(BITACORA, b.slice(-400));
}

// /explorar en los pisos de Carlos (1 al 4 y 11)
async function explorarFijo(i, f, yo, op, { almacen, azar, ahora }) {
  const que = String(op.que || '').toLowerCase();
  const pelea = async (e, intro) => {
    const k = claves(i);
    const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
    if (c.activo) return decir(`${intro}\nPero ya hay un combate en curso.`);
    Object.assign(c, nuevoCombate(), { unidos: [yo], enemigos: { e1: e }, siguienteEnemigo: 2 });
    const ar = await arrancar(c, almacen, azar, ahora);
    return decir(`${intro}\n${ar.texto}`, false, ar.avisar);
  };
  if (f.piso === 1) {
    if (f.tutorial) return decir('⬜ El NPC te despide con la mano: «Ya sabes lo básico. Las escaleras te esperan». (/escaleras)');
    f.tutorialPaso = (f.tutorialPaso || 0) + 1;
    await almacen.put(yo, f);
    if (f.tutorialPaso === 1) return decir(P.TUTORIAL_PISO1[0]);
    const e = { ...M.enemigo({ nombre: 'Muñeco de muestra', tipo: 'basico', piso: 1 }), desbloquea: 1 };
    return await pelea(e, P.TUTORIAL_PISO1[1]);
  }
  if (f.piso === 2) {
    if (/catacumba/.test(que)) {
      const negro = azar() < 0.3;
      const e = M.enemigo({ nombre: negro ? 'Slime negro' : 'Slime morado oscuro', tipo: negro ? 'jefe' : 'especial', piso: 2 });
      return await pelea(e, negro
        ? '🕳️ Bajas a lo más hondo de las catacumbas. Algo enorme y negro se mueve sin rumbo: un **slime negro**. Es ciego y sordo, pero siente que estás cerca. Esto es peligroso de verdad.'
        : '🕳️ Bajas a las catacumbas. Un **slime morado oscuro**, guardia del reino, te cierra el paso.');
    }
    if (/biblioteca|libro|leer|lee/.test(que) && f.simbiosis > 0) {
      const l = libro(azar);
      return decir(`📚 Los slimes morados te llevan a la biblioteca del reino. Tiemblan de miedo, pero te explican todo sobre la simbiosis.${l ? `\n**${l.titulo}**\n${l.texto}` : ''}`);
    }
    const color = P.COLORES_SLIME[Math.floor(azar() * P.COLORES_SLIME.length)];
    const S = P.SLIMES[color];
    const e = M.enemigo({ nombre: `Slime ${color}`, tipo: 'basico', piso: 2 });
    return await pelea(e, `🕳️ Una pradera sin árboles, llena de agujeros con una nubecita encima cada uno. ${/hoyo|agujero|pierna|meto/.test(que) ? 'Metes la pierna en un agujero y se te hunde entera... ' : 'De un agujero cercano '}sale un **slime ${color}**, bizco, que te saluda. Los ${color} son de ${S.emocion}. Puedes pelearlo... o hacerte su amigo (/combate hablar). A lo lejos se ve una nube gigantesca.`);
  }
  if (f.piso === 3) {
    if (f.camello) return decir('🐫 El camello sigue escupiéndote, pero te lleva sano. Ya casi llegan al oasis: usa /escaleras para entrar.');
    if (/aguant|monto|subo|sigo|camello|acept/.test(que)) {
      f.camello = true;
      await almacen.put(yo, f);
      return decir('🐫 El camello te escupe. Y otra vez. Y otra. Aguantas sin decir nada. Al final resopla, se agacha y te deja subir: te llevará hasta el oasis **sin que el calor te haga daño**. (/escaleras)');
    }
    let txt = '🏜️ Arena hasta donde alcanza la vista. Un camello te mira con desprecio y te escupe en la cara. (Prueba /explorar que:aguantar al camello)';
    if (!P.aguantaCalor(f.raza)) { M.cambiarVida(f, -Math.ceil(M.vidaMaxima(f) * 0.1)); await almacen.put(yo, f); txt += `\nEl calor te quema: ${V.teQueda(f.vida, M.vidaMaxima(f))}.`; }
    else txt += '\nTu raza aguanta el calor sin problema.';
    return decir(txt);
  }
  if (f.piso === 4) {
    const nombre = ['Zombi', 'Murciélago de cueva', 'Esqueleto', 'Aventurero zombificado'][Math.floor(azar() * 4)];
    const e = M.enemigo({ nombre, tipo: nombre === 'Aventurero zombificado' ? 'especial' : 'basico', piso: 4 });
    if (nombre === 'Aventurero zombificado') e.arma = A.armaAlAzar(azar).nombre;
    return await pelea(e, `🦇 La cueva gotea y se va cerrando. De la oscuridad sale un **${nombre}**${e.arma ? `: era un aventurero, y todavía trae ${e.arma}` : ''}. Para salir de aquí usa /camino.`);
  }
  if (f.piso === 11) return decir(`🎰 El reino esqueleto es pura fiesta: cartas, dados, carreras de caballos esqueleto y un coliseo. Juegos: ${P.JUEGOS.join(', ')}. Usa /apostar. Llevas ${f.esqueletos} de ${P.META_ESQUELETOS} ganadas.`);
  return null;
}

// ── Incorporarse a la aventura ────────────────────────────────────────────
// Cuando alguien termina el tutorial y ya hay aventureros más arriba, la torre
// lo lleva con ellos: le cuenta quiénes son los aventureros principales, qué ha
// pasado en la historia principal, y lo deja en su escenario listo para jugar.
const ENCUENTROS = [
  (g, v) => `Las escaleras no terminan donde deberían. Siguen subiendo, y subiendo, hasta que el aire cambia. Cuando por fin pisas suelo firme, ${g} ${v('voltea', 'voltean')} a verte: no eres el primero que la torre trae así.`,
  (g, v) => `Un escalón se hunde bajo tu pie y caes. Caes mucho tiempo. Aterrizas a unos metros de ${g}, que te ${v('mira', 'miran')} como quien ve llegar refuerzos... o un estorbo.`,
  (g, v) => `Una puerta aparece donde no había nada. Del otro lado se oyen voces: ${v('es', 'son')} ${g}. La puerta se cierra detrás de ti y desaparece.`,
  (g, v) => `La luz blanca del tutorial se apaga de golpe. Al abrir los ojos estás junto a una fogata, y del otro lado del fuego te ${v('observa', 'observan')} ${g}.`,
];
const listaNombres = (xs) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);

async function incorporar(f, yo, { almacen, ahora, azar, i, discord }) {
  const otros = (await almacen.fichas()).map((x) => ({ id: x.id, f: M.normalizar(x.ficha) }))
    .filter((x) => x.id !== yo && x.f.enJuego !== false && !x.f.muerto && !x.f.casa && x.f.piso > 2);
  if (!otros.length) return null;
  // donde está la mayoría (si empatan, el piso más alto)
  const cuenta = {};
  for (const x of otros) cuenta[x.f.piso] = (cuenta[x.f.piso] || 0) + 1;
  const piso = Number(Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a] || b - a)[0]);
  const grupo = otros.filter((x) => x.f.piso === piso);
  const nombres = grupo.map((x) => `**${x.f.nombre}**`);
  // los pisos que se salta cuentan como pasados (si no, se quedaría atorado en una puerta)
  f.piso = piso; f.incorporado = true; f.tutorial = true;
  f.simbiosis = Math.max(f.simbiosis, 1); f.cueva = P.CAMINO_CUEVA.length; f.esqueletos = Math.max(f.esqueletos, P.META_ESQUELETOS);
  for (const j of [3, ...grupo.flatMap((x) => x.f.jefes)]) if (j < piso && !f.jefes.includes(j)) f.jefes.push(j);
  const b = ((await almacen.get(BITACORA)) || []).filter((x) => x.imp).slice(-5);
  const historia = b.length ? b.map((x) => `· ${x.texto}`).join('\n') : '· La historia apenas empieza: lo más grande está por pasar.';
  const p = P.piso(piso);
  const k = claves(i);
  const c = await almacen.get(k.clave);
  const pelea = c?.activo ? '\n⚔️ Llegas en plena pelea: entra con /combate unirse.' : '';
  const texto = [
    `📯 **Aventura en curso.** Mientras **${f.nombre}** aprendía en el piso blanco, otros ya escribían la historia de la torre.`,
    `**Aventureros principales:** ${listaNombres(grupo.map((x) => `${x.f.nombre} (${x.f.raza}${x.f.clase ? `, ${M.claseTexto(x.f).split(' — ')[0]}` : ''})`))}, en el **piso ${piso}: ${p.nombre}**.`,
    `**La historia principal hasta ahora:**\n${historia}`,
    ENCUENTROS[Math.floor(azar() * ENCUENTROS.length)](listaNombres(nombres), (uno, varios) => (nombres.length > 1 ? varios : uno)),
    `${p.descripcion} Desde ahora **${f.nombre}** es parte de la historia principal.${pelea}`,
  ].join('\n\n');
  await anotar(almacen, ahora, `${f.nombre} se incorpora a la aventura en el piso ${piso}, con ${listaNombres(grupo.map((x) => x.f.nombre))}.`, true);
  // el canal principal se entera aunque haya bajado en otro lado
  const canales = (await almacen.get(CANALES)) || {};
  if (discord?.enviar && canales.principal && canales.principal !== i.channel_id) {
    await discord.enviar(canales.principal, `📯 **${f.nombre}** terminó el tutorial y la torre lo trae al piso ${piso}. Denle la bienvenida.`).catch(() => {});
  }
  return { texto, piso };
}

async function darRolAventurero(almacen, discord, guildId, id) {
  const canales = (await almacen.get(CANALES)) || {};
  if (canales.rolAventurero) await discord.darRol(guildId, id, canales.rolAventurero);
}

// Entrada orgánica: huevo, Gremio, aventura o enemigo que se vuelve aliado.
// Si el grupo va avanzado (y no entra como mascota), trae algo de equipo y afinidad.
async function unir(almacen, f, id, enJuego, forma, ahora, discord, guildId) {
  if (!N.FORMAS_ENTRADA[forma]) throw new Error('Formas: huevo, gremio, aventura, enemigo.');
  const pisos = enJuego.map((r) => r.ficha.piso);
  const cuenta = (x) => pisos.filter((y) => y === x).length;
  const piso = pisos.length ? [...pisos].sort((a, b) => cuenta(b) - cuenta(a) || b - a)[0] : 1;
  f.enJuego = true;
  f.casa = null;
  f.piso = piso;
  let extra = '';
  if (piso > 10 && forma !== 'huevo') {
    for (const [o, c] of [['Espada gastada', 1], ['Armadura de cuero', 1], ['Poción', 3]]) { try { M.agregarObjeto(f, o, c); } catch { /* llena */ } }
    for (const e of f.elementos) e.afinidad = Math.min(100, e.afinidad + 10);
    extra = '\nComo el grupo va avanzado, llega con algo de equipo y más afinidad con sus elementos.';
  }
  await almacen.put(id, f);
  await anotar(almacen, ahora, `${f.nombre} se une al grupo en el piso ${piso} (${forma}).`, true);
  if (discord?.darRol) await darRolAventurero(almacen, discord, guildId, id);
  return `${N.FORMAS_ENTRADA[forma](f.nombre)}${extra}`;
}

function textoMuerte(f, r) {
  if (r.definitiva) return `💀 **${f.nombre}** muere. No había ningún hospital en los pisos de abajo: es su final.`;
  return `💀 **${f.nombre}** muere y despierta en el hospital del piso ${r.piso}.` +
    (r.perdidos.length ? ` Perdió: ${r.perdidos.join(', ')}.` : '') +
    ` El hospital cobra ${r.costo}.${r.deuda ? ` Queda debiendo **${r.deuda}**: paga con /pagar antes de ${M.REGLAS.plazoDeudaDias} días o baja su fama.` : ''}`;
}

const esEnemigo = (id) => String(id).startsWith('e');
export const nuevoCombate = () => ({ activo: false, unidos: [], enemigos: {}, siguienteEnemigo: 1, orden: [], turno: 0, creatividad: {}, postura: {}, ronda: 0 });

function textoOrden(c, fichas) {
  return c.orden
    .map((p, k) => { const f = fichas[p.id]; const estado = !f ? '' : esEnemigo(p.id) ? V.comoSeVe(f.vida, f.vidaMax) : V.cuantoQueda(f.vida, M.vidaMaxima(f)); return `${k === c.turno ? '▶' : '·'} ${f?.nombre || p.nombre}${esEnemigo(p.id) ? ' 👹' : ''} (${estado})`; })
    .join('\n');
}

// jugadores desde el almacén; enemigos viven dentro del combate
async function cargar(c, almacen) {
  const r = {};
  const ids = new Set([...c.unidos, ...c.orden.map((p) => p.id), ...Object.keys(c.enemigos)]);
  for (const id of ids) r[id] = esEnemigo(id) ? c.enemigos[id] : await almacen.get(id);
  return r;
}

async function guardar(c, fichas, almacen) {
  for (const [id, f] of Object.entries(fichas)) if (!esEnemigo(id) && f) await almacen.put(id, f);
  await almacen.put(c.clave || COMBATE, c);
}

function avanzar(c, fichas) {
  for (let k = 0; k < c.orden.length; k++) {
    c.turno = (c.turno + 1) % c.orden.length;
    if (c.turno === 0) c.ronda += 1;
    if ((fichas[c.orden[c.turno].id]?.vida ?? 0) > 0) return;
  }
}

const controla = (f) => !(f.zombi && f.zombi.convertido);

function resultado(c, fichas) {
  const js = c.orden.filter((p) => !esEnemigo(p.id)).map((p) => fichas[p.id]);
  const es = c.orden.filter((p) => esEnemigo(p.id)).map((p) => fichas[p.id]);
  if (es.length) {
    if (es.every((e) => e.vida === 0)) return 'victoria';
    if (js.every((f) => f.vida === 0 || !controla(f))) return 'derrota';
    return null;
  }
  return js.filter((f) => f.vida > 0).length <= 1 ? 'pvp' : null;
}

async function soltarBotin(e, c, almacen, azar) {
  if (e.vida > 0 || e.botinDado) return '';
  e.botinDado = true;
  const T = M.REGLAS.enemigos[e.tipo] || M.REGLAS.enemigos.basico;
  const n = T.botin[0] + Math.floor(azar() * (T.botin[1] - T.botin[0] + 1));
  const b = (await almacen.get(c.claveBotin || BOTIN)) || [];
  const jugadores = c.orden.filter((p) => !esEnemigo(p.id)).length;
  const todo = N.botin(e, n + 2, azar);
  if (e.arma) todo.unshift(e.arma); // el aventurero zombificado suelta su arma
  if (/tuerto de los mil ojos/i.test(e.nombre) && azar() < 1e-7) todo.unshift(V.OJO); // 1 en 10 millones
  const esMaterial = (o) => N.BOTIN.partes.some((pt) => o.startsWith(pt));
  const x = M.crearBotin(e, todo.filter((o) => !esMaterial(o)).slice(0, n).concat(todo.filter((o) => !esMaterial(o)).length ? [] : todo.slice(0, 1)), jugadores, todo.filter(esMaterial));
  x.piso = c.piso ?? null; // sólo lo recoge quien está en ese piso
  b.push(x);
  await almacen.put(c.claveBotin || BOTIN, b);
  return `\n💰 ${e.nombre} suelta: ${[...x.objetos, `${x.orbes > 1 ? `${x.orbes} orbes` : 'un orbe'} de habilidad`].join(', ')}${x.materiales.length ? ` · materiales: ${x.materiales.join(', ')}` : ''}. Cada quien toma UNA cosa con /botin tomar (los materiales, todos).`;
}

async function cerrar(c, fichas, res, almacen, azar, ahora) {
  const js = c.orden.filter((p) => !esEnemigo(p.id));
  let txt = '';
  if (res === 'victoria') {
    for (const p of c.orden.filter((x) => esEnemigo(x.id))) {
      const piso = fichas[p.id].desbloquea;
      if (!piso) continue;
      for (const j of js) { const f = fichas[j.id]; if (piso === 1) f.tutorial = true; else if (!f.jefes.includes(piso)) f.jefes.push(piso); }
    }
  }
  if (c.prueba) {
    // la prueba del reflejo no mata: enseña
    const f = fichas[c.prueba.id];
    if (res === 'victoria') {
      const r = M.mejorarClase(f);
      M.descansar(f);
      txt = r.estancado
        ? `⬜ Vences a tu reflejo. La voz: «Tu fuerza alcanza... pero tu historia todavía no pesa lo suficiente para el siguiente grado». Sigues como **${C.nombreClase(r.clase, r.rango)}**, veterano de tu grado. Haz cosas que se cuenten: jefes, hazañas, encargos.`
        : `⬜ Vences a tu reflejo. La voz: «Ahora entiendes». Tu clase sube: **${C.nombreClase(r.clase, r.rango)}** (grado ${C.gradoDe(r.rango)}).${r.regalo ? ` Recibes ${r.regalo}.` : ''}\n\n*Un recuerdo que no es tuyo te atraviesa...*\n> ${r.capitulo}`;
      await anotar(almacen, ahora, `${f.nombre} vence a su reflejo y su clase sube a ${C.nombreClase(r.clase, r.rango)}.`, true);
    } else {
      M.descansar(f);
      txt = '⬜ Tu reflejo te derrota... y te tiende la mano. Te mostró cómo se juega. Inténtalo otra vez con /clase mejorar.';
    }
    const clave = c.clave;
    Object.assign(c, nuevoCombate(), { clave, claveBotin: c.claveBotin });
    await guardar(c, fichas, almacen);
    return txt;
  }
  if (res === 'victoria') {
    const xp = c.orden.filter((p) => esEnemigo(p.id)).reduce((t, p) => t + 10 * (M.REGLAS.enemigos[fichas[p.id].tipo]?.vida || 1), 0);
    const lineas = js.map((p) => {
      const f = fichas[p.id];
      if (f.vida === 0) f.vida = 1; // sus compañeros lo levantan
      const r = M.darXp(f, xp);
      return `· ${f.nombre} gana experiencia${r.subio ? ' — ¡se siente más fuerte!' : ''}`;
    });
    txt = `🏆 **¡Victoria!**\n${lineas.join('\n')}\nRecuerden tomar su botín (/botin ver): si se van, se pierde.`;
    const enemigos = c.orden.filter((p) => esEnemigo(p.id)).map((p) => fichas[p.id]);
    await anotar(almacen, ahora, `${js.map((p) => fichas[p.id].nombre).join(', ')} vencen a ${enemigos.map((e) => e.nombre).join(', ')}.`, enemigos.some((e) => e.tipo !== 'basico'));
  } else if (res === 'derrota') {
    const pueblos = (await almacen.get(PUEBLOS)) || [];
    txt = `☠️ **Derrota.** Todo el equipo cae.\n${js.map((p) => textoMuerte(fichas[p.id], M.morir(fichas[p.id], pueblos, azar, ahora))).join('\n')}`;
    await anotar(almacen, ahora, txt, true);
  } else {
    const g = js.find((p) => fichas[p.id].vida > 0);
    txt = `🏆 Gana **${g ? fichas[g.id].nombre : 'nadie'}**. Se acaba el combate.`;
  }
  Object.assign(c, nuevoCombate());
  await guardar(c, fichas, almacen);
  return txt;
}

// Turnos que juega el bot: enemigos (si no narra Carlos) y jugadores zombificados.
async function automaticos(c, fichas, almacen, azar, ahora, modo) {
  const lineas = [];
  for (let vueltas = 0; vueltas < c.orden.length * 3; vueltas++) {
    const res = resultado(c, fichas);
    if (res) return { texto: [...lineas, await cerrar(c, fichas, res, almacen, azar, ahora)].join('\n'), avisar: [] };
    const id = c.orden[c.turno].id;
    const f = fichas[id];
    const enemigo = esEnemigo(id);
    if (!enemigo && controla(f)) {
      await guardar(c, fichas, almacen);
      return { texto: [...lineas, `Turno de <@${id}>.`].join('\n'), avisar: [id] };
    }
    if (enemigo && modo === 'narrador') {
      await guardar(c, fichas, almacen);
      return { texto: [...lineas, `Turno de **${f.nombre}** 👹: el Narrador lo narra (luego /combate siguiente).`].join('\n'), avisar: [] };
    }
    // el enemigo ataca a un jugador; el zombi, a cualquiera
    const blancos = c.orden.map((p) => p.id).filter((x) => x !== id && fichas[x].vida > 0 && (enemigo ? !esEnemigo(x) : true));
    if (blancos.length) {
      const blanco = blancos[Math.floor(azar() * blancos.length)];
      const r = M.golpe(f, fichas[blanco], { creatividad: f.creatividad ?? 3, defendiendo: c.postura[blanco] === 'defender' }, azar);
      lineas.push((enemigo ? '' : '🧟 ') + M.textoGolpe(f, fichas[blanco], r));
      if (esEnemigo(blanco)) lineas.push(await soltarBotin(fichas[blanco], c, almacen, azar));
      if (!enemigo) { const p = Math.floor(f.monedas * 0.1); f.monedas -= p; if (p) lineas.push(`${f.nombre} pierde ${p} monedas sin darse cuenta.`); }
    }
    avanzar(c, fichas);
  }
  await guardar(c, fichas, almacen);
  return { texto: lineas.join('\n'), avisar: [] };
}

async function arrancar(c, almacen, azar, ahora) {
  const fichas = await cargar(c, almacen);
  const ids = [...c.unidos.filter((id) => fichas[id] && fichas[id].vida > 0 && !fichas[id].muerto), ...Object.keys(c.enemigos).filter((id) => c.enemigos[id].vida > 0)];
  if (ids.length < 2) throw new Error('Hacen falta al menos 2 en pie (jugadores con /combate unirse o enemigos).');
  for (const id of ids) if (!esEnemigo(id)) M.zombiEntraACombate(fichas[id]);
  c.orden = M.iniciativa(ids.map((id) => ({ id, ficha: fichas[id] })), azar).map((p) => ({ id: p.id, nombre: p.ficha.nombre, ini: p.ini }));
  c.turno = 0; c.ronda = 1; c.activo = true;
  await almacen.put(c.claveBotin || BOTIN, []); // el botín viejo ya desapareció
  const modo = ((await almacen.get(MESA)) || { modo: 'solo' }).modo;
  const cab = `⚔️ **¡Empieza el combate!** El orden va por velocidad.\n${textoOrden(c, fichas)}`;
  const r = await automaticos(c, fichas, almacen, azar, ahora, modo);
  return { texto: `${cab}\n${r.texto}`, avisar: r.avisar };
}

const ACCIONES = {
  mover: 'se mueve', esquivar: 'se prepara para esquivar', defender: 'se cubre y se defiende', preparar: 'se prepara para el siguiente ataque',
  equipar: 'cambia de arma o armadura', objetos: 'cambia los objetos que lleva equipados',
};

async function combate(i, sub, op, { almacen, azar, rolNarrador, yo, ahora }) {
  const k = claves(i);
  const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
  const narra = esNarrador(i, rolNarrador);
  const modo = ((await almacen.get(MESA)) || { modo: 'solo' }).modo;

  if (sub === 'unirse') {
    const f = await almacen.get(yo);
    if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
    if (f.muerto) return decir(`**${f.nombre}** está muerto.`, true);
    if (f.enJuego === false) return decir('Todavía no entras al juego: usa /entrar.', true);
    if (c.activo) return decir('Ya hay un combate en curso.', true);
    // el combate es del piso del primero que llega: los de otros pisos no se meten
    if (c.piso == null) c.piso = c.unidos.length ? (await almacen.get(c.unidos[0]))?.piso ?? f.piso : f.piso;
    if (c.piso !== f.piso) return decir(`Ese combate es en el piso ${c.piso} y tú estás en el ${f.piso}.`, true);
    if (!c.unidos.includes(yo)) c.unidos.push(yo);
    await almacen.put(c.clave, c);
    return decir(`**${f.nombre}** entra al combate. Van ${c.unidos.length}.`);
  }

  if (sub === 'ver') {
    if (!c.activo) {
      const es = Object.values(c.enemigos).map((e) => e.nombre);
      return decir(c.unidos.length || es.length ? `Esperando al narrador. Jugadores: ${c.unidos.length}.${es.length ? ` Enemigos: ${es.join(', ')}.` : ''}` : 'No hay combate.', true);
    }
    return decir(`**Combate** (ronda ${c.ronda})\n${textoOrden(c, await cargar(c, almacen))}`);
  }

  if (['iniciar', 'siguiente', 'terminar', 'enemigo'].includes(sub)) {
    if (!narra) return decir('Solo el Maestro de Rol puede hacer eso.', true);
    if (sub === 'terminar') {
      await almacen.put(c.clave, nuevoCombate());
      return decir('⚔️ Se acaba el combate.');
    }
    if (sub === 'enemigo') {
      if (Object.keys(c.enemigos).length >= 10) return decir('Ya hay 10 enemigos.', true);
      const piso = op.piso || c.piso || (c.unidos[0] ? (await almacen.get(c.unidos[0]))?.piso : null) || 1;
      const e = M.enemigo({ nombre: op.nombre, tipo: op.tipo || 'basico', piso });
      const id = `e${c.siguienteEnemigo++}`;
      c.enemigos[id] = e;
      if (c.activo) c.orden.push({ id, nombre: e.nombre, ini: e.atributos.velocidad });
      await almacen.put(c.clave, c);
      return decir(`👹 Aparece **${e.nombre}** (${{ basico: 'enemigo común', especial: 'enemigo especial', jefe: 'jefe', gremio: 'cazador del Gremio' }[e.tipo] || e.tipo}).\n*${e.historia}*`);
    }
    if (sub === 'iniciar') {
      if (c.activo) return decir('Ya hay un combate en curso.', true);
      const r = await arrancar(c, almacen, azar, ahora);
      return decir(r.texto, false, r.avisar);
    }
    if (!c.activo) return decir('No hay combate.', true);
    const fichas = await cargar(c, almacen);
    avanzar(c, fichas);
    const r = await automaticos(c, fichas, almacen, azar, ahora, modo);
    return decir(r.texto, false, r.avisar);
  }

  if (['atacar', 'pasar', 'accion', 'hablar'].includes(sub)) {
    if (!c.activo) return decir('No hay combate.', true);
    if (c.orden[c.turno].id !== yo) return decir('No es tu turno.', true);
    const fichas = await cargar(c, almacen);
    const yoF = fichas[yo];
    if (!controla(yoF)) return decir('Estás zombificado: no controlas tu cuerpo.', true);
    delete c.postura[yo];
    let txt = `**${yoF.nombre}** pasa.`;
    if (sub === 'accion') {
      c.postura[yo] = op.tipo;
      txt = `**${yoF.nombre}** ${ACCIONES[op.tipo] || 'hace algo'} (turno completo).`;
      if (op.tipo === 'equipar' && op.objeto) txt = `**${yoF.nombre}** se equipa ${op.objeto} como ${M.equipar(yoF, op.objeto)} (turno completo).`;
      M.anotarEstilo(yoF, ['defender', 'esquivar'].includes(op.tipo) ? 'defensa' : op.tipo === 'mover' ? 'velocidad' : 'objetos');
    }
    if (sub === 'hablar') {
      const q = String(op.enemigo || '').toLowerCase();
      const vivos = c.orden.filter((p) => esEnemigo(p.id) && fichas[p.id].vida > 0);
      const blanco = (vivos.find((p) => fichas[p.id].nombre.toLowerCase() === q) || (vivos.length === 1 ? vivos[0] : null))?.id;
      if (!blanco) return decir('¿Con qué enemigo? Escribe su nombre.', true);
      const e = fichas[blanco];
      if (e.tipo === 'espejo') return decir('Tu reflejo sólo te contesta con tus mismas palabras.', true);
      if (e.piso === 4 && !/murci[eé]lago/i.test(e.nombre)) return decir(`En esta cueva no hay forma de hacerte amigo de **${e.nombre}**. Sólo de los murciélagos.`, true);
      const creatividad = c.creatividad[yo] ?? M.creatividadDeTexto(op.como);
      delete c.creatividad[yo];
      const r = M.hablar(yoF, e, creatividad, azar);
      M.anotarEstilo(yoF, 'hablar');
      const como = op.como ? `*${String(op.como).replace(/[@`*]/g, '').slice(0, 400)}*\n` : '';
      const color = P.colorDeSlime(e.nombre);
      const emocion = color && SLIME_TOCA.test(op.como || '') ? ` Al tocarlo sientes ${P.SLIMES[color].siente}.` : '';
      if (r.exito && /slime negro/i.test(e.nombre)) {
        e.vida = 0; e.botinDado = true; e.amigo = true;
        try { M.hacerAliado(yoF, e, true, 'Libreta que piensa'); } catch { M.hacerAliado(yoF, e, true, null); }
        txt = `${como}🖤 Contra todo pronóstico, el **slime negro** se detiene. No te ve ni te oye, pero algo entiende. Se encoge, se aplana... y se vuelve una **libreta** que piensa. Responde cualquier pregunta, pero sólo de los pisos cercanos (/libreta).`;
        await anotar(almacen, ahora, `${yoF.nombre} se hace amigo de un slime negro: nadie lo había logrado.`, true);
      } else if (r.exito && color && e.piso === 2) {
        e.vida = 0; e.botinDado = true; e.amigo = true;
        const S = P.SLIMES[color];
        yoF.simbiosis += 1;
        try { M.hacerAliado(yoF, e, true, S.objeto.split(' (')[0]); } catch { M.hacerAliado(yoF, e, true, null); }
        const primera = yoF.simbiosis === 1;
        const guia = azar() < 0.5 ? 'te guía por fuera, esquivando agujeros, hasta el hoyo bajo la nube gigante' : 'te mete al hoyito y te lleva por los túneles: es más rápido';
        const sharkita = /sharkita/i.test(yoF.raza) ? ' Como eres sharkita, te **hundes** dentro de él y tienes que nadar para salir.' : '';
        txt = `${como}🟢 El slime ${color} (${S.emocion}) se ríe bizco.${emocion} Le pides ${S.pide} y lo hacen juntos. Es **simbiosis**: el slime se vuelve parte de ti como **${S.objeto}**.` + (primera
          ? `\nLe preguntas cómo bajar y ${guia}. Se avienta y tú detrás. Caes muchísimo tiempo... y te estampas contra el **rey slime**, grande como tres ciudades.${sharkita} Te deslizas al suelo. Se abre un ojo gigante que ilumina un reino de cuevas lleno de slimes leyendo, jugando y peleando.\n«¡Bienvenido, aventurero, al reino slime! Lo lograste: la teoría era cierta.» El rey slime mueve la **piedra gigante** de las escaleras. Unos slimes morados te ofrecen libros sobre la simbiosis en la biblioteca, por si quieres leer.`
          : '');
        await anotar(almacen, ahora, `${yoF.nombre} hace simbiosis con un slime ${color}.`, primera);
      } else if (r.exito) {
        const g = N.regaloAmigo(e, r.deuda, azar);
        e.vida = 0; e.botinDado = true; e.amigo = true;
        try { M.hacerAliado(yoF, e, r.deuda, g.objeto); } catch { M.hacerAliado(yoF, e, r.deuda, null); }
        txt = `${como}🤝 **${yoF.nombre}** habla con **${e.nombre}**... ¡y se hacen amigos! ${e.nombre} ${g.texto}: **${g.objeto}**. Será tu aliado cuando vuelvas al piso ${e.piso}.`;
        await anotar(almacen, ahora, `${yoF.nombre} se hace amigo de ${e.nombre} en el piso ${e.piso}.`, r.deuda);
      } else txt = `${como}**${yoF.nombre}** intenta hablar con **${e.nombre}**... pero no le convence.${emocion}`;
    }
    if (sub === 'atacar') {
      let blanco = op.objetivo;
      if (op.enemigo) {
        const q = String(op.enemigo).toLowerCase();
        blanco = c.orden.find((p) => esEnemigo(p.id) && (p.id === q || p.id === `e${q}` || fichas[p.id].nombre.toLowerCase() === q))?.id;
      }
      if (!blanco) {
        const vivos = c.orden.filter((p) => esEnemigo(p.id) && fichas[p.id].vida > 0);
        if (vivos.length === 1) blanco = vivos[0].id;
      }
      if (!blanco || !c.orden.some((p) => p.id === blanco)) return decir('¿A quién? Elige un jugador del combate o escribe el nombre del enemigo.', true);
      if (blanco === yo) return decir('No te puedes atacar a ti.', true);
      const def = fichas[blanco];
      if (def.vida === 0) return decir(`${def.nombre} ya está caído.`, true);
      const creatividad = c.creatividad[yo] ?? M.creatividadDeTexto(op.como);
      delete c.creatividad[yo];
      const r = M.golpe(yoF, def, { creatividad, elemento: op.elemento, objetos: op.objetos || 0, extra: op.extra || 0, defendiendo: c.postura[blanco] === 'defender' }, azar);
      M.anotarEstilo(yoF, op.elemento ? 'magia' : 'fuerza');
      if (op.objetos) M.anotarEstilo(yoF, 'objetos', op.objetos);
      if (creatividad >= 4) M.anotarEstilo(yoF, 'creatividad');
      if (/sigil|escond|sombra|por detr|espalda|robo|robar/i.test(op.como || '')) M.anotarEstilo(yoF, 'sigilo');
      const como = op.como ? `*${String(op.como).replace(/[@`*]/g, '').slice(0, 400)}*\n` : '';
      const hab = op.habilidad && yoF.habilidad ? `Usa «${yoF.habilidad.nombre}». ` : '';
      txt = `${como}${hab}${M.textoGolpe(yoF, def, r)}${V.veNumeros(yoF) ? `\nCreatividad ${creatividad}/5.` : `\nFue un ataque ${V.comoVaCreatividad(creatividad)}.`}`;
      if (esEnemigo(blanco)) txt += await soltarBotin(def, c, almacen, azar);
    }
    if (M.zombiPasaTurno(yoF)) txt += `\n🧟 **${yoF.nombre}** se tardó demasiado: **se zombifica** y pierde el control.`;
    else if (yoF.zombi && !yoF.zombi.convertido) txt += `\n🧟 Le quedan ${yoF.zombi.turnos} turnos antes de zombificarse.`;
    avanzar(c, fichas);
    const r = await automaticos(c, fichas, almacen, azar, ahora, modo);
    return decir(`${txt}\n${r.texto}`, false, r.avisar);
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
    const precio = (a) => (f ? M.precioPara(a.precio, f, vendedor) : a.precio);
    const op0 = f ? M.opinionDe(vendedor, f) : 0;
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
  if (sub === 'modificar') {
    const f = await almacen.get(yo);
    if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
    const o = M.modificar(f, op.objeto, op.modificador);
    await almacen.put(yo, f);
    return decir(`🔧 **${f.nombre}** le pone «${String(op.modificador).replace(/[@`*]/g, '')}» a ${o.nombre} por ${M.REGLAS.costoModificador} monedas.`);
  }
  if (!esNarrador(i, rolNarrador)) return decir('Solo el Maestro de Rol puede hacer eso.', true);
  if (sub === 'poner') {
    M.ponerEnTienda(t, op.objeto, op.precio);
    await almacen.put(TIENDA, t);
    return decir(`En la tienda: ${op.objeto} a ${op.precio} monedas.`, true);
  }
  if (sub === 'vendedor') {
    const rz = M.claveRaza(op.raza);
    if (!M.REGLAS.razas[rz]) return decir('Raza desconocida.', true);
    await almacen.put(VENDEDOR, rz);
    return decir(`Ahora atiende la tienda un ${rz}.`, true);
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

async function mision(i, sub, op, { almacen, rolNarrador, yo, ahora }) {
  const m = (await almacen.get(MISIONES)) || { siguiente: 1, abiertas: [] };
  const buscar = () => {
    const x = m.abiertas.find((a) => a.n === op.numero);
    if (!x) throw new Error(`No hay misión ${op.numero} abierta.`);
    return x;
  };
  if (sub === 'ver') {
    if (!m.abiertas.length) return decir('No hay misiones abiertas.', true);
    return decir(`**Misiones**\n${m.abiertas.map((a) => `**${a.n}.** ${a.titulo} — experiencia${a.monedas ? ` y ${a.monedas} monedas` : ''} (${a.grupo.length} apuntados)`).join('\n')}`);
  }
  if (sub === 'unirse') {
    const f = await almacen.get(yo);
    if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
    const a = buscar();
    if (a.grupo.includes(yo)) return decir('Ya estás en esa misión.', true);
    const pb = a.pueblo ? ((await almacen.get(PUEBLOS)) || []).find((p) => p.nombre === a.pueblo) : null;
    if (pb && pb.piso !== f.piso) return decir(`Esa misión la piden en ${pb.nombre}, en el piso ${pb.piso}. Tú estás en el ${f.piso}.`, true);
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
    if (op.paga && !M.REGLAS.razas[M.claveRaza(op.paga)]) return decir('Raza desconocida.', true);
    const pueblos = (await almacen.get(PUEBLOS)) || [];
    const pb = op.pueblo ? pueblos.find((p) => p.nombre.toLowerCase() === String(op.pueblo).toLowerCase()) : null;
    if (op.pueblo && !pb) return decir('No hay un pueblo con ese nombre.', true);
    const a = { n: m.siguiente++, titulo, xp: Math.max(0, Math.trunc(op.xp)), monedas: Math.max(0, Math.trunc(op.monedas || 0)), grupo: [], paga: op.paga ? M.claveRaza(op.paga) : 'humano', pueblo: pb?.nombre || null };
    m.abiertas.push(a);
    await almacen.put(MISIONES, m);
    return decir(`📜 **Nueva misión ${a.n}:** ${a.titulo} — experiencia${a.monedas ? ` y ${a.monedas} monedas` : ''}. Apúntate con /mision unirse ${a.n}.`);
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
      const paga = M.pagaPara(a.monedas, f, a.paga || 'humano');
      f.monedas += paga;
      await almacen.put(id, f);
      lineas.push(`· ${f.nombre}${a.monedas ? `: ${paga} monedas` : ''}${r.subio ? ` — ¡sube a nivel ${r.nivel}!` : ''}`);
    }
    let extraPueblo = '';
    if (a.pueblo) {
      const pueblos = (await almacen.get(PUEBLOS)) || [];
      const pb = pueblos.find((p) => p.nombre === a.pueblo);
      if (pb) {
        M.normalizarPueblo(pb, ahora);
        const r = M.sumarPuntos(pb, M.REGLAS.puntosPorMision);
        for (const id of a.grupo) pb.reputacion[id] = Math.min(1000, (pb.reputacion[id] || 0) + M.REGLAS.puntosPorMision);
        await almacen.put(PUEBLOS, pueblos);
        extraPueblo = `\n${pb.nombre} gana ${M.REGLAS.puntosPorMision} puntos y quiere más a quienes ayudaron.` + avisoPueblo(r);
      }
    }
    await almacen.put(MISIONES, m);
    return decir(`🏆 **Misión cumplida: ${a.titulo}**\nCada quien gana experiencia${a.monedas ? ` y hasta ${a.monedas} monedas (según cómo los vea quien paga)` : ''}.\n${lineas.join('\n') || 'Nadie se había apuntado.'}${extraPueblo}`);
  }
  return decir('No conozco ese comando.', true);
}

// ── Pueblos y Gremio ──────────────────────────────────────────────────────
const avisoPueblo = (r) => (r.subio ? ` ¡Ahora es ${M.REGLAS.nivelesPueblo[r.nivel].nombre}!` : '') +
  (r.gremio ? ' 🏛️ ¡Abre una sede del Gremio de Aventureros y un hospital!' : '') + (r.coliseo ? ' 🏟️ ¡Abre el coliseo!' : '');

async function pueblo(i, sub, op, { almacen, rolNarrador, yo, ahora, azar }) {
  const pueblos = (await almacen.get(PUEBLOS)) || [];
  // los pueblos crecen solos con el tiempo aunque nadie los visite
  let crecio = false;
  for (const p of pueblos) if (M.crecerSolo(p, ahora)) crecio = true;
  if (crecio) await almacen.put(PUEBLOS, pueblos);
  const f = await almacen.get(yo);
  const buscar = (n) => pueblos.find((p) => p.nombre.toLowerCase() === String(n || '').toLowerCase());
  if (sub === 'lista') {
    if (!pueblos.length) return decir('Todavía no hay pueblos: sólo fogatas. Funda uno con /pueblo fundar.', true);
    return decir(`**Pueblos**\n${pueblos.map((p) => `· ${p.nombre} — ${M.REGLAS.nivelesPueblo[M.nivelPueblo(p.puntos)].nombre}, piso ${p.piso}${p.guerras?.length ? ' ⚔️' : ''}`).join('\n')}`);
  }
  if (sub === 'ver') {
    const p = buscar(op.nombre || f?.pueblo);
    if (!p) return decir(op.nombre ? 'No hay un pueblo con ese nombre.' : 'No vives en ningún pueblo. Ve /pueblo lista.', true);
    return decir(M.textoPueblo(p));
  }
  if (sub === 'alcalde') {
    const p = buscar(f?.pueblo);
    if (!p) return decir('Primero funda o únete a un pueblo.', true);
    if (p.fundador !== yo && !esNarrador(i, rolNarrador)) return decir('Sólo quien fundó el pueblo (o el narrador) designa al alcalde.', true);
    const n = String(op.nombre || '').replace(/[@#`*_~|<>]/g, '').trim().slice(0, 40);
    if (!n) return decir('¿Cómo se llama el alcalde?', true);
    if (f && n.toLowerCase() === f.nombre.toLowerCase()) return decir('Tú eres aventurero y tienes que seguir tu camino: el alcalde debe ser otra persona.', true);
    M.normalizarPueblo(p, ahora);
    p.alcalde = n;
    await almacen.put(PUEBLOS, pueblos);
    return decir(`🎖️ **${n}** es el nuevo alcalde de ${p.nombre}. Con alcalde, el pueblo crece solo aunque no estés.`);
  }
  if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
  if (f.muerto) return decir(`**${f.nombre}** está muerto.`, true);
  if (sub === 'fundar') {
    if (f.enJuego === false) return decir('Todavía no entras al juego: usa /entrar.', true);
    if (f.pueblo) return decir(`Ya vives en ${f.pueblo}.`, true);
    const p = M.fundarPueblo(pueblos, op.nombre, yo, f.piso, ahora);
    await anotar(almacen, ahora, `${f.nombre} funda ${p.nombre} en el piso ${f.piso}.${p.guerras.length ? ` Ya había otro pueblo en el piso: guerra con ${p.guerras.join(', ')}.` : ''}`, true);
    f.pueblo = p.nombre;
    await almacen.put(PUEBLOS, pueblos);
    await almacen.put(yo, f);
    return decir(`🔥 **${f.nombre}** apaga la fogata del piso ${f.piso} y funda **${p.nombre}**. Por ahora es un campamento: llévale materiales, haz sus misiones y nombra un alcalde con /pueblo alcalde.`);
  }
  if (sub === 'unirse') {
    const p = buscar(op.nombre);
    if (!p) return decir('No hay un pueblo con ese nombre.', true);
    if (p.piso !== f.piso) return decir(`${p.nombre} está en el piso ${p.piso} y tú en el ${f.piso}.`, true);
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
  if (sub === 'visitar') {
    const p = buscar(op.nombre);
    if (!p) return decir('No hay un pueblo con ese nombre.', true);
    if (p.piso !== f.piso) return decir(`${p.nombre} está en el piso ${p.piso} y tú en el ${f.piso}.`, true);
    M.normalizarPueblo(p, ahora);
    // el pueblo es de la raza de su fundador
    const fundador = p.fundador === 'npc' ? null : await almacen.get(p.fundador);
    const raza = p.razas?.[0] || fundador?.raza || 'humano';
    const deQuien = p.razas?.length > 1 ? p.razas.join(', ') : `${raza}s`;
    const o = M.opinionDe(raza, f, p, yo);
    const trato = { '-2': 'Te cierran las puertas en la cara y alguien escupe al suelo.', '-1': 'Te miran feo y los precios suben al verte.', 0: 'Nadie te presta mucha atención.', 1: 'Te reciben con una sonrisa.', 2: 'Hacen fiesta: te reciben como a un héroe.' }[o];
    const socio = M.mayorSocio(p) === yo ? `\nEres el mayor socio de ${p.nombre}.` : '';
    const guerra = f.pueblo && p.guerras.includes(f.pueblo) ? `\n⚔️ ${p.nombre} está en guerra con tu pueblo.` : '';
    const ru = M.rumor(f, azar);
    return decir(`**${f.nombre}** llega a ${p.nombre} (${M.REGLAS.nivelesPueblo[M.nivelPueblo(p.puntos)].nombre} de ${deQuien}). ${trato}${socio}${guerra}${ru ? `\n🗣️ ${ru}` : ''}`);
  }
  if (sub === 'aportar') {
    const p = buscar(f.pueblo);
    if (!p) return decir('Primero únete a un pueblo o funda uno.', true);
    const c = Math.max(1, Math.trunc(op.cantidad || 1));
    const r = M.aportar(p, f, op.material, c, yo);
    await almacen.put(PUEBLOS, pueblos);
    await almacen.put(yo, f);
    return decir(`**${f.nombre}** aporta ${c} × ${op.material} a ${p.nombre}.${avisoPueblo(r)}${M.mayorSocio(p) === yo ? ' Es su mayor socio.' : ''}`);
  }
  if (sub === 'gremio') {
    const p = buscar(f.pueblo);
    if (!p || M.nivelPueblo(p.puntos) < M.REGLAS.nivelGremio) return decir('Tu pueblo todavía no tiene sede del Gremio de Aventureros.', true);
    if (f.gremio) return decir(`Ya estás inscrito, rango ${f.gremio}.`, true);
    f.gremio = 'F';
    await almacen.put(yo, f);
    return decir(`🏛️ **${f.nombre}** se inscribe en el Gremio de Aventureros de ${p.nombre}. Rango F.`);
  }
  if (sub === 'canjear') {
    const p = pueblos.find((x) => x.piso === f.piso && M.nivelPueblo(x.puntos) >= M.REGLAS.nivelGremio);
    if (!p) return decir('Aquí no hay Gremio de Aventureros. Busca un pueblo grande (Villa).', true);
    const r = M.canjearEncargos(f);
    await almacen.put(yo, f);
    return decir(`📜 **${f.nombre}** canjea en el Gremio de ${p.nombre} los encargos de los pisos ${r.canjeados.join(', ')}: ${r.monedas} monedas y mucha experiencia.`);
  }
  if (sub === 'hospital') {
    const p = pueblos.find((x) => x.piso === f.piso);
    const hay = M.esMercado(f.piso) || (p && M.nivelPueblo(p.puntos) >= M.REGLAS.nivelHospital);
    if (!hay) return decir(`En el piso ${f.piso} no hay hospital. Sólo los pueblos grandes (Villa) y los mercados tienen.`, true);
    const costo = M.REGLAS.hospitalPorNivel * M.nivelDe(f.xp);
    if (f.monedas < costo) return decir(`El hospital cobra ${costo} y tienes ${f.monedas}.`, true);
    f.monedas -= costo;
    const eraZombi = !!f.zombi;
    f.zombi = null;
    M.descansar(f);
    await almacen.put(yo, f);
    return decir(`🏥 **${f.nombre}** se atiende en el hospital por ${costo}.${eraZombi ? ' Le quitan la zombificación.' : ''} Vida y maná al máximo.`);
  }
  if (sub === 'coliseo') {
    const p = buscar(f.pueblo);
    if (!p || M.nivelPueblo(p.puntos) < M.REGLAS.nivelColiseo) return decir('Tu pueblo todavía no tiene coliseo (abre al ser Ciudad).', true);
    const rival = await almacen.get(op.rival);
    if (!rival || op.rival === yo) return decir('Elige a otro jugador con personaje.', true);
    const k = claves(i);
    const c = { ...nuevoCombate(), ...((await almacen.get(k.clave)) || {}), ...k };
    if (c.activo) return decir('Ya hay un combate en curso.', true);
    Object.assign(c, nuevoCombate(), { unidos: [yo, op.rival] });
    const r = await arrancar(c, almacen, azar, ahora);
    return decir(`🏟️ **${f.nombre}** reta a **${rival.nombre}** en el coliseo de ${p.nombre}.\n${r.texto}`, false, [op.rival, ...r.avisar]);
  }
  return decir('No conozco ese comando.', true);
}

// Lo primero que ve alguien en su chat privado (18 dic, Carlos: «si yo fuera un
// usuario nuevo te quedas con cara de qué hago»): qué es esto y cómo se usa /ficha crear.
export function bienvenidaPrivada(yo, nombre) {
  const R = M.REGLAS;
  return [
    `🗼 **Bienvenido a la torre, ${nombre}** (<@${yo}>).`,
    'Este chat es sólo tuyo: aquí nace tu personaje y aquí te llega tu inventario.',
    '',
    '**1. Crea tu personaje.** Escribe **/ficha crear** y llena lo que te pide:',
    '· **nombre**: cómo te llamas en la torre.',
    `· **raza**: ${Object.keys(M.RAZAS).join(', ')}.`,
    '· **animal**: del que tomas rasgos (lobo, búho, zorro…).',
    `· **elemento**: ${R.elementos.join(', ')}.`,
    `· **${R.atributos.join(', ')}**: reparte **${R.puntosIniciales} puntos** entre todos (máximo ${R.maxAtributoInicial} en uno). Pon más en lo que quieres que tu personaje sea bueno.`,
    '· **oficio** (opcional): a qué te dedicabas antes. Te da un poquito más en algo.',
    '',
    '**2. Dale vida (opcional).** **/ficha trasfondo** para contar tu historia y **/ficha habilidad** para inventar tu habilidad.',
    '**3. Entra.** Usa **/entrar** y a jugar en #rol-principal.',
    '',
    '¿Perdido? **/resumen historia** te cuenta lo que ha pasado en la torre.',
  ].join('\n');
}
