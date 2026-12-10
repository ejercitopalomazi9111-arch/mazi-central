/* PUENTE · EL DECK (10 dic, Carlos: «que sea un Stream Deck chingón… que se vea hermoso, que lo pueda presumir si hago un
   streaming… botoncitos con profundidad del icono… que en el fondo se vea la pantalla en chiquito, el RAM, todo eso como lo
   tiene el widget… el reloj en nuestro estilo, con la estrellita girando… que se pueda deslizar donde aparecen los
   apartados»).
   · Arriba, el reloj del widget de Rainmeter: la estrella del logo gira dentro del anillo de segundos (que avanza suave,
     no a saltos) con la hora en Inter, y a un lado la pantalla de la PC EN VIVO en chiquito (tócala y entras a «Tocar»).
   · Anillos de procesador, memoria, batería y volumen (se ponen rosas arriba de 85 %, como el widget) y lo que suena.
   · Los tableros son PÁGINAS: se deslizan de lado con el dedo; la píldora de las pestañas sigue al dedo en tiempo real.
   · Las teclas son de verdad: cara con luz arriba, canto de color abajo, ícono con relieve y sombra, se hunden al tocarlas,
     sueltan una chispa y el brillo se mueve con la inclinación del teléfono.
   · Mantener una tecla: te dice qué hace y la puedes poner en Favoritos (la primera página, sólo en este teléfono).
   Gasta poco: todo lo animado corre sólo mientras el Deck está a la vista; el fondo se pinta 2 veces por segundo en 48×27. */
import { svgIcono, iconoDe, colorDe, tonos } from './iconos.js';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const R_SEG = 33, LARGO_SEG = 2 * Math.PI * R_SEG, R_ANI = 17, LARGO_ANI = 2 * Math.PI * R_ANI;

export function crearDeck(raiz, { video, mandar, avisar, guardar, leer, fijas = {}, alCambiar, alTocarPantalla, permitido = () => true }){
  /* ── el armado ── */
  raiz.classList.add('dk');
  const fondo = el('canvas', 'dk-fondo'); fondo.width = 48; fondo.height = 27;
  const cab = el('header', 'dk-cab');
  cab.innerHTML = `<div class="dk-reloj"><svg class="dk-seg" viewBox="0 0 76 76"><defs><linearGradient id="dkG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9C9FF"/><stop offset=".5" stop-color="#C77DFF"/><stop offset="1" stop-color="#7FE3FF"/></linearGradient></defs>
    <circle cx="38" cy="38" r="${R_SEG}" class="pista"/><circle cx="38" cy="38" r="${R_SEG}" class="avance" stroke-dasharray="${LARGO_SEG}" stroke-dashoffset="${LARGO_SEG}"/></svg>
    <svg class="dk-estrella" viewBox="0 0 48 48"><defs><linearGradient id="dkE" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#E2B8FF"/><stop offset="1" stop-color="#9B3CF0"/></linearGradient></defs>
    <path d="M24 3c1.2 9.6 3.8 13.8 19 21-15.2 7.2-17.8 11.4-19 21-1.2-9.6-3.8-13.8-19-21 15.2-7.2 17.8-11.4 19-21z" fill="url(#dkE)"/><path d="M24 3c1.2 9.6 3.8 13.8 19 21H24z" fill="#fff" opacity=".35"/></svg></div>
   <div class="dk-hora"><b>--:--</b><small></small></div>
   <button class="dk-mini" aria-label="Ver y tocar la pantalla de la PC"><video muted playsinline autoplay></video><i>EN VIVO</i></button>`;
  const medidores = el('div', 'dk-medidores');
  const MED = [['cpu', 'CPU'], ['ram', 'RAM'], ['bat', 'Batería'], ['vol', 'Volumen']].map(([k, t]) => {
    const m = el('div', 'dk-med'); m.dataset.k = k;
    m.innerHTML = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="${R_ANI}" class="pista"/><circle cx="20" cy="20" r="${R_ANI}" class="avance" stroke-dasharray="${LARGO_ANI}" stroke-dashoffset="${LARGO_ANI}"/></svg><b>--</b><small>${t}</small>`;
    medidores.append(m); return [k, m];
  });
  const suena = el('div', 'dk-suena'); suena.innerHTML = '<span class="eq"><i></i><i></i><i></i><i></i></span><span class="t"><b></b><small></small></span>';
  const mm = el('span', 'dk-mm');
  for(const [q, ic] of [['anterior', 'anterior'], ['play', 'playpausa'], ['siguiente', 'siguiente']]){
    const b = el('button'); b.innerHTML = svgIcono(ic); b.setAttribute('aria-label', q);
    b.onclick = (e) => { e.stopPropagation(); mandar({ t: 'multimedia', que: q }); b.classList.remove('pum'); void b.offsetWidth; b.classList.add('pum'); };
    mm.append(b);
  }
  suena.append(mm);
  medidores.append(suena);
  const tabs = el('nav', 'dk-tabs'), pildora = el('i', 'dk-pildora'); tabs.append(pildora);
  const paginas = el('div', 'dk-paginas'), puntos = el('div', 'dk-puntos'), info = el('div', 'dk-info');
  raiz.replaceChildren(fondo, cab, medidores, tabs, paginas, puntos, info);
  const mini = cab.querySelector('.dk-mini video');
  cab.querySelector('.dk-mini').onclick = () => alTocarPantalla?.();

  /* ── las páginas ── */
  let tableros = [], macros = [], favs = (leer('favoritos', []) || []).filter((f) => f && f.n), actual = 0, nombres = [], viendo = false;
  const fijasNodos = Object.entries(fijas);   /* [['Equipo', nodo], ['Diagnóstico', nodo]] */
  function lista(){
    const l = [];
    if(favs.length) l.push({ n: 'Favoritos', botones: favs.map((f) => ({ ...f.b, fav: f })) });
    for(const [p, t] of tableros.entries()) l.push({ n: t.n, botones: (t.botones || []).map((b, i) => ({ ...b, p, i })) });
    l.push({ n: 'Macros', botones: macros.map((m) => ({ n: m.nombre, tipo: 'macro', m: m.id })) });
    for(const [n] of fijasNodos) l.push({ n, fija: true });
    return l;
  }
  function tecla(b, k){
    const x = el('button', 'dk-tecla'), t = tonos(colorDe(b));
    x.style.setProperty('--luz', t.luz); x.style.setProperty('--cuerpo', t.cuerpo); x.style.setProperty('--sombra', t.sombra); x.style.setProperty('--brillo', t.brillo);
    x.style.setProperty('--retraso', (k * 28) + 'ms');
    const ic = iconoDe(b);
    x.innerHTML = `<span class="cara"><span class="ic">${svgIcono(ic, 'relieve')}${svgIcono(ic, 'frente')}</span><span class="nom"></span></span>`;
    x.querySelector('.nom').textContent = b.n || 'Botón';
    x.setAttribute('aria-label', b.n || 'Botón');
    let ini = null, largo = 0;
    x.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY }; x.classList.add('abajo');
      largo = setTimeout(() => { if(ini){ ini = null; x.classList.remove('abajo'); detalle(b, x); } }, 520); });
    x.addEventListener('pointermove', (e) => { if(ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 12){ ini = null; clearTimeout(largo); x.classList.remove('abajo'); } });
    const fin = (disparar) => { clearTimeout(largo); x.classList.remove('abajo'); if(disparar && ini) tocar(b, x); ini = null; };
    x.addEventListener('pointerup', () => fin(true)); x.addEventListener('pointercancel', () => fin(false)); x.addEventListener('pointerleave', () => fin(false));
    x.addEventListener('contextmenu', (e) => e.preventDefault());
    return x;
  }
  function chispa(x){ const c = el('i', 'dk-chispa'); x.append(c); setTimeout(() => c.remove(), 520); x.classList.remove('pum'); void x.offsetWidth; x.classList.add('pum'); }
  function tocar(b, x){
    chispa(x);
    if(b.fav){ const r = buscarFav(b.fav); if(!r){ avisar('Ese favorito ya no existe en la PC; mantenlo para quitarlo.', 3000); return; } return mandar(r); }
    if(b.m) mandar({ t: 'macro', id: b.m }); else mandar({ t: 'deck', p: b.p, i: b.i });
    if(!permitido()) avisar('En la PC marca «Dejar que el teléfono maneje la PC».', 3000);
  }
  /* un favorito se busca por su nombre en su tablero (si Carlos movió los botones en la PC, igual lo encuentra) */
  function buscarFav(f){
    if(f.m) return macros.some((m) => m.id === f.m) ? { t: 'macro', id: f.m } : null;
    const p = tableros.findIndex((t) => t.n === f.tab); if(p < 0) return null;
    const i = (tableros[p].botones || []).findIndex((b) => b.n === f.b.n); return i < 0 ? null : { t: 'deck', p, i };
  }
  function detalle(b, x){
    const que = { tecla: 'Teclas', multimedia: 'Música', app: 'Abre una app', macro: 'Macro', texto: 'Escribe un texto', enlace: 'Abre una página', obs: 'OBS', limpiar: 'Limpia la RAM', energia: 'Equipo' }[b.tipo] || 'Botón';
    const tab = b.fav ? b.fav.tab : b.m ? 'Macros' : tableros[b.p]?.n, nom = b.fav ? b.fav.b.n : b.n;
    const esFav = !!b.fav || favs.some((f) => f.b.n === nom && f.tab === tab);
    info.replaceChildren();
    const caja = el('div', 'dk-info-caja'), t = tonos(colorDe(b));
    caja.style.setProperty('--cuerpo', t.cuerpo); caja.style.setProperty('--luz', t.luz);
    const ic = el('span', 'ic'); ic.innerHTML = svgIcono(iconoDe(b), 'frente');
    const txt = el('span', 't'); txt.append(el('b', '', b.n || 'Botón'), el('small', '', que + (b.v && b.tipo !== 'app' ? ' · ' + String(b.v).replace(/^escena:/, 'escena ') : '')));
    const fav = el('button', 'fav', esFav ? 'Quitar de Favoritos' : 'Poner en Favoritos');
    fav.onclick = () => {
      if(esFav) favs = favs.filter((f) => !(f.b.n === nom && f.tab === tab));
      else favs.push({ tab, m: b.m, b: { n: b.n, tipo: b.tipo, v: b.v, i: b.i, c: b.c } });
      guardar('favoritos', favs.map((f) => ({ tab: f.tab, m: f.m, b: f.b, n: f.b.n }))); info.classList.remove('si'); pintar();
      avisar(esFav ? 'Quitado de Favoritos' : 'En Favoritos (la primera página)', 2200);
    };
    const usar = el('button', 'usar', 'Tocar'); usar.onclick = () => { info.classList.remove('si'); tocar(b, x); };
    const cerrar = el('button', 'cerrar', 'Listo'); cerrar.onclick = () => info.classList.remove('si');
    caja.append(ic, txt, el('div', 'acc'));
    caja.lastChild.append(usar, fav, cerrar);
    info.append(caja); info.classList.add('si');
  }
  info.addEventListener('pointerdown', (e) => { if(e.target === info) info.classList.remove('si'); });

  function pintar(){
    const l = lista(), firma = JSON.stringify(l.map((p) => [p.n, p.fija ? 0 : p.botones.map((b) => [b.n, b.tipo, b.v, b.i, b.c])]));
    nombres = l.map((p) => p.n);
    if(paginas.dataset.firma === firma) return; paginas.dataset.firma = firma;
    const guardada = leer('tableroN', null), antes = nombres[actual];
    /* las pestañas */
    tabs.querySelectorAll('button').forEach((b) => b.remove());
    l.forEach((p, i) => { const b = el('button', '', p.n); b.onclick = () => ir(i); tabs.append(b); });
    /* las páginas (las fijas, Equipo y Diagnóstico, se mueven tal cual: no se vuelven a crear) */
    for(const [, nodo] of fijasNodos) nodo.remove();
    paginas.replaceChildren(...l.map((p) => {
      const s = el('section', 'dk-pag'); s.dataset.n = p.n;
      if(p.fija){ s.classList.add('fija'); s.append(fijas[p.n]); return s; }
      if(!p.botones.length){ s.append(el('div', 'dk-vacio', p.n === 'Macros' ? 'No hay macros en MAZI HUB todavía.' : 'Este tablero no tiene botones. Agrégalos en la página del Puente en la PC.')); return s; }
      const g = el('div', 'dk-rejilla'); p.botones.forEach((b, k) => g.append(tecla(b, k))); s.append(g); return s;
    }));
    puntos.replaceChildren(...l.map(() => el('i')));
    let i = nombres.indexOf(antes ?? guardada); if(i < 0) i = Math.min(actual, l.length - 1);
    actual = -1; ir(Math.max(0, i), false);
  }
  /* ── deslizar: la píldora sigue al dedo (posición fraccionaria entre dos pestañas) ── */
  function pildoraEn(f){
    const bs = [...tabs.querySelectorAll('button')]; if(!bs.length) return;
    const a = Math.max(0, Math.min(bs.length - 1, Math.floor(f))), b = Math.min(bs.length - 1, a + 1), k = f - a;
    const x = bs[a].offsetLeft + (bs[b].offsetLeft - bs[a].offsetLeft) * k, w = bs[a].offsetWidth + (bs[b].offsetWidth - bs[a].offsetWidth) * k;
    pildora.style.transform = `translateX(${x}px)`; pildora.style.width = w + 'px';
    bs.forEach((x, j) => x.classList.toggle('si', j === Math.round(f)));
  }
  function ir(i, suave = true){
    i = Math.max(0, Math.min(nombres.length - 1, i));
    const w = paginas.clientWidth || 1;
    paginas.scrollTo({ left: i * w, behavior: suave ? 'smooth' : 'instant' });
    if(!suave){ elegir(i); pildoraEn(i); }
  }
  function elegir(i){
    if(i === actual) return; actual = i; guardar('tableroN', nombres[i]);
    [...puntos.children].forEach((p, j) => p.classList.toggle('si', j === i));
    const b = tabs.querySelectorAll('button')[i]; b?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    pildoraEn(i);
    [...paginas.children].forEach((p, j) => p.classList.toggle('vista', j === i));
    compactar(paginas.children[i]?.scrollTop || 0);
    alCambiar?.(nombres[i]);
  }
  let rafScroll = 0;
  paginas.addEventListener('scroll', () => {
    if(rafScroll) return;
    rafScroll = requestAnimationFrame(() => { rafScroll = 0; const w = paginas.clientWidth || 1, f = paginas.scrollLeft / w; pildoraEn(f);
      const i = Math.round(f); if(Math.abs(f - i) < .02) elegir(i); });
  }, { passive: true });
  addEventListener('resize', () => { if(viendo) ir(actual, false); });
  /* bajar dentro de una página hace chiquito el encabezado (y subir lo regresa) */
  const compactar = (y) => raiz.classList.toggle('compacto', y > 24);
  paginas.addEventListener('scroll', (e) => { if(e.target !== paginas && e.target.classList?.contains('vista')) compactar(e.target.scrollTop); }, { capture: true, passive: true });

  /* ── vivo: el reloj, el fondo, la pantalla chiquita y la inclinación ── */
  const anillo = cab.querySelector('.avance'), horaB = cab.querySelector('.dk-hora b'), fechaS = cab.querySelector('.dk-hora small');
  let minutoAntes = -1, ultimoFondo = 0;
  const ctx = fondo.getContext('2d', { alpha: false });
  function vuelta(t){
    if(!viendo) return;
    const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000;
    anillo.setAttribute('stroke-dashoffset', (LARGO_SEG * (1 - s / 60)).toFixed(2));
    if(d.getMinutes() !== minutoAntes){ minutoAntes = d.getMinutes();
      horaB.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      fechaS.textContent = `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; }
    if(t - ultimoFondo > 500 && video.videoWidth){ ultimoFondo = t; try{ ctx.drawImage(video, 0, 0, 48, 27); raiz.classList.add('con-fondo'); }catch{} }
    if(mini.srcObject !== video.srcObject){ mini.srcObject = video.srcObject; mini.play?.().catch(() => {}); }
    requestAnimationFrame(vuelta);
  }
  /* el brillo de las teclas sigue la inclinación (sólo con el Deck a la vista) */
  let gx = 0, gy = 0, rafG = 0;
  addEventListener('deviceorientation', (e) => {
    if(!viendo || e.gamma == null) return;
    gx = Math.max(-30, Math.min(30, e.gamma)); gy = Math.max(-30, Math.min(30, (e.beta || 0) - 40));
    if(!rafG) rafG = requestAnimationFrame(() => { rafG = 0; raiz.style.setProperty('--gx', (gx / 30).toFixed(3)); raiz.style.setProperty('--gy', (gy / 30).toFixed(3)); });
  });

  /* ── los datos que manda la PC cada 2 s ── */
  const ponMed = (k, v, txt) => {
    const m = MED.find((x) => x[0] === k)?.[1]; if(!m) return;
    const hay = v != null && v >= 0; m.classList.toggle('no', !hay);
    m.querySelector('.avance').setAttribute('stroke-dashoffset', hay ? (LARGO_ANI * (1 - Math.min(100, v) / 100)).toFixed(2) : LARGO_ANI);
    m.classList.toggle('alto', hay && k !== 'vol' && k !== 'bat' && v > 85); m.classList.toggle('bajo', hay && k === 'bat' && v < 20);
    const b = m.querySelector('b'), t = hay ? txt ?? Math.round(v) + '' : '--'; if(b.textContent !== t) b.textContent = t;
  };
  function estado(m){
    ponMed('cpu', m.cpu); ponMed('ram', m.ram); const mb = MED[2][1], ac = !(m.bat >= 0); mb.classList.toggle('ac', ac); mb.querySelector('small').textContent = ac ? 'Corriente' : 'Batería';
    if(ac) ponMed('bat', 100, 'AC'); else ponMed('bat', m.bat, m.bat + (m.carga ? '⚡' : '')); ponMed('vol', m.vol);
    const ti = m.suena?.titulo || '';
    suena.classList.toggle('si', !!ti); suena.classList.toggle('toca', !!m.suena?.tocando);
    const b = suena.querySelector('b'), s = suena.querySelector('small');
    if(b.textContent !== ti) b.textContent = ti;
    const ar = m.suena?.artista || (m.obs ? `OBS ${m.obs.stream ? '● EN VIVO' : 'sin transmitir'}${m.obs.rec ? ' · grabando' : ''}` : '');
    if(s.textContent !== ar) s.textContent = ar;
    raiz.classList.toggle('en-vivo', !!m.obs?.stream);
  }

  return {
    poner({ tableros: t, macros: m }){ tableros = Array.isArray(t) ? t : []; macros = Array.isArray(m) ? m : []; pintar(); },
    estado, ir, pintar,
    get pagina(){ return nombres[actual]; },
    mostrar(si){
      if(si === viendo) return; viendo = si; raiz.classList.toggle('viendo', si);
      if(si){ requestAnimationFrame(vuelta); requestAnimationFrame(() => ir(actual < 0 ? 0 : actual, false)); }
      else mini.pause?.();
      if(si) mini.play?.().catch(() => {});
    },
  };
}
