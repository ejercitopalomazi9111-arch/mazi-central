/* ══════════════════════════════════════════════════════════════════════════
   LOS GAME PASS DE UN JUGADOR DE ROBLOX
   ──────────────────────────────────────────────────────────────────────────
   Un juego de Roblox no puede preguntarle a la página de Roblox qué pases
   tiene a la venta alguien. Este servidor sí. Sólo lee datos públicos, no usa
   llaves y no guarda nada: recibe el número público de usuario y contesta sus
   pases a la venta. Lo usa Borrowed Soul para ofrecerte cobrar con ellos.
   ═════════════════════════════════════════════════════════════════════════ */
const JUEGOS = 12, PASES = 24, GUARDA = 120;

async function lee(url){
  const r = await fetch(url, { headers:{ accept:'application/json' } });
  if(!r.ok) throw new Error('roblox ' + r.status);
  return r.json();
}

export async function pasesDe(uid){
  const j = await lee(`https://games.roblox.com/v2/users/${uid}/games?accessFilter=Public&limit=50&sortOrder=Desc`);
  const listas = await Promise.all((j.data || []).slice(0, JUEGOS).map(g =>
    lee(`https://apis.roblox.com/game-passes/v1/universes/${g.id}/game-passes?passView=Full&pageSize=50`)
      .then(x => x.gamePasses || []).catch(() => [])));
  return listas.flat()
    .filter(p => p.isForSale !== false && Number(p.price) > 0)
    .slice(0, PASES).map(p => ({ id: p.id, r: Number(p.price) }));
}

export async function atiendePases(pedido, uid, ctx){
  const guardado = globalThis.caches && caches.default;
  const llave = new Request(`https://pases.local/${uid}`);
  const ya = guardado && await guardado.match(llave);
  if(ya) return new Response(ya.body, ya);
  try {
    const r = Response.json({ pases: await pasesDe(uid) }, { headers:{ 'Cache-Control':`max-age=${GUARDA}` } });
    if(guardado && ctx) ctx.waitUntil(guardado.put(llave, r.clone()));
    return r;
  } catch(e) { return Response.json({ error:'Roblox no contestó.' }, { status:502 }); }
}
