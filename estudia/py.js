/* Estudia · Python: el editor que corre de verdad, el «paso a paso» que enseña cada variable y los retos que se revisan solos.
   Python vive en py-trabajador.js (aparte), así un ciclo infinito no congela la página. */
(() => {
  const { $, $$, ico, sumar, fiesta, leer, guardar, colorPy, esc } = window.E;
  const TOPE = 6000;

  /* ══════════ el trabajador de Python ══════════ */
  let w = null, listoP = null, sig = 1;
  const pedidos = new Map();
  const avisos = new Set();
  let estado = 'dormido';
  function ponerEstado(e) { estado = e; avisos.forEach(f => f(e)); const p = $('#py-estado'); if (p) { p.dataset.e = e; p.lastChild.textContent = { dormido: 'Python dormido', despierta: 'Despertando…', listo: 'Python listo', fallo: 'Sin Python' }[e]; } }
  function prender() {
    try { w = new Worker('py-trabajador.js'); }
    catch (e) { w = null; ponerEstado('fallo'); listoP = Promise.reject(e); listoP.catch(() => {}); return; }
    ponerEstado('despierta');
    listoP = new Promise((res, rej) => {
      w.onmessage = (e) => {
        const d = e.data;
        if (d.listo) { ponerEstado('listo'); res(); return; }
        if (d.fallo) { ponerEstado('fallo'); rej(new Error(d.fallo)); return; }
        const p = pedidos.get(d.id); if (p) { pedidos.delete(d.id); clearTimeout(p.t); p.res(d); }
      };
      w.onerror = (ev) => { ponerEstado('fallo'); rej(new Error(ev.message || 'No se pudo cargar Python')); };
    });
    listoP.catch(() => {});
  }
  async function pedir(msg) {
    if (!w) prender();
    if (!w) return { roto: 'Este navegador no dejó prender Python. Ábrelo desde la dirección de internet (no como archivo).' };
    try { await listoP; } catch (e) { w = null; return { roto: 'No se pudo cargar Python. Revisa tu internet y vuelve a intentar (la primera vez baja unos 10 MB).' }; }
    return new Promise(res => {
      const id = sig++;
      const t = setTimeout(() => { pedidos.delete(id); try { w.terminate(); } catch (e) {} w = null; ponerEstado('dormido'); res({ tiempo: true }); }, TOPE);
      pedidos.set(id, { res, t });
      w.postMessage({ id, ...msg });
    });
  }

  /* ══════════ el editor ══════════ */
  const COLOR = { int: '#1593E6', float: '#0E9F9A', str: '#1E8B4D', bool: '#D6531A', list: '#7C5CFF', dict: '#9A5B13', tuple: '#7C5CFF', NoneType: '#55617A', 'función': '#14213D' };
  function editor(el, k) {
    const id = el.id || ('py' + k);
    const original = ($('script.codigo', el)?.textContent || '').replace(/^\n/, '').replace(/\s+$/, '');
    const prueba = ($('script.prueba', el)?.textContent || '').replace(/^\n/, '');
    const entradas0 = (el.dataset.entradas || '').split('|').join('\n');
    const pide = /\binput\s*\(/.test(original) || el.dataset.entradas !== undefined;
    const esReto = !!prueba;
    el.innerHTML = `<div class="py-cab"><span class="py-tag">${ico('code-xml')} ${esReto ? 'Reto' : 'Pruébalo'}</span>${esReto ? `<span class="py-xp">+30</span>` : ''}</div>
      ${el.dataset.tarea ? '<p class="py-tarea"></p>' : ''}
      <div class="py-ed"><pre class="py-num" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Código de Python"></textarea></div>
      <div class="py-teclas">${[['    ', 'Sangría'], [':', ':'], ['()', '( )'], ['""', '" "'], ['=', '='], ['[]', '[ ]']].map(([t, n]) => `<button type="button" data-t="${esc(t)}">${n}</button>`).join('')}</div>
      <label class="campo py-ent" ${pide ? '' : 'hidden'}><span>Entradas: lo que escribiría la persona (un dato por renglón)</span><textarea rows="2" spellcheck="false" autocapitalize="off"></textarea></label>
      <div class="fila-btn"><button type="button" class="btn verde py-run">${ico('play')} Ejecutar</button>${el.dataset.paso !== undefined ? `<button type="button" class="btn amarillo py-pp">${ico('eye')} Paso a paso</button>` : ''}<button type="button" class="btn gris chico py-orig">${ico('rotate-ccw')} Original</button></div>
      <div class="py-sal" hidden><div class="py-sal-t">${ico('square-terminal')} Lo que sale en pantalla</div><pre></pre></div>
      <div class="py-err" hidden></div>
      <div class="aviso py-reto" hidden></div>
      <div class="py-paso" hidden></div>`;
    if (el.dataset.tarea) $('.py-tarea', el).textContent = el.dataset.tarea;
    const ta = $('.py-ed textarea', el), num = $('.py-num', el), ent = $('.py-ent textarea', el);
    const sal = $('.py-sal', el), err = $('.py-err', el), reto = $('.py-reto', el), run = $('.py-run', el);
    const guardado = leer('cod-' + id, null);
    ta.value = guardado ?? original; ent.value = leer('ent-' + id, entradas0);
    function medir() {
      const n = ta.value.split('\n').length;
      const t = Array.from({ length: n }, (_, i) => i + 1).join('\n');
      if (num.textContent !== t) num.textContent = t;
      ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px';
    }
    let tg = 0;
    ta.addEventListener('input', () => { medir(); clearTimeout(tg); tg = setTimeout(() => guardar('cod-' + id, ta.value), 400); });
    ent.addEventListener('input', () => guardar('ent-' + id, ent.value));
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab') { e.preventDefault(); poner('    '); }
      if (e.key === 'Enter') {
        const a = ta.selectionStart, ini = ta.value.lastIndexOf('\n', a - 1) + 1, linea = ta.value.slice(ini, a);
        let s = linea.match(/^\s*/)[0]; if (/:\s*$/.test(linea)) s += '    ';
        e.preventDefault(); poner('\n' + s);
      }
    });
    function poner(t) {
      const a = ta.selectionStart, b = ta.selectionEnd;
      ta.setRangeText(t, a, b, 'end');
      if (t === '()' || t === '""' || t === '[]') ta.selectionStart = ta.selectionEnd = a + 1;
      ta.dispatchEvent(new Event('input')); ta.focus({ preventScroll: true });
    }
    $$('.py-teclas button', el).forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => poner(b.dataset.t); });
    $('.py-orig', el).onclick = () => { ta.value = original; ent.value = entradas0; guardar('cod-' + id, null); guardar('ent-' + id, entradas0); medir(); sal.hidden = err.hidden = reto.hidden = true; $('.py-paso', el).hidden = true; };
    const cargando = (si) => { run.disabled = si; run.classList.toggle('cargando', si); run.lastChild.textContent = si ? (estado === 'listo' ? ' Corriendo…' : ' Despertando a Python…') : ' Ejecutar'; };
    function pintarError(e) {
      err.hidden = false;
      err.innerHTML = `<div class="py-err-t">${ico('triangle-alert')}<b></b></div><code></code><p></p>`;
      err.querySelector('b').textContent = e.linea ? `Error en el renglón ${e.linea}` : 'Error';
      err.querySelector('code').textContent = e.ingles;
      err.querySelector('p').textContent = 'En cristiano: ' + e.espanol;
    }
    run.onclick = async () => {
      cargando(true); err.hidden = true; reto.hidden = true;
      const r = await pedir({ tipo: 'correr', codigo: ta.value, entradas: ent.value.split('\n').filter((x, i, a) => x !== '' || i < a.length - 1), prueba });
      cargando(false);
      sal.hidden = false; const pre = $('pre', sal);
      if (r.tiempo) { pre.textContent = ''; pintarError({ linea: null, ingles: 'Tiempo agotado (6 segundos)', espanol: 'Tu programa no terminó. Casi siempre es un ciclo infinito: un while cuya condición nunca se vuelve falsa (¿se te olvidó cambiar la variable dentro?).' }); return; }
      if (r.roto) { pre.textContent = ''; pintarError({ linea: null, ingles: r.roto, espanol: 'No se pudo correr. Revisa tu internet y vuelve a tocar Ejecutar.' }); return; }
      pre.textContent = r.salida || (r.error ? '' : '(Tu programa corrió, pero no imprimió nada. ¿Te faltó un print()?)');
      pre.classList.toggle('vacia', !r.salida);
      if (r.error) pintarError(r.error);
      else sumar('corre-' + id, 5, run);
      if (r.prueba) {
        reto.hidden = false; reto.className = 'aviso py-reto ' + (r.prueba.ok ? 'si' : 'no');
        reto.innerHTML = ico(r.prueba.ok ? 'party-popper' : 'x') + '<span></span>';
        reto.lastChild.textContent = r.prueba.ok ? '¡Reto cumplido! Se probó con varios datos y salió bien.' : 'Todavía no: ' + r.prueba.msg;
        if (r.prueba.ok && sumar('reto-' + id, 30, reto)) fiesta();
      }
    };
    const pp = $('.py-pp', el);
    if (pp) pp.onclick = async () => {
      pp.disabled = true; const t0 = pp.lastChild.textContent; pp.lastChild.textContent = ' Preparando…';
      const r = await pedir({ tipo: 'rastrear', codigo: ta.value, entradas: ent.value.split('\n') });
      pp.disabled = false; pp.lastChild.textContent = t0;
      if (r.tiempo || r.roto) { pintarError({ linea: null, ingles: r.tiempo ? 'Tiempo agotado' : r.roto, espanol: 'No se pudo seguir paso a paso.' }); return; }
      pasoAPaso($('.py-paso', el), ta.value, r);
      sumar('paso-' + id, 10, pp);
    };
    medir();
    let ancho = 0; new ResizeObserver(([e]) => { const w2 = Math.round(e.contentRect.width); if (w2 !== ancho) { ancho = w2; medir(); } }).observe(el);
  }

  /* ══════════ el paso a paso (se arma una vez y luego sólo cambia lo que cambia) ══════════ */
  function pasoAPaso(caja, codigo, r) {
    const pasos = r.pasos; let k = 0, auto = null;
    caja.hidden = false;
    caja.innerHTML = `<div class="pp-cab"><b>${ico('eye')} Paso a paso</b><span class="pp-n"></span></div>
      <div class="pp-cod"></div>
      <div class="pp-que"></div>
      <div class="pp-vars"><div class="pp-t">Las cajitas (variables)</div><div class="pp-g"></div><div class="pp-fn" hidden><div class="pp-t pp-tf"></div><div class="pp-l"></div></div></div>
      <div class="pp-out"><div class="pp-t">En pantalla</div><pre></pre></div>
      <input type="range" class="pp-r" min="0" max="${pasos.length - 1}" value="0" aria-label="Paso">
      <div class="pp-ctl"><button type="button" class="btn gris chico pp-ini" aria-label="Al inicio">${ico('skip-back')}</button><button type="button" class="btn gris chico pp-ant" aria-label="Paso anterior">${ico('step-back')}</button><button type="button" class="btn chico pp-auto">${ico('play')}<span> Solo</span></button><button type="button" class="btn verde chico pp-sig" aria-label="Siguiente paso">${ico('step-forward')}<span> Siguiente</span></button></div>`;
    const lineas = codigo.split('\n');
    const cod = $('.pp-cod', caja);
    const filas = lineas.map((l, i) => { const d = document.createElement('div'); d.className = 'pp-li'; d.innerHTML = `<span class="pp-ln">${i + 1}</span><span class="pp-tx"></span>`; d.lastChild.innerHTML = colorPy(l) || ' '; cod.append(d); return d; });
    const cajas = new Map();
    function cajita(cont, nombre, [tipo, valor], previo) {
      let c = cajas.get(cont.className + nombre);
      if (!c) { c = document.createElement('div'); c.className = 'pp-caja'; c.innerHTML = '<small></small><b></b><em></em>'; c.firstChild.textContent = nombre; cont.append(c); cajas.set(cont.className + nombre, c); }
      if (c.querySelector('b').textContent !== valor) {
        c.querySelector('b').textContent = valor;
        if (previo !== undefined && !E.quieto) c.animate([{ transform: 'scale(1.12)', background: '#FFF2CC' }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      }
      c.querySelector('em').textContent = tipo; c.style.setProperty('--c', COLOR[tipo] || '#55617A');
      c.hidden = false; c.dataset.vivo = '1';
    }
    function pintar() {
      const p = pasos[k], ant = pasos[k - 1];
      $('.pp-n', caja).textContent = `Paso ${k + 1} de ${pasos.length}`;
      $('.pp-r', caja).value = k;
      filas.forEach((f, i) => { f.classList.toggle('ahora', p.l === i + 1); f.classList.toggle('ya', !!ant && ant.l === i + 1 && p.l !== i + 1); });
      const que = $('.pp-que', caja);
      que.textContent = p.ev === 'fin' ? (r.error ? `Se detuvo por un error: ${r.error.ingles}` : r.tope ? 'Se cortó en 400 pasos (era muchísimo).' : 'Terminó el programa.')
        : p.ev === 'return' ? `La función ${p.f}() termina y regresa: ${p.ret}` : `Ahora va a correr el renglón ${p.l}${p.f ? ` (dentro de ${p.f}())` : ''}.`;
      que.className = 'pp-que' + (p.ev === 'fin' ? (r.error ? ' mal' : ' fin') : '');
      const g = $('.pp-g', caja), l = $('.pp-l', caja);
      const todas = [...g.querySelectorAll('.pp-caja'), ...l.querySelectorAll('.pp-caja')];
      todas.forEach(c => c.dataset.vivo = '');
      for (const [n, v] of Object.entries(p.g)) cajita(g, n, v, ant?.g[n]);
      for (const [n, v] of Object.entries(p.loc)) cajita(l, n, v, ant?.loc?.[n]);
      todas.forEach(c => { if (!c.dataset.vivo) c.hidden = true; });
      if (!g.querySelector('.pp-caja:not([hidden])')) { if (!g.querySelector('.pp-vacio')) g.insertAdjacentHTML('afterbegin', '<span class="pp-vacio">Todavía no hay cajitas.</span>'); } else g.querySelector('.pp-vacio')?.remove();
      $('.pp-fn', caja).hidden = !p.f; if (p.f) $('.pp-tf', caja).textContent = `Dentro de ${p.f}()`;
      const o = $('.pp-out pre', caja); if (o.textContent !== p.out) o.textContent = p.out;
      const h = filas[(p.l || 1) - 1]; if (h) { const c = cod.getBoundingClientRect(), hr = h.getBoundingClientRect(); if (hr.top < c.top || hr.bottom > c.bottom) cod.scrollTop += hr.top - c.top - c.height / 2; }
    }
    const ir = (n) => { k = Math.max(0, Math.min(pasos.length - 1, n)); pintar(); };
    $('.pp-ini', caja).onclick = () => { parar(); ir(0); };
    $('.pp-ant', caja).onclick = () => { parar(); ir(k - 1); };
    $('.pp-sig', caja).onclick = () => { parar(); ir(k + 1); };
    $('.pp-r', caja).oninput = (e) => { parar(); ir(+e.target.value); };
    const ba = $('.pp-auto', caja);
    function parar() { if (auto) { clearInterval(auto); auto = null; ba.innerHTML = ico('play') + '<span> Solo</span>'; } }
    ba.onclick = () => {
      if (auto) return parar();
      if (k >= pasos.length - 1) ir(0);
      ba.innerHTML = ico('pause') + '<span> Pausa</span>';
      auto = setInterval(() => { if (k >= pasos.length - 1) parar(); else ir(k + 1); }, 900);
    };
    pintar();
    caja.scrollIntoView({ behavior: E.quieto ? 'auto' : 'smooth', block: 'nearest' });
  }

  /* ══════════ range(): ver qué números salen ══════════ */
  function verRange(el) {
    el.innerHTML = `<div class="rg-fila"><code>range(</code><input class="rg-a" inputmode="numeric" value="1" aria-label="Inicio"><code>,</code><input class="rg-b" inputmode="numeric" value="6" aria-label="Fin"><code>,</code><input class="rg-c" inputmode="numeric" value="1" aria-label="Paso"><code>)</code></div>
      <div class="rg-n"></div><p class="rg-t"></p>`;
    const [a, b, c] = ['.rg-a', '.rg-b', '.rg-c'].map(s => $(s, el)); const n = $('.rg-n', el), t = $('.rg-t', el);
    let veces = 0;
    function ver() {
      const A = parseInt(a.value, 10), B = parseInt(b.value, 10), C = parseInt(c.value, 10);
      if (![A, B, C].every(Number.isFinite) || C === 0) { n.replaceChildren(); t.textContent = C === 0 ? 'El paso no puede ser 0: nunca avanzaría.' : 'Escribe números enteros.'; return; }
      const xs = []; for (let x = A; C > 0 ? x < B : x > B; x += C) { xs.push(x); if (xs.length > 40) break; }
      n.replaceChildren(...xs.slice(0, 40).map((x, i) => { const s = document.createElement('span'); s.textContent = x; s.style.animationDelay = (i * 40) + 'ms'; return s; }));
      t.textContent = xs.length ? `Salen ${xs.length > 40 ? 'más de 40' : xs.length} números. Empieza en ${A} y se detiene ANTES de llegar a ${B}.` : `No sale ningún número: con paso ${C}, de ${A} nunca llegas hacia ${B}.`;
      if (++veces === 5) sumar('range', 10, n);
    }
    [a, b, c].forEach(x => x.oninput = ver); ver();
  }

  /* ══════════ arranque ══════════ */
  E.arrancar();
  $$('.py').forEach(editor);
  $$('.ver-range').forEach(verRange);
  // Python se despierta solo cuando la persona llega a un nivel con código, para no gastar datos de más
  const despertar = () => { if (!w) prender(); };
  if (document.querySelector('section.nivel:not([hidden]) .py')) setTimeout(despertar, 1200);
  document.addEventListener('nivel', () => { if (document.querySelector('section.nivel:not([hidden]) .py')) despertar(); });
  ponerEstado(estado);
  window.PY = { pedir };
})();
