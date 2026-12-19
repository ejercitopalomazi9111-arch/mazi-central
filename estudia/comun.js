/* Estudia · lo que comparten las dos guías: niveles, mapa, puntos, examen, pasos, videos, código y confeti.
   Todo se crea UNA vez al cargar; después sólo se cambian clases y textos (cero parpadeo). */
(() => {
  const GUIA = document.body.dataset.guia || 'guia';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const leer = (k, d) => { try { const v = localStorage.getItem(`estudia-${GUIA}-${k}`); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(`estudia-${GUIA}-${k}`, JSON.stringify(v)); } catch (e) {} };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ico = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(window.ICONOS || {})[n] || ''}</svg>`;
  const ponerIconos = (r = document) => $$('i[data-i]', r).forEach(i => { i.outerHTML = ico(i.dataset.i, i.className); });

  /* ── puntos (XP) y rangos ── */
  let ganado = leer('ganado', {});
  const RANGOS = [[0, 'Novato'], [150, 'Aprendiz'], [400, 'Hábil'], [800, 'Pro'], [1300, 'Leyenda']];
  const xp = () => Object.values(ganado).reduce((s, v) => s + v, 0);
  const rango = () => { let r = RANGOS[0][1]; for (const [m, n] of RANGOS) if (xp() >= m) r = n; return r; };
  function pintarXP() {
    const t = String(xp());
    const el = $('#xp'); if (el && el.textContent !== t) el.textContent = t;
    const r = $('#rango'); if (r && r.textContent !== rango()) r.textContent = rango();
  }
  function sumar(clave, puntos, desde) {
    if (ganado[clave]) return false;
    ganado[clave] = puntos; guardar('ganado', ganado); pintarXP();
    if (desde) burbuja('+' + puntos, desde);
    const p = $('.pill.xp'); if (p && !quieto) p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    return true;
  }
  function burbuja(txt, el) {
    const r = el.getBoundingClientRect(); const b = document.createElement('div');
    b.className = 'mas'; b.textContent = txt;
    b.style.left = Math.max(8, Math.min(innerWidth - 70, r.left + r.width / 2 - 24)) + 'px'; b.style.top = (r.top - 8) + 'px';
    document.body.append(b);
    const a = b.animate([{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-18px) scale(1.1)', opacity: 1, offset: .25 }, { transform: 'translateY(-60px) scale(1)', opacity: 0 }], { duration: quieto ? 10 : 900, easing: 'ease-out' });
    a.onfinish = () => b.remove();
  }
  function fiesta() {
    if (quieto) return;
    const capa = document.createElement('div'); capa.className = 'fiesta'; document.body.append(capa);
    const col = ['#1593E6', '#FFC93C', '#2EBD6B', '#FF7A3D', '#14213D', '#36ABF5'];
    for (let k = 0; k < 70; k++) {
      const i = document.createElement('i'); i.style.background = col[k % col.length];
      i.style.left = (innerWidth / 2) + 'px'; i.style.top = (innerHeight * .35) + 'px';
      if (k % 3 === 0) i.style.borderRadius = '50%';
      capa.append(i);
      const ang = Math.random() * Math.PI * 2, v = 160 + Math.random() * 260;
      const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v - 140;
      i.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${dx * 1.2}px,${dy + 420}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' });
    }
    setTimeout(() => capa.remove(), 2400);
  }

  /* ── niveles y mapa ── */
  const niveles = $$('section.nivel');
  let hechos = leer('hechos', {});
  let actual = Math.max(0, niveles.findIndex(n => n.id === (location.hash.slice(1) || leer('actual', ''))));
  const paradas = [];
  function armarMapa() {
    const camino = $('#camino'); if (!camino) return;
    niveles.forEach((n, k) => {
      const b = document.createElement('button'); b.className = 'parada'; b.type = 'button';
      b.innerHTML = `<span class="bola">${ico(n.dataset.ico || 'star')}<b>${k}</b></span><span class="txt"><strong></strong><small></small></span>`;
      b.querySelector('strong').textContent = n.dataset.titulo;
      b.querySelector('small').textContent = n.dataset.sub || '';
      b.setAttribute('aria-label', `Nivel ${k}: ${n.dataset.titulo}`);
      b.onclick = () => ir(k, true);
      camino.append(b); paradas.push(b);
    });
  }
  function armarNivel(n, k) {
    const cab = document.createElement('div'); cab.className = 'cabeza';
    cab.innerHTML = `<span class="ico">${ico(n.dataset.ico || 'star')}</span><div><small>Nivel ${k} de ${niveles.length - 1}</small><h2></h2></div>`;
    cab.querySelector('h2').textContent = n.dataset.titulo;
    n.prepend(cab);
    if (n.dataset.color) { const c = cab.querySelector('.ico'); c.style.background = n.dataset.color; c.style.boxShadow = `0 5px 0 ${n.dataset.color2 || 'rgba(0,0,0,.25)'}`; }
    const sig = document.createElement('div'); sig.className = 'siguiente';
    if (k < niveles.length - 1) {
      sig.innerHTML = `<button class="btn verde" type="button">Siguiente nivel ${ico('arrow-right')}</button>`;
      sig.firstChild.onclick = () => { terminar(k, sig.firstChild); ir(k + 1, true); };
    } else {
      sig.innerHTML = `<button class="btn amarillo" type="button">${ico('trophy')} Terminé la guía</button>`;
      sig.firstChild.onclick = () => { terminar(k, sig.firstChild); fiesta(); };
    }
    n.append(sig);
  }
  function terminar(k, desde) {
    if (hechos[niveles[k].id]) return;
    hechos[niveles[k].id] = 1; guardar('hechos', hechos);
    sumar('nivel-' + niveles[k].id, 50, desde); pintarMapa();
  }
  function pintarMapa() {
    paradas.forEach((b, k) => {
      b.classList.toggle('hecho', !!hechos[niveles[k].id]);
      b.classList.toggle('actual', k === actual);
      b.setAttribute('aria-current', k === actual ? 'step' : 'false');
    });
    const total = niveles.length, h = niveles.filter(n => hechos[n.id]).length;
    const av = $('#avance'); if (av) av.style.width = (h / total * 100) + '%';
  }
  function ir(k, desplazar) {
    actual = Math.max(0, Math.min(niveles.length - 1, k));
    niveles.forEach((n, j) => { n.hidden = j !== actual; });
    guardar('actual', niveles[actual].id);
    pintarMapa();
    if (desplazar) niveles[actual].scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
    document.dispatchEvent(new CustomEvent('nivel', { detail: niveles[actual].id }));
  }

  /* ── examen rápido ── */
  function armarExamen(q) {
    const preg = $$('.p', q);
    const letras = 'ABCDEF';
    const res = document.createElement('div'); res.className = 'resultado'; res.hidden = true;
    res.innerHTML = `${ico('party-popper')}<span>¡Perfecto! Pasaste el examen de este nivel.</span>`;
    let bienes = leer('examen-' + q.id, {});
    preg.forEach((p, k) => {
      const ops = $$(':scope > button', p);
      const bien = +p.dataset.bien;
      ops.forEach((o, j) => { o.type = 'button'; o.insertAdjacentHTML('afterbegin', `<span class="letra">${letras[j]}</span>`); });
      const porque = document.createElement('div'); porque.className = 'porque'; porque.hidden = true; p.append(porque);
      let fallo = false;
      const marcar = (j, o) => {
        ops.forEach(x => x.classList.remove('mal'));
        if (j === bien) {
          o.classList.add('bien');
          porque.className = 'porque si'; porque.innerHTML = ico('check') + '<span></span>';
          porque.lastChild.textContent = p.dataset.porque || '¡Eso!';
          porque.hidden = false;
          if (!bienes[k]) { bienes[k] = 1; guardar('examen-' + q.id, bienes); if (!fallo) sumar(`q-${q.id}-${k}`, 10, o); }
          revisar();
        } else {
          fallo = true; o.classList.add('mal');
          porque.className = 'porque no'; porque.innerHTML = ico('x') + '<span></span>';
          porque.lastChild.textContent = p.dataset.mal || 'Nop. Lee otra vez la tarjeta de arriba y vuelve a intentar.';
          porque.hidden = false;
        }
      };
      ops.forEach((o, j) => { o.onclick = () => marcar(j, o); });
      if (bienes[k]) { ops[bien].classList.add('bien'); porque.className = 'porque si'; porque.innerHTML = ico('check') + '<span></span>'; porque.lastChild.textContent = p.dataset.porque || '¡Eso!'; porque.hidden = false; }
    });
    q.append(res);
    function revisar() {
      const ok = preg.every((p, k) => bienes[k]);
      if (ok && res.hidden) { res.hidden = false; const n = q.closest('.nivel'); const k = niveles.indexOf(n); if (k >= 0) { terminar(k, res); fiesta(); } }
    }
    if (preg.every((p, k) => bienes[k])) res.hidden = false;
  }

  /* ── pasos que se palomean ── */
  function armarPasos(ol, k0) {
    const id = ol.id || ('pasos' + k0);
    let est = leer('pasos-' + id, {});
    $$(':scope > li', ol).forEach((li, k) => {
      li.tabIndex = 0; li.setAttribute('role', 'checkbox');
      const pinta = () => { li.classList.toggle('listo', !!est[k]); li.setAttribute('aria-checked', est[k] ? 'true' : 'false'); };
      const cambia = (e) => {
        if (e.target.closest('.cod, .copiar, a, input, button')) return;
        est[k] = est[k] ? 0 : 1; guardar('pasos-' + id, est); pinta();
        if (est[k]) sumar(`paso-${id}-${k}`, 5, li);
      };
      li.addEventListener('click', cambia);
      li.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cambia(e); } });
      pinta();
    });
  }

  /* ── videos: la portada primero, el reproductor sólo al tocar ── */
  function armarVideo(v) {
    const id = v.dataset.id;
    v.innerHTML = `<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg"><button type="button"><span class="play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg></span><strong></strong><small></small></button>`;
    v.querySelector('strong').textContent = v.dataset.titulo || 'Ver video';
    v.querySelector('small').textContent = [v.dataset.canal, v.dataset.dur].filter(Boolean).join(' · ');
    v.querySelector('button').setAttribute('aria-label', 'Ver el video: ' + (v.dataset.titulo || ''));
    v.querySelector('button').onclick = () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
      f.title = v.dataset.titulo || 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      v.replaceChildren(f);
      sumar('video-' + id, 15, v);
    };
  }

  /* ── código: colores sencillos y botón de copiar ── */
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function colorIOS(t) {
    return t.split('\n').map(l => {
      if (/^\s*!/.test(l)) return `<span class="cm">${esc(l)}</span>`;
      const m = l.match(/^([\w.-]+(?:\([\w-]+\))?[#>])(.*)$/);
      if (m) return `<span class="pr">${esc(m[1])}</span>${esc(m[2])}`;
      return esc(l);
    }).join('\n');
  }
  const KW = /\b(def|return|if|elif|else|for|while|in|and|or|not|True|False|None|import|from|as|try|except|finally|break|continue|pass|class|lambda|with|range|print|input|len|int|float|str|bool|list|dict|type)\b/g;
  function colorPy(t) {
    return t.split('\n').map(l => {
      let s = esc(l), com = '';
      const h = s.search(/#(?=(?:[^"']|"[^"]*"|'[^']*')*$)/);
      if (h >= 0) { com = `<span class="cm">${s.slice(h)}</span>`; s = s.slice(0, h); }
      s = s.replace(/("[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g, w => {
        if (/^["']/.test(w)) return `<span class="st">${w}</span>`;
        if (/^\d/.test(w)) return `<span class="nu">${w}</span>`;
        KW.lastIndex = 0; if (KW.test(w)) return `<span class="kw">${w}</span>`;
        return w;
      });
      return s + com;
    }).join('\n');
  }
  function armarCodigo(pre) {
    const txt = pre.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    pre.dataset.txt = txt;
    pre.innerHTML = pre.dataset.lang === 'py' ? colorPy(txt) : pre.dataset.lang === 'ios' ? colorIOS(txt) : esc(txt);
    const caja = document.createElement('div'); caja.className = 'cod-caja';
    pre.replaceWith(caja); caja.append(pre);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'copiar'; b.innerHTML = ico('copy') + '<span>Copiar</span>';
    b.onclick = async () => {
      let t = txt;
      if (pre.dataset.lang === 'ios') t = txt.split('\n').filter(l => !/^\s*!/.test(l) && !/\[yes\/no\]/.test(l)).map(l => l.replace(/^[\w.-]+(?:\([\w-]+\))?[#>]\s?/, '')).join('\n');
      try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch (_) {} a.remove(); }
      b.lastChild.textContent = '¡Copiado!'; setTimeout(() => { b.lastChild.textContent = 'Copiar'; }, 1400);
    };
    caja.append(b);
  }

  /* ── arranque ── */
  function arrancar() {
    ponerIconos();
    $$('pre.cod').forEach(armarCodigo);
    $$('.video[data-id]').forEach(armarVideo);
    $$('ol.pasos').forEach(armarPasos);
    niveles.forEach(armarNivel);
    $$('div.examen[id]').forEach(armarExamen);
    armarMapa(); pintarXP();
    if (niveles.length) ir(actual, false);
    const reset = $('#borrar');
    if (reset) {
      let seguro = false;
      reset.onclick = () => {
        if (!seguro) { seguro = true; reset.lastChild.textContent = 'Toca otra vez para borrar'; setTimeout(() => { seguro = false; reset.lastChild.textContent = 'Empezar de cero'; }, 3000); return; }
        try { Object.keys(localStorage).filter(k => k.startsWith(`estudia-${GUIA}-`)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
        location.hash = ''; location.reload();
      };
    }
  }
  window.E = { $, $$, ico, ponerIconos, sumar, fiesta, burbuja, leer, guardar, ir, colorPy, colorIOS, esc, quieto, arrancar };
})();
