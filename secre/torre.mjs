/* ══════════════════════════════════════════════════════════════════════════
   SECRE · puente de La Torre del Aventurero (el rol de Discord)
   ──────────────────────────────────────────────────────────────────────────
   Un grupo de WhatsApp juega la misma partida que el canal de Discord:
   · lo que alguien escribe en el grupo se le pasa al bot de rol (el Worker
     mazi-rol, POST /puente) y su respuesta sale en el grupo y en Discord;
   · lo que pasa en Discord llega aquí (POST /torre) y Secre lo pone en el grupo.
   Lo privado (la ficha, el mapa) le llega a esa persona por mensaje directo.

   Variables (en Render, nunca en el código):
     TORRE_URL    dirección del Worker, p. ej. https://mazi-rol.<cuenta>.workers.dev
     TORRE_LLAVE  palabra larga, la MISMA que el secreto SECRE_LLAVE del Worker
     TORRE_GRUPO  nombre del grupo de WhatsApp donde se juega
     TORRE_CUENTA (opcional) cuál cuenta de Secre está en el grupo
   Este puente no pasa por el núcleo: no usa IA ni toca los chats de Carlos.
   ═════════════════════════════════════════════════════════════════════════ */

const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function crearTorre({ url, llave, grupo, enviar, grupos, yo = () => [], buscar = fetch, registro = console }) {
  let fichaDelBot = '';
  if (!url || !llave || !grupo) return null;
  const base = String(url).replace(/\/+$/, '');
  let jid = '';
  const mios = new Set();               /* ids de lo que mandó el puente: su eco no se vuelve a jugar */
  const mandar = async (a, texto) => {
    const id = await enviar(a, texto);
    if (id) { mios.add(id); if (mios.size > 500) mios.delete(mios.values().next().value); }
  };
  const encontrarGrupo = async () => {
    if (jid) return jid;
    try { const g = (await grupos()).find((x) => normal(x.nombre) === normal(grupo)); if (g) jid = g.id; } catch { /* aún no conecta */ }
    return jid;
  };

  return {
    /* ¿este mensaje es del rol? el grupo de la torre, o un directo que empieza con «vincular» */
    esDeLaTorre(m) {
      if (!m || m.historico) return false;
      if (m.grupo) {
        if (m.chat === jid) return true;
        if (normal(m.nombreChat) === normal(grupo)) { jid = m.chat; return true; }
        return false;
      }
      return !m.mio && /^\s*vincular\s+[a-z0-9]{6}\s*$/i.test(m.texto || '');
    },

    async recibir(m) {
      if (!m.texto || (m.id && mios.has(m.id))) return;
      if (/^🗼/.test(m.texto)) return;  /* lo que puso el puente (por si el eco llega sin id) */
      const de = m.mio ? 'yo' : String(m.de || m.chat);
      const r = await buscar(`${base}/puente`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: [{ tel: de.split('@')[0].split(':')[0], nombre: m.nombre || 'Alguien', texto: m.texto, enGrupo: !!m.grupo }] }),
      });
      if (!r.ok) { registro.error?.(`[torre] el bot de rol contestó ${r.status}`); return; }
      const { envios = [] } = await r.json();
      for (const e of envios) {
        if (e.privado) {
          /* a esa persona por directo; si es Carlos jugando desde su número, a su «Mensaje a ti mismo» */
          const a = m.mio ? (yo()[0] || '') : (m.grupo ? m.de : m.chat);
          if (a) await mandar(a, e.texto);
        }
        else if (await encontrarGrupo()) await mandar(jid, e.texto);
      }
    },

    /* le dice al bot de rol dónde vive Secre, para que le mande lo de Discord (sin configurar nada a mano) */
    async anunciar(miUrl) {
      if (!miUrl) return false;
      const r = await buscar(`${base}/puente`, { method: 'POST', headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mensajes: [], secreUrl: String(miUrl).replace(/\/+$/, '') }) }).catch(() => null);
      if (!r || !r.ok) return false;
      const d = await r.json().catch(() => ({}));
      if (typeof d.ficha === 'string' && d.ficha.length >= 32) fichaDelBot = d.ficha;
      return true;
    },

    /* la ficha que el bot dio al presentarse: con ella toca a la puerta de /torre */
    ficha() { return fichaDelBot; },

    /* lo que pasó en Discord: al grupo */
    async alAviso(texto) {
      if (!texto || !(await encontrarGrupo())) return false;
      await mandar(jid, texto);
      return true;
    },
    grupo: () => jid,
  };
}
