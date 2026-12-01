/* VITALIA 360 · demo funcional (Grupo Mazi, diciembre 2026).
   Una sola página para el teléfono. Funciona de verdad lo básico: agua, sueño, pasos, medicamentos, comida (tabla de
   alimentos), ánimo y respiración, indicadores de salud, contactos de emergencia y ubicación, perfil y privacidad.
   Lo complicado (foto de alimentos, VITALIA AI, mapa, tienda, rutinas con video, familia en vivo, avisos al teléfono)
   sale como «Próximamente».
   Los datos se guardan SÓLO en este teléfono (localStorage): la demo no manda datos de salud a ningún servidor.
   Cero parpadeo: tocar algo cambia sólo lo que cambió; cada pantalla se arma una vez al entrar. */
import { ICONOS } from './iconos.js';
import { ALIMENTOS } from './alimentos.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;
const sinAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nf = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const n0 = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ── los datos, sólo en este teléfono ── */
const LLAVE = 'vitalia360';
const VACIO = () => ({ v: 1, perfil: null, dias: {}, sueno: [], meds: [], indicadores: [], diario: [], contactos: [] });
let D = cargar();
function cargar(){ try{ const x = JSON.parse(localStorage.getItem(LLAVE) || 'null'); if(x && x.v === 1) return { ...VACIO(), ...x }; }catch{} return VACIO(); }
function guardar(){ try{ localStorage.setItem(LLAVE, JSON.stringify(D)); }catch{ brindis('No se pudo guardar en este teléfono'); } }
const claveDia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = (k = claveDia()) => (D.dias[k] ||= { agua: 0, pasos: 0, minutos: 0, animo: 0, comidas: [], tomas: {} });
const leerDia = (k) => D.dias[k] || { agua: 0, pasos: 0, minutos: 0, animo: 0, comidas: [], tomas: {} };
function ultimos7(){ const r = []; for(let i = 6; i >= 0; i--){ const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); r.push(d); } return r; }
const LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const fechaLarga = (d = new Date()) => d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
const fechaCorta = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ' · ' + new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
const minDe = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const meta = () => ({ agua: 8, sueno: 8, pasos: 6000, ...(D.perfil?.metas || {}) });

let tBrindis;
function brindis(t){ const b = $('#brindis'); b.textContent = t; b.classList.add('si'); clearTimeout(tBrindis); tBrindis = setTimeout(() => b.classList.remove('si'), 2400); }

/* ── los módulos del proyecto ── */
const MODULOS = [
  { id: 'nutriscan', nombre: 'NutriScan', que: 'Comida y nutrientes', icono: 'scan-line', cls: 'verde', ruta: '#escanear' },
  { id: 'meditime', nombre: 'MediTime', que: 'Medicinas', icono: 'pill', cls: 'azul', ruta: '#meds' },
  { id: 'hydrolife', nombre: 'HydroLife', que: 'Agua', icono: 'droplet', cls: 'azul', ruta: '#agua' },
  { id: 'sleepcare', nombre: 'SleepCare', que: 'Sueño', icono: 'moon', cls: '', ruta: '#sueno' },
  { id: 'steptrack', nombre: 'StepTrack', que: 'Pasos y actividad', icono: 'footprints', cls: 'verde', ruta: '#pasos' },
  { id: 'mindcare', nombre: 'MindCare', que: 'Ánimo y respiración', icono: 'brain', cls: '', ruta: '#animo' },
  { id: 'myhealth', nombre: 'MyHealth', que: 'Historial de salud', icono: 'heart-pulse', cls: 'vino', ruta: '#salud' },
  { id: 'familycare', nombre: 'FamilyCare', que: 'Contactos y apoyo', icono: 'users', cls: 'azul', ruta: '#familia' },
  { id: 'safelocation', nombre: 'SafeLocation', que: 'Mandar mi ubicación', icono: 'navigation', cls: 'verde', ruta: '#familia' },
  { id: 'vitaliaai', nombre: 'VITALIA AI', que: 'Menús con IA', icono: 'sparkles', cls: 'ambar', pronto: true,
    desc: 'Menús diarios o semanales, desayunos, comidas, cenas y colaciones, sustituciones de alimentos, nutrientes aproximados y tu lista del súper, según tus gustos, alergias y presupuesto.' },
  { id: 'healthmap', nombre: 'HealthMap', que: 'Servicios cercanos', icono: 'map-pin', cls: 'vino', pronto: true,
    desc: 'Clínicas, hospitales, farmacias, nutriólogos, psicólogos y centros especializados cerca de ti, con su ubicación y contacto.' },
  { id: 'fitlife', nombre: 'FitLife', que: 'Rutinas de ejercicio', icono: 'dumbbell', cls: 'verde', pronto: true,
    desc: 'Rutinas para casa o gimnasio con videos de cada ejercicio, adaptadas a tu condición física, y tu avance semana a semana.' },
  { id: 'vitashop', nombre: 'VitaShop', que: 'Tienda de bienestar', icono: 'shopping-bag', cls: 'ambar', pronto: true,
    desc: 'Productos de alimentación, higiene, ejercicio y monitoreo de salud que respetan lo que tú indicas que no consumes. Las promociones siempre van marcadas como tales.' },
];

/* ── armazón: rutas y barra de abajo ── */
const PESTANAS = [['inicio', 'house', 'Inicio'], ['escanear', 'scan-line', 'Escanear'], ['salud', 'heart-pulse', 'Mi salud'], ['familia', 'users', 'Familia'], ['perfil', 'user', 'Perfil']];
const PESTANA_DE = { agua: 'salud', sueno: 'salud', pasos: 'salud', meds: 'salud', animo: 'salud', pronto: 'inicio', privacidad: 'perfil' };
const RUTAS = { inicio: pInicio, escanear: pComida, salud: pSalud, familia: pFamilia, perfil: pPerfil, agua: pAgua, sueno: pSueno, pasos: pPasos, meds: pMeds, animo: pAnimo, pronto: pPronto, privacidad: pPrivacidad };

function vistaNueva(){ const v = document.createElement('main'); v.id = 'vista'; v.tabIndex = -1; $('#vista').replaceWith(v); return v; }
function ir(){
  const [r, arg] = location.hash.slice(1).split('/');
  const barra = $('#barra');
  if(!D.perfil){ barra.hidden = true; pBienvenida(vistaNueva()); return; }
  const ruta = RUTAS[r] ? r : 'inicio';
  RUTAS[ruta](vistaNueva(), arg ? decodeURIComponent(arg) : '');
  barra.hidden = false;
  const tab = PESTANA_DE[ruta] || ruta;
  if(!barra.firstChild) barra.innerHTML = PESTANAS.map(([id, i, t]) => `<a href="#${id}" data-tab="${id}">${ico(i)}<span>${t}</span></a>`).join('');
  $$('a', barra).forEach((a) => { const on = a.dataset.tab === tab; a.classList.toggle('activo', on); if(on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  scrollTo(0, 0); $('#vista').focus({ preventScroll: true });
}
addEventListener('hashchange', ir);

const cab = (titulo, sub = '', atras = '') => `<header class="cab">${atras ? `<a class="atras" href="${atras}" aria-label="Regresar">${ico('chevron-left')}</a>` : ''}<div><h1>${esc(titulo)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></header>`;
const PIE = '<p class="pie">VITALIA 360 es una herramienta de apoyo y organización. No sustituye la consulta médica, el diagnóstico ni los tratamientos indicados por profesionales de la salud.</p>';
const pronto = '<span class="pronto">Próximamente</span>';

function hoja(html, alMontar){
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="hoja">${html}</div>`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if(e.target === d) d.close(); });
  alMontar?.(d);
  d.showModal();
  return d;
}

function barras(valores, etiquetas, { hoy = true, fmt = (x) => n0.format(x) } = {}){
  const max = Math.max(1, ...valores);
  return `<div class="barras" role="img" aria-label="${esc(valores.map((v, i) => `${etiquetas[i]}: ${fmt(v)}`).join(', '))}">${valores.map((v, i) =>
    `<div><i class="${hoy && i === valores.length - 1 ? 'hoy' : ''}" style="height:${Math.max(2, Math.round(v / max * 100))}%"></i><small>${etiquetas[i]}</small></div>`).join('')}</div>`;
}

/* ═════════ Bienvenida y perfil ═════════ */
const ACTIVIDAD = ['Poca', 'Moderada', 'Mucha'];
const OBJETIVO = ['Mejorar mis hábitos', 'Mantener mi peso', 'Orientación para comer mejor'];
function formPerfil(p = {}){
  const m = { agua: 8, sueno: 8, pasos: 6000, ...(p.metas || {}) };
  const sel = (id, ops, v) => `<select class="entrada" id="${id}">${ops.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
  return `<label class="campo"><span>¿Cómo te llamas?</span><input class="entrada" id="fNombre" autocomplete="given-name" maxlength="40" value="${esc(p.nombre)}"></label>
    <div class="fila"><label class="campo"><span>Edad</span><input class="entrada" id="fEdad" type="number" inputmode="numeric" min="1" max="120" value="${esc(p.edad)}"></label>
    <label class="campo"><span>Actividad física</span>${sel('fActividad', ACTIVIDAD, p.actividad || 'Moderada')}</label></div>
    <label class="campo"><span>Tu objetivo</span>${sel('fObjetivo', OBJETIVO, p.objetivo || OBJETIVO[0])}</label>
    <label class="campo"><span>Alimentos que no consumes</span><input class="entrada" id="fNo" maxlength="160" placeholder="Ej. lácteos, carne de cerdo" value="${esc(p.noConsume)}"><small class="ayuda">Sepáralos con comas.</small></label>
    <label class="campo"><span>Alergias o intolerancias</span><input class="entrada" id="fAlergias" maxlength="160" placeholder="Ej. cacahuate, gluten" value="${esc(p.alergias)}"></label>
    <div class="fila"><label class="campo"><span>Meta de agua</span><input class="entrada" id="fMAgua" type="number" inputmode="numeric" min="1" max="20" value="${m.agua}"><small class="ayuda">Vasos de 250 ml</small></label>
    <label class="campo"><span>Meta de sueño</span><input class="entrada" id="fMSueno" type="number" inputmode="decimal" min="4" max="12" step="0.5" value="${m.sueno}"><small class="ayuda">Horas</small></label></div>
    <label class="campo"><span>Meta de pasos al día</span><input class="entrada" id="fMPasos" type="number" inputmode="numeric" min="500" max="40000" step="500" value="${m.pasos}"></label>`;
}
function leerPerfil(v){
  const num = (id, def, a, b) => { const x = Number($(id, v).value); return Number.isFinite(x) && x >= a && x <= b ? x : def; };
  return { nombre: $('#fNombre', v).value.trim().slice(0, 40), edad: $('#fEdad', v).value ? num('#fEdad', '', 1, 120) : '',
    actividad: $('#fActividad', v).value, objetivo: $('#fObjetivo', v).value,
    noConsume: $('#fNo', v).value.trim(), alergias: $('#fAlergias', v).value.trim(),
    metas: { agua: Math.round(num('#fMAgua', 8, 1, 20)), sueno: num('#fMSueno', 8, 4, 12), pasos: Math.round(num('#fMPasos', 6000, 500, 40000)) } };
}
function pBienvenida(v){
  v.innerHTML = `<div class="marca" style="margin:8px 0 18px"><span class="logo">${ico('heart-pulse')}</span>VITALIA 360</div>
    <h1 style="font-size:32px;line-height:1.15;margin:0 0 6px">Tu salud, conectada en un solo lugar</h1>
    <p class="tenue" style="margin:0 0 20px">Cuéntanos un poco de ti. Lo puedes cambiar cuando quieras.</p>
    <div class="tarjeta">${formPerfil()}
      <label style="display:flex;gap:12px;align-items:flex-start;font-size:16px;margin:4px 0 8px"><input type="checkbox" id="fAcepto" style="width:26px;height:26px;flex:none;margin-top:2px">
        <span>Leí y acepto el <a href="#" id="verAviso">aviso de privacidad</a>. Mis datos de salud se guardan sólo en este teléfono.</span></label>
      <p class="chico" id="fError" style="color:var(--vino);min-height:24px;margin:0 0 8px" role="alert"></p>
      <button class="bt prim ancho" id="fEmpezar">Empezar</button></div>${PIE}`;
  $('#verAviso', v).addEventListener('click', (e) => { e.preventDefault(); hoja(`<h2>Aviso de privacidad</h2>${AVISO}<button class="bt prim ancho" data-cerrar>Entendido</button>`, (d) => $('[data-cerrar]', d).addEventListener('click', () => d.close())); });
  $('#fEmpezar', v).addEventListener('click', () => {
    const p = leerPerfil(v), faltan = [];
    if(!p.nombre) faltan.push('tu nombre');
    if(!$('#fAcepto', v).checked) faltan.push('aceptar el aviso de privacidad');
    if(faltan.length){ $('#fError', v).textContent = 'Falta ' + faltan.join(' y ') + '.'; return; }
    D.perfil = { ...p, consentimiento: Date.now() }; guardar();
    if(location.hash === '#inicio') ir(); else location.hash = '#inicio';
  });
}

/* ═════════ Inicio ═════════ */
function dosisDeHoy(){
  const t = leerDia(claveDia()).tomas || {}, r = [];
  for(const m of D.meds) for(const h of m.horas || []) r.push({ m, h, k: `${m.id}@${h}`, tomada: !!t[`${m.id}@${h}`] });
  return r.sort((a, b) => minDe(a.h) - minDe(b.h));
}
function tarjetaMed(){
  if(!D.meds.length) return `<div class="t-cab"><span class="ico azul">${ico('pill')}</span><h2>Medicamentos</h2></div><p class="tenue">Agrega tus medicamentos y te decimos cuál sigue.</p><a class="bt ancho" style="margin-top:12px" href="#meds">${ico('plus')}Agregar</a>`;
  const prox = dosisDeHoy().find((x) => !x.tomada);
  if(!prox) return `<div class="t-cab"><span class="ico">${ico('circle-check')}</span><h2>Medicamentos</h2></div><p>Ya tomaste todo lo de hoy.</p>`;
  const ahora = new Date().getHours() * 60 + new Date().getMinutes(), tarde = minDe(prox.h) < ahora - 30;
  return `<div class="t-cab"><span class="ico ${tarde ? 'vino' : 'azul'}">${ico('pill')}</span><h2>Próximo medicamento</h2></div>
    <p style="font-size:22px;font-weight:800">${esc(prox.m.nombre)}</p><p>${esc(prox.m.dosis)} · <b class="num">${prox.h}</b>${tarde ? ' · <span style="color:var(--vino);font-weight:700">ya pasó la hora</span>' : ''}</p>
    <button class="bt menta ancho" style="margin-top:12px" data-tomar="${esc(prox.k)}">${ico('check')}Ya lo tomé</button>`;
}
function tomar(k, si = true){ const t = dia().tomas; if(si) t[k] = Date.now(); else delete t[k]; guardar(); }

const CARAS = [[1, 'Muy mal'], [2, 'Mal'], [3, 'Regular'], [4, 'Bien'], [5, 'Muy bien']];
const CONSEJOS = ['Una caminata de 10 minutos después de comer ya suma.', 'Si llevas mucho rato sentado, párate y estírate un minuto.', 'Subir escaleras en vez de usar el elevador cuenta como actividad.', 'Bailar tu canción favorita también es ejercicio.'];
function pInicio(v){
  const p = D.perfil, h = new Date().getHours(), hoy = leerDia(claveDia()), m = meta();
  const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const sueno = D.sueno[0], kcal = (hoy.comidas || []).reduce((s, c) => s + c.kcal, 0);
  const cara = CARAS.find(([n]) => n === hoy.animo);
  v.innerHTML = `<div class="marca" style="margin-bottom:12px"><span class="logo">${ico('heart-pulse')}</span>VITALIA 360</div>
    <header class="cab saludo"><div><h1>${saludo}, ${esc(p.nombre)}</h1><p>${esc(fechaLarga())}</p></div></header>
    <section class="tarjeta" id="iMed">${tarjetaMed()}</section>
    <div class="rejilla">
      <div class="mini" id="iAgua"><span class="ico azul">${ico('droplet')}</span><b class="num"><span data-n>${hoy.agua}</span> / ${m.agua}</b><small>vasos de agua</small>
        <div class="barrita"><i data-b style="width:${Math.min(100, hoy.agua / m.agua * 100)}%"></i></div><button class="bt accion" data-agua>${ico('plus')}1 vaso</button></div>
      <a class="mini" href="#pasos"><span class="ico verde">${ico('footprints')}</span><b class="num">${n0.format(hoy.pasos)}</b><small>pasos de ${n0.format(m.pasos)}</small><div class="barrita"><i style="width:${Math.min(100, hoy.pasos / m.pasos * 100)}%"></i></div></a>
      <a class="mini" href="#sueno"><span class="ico">${ico('moon')}</span><b class="num">${sueno ? nf.format(sueno.horas) + ' h' : '—'}</b><small>${sueno ? 'dormiste la última vez' : 'apunta cómo dormiste'}</small></a>
      <a class="mini" href="#animo"><span class="ico ambar">${ico(cara ? 'animo-' + cara[0] : 'brain')}</span><b class="palabra">${cara ? cara[1] : '¿Cómo estás?'}</b><small>${cara ? 'tu ánimo de hoy' : 'registra tu ánimo'}</small></a>
      <a class="mini" href="#escanear"><span class="ico verde">${ico('utensils')}</span><b class="num">${n0.format(kcal)}</b><small>kcal de comida hoy</small></a>
      <a class="mini" href="#pasos"><span class="ico verde">${ico('activity')}</span><b class="num">${n0.format(hoy.minutos)} min</b><small>de actividad hoy</small></a>
    </div>
    <section class="tarjeta"><div class="t-cab"><span class="ico verde">${ico('timer')}</span><h2>Muévete un poco</h2></div>
      <p>${hoy.minutos >= 30 ? 'Ya llevas 30 minutos de actividad hoy. ¡Muy bien!' : CONSEJOS[new Date().getDate() % CONSEJOS.length]}</p></section>
    <a class="tarjeta" href="#pronto/vitaliaai" style="display:block;color:inherit;text-decoration:none"><div class="t-cab"><span class="ico ambar">${ico('sparkles')}</span><h2>VITALIA AI</h2>${pronto}</div>
      <p class="tenue">Menús y lista del súper hechos para ti, con lo que comes y lo que no.</p></a>
    <div class="seccion">Todo VITALIA</div>
    <div class="modulos">${MODULOS.map((x) => `<a class="modulo" href="${x.pronto ? '#pronto/' + x.id : x.ruta}"><span class="ico ${x.cls}">${ico(x.icono)}</span><span>${x.nombre}<small>${x.pronto ? 'Próximamente' : x.que}</small></span></a>`).join('')}</div>${PIE}`;
  const med = $('#iMed', v);
  med.addEventListener('click', (e) => { const b = e.target.closest('[data-tomar]'); if(!b) return; tomar(b.dataset.tomar); med.innerHTML = tarjetaMed(); brindis('Listo, quedó apuntado'); });
  $('[data-agua]', v).addEventListener('click', () => { const d = dia(); d.agua += 1; guardar(); $('#iAgua [data-n]', v).textContent = d.agua; $('#iAgua [data-b]', v).style.width = Math.min(100, d.agua / m.agua * 100) + '%'; brindis(d.agua >= m.agua ? '¡Cumpliste tu meta de agua!' : '+1 vaso de agua'); });
}

/* ═════════ HydroLife · agua ═════════ */
function pAgua(v){
  const m = meta(), R = 88, C = 2 * Math.PI * R, dias = ultimos7();
  v.innerHTML = `${cab('Agua', 'HydroLife · vasos de 250 ml', '#inicio')}
    <section class="tarjeta" style="text-align:center">
      <div class="anillo"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${R}" fill="none" stroke="#E3F5EF" stroke-width="16"/>
        <circle id="aArco" cx="100" cy="100" r="${R}" fill="none" stroke="#2BA88A" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset .4s ease-out"/></svg>
        <div class="centro"><b class="num" id="aN">0</b><small>de ${m.agua} vasos</small></div></div>
      <p class="tenue" id="aMl"></p>
      <div class="fila" style="margin-top:12px"><button class="bt" id="aMenos" aria-label="Quitar un vaso">${ico('minus')}Quitar</button><button class="bt prim" id="aMas">${ico('plus')}1 vaso</button></div></section>
    <section class="tarjeta"><h2>Esta semana</h2><div id="aSemana"></div></section>
    <div class="aviso">${ico('bell')}<span>Avisos al teléfono para tomar agua: ${pronto}</span></div>
    <p class="chico tenue">Cambia tu meta en Perfil.</p>`;
  const pinta = () => {
    const a = leerDia(claveDia()).agua;
    $('#aN', v).textContent = a; $('#aMl', v).textContent = `${n0.format(a * 250)} ml de ${n0.format(m.agua * 250)} ml`;
    $('#aArco', v).setAttribute('stroke-dashoffset', C * (1 - Math.min(1, a / m.agua)));
    $('#aSemana', v).innerHTML = barras(dias.map((d) => leerDia(claveDia(d)).agua), dias.map((d) => LETRA[d.getDay()]));
  };
  $('#aMas', v).addEventListener('click', () => { dia().agua += 1; guardar(); pinta(); if(dia().agua === m.agua) brindis('¡Cumpliste tu meta de agua!'); });
  $('#aMenos', v).addEventListener('click', () => { const d = dia(); if(d.agua > 0){ d.agua -= 1; guardar(); pinta(); } });
  pinta();
}

/* ═════════ SleepCare · sueño ═════════ */
const CALIDAD = ['Muy mal', 'Mal', 'Regular', 'Bien', 'Muy bien'];
const RUTINA_SUENO = ['Acuéstate y levántate a la misma hora, también el fin de semana.', 'Deja el celular 30 minutos antes de dormir.', 'Evita café o refresco de cola después de las 4 de la tarde.', 'Que tu cuarto esté oscuro, fresco y sin ruido.'];
function pSueno(v){
  const ult = D.sueno[0], m = meta();
  v.innerHTML = `${cab('Sueño', 'SleepCare', '#salud')}
    <section class="tarjeta"><h2>¿Cómo dormiste anoche?</h2>
      <div class="fila"><label class="campo"><span>Me dormí a las</span><input class="entrada" type="time" id="sAcosto" value="${ult?.acosto || '23:00'}"></label>
      <label class="campo"><span>Desperté a las</span><input class="entrada" type="time" id="sDesperto" value="${ult?.desperto || '07:00'}"></label></div>
      <p style="font-weight:700;font-size:16px;margin:0 0 6px">¿Qué tal descansaste?</p>
      <div class="opciones" id="sCal">${CALIDAD.map((c, i) => `<button class="op" aria-pressed="${i === 3}" data-c="${i + 1}">${c}</button>`).join('')}</div>
      <button class="bt prim ancho" style="margin-top:14px" id="sGuardar">Guardar</button></section>
    <section class="tarjeta"><h2>Últimos 7 días</h2><p class="tenue chico" id="sProm"></p><div id="sSemana"></div></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico">${ico('bed')}</span><h2>Para dormir mejor</h2></div>
      <ul class="lista">${RUTINA_SUENO.map((t) => `<li>${ico('leaf')}<span class="txt">${t}</span></li>`).join('')}</ul></section>`;
  let cal = 4;
  $('#sCal', v).addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if(!b) return; cal = +b.dataset.c; $$('[data-c]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
  const pinta = () => {
    const dias = ultimos7(), horas = dias.map((d) => D.sueno.find((s) => s.fecha === claveDia(d))?.horas || 0), con = horas.filter(Boolean);
    $('#sSemana', v).innerHTML = barras(horas, dias.map((d) => LETRA[d.getDay()]), { fmt: (x) => nf.format(x) + ' h' });
    $('#sProm', v).textContent = con.length ? `Promedio: ${nf.format(con.reduce((a, b) => a + b, 0) / con.length)} horas (tu meta: ${m.sueno})` : 'Todavía no hay noches apuntadas.';
  };
  $('#sGuardar', v).addEventListener('click', () => {
    const a = $('#sAcosto', v).value, d = $('#sDesperto', v).value;
    if(!a || !d){ brindis('Pon las dos horas'); return; }
    const horas = Math.round(((minDe(d) - minDe(a) + 1440) % 1440) / 6) / 10;
    const fecha = claveDia(), reg = { fecha, acosto: a, desperto: d, horas, calidad: cal };
    D.sueno = [reg, ...D.sueno.filter((s) => s.fecha !== fecha)].slice(0, 120); guardar(); pinta();
    brindis(`Dormiste ${nf.format(horas)} horas`);
  });
  pinta();
}

/* ═════════ StepTrack · pasos y actividad ═════════ */
function pPasos(v){
  const hoy = leerDia(claveDia()), m = meta();
  v.innerHTML = `${cab('Pasos y actividad', 'StepTrack', '#salud')}
    <section class="tarjeta"><h2>Hoy</h2>
      <div class="fila"><label class="campo"><span>Pasos</span><input class="entrada" id="pPasos" type="number" inputmode="numeric" min="0" max="100000" value="${hoy.pasos || ''}" placeholder="0"></label>
      <label class="campo"><span>Minutos de actividad</span><input class="entrada" id="pMin" type="number" inputmode="numeric" min="0" max="1440" value="${hoy.minutos || ''}" placeholder="0"></label></div>
      <p class="chico tenue" style="margin:-4px 0 12px">Distancia aproximada: <b id="pKm" class="num"></b></p>
      <button class="bt prim ancho" id="pGuardar">Guardar</button></section>
    <section class="tarjeta"><h2>Pasos de la semana</h2><p class="tenue chico">Tu meta: ${n0.format(m.pasos)} pasos al día</p><div id="pSemana"></div></section>
    <div class="aviso">${ico('footprints')}<span>Contar los pasos solo, con el sensor del teléfono: ${pronto}</span></div>`;
  const km = () => { $('#pKm', v).textContent = nf.format((Number($('#pPasos', v).value) || 0) * 0.75 / 1000) + ' km'; };
  const pinta = () => { const dias = ultimos7(); $('#pSemana', v).innerHTML = barras(dias.map((d) => leerDia(claveDia(d)).pasos), dias.map((d) => LETRA[d.getDay()])); };
  $('#pPasos', v).addEventListener('input', km);
  $('#pGuardar', v).addEventListener('click', () => {
    const d = dia(); d.pasos = Math.max(0, Math.min(100000, Math.round(Number($('#pPasos', v).value) || 0))); d.minutos = Math.max(0, Math.min(1440, Math.round(Number($('#pMin', v).value) || 0)));
    guardar(); pinta(); brindis(d.pasos >= m.pasos ? '¡Cumpliste tu meta de pasos!' : 'Guardado');
  });
  km(); pinta();
}

/* ═════════ NutriScan · comida ═════════ */
const TIEMPOS = ['Desayuno', 'Comida', 'Cena', 'Colación'];
const GRUPOS = { lacteos: ['leche', 'queso', 'yogur', 'quesadilla'], gluten: ['pan', 'harina', 'pasta', 'galletas', 'pizza', 'hamburguesa', 'torta', 'bolillo', 'fideo', 'concha'],
  carne: ['pollo', 'res', 'bistec', 'pastor', 'jamon', 'hamburguesa', 'pozole', 'pepperoni', 'atun', 'pescado'], cerdo: ['pastor', 'jamon', 'pozole', 'pepperoni'], cacahuate: ['cacahuate'], huevo: ['huevo'] };
function avisosDe(nombre){
  const p = D.perfil || {}, n = sinAcento(nombre), r = [];
  for(const t of `${p.noConsume || ''},${p.alergias || ''}`.split(/[,;]/).map((x) => sinAcento(x).trim()).filter((x) => x.length >= 3)){
    const grupo = Object.entries(GRUPOS).find(([g]) => t.includes(g))?.[1] || [t.replace(/s$/, '')];
    if(grupo.some((w) => n.includes(w))) r.push(t);
  }
  return [...new Set(r)];
}
function pComida(v){
  v.innerHTML = `${cab('Comida', 'NutriScan · lo que comes hoy')}
    <section class="tarjeta"><div class="t-cab"><span class="ico verde">${ico('camera')}</span><h2>Foto de tu plato</h2>${pronto}</div>
      <p class="tenue">Toma una foto y VITALIA calcula calorías y nutrientes. Mientras tanto, búscalo en la lista.</p></section>
    <section class="tarjeta"><h2>Agregar un alimento</h2>
      <label class="campo" style="margin-bottom:8px"><span class="oculto">Buscar alimento</span><input class="entrada" id="cBuscar" type="search" placeholder="Busca: tortilla, pollo, manzana…" autocomplete="off"></label>
      <ul class="lista" id="cRes"></ul>
      <button class="bt ancho" id="cMano" style="margin-top:8px">${ico('pencil')}Agregar a mano</button></section>
    <section class="tarjeta"><h2>Hoy llevas</h2><div class="totales" id="cTot"></div><p class="chico tenue" style="margin-top:10px">Valores aproximados: cambian con la porción, los ingredientes y la preparación.</p></section>
    <section class="tarjeta"><h2>Lo que comiste</h2><div id="cHoy"></div></section>`;
  const res = $('#cRes', v);
  const buscar = () => {
    const q = sinAcento($('#cBuscar', v).value.trim());
    const l = (q ? ALIMENTOS.filter((a) => sinAcento(a.nombre).includes(q)) : ALIMENTOS.slice(0, 6)).slice(0, 8);
    res.innerHTML = l.length ? l.map((a) => { const av = avisosDe(a.nombre); return `<li><span class="txt"><b>${esc(a.nombre)}</b><small>${esc(a.porcion)} · ${a.kcal} kcal${av.length ? ` · <span style="color:var(--vino);font-weight:700">dijiste que no consumes: ${esc(av.join(', '))}</span>` : ''}</small></span><button class="mini-bt" data-a="${a.id}" aria-label="Agregar ${esc(a.nombre)}">${ico('plus')}</button></li>`; }).join('')
      : '<li><span class="txt tenue">No lo encontramos. Agrégalo a mano.</span></li>';
  };
  const pinta = () => {
    const cs = leerDia(claveDia()).comidas || [], s = (k) => cs.reduce((t, c) => t + (c[k] || 0), 0);
    $('#cTot', v).innerHTML = [['kcal', 'Calorías'], ['carb', 'Carbohidratos'], ['prot', 'Proteína'], ['grasa', 'Grasa'], ['fibra', 'Fibra'], ['azucar', 'Azúcares']]
      .map(([k, t]) => `<div><b class="num">${k === 'kcal' ? n0.format(s(k)) : nf.format(s(k)) + ' g'}</b><small>${t}</small></div>`).join('');
    $('#cHoy', v).innerHTML = cs.length ? TIEMPOS.filter((t) => cs.some((c) => c.tiempo === t)).map((t) => `<p class="fuerte" style="margin:10px 0 0">${t}</p><ul class="lista">${cs.filter((c) => c.tiempo === t).map((c) =>
      `<li><span class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.cantidad)} · ${n0.format(c.kcal)} kcal</small></span><button class="mini-bt quitar" data-q="${c.id}" aria-label="Quitar ${esc(c.nombre)}">${ico('trash')}</button></li>`).join('')}</ul>`).join('')
      : '<p class="tenue">Todavía no apuntas nada hoy.</p>';
  };
  const agregar = (a, porciones, tiempo) => {
    const k = (x) => Math.round((x || 0) * porciones * 10) / 10;
    dia().comidas.push({ id: nuevoId(), nombre: a.nombre, cantidad: `${nf.format(porciones)} × ${a.porcion}`, tiempo, kcal: k(a.kcal), carb: k(a.carb), prot: k(a.prot), grasa: k(a.grasa), fibra: k(a.fibra), azucar: k(a.azucar) });
    guardar(); pinta(); brindis(`${a.nombre}: agregado`);
  };
  const tiempoDeAhora = () => { const h = new Date().getHours(); return h < 11 ? 'Desayuno' : h < 17 ? 'Comida' : 'Cena'; };
  const elegir = (a) => hoja(`<h2>${esc(a.nombre)}</h2><p class="tenue">${esc(a.porcion)} = ${a.kcal} kcal (aprox.)</p>
      <p class="fuerte" style="margin:14px 0 6px">¿Cuántas porciones?</p><div class="opciones" id="hP">${[0.5, 1, 1.5, 2, 3].map((p) => `<button class="op" aria-pressed="${p === 1}" data-p="${p}">${nf.format(p)}</button>`).join('')}</div>
      <p class="fuerte" style="margin:14px 0 6px">¿En qué comida?</p><div class="opciones" id="hT">${TIEMPOS.map((t) => `<button class="op" aria-pressed="${t === tiempoDeAhora()}" data-t="${t}">${t}</button>`).join('')}</div>
      <div class="fila" style="margin-top:18px"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Agregar</button></div>`, (d) => {
    let p = 1, t = tiempoDeAhora();
    d.addEventListener('click', (e) => {
      const bp = e.target.closest('[data-p]'), bt = e.target.closest('[data-t]');
      if(bp){ p = +bp.dataset.p; $$('[data-p]', d).forEach((x) => x.setAttribute('aria-pressed', String(x === bp))); }
      if(bt){ t = bt.dataset.t; $$('[data-t]', d).forEach((x) => x.setAttribute('aria-pressed', String(x === bt))); }
      if(e.target.closest('[data-cerrar]')) d.close();
      if(e.target.closest('[data-ok]')){ agregar(a, p, t); d.close(); }
    });
  });
  res.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if(b) elegir(ALIMENTOS.find((a) => a.id === b.dataset.a)); });
  $('#cBuscar', v).addEventListener('input', buscar);
  $('#cMano', v).addEventListener('click', () => hoja(`<h2>Agregar a mano</h2>
      <label class="campo"><span>¿Qué comiste?</span><input class="entrada" id="mNom" maxlength="60"></label>
      <label class="campo"><span>Calorías aproximadas</span><input class="entrada" id="mKcal" type="number" inputmode="numeric" min="0" max="5000"></label>
      <p class="chico" id="mErr" style="color:var(--vino);min-height:22px;margin:0" role="alert"></p>
      <div class="fila"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Agregar</button></div>`, (d) => {
    d.addEventListener('click', (e) => {
      if(e.target.closest('[data-cerrar]')) d.close();
      if(!e.target.closest('[data-ok]')) return;
      const nombre = $('#mNom', d).value.trim(), kcal = Number($('#mKcal', d).value);
      if(!nombre || !Number.isFinite(kcal) || kcal < 0 || $('#mKcal', d).value === ''){ $('#mErr', d).textContent = 'Pon qué comiste y sus calorías.'; return; }
      agregar({ nombre, porcion: 'porción', kcal }, 1, tiempoDeAhora()); d.close();
    });
  }));
  $('#cHoy', v).addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if(!b) return; const d = dia(); d.comidas = d.comidas.filter((c) => c.id !== b.dataset.q); guardar(); pinta(); });
  buscar(); pinta();
}

/* ═════════ MediTime · medicamentos ═════════ */
const diasPara = (fecha) => { if(!fecha) return null; const a = new Date(fecha + 'T12:00'), b = new Date(); b.setHours(12, 0, 0, 0); return Math.round((a - b) / 864e5); };
function pMeds(v){
  v.innerHTML = `${cab('Medicamentos', 'MediTime', '#salud')}
    <div id="mRenovar"></div>
    <section class="tarjeta"><h2>Hoy</h2><p class="tenue chico" id="mCuenta"></p><ul class="lista" id="mHoy"></ul></section>
    <section class="tarjeta"><h2>Mis medicamentos</h2><ul class="lista" id="mLista"></ul>
      <button class="bt prim ancho" id="mAgregar" style="margin-top:10px">${ico('plus')}Agregar medicamento</button></section>
    <div class="aviso">${ico('info')}<span>VITALIA no cambia dosis ni horarios: apunta lo que te indicó tu médico.</span></div>
    <div class="aviso">${ico('bell')}<span>Avisos en el teléfono a la hora de cada toma: ${pronto}</span></div>`;
  const pinta = () => {
    const ds = dosisDeHoy(), ahora = new Date().getHours() * 60 + new Date().getMinutes();
    $('#mCuenta', v).textContent = ds.length ? `Llevas ${ds.filter((x) => x.tomada).length} de ${ds.length} tomas.` : 'Agrega un medicamento para ver tus tomas de hoy.';
    $('#mHoy', v).innerHTML = ds.map((x) => `<li><button class="mini-bt${x.tomada ? ' hecho' : ''}" data-t="${esc(x.k)}" aria-pressed="${x.tomada}" aria-label="${x.tomada ? 'Desmarcar' : 'Marcar como tomado'}: ${esc(x.m.nombre)} de las ${x.h}">${ico('check')}</button>
      <span class="txt"><b>${x.h} · ${esc(x.m.nombre)}</b><small>${esc(x.m.dosis)}${!x.tomada && minDe(x.h) < ahora - 30 ? ' · <span style="color:var(--vino);font-weight:700">ya pasó la hora</span>' : ''}</small></span></li>`).join('');
    $('#mLista', v).innerHTML = D.meds.length ? D.meds.map((m) => { const dr = diasPara(m.surtir); return `<li><span class="ico azul">${ico('pill')}</span><span class="txt"><b>${esc(m.nombre)}</b><small>${esc(m.dosis)} · ${(m.horas || []).join(', ')}${dr != null ? ` · se acaba ${dr <= 0 ? 'hoy o ya se acabó' : `en ${dr} día${dr === 1 ? '' : 's'}`}` : ''}</small></span>
      <button class="mini-bt" data-e="${m.id}" aria-label="Editar ${esc(m.nombre)}">${ico('pencil')}</button></li>`; }).join('') : '<li><span class="txt tenue">Todavía no hay medicamentos.</span></li>';
    const ren = D.meds.filter((m) => { const d = diasPara(m.surtir); return d != null && d <= 5; });
    $('#mRenovar', v).innerHTML = ren.length ? `<div class="aviso ambar">${ico('bell')}<span>Renueva tu receta o compra: <b>${ren.map((m) => esc(m.nombre)).join(', ')}</b>.</span></div>` : '';
  };
  $('#mHoy', v).addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if(!b) return; const si = b.getAttribute('aria-pressed') !== 'true'; tomar(b.dataset.t, si); pinta(); if(si) brindis('Toma apuntada'); });
  $('#mLista', v).addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if(b) editarMed(D.meds.find((m) => m.id === b.dataset.e), pinta); });
  $('#mAgregar', v).addEventListener('click', () => editarMed(null, pinta));
  pinta();
}
function editarMed(m0, listo){
  const m = m0 || { nombre: '', dosis: '', horas: ['08:00'], surtir: '', notas: '' };
  hoja(`<h2>${m0 ? 'Editar medicamento' : 'Nuevo medicamento'}</h2>
    <label class="campo"><span>Nombre</span><input class="entrada" id="eNom" maxlength="60" value="${esc(m.nombre)}"></label>
    <label class="campo"><span>Dosis indicada por tu médico</span><input class="entrada" id="eDosis" maxlength="80" placeholder="Ej. 1 tableta de 500 mg" value="${esc(m.dosis)}"></label>
    <p class="fuerte" style="font-size:16px;margin:0 0 6px">Horarios</p><div id="eHoras"></div>
    <button class="bt ancho" id="eOtra" style="margin:4px 0 14px">${ico('plus')}Otro horario</button>
    <label class="campo"><span>¿Cuándo se te acaba? (opcional)</span><input class="entrada" id="eSurtir" type="date" value="${esc(m.surtir)}"><small class="ayuda">Te avisamos 5 días antes para renovar la receta.</small></label>
    <label class="campo"><span>Notas (opcional)</span><input class="entrada" id="eNotas" maxlength="120" placeholder="Ej. después de comer" value="${esc(m.notas)}"></label>
    <p class="chico" id="eErr" style="color:var(--vino);min-height:22px;margin:0" role="alert"></p>
    <div class="fila"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Guardar</button></div>
    ${m0 ? `<button class="bt peligro ancho" data-borrar style="margin-top:10px">${ico('trash')}Quitar este medicamento</button>` : ''}`, (d) => {
    const cont = $('#eHoras', d);
    const fila = (h) => { const f = document.createElement('div'); f.className = 'fila'; f.style.marginBottom = '8px'; f.innerHTML = `<input class="entrada" type="time" value="${esc(h)}" aria-label="Horario"><button class="mini-bt quitar" style="flex:none" aria-label="Quitar horario">${ico('x')}</button>`; $('button', f).addEventListener('click', () => { if(cont.children.length > 1) f.remove(); }); cont.append(f); };
    (m.horas.length ? m.horas : ['08:00']).forEach(fila);
    $('#eOtra', d).addEventListener('click', () => { if(cont.children.length < 6) fila('20:00'); });
    let borrar = 0;
    d.addEventListener('click', (e) => {
      if(e.target.closest('[data-cerrar]')) d.close();
      const bb = e.target.closest('[data-borrar]');
      if(bb){ if(Date.now() - borrar < 4000){ D.meds = D.meds.filter((x) => x.id !== m0.id); guardar(); d.close(); listo(); brindis('Medicamento quitado'); } else { borrar = Date.now(); bb.lastChild.textContent = 'Toca otra vez para quitarlo'; } return; }
      if(!e.target.closest('[data-ok]')) return;
      const nombre = $('#eNom', d).value.trim(), dosis = $('#eDosis', d).value.trim();
      const horas = [...new Set($$('input[type=time]', cont).map((i) => i.value).filter(Boolean))].sort();
      const faltan = [!nombre && 'el nombre', !dosis && 'la dosis', !horas.length && 'un horario'].filter(Boolean);
      if(faltan.length){ $('#eErr', d).textContent = 'Falta ' + faltan.join(', ') + '.'; return; }
      const nuevo = { id: m0?.id || nuevoId(), nombre, dosis, horas, surtir: $('#eSurtir', d).value, notas: $('#eNotas', d).value.trim() };
      D.meds = m0 ? D.meds.map((x) => x.id === m0.id ? nuevo : x) : [...D.meds, nuevo];
      guardar(); d.close(); listo(); brindis('Guardado');
    });
  });
}

/* ═════════ MindCare · ánimo, diario y respiración ═════════ */
function pAnimo(v){
  const hoy = leerDia(claveDia());
  v.innerHTML = `${cab('Ánimo', 'MindCare', '#salud')}
    <section class="tarjeta"><h2>¿Cómo te sientes hoy?</h2>
      <div class="caras" id="nCaras">${CARAS.map(([n, t]) => `<button class="cara" data-n="${n}" aria-pressed="${hoy.animo === n}">${ico('animo-' + n)}<span>${t}</span></button>`).join('')}</div>
      <div id="nSemana" style="margin-top:12px"></div></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico">${ico('wind')}</span><h2>Respira conmigo</h2></div>
      <p class="tenue chico">Inhala 4 segundos, sostén 4 y exhala 6. Cuatro veces.</p>
      <div class="respira"><div class="bola" id="nBola" aria-live="polite">Listo</div></div>
      <button class="bt prim ancho" id="nRespira">${ico('wind')}Empezar</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico ambar">${ico('notebook-pen')}</span><h2>Mi diario</h2></div>
      <label class="campo"><span class="oculto">Escribe en tu diario</span><textarea class="entrada" id="nTexto" maxlength="2000" placeholder="¿Qué pasó hoy? ¿Qué te hizo sentir así?"></textarea></label>
      <button class="bt ancho" id="nGuardar">Guardar en mi diario</button><ul class="lista" id="nDiario" style="margin-top:10px"></ul></section>
    <div class="aviso vino">${ico('phone')}<span>Si te sientes en peligro o en crisis, llama a la Línea de la Vida: <a href="tel:8009112000" style="color:inherit;font-weight:800">800 911 2000</a> (gratis, las 24 horas).</span></div>`;
  const semana = () => { const dias = ultimos7(); $('#nSemana', v).innerHTML = barras(dias.map((d) => leerDia(claveDia(d)).animo), dias.map((d) => LETRA[d.getDay()]), { fmt: (x) => CALIDAD[x - 1] || 'sin dato' }); };
  const diario = () => { $('#nDiario', v).innerHTML = D.diario.slice(0, 10).map((e) => `<li><span class="ico ambar">${ico(e.animo ? 'animo-' + e.animo : 'notebook-pen')}</span><span class="txt"><small>${fechaCorta(e.t)}</small><span style="white-space:pre-wrap">${esc(e.texto)}</span></span><button class="mini-bt quitar" data-q="${e.id}" aria-label="Borrar esta nota">${ico('trash')}</button></li>`).join(''); };
  $('#nCaras', v).addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if(!b) return; dia().animo = +b.dataset.n; guardar(); $$('[data-n]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); semana(); brindis('Ánimo apuntado'); });
  $('#nGuardar', v).addEventListener('click', () => { const t = $('#nTexto', v).value.trim(); if(!t){ brindis('Escribe algo primero'); return; } D.diario.unshift({ id: nuevoId(), t: Date.now(), animo: leerDia(claveDia()).animo || 0, texto: t }); D.diario = D.diario.slice(0, 300); guardar(); $('#nTexto', v).value = ''; diario(); brindis('Guardado en tu diario'); });
  $('#nDiario', v).addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if(!b) return; D.diario = D.diario.filter((x) => x.id !== b.dataset.q); guardar(); diario(); });
  /* respiración: la bola crece al inhalar y se encoge al exhalar */
  const bola = $('#nBola', v), bt = $('#nRespira', v); let tm = [], va = false;
  const parar = (txt = 'Listo') => { tm.forEach(clearTimeout); tm = []; va = false; bola.classList.remove('grande'); bola.style.transitionDuration = ''; bola.textContent = txt; bt.lastChild.textContent = 'Empezar'; };
  bt.addEventListener('click', () => {
    if(va){ parar(); return; }
    va = true; bt.lastChild.textContent = 'Detener'; let t = 0;
    for(let r = 0; r < 4; r++){
      tm.push(setTimeout(() => { bola.style.transitionDuration = '4s'; bola.classList.add('grande'); bola.textContent = 'Inhala'; }, t)); t += 4000;
      tm.push(setTimeout(() => { bola.textContent = 'Sostén'; }, t)); t += 4000;
      tm.push(setTimeout(() => { bola.style.transitionDuration = '6s'; bola.classList.remove('grande'); bola.textContent = 'Exhala'; }, t)); t += 6000;
    }
    tm.push(setTimeout(() => parar('¡Muy bien!'), t));
  });
  addEventListener('hashchange', () => parar(), { once: true });
  semana(); diario();
}

/* ═════════ MyHealth · historial de salud ═════════ */
const INDICADORES = {
  peso: { nombre: 'Peso', unidad: 'kg', icono: 'scale', min: 2, max: 400, paso: '0.1' },
  presion: { nombre: 'Presión arterial', unidad: 'mmHg', icono: 'gauge', doble: ['Sistólica (alta)', 'Diastólica (baja)'], min: 30, max: 300, paso: '1' },
  glucosa: { nombre: 'Glucosa', unidad: 'mg/dL', icono: 'droplets', min: 20, max: 700, paso: '1', momento: ['En ayunas', 'Después de comer', 'Otro momento'] },
  pulso: { nombre: 'Frecuencia cardiaca', corto: 'Pulso', unidad: 'lpm', icono: 'heart', min: 20, max: 250, paso: '1' },
};
const valorTxt = (r) => r.tipo === 'presion' ? `${r.valor}/${r.valor2}` : nf.format(r.valor);
function linea(regs){
  if(regs.length < 2) return '';
  const xs = regs.slice(0, 10).reverse(), vs = xs.map((r) => r.valor), lo = Math.min(...vs), hi = Math.max(...vs), W = 300, H = 90, p = 10;
  const pt = (r, i) => `${p + i * (W - 2 * p) / (xs.length - 1)},${H - p - (hi === lo ? .5 : (r.valor - lo) / (hi - lo)) * (H - 2 * p)}`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;margin-top:6px" role="img" aria-label="Tendencia de los últimos registros"><polyline fill="none" stroke="#2463C9" stroke-width="3" stroke-linejoin="round" points="${xs.map(pt).join(' ')}"/>${xs.map((r, i) => `<circle cx="${pt(r, i).split(',')[0]}" cy="${pt(r, i).split(',')[1]}" r="4" fill="#2463C9"/>`).join('')}</svg>`;
}
function pSalud(v){
  v.innerHTML = `${cab('Mi salud', 'MyHealth · tus registros')}
    <div class="modulos" style="margin-bottom:14px">${MODULOS.filter((x) => ['meditime', 'hydrolife', 'sleepcare', 'steptrack', 'mindcare', 'nutriscan'].includes(x.id)).map((x) => `<a class="modulo" href="${x.ruta}"><span class="ico ${x.cls}">${ico(x.icono)}</span><span>${x.que}<small>${x.nombre}</small></span></a>`).join('')}</div>
    <div class="seccion">Indicadores</div>
    <div class="rejilla" id="hTiles"></div>
    <section class="tarjeta"><h2>Historial</h2><div class="opciones" id="hTipos" style="margin-bottom:6px">${Object.entries(INDICADORES).map(([k, x], i) => `<button class="op" data-k="${k}" aria-pressed="${i === 0}">${x.corto || x.nombre.split(' ')[0]}</button>`).join('')}</div>
      <div id="hGraf"></div><ul class="lista" id="hLista"></ul></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico">${ico('calendar')}</span><h2>Consultas y reportes</h2>${pronto}</div><p class="tenue">Tus citas médicas y reportes en PDF para llevarle a tu médico.</p></section>
    <div class="aviso">${ico('info')}<span>Comparte estos datos con tu médico. VITALIA guarda tus registros, no da diagnósticos.</span></div>`;
  let tipo = 'peso';
  const tiles = () => { $('#hTiles', v).innerHTML = Object.entries(INDICADORES).map(([k, x]) => { const u = D.indicadores.find((r) => r.tipo === k); return `<button class="mini" data-nuevo="${k}" style="text-align:left;border:0;font:inherit;cursor:pointer"><span class="ico vino">${ico(x.icono)}</span><b class="num">${u ? valorTxt(u) : '—'}</b><small>${x.nombre} · ${x.unidad}</small><small>${u ? fechaCorta(u.t) : 'Toca para apuntar'}</small></button>`; }).join(''); };
  const hist = () => {
    const regs = D.indicadores.filter((r) => r.tipo === tipo), x = INDICADORES[tipo];
    $('#hGraf', v).innerHTML = linea(regs);
    $('#hLista', v).innerHTML = regs.length ? regs.slice(0, 20).map((r) => `<li><span class="txt"><b class="num">${valorTxt(r)} ${x.unidad}</b><small>${fechaCorta(r.t)}${r.momento ? ' · ' + esc(r.momento) : ''}${r.nota ? ' · ' + esc(r.nota) : ''}</small></span><button class="mini-bt quitar" data-q="${r.id}" aria-label="Borrar registro">${ico('trash')}</button></li>`).join('')
      : `<li><span class="txt tenue">Sin registros de ${x.nombre.toLowerCase()}.</span><button class="bt" data-nuevo="${tipo}">${ico('plus')}Apuntar</button></li>`;
  };
  const nuevo = (k) => { const x = INDICADORES[k]; hoja(`<h2>${x.nombre}</h2>
      ${x.doble ? `<div class="fila">${x.doble.map((t, i) => `<label class="campo"><span>${t}</span><input class="entrada" id="iV${i}" type="number" inputmode="numeric" min="${x.min}" max="${x.max}"></label>`).join('')}</div>`
        : `<label class="campo"><span>Valor (${x.unidad})</span><input class="entrada" id="iV0" type="number" inputmode="decimal" step="${x.paso}" min="${x.min}" max="${x.max}"></label>`}
      ${x.momento ? `<div class="opciones" id="iM" style="margin-bottom:14px">${x.momento.map((t, i) => `<button class="op" aria-pressed="${i === 0}" data-m="${t}">${t}</button>`).join('')}</div>` : ''}
      <label class="campo"><span>Nota (opcional)</span><input class="entrada" id="iNota" maxlength="120"></label>
      <p class="chico" id="iErr" style="color:var(--vino);min-height:22px;margin:0" role="alert"></p>
      <div class="fila"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Guardar</button></div>`, (d) => {
    let mom = x.momento?.[0] || '';
    d.addEventListener('click', (e) => {
      const bm = e.target.closest('[data-m]'); if(bm){ mom = bm.dataset.m; $$('[data-m]', d).forEach((y) => y.setAttribute('aria-pressed', String(y === bm))); }
      if(e.target.closest('[data-cerrar]')) d.close();
      if(!e.target.closest('[data-ok]')) return;
      const val = (i) => { const el = $('#iV' + i, d), n = Number(el?.value); return el && el.value !== '' && Number.isFinite(n) && n >= x.min && n <= x.max ? n : null; };
      const a = val(0), b = x.doble ? val(1) : 0;
      if(a == null || b == null){ $('#iErr', d).textContent = `Pon un valor entre ${x.min} y ${x.max}.`; return; }
      D.indicadores.unshift({ id: nuevoId(), tipo: k, valor: a, valor2: x.doble ? b : undefined, momento: mom, nota: $('#iNota', d).value.trim(), t: Date.now() });
      guardar(); d.close(); tipo = k; $$('[data-k]', v).forEach((y) => y.setAttribute('aria-pressed', String(y.dataset.k === k))); tiles(); hist(); brindis('Guardado');
    });
  }); };
  v.addEventListener('click', (e) => {
    const bn = e.target.closest('[data-nuevo]'); if(bn){ nuevo(bn.dataset.nuevo); return; }
    const bk = e.target.closest('[data-k]'); if(bk){ tipo = bk.dataset.k; $$('[data-k]', v).forEach((y) => y.setAttribute('aria-pressed', String(y === bk))); hist(); return; }
    const bq = e.target.closest('[data-q]'); if(bq){ D.indicadores = D.indicadores.filter((r) => r.id !== bq.dataset.q); guardar(); tiles(); hist(); }
  });
  tiles(); hist();
}

/* ═════════ FamilyCare + SafeLocation ═════════ */
const soloDigitos = (t) => String(t || '').replace(/\D/g, '');
const wa = (tel, txt) => { let n = soloDigitos(tel); if(n.length === 10) n = '52' + n; return `https://wa.me/${n}?text=${encodeURIComponent(txt)}`; };
function pFamilia(v){
  v.innerHTML = `${cab('Familia', 'FamilyCare y SafeLocation')}
    <section class="tarjeta"><div class="t-cab"><span class="ico vino">${ico('siren')}</span><h2>Mandar mi ubicación</h2></div>
      <p class="tenue">Manda dónde estás a tus contactos de confianza. Sólo cuando tú lo pides.</p>
      <button class="bt prim ancho" id="fUbic" style="margin-top:12px">${ico('navigation')}Mandar mi ubicación</button><div id="fUbicRes"></div></section>
    <section class="tarjeta"><h2>Contactos de emergencia</h2><ul class="lista" id="fLista"></ul>
      <button class="bt ancho" id="fAgregar" style="margin-top:10px">${ico('plus')}Agregar contacto</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('users')}</span><h2>Cuidar en familia</h2>${pronto}</div>
      <ul class="lista"><li>${ico('shield-check')}<span class="txt">Compartir con un familiar sólo lo que tú elijas (medicamentos, presión, glucosa).</span></li>
      <li>${ico('bell')}<span class="txt">Que tu cuidador reciba un aviso si no marcaste una toma.</span></li>
      <li>${ico('map-pin')}<span class="txt">Alerta de emergencia con tu ubicación en vivo.</span></li></ul></section>`;
  const lista = () => { $('#fLista', v).innerHTML = D.contactos.length ? D.contactos.map((c) => `<li><span class="ico azul">${ico('user')}</span><span class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.parentesco)} · ${esc(c.tel)}</small></span>
      <a class="mini-bt" href="tel:${soloDigitos(c.tel)}" aria-label="Llamar a ${esc(c.nombre)}">${ico('phone')}</a><a class="mini-bt" href="${wa(c.tel, 'Hola, te escribo desde VITALIA 360.')}" target="_blank" rel="noopener" aria-label="WhatsApp a ${esc(c.nombre)}">${ico('message-circle')}</a>
      <button class="mini-bt quitar" data-q="${c.id}" aria-label="Quitar a ${esc(c.nombre)}">${ico('trash')}</button></li>`).join('') : '<li><span class="txt tenue">Agrega a alguien de confianza para llamarle o mandarle tu ubicación de un toque.</span></li>'; };
  $('#fLista', v).addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if(!b) return; D.contactos = D.contactos.filter((c) => c.id !== b.dataset.q); guardar(); lista(); });
  $('#fAgregar', v).addEventListener('click', () => hoja(`<h2>Nuevo contacto</h2>
      <label class="campo"><span>Nombre</span><input class="entrada" id="cNom" maxlength="40" autocomplete="off"></label>
      <label class="campo"><span>Parentesco</span><input class="entrada" id="cPar" maxlength="30" placeholder="Ej. hija, vecino"></label>
      <label class="campo"><span>Teléfono (10 dígitos)</span><input class="entrada" id="cTel" type="tel" inputmode="tel" maxlength="20"></label>
      <p class="chico" id="cErr" style="color:var(--vino);min-height:22px;margin:0" role="alert"></p>
      <div class="fila"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Guardar</button></div>`, (d) => {
    d.addEventListener('click', (e) => {
      if(e.target.closest('[data-cerrar]')) d.close();
      if(!e.target.closest('[data-ok]')) return;
      const nombre = $('#cNom', d).value.trim(), tel = $('#cTel', d).value.trim();
      const faltan = [!nombre && 'el nombre', soloDigitos(tel).length < 10 && 'un teléfono de 10 dígitos'].filter(Boolean);
      if(faltan.length){ $('#cErr', d).textContent = 'Falta ' + faltan.join(' y ') + '.'; return; }
      D.contactos.push({ id: nuevoId(), nombre, parentesco: $('#cPar', d).value.trim() || 'Contacto', tel }); guardar(); d.close(); lista(); brindis('Contacto guardado');
    });
  }));
  $('#fUbic', v).addEventListener('click', () => {
    const res = $('#fUbicRes', v), bt = $('#fUbic', v);
    if(!navigator.geolocation){ res.innerHTML = `<div class="aviso vino">${ico('info')}<span>Este teléfono no deja saber la ubicación.</span></div>`; return; }
    bt.disabled = true; bt.lastChild.textContent = 'Buscando dónde estás…';
    navigator.geolocation.getCurrentPosition((p) => {
      bt.disabled = false; bt.lastChild.textContent = 'Mandar mi ubicación';
      const url = `https://maps.google.com/?q=${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`, txt = `Esta es mi ubicación ahora (VITALIA 360): ${url}`;
      res.innerHTML = `<p class="chico tenue" style="margin:12px 0 8px">Tu ubicación está lista. ¿A quién se la mandas?</p>
        ${D.contactos.map((c) => `<a class="bt ancho" style="margin-bottom:8px" href="${wa(c.tel, txt)}" target="_blank" rel="noopener">${ico('message-circle')}${esc(c.nombre)} por WhatsApp</a>`).join('')}
        ${navigator.share ? `<button class="bt ancho" id="fCompartir">${ico('navigation')}Otra app</button>` : `<a class="bt ancho" href="${url}" target="_blank" rel="noopener">${ico('map-pin')}Ver en el mapa</a>`}`;
      $('#fCompartir', res)?.addEventListener('click', () => navigator.share({ title: 'Mi ubicación', text: txt }).catch(() => {}));
    }, () => { bt.disabled = false; bt.lastChild.textContent = 'Mandar mi ubicación'; res.innerHTML = `<div class="aviso vino">${ico('info')}<span>No pudimos saber dónde estás. Revisa que la ubicación esté activada para el navegador.</span></div>`; }, { enableHighAccuracy: true, timeout: 15000 });
  });
  lista();
}

/* ═════════ Perfil y privacidad ═════════ */
const AVISO = `<div class="chico" style="line-height:1.55">
  <p><b>Responsable:</b> VITALIA 360 (versión de demostración). Contacto: ______________.</p>
  <p><b>Qué datos usa:</b> nombre, edad, preferencias de alimentación, alergias, hábitos (agua, sueño, pasos, ánimo), medicamentos, indicadores de salud y contactos de emergencia. Los datos de salud son <b>datos personales sensibles</b> (Ley Federal de Protección de Datos Personales en Posesión de los Particulares).</p>
  <p><b>Para qué:</b> sólo para mostrarte tus registros, recordatorios y resúmenes dentro de la app.</p>
  <p><b>Dónde se guardan:</b> en esta versión, <b>sólo en tu teléfono</b>. No se mandan a ningún servidor ni se comparten con nadie. Tu ubicación sólo se usa cuando tú tocas «Mandar mi ubicación».</p>
  <p><b>Tus derechos ARCO</b> (acceso, rectificación, cancelación y oposición): puedes ver y corregir todo en la app, descargar una copia de tus datos y borrarlos por completo desde Perfil.</p>
  <p><b>Importante:</b> VITALIA 360 es una herramienta de organización y bienestar. No da diagnósticos, no cambia dosis y no sustituye la atención médica.</p></div>`;
function pPrivacidad(v){ v.innerHTML = `${cab('Aviso de privacidad', '', '#perfil')}<section class="tarjeta">${AVISO}</section>`; }
function pPerfil(v){
  const p = D.perfil;
  v.innerHTML = `${cab('Perfil', 'Tus datos, metas y privacidad')}
    <section class="tarjeta"><h2>Tus datos</h2>${formPerfil(p)}<button class="bt prim ancho" id="pGuardar">Guardar cambios</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico">${ico('shield-check')}</span><h2>Privacidad</h2></div>
      <p class="tenue chico" style="margin-bottom:12px">Tus datos se guardan sólo en este teléfono. Aceptaste el aviso el ${new Date(p.consentimiento || Date.now()).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      <a class="bt ancho" href="#privacidad" style="margin-bottom:10px">${ico('lock')}Aviso de privacidad</a>
      <button class="bt ancho" id="pDescargar" style="margin-bottom:10px">${ico('download')}Descargar mis datos</button>
      <button class="bt peligro ancho" id="pBorrar">${ico('trash')}<span>Borrar todos mis datos</span></button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico ambar">${ico('sparkles')}</span><h2>Tu plan</h2></div>
      <p><b>Gratuito:</b> hábitos, medicamentos, agua, pasos, sueño e historial básico.</p>
      <p class="tenue" style="margin-top:6px"><b>Premium</b> ${pronto}: menús con VITALIA AI, reportes avanzados, familia ampliada y conexión con relojes y básculas.</p></section>
    ${PIE}<p class="pie">Demo · versión 1.0</p>`;
  $('#pGuardar', v).addEventListener('click', () => {
    const n = leerPerfil(v);
    if(!n.nombre){ brindis('Pon tu nombre'); $('#fNombre', v).focus(); return; }
    D.perfil = { ...p, ...n }; guardar(); brindis('Cambios guardados');
  });
  $('#pDescargar', v).addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2)], { type: 'application/json' }));
    a.download = `vitalia-mis-datos-${claveDia()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); brindis('Descargando tus datos');
  });
  let pidio = 0;
  $('#pBorrar', v).addEventListener('click', (e) => {
    const b = e.currentTarget;
    if(Date.now() - pidio > 4000){ pidio = Date.now(); b.lastChild.textContent = 'Toca otra vez para borrar todo'; setTimeout(() => { if(b.isConnected) b.lastChild.textContent = 'Borrar todos mis datos'; }, 4000); return; }
    D = VACIO(); try{ localStorage.removeItem(LLAVE); }catch{} if(location.hash) location.hash = ''; else ir();
  });
}

/* ═════════ Próximamente ═════════ */
function pPronto(v, id){
  const x = MODULOS.find((m) => m.id === id && m.pronto) || MODULOS.find((m) => m.id === 'vitaliaai'), p = D.perfil;
  v.innerHTML = `${cab(x.nombre, x.que, '#inicio')}
    <section class="tarjeta" style="text-align:center"><span class="ico ${x.cls}" style="width:72px;height:72px;margin:6px auto 12px;border-radius:22px">${ico(x.icono)}</span>
      ${pronto}<p style="margin-top:12px">${esc(x.desc)}</p></section>
    ${x.id === 'vitaliaai' ? `<section class="tarjeta"><h2>Ya guardamos tus preferencias</h2>
      <ul class="lista"><li><span class="txt"><small>Objetivo</small><b>${esc(p.objetivo)}</b></span></li><li><span class="txt"><small>No consumes</small><b>${esc(p.noConsume || 'Nada indicado')}</b></span></li>
      <li><span class="txt"><small>Alergias</small><b>${esc(p.alergias || 'Ninguna indicada')}</b></span></li><li><span class="txt"><small>Actividad</small><b>${esc(p.actividad)}</b></span></li></ul></section>
      <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('shield-check')}</span><h2>Lo que VITALIA AI nunca hará</h2></div>
      <ul class="lista">${['Diagnosticar enfermedades.', 'Cambiar dosis de medicamentos.', 'Recomendar suspender un tratamiento.', 'Prometer resultados exactos de glucosa o de peso.'].map((t) => `<li>${ico('x')}<span class="txt">${t}</span></li>`).join('')}</ul>
      <p class="chico tenue" style="margin-top:8px">Con diabetes, enfermedad renal, embarazo o trastornos de la conducta alimentaria, un profesional de la salud revisa las recomendaciones.</p></section>` : ''}${PIE}`;
}

/* ── arranque ── */
ir();
if('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
