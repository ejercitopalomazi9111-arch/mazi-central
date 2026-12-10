/* APUNTADOR · EL MANDO (Carlos, 10 dic: «control desde tu Stream Deck del teléfono o la PC»).
   Botones grandes para manejar un apuntador que está en otro aparato: el apuntador enseña un código de 4 números y aquí
   se escribe. Lo usan el mismo apuntador («Remoto → Controlar otro») y la página «Apuntador» del Deck del Puente.
   Mensajes (pasan por el espejo de Mazi VR, sala/servidor/espejo.js; el mando es «operador»):
     mando → apuntador  { t:'tp', a:'go'|'rec'|'atras'|'adelante'|'lento'|'rapido'|'inicio' } · { t:'tp_hola' } · { t:'tp_guion', titulo, texto, desc }
     apuntador → mando  { t:'tp_estado', leyendo, grabando, contando, titulo, linea, resta, modo, ppm } · { t:'tp_aviso', texto } */
const CSS = `
.tpm{display:flex;flex-direction:column;gap:10px;color:#f2f2f4;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.tpm-est{display:flex;align-items:center;gap:8px;font:600 14px system-ui,-apple-system,sans-serif;color:#c9c9d0}
.tpm-est i{width:10px;height:10px;border-radius:50%;background:#6b6b72;flex:none}.tpm-est i.si{background:#2f8a4a}.tpm-est i.rec{background:#ff3b30;animation:tpmL 1s infinite}
@keyframes tpmL{50%{opacity:.35}}
.tpm-est b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}
.tpm-linea{min-height:3.2em;padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.35);font:600 17px/1.4 system-ui,-apple-system,sans-serif;color:#ffd60a}
.tpm-rej{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tpm-rej button{all:unset;box-sizing:border-box;min-height:64px;border-radius:16px;display:grid;place-items:center;text-align:center;font:700 16px system-ui,-apple-system,sans-serif;color:#fff;
 background:var(--tpm-b,#2b2b31);box-shadow:0 4px 0 rgba(0,0,0,.45);cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.tpm-rej button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.45)}
.tpm-rej .go{background:#d71920}.tpm-rej .go.on{background:#2f8a4a}.tpm-rej .rec{background:#3a1012;color:#ff6b6b}.tpm-rej .rec.on{background:#ff3b30;color:#fff}
.tpm-rej .ancho{grid-column:span 2;min-height:52px;font-size:14px;background:var(--tpm-b2,#1f1f24)}
.tpm-aviso{font:500 13px system-ui,-apple-system,sans-serif;color:#9a9aa2;min-height:1.2em}`;

export function crearMando(raiz, { relevo, codigo, alSalir, alEstado }){
  if(!document.getElementById('tpmCss')){ const s = document.createElement('style'); s.id = 'tpmCss'; s.textContent = CSS; document.head.append(s); }
  const el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; };
  const caja = el('div', 'tpm'), est = el('div', 'tpm-est'), luz = el('i'), tit = el('b', '', 'Buscando el apuntador…'), resta = el('span');
  est.append(luz, tit, resta);
  const linea = el('div', 'tpm-linea', ''), aviso = el('div', 'tpm-aviso', `Código ${codigo}`);
  const rej = el('div', 'tpm-rej');
  const B = {};
  for(const [a, t, c] of [['go', 'Empezar', 'go'], ['rec', 'Grabar', 'rec'], ['atras', '↑ Atrás', ''], ['adelante', '↓ Adelante', ''], ['lento', '− Lento', ''], ['rapido', '+ Rápido', ''], ['inicio', 'Al inicio', 'ancho']]){
    const b = el('button', c, t); B[a] = b;
    b.onclick = () => { mandar({ t: 'tp', a }); try{ navigator.vibrate?.(10); }catch{} };
    rej.append(b);
  }
  if(alSalir){ const s = el('button', 'ancho', 'Salir'); s.onclick = () => alSalir(); rej.append(s); }
  caja.append(est, linea, rej, aviso);
  raiz.replaceChildren(caja);

  let hay = false, vivo = true, ultimo = 0;
  const canal = relevo(codigo, 'operador', {
    alEstado: (e) => { if(e === 'listo') canal.mandar({ t: 'tp_hola' }); else if(e === 'caido'){ hay = false; pintar(); } },
    alMensaje: (m) => {
      if(m.tipo === 'gente'){ hay = m.visores > 0; if(!hay){ tit.textContent = 'El apuntador no está abierto'; linea.textContent = `Ábrelo y en Ajustes → Remoto → Activar (código ${codigo}).`; } pintar(); return; }
      if(m.t === 'tp_aviso'){ aviso.textContent = String(m.texto || '').slice(0, 200); return; }
      if(m.t !== 'tp_estado') return;
      hay = true; ultimo = Date.now();
      tit.textContent = m.titulo || 'Apuntador'; resta.textContent = String(m.resta || '');
      linea.textContent = String(m.linea || '').slice(0, 300) || '(fin del guion)';
      B.go.textContent = m.leyendo ? 'Pausa' : 'Empezar'; B.go.classList.toggle('on', !!m.leyendo);
      B.rec.textContent = m.contando ? 'Cancelar' : m.grabando ? 'Detener' : 'Grabar'; B.rec.classList.toggle('on', !!(m.grabando || m.contando));
      luz.className = m.grabando ? 'rec' : 'si';
      alEstado?.(m);
    },
  });
  function pintar(){ if(!hay) luz.className = ''; }
  function mandar(m){ canal.mandar(m); }
  /* si en 6 s no ha llegado nada, se vuelve a preguntar (el apuntador pudo haber abierto después) */
  const pregunta = setInterval(() => { if(vivo && Date.now() - ultimo > 6000) canal.mandar({ t: 'tp_hola' }); }, 6000);
  return {
    mandarGuion(g){ canal.mandar({ t: 'tp_guion', titulo: g.titulo, texto: g.texto, desc: g.desc || '' }); return hay; },
    get conectado(){ return hay; },
    cerrar(){ vivo = false; clearInterval(pregunta); canal.cerrar(); },
  };
}
