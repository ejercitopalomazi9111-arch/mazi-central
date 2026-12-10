/* PUENTE · EL APUNTADOR EN EL DECK (Carlos, 10 dic: «control desde tu Stream Deck… guiones con Matzi»).
   Una página fija más del Deck:
   · El mando del apuntador (teleprompter/mando.js): escribes el código de 4 números que enseña el apuntador
     (Ajustes → Remoto → Activar) y lo manejas desde aquí: empezar, grabar, adelante, atrás, velocidad.
   · Guion con Matzi: le dices la idea (con el micrófono del teclado del teléfono o escrita), la PC se la pasa a MAZI HUB
     ({ t:'guion', idea, cat } → ayudante.rs → matzi::guion) y regresa el guion con el formato del apuntador; con un toque
     se manda al apuntador (que lo guarda en «Míos»). Usa las mismas reglas de precios y datos de CLAUDE.md. */
import { relevo, guardar, leer } from './comun.js';
import { crearMando } from '../teleprompter/mando.js';

const CSS = `
#apuntadorTel{display:none;flex-direction:column;gap:12px;--tpm-b:#3a2752;--tpm-b2:#24173a}
#apuntadorTel .caja{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:20px;background:var(--vidrio,rgba(30,16,46,.55));border:1px solid var(--borde,rgba(214,170,255,.16))}
#apuntadorTel h3{margin:0;font:700 15px 'Inter Mazi',system-ui;color:#f4ecff}
#apuntadorTel small{color:#bfaedb;font:500 12.5px/1.35 'Inter Mazi',system-ui}
#apuntadorTel input,#apuntadorTel textarea{box-sizing:border-box;border-radius:14px;border:1px solid rgba(214,170,255,.2);background:rgba(10,5,18,.6);color:#f4ecff;font:500 15px/1.4 'Inter Mazi',system-ui;padding:10px 12px}
#apuntadorTel input{width:110px;font-size:20px;letter-spacing:4px;text-align:center}
#apuntadorTel textarea{width:100%;min-height:76px;resize:vertical}
#apuntadorTel .fila{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#apuntadorTel .tpm-linea{color:#FFE27A}`;
const CATS = ['Personal', 'Grupo Mazi', 'Publicidad'];

export function crearApuntadorTel({ mandar, avisar }){
  if(!document.getElementById('apCss')){ const s = document.createElement('style'); s.id = 'apCss'; s.textContent = CSS; document.head.append(s); }
  const el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; };
  const raiz = el('div'); raiz.id = 'apuntadorTel';

  /* ── el mando ── */
  const cajaM = el('div', 'caja'), filaC = el('div', 'fila');
  const cod = el('input'); cod.inputMode = 'numeric'; cod.maxLength = 4; cod.placeholder = '0000'; cod.value = leer('apuntador', '') || '';
  const bCon = el('button', 'ar-b', 'Conectar'); filaC.append(cod, bCon);
  const zona = el('div'); zona.append(el('small', '', 'En el apuntador: Ajustes → Remoto → Activar, y escribe aquí su código.'));
  cajaM.append(el('h3', '', 'Apuntador'), filaC, zona);
  let mando = null;
  function conectar(){
    const c = cod.value.trim(); if(!/^\d{4}$/.test(c)){ avisar('El código son 4 números.', 2500); return; }
    guardar('apuntador', c); mando?.cerrar();
    mando = crearMando(zona, { relevo, codigo: c });
    bCon.textContent = 'Cambiar';
  }
  bCon.onclick = conectar;

  /* ── guion con Matzi ── */
  const cajaG = el('div', 'caja'), idea = el('textarea'); idea.placeholder = 'Tu idea. Ej.: por qué un negocio necesita página aunque tenga Facebook';
  const chips = el('div', 'ar-chips'); let cat = leer('apuntador_cat', 'Grupo Mazi') || 'Grupo Mazi';
  const pintarChips = () => chips.replaceChildren(...CATS.map((k) => { const b = el('button', k === cat ? 'si' : '', k); b.onclick = () => { cat = k; guardar('apuntador_cat', k); pintarChips(); }; return b; }));
  pintarChips();
  const bEsc = el('button', 'ar-b', 'Escribir guion'), salida = el('textarea'); salida.style.minHeight = '180px'; salida.hidden = true;
  const titulo = el('input'); titulo.style.width = '100%'; titulo.style.letterSpacing = '0'; titulo.style.textAlign = 'left'; titulo.style.fontSize = '15px'; titulo.hidden = true; titulo.placeholder = 'Título';
  const filaS = el('div', 'ar-dos'), bMandar = el('button', 'ar-b', 'Al apuntador'), bCopiar = el('button', 'ar-b gris', 'Copiar'); filaS.append(bMandar, bCopiar); filaS.hidden = true;
  cajaG.append(el('h3', '', 'Guion con Matzi'), chips, idea, bEsc, titulo, salida, filaS);
  let desc = '', escribiendo = false, tope = 0;
  bEsc.onclick = () => {
    const t = idea.value.trim(); if(t.length < 4){ avisar('Escribe o dicta tu idea (el micrófono del teclado).', 3000); return; }
    if(!mandar({ t: 'guion', idea: t.slice(0, 600), cat })){ avisar('Primero conéctate a tu PC.', 3000); return; }
    escribiendo = true; bEsc.disabled = true; bEsc.textContent = 'Matzi está escribiendo…';
    /* si MAZI HUB es viejo (antes de 0.17) no contesta: a los 100 s se suelta el botón */
    clearTimeout(tope); tope = setTimeout(() => { if(!escribiendo) return; escribiendo = false; bEsc.disabled = false; bEsc.textContent = 'Escribir guion'; avisar('Matzi no contestó. ¿MAZI HUB está actualizado (0.17)?', 5000); }, 100000);
  };
  bMandar.onclick = () => {
    const g = { titulo: titulo.value.trim() || 'Guion de Matzi', texto: salida.value, desc };
    if(!mando){ avisar('Conecta el apuntador arriba (su código).', 3000); return; }
    mando.mandarGuion(g); avisar(mando.conectado ? 'Mandado al apuntador.' : 'Se manda en cuanto el apuntador esté abierto.', 2500);
  };
  bCopiar.onclick = async () => { try{ await navigator.clipboard.writeText(salida.value + (desc ? '\n\n---\n' + desc : '')); avisar('Copiado.', 1500); }catch{ avisar('No se pudo copiar.', 2000); } };

  raiz.append(cajaM, cajaG);
  return {
    nodos: { 'Apuntador': raiz },
    recibir(m){
      if(m.t !== 'guion') return false;
      if(!escribiendo && !m.pensando) return true;
      if(m.pensando) return true;
      escribiendo = false; clearTimeout(tope); bEsc.disabled = false; bEsc.textContent = 'Escribir guion';
      if(m.error){ avisar('Matzi: ' + m.error, 5000); return true; }
      titulo.value = String(m.titulo || '').slice(0, 60); salida.value = String(m.texto || '').slice(0, 20000); desc = String(m.desc || '').slice(0, 2200);
      titulo.hidden = salida.hidden = filaS.hidden = false;
      try{ navigator.vibrate?.(10); }catch{}
      return true;
    },
    alMostrar(pagina){ if(pagina === 'Apuntador' && !mando && /^\d{4}$/.test(cod.value)) conectar(); },
  };
}
