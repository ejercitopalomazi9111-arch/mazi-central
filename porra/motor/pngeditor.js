/* ══════════════════════════════════════════════════════════════════════════
   EL EDITOR DEL PNGTUBER: donde cada quien arma el suyo (Carlos, 17 dic: «eso lo configura el usuario»)
   ──────────────────────────────────────────────────────────────────────────
   Vista previa viva (se puede probar con «Hablar» o con el micrófono de verdad), las 4 imágenes base, partes sueltas
   con su animación, efectos, trajes con las teclas 1–9, sensibilidad y rebote. Lo de la lista se arma una vez y sólo
   se vuelve a pintar al agregar o quitar algo; mover un control cambia el dato y nada más (regla 13: cero parpadeo).
   Todo se guarda solo en esta compu.
   ═════════════════════════════════════════════════════════════════════════ */
import { PNGTuber, paqueteCasa, leerPaquete, guardarPaquete, borrarPaquete, guardarImagen, urlDe, exportarPaquete, importarPaquete, ESTADOS, ANIMS, CUANDO, EFECTOS } from './pngtuber.js';

const CSS = `
.pe h4{margin:16px 0 6px;font-size:13px;color:var(--suave)}
/* la vista previa se queda arriba mientras bajas a los controles: siempre ves lo que cambias */
.pe-fijo{position:sticky;top:-18px;z-index:2;background:var(--carta);margin:0 -18px;padding:0 18px 6px}
.pe-vista{display:grid;place-items:center;border-radius:14px;padding:6px;background:conic-gradient(#2a2532 25%,#221e29 0 50%,#2a2532 0 75%,#221e29 0) 0 0/20px 20px}
.pe-vista canvas{width:min(180px,46vw);aspect-ratio:3/4;touch-action:none;cursor:grab}
.pe-medidor{position:relative;height:10px;border-radius:5px;background:#15121a;margin:8px 0;overflow:hidden}
.pe-medidor i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#6A12C9,#C77DFF)}
.pe-medidor b{position:absolute;top:0;bottom:0;width:3px;background:var(--acento)}
.pe-base{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.pe-base>div{position:relative}
.pe-base button.t{width:100%;aspect-ratio:3/4;border-radius:12px;border:1px solid var(--linea);background:#15121a;color:var(--suave);font:700 12px "Segoe UI",Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;padding:4px;cursor:pointer;overflow:hidden}
.pe-base img{width:100%;flex:1;min-height:0;object-fit:contain}
.pe-base .x{position:absolute;top:4px;right:4px;min-width:28px;min-height:28px;border-radius:50%;border:0;background:#000a;color:#fff;font:700 13px Arial;cursor:pointer}
.pe-fila{display:grid;grid-template-columns:56px minmax(0,1fr);gap:8px;padding:8px;border:1px solid var(--linea);border-radius:12px;margin-bottom:8px;cursor:pointer}
.pe-fila[aria-current=true]{border-color:var(--acento);box-shadow:inset 0 0 0 1px var(--acento)}
.pe-fila .mini{width:56px;height:56px;object-fit:contain;border-radius:8px;background:#15121a;display:grid;place-items:center;font:700 11px "Segoe UI",Arial;color:var(--suave)}
.pe-ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
.pe-ctl select{min-height:36px;border-radius:9px;background:#15121a;color:var(--texto);border:1px solid var(--linea);font:600 13px "Segoe UI",Arial,sans-serif;max-width:100%}
.pe-ctl label{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--suave);flex:1 1 120px;min-width:0}
.pe-ctl input[type=range]{flex:1;min-width:0;accent-color:var(--acento)}
.pe-ctl button{min-height:36px;padding:0 10px;border-radius:999px;border:1px solid var(--linea);background:#15121a;color:var(--suave);font:700 12px "Segoe UI",Arial,sans-serif;cursor:pointer}
.pe-ctl button[aria-pressed=true]{color:#1a1400;background:var(--acento);border-color:var(--acento)}
.pe .rango{display:flex;gap:10px;align-items:center;margin:6px 0 0;font-size:13px;color:var(--suave)}.pe .rango input{flex:1;accent-color:var(--acento);min-height:36px}
.pe-hablar{touch-action:none;user-select:none}
`;
const opciones = (o, val) => Object.entries(o).map(([v, n]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${n}</option>`).join('');
const TRAJES = { 0: 'Todos', 1: 'Traje 1', 2: 'Traje 2', 3: 'Traje 3', 4: 'Traje 4', 5: 'Traje 5', 6: 'Traje 6', 7: 'Traje 7', 8: 'Traje 8', 9: 'Traje 9' };
const id = () => Math.random().toString(36).slice(2, 9);

/** Abre el editor en el diálogo `dlg`. `alGuardar(p)` se llama cada vez que algo cambia (para el live). */
export async function editorPNG(dlg, { alGuardar } = {}) {
  if (!document.getElementById('pe-css')) { const s = document.createElement('style'); s.id = 'pe-css'; s.textContent = CSS; document.head.appendChild(s); }
  dlg.innerHTML = `<div class="pe">
    <div class="pe-fijo"><h3 style="margin:0 0 8px;padding-top:18px">PNGTuber</h3>
    <div class="pe-vista"><canvas width="360" height="480" aria-label="Vista previa: toca una parte para elegirla y arrástrala para moverla"></canvas></div>
    <div class="pe-medidor" title="Tu voz (barra) y desde dónde abre la boca (raya)"><i></i><b></b></div>
    <div class="chips"><button class="pe-hablar">Hablar</button><button class="pe-mic" aria-pressed="false">Mic</button><span class="nota pe-traje" style="margin:0;align-self:center">Traje 1 · teclas 1–9</span></div></div>
    <h4>Base</h4><div class="pe-base"></div>
    <h4>Partes</h4><div class="pe-partes"></div><div class="chips"><button class="pe-agregar">Agregar</button></div>
    <h4>Efectos</h4><div class="pe-efectos"></div><div class="chips pe-nuevos">${Object.entries(EFECTOS).map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div>
    <h4>Ajustes</h4>
    <label class="rango">Sensibilidad <input type="range" class="pe-sensib" min="0" max="100"></label>
    <label class="rango">Rebote <input type="range" class="pe-rebote" min="0" max="100"></label>
    <div class="chips" style="margin-top:12px"><button class="pe-exportar">Exportar</button><button class="pe-importar">Importar</button><button class="pe-fabrica">De fábrica</button></div>
    <button class="boton pe-listo" style="min-height:48px;font-size:17px;margin-top:14px">Listo</button>
    <input type="file" class="pe-archivo" accept="image/*" hidden><input type="file" class="pe-archivos" accept="image/*" multiple hidden><input type="file" class="pe-paquete" accept=".porrapng,.json,application/json" hidden>
  </div>`;
  const $ = (s) => dlg.querySelector(s);
  let p = (await leerPaquete()) || paqueteCasa(); p.partes ||= []; p.efectos ||= []; p.base ||= {};
  const pt = new PNGTuber({ ancho: 360, alto: 480 }); await pt.cargar(p); pt.fuente(); dlg._pt = pt;
  /* la vista previa ES el lienzo del PNGTuber (si no, se pinta en uno que no está en pantalla) */
  { const v = dlg.querySelector('.pe-vista canvas'); pt.lienzo.setAttribute('aria-label', v.getAttribute('aria-label')); v.replaceWith(pt.lienzo); }
  const vigiaMic = { estado: { db: -90 } }; pt.seguir(vigiaMic);
  let elegido = null, espera = null, mic = null;
  const guardar = () => { clearTimeout(espera); espera = setTimeout(async () => { await guardarPaquete(p).catch(() => {}); alGuardar?.(p); }, 250); };
  const elegir = (o) => { elegido = o; pt.elegido = o; for (const f of dlg.querySelectorAll('.pe-fila')) f.setAttribute('aria-current', String(f.dataset.id === o?.id)); };

  /* ── las 4 imágenes base: se arman una vez; cambiar una sólo cambia su miniatura ── */
  const base = $('.pe-base');
  base.innerHTML = Object.entries(ESTADOS).map(([k, n]) => `<div><button class="t" data-e="${k}"><img alt=""><span>${n}</span></button>${k === 'callado' ? '' : `<button class="x" data-q="${k}" aria-label="Quitar ${n}">×</button>`}</div>`).join('');
  const pintaBase = async () => { for (const [k] of Object.entries(ESTADOS)) { const im = base.querySelector(`[data-e=${k}] img`), u = await urlDe(p.base[k]); if (u) { im.src = u; im.hidden = false; } else { im.removeAttribute('src'); im.hidden = true; } const x = base.querySelector(`[data-q=${k}]`); if (x) x.hidden = !p.base[k]; } };
  let estadoPedido = null;
  base.onclick = async (ev) => {
    const q = ev.target.closest('[data-q]'); if (q) { delete p.base[q.dataset.q]; guardar(); pintaBase(); return; }
    const t = ev.target.closest('[data-e]'); if (!t) return; estadoPedido = t.dataset.e; $('.pe-archivo').click();
  };
  $('.pe-archivo').onchange = async (ev) => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f || !estadoPedido) return;
    const ref = await guardarImagen(f), im = await pt.imagen(ref); if (!im) return;
    /* la primera imagen manda el tamaño del cuadro; las demás se encima igual */
    if (estadoPedido === 'callado' && (im.naturalWidth !== p.ancho || im.naturalHeight !== p.alto)) { p.ancho = im.naturalWidth; p.alto = im.naturalHeight; }
    p.base[estadoPedido] = ref; guardar(); pintaBase();
  };

  /* ── partes y efectos: una fila por cada uno ── */
  const filaParte = (x) => `<div class="pe-fila" data-id="${x.id}" data-tipo="parte"><img class="mini" alt="" data-ref="${x.img}"><div class="pe-ctl">
      <select data-k="anim" aria-label="Animación">${opciones(ANIMS, x.anim || 'nada')}</select><select data-k="cuando" aria-label="Cuándo se ve">${opciones(CUANDO, x.cuando || 'siempre')}</select><select data-k="traje" aria-label="Traje">${opciones(TRAJES, x.traje || 0)}</select>
      <label>Tamaño <input type="range" data-k="escala" min="5" max="300" value="${Math.round((x.escala ?? 1) * 100)}"></label><label>Fuerza <input type="range" data-k="fuerza" min="0" max="100" value="${Math.round((x.fuerza ?? .5) * 100)}"></label>
      <button data-a="capa" aria-pressed="${x.delante !== false}">Delante</button><button data-a="quitar">Quitar</button></div></div>`;
  const filaEfecto = (x) => `<div class="pe-fila" data-id="${x.id}" data-tipo="efecto"><span class="mini">${EFECTOS[x.tipo] || x.tipo}</span><div class="pe-ctl">
      <select data-k="cuando" aria-label="Cuándo se ve">${opciones(CUANDO, x.cuando || 'siempre')}</select><select data-k="traje" aria-label="Traje">${opciones(TRAJES, x.traje || 0)}</select>
      <label>Fuerza <input type="range" data-k="fuerza" min="0" max="100" value="${Math.round((x.fuerza ?? .5) * 100)}"></label><button data-a="quitar">Quitar</button></div></div>`;
  const pintaListas = async () => {
    $('.pe-partes').innerHTML = p.partes.map(filaParte).join('') || '<p class="nota" style="margin:0">Pelo, orejas, lentes… lo que se mueva aparte.</p>';
    $('.pe-efectos').innerHTML = p.efectos.map(filaEfecto).join('') || '<p class="nota" style="margin:0">Sin efectos.</p>';
    for (const im of dlg.querySelectorAll('.pe-partes img[data-ref]')) urlDe(im.dataset.ref).then((u) => { if (u) im.src = u; });
    elegir(elegido && [...p.partes, ...p.efectos].includes(elegido) ? elegido : null);
  };
  const objDe = (fila) => (fila.dataset.tipo === 'parte' ? p.partes : p.efectos).find((o) => o.id === fila.dataset.id);
  const listas = [$('.pe-partes'), $('.pe-efectos')];
  for (const l of listas) {
    l.addEventListener('input', (ev) => { const k = ev.target.dataset.k, fila = ev.target.closest('.pe-fila'); if (!k || !fila) return; const o = objDe(fila); if (!o) return;
      o[k] = k === 'escala' || k === 'fuerza' ? Number(ev.target.value) / 100 : k === 'traje' ? Number(ev.target.value) : ev.target.value;
      if (k === 'anim' && o.anim === 'pelo' && o.py == null) o.py = 0; guardar(); });
    l.addEventListener('click', (ev) => { const fila = ev.target.closest('.pe-fila'); if (!fila) return; const o = objDe(fila); if (!o) return;
      const a = ev.target.closest('[data-a]')?.dataset.a;
      if (a === 'quitar') { const lista = fila.dataset.tipo === 'parte' ? p.partes : p.efectos; lista.splice(lista.indexOf(o), 1); if (elegido === o) elegido = null; guardar(); pintaListas(); return; }
      if (a === 'capa') { o.delante = o.delante === false; ev.target.closest('button').setAttribute('aria-pressed', String(o.delante)); guardar(); }
      elegir(o); });
  }
  $('.pe-agregar').onclick = () => $('.pe-archivos').click();
  $('.pe-archivos').onchange = async (ev) => {
    const fs = [...ev.target.files]; ev.target.value = ''; let ultima = null;
    for (const f of fs) { const ref = await guardarImagen(f), im = await pt.imagen(ref); if (!im) continue;
      ultima = { id: id(), nombre: f.name.replace(/\.[^.]+$/, '').slice(0, 30), img: ref, x: .5, y: .35, escala: Math.min(1, (.35 * (p.ancho || 720)) / im.naturalWidth), delante: true, cuando: 'siempre', anim: 'flota', fuerza: .5, traje: 0 };
      p.partes.push(ultima); }
    if (ultima) { elegido = ultima; guardar(); pintaListas(); }
  };
  $('.pe-nuevos').onclick = (ev) => { const t = ev.target.closest('[data-t]')?.dataset.t; if (!t) return;
    const o = { id: id(), tipo: t, x: .5, y: t === 'fuego' ? .55 : .3, fuerza: .5, cuando: t === 'fuego' ? 'hablando' : 'siempre', traje: 0 };
    p.efectos.push(o); elegido = o; guardar(); pintaListas(); };

  /* ── ajustes ── */
  const sensib = $('.pe-sensib'), rebote = $('.pe-rebote');
  const pintaAjustes = () => { sensib.value = Math.round((p.sensib ?? .55) * 100); rebote.value = Math.round((p.rebote ?? .55) * 100); };
  sensib.oninput = () => { p.sensib = Number(sensib.value) / 100; guardar(); };
  rebote.oninput = () => { p.rebote = Number(rebote.value) / 100; guardar(); };

  /* ── la vista previa: tocar elige, arrastrar mueve ── */
  const cv = $('.pe-vista canvas'); let arrastre = null;
  const enLienzo = (ev) => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', (ev) => { const [x, y] = enLienzo(ev), o = pt.queHay(x, y) || elegido; if (!o) return;
    elegir(o); const [u, v] = pt.aCuadro(x, y); arrastre = { o, u, v, x0: o.x ?? .5, y0: o.y ?? .5 }; try { cv.setPointerCapture(ev.pointerId); } catch {} });
  cv.addEventListener('pointermove', (ev) => { if (!arrastre) return; const [u, v] = pt.aCuadro(...enLienzo(ev)); arrastre.o.x = Math.round((arrastre.x0 + u - arrastre.u) * 1000) / 1000; arrastre.o.y = Math.round((arrastre.y0 + v - arrastre.v) * 1000) / 1000; });
  const soltar = () => { if (arrastre) { arrastre = null; guardar(); } };
  cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);

  /* ── probar: «Hablar» mientras se aprieta, o el micrófono de verdad ── */
  const hablar = $('.pe-hablar');
  hablar.addEventListener('pointerdown', () => { pt.dbForzado = -5; }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) hablar.addEventListener(e, () => { pt.dbForzado = null; });
  const pararMic = () => { mic?.s.getTracks().forEach((t) => t.stop()); mic?.ac.close().catch(() => {}); clearInterval(mic?.reloj); mic = null; vigiaMic.estado.db = -90; $('.pe-mic').setAttribute('aria-pressed', 'false'); };
  $('.pe-mic').onclick = async () => {
    if (mic) { pararMic(); return; }
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }), ac = new AudioContext(), an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(s).connect(an);
      const d = new Float32Array(an.fftSize); mic = { s, ac, reloj: setInterval(() => { an.getFloatTimeDomainData(d); let q = 0; for (const v of d) q += v * v; vigiaMic.estado.db = 10 * Math.log10(q / d.length + 1e-10); }, 50) };
      $('.pe-mic').setAttribute('aria-pressed', 'true');
    } catch { $('.pe-mic').textContent = 'Sin mic'; }
  };
  /* el medidor: la barra es tu voz y la raya es desde dónde abre la boca */
  const barra = $('.pe-medidor i'), raya = $('.pe-medidor b'); let ultimo = '';
  const medir = () => { if (!dlg.open) return; const db = pt.dbForzado ?? vigiaMic.estado.db, umbral = -20 - (p.sensib ?? .55) * 42, a = (x) => Math.max(0, Math.min(100, (x + 90) / 90 * 100)).toFixed(0);
    const nuevo = a(db) + '|' + a(umbral); if (nuevo !== ultimo) { ultimo = nuevo; barra.style.width = a(db) + '%'; raya.style.left = a(umbral) + '%'; } requestAnimationFrame(medir); };

  /* ── trajes con las teclas 1–9 ── */
  const CARAS = { 1: 'Normal', 2: 'Feliz', 3: 'Enojada', 4: 'Triste', 5: 'Sorprendida' };
  const traje = (n) => { pt.ponerTraje(n); p.traje = n; $('.pe-traje').textContent = (p.caras ? (CARAS[n] || `Traje ${n}`) : `Traje ${n}`) + ' · teclas 1–9'; guardar(); };
  const teclas = (ev) => { if (/^[1-9]$/.test(ev.key) && !/input|select|textarea/i.test(ev.target.tagName)) traje(Number(ev.key)); };
  dlg.addEventListener('keydown', teclas);

  /* ── exportar, importar y de fábrica ── */
  $('.pe-exportar').onclick = async () => { const txt = await exportarPaquete(p), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = `pngtuber-${(p.nombre || 'mio').replace(/[^\w-]+/g, '-')}.porrapng`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  $('.pe-importar').onclick = () => $('.pe-paquete').click();
  $('.pe-paquete').onchange = async (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    try { p = await importarPaquete(await f.text()); await pt.cargar(p); elegido = null; await guardarPaquete(p); alGuardar?.(p); await pintaTodo(); } catch (e) { $('.pe-traje').textContent = e.message || 'No se pudo leer'; } };
  $('.pe-fabrica').onclick = async () => { await borrarPaquete(); p = paqueteCasa(); await pt.cargar(p); elegido = null; alGuardar?.(p); await pintaTodo(); };
  const pintaTodo = async () => { await pintaBase(); await pintaListas(); pintaAjustes(); traje(p.traje || 1); };

  const cerrar = async () => { clearTimeout(espera); await guardarPaquete(p).catch(() => {}); alGuardar?.(p); pararMic(); pt.parar(); dlg.removeEventListener('keydown', teclas); };
  $('.pe-listo').onclick = () => dlg.close();
  dlg.addEventListener('close', cerrar, { once: true });
  await pintaTodo(); dlg.showModal(); medir();
  return { pt, get p() { return p; } };
}
