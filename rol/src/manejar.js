// Recibe una interacción de Discord (ya verificada) y regresa la respuesta.
// No sabe de red: el almacén (get/put de fichas) y el azar se le pasan, así
// las pruebas corren en Node sin Discord ni Cloudflare.
import * as M from './motor.js';

const RESPUESTA = 4; // CHANNEL_MESSAGE_WITH_SOURCE
const EFIMERO = 64;
const GESTIONAR_SERVIDOR = 1n << 5n;

const decir = (content, privado = false) => ({
  type: RESPUESTA,
  data: { content, flags: privado ? EFIMERO : 0, allowed_mentions: { parse: [] } },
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

export async function manejar(i, { almacen, azar = Math.random, rolNarrador = '' }) {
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
        for (const a of M.REGLAS.atributos) if (op[a]) reparto[a] = op[a];
        const f = M.crearFicha({ nombre: op.nombre, clase: op.clase, reparto });
        await almacen.put(yo, f);
        return decir(`Personaje creado.\n${M.textoFicha(f)}`);
      }
      if (sub.name === 'ver') {
        const quien = op.jugador || yo;
        const f = await almacen.get(quien);
        if (!f) return decir(quien === yo ? 'Aún no tienes personaje. Usa /ficha crear.' : 'Esa persona no tiene personaje.', true);
        return decir(M.textoFicha(f) + (f.notas ? `\n*${f.notas}*` : ''));
      }
      if (sub.name === 'nota') {
        const f = await almacen.get(yo);
        if (!f) return decir('Primero crea tu personaje con /ficha crear.', true);
        f.notas = String(op.texto).replace(/[@`]/g, '').slice(0, 300);
        await almacen.put(yo, f);
        return decir('Nota guardada.', true);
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

    if (cmd === 'narrador') {
      if (!esNarrador(i, rolNarrador)) return decir('Solo el Maestro de Rol puede usar esto.', true);
      if (sub.name === 'escena') {
        return decir(`📜 ${String(op.texto).replace(/@(everyone|here)/g, '@\u200b$1')}`);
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
