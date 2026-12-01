/* VITALIA 360 · demo para presentar (Grupo Mazi, diciembre 2026).
   Una sola página para el teléfono. Funciona de verdad lo básico: agua, sueño (con seguimiento por sonido), pasos,
   medicamentos, comida (tabla de alimentos), ánimo y respiración, indicadores de salud, contactos de emergencia y
   ubicación, perfil y privacidad. Lo complicado (foto de alimentos, VITALIA AI, mapa, tienda, rutinas con video,
   familia en vivo, avisos al teléfono) sale como «Próximamente».

   El diseño (pedido por Carlos el 1 de diciembre: «que nada aparezca de la nada, sino que salga de algo más»):
   · apertura con el logo que se dibuja y vuela a su lugar en la app;
   · al tocar un módulo, su tarjeta se convierte en el encabezado de la pantalla nueva (View Transitions) y al
     regresar vuelve a ser tarjeta; adelante entra por la derecha y atrás por la izquierda;
   · en el carrusel y en la barra de abajo, lo elegido crece y lo de al lado se achica;
   · lo que tocas crece; las piezas de cada pantalla suben en cascada; las hojas salen de abajo.

   Los datos se guardan SÓLO en este teléfono (localStorage): la demo no manda datos de salud a ningún servidor.
   Cero parpadeo: tocar algo cambia sólo lo que cambió; cada pantalla se arma una vez al entrar. */
import { ICONOS } from './iconos.js';
import { nuevaGrabadora, reloj, rutaHospital } from './emergencia.js';
import { ALIMENTOS } from './alimentos.js';
import { Oido, estimarEtapas, calidad, nocheDeEjemplo, reclasificar, ETAPAS, ORDEN_ETAPAS } from './sueno.js';
import { pFit, pMapa, pTienda, pConsultas, icsMedicinas, bajarICS, podometro, conectarBLE } from './mas.js';
import { conCuenta, usuarioCuenta, cerrarSesion, achicar, leerPlato, preguntar, hojaCuenta } from './ia.js';
import { caloriasDia, menuDelDia, totalDia, costoDia, listaSuper, semilla, alimento, TIEMPOS_MENU } from './menus.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;
const sinAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nf = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const n0 = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ── el logo: una V de dos hojas con la línea del pulso y el aro de 360°. Cada copia con ids propios ── */
let nLogo = 0;
function logo(){
  const k = 'vl' + (++nLogo);
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs>
    <linearGradient id="${k}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5FD9B5"/><stop offset=".55" stop-color="#2BA88A"/><stop offset="1" stop-color="#2463C9"/></linearGradient>
    <linearGradient id="${k}i" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#8BE3C4"/><stop offset="1" stop-color="#1F9A7C"/></linearGradient>
    <linearGradient id="${k}d" x1="1" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#6FA8F5"/><stop offset="1" stop-color="#2463C9"/></linearGradient></defs>
    <path class="vl-aro" d="M 163.5 48.5 A 84 84 0 1 0 184 100" fill="none" stroke="url(#${k}a)" stroke-width="11" stroke-linecap="round"/>
    <circle class="vl-punto" cx="179.4" cy="72.7" r="6.5" fill="#2BA88A"/>
    <path class="vl-hoja vl-hoja-i" d="M100 160 C 66 140, 42 104, 50 56 C 84 68, 104 106, 100 160 Z" fill="url(#${k}i)"/>
    <path class="vl-hoja vl-hoja-d" d="M100 160 C 134 140, 158 104, 150 56 C 116 68, 96 106, 100 160 Z" fill="url(#${k}d)"/>
    <path class="vl-vena" d="M100 152 C 88 120, 74 94, 58 68 M100 152 C 112 120, 126 94, 142 68" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>
    <path class="vl-pulso" d="M34 112 H72 L82 92 L95 134 L108 80 L118 112 H166" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/* ── los datos, sólo en este teléfono ── */
const LLAVE = 'vitalia360';
const VACIO = () => ({ v: 1, perfil: null, dias: {}, sueno: [], meds: [], indicadores: [], diario: [], contactos: [], nocheActual: null });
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
const hhmm = (t) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const minDe = (h) => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
const durTxt = (min) => { const m = Math.round(min), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const meta = () => ({ agua: 8, sueno: 8, pasos: 6000, ...(D.perfil?.metas || {}) });

let tBrindis;
function brindis(t){ const b = $('#brindis'); b.textContent = t; b.classList.add('si'); clearTimeout(tBrindis); tBrindis = setTimeout(() => b.classList.remove('si'), 2400); }

/* los números cuentan hasta su valor (sólo en encabezados: lo que se lee para trabajar sale ya puesto) */
function contar(el, hasta, fmt = (x) => n0.format(x), ms = 900){
  if(reducido || !hasta){ el.textContent = fmt(hasta); return; }
  const t0 = performance.now();
  const f = (t) => { const u = cl((t - t0) / ms), e = 1 - Math.pow(1 - u, 3); el.textContent = fmt(u < 1 ? hasta * e : hasta); if(u < 1 && el.isConnected) requestAnimationFrame(f); };
  el.textContent = fmt(0); requestAnimationFrame(f);
}

/* ── los módulos del proyecto ── */
const MODULOS = [
  { id: 'nutriscan', nombre: 'NutriScan', que: 'Comida y nutrientes', icono: 'salad', cls: 'verde', g: 'comida', ruta: '#escanear' },
  { id: 'meditime', nombre: 'MediTime', que: 'Medicinas', icono: 'pill', cls: 'morado', g: 'meds', ruta: '#meds' },
  { id: 'hydrolife', nombre: 'HydroLife', que: 'Agua', icono: 'droplet', cls: 'azul', g: 'agua', ruta: '#agua' },
  { id: 'sleepcare', nombre: 'SleepCare', que: 'Sueño', icono: 'moon-star', cls: 'morado', g: 'sueno', ruta: '#sueno' },
  { id: 'steptrack', nombre: 'StepTrack', que: 'Pasos y actividad', icono: 'footprints', cls: 'verde', g: 'pasos', ruta: '#pasos' },
  { id: 'mindcare', nombre: 'MindCare', que: 'Ánimo y respiración', icono: 'brain', cls: 'ambar', g: 'animo', ruta: '#animo' },
  { id: 'myhealth', nombre: 'MyHealth', que: 'Historial de salud', icono: 'heart-pulse', cls: 'vino', g: 'salud', ruta: '#salud' },
  { id: 'familycare', nombre: 'FamilyCare', que: 'Contactos y apoyo', icono: 'users', cls: 'azul', g: 'familia', ruta: '#familia' },
  { id: 'safelocation', nombre: 'SafeLocation', que: 'Mandar mi ubicación', icono: 'navigation', cls: 'vino', g: 'familia', ruta: '#familia' },
  { id: 'vitaliaai', nombre: 'VITALIA AI', que: 'Menús y preguntas', icono: 'sparkles', cls: 'ambar', g: 'ai', ruta: '#ai',
    desc: 'Menús diarios o semanales, desayunos, comidas, cenas y colaciones, sustituciones de alimentos, nutrientes aproximados y tu lista del súper, según tus gustos, alergias y presupuesto.' },
  { id: 'healthmap', nombre: 'HealthMap', que: 'Servicios cercanos', icono: 'map-pin', cls: 'vino', g: 'salud', ruta: '#mapa',
    desc: 'Clínicas, hospitales, farmacias, nutriólogos, psicólogos y centros especializados cerca de ti, con su ubicación y contacto.' },
  { id: 'fitlife', nombre: 'FitLife', que: 'Rutinas de ejercicio', icono: 'dumbbell', cls: 'verde', g: 'pasos', ruta: '#fit',
    desc: 'Rutinas para casa o gimnasio con videos de cada ejercicio, adaptadas a tu condición física, y tu avance semana a semana.' },
  { id: 'vitashop', nombre: 'VitaShop', que: 'Tienda de bienestar', icono: 'shopping-bag', cls: 'ambar', g: 'ai', ruta: '#tienda',
    desc: 'Productos de alimentación, higiene, ejercicio y monitoreo de salud que respetan lo que tú indicas que no consumes. Las promociones siempre van marcadas como tales.' },
];
const rutaMod = (x) => x.ruta;
const vtMod = (x) => x.ruta.slice(1);

/* ═════════ armazón: rutas, barra de abajo y transiciones ═════════ */
const PESTANAS = [['inicio', 'house', 'Inicio'], ['escanear', 'scan-line', 'Escanear'], ['salud', 'heart-pulse', 'Mi salud'], ['familia', 'users', 'Familia'], ['perfil', 'user', 'Perfil']];
const PESTANA_DE = { agua: 'salud', sueno: 'salud', pasos: 'salud', meds: 'salud', animo: 'salud', consultas: 'salud', ai: 'inicio', mapa: 'inicio', fit: 'inicio', tienda: 'inicio', pronto: 'inicio', privacidad: 'perfil' };
const RUTAS = { inicio: pInicio, escanear: pComida, salud: pSalud, familia: pFamilia, perfil: pPerfil, agua: pAgua, sueno: pSueno, pasos: pPasos, meds: pMeds, animo: pAnimo, pronto: pPronto, privacidad: pPrivacidad,
  ai: (v) => pAI(v), mapa: (v) => pMapa(v, H()), fit: (v) => pFit(v, H()), tienda: (v) => pTienda(v, H()), consultas: (v) => pConsultas(v, H()) };
const iPest = (r) => PESTANAS.findIndex((p) => p[0] === r);
const rutaDe = (h) => { const r = (h || '').slice(1).split('/')[0]; return RUTAS[r] ? r : 'inicio'; };
let rutaActual = null, rutaPrevia = null, fuenteVT = null;

function vistaNueva(){ const v = document.createElement('main'); v.id = 'vista'; v.tabIndex = -1; $('#vista').replaceWith(v); return v; }
/* el botón de regresar lleva a donde venías; si llegaste directo, a la pestaña de la que cuelga */
const vuelta = (padre) => '#' + (rutaPrevia && rutaPrevia !== rutaActual && RUTAS[rutaPrevia] ? rutaPrevia : padre);

function ir(){
  const [r, arg] = location.hash.slice(1).split('/');
  const barra = $('#barra');
  if(!D.perfil){ barra.hidden = true; rutaActual = null; pBienvenida(vistaNueva()); return; }
  const ruta = RUTAS[r] ? r : 'inicio';
  if(ruta !== rutaActual){ rutaPrevia = rutaActual; rutaActual = ruta; }
  const v = vistaNueva();
  RUTAS[ruta](v, arg ? decodeURIComponent(arg) : '');
  barra.hidden = false;
  pintarBarra(PESTANA_DE[ruta] || ruta);
  /* las piezas de abajo del encabezado suben en cascada */
  if(!reducido) $$(':scope > :not(.hero):not(.sup):not(.saludo)', v).slice(0, 9).forEach((e, i) => { e.classList.add('sube'); e.style.setProperty('--i', i); });
  scrollTo(0, 0); v.focus({ preventScroll: true });
}

function pintarBarra(tab){
  const barra = $('#barra');
  if(!$('a', barra)) barra.innerHTML = '<span class="burbuja" aria-hidden="true"></span>' + PESTANAS.map(([id, i, t]) => `<a href="#${id}" data-tab="${id}">${ico(i)}<span>${t}</span></a>`).join('');
  const as = $$('a', barra), act = as.findIndex((a) => a.dataset.tab === tab);
  as.forEach((a, i) => {
    const on = i === act; a.classList.toggle('activo', on);
    if(on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    const d = Math.abs(i - act); a.style.transform = act < 0 ? '' : `scale(${on ? 1.1 : d === 1 ? .9 : .96})`;
  });
  moverBurbuja();
}
function moverBurbuja(){
  const barra = $('#barra'), b = $('.burbuja', barra), a = $('a.activo', barra);
  if(!b) return;
  if(!a){ b.style.width = '0px'; return; }
  b.style.width = a.offsetWidth + 'px'; b.style.transform = `translateX(${a.offsetLeft}px)`;
}
addEventListener('resize', moverBurbuja);

/* la tarjeta que tocas se vuelve el encabezado de la pantalla nueva */
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); fuenteVT = a ? (a.closest('[data-vt]') || null) : null; }, true);
const limpiarVT = () => $$('[style*="view-transition-name"]').forEach((e) => { e.style.viewTransitionName = ''; });
const enPantalla = (e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
function cambiar(){
  const nueva = rutaDe(location.hash), vieja = rutaActual, fuente = fuenteVT; fuenteVT = null;
  const pv = iPest(vieja), pn = iPest(nueva);
  const atras = vieja != null && ((pn >= 0) !== (pv >= 0) ? pn >= 0 : pn >= 0 && pn < pv);
  if(reducido || !D.perfil || vieja == null || nueva === vieja){ ir(); return; }
  if(!document.startViewTransition){ ir(); document.documentElement.classList.toggle('atras', atras); document.documentElement.classList.remove('entra'); void document.body.offsetWidth; document.documentElement.classList.add('entra'); return; }
  document.documentElement.classList.toggle('atras', atras);
  limpiarVT();
  const origen = fuente && fuente.isConnected && enPantalla(fuente) ? fuente : atras ? $('#vista .hero') : null;
  if(origen) origen.style.viewTransitionName = 'hero';
  const vt = document.startViewTransition(() => {
    ir();
    if(!origen) return;
    const destino = atras ? $(`#vista [data-vt="${vieja}"]`) : $('#vista .hero');
    if(destino && enPantalla(destino)) destino.style.viewTransitionName = 'hero';
  });
  vt.ready.catch(() => {}); vt.finished.then(limpiarVT, limpiarVT);
}
addEventListener('hashchange', cambiar);

/* ── piezas comunes ── */
const PIE = '<p class="pie">VITALIA 360 es una herramienta de apoyo y organización. No sustituye la consulta médica, el diagnóstico ni los tratamientos indicados por profesionales de la salud.</p>';
const pronto = '<span class="pronto">Próximamente</span>';
const cabHero = ({ g, eti, titulo, icono, atras = '', grande = '', sub = '', cls = '' }) => `<section class="hero ${cls}" style="background:var(--g-${g})">${cls.includes('noche') ? '<div class="estrellas"></div>' : ''}
  <div class="arriba">${atras ? `<a class="atras" href="${atras}" aria-label="Regresar">${ico('chevron-left')}</a>` : ''}<div><div class="eti">${eti}</div><h1>${titulo}</h1></div><span class="ico-h">${ico(icono)}</span></div>
  ${grande ? `<div class="grande num">${grande}</div>` : ''}${sub ? `<p>${sub}</p>` : ''}</section>`;
const sup = () => `<div class="sup"><div class="marca"><span class="logo" data-logo>${logo()}</span><span>VITALIA <b>360</b></span></div><a class="yo" href="#perfil" aria-label="Mi perfil">${esc((D.perfil?.nombre || '?').charAt(0).toUpperCase())}</a></div>`;

function hoja(html, alMontar){
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="hoja">${html}</div>`;
  document.body.append(d);
  /* se va hacia abajo, como llegó */
  const cerrarOriginal = d.close.bind(d);
  d.close = (v) => { if(reducido || !d.open){ cerrarOriginal(v); return; } d.classList.add('cierra'); setTimeout(() => cerrarOriginal(v), 200); };
  d.addEventListener('close', () => d.remove());
  d.addEventListener('cancel', (e) => { e.preventDefault(); d.close(); });
  d.addEventListener('click', (e) => { if(e.target === d) d.close(); });
  alMontar?.(d);
  d.showModal();
  return d;
}

function barras(valores, etiquetas, { hoy = true, fmt = (x) => n0.format(x) } = {}){
  const max = Math.max(1, ...valores);
  return `<div class="barras" role="img" aria-label="${esc(valores.map((v, i) => `${etiquetas[i]}: ${fmt(v)}`).join(', '))}">${valores.map((v, i) =>
    `<div><i class="${hoy && i === valores.length - 1 ? 'hoy' : ''}" style="--i:${i};height:${Math.max(2, Math.round(v / max * 100))}%"></i><small>${etiquetas[i]}</small></div>`).join('')}</div>`;
}
const anillo = (r, grosor, fondo, color, id = '') => { const C = 2 * Math.PI * r; return `<circle cx="${r + grosor}" cy="${r + grosor}" r="${r}" fill="none" stroke="${fondo}" stroke-width="${grosor}"/><circle class="arco"${id ? ` id="${id}"` : ''} cx="${r + grosor}" cy="${r + grosor}" r="${r}" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}"/>`; };
const llenarAnillo = (el, frac) => { const C = Number(el.getAttribute('stroke-dasharray')); requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute('stroke-dashoffset', (C * (1 - cl(frac))).toFixed(1)))); };

/* ═════════ Bienvenida (tres pasos) y perfil ═════════ */
const ACTIVIDAD = ['Poca', 'Moderada', 'Mucha'];
const OBJETIVO = ['Mejorar mis hábitos', 'Mantener mi peso', 'Bajar de peso', 'Subir de peso', 'Orientación para comer mejor'];
const SEXO = ['Mujer', 'Hombre', 'Prefiero no decir'];
const PRESUPUESTO = ['Normal', 'Económico'];
const sel = (id, ops, v) => `<select class="entrada" id="${id}">${ops.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
const perfilTu = (p = {}) => `<label class="campo"><span>¿Cómo te llamas?</span><input class="entrada" id="fNombre" autocomplete="given-name" maxlength="40" value="${esc(p.nombre)}"></label>
  <div class="fila"><label class="campo"><span>Edad</span><input class="entrada" id="fEdad" type="number" inputmode="numeric" min="1" max="120" value="${esc(p.edad)}"></label>
  <label class="campo"><span>Actividad física</span>${sel('fActividad', ACTIVIDAD, p.actividad || 'Moderada')}</label></div>
  <label class="campo"><span>Tu objetivo</span>${sel('fObjetivo', OBJETIVO, p.objetivo || OBJETIVO[0])}</label>
  <div class="fila"><label class="campo"><span>Peso (kg)</span><input class="entrada" id="fPeso" type="number" inputmode="decimal" min="25" max="300" step="0.1" value="${esc(p.peso)}"></label>
  <label class="campo"><span>Estatura (cm)</span><input class="entrada" id="fEstatura" type="number" inputmode="numeric" min="100" max="230" value="${esc(p.estatura)}"></label></div>
  <label class="campo"><span>Sexo</span>${sel('fSexo', SEXO, p.sexo || 'Prefiero no decir')}<small class="ayuda">Sólo para calcular tus calorías del día.</small></label>`;
const perfilComida = (p = {}) => `<label class="campo"><span>Alimentos que no consumes</span><input class="entrada" id="fNo" maxlength="160" placeholder="Ej. lácteos, carne de cerdo" value="${esc(p.noConsume)}"><small class="ayuda">Sepáralos con comas.</small></label>
  <label class="campo"><span>Alergias o intolerancias</span><input class="entrada" id="fAlergias" maxlength="160" placeholder="Ej. cacahuate, gluten" value="${esc(p.alergias)}"></label>
  <label class="campo"><span>Presupuesto para tus menús</span>${sel('fPresupuesto', PRESUPUESTO, p.presupuesto || 'Normal')}</label>`;
const perfilMetas = (p = {}) => { const m = { agua: 8, sueno: 8, pasos: 6000, ...(p.metas || {}) };
  return `<div class="fila"><label class="campo"><span>Meta de agua</span><input class="entrada" id="fMAgua" type="number" inputmode="numeric" min="1" max="20" value="${m.agua}"><small class="ayuda">Vasos de 250 ml</small></label>
  <label class="campo"><span>Meta de sueño</span><input class="entrada" id="fMSueno" type="number" inputmode="decimal" min="4" max="12" step="0.5" value="${m.sueno}"><small class="ayuda">Horas</small></label></div>
  <label class="campo"><span>Meta de pasos al día</span><input class="entrada" id="fMPasos" type="number" inputmode="numeric" min="500" max="40000" step="500" value="${m.pasos}"></label>`; };
function leerPerfil(v){
  const num = (id, def, a, b) => { const x = Number($(id, v).value); return Number.isFinite(x) && x >= a && x <= b ? x : def; };
  return { nombre: $('#fNombre', v).value.trim().slice(0, 40), edad: $('#fEdad', v).value ? num('#fEdad', '', 1, 120) : '',
    actividad: $('#fActividad', v).value, objetivo: $('#fObjetivo', v).value,
    noConsume: $('#fNo', v).value.trim(), alergias: $('#fAlergias', v).value.trim(),
    peso: $('#fPeso', v).value ? num('#fPeso', '', 25, 300) : '', estatura: $('#fEstatura', v).value ? num('#fEstatura', '', 100, 230) : '',
    sexo: $('#fSexo', v).value, presupuesto: $('#fPresupuesto', v).value,
    metas: { agua: Math.round(num('#fMAgua', 8, 1, 20)), sueno: num('#fMSueno', 8, 4, 12), pasos: Math.round(num('#fMPasos', 6000, 500, 40000)) } };
}
function pBienvenida(v){
  v.innerHTML = `<div class="bien"><div class="logo-g" data-logo>${logo()}</div><h1>VITALIA 360</h1><p class="lema">Tu salud, conectada en un solo lugar</p>
    <div class="pasos-b" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
    <div class="pantallas"><div class="tira" id="bTira">
      <section aria-label="Paso 1 de 3"><div class="tarjeta"><h2>Hola, ¿quién eres?</h2>${perfilTu()}</div>
        <button class="bt prim ancho" id="fSig1" data-sig>Siguiente${ico('arrow-right')}</button></section>
      <section aria-label="Paso 2 de 3" inert><div class="tarjeta"><h2>¿Qué no comes?</h2><p class="tenue chico" style="margin-bottom:12px">Para avisarte cuando algo no te conviene.</p>${perfilComida()}</div>
        <div class="fila"><button class="bt" data-ant>${ico('chevron-left')}Atrás</button><button class="bt prim" id="fSig2" data-sig>Siguiente${ico('arrow-right')}</button></div></section>
      <section aria-label="Paso 3 de 3" inert><div class="tarjeta"><h2>Tus metas</h2>${perfilMetas()}
        <label style="display:flex;gap:12px;align-items:flex-start;font-size:16px;margin:4px 0 0"><input type="checkbox" id="fAcepto" style="width:26px;height:26px;flex:none;margin-top:2px">
        <span>Leí y acepto el <a href="#" id="verAviso">aviso de privacidad</a>. Mis datos de salud se guardan sólo en este teléfono.</span></label></div>
        <div class="fila"><button class="bt" data-ant>${ico('chevron-left')}Atrás</button><button class="bt prim" id="fEmpezar">Empezar</button></div></section>
    </div></div>
    <p class="chico" id="fError" style="color:var(--vino);min-height:24px;margin:10px 4px 0" role="alert"></p>${PIE}</div>`;
  const tira = $('#bTira', v), secs = $$('section', tira), puntos = $$('.pasos-b i', v); let paso = 0;
  const a = (n) => {
    paso = n; tira.style.transform = `translateX(${-100 * n}%)`;
    secs.forEach((s, i) => { s.inert = i !== n; }); puntos.forEach((p, i) => p.classList.toggle('on', i <= n));
    $('#fError', v).textContent = '';
    setTimeout(() => $('input, select', secs[n])?.focus({ preventScroll: true }), reducido ? 0 : 450);
  };
  v.addEventListener('click', (e) => {
    if(e.target.closest('[data-sig]')){ if(paso === 0 && !$('#fNombre', v).value.trim()){ $('#fError', v).textContent = 'Falta tu nombre.'; return; } a(paso + 1); }
    if(e.target.closest('[data-ant]')) a(paso - 1);
  });
  $('#verAviso', v).addEventListener('click', (e) => { e.preventDefault(); hoja(`<h2>Aviso de privacidad</h2>${AVISO}<button class="bt prim ancho" data-cerrar>Entendido</button>`, (d) => $('[data-cerrar]', d).addEventListener('click', () => d.close())); });
  $('#fEmpezar', v).addEventListener('click', () => {
    const p = leerPerfil(v);
    if(!p.nombre){ a(0); $('#fError', v).textContent = 'Falta tu nombre.'; return; }
    if(!$('#fAcepto', v).checked){ $('#fError', v).textContent = 'Falta aceptar el aviso de privacidad.'; return; }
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
  if(!D.meds.length) return `<div class="t-cab"><span class="ico morado">${ico('pill')}</span><h2>Medicamentos</h2></div><p class="tenue">Agrega tus medicamentos y te decimos cuál sigue.</p><a class="bt ancho" style="margin-top:12px" href="#meds">${ico('plus')}Agregar</a>`;
  const prox = dosisDeHoy().find((x) => !x.tomada);
  if(!prox) return `<div class="t-cab"><span class="ico">${ico('circle-check')}</span><h2>Medicamentos</h2></div><p>Ya tomaste todo lo de hoy.</p>`;
  const ahora = new Date().getHours() * 60 + new Date().getMinutes(), tarde = minDe(prox.h) < ahora - 30;
  return `<div class="t-cab"><span class="ico ${tarde ? 'vino' : 'morado'}">${ico('alarm-clock')}</span><h2>Próximo medicamento</h2></div>
    <p style="font-size:22px;font-weight:800">${esc(prox.m.nombre)}</p><p>${esc(prox.m.dosis)} · <b class="num">${prox.h}</b>${tarde ? ' · <span style="color:var(--vino);font-weight:700">ya pasó la hora</span>' : ''}</p>
    <button class="bt prim ancho" style="margin-top:12px" data-tomar="${esc(prox.k)}">${ico('check')}Ya lo tomé</button>`;
}
function tomar(k, si = true){ const t = dia().tomas; if(si) t[k] = Date.now(); else delete t[k]; guardar(); }
const ultimoSueno = () => D.sueno[0];
function porcentajeDia(){
  const h = leerDia(claveDia()), m = meta(), s = ultimoSueno(), ds = dosisDeHoy();
  const partes = [h.agua / m.agua, h.pasos / m.pasos, s && Date.now() - new Date(s.fecha + 'T12:00') < 36 * 36e5 ? s.horas / m.sueno : 0];
  if(ds.length) partes.push(ds.filter((x) => x.tomada).length / ds.length);
  return Math.round(partes.reduce((a, b) => a + cl(b), 0) / partes.length * 100);
}

const CARAS = [[1, 'Muy mal'], [2, 'Mal'], [3, 'Regular'], [4, 'Bien'], [5, 'Muy bien']];
const CONSEJOS = ['Una caminata de 10 minutos después de comer ya suma.', 'Si llevas mucho rato sentado, párate y estírate un minuto.', 'Subir escaleras en vez de usar el elevador cuenta como actividad.', 'Bailar tu canción favorita también es ejercicio.'];
function pInicio(v){
  const p = D.perfil, h = new Date().getHours(), hoy = leerDia(claveDia()), m = meta();
  const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const sueno = ultimoSueno(), kcal = (hoy.comidas || []).reduce((s, c) => s + c.kcal, 0);
  const cara = CARAS.find(([n]) => n === hoy.animo), ds = dosisDeHoy(), tomadas = ds.filter((x) => x.tomada).length;
  const ultP = D.indicadores.find((r) => r.tipo === 'presion');
  const tarjetas = [
    ['agua', 'droplet', `${hoy.agua}/${m.agua}`, 'Vasos de agua'], ['sueno', 'moon-star', sueno ? nf.format(sueno.horas) + ' h' : '—', 'Sueño de anoche'],
    ['pasos', 'footprints', n0.format(hoy.pasos), 'Pasos de hoy'], ['meds', 'pill', ds.length ? `${tomadas}/${ds.length}` : '—', 'Tomas de medicina'],
    ['comida', 'salad', n0.format(kcal), 'kcal de hoy', '#escanear', 'escanear'], ['animo', cara ? 'animo-' + cara[0] : 'brain', cara ? cara[1] : '¿Y hoy?', 'Tu ánimo'],
    ['salud', 'heart-pulse', ultP ? `${ultP.valor}/${ultP.valor2}` : '—', 'Tu presión'], ['familia', 'users', String(D.contactos.length), 'Contactos de apoyo'],
  ];
  v.innerHTML = `${sup()}
    <header class="saludo"><h1>${saludo}, ${esc(p.nombre)}</h1><p>${esc(fechaLarga())}</p></header>
    <section class="hero dia" data-vt="inicio-dia"><div class="fila-dia">
      <div class="anillo-dia"><svg viewBox="0 0 124 124" aria-hidden="true">${anillo(54, 8, 'rgba(255,255,255,.22)', '#fff', 'dArco')}</svg><div class="c"><b class="num"><span id="dPct">0</span>%</b><small>de tu día</small></div></div>
      <div class="metricas"><div><b class="num" data-c="${hoy.agua}">0</b><small>vasos de agua</small></div><div><b class="num" data-c="${hoy.pasos}">0</b><small>pasos</small></div>
        <div><b class="num" data-c="${sueno ? sueno.horas : 0}" data-dec>0</b><small>horas dormidas</small></div><div><b class="num">${ds.length ? `${tomadas}/${ds.length}` : '—'}</b><small>tomas hoy</small></div></div></div></section>
    <div class="seccion">Tus módulos<small>Desliza</small></div>
    <div class="carrusel" id="iCarrusel">${tarjetas.map(([g, i, val, txt, ruta, vt]) => `<a class="mod" href="${ruta || '#' + g}" data-vt="${vt || g}" style="background:var(--g-${g})"><span class="ico-m">${ico(i)}</span><b class="num">${esc(val)}</b><span>${txt}</span></a>`).join('')}</div>
    <div class="puntos" id="iPuntos" aria-hidden="true">${tarjetas.map(() => '<i></i>').join('')}</div>
    <section class="tarjeta" id="iMed">${tarjetaMed()}</section>
    <div class="rejilla">
      <div class="rapida" id="iAgua"><span class="ico azul">${ico('glass-water')}</span><b class="num"><span data-n>${hoy.agua}</span> / ${m.agua}</b><small>vasos de agua</small>
        <div class="barrita"><i data-b style="width:${Math.min(100, hoy.agua / m.agua * 100)}%"></i></div><button class="bt" data-agua>${ico('plus')}1 vaso</button></div>
      <a class="rapida toc" href="#pasos" data-vt="pasos"><span class="ico verde">${ico('footprints')}</span><b class="num">${n0.format(hoy.pasos)}</b><small>pasos de ${n0.format(m.pasos)}</small><div class="barrita"><i style="width:${Math.min(100, hoy.pasos / m.pasos * 100)}%"></i></div></a>
      <a class="rapida toc" href="#sueno" data-vt="sueno"><span class="ico morado">${ico('moon')}</span><b class="num">${sueno ? nf.format(sueno.horas) + ' h' : '—'}</b><small>${sueno ? 'dormiste la última vez' : 'apunta cómo dormiste'}</small></a>
      <a class="rapida toc" href="#pasos" data-vt="pasos"><span class="ico verde">${ico('activity')}</span><b class="num">${n0.format(hoy.minutos)} min</b><small>de actividad hoy</small></a>
    </div>
    <section class="tarjeta"><div class="t-cab"><span class="ico verde">${ico('timer')}</span><h2>Muévete un poco</h2></div>
      <p>${hoy.minutos >= 30 ? 'Ya llevas 30 minutos de actividad hoy. ¡Muy bien!' : CONSEJOS[new Date().getDate() % CONSEJOS.length]}</p></section>
    <a class="tarjeta ia toc" href="#ai" data-vt="ai"><div class="t-cab"><span class="ico">${ico('sparkles')}</span><h2>VITALIA AI</h2>${ico('chevron-right')}</div>
      <p>Tu menú de hoy y tu lista del súper, con lo que comes y lo que no.</p></a>
    <div class="seccion">Todo VITALIA</div>
    <div class="modulos">${MODULOS.map((x) => `<a class="modulo toc" href="${rutaMod(x)}" data-vt="${vtMod(x)}"><span class="ico ${x.cls}">${ico(x.icono)}</span><span>${x.nombre}<small>${x.que}</small></span></a>`).join('')}</div>${PIE}`;
  /* el resumen del día cuenta hasta su valor y el anillo se llena */
  const pct = porcentajeDia();
  contar($('#dPct', v), pct); llenarAnillo($('#dArco', v), pct / 100);
  $$('[data-c]', v).forEach((b) => contar(b, Number(b.dataset.c), b.hasAttribute('data-dec') ? (x) => nf.format(Math.round(x * 10) / 10) : (x) => n0.format(x)));
  /* el carrusel: el del centro grande, los de al lado más chicos; tocar uno de lado lo trae al centro */
  const car = $('#iCarrusel', v), cards = $$('.mod', car), puntos = $$('#iPuntos i', v);
  let raf = 0;
  const efecto = () => {
    raf = 0; const c = car.getBoundingClientRect(), mid = c.left + c.width / 2; let mejor = 0, md = 1e9;
    cards.forEach((k, i) => { const r = k.getBoundingClientRect(), d = (r.left + r.width / 2 - mid) / (r.width + 12), ad = Math.min(1.2, Math.abs(d));
      k.style.transform = `scale(${(1 - .13 * ad).toFixed(3)})`; k.style.opacity = (1 - .22 * Math.min(1, ad)).toFixed(3); if(Math.abs(d) < md){ md = Math.abs(d); mejor = i; } });
    puntos.forEach((p, i) => p.classList.toggle('on', i === mejor));
  };
  car.addEventListener('scroll', () => { if(!raf) raf = requestAnimationFrame(efecto); }, { passive: true });
  car.addEventListener('click', (e) => {
    const k = e.target.closest('.mod'); if(!k) return;
    const c = car.getBoundingClientRect(), r = k.getBoundingClientRect(), d = r.left + r.width / 2 - (c.left + c.width / 2);
    if(Math.abs(d) > r.width * .35){ e.preventDefault(); fuenteVT = null; car.scrollBy({ left: d, behavior: reducido ? 'auto' : 'smooth' }); }
  });
  efecto();
  const med = $('#iMed', v);
  med.addEventListener('click', (e) => { const b = e.target.closest('[data-tomar]'); if(!b) return; tomar(b.dataset.tomar); med.innerHTML = tarjetaMed(); brindis('Listo, quedó apuntado'); });
  $('[data-agua]', v).addEventListener('click', () => { const d = dia(); d.agua += 1; guardar(); $('#iAgua [data-n]', v).textContent = d.agua; $('#iAgua [data-b]', v).style.width = Math.min(100, d.agua / m.agua * 100) + '%'; brindis(d.agua >= m.agua ? '¡Cumpliste tu meta de agua!' : '+1 vaso de agua'); });
}

/* ═════════ HydroLife · agua ═════════ */
const OLA = (c) => `<svg viewBox="0 0 400 18" preserveAspectRatio="none" aria-hidden="true"><path d="M0 9 Q 25 0 50 9 T 100 9 T 150 9 T 200 9 T 250 9 T 300 9 T 350 9 T 400 9 V18 H0Z" fill="${c}"/></svg>`;
function pAgua(v){
  const m = meta(), dias = ultimos7(), hoy = leerDia(claveDia()).agua;
  v.innerHTML = `${cabHero({ g: 'agua', eti: 'HydroLife', titulo: 'Agua', icono: 'droplet', atras: vuelta('salud'), grande: `<span id="aGrande">${n0.format(hoy * 250)}</span><small>ml hoy</small>`, sub: `Tu meta: ${m.agua} vasos de 250 ml` })}
    <section class="tarjeta" style="text-align:center">
      <div class="vaso" id="aVaso"><div class="ola" id="aOla"><span class="w2">${OLA('#7DB4F7')}</span><span class="w1">${OLA('#3D8DF0')}</span><div class="cuerpo"></div></div>
        <div class="c" id="aC"><b class="num" id="aN">0</b><small>de ${m.agua} vasos</small></div></div>
      <p class="tenue" id="aMl"></p>
      <div class="fila" style="margin-top:12px"><button class="bt" id="aMenos" aria-label="Quitar un vaso">${ico('minus')}Quitar</button><button class="bt prim" id="aMas">${ico('plus')}1 vaso</button></div></section>
    <section class="tarjeta"><h2>Esta semana</h2><div id="aSemana"></div></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('bell')}</span><h2>Recordatorios</h2></div><p class="tenue chico">Un aviso cada dos horas, de 9 a 7, en el calendario de tu teléfono: suena aunque la app esté cerrada.</p>
      <button class="bt ancho" id="aRecordar" style="margin-top:12px">${ico('bell')}Agregar a mi calendario</button></section>`;
  /* las dos olas son tiras de 200 %; su contenedor se mueve, el SVG dentro de cada una se desliza */
  $$('#aOla > span', v).forEach((s) => { s.style.cssText = 'position:absolute;left:0;top:-17px;width:100%;height:18px;display:block'; s.firstChild.style.cssText = 'width:100%;height:18px;display:block'; });
  const pinta = (anim) => {
    const a = leerDia(claveDia()).agua, f = cl(a / m.agua);
    $('#aN', v).textContent = a; $('#aMl', v).textContent = `${n0.format(a * 250)} ml de ${n0.format(m.agua * 250)} ml`;
    $('#aGrande', v).textContent = n0.format(a * 250);
    $('#aOla', v).style.top = `${(1 - f) * 100}%`; $('#aC', v).classList.toggle('claro', f > .5);
    if(anim !== false) $('#aSemana', v).innerHTML = barras(dias.map((d) => leerDia(claveDia(d)).agua), dias.map((d) => LETRA[d.getDay()]));
    else { const ult = $('#aSemana .barras div:last-child i', v), vals = dias.map((d) => leerDia(claveDia(d)).agua), max = Math.max(1, ...vals); $$('#aSemana .barras i', v).forEach((x, i) => { x.style.height = Math.max(2, Math.round(vals[i] / max * 100)) + '%'; }); void ult; }
  };
  const gota = () => { if(reducido) return; const g = document.createElement('i'); g.className = 'gota'; $('#aVaso', v).append(g); setTimeout(() => g.remove(), 750); };
  $('#aRecordar', v).addEventListener('click', () => { bajarICS('vitalia-agua.ics', icsMedicinas([], { agua: true })); brindis('Ábrelo para agregarlo a tu calendario'); });
  $('#aMas', v).addEventListener('click', () => { dia().agua += 1; guardar(); gota(); pinta(false); if(dia().agua === m.agua) brindis('¡Cumpliste tu meta de agua!'); });
  $('#aMenos', v).addEventListener('click', () => { const d = dia(); if(d.agua > 0){ d.agua -= 1; guardar(); pinta(false); } });
  pinta();
}

/* ═════════ SleepCare · sueño ═════════
   El teléfono escucha la noche: el seguimiento lo prende la persona al acostarse («Empezar a dormir») y VITALIA
   saca solo a qué hora se durmió, cuánto durmió, sus etapas, movimientos, ronquidos y si habló dormido. */
const CALIDAD = ['Muy mal', 'Mal', 'Regular', 'Bien', 'Muy bien'];
const RUTINA_SUENO = ['Acuéstate y levántate a la misma hora, también el fin de semana.', 'Deja el celular 30 minutos antes de dormir (puedes prender el seguimiento y dejarlo boca abajo).', 'Evita café o refresco de cola después de las 4 de la tarde.', 'Que tu cuarto esté oscuro, fresco y sin ruido.'];
function nocheARegistro(n){
  const dur = Math.max(60, (n.fin - n.inicio) / 1000), r = estimarEtapas(n.eventos, dur);
  const redondo = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, Math.round(x)]));
  return { fecha: claveDia(new Date(n.fin)), auto: true, ejemplo: !!n.ejemplo, inicio: n.inicio, fin: n.fin,
    acosto: hhmm(n.inicio + r.latenciaMin * 6e4), desperto: hhmm(n.fin), horas: Math.round(r.dormidoMin / 6) / 10,
    puntaje: calidad(r, dur, meta().sueno), tiras: r.tiras.map((t) => ({ e: t.e, min: Math.round(t.min * 10) / 10 })), totales: redondo(r.totales),
    cuenta: r.cuenta, ronquidoMin: r.ronquidoMin, despertares: r.despertares, latenciaMin: Math.round(r.latenciaMin) };
}
function hipnograma(s){
  const W = 300, H = 120, total = s.tiras.reduce((a, t) => a + t.min, 0) || 1, Y = { despierto: 14, rem: 44, ligero: 74, profundo: 104 };
  let x = 0; const rects = [], lineas = [];
  s.tiras.forEach((t, i) => { const w = t.min / total * W;
    if(i) lineas.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${Y[s.tiras[i - 1].e]}" y2="${Y[t.e]}" stroke="#ffffff38" stroke-width="1.5"/>`);
    rects.push(`<rect x="${x.toFixed(1)}" y="${Y[t.e] - 7}" width="${Math.max(1.5, w).toFixed(1)}" height="14" rx="4" fill="${ETAPAS[t.e].color}"/>`); x += w; });
  const guias = ORDEN_ETAPAS.map((e) => `<line x1="0" x2="${W}" y1="${Y[e]}" y2="${Y[e]}" stroke="#ffffff10" stroke-dasharray="2 4"/>`).join('');
  return `<svg class="hipno" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Etapas de la noche">${guias}<g class="tiras">${lineas.join('')}${rects.join('')}</g></svg>`;
}
function panelSueno(s){
  const m = meta();
  if(!s) return `<div class="t-cab"><span class="ico morado">${ico('moon-star')}</span><h2>Tu noche</h2></div>
    <p class="tenue chico">Cuando duermas con el seguimiento prendido, aquí verás cuánto dormiste, tus etapas (ligero, profundo y REM), tus movimientos, ronquidos y si hablaste dormido.</p>
    <button class="bt vidrio ancho" id="sEjemplo" style="margin-top:14px">${ico('sparkle')}Ver una noche de ejemplo</button>`;
  if(!s.auto) return `<div class="t-cab"><span class="ico morado">${ico('moon')}</span><h2>Tu última noche</h2></div>
    <div class="ps-datos"><b>${durTxt(s.horas * 60)}</b><span>de ${s.acosto} a ${s.desperto} · ${CALIDAD[(s.calidad || 4) - 1]}</span><span class="tenue">Apuntada a mano. Con el seguimiento verás tus etapas.</span></div>
    <button class="bt vidrio ancho" id="sEjemplo" style="margin-top:14px">${ico('sparkle')}Ver una noche de ejemplo</button>`;
  const dormido = s.tiras.filter((t) => t.e !== 'despierto').reduce((a, t) => a + t.min, 0) || 1, falta = Math.round(m.sueno * 60 - s.horas * 60);
  const enCama = s.tiras.reduce((a, t) => a + t.min, 0), mitad = hhmm(s.inicio + enCama * 3e4);
  return `<div class="t-cab"><h2>${s.ejemplo ? 'Noche de ejemplo' : s.prueba ? 'Prueba corta' : 'Tu última noche'}</h2>${s.ejemplo ? '<span class="ejemplo">EJEMPLO</span>' : s.prueba ? '<span class="ejemplo">NO SE GUARDÓ</span>' : ''}</div>
    <div class="ps-cab"><div class="puntaje"><svg viewBox="0 0 104 104" aria-hidden="true">${anillo(46, 6, '#ffffff1a', '#A99CFF', 'sArco')}</svg><div class="c"><b class="num" id="sPts">${s.puntaje}</b><small>calidad</small></div></div>
      <div class="ps-datos"><b>${durTxt(s.horas * 60)}</b><span>dormido · de ${s.acosto} a ${s.desperto}</span><span>${falta > 10 ? `Te faltaron ${durTxt(falta)} para tu meta` : 'Cumpliste tu meta de sueño'}</span></div></div>
    ${hipnograma(s)}<div class="hipno-eje"><span>${hhmm(s.inicio)}</span><span>${mitad}</span><span>${hhmm(s.fin)}</span></div>
    <div class="etapas">${ORDEN_ETAPAS.map((e, i) => { const min = s.totales[e] || 0, pc = e === 'despierto' ? '' : ` · ${Math.round(min / dormido * 100)} %`;
      return `<div class="etapa" style="--i:${i}"><span>${ETAPAS[e].nombre}</span><span class="b"><i style="width:${Math.round(min / enCama * 100)}%;background:${ETAPAS[e].color}"></i></span><em>${durTxt(min)}${pc}</em></div>`; }).join('')}</div>
    <div class="chips"><div class="chip">${ico('activity')}<b class="num">${s.cuenta.movimiento}</b><small>movimientos</small></div>
      <div class="chip">${ico('wind')}<b class="num">${s.ronquidoMin} min</b><small>roncando</small></div>
      <div class="chip">${ico('message-circle')}<b class="num">${s.cuenta.habla}</b><small>${s.cuenta.habla === 1 ? 'vez habló' : 'veces habló'} dormido</small></div></div>
    <p class="chico tenue" style="margin-top:12px">Tardaste ${durTxt(s.latenciaMin)} en dormirte y despertaste ${s.despertares} ${s.despertares === 1 ? 'vez' : 'veces'} en la noche. Estimado por sonido: no es un estudio médico.</p>`;
}
function pSueno(v){
  const m = meta(), ult = ultimoSueno();
  v.innerHTML = `${cabHero({ g: 'sueno', cls: 'noche', eti: 'SleepCare', titulo: 'Sueño', icono: 'moon-star', atras: vuelta('salud'),
      grande: `<span id="sHoras">${ult ? nf.format(ult.horas) : '—'}</span><small>h la última noche</small>`, sub: `<span id="sSub">Tu meta: ${nf.format(m.sueno)} h</span>` })}
    <div id="sRecupera"></div>
    <section class="panel-sueno"><div class="meta-sueno"><div><h2>Tu meta</h2><small>horas de sueño cada noche</small></div>
        <div class="paso"><button class="mini-bt luz" id="sMenos" aria-label="Media hora menos">${ico('minus')}</button><b class="num" id="sMeta">${nf.format(m.sueno)} h</b><button class="mini-bt luz" id="sMasMeta" aria-label="Media hora más">${ico('plus')}</button></div></div>
      <button class="bt luna ancho" id="sEmpezar" style="margin-top:16px">${ico('moon')}Empezar a dormir</button>
      <p class="chico tenue" style="margin-top:10px">Deja el teléfono cargando junto a tu almohada, boca abajo y con la pantalla prendida. VITALIA escucha los sonidos de la noche para saber cómo dormiste. No se graba nada: el sonido se mide y se tira.</p></section>
    <section class="panel-sueno" id="sPanel">${panelSueno(D.sueno.find((s) => s.auto) || ult)}</section>
    <section class="tarjeta"><h2>Últimos 7 días</h2><p class="tenue chico" id="sProm"></p><div id="sSemana"></div>
      <button class="bt ancho" id="sMano" style="margin-top:12px">${ico('pencil')}Apuntar a mano</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico morado">${ico('bed')}</span><h2>Para dormir mejor</h2></div>
      <ul class="lista">${RUTINA_SUENO.map((t) => `<li>${ico('leaf')}<span class="txt">${t}</span></li>`).join('')}</ul></section>`;
  const panel = $('#sPanel', v);
  const animar = () => { const a = $('#sArco', panel); if(a) llenarAnillo(a, Number($('#sPts', panel).textContent) / 100); };
  const semana = () => {
    const dias = ultimos7(), horas = dias.map((d) => D.sueno.find((s) => s.fecha === claveDia(d))?.horas || 0), con = horas.filter(Boolean);
    $('#sSemana', v).innerHTML = barras(horas, dias.map((d) => LETRA[d.getDay()]), { fmt: (x) => nf.format(x) + ' h' });
    $('#sProm', v).textContent = con.length ? `Promedio: ${nf.format(con.reduce((a, b) => a + b, 0) / con.length)} horas (tu meta: ${nf.format(meta().sueno)})` : 'Todavía no hay noches apuntadas.';
  };
  /* una prueba de unos minutos se enseña pero no se guarda: si no, el inicio diría «dormiste 0 h» */
  const nuevaNoche = (reg) => {
    if(!reg.prueba){ D.sueno = [reg, ...D.sueno.filter((s) => s.fecha !== reg.fecha || s.auto !== reg.auto)].slice(0, 120); guardar(); $('#sHoras', v).textContent = nf.format(reg.horas); }
    panel.innerHTML = panelSueno(reg); animar(); semana(); panel.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
  };
  panel.addEventListener('click', (e) => { if(e.target.closest('#sEjemplo')){ panel.innerHTML = panelSueno(nocheARegistro(nocheDeEjemplo())); animar(); panel.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' }); } });
  const cambiaMeta = (d) => { const x = cl(meta().sueno + d, 4, 12); D.perfil.metas = { ...meta(), sueno: x }; guardar(); $('#sMeta', v).textContent = nf.format(x) + ' h'; $('#sSub', v).textContent = `Tu meta: ${nf.format(x)} h`; semana(); };
  $('#sMenos', v).addEventListener('click', () => cambiaMeta(-.5)); $('#sMasMeta', v).addEventListener('click', () => cambiaMeta(.5));
  $('#sEmpezar', v).addEventListener('click', () => empezarNoche(nuevaNoche));
  /* si la página se cerró a media noche, lo escuchado hasta ahí no se pierde */
  if(D.nocheActual?.eventos){
    const n = D.nocheActual;
    $('#sRecupera', v).innerHTML = `<div class="aviso ambar">${ico('info')}<span>El seguimiento de la noche se cortó a las ${hhmm(n.ultimo || n.inicio)}. <button class="bt" id="sRecuperar" style="margin-top:8px;width:100%">Ver lo que se alcanzó a escuchar</button></span></div>`;
    $('#sRecuperar', v).addEventListener('click', () => { const reg = nocheARegistro({ ...n, fin: n.ultimo || Date.now() }); D.nocheActual = null; $('#sRecupera', v).innerHTML = ''; nuevaNoche(reg); });
  }
  $('#sMano', v).addEventListener('click', () => hoja(`<h2>Apuntar a mano</h2>
      <div class="fila"><label class="campo"><span>Me dormí a las</span><input class="entrada" type="time" id="sAcosto" value="${ult?.acosto || '23:00'}"></label>
      <label class="campo"><span>Desperté a las</span><input class="entrada" type="time" id="sDesperto" value="${ult?.desperto || '07:00'}"></label></div>
      <p style="font-weight:700;font-size:16px;margin:0 0 6px">¿Qué tal descansaste?</p>
      <div class="opciones" id="sCal">${CALIDAD.map((c, i) => `<button class="op" aria-pressed="${i === 3}" data-c="${i + 1}">${c}</button>`).join('')}</div>
      <div class="fila" style="margin-top:16px"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" id="sGuardar">Guardar</button></div>`, (d) => {
    let cal = 4;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]'); if(b){ cal = +b.dataset.c; $$('[data-c]', d).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
      if(e.target.closest('[data-cerrar]')) d.close();
      if(!e.target.closest('#sGuardar')) return;
      const a = $('#sAcosto', d).value, z = $('#sDesperto', d).value;
      if(!a || !z){ brindis('Pon las dos horas'); return; }
      const horas = Math.round(((minDe(z) - minDe(a) + 1440) % 1440) / 6) / 10;
      const fecha = claveDia(), reg = { fecha, acosto: a, desperto: z, horas, calidad: cal };
      D.sueno = [reg, ...D.sueno.filter((s) => s.fecha !== fecha || s.auto)].slice(0, 120); guardar(); semana();
      if(!D.sueno.some((s) => s.auto)) panel.innerHTML = panelSueno(reg);
      d.close(); brindis(`Dormiste ${nf.format(horas)} horas`);
    });
  }));
  semana(); animar();
}

/* el modo noche: pantalla oscura mientras el teléfono escucha */
async function empezarNoche(listo){
  if(!navigator.mediaDevices?.getUserMedia){ brindis('Este navegador no deja usar el micrófono'); return; }
  const ov = $('#noche'), hist = new Array(28).fill(0);
  let oido, candado = null, reloj, guardado = 0;
  const n = { inicio: Date.now(), eventos: [] };
  oido = new Oido({
    alNivel: (x) => { hist.push(x); hist.shift(); barrasN.forEach((b, i) => { b.style.transform = `scaleY(${(.06 + .94 * hist[i]).toFixed(3)})`; }); },
    alEvento: (e) => {
      n.eventos.push({ t: Math.round(e.t * 10) / 10, dur: Math.round(e.dur * 10) / 10, bajo: +e.bajo.toPrecision(3), medio: +e.medio.toPrecision(3), alto: +e.alto.toPrecision(3), vaiven: Math.round(e.vaiven * 100) / 100 });
      const c = { movimiento: 0, ronquido: 0, habla: 0 }; for(const x of reclasificar(n.eventos)) if(c[x.tipo] != null) c[x.tipo]++;
      $('#snMov').textContent = c.movimiento; $('#snRon').textContent = c.ronquido; $('#snHab').textContent = c.habla;
      if(Date.now() - guardado > 30000){ guardado = Date.now(); D.nocheActual = { ...n, ultimo: Date.now() }; guardar(); }
    },
  });
  try{ await oido.empezar(); }
  catch{ hoja(`<h2>Hace falta el micrófono</h2><p>Para saber cómo duermes, VITALIA necesita escuchar los sonidos de la noche. No graba nada: sólo mide qué tan fuerte suena y lo tira.</p>
      <p class="tenue chico" style="margin-top:10px">Si dijiste que no, actívalo en los ajustes del navegador para esta página.</p><button class="bt prim ancho" data-cerrar style="margin-top:14px">Entendido</button>`, (d) => $('[data-cerrar]', d).addEventListener('click', () => d.close())); return; }
  D.nocheActual = { ...n, ultimo: Date.now() }; guardar();
  try{ candado = await navigator.wakeLock?.request('screen'); }catch{}
  ov.innerHTML = `<div><div class="escucha"><i></i>Escuchando tu noche</div><div class="hora num" id="snHora">${hhmm(Date.now())}</div><div class="lleva" id="snLleva">Que descanses, ${esc(D.perfil.nombre)}</div></div>
    <div style="width:100%;max-width:420px"><div class="onda-noche" id="snOnda" aria-hidden="true">${'<i></i>'.repeat(28)}</div>
      <div class="chips"><div class="chip">${ico('activity')}<b class="num" id="snMov">0</b><small>movimientos</small></div><div class="chip">${ico('wind')}<b class="num" id="snRon">0</b><small>ronquidos</small></div><div class="chip">${ico('message-circle')}<b class="num" id="snHab">0</b><small>habló dormido</small></div></div></div>
    <div class="pie-noche"><p class="nota">Deja la pantalla prendida y el teléfono cargando. Si se bloquea, deja de escuchar.</p>
      <button class="bt luna ancho" id="snDesperte">${ico('sunrise')}Ya desperté</button><button class="bt vidrio ancho" id="snCancelar">Cancelar</button></div>`;
  const barrasN = $$('#snOnda i');
  ov.hidden = false;
  reloj = setInterval(() => { $('#snHora').textContent = hhmm(Date.now()); const min = (Date.now() - n.inicio) / 6e4; if(min >= 1) $('#snLleva').textContent = `Llevas ${durTxt(min)} de seguimiento`; }, 1000);
  const volver = async () => { if(document.visibilityState === 'visible'){ oido.ctx?.resume?.(); try{ candado = await navigator.wakeLock?.request('screen'); }catch{} } };
  document.addEventListener('visibilitychange', volver);
  const terminar = (conResultado) => {
    clearInterval(reloj); oido.parar(); candado?.release?.().catch(() => {}); document.removeEventListener('visibilitychange', volver);
    D.nocheActual = null; guardar();
    ov.hidden = true; ov.innerHTML = '';
    if(!conResultado){ brindis('Seguimiento cancelado'); return; }
    n.fin = Date.now();
    const reg = nocheARegistro(n); reg.prueba = (n.fin - n.inicio) < 15 * 6e4; listo(reg);
    brindis(reg.prueba ? 'Fue una prueba corta: se ve, pero no se guarda' : `Dormiste ${durTxt(reg.horas * 60)}`);
  };
  $('#snDesperte').addEventListener('click', () => terminar(true));
  let cancelo = 0;
  $('#snCancelar').addEventListener('click', (e) => { if(Date.now() - cancelo < 4000) terminar(false); else { cancelo = Date.now(); e.currentTarget.textContent = 'Toca otra vez para cancelar'; } });
}

/* ═════════ StepTrack · pasos y actividad ═════════ */
function pPasos(v){
  const hoy = leerDia(claveDia()), m = meta();
  v.innerHTML = `${cabHero({ g: 'pasos', eti: 'StepTrack', titulo: 'Pasos', icono: 'footprints', atras: vuelta('salud'), grande: `<span id="pGrande">${n0.format(hoy.pasos)}</span><small>de ${n0.format(m.pasos)}</small>`, sub: 'Pasos y minutos de actividad de hoy' })}
    <section class="tarjeta"><h2>Hoy</h2>
      <div class="fila"><label class="campo"><span>Pasos</span><input class="entrada" id="pPasos" type="number" inputmode="numeric" min="0" max="100000" value="${hoy.pasos || ''}" placeholder="0"></label>
      <label class="campo"><span>Minutos de actividad</span><input class="entrada" id="pMin" type="number" inputmode="numeric" min="0" max="1440" value="${hoy.minutos || ''}" placeholder="0"></label></div>
      <p class="chico tenue" style="margin:-4px 0 12px">Distancia aproximada: <b id="pKm" class="num"></b></p>
      <button class="bt prim ancho" id="pGuardar">Guardar</button></section>
    <section class="tarjeta"><h2>Pasos de la semana</h2><p class="tenue chico">Tu meta: ${n0.format(m.pasos)} pasos al día</p><div id="pSemana"></div></section>
    <section class="tarjeta" style="text-align:center"><h2>Cuenta tus pasos</h2><p class="tenue chico">Prende el contador, guarda el teléfono en tu bolsillo y camina. Deja la app abierta.</p>
      <div class="podo"><b class="num" id="pVivo">0</b><small>pasos contados</small></div>
      <button class="bt prim ancho" id="pContar">${ico('footprints')}<span>Empezar a contar</span></button></section>`;
  const km = () => { $('#pKm', v).textContent = nf.format((Number($('#pPasos', v).value) || 0) * 0.75 / 1000) + ' km'; };
  const pinta = () => { const dias = ultimos7(); $('#pSemana', v).innerHTML = barras(dias.map((d) => leerDia(claveDia(d)).pasos), dias.map((d) => LETRA[d.getDay()])); };
  $('#pPasos', v).addEventListener('input', km);
  /* el sensor del teléfono: lo contado se suma a los pasos de hoy al detenerlo */
  let podo = null, previos = 0;
  $('#pContar', v).addEventListener('click', async (e) => {
    const b = e.currentTarget;
    if(podo){ const n = podo.parar(); podo = null; b.lastChild.textContent = 'Empezar a contar'; if(n){ const d = dia(); d.pasos += n; guardar(); $('#pPasos', v).value = d.pasos; $('#pGrande', v).textContent = n0.format(d.pasos); km(); pinta(); brindis(`${n0.format(n)} pasos sumados`); } return; }
    previos = 0; $('#pVivo', v).textContent = '0';
    podo = await podometro(H(), (n) => { if(n !== previos){ previos = n; $('#pVivo', v).textContent = n0.format(n); } });
    if(podo) b.lastChild.textContent = 'Detener y sumar';
  });
  addEventListener('hashchange', () => podo?.parar(), { once: true });
  $('#pGuardar', v).addEventListener('click', () => {
    const d = dia(); d.pasos = Math.max(0, Math.min(100000, Math.round(Number($('#pPasos', v).value) || 0))); d.minutos = Math.max(0, Math.min(1440, Math.round(Number($('#pMin', v).value) || 0)));
    guardar(); pinta(); $('#pGrande', v).textContent = n0.format(d.pasos); brindis(d.pasos >= m.pasos ? '¡Cumpliste tu meta de pasos!' : 'Guardado');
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
/* referencia diaria aproximada para las barras (adulto, 2,000 kcal) */
/* el plato de ejemplo de NutriScan (foto CC0 en fotos/, ver fotos/CREDITOS.md): lo que la IA contestaría, ya escrito */
const EJEMPLO_PLATO = { nota: 'Un plato con verdura y proteína; la crema y el tocino suben la grasa, con medida van bien.', platillos: [
  { nombre: 'Tacos de elote con tocino', porcion: '2 piezas', ingredientes: ['Tortilla de maíz', 'Elote asado', 'Tocino', 'Crema', 'Cebolla', 'Cilantro'], kcal: 420, carb: 46, prot: 14, grasa: 20, fibra: 6, azucar: 5 }] };
const MACROS = [['carb', 'Carbohidratos', 275, '#F2A65A'], ['prot', 'Proteína', 50, '#2463C9'], ['grasa', 'Grasa', 70, '#2BA88A'], ['fibra', 'Fibra', 25, '#7CC576'], ['azucar', 'Azúcares', 50, '#D7436A']];
function pComida(v){
  const R = 54, C = 2 * Math.PI * R;
  v.innerHTML = `${cabHero({ g: 'comida', eti: 'NutriScan', titulo: 'Comida', icono: 'salad', grande: `<span id="cGrande">0</span><small>kcal hoy</small>`, sub: 'Lo que comes hoy, con sus nutrientes' })}
    <section class="tarjeta"><div class="t-cab"><span class="ico verde">${ico('camera')}</span><h2>Foto de tu plato</h2></div>
      <p class="tenue">Tómale foto a tu comida: VITALIA ve cada platillo, sus ingredientes y sus calorías aproximadas.</p>
      <figure class="ej-plato" id="cEjemplo"><img src="fotos/plato-ejemplo.jpg" alt="Ejemplo: dos tacos de elote con tocino" width="900" height="600">
        <span class="ej-eti">EJEMPLO</span><span class="ej-barrido" aria-hidden="true"></span>
        <figcaption><b>${EJEMPLO_PLATO.platillos[0].nombre}</b><span>${EJEMPLO_PLATO.platillos[0].porcion} · ${EJEMPLO_PLATO.platillos[0].kcal} kcal aprox.</span></figcaption></figure>
      <p class="fuerte chico" style="margin:12px 0 6px">Ingredientes que ve</p>
      <div class="ingredientes">${EJEMPLO_PLATO.platillos[0].ingredientes.map((x, i) => `<span style="--i:${i}">${x}</span>`).join('')}</div>
      <label class="bt prim ancho" style="margin-top:14px">${ico('camera')}<span>Tomar foto</span><input type="file" id="cFoto" accept="image/*" capture="environment" class="oculto"></label>
      <button class="bt ancho" id="cVerEjemplo" style="margin-top:10px">${ico('sparkle')}Ver análisis</button></section>
    <section class="tarjeta"><h2>Hoy llevas</h2><div id="cTot"><div class="dona"><div class="graf"><svg viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="${R}" fill="none" stroke="#EEF4F2" stroke-width="14"/>
        ${['carb', 'prot', 'grasa'].map((k, i) => `<circle data-arco="${k}" cx="68" cy="68" r="${R}" fill="none" stroke="${MACROS[i][3]}" stroke-width="14" stroke-dasharray="0 ${C.toFixed(1)}" stroke-dashoffset="0"/>`).join('')}</svg>
        <div class="c"><b class="num" id="cKcal">0</b><small>kcal</small></div></div>
      <div class="macros">${MACROS.map(([k, t, , c]) => `<div class="macro"><div class="tx"><span>${t}</span><span class="num" data-m="${k}">0 g</span></div><div class="b"><i data-mb="${k}" style="width:0;background:${c}"></i></div></div>`).join('')}</div></div></div>
      <p class="chico tenue" style="margin-top:12px">Valores aproximados: cambian con la porción, los ingredientes y la preparación.</p></section>
    <section class="tarjeta"><h2>Agregar un alimento</h2>
      <label class="campo" style="margin-bottom:8px"><span class="oculto">Buscar alimento</span><input class="entrada" id="cBuscar" type="search" placeholder="Busca: tortilla, pollo, manzana…" autocomplete="off"></label>
      <ul class="lista resultados" id="cRes"></ul>
      <button class="bt ancho" id="cMano" style="margin-top:8px">${ico('pencil')}Agregar a mano</button></section>
    <section class="tarjeta"><h2>Lo que comiste</h2><div id="cHoy"></div></section>`;
  const res = $('#cRes', v);
  const buscar = () => {
    const q = sinAcento($('#cBuscar', v).value.trim());
    const l = (q ? ALIMENTOS.filter((a) => sinAcento(a.nombre).includes(q)) : ALIMENTOS.slice(0, 6)).slice(0, 8);
    res.innerHTML = l.length ? l.map((a, i) => { const av = avisosDe(a.nombre); return `<li style="--i:${i}"><span class="txt"><b>${esc(a.nombre)}</b><small>${esc(a.porcion)} · ${a.kcal} kcal${av.length ? ` · <span style="color:var(--vino);font-weight:700">dijiste que no consumes: ${esc(av.join(', '))}</span>` : ''}</small></span><button class="mini-bt" data-a="${a.id}" aria-label="Agregar ${esc(a.nombre)}">${ico('plus')}</button></li>`; }).join('')
      : '<li><span class="txt tenue">No lo encontramos. Agrégalo a mano.</span></li>';
  };
  /* los totales se actualizan sobre las mismas piezas: el anillo y las barras se deslizan a su valor nuevo */
  const pinta = () => {
    const cs = leerDia(claveDia()).comidas || [], s = (k) => cs.reduce((t, c) => t + (c[k] || 0), 0), kcal = s('kcal');
    $('#cKcal', v).textContent = n0.format(kcal); $('#cGrande', v).textContent = n0.format(kcal);
    const e = { carb: s('carb') * 4, prot: s('prot') * 4, grasa: s('grasa') * 9 }, te = e.carb + e.prot + e.grasa;
    let off = 0;
    for(const k of ['carb', 'prot', 'grasa']){ const largo = te ? e[k] / te * C : 0, a = $(`[data-arco="${k}"]`, v);
      a.setAttribute('stroke-dasharray', `${Math.max(0, largo - (largo > 6 ? 3 : 0)).toFixed(1)} ${C.toFixed(1)}`); a.setAttribute('stroke-dashoffset', (-off).toFixed(1)); off += largo; }
    for(const [k, , ref] of MACROS){ $(`[data-m="${k}"]`, v).textContent = nf.format(s(k)) + ' g'; $(`[data-mb="${k}"]`, v).style.width = Math.min(100, s(k) / ref * 100) + '%'; }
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
  /* la foto: se achica aquí, la IA dice qué hay y la persona elige qué agregar */
  $('#cFoto', v).addEventListener('change', async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if(!f) return;
    if(!conCuenta()){ hojaCuenta(H()); brindis('Crea tu cuenta Mazi para que la IA vea tu foto'); return; }
    let url; try{ url = await achicar(f); }catch(x){ brindis(x.message); return; }
    const d = hoja(`<h2>Tu plato</h2><img class="plato-foto" src="${url}" alt="Foto de tu comida"><div id="pfRes" class="pf-cargando"><span class="giro"></span>VITALIA está viendo tu plato…</div>`);
    try{
      const r = await leerPlato(url);
      resultadoPlato(d, r);
    }catch(x){ const res = $('#pfRes', d); if(res){ res.className = ''; res.innerHTML = `<div class="aviso vino">${ico('info')}<span>${esc(x.message)}</span></div>${x.cuenta ? '<button class="bt prim ancho" data-cuenta>Entrar o crear cuenta</button>' : ''}`;
      $('[data-cuenta]', d)?.addEventListener('click', () => { d.close(); setTimeout(() => hojaCuenta(H()), 240); }); } }
  });
  /* el ejemplo: la foto de un plato de verdad con su análisis ya hecho, para ver cómo funciona sin cuenta */
  $('#cVerEjemplo', v).addEventListener('click', () => {
    const d = hoja(`<h2>Tu plato <span class="ejemplo">EJEMPLO</span></h2><img class="plato-foto" src="fotos/plato-ejemplo.jpg" alt="Dos tacos de elote con tocino"><div id="pfRes"></div>`);
    resultadoPlato(d, EJEMPLO_PLATO);
  });
  function resultadoPlato(d, r){
      const res = $('#pfRes', d);
      if(!res) return;
      res.className = '';
      if(!r.platillos.length){ res.innerHTML = `<p>${esc(r.nota || 'No alcanzo a ver comida en la foto.')}</p><button class="bt ancho" data-cerrar style="margin-top:12px">Cerrar</button>`; $('[data-cerrar]', d).addEventListener('click', () => d.close()); return; }
      res.innerHTML = `${r.nota ? `<p class="tenue chico" style="margin-bottom:8px">${esc(r.nota)}</p>` : ''}<ul class="lista">${r.platillos.map((p, i) => { const av = avisosDe(p.nombre);
        return `<li><label style="display:flex;gap:12px;align-items:center;flex:1;min-width:0"><input type="checkbox" data-i="${i}" checked style="width:24px;height:24px;flex:none"><span class="txt"><b>${esc(p.nombre)}</b><small>${esc(p.porcion)} · ${n0.format(p.kcal)} kcal${av.length ? ` · <span style="color:var(--vino);font-weight:700">no consumes: ${esc(av.join(', '))}</span>` : ''}</small>${p.ingredientes?.length ? `<span class="ingredientes chicos">${p.ingredientes.map((x) => `<span>${esc(x)}</span>`).join('')}</span>` : ''}<small>${['carb', 'prot', 'grasa'].map((k, j) => `${['Carb.', 'Prot.', 'Grasa'][j]} ${n0.format(p[k] || 0)} g`).join(' · ')}</small></span></label></li>`; }).join('')}</ul>
        <p class="fuerte" style="margin:14px 0 6px">¿En qué comida?</p><div class="opciones" id="pfT">${TIEMPOS.map((t) => `<button class="op" aria-pressed="${t === tiempoDeAhora()}" data-t="${t}">${t}</button>`).join('')}</div>
        <p class="chico tenue" style="margin-top:10px">Estimado por foto: puede variar con la porción y la preparación.</p>
        <div class="fila" style="margin-top:14px"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Agregar</button></div>`;
      let t = tiempoDeAhora();
      d.addEventListener('click', (ev) => {
        const bt = ev.target.closest('[data-t]'); if(bt){ t = bt.dataset.t; $$('[data-t]', d).forEach((x) => x.setAttribute('aria-pressed', String(x === bt))); }
        if(ev.target.closest('[data-cerrar]')) d.close();
        if(!ev.target.closest('[data-ok]')) return;
        const elegidos = $$('[data-i]', d).filter((c) => c.checked).map((c) => r.platillos[+c.dataset.i]);
        for(const p of elegidos) dia().comidas.push({ id: nuevoId(), nombre: p.nombre, cantidad: p.porcion, tiempo: t, kcal: p.kcal, carb: p.carb, prot: p.prot, grasa: p.grasa, fibra: p.fibra, azucar: p.azucar, foto: true });
        guardar(); pinta(); d.close(); brindis(elegidos.length ? `${elegidos.length} ${elegidos.length === 1 ? 'alimento agregado' : 'alimentos agregados'}` : 'No elegiste nada');
      });
  }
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
  buscar(); requestAnimationFrame(pinta);
  pinta();
}

/* ═════════ MediTime · medicamentos ═════════ */
const diasPara = (fecha) => { if(!fecha) return null; const a = new Date(fecha + 'T12:00'), b = new Date(); b.setHours(12, 0, 0, 0); return Math.round((a - b) / 864e5); };
function pMeds(v){
  v.innerHTML = `${cabHero({ g: 'meds', eti: 'MediTime', titulo: 'Medicinas', icono: 'pill', atras: vuelta('salud'), grande: '<span id="mGrande">0</span><small id="mDe">tomas hoy</small>', sub: 'Lo que te indicó tu médico, a su hora' })}
    <div id="mRenovar"></div>
    <section class="tarjeta"><h2>Hoy</h2><p class="tenue chico" id="mCuenta" style="margin-bottom:6px"></p><ul class="linea-dia" id="mHoy"></ul></section>
    <section class="tarjeta"><h2>Mis medicamentos</h2><ul class="lista" id="mLista"></ul>
      <button class="bt prim ancho" id="mAgregar" style="margin-top:10px">${ico('plus')}Agregar medicamento</button></section>
    <div class="aviso">${ico('info')}<span>VITALIA no cambia dosis ni horarios: apunta lo que te indicó tu médico.</span></div>
    <section class="tarjeta"><div class="t-cab"><span class="ico morado">${ico('bell')}</span><h2>Avisos a la hora de cada toma</h2></div>
      <p class="tenue chico">Se agregan a la alarma del calendario de tu teléfono: suenan aunque VITALIA esté cerrada. Si cambias horarios, vuelve a agregarlos.</p>
      <button class="bt ancho" id="mCalendario" style="margin-top:12px">${ico('bell')}Agregar a mi calendario</button></section>`;
  const cuenta = () => { const ds = dosisDeHoy(), t = ds.filter((x) => x.tomada).length;
    $('#mCuenta', v).textContent = ds.length ? `Llevas ${t} de ${ds.length} tomas.` : 'Agrega un medicamento para ver tus tomas de hoy.';
    $('#mGrande', v).textContent = t; $('#mDe', v).textContent = `de ${ds.length} tomas hoy`; };
  const pinta = () => {
    const ds = dosisDeHoy(), ahora = new Date().getHours() * 60 + new Date().getMinutes();
    $('#mHoy', v).innerHTML = ds.map((x) => `<li class="${x.tomada ? 'hecha' : ''}"><button class="chk" data-t="${esc(x.k)}" aria-pressed="${x.tomada}" aria-label="${x.tomada ? 'Desmarcar' : 'Marcar como tomado'}: ${esc(x.m.nombre)} de las ${x.h}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></button>
      <span class="txt"><b class="num">${x.h} · ${esc(x.m.nombre)}</b><small>${esc(x.m.dosis)}${!x.tomada && minDe(x.h) < ahora - 30 ? ' · <span style="color:var(--vino);font-weight:700">ya pasó la hora</span>' : ''}</small></span></li>`).join('');
    $('#mLista', v).innerHTML = D.meds.length ? D.meds.map((m) => { const dr = diasPara(m.surtir); return `<li><span class="ico morado">${ico('pill')}</span><span class="txt"><b>${esc(m.nombre)}</b><small>${esc(m.dosis)} · ${(m.horas || []).join(', ')}${dr != null ? ` · se acaba ${dr <= 0 ? 'hoy o ya se acabó' : `en ${dr} día${dr === 1 ? '' : 's'}`}` : ''}</small></span>
      <button class="mini-bt" data-e="${m.id}" aria-label="Editar ${esc(m.nombre)}">${ico('pencil')}</button></li>`; }).join('') : '<li><span class="txt tenue">Todavía no hay medicamentos.</span></li>';
    const ren = D.meds.filter((m) => { const d = diasPara(m.surtir); return d != null && d <= 5; });
    $('#mRenovar', v).innerHTML = ren.length ? `<div class="aviso ambar">${ico('bell')}<span>Renueva tu receta o compra: <b>${ren.map((m) => esc(m.nombre)).join(', ')}</b>.</span></div>` : '';
    cuenta();
  };
  /* marcar una toma no vuelve a pintar la lista: la palomita se dibuja en su lugar */
  $('#mHoy', v).addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if(!b) return; const si = b.getAttribute('aria-pressed') !== 'true'; tomar(b.dataset.t, si);
    b.setAttribute('aria-pressed', String(si)); b.closest('li').classList.toggle('hecha', si); cuenta(); if(si) brindis('Toma apuntada'); });
  $('#mLista', v).addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if(b) editarMed(D.meds.find((m) => m.id === b.dataset.e), pinta); });
  $('#mAgregar', v).addEventListener('click', () => editarMed(null, pinta));
  $('#mCalendario', v).addEventListener('click', () => { if(!D.meds.length){ brindis('Primero agrega un medicamento'); return; } bajarICS('vitalia-medicinas.ics', icsMedicinas(D.meds)); brindis('Ábrelo para agregarlo a tu calendario'); });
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
    ${m0 ? `<button class="bt peligro ancho" data-borrar style="margin-top:10px">${ico('trash')}<span>Quitar este medicamento</span></button>` : ''}`, (d) => {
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
  v.innerHTML = `${cabHero({ g: 'animo', eti: 'MindCare', titulo: 'Ánimo', icono: 'brain', atras: vuelta('salud'), sub: 'Cómo te sientes, respira y escribe' })}
    <section class="tarjeta"><h2>¿Cómo te sientes hoy?</h2>
      <div class="caras" id="nCaras">${CARAS.map(([n, t]) => `<button class="cara" data-n="${n}" aria-pressed="${hoy.animo === n}"><span class="bola-c">${ico('animo-' + n)}</span><span>${t}</span></button>`).join('')}</div>
      <div id="nSemana" style="margin-top:8px"></div></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico">${ico('wind')}</span><h2>Respira conmigo</h2></div>
      <p class="tenue chico">Inhala 4 segundos, sostén 4 y exhala 6. Cuatro veces.</p>
      <div class="respira"><span class="onda"></span><span class="onda b"></span><div class="bola" id="nBola" aria-live="polite">Listo</div></div>
      <button class="bt prim ancho" id="nRespira">${ico('wind')}<span>Empezar</span></button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico ambar">${ico('notebook-pen')}</span><h2>Mi diario</h2></div>
      <label class="campo"><span class="oculto">Escribe en tu diario</span><textarea class="entrada" id="nTexto" maxlength="2000" placeholder="¿Qué pasó hoy? ¿Qué te hizo sentir así?"></textarea></label>
      <button class="bt ancho" id="nGuardar">Guardar en mi diario</button><ul class="lista" id="nDiario" style="margin-top:10px"></ul></section>
    <div class="aviso vino">${ico('phone')}<span>Si te sientes en peligro o en crisis, llama a la Línea de la Vida: <a href="tel:8009112000" style="color:inherit;font-weight:800">800 911 2000</a> (gratis, las 24 horas).</span></div>`;
  /* la carita elegida crece y las de al lado se achican un poco */
  const caras = $$('[data-n]', v);
  const escala = (sel) => caras.forEach((c, i) => { const d = Math.abs(i + 1 - sel); c.style.transform = sel ? `scale(${d === 0 ? 1.18 : d === 1 ? .9 : .82})` : ''; c.style.opacity = sel && d > 1 ? '.75' : ''; });
  const semana = () => { const dias = ultimos7(); $('#nSemana', v).innerHTML = barras(dias.map((d) => leerDia(claveDia(d)).animo), dias.map((d) => LETRA[d.getDay()]), { fmt: (x) => CALIDAD[x - 1] || 'sin dato' }); };
  const diario = () => { $('#nDiario', v).innerHTML = D.diario.slice(0, 10).map((e) => `<li><span class="ico ambar">${ico(e.animo ? 'animo-' + e.animo : 'notebook-pen')}</span><span class="txt"><small>${fechaCorta(e.t)}</small><span style="white-space:pre-wrap">${esc(e.texto)}</span></span><button class="mini-bt quitar" data-q="${e.id}" aria-label="Borrar esta nota">${ico('trash')}</button></li>`).join(''); };
  $('#nCaras', v).addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if(!b) return; dia().animo = +b.dataset.n; guardar(); caras.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); escala(+b.dataset.n); semana(); brindis('Ánimo apuntado'); });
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
  escala(hoy.animo); semana(); diario();
}

/* ═════════ MyHealth · historial de salud ═════════ */
const INDICADORES = {
  peso: { nombre: 'Peso', unidad: 'kg', icono: 'scale', min: 2, max: 400, paso: '0.1' },
  presion: { nombre: 'Presión arterial', unidad: 'mmHg', icono: 'gauge', doble: ['Sistólica (alta)', 'Diastólica (baja)'], min: 30, max: 300, paso: '1' },
  glucosa: { nombre: 'Glucosa', unidad: 'mg/dL', icono: 'droplets', min: 20, max: 700, paso: '1', momento: ['En ayunas', 'Después de comer', 'Otro momento'] },
  pulso: { nombre: 'Frecuencia cardiaca', corto: 'Pulso', unidad: 'lpm', icono: 'heart', min: 20, max: 250, paso: '1' },
};
const valorTxt = (r) => r.tipo === 'presion' ? `${r.valor}/${r.valor2}` : nf.format(r.valor);
function linea(regs, { W = 300, H = 90, color = '#2463C9', puntos = true } = {}){
  if(regs.length < 2) return '';
  const xs = regs.slice(0, 10).reverse(), vs = xs.map((r) => r.valor), lo = Math.min(...vs), hi = Math.max(...vs), p = 10;
  const pt = (r, i) => [p + i * (W - 2 * p) / (xs.length - 1), H - p - (hi === lo ? .5 : (r.valor - lo) / (hi - lo)) * (H - 2 * p)];
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;margin-top:6px;display:block" role="img" aria-label="Tendencia de los últimos registros"><polyline fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${xs.map((r, i) => pt(r, i).join(',')).join(' ')}"/>${puntos ? xs.map((r, i) => { const [x, y] = pt(r, i); return `<circle cx="${x}" cy="${y}" r="4" fill="${color}"/>`; }).join('') : ''}</svg>`;
}
function pSalud(v){
  v.innerHTML = `${cabHero({ g: 'salud', eti: 'MyHealth', titulo: 'Mi salud', icono: 'heart-pulse', grande: `<span id="hN">${D.indicadores.length}</span><small>registros</small>`, sub: 'Peso, presión, glucosa y pulso, para llevarle a tu médico' })}
    <div class="modulos" style="margin-bottom:14px">${MODULOS.filter((x) => ['meditime', 'hydrolife', 'sleepcare', 'steptrack', 'mindcare', 'nutriscan'].includes(x.id)).map((x) => `<a class="modulo toc" href="${x.ruta}" data-vt="${vtMod(x)}"><span class="ico ${x.cls}">${ico(x.icono)}</span><span>${x.que}<small>${x.nombre}</small></span></a>`).join('')}</div>
    <div class="seccion">Indicadores<small>Toca para apuntar</small></div>
    <div class="rejilla" id="hTiles"></div>
    <section class="tarjeta"><h2>Historial</h2><div class="opciones" id="hTipos" style="margin-bottom:6px">${Object.entries(INDICADORES).map(([k, x], i) => `<button class="op" data-k="${k}" aria-pressed="${i === 0}">${x.corto || x.nombre.split(' ')[0]}</button>`).join('')}</div>
      <div id="hGraf"></div><ul class="lista" id="hLista"></ul></section>
    <a class="tarjeta toc" href="#consultas" data-vt="consultas" style="display:block;color:inherit;text-decoration:none"><div class="t-cab"><span class="ico">${ico('calendar')}</span><h2>Consultas y reportes</h2>${ico('chevron-right')}</div><p class="tenue">Tus citas médicas y el reporte en PDF para llevarle a tu médico.</p></a>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('activity')}</span><h2>Báscula o banda de pulso</h2></div><p class="tenue chico">Conecta por Bluetooth una báscula o una banda de pulso y el dato se apunta solo.</p>
      <button class="bt ancho" id="hBLE" style="margin-top:12px">${ico('activity')}Conectar aparato</button><p class="chico tenue" id="hBLEm" style="margin-top:8px"></p></section>
    <div class="aviso">${ico('info')}<span>Comparte estos datos con tu médico. VITALIA guarda tus registros, no da diagnósticos.</span></div>`;
  let tipo = 'peso';
  const tiles = () => { $('#hTiles', v).innerHTML = Object.entries(INDICADORES).map(([k, x]) => { const regs = D.indicadores.filter((r) => r.tipo === k), u = regs[0];
    return `<button class="ind" data-nuevo="${k}"><span class="ico vino">${ico(x.icono)}</span><b class="num">${u ? valorTxt(u) : '—'}</b><small>${x.nombre} · ${x.unidad}</small><small>${u ? fechaCorta(u.t) : 'Toca para apuntar'}</small>${linea(regs, { W: 140, H: 30, color: '#D7436A', puntos: false })}</button>`; }).join('');
    $('#hN', v).textContent = D.indicadores.length; };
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
  let ultimoBLE = 0;
  $('#hBLE', v).addEventListener('click', async () => {
    try{ const n = await conectarBLE((tipo, valor) => { if(Date.now() - ultimoBLE < 5000) return; ultimoBLE = Date.now();
        D.indicadores.unshift({ id: nuevoId(), tipo, valor, momento: '', nota: 'Bluetooth', t: Date.now() }); guardar(); tiles(); hist(); brindis(`${tipo === 'peso' ? 'Peso' : 'Pulso'}: ${nf.format(valor)} ${tipo === 'peso' ? 'kg' : 'lpm'}`); });
      $('#hBLEm', v).textContent = `Conectado a ${n}. Los datos se apuntan solos.`; }
    catch(x){ $('#hBLEm', v).textContent = x.name === 'NotFoundError' ? 'No elegiste ningún aparato.' : x.message; }
  });
  tiles(); hist();
}

/* ═════════ FamilyCare + SafeLocation ═════════ */
const soloDigitos = (t) => String(t || '').replace(/\D/g, '');
const wa = (tel, txt) => { let n = soloDigitos(tel); if(n.length === 10) n = '52' + n; return `https://wa.me/${n}?text=${encodeURIComponent(txt)}`; };
function pFamilia(v){
  v.innerHTML = `${cabHero({ g: 'familia', eti: 'FamilyCare · SafeLocation', titulo: 'Familia', icono: 'users', sub: 'Tu gente de confianza, a un toque' })}
    <section class="tarjeta" style="text-align:center"><h2>Alerta de emergencia</h2>
      <p class="tenue chico">Un toque: manda dónde estás, abre el micrófono para grabar lo que pasa y te da la ruta al hospital.</p>
      <div class="sos"><span class="anillo"></span><span class="anillo b"></span><button id="fUbic">${ico('navigation')}<span>Mandar mi ubicación</span></button></div>
      <div id="fUbicRes" style="text-align:left"></div></section>
    <section class="tarjeta"><h2>Contactos de emergencia</h2><ul class="lista" id="fLista"></ul>
      <button class="bt ancho" id="fAgregar" style="margin-top:10px">${ico('plus')}Agregar contacto</button></section>
    <div id="fTarde"></div>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('hand-heart')}</span><h2>Cuidar en familia</h2></div>
      <p class="tenue chico">Manda a un familiar sólo lo que tú elijas.</p>
      <div class="opciones" id="fQue" style="margin:12px 0;grid-template-columns:repeat(2,minmax(0,1fr))">${[['meds', 'Medicinas'], ['ind', 'Presión'], ['sueno', 'Sueño'], ['animo', 'Ánimo']].map(([k, t]) => `<button class="op" data-que="${k}" aria-pressed="${k !== 'animo'}">${t}</button>`).join('')}</div>
      <button class="bt prim ancho" id="fCompartir2">${ico('message-circle')}Compartir por WhatsApp</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico vino">${ico('siren')}</span><h2>Emergencia</h2></div>
      <a class="bt peligro ancho" href="tel:911" style="margin-bottom:10px">${ico('phone')}Llamar al 911</a>
      <p class="tenue chico">Con la alerta de arriba mandas tu ubicación a tus contactos, grabas lo que se oye y tienes la ruta al hospital.</p></section>`;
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
  /* LA ALERTA, de un solo toque: tu ubicación, el MICRÓFONO ABIERTO grabando lo que se oye y la ruta al hospital */
  let graba = null, rafMic = 0;
  const panelMic = () => `<div class="mic-vivo" id="fMic"><div class="mic-cab"><span class="punto"></span><b>Micrófono abierto</b><span class="num" id="fMicT">00:00</span></div>
      <div class="onda-mic" id="fMicOnda">${'<i></i>'.repeat(18)}</div>
      <p class="chico">Se graba lo que se oye para que tus contactos sepan qué pasa. Se queda en tu teléfono hasta que tú lo mandes.</p>
      <button class="bt peligro ancho" id="fMicParar">${ico('square')}Detener y mandar audio</button></div>`;
  const animarMic = () => { const barras = $$('#fMicOnda i', v);
    const paso = () => { if(!graba?.grabando || !barras[0]?.isConnected) return; const n = graba.nivel(), ms = Date.now();
      barras.forEach((b, i) => { b.style.transform = `scaleY(${Math.max(.08, Math.min(1, .1 + n * (.6 + .8 * Math.abs(Math.sin(ms / 140 + i * .9)))))})`; });
      const t = $('#fMicT', v), r = reloj(graba.segundos); if(t && t.textContent !== r) t.textContent = r; rafMic = requestAnimationFrame(paso); };
    paso(); };
  const audioListo = (f, seg) => { const m = $('#fMic', v); if(!m) return;
    if(!f || !f.size){ m.innerHTML = '<p class="chico">No se alcanzó a grabar audio.</p>'; return; }
    const url = URL.createObjectURL(f), compartible = !!navigator.canShare?.({ files: [f] });
    m.classList.add('listo');
    m.innerHTML = `<div class="mic-cab"><span class="ico vino">${ico('mic')}</span><b>Audio de la alerta</b><span class="num">${reloj(seg)}</span></div>
      <audio controls src="${url}" style="width:100%;margin:10px 0"></audio>
      ${compartible ? `<button class="bt prim ancho" id="fAudioMandar">${ico('message-circle')}Mandar audio</button>` : ''}
      <a class="bt ancho" href="${url}" download="${f.name}" style="margin-top:8px">${ico('download')}Guardar audio</a>`;
    $('#fAudioMandar', v)?.addEventListener('click', () => navigator.share({ files: [f], title: 'Alerta de VITALIA 360', text: 'Audio de mi alerta de emergencia (VITALIA 360).' }).catch(() => {})); };
  /* si sale de la pantalla con el micrófono abierto, se suelta el micrófono */
  addEventListener('hashchange', () => { if(graba?.grabando){ cancelAnimationFrame(rafMic); graba.detener(); } }, { once: true });
  $('#fUbic', v).addEventListener('click', () => {
    if(!$('#fMicHueco', v)) $('#fUbicRes', v).innerHTML = '<div id="fMicHueco"></div><div id="fUbicLista"></div>';
    if(!graba?.grabando && !$('#fMic.listo', v)){
      graba = nuevaGrabadora(); $('#fMicHueco', v).innerHTML = panelMic();
      graba.empezar().then(animarMic).catch((e) => { $('#fMicHueco', v).innerHTML = `<div class="aviso ambar">${ico('mic')}<span>${esc(e.name === 'NotAllowedError' ? 'No diste permiso al micrófono: la alerta sigue, pero sin audio.' : e.message)}</span></div>`; });
      $('#fMicParar', v).addEventListener('click', async () => { const s = graba.segundos; cancelAnimationFrame(rafMic); audioListo(await graba.detener(), s); });
    }
    const res = $('#fUbicLista', v), bt = $('#fUbic', v);
    if(!navigator.geolocation){ res.innerHTML = `<div class="aviso vino">${ico('info')}<span>Este teléfono no deja saber la ubicación.</span></div>`; return; }
    bt.disabled = true; bt.lastChild.textContent = 'Buscando…';
    navigator.geolocation.getCurrentPosition((p) => {
      bt.disabled = false; bt.lastChild.textContent = 'Mandar mi ubicación';
      const url = `https://maps.google.com/?q=${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`, txt = `Esta es mi ubicación ahora (VITALIA 360): ${url}`;
      const ruta = rutaHospital(p.coords.latitude, p.coords.longitude);
      res.innerHTML = `<p class="fuerte chico" style="margin:14px 0 8px">Ruta al hospital más cercano</p>
        <div class="fila"><a class="bt" href="${ruta.maps}" target="_blank" rel="noopener">${ico('route')}Maps</a><a class="bt" href="${ruta.waze}" target="_blank" rel="noopener">${ico('car')}Waze</a></div>
        <p class="chico tenue" style="margin:14px 0 8px">Tu ubicación está lista. ¿A quién se la mandas?</p>
        ${D.contactos.map((c) => `<a class="bt ancho" style="margin-bottom:8px" href="${wa(c.tel, txt)}" target="_blank" rel="noopener">${ico('message-circle')}${esc(c.nombre)} por WhatsApp</a>`).join('')}
        ${navigator.share ? `<button class="bt ancho" id="fCompartir">${ico('navigation')}Otra app</button>` : `<a class="bt ancho" href="${url}" target="_blank" rel="noopener">${ico('map-pin')}Ver en el mapa</a>`}`;
      $('#fCompartir', res)?.addEventListener('click', () => navigator.share({ title: 'Mi ubicación', text: txt }).catch(() => {}));
    }, () => { bt.disabled = false; bt.lastChild.textContent = 'Mandar mi ubicación'; res.innerHTML = `<div class="aviso vino">${ico('info')}<span>No pudimos saber dónde estás. Revisa que la ubicación esté activada para el navegador.</span></div>`; }, { enableHighAccuracy: true, timeout: 15000 });
  });
  /* lo que se comparte: el familiar recibe un resumen hecho aquí, por el WhatsApp de la persona */
  $('#fQue', v).addEventListener('click', (e) => { const b = e.target.closest('[data-que]'); if(b) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  $('#fCompartir2', v).addEventListener('click', () => {
    const que = $$('[data-que][aria-pressed="true"]', v).map((b) => b.dataset.que), hoy = leerDia(claveDia()), ds = dosisDeHoy(), r = [];
    if(que.includes('meds')) r.push(ds.length ? `Medicinas de hoy: ${ds.filter((x) => x.tomada).length} de ${ds.length} tomas (${ds.map((x) => `${x.h} ${x.m.nombre}${x.tomada ? ' (tomada)' : ''}`).join(', ')})` : 'Medicinas: ninguna apuntada');
    if(que.includes('ind')){ const pr = D.indicadores.find((x) => x.tipo === 'presion'), gl = D.indicadores.find((x) => x.tipo === 'glucosa'); r.push(`Presión: ${pr ? `${pr.valor}/${pr.valor2} (${fechaCorta(pr.t)})` : 'sin dato'} · Glucosa: ${gl ? `${gl.valor} mg/dL (${fechaCorta(gl.t)})` : 'sin dato'}`); }
    if(que.includes('sueno')){ const su = D.sueno[0]; r.push(`Sueño: ${su ? `${nf.format(su.horas)} h la última noche` : 'sin dato'}`); }
    if(que.includes('animo')) r.push(`Ánimo de hoy: ${CARAS.find(([n]) => n === hoy.animo)?.[1] || 'sin dato'}`);
    if(!r.length){ brindis('Elige qué compartir'); return; }
    const txt = `Mi resumen de VITALIA 360 (${fechaLarga()}):\n` + r.join('\n');
    hoja(`<h2>¿A quién se lo mandas?</h2>${D.contactos.length ? D.contactos.map((c) => `<a class="bt ancho" style="margin-bottom:8px" href="${wa(c.tel, txt)}" target="_blank" rel="noopener">${ico('message-circle')}${esc(c.nombre)}</a>`).join('') : '<p class="tenue">Agrega primero un contacto de confianza.</p>'}
      <a class="bt ancho" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${ico('message-circle')}Elegir en WhatsApp</a>`);
  });
  /* si una toma ya va tarde por más de una hora, se propone avisarle a alguien */
  const tarde = dosisDeHoy().filter((x) => !x.tomada && minDe(x.h) < new Date().getHours() * 60 + new Date().getMinutes() - 60);
  if(tarde.length && D.contactos.length){ const c = D.contactos[0], t = `Hola ${c.nombre}, te aviso desde VITALIA 360: no he marcado ${tarde.map((x) => `${x.m.nombre} de las ${x.h}`).join(' y ')}.`;
    $('#fTarde', v).innerHTML = `<div class="aviso ambar">${ico('bell')}<span>No has marcado ${esc(tarde.map((x) => `${x.m.nombre} de las ${x.h}`).join(' y '))}. <a href="${wa(c.tel, t)}" target="_blank" rel="noopener" style="color:inherit;font-weight:800">Avisar a ${esc(c.nombre)}</a></span></div>`; }
  lista();
}

/* ═════════ Perfil y privacidad ═════════ */
const AVISO = `<div class="chico" style="line-height:1.55">
  <p><b>Responsable:</b> VITALIA 360 (versión de demostración). Contacto: ______________.</p>
  <p><b>Qué datos usa:</b> nombre, edad, preferencias de alimentación, alergias, hábitos (agua, sueño, pasos, ánimo), medicamentos, indicadores de salud y contactos de emergencia. Los datos de salud son <b>datos personales sensibles</b> (Ley Federal de Protección de Datos Personales en Posesión de los Particulares).</p>
  <p><b>Para qué:</b> sólo para mostrarte tus registros, recordatorios y resúmenes dentro de la app.</p>
  <p><b>Dónde se guardan:</b> en esta versión, <b>sólo en tu teléfono</b>. No se mandan a ningún servidor ni se comparten con nadie. Tu ubicación sólo se usa cuando tú tocas «Mandar mi ubicación».</p>
  <p><b>Micrófono:</b> en el seguimiento de sueño no se graba audio: se mide qué tan fuerte suena y se descarta al instante. En la <b>alerta de emergencia</b> sí se graba lo que se oye, sólo cuando tú la activas; el audio se queda en tu teléfono y sólo sale si tú lo mandas.</p>
  <p><b>Tus derechos ARCO</b> (acceso, rectificación, cancelación y oposición): puedes ver y corregir todo en la app, descargar una copia de tus datos y borrarlos por completo desde Perfil.</p>
  <p><b>Importante:</b> VITALIA 360 es una herramienta de organización y bienestar. No da diagnósticos, no cambia dosis y no sustituye la atención médica.</p></div>`;
function pPrivacidad(v){ v.innerHTML = `${cabHero({ g: 'gris', eti: 'Tus datos', titulo: 'Privacidad', icono: 'lock', atras: vuelta('perfil') })}<section class="tarjeta">${AVISO}</section>`; }
function pPerfil(v){
  const p = D.perfil;
  v.innerHTML = `${cabHero({ g: 'marca', eti: 'Perfil', titulo: esc(p.nombre), icono: 'user', sub: [p.edad ? `${p.edad} años` : '', p.objetivo].filter(Boolean).join(' · ') })}
    <section class="tarjeta"><h2>Tus datos</h2>${perfilTu(p)}${perfilComida(p)}${perfilMetas(p)}<button class="bt prim ancho" id="pGuardar">Guardar cambios</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico">${ico('shield-check')}</span><h2>Privacidad</h2></div>
      <p class="tenue chico" style="margin-bottom:12px">Tus datos se guardan sólo en este teléfono. Aceptaste el aviso el ${new Date(p.consentimiento || Date.now()).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      <a class="bt ancho" href="#privacidad" style="margin-bottom:10px">${ico('lock')}Aviso de privacidad</a>
      <button class="bt ancho" id="pDescargar" style="margin-bottom:10px">${ico('download')}Descargar mis datos</button>
      <button class="bt peligro ancho" id="pBorrar">${ico('trash')}<span>Borrar todos mis datos</span></button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('user')}</span><h2>Cuenta Mazi</h2></div><div id="pCuenta"></div></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico ambar">${ico('star')}</span><h2>Tu plan</h2><span class="pronto" id="pPlanEt">${D.premium ? 'Premium' : 'Gratuito'}</span></div>
      <ul class="lista planes"><li><span class="txt"><b>Gratuito</b><small>Hábitos, medicamentos, agua, pasos, sueño e historial.</small></span></li>
      <li><span class="txt"><b>Premium · $79 al mes</b><small>Menús de la semana con VITALIA AI, foto del plato sin límite, reporte para el médico, familia ampliada y conexión con básculas y bandas.</small></span></li></ul>
      <button class="bt prim ancho" id="pPremium" style="margin-top:12px">${ico('star')}<span>${D.premium ? 'Volver al plan gratuito' : 'Probar Premium 7 días'}</span></button>
      <p class="chico tenue" style="margin-top:8px">Demostración: la prueba no cobra nada.</p></section>
    ${PIE}<p class="pie">Demo · versión 2.0</p>`;
  $('#pGuardar', v).addEventListener('click', () => {
    const n = leerPerfil(v);
    if(!n.nombre){ brindis('Pon tu nombre'); $('#fNombre', v).focus(); return; }
    D.perfil = { ...p, ...n }; guardar(); $('.hero h1', v).textContent = n.nombre; brindis('Cambios guardados');
  });
  $('#pDescargar', v).addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2)], { type: 'application/json' }));
    a.download = `vitalia-mis-datos-${claveDia()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); brindis('Descargando tus datos');
  });
  const cuentaUI = () => { $('#pCuenta', v).innerHTML = conCuenta() ? `<p>Entraste como <b>${esc(usuarioCuenta())}</b>. La IA de la foto del plato y de las preguntas ya funciona.</p><button class="bt ancho" id="pSalir" style="margin-top:12px">Salir de mi cuenta</button>`
      : '<p class="tenue chico">Con tu cuenta Mazi (gratis) se activa la IA: la foto del plato y las preguntas a VITALIA AI. Tus datos de salud siguen sólo en este teléfono.</p><button class="bt prim ancho" id="pEntrar" style="margin-top:12px">Crear cuenta o entrar</button>';
    $('#pSalir', v)?.addEventListener('click', () => { cerrarSesion(); cuentaUI(); brindis('Saliste de tu cuenta'); });
    $('#pEntrar', v)?.addEventListener('click', () => hojaCuenta({ ...H(), alEntrar: () => setTimeout(cuentaUI, 50) })); };
  cuentaUI();
  $('#pPremium', v).addEventListener('click', (e) => { D.premium = !D.premium; guardar(); e.currentTarget.lastChild.textContent = D.premium ? 'Volver al plan gratuito' : 'Probar Premium 7 días'; $('#pPlanEt', v).textContent = D.premium ? 'Premium' : 'Gratuito'; brindis(D.premium ? 'Premium activado por 7 días' : 'Plan gratuito'); });
  let pidio = 0;
  $('#pBorrar', v).addEventListener('click', (e) => {
    const b = e.currentTarget;
    if(Date.now() - pidio > 4000){ pidio = Date.now(); b.lastChild.textContent = 'Toca otra vez para borrar todo'; setTimeout(() => { if(b.isConnected) b.lastChild.textContent = 'Borrar todos mis datos'; }, 4000); return; }
    D = VACIO(); try{ localStorage.removeItem(LLAVE); }catch{} rutaActual = null; if(location.hash) location.hash = ''; else ir();
  });
}

/* ═════════ Próximamente ═════════ */
function pPronto(v, id){
  const nuevo = { vitaliaai: '#ai', healthmap: '#mapa', fitlife: '#fit', vitashop: '#tienda' }[id];
  if(nuevo){ v.innerHTML = ''; setTimeout(() => location.replace(nuevo), 0); return; }
  return pProntoViejo(v, id);
}
function pProntoViejo(v, id){
  const x = MODULOS.find((m) => m.id === id && m.pronto) || MODULOS.find((m) => m.id === 'vitaliaai'), p = D.perfil;
  v.innerHTML = `${cabHero({ g: x.g, eti: x.que, titulo: x.nombre, icono: x.icono, atras: vuelta('inicio'), sub: 'Próximamente en VITALIA 360' })}
    <section class="tarjeta" style="text-align:center"><span class="ico ${x.cls}" style="width:72px;height:72px;margin:6px auto 12px;border-radius:22px">${ico(x.icono)}</span>
      ${pronto}<p style="margin-top:12px">${esc(x.desc)}</p></section>
    ${x.id === 'vitaliaai' ? `<section class="tarjeta"><h2>Ya guardamos tus preferencias</h2>
      <ul class="lista"><li><span class="txt"><small>Objetivo</small><b>${esc(p.objetivo)}</b></span></li><li><span class="txt"><small>No consumes</small><b>${esc(p.noConsume || 'Nada indicado')}</b></span></li>
      <li><span class="txt"><small>Alergias</small><b>${esc(p.alergias || 'Ninguna indicada')}</b></span></li><li><span class="txt"><small>Actividad</small><b>${esc(p.actividad)}</b></span></li></ul></section>
      <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('shield-check')}</span><h2>Lo que VITALIA AI nunca hará</h2></div>
      <ul class="lista">${['Diagnosticar enfermedades.', 'Cambiar dosis de medicamentos.', 'Recomendar suspender un tratamiento.', 'Prometer resultados exactos de glucosa o de peso.'].map((t) => `<li>${ico('x')}<span class="txt">${t}</span></li>`).join('')}</ul>
      <p class="chico tenue" style="margin-top:8px">Con diabetes, enfermedad renal, embarazo o trastornos de la conducta alimentaria, un profesional de la salud revisa las recomendaciones.</p></section>` : ''}${PIE}`;
}

/* ═════════ VITALIA AI · menús, súper y preguntas ═════════ */
const H = () => ({ $, $$, esc, ico, nf, n0, D: () => D, guardar, dia, leerDia, claveDia, meta, cabHero, hoja, brindis, vuelta, avisosDe, PIE, contar, llenarAnillo, anillo, reducido, nuevoId, hhmm, durTxt, ultimos7, barras, LETRA, TIEMPOS });
let cambiosMenu = {}, semillaMenu = '';
const DIA_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const TIEMPO_DE = { desayuno: 'Desayuno', colacion1: 'Colación', comida: 'Comida', colacion2: 'Colación', cena: 'Cena' };
function pAI(v){
  const p = D.perfil, k = caloriasDia(p), prohibido = (n) => avisosDe(n).length > 0;
  if(!semillaMenu) semillaMenu = claveDia();
  const menu = (i) => menuDelDia({ kcal: k.kcal, prohibido, presupuesto: p.presupuesto, azar: semilla(semillaMenu + ':' + i), cambios: i === 0 ? cambiosMenu : {} });
  let vista = 'hoy';
  v.innerHTML = `${cabHero({ g: 'ai', eti: 'VITALIA AI', titulo: 'Tu menú', icono: 'sparkles', atras: vuelta('inicio'), grande: `${n0.format(k.kcal)}<small>kcal al día</small>`, sub: k.calculado ? 'Con tu peso, estatura, edad y actividad' : 'Referencia general: pon tu peso y estatura en Perfil' })}
    <div class="opciones" id="aiVista" style="margin-bottom:14px">${[['hoy', 'Hoy'], ['semana', 'Semana'], ['super', 'Súper']].map(([x, t]) => `<button class="op" data-vista="${x}" aria-pressed="${x === 'hoy'}">${t}</button>`).join('')}</div>
    <div id="aiMenu"></div>
    <section class="tarjeta"><div class="t-cab"><span class="ico ambar">${ico('sparkles')}</span><h2>Pregúntale a VITALIA</h2></div>
      <label class="campo"><span class="oculto">Tu pregunta</span><textarea class="entrada" id="aiPregunta" maxlength="1500" placeholder="Ej. ¿Qué ceno si salgo tarde del trabajo?"></textarea></label>
      <button class="bt prim ancho" id="aiPreguntar">${ico('sparkles')}<span>Preguntar</span></button><div id="aiRespuesta" aria-live="polite"></div></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('shield-check')}</span><h2>Lo que VITALIA AI nunca hará</h2></div>
      <ul class="lista">${['Diagnosticar enfermedades.', 'Cambiar dosis de medicamentos.', 'Recomendar suspender un tratamiento.', 'Prometer resultados exactos de glucosa o de peso.'].map((t) => `<li>${ico('x')}<span class="txt">${t}</span></li>`).join('')}</ul>
      <p class="chico tenue" style="margin-top:8px">Con diabetes, enfermedad renal, embarazo o trastornos de la conducta alimentaria, un profesional de la salud revisa las recomendaciones.</p></section>${PIE}`;
  const caja = $('#aiMenu', v);
  const filaItem = (t, x) => { const a = alimento(x.id); return `<li data-fila="${t.k}:${x.i}"><span class="txt"><b>${esc(a.nombre)}</b><small>${nf.format(x.porciones)} × ${esc(a.porcion)} · ${n0.format(a.kcal * x.porciones)} kcal</small></span><button class="mini-bt" data-cambia="${t.k}:${x.i}" aria-label="Cambiar ${esc(a.nombre)}">${ico('sliders-horizontal')}</button></li>`; };
  const tarjetaTiempo = (t) => `<section class="tarjeta menu-t" data-t="${t.k}"><div class="t-cab"><h2>${t.nombre}</h2><span class="tenue chico num">${n0.format(t.kcal)} kcal</span></div><ul class="lista">${t.items.map((x) => filaItem(t, x)).join('')}</ul>
    <button class="bt ancho" data-anota="${t.k}" style="margin-top:8px">${ico('plus')}Apuntar en mi día</button></section>`;
  const pinta = () => {
    if(vista === 'hoy'){ const d = menu(0), tot = totalDia(d);
      caja.innerHTML = `<div class="tarjeta menu-res"><div class="metricas-claras"><div><b class="num">${n0.format(tot.kcal)}</b><small>kcal</small></div><div><b class="num">${tot.prot} g</b><small>proteína</small></div><div><b class="num">${tot.fibra} g</b><small>fibra</small></div><div><b class="num">$${n0.format(costoDia(d))}</b><small>aprox.</small></div></div>
        <button class="bt ancho" id="aiOtro" style="margin-top:12px">${ico('sparkle')}Otro menú</button></div>${d.map(tarjetaTiempo).join('')}`; }
    else if(vista === 'semana'){ const hoy = new Date().getDay();
      caja.innerHTML = Array.from({ length: 7 }, (_, i) => { const d = menu(i);
        return `<section class="tarjeta"><div class="t-cab"><h2>${i ? DIA_SEMANA[(hoy + i) % 7] : 'Hoy'}</h2><span class="tenue chico num">${n0.format(totalDia(d).kcal)} kcal · $${n0.format(costoDia(d))}</span></div>
          <ul class="lista">${d.map((t) => `<li><span class="txt"><b>${t.nombre}</b><small>${t.items.map((x) => esc(alimento(x.id).nombre)).join(', ')}</small></span></li>`).join('')}</ul></section>`; }).join(''); }
    else { const l = listaSuper(Array.from({ length: 7 }, (_, i) => menu(i))), total = l.reduce((s2, x) => s2 + x.costo, 0);
      caja.innerHTML = `<section class="tarjeta"><div class="t-cab"><h2>Lista del súper</h2><span class="tenue chico">7 días</span></div>
        <ul class="lista">${l.map((x) => `<li><label style="display:flex;gap:12px;align-items:center;flex:1;min-width:0"><input type="checkbox" style="width:22px;height:22px;flex:none"><span class="txt"><b>${esc(x.nombre)}</b><small>${nf.format(x.porciones)} × ${esc(x.porcion)}</small></span></label><span class="num tenue">$${n0.format(x.costo)}</span></li>`).join('')}</ul>
        <p class="fuerte" style="text-align:right;margin-top:10px">Total aproximado: $${n0.format(total)}</p>
        <button class="bt prim ancho" id="aiCompartir" style="margin-top:12px">${ico('message-circle')}Mandar la lista por WhatsApp</button></section>`;
      $('#aiCompartir', v).addEventListener('click', () => open(`https://wa.me/?text=${encodeURIComponent('Lista del súper (VITALIA 360):\n' + l.map((x) => `- ${x.nombre}: ${nf.format(x.porciones)} × ${x.porcion}`).join('\n'))}`, '_blank', 'noopener')); }
  };
  $('#aiVista', v).addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if(!b) return; vista = b.dataset.vista; $$('[data-vista]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pinta(); });
  caja.addEventListener('click', (e) => {
    if(e.target.closest('#aiOtro')){ semillaMenu += '+'; cambiosMenu = {}; pinta(); brindis('Menú nuevo'); return; }
    const c = e.target.closest('[data-cambia]');
    if(c){ /* sólo cambia esa fila: lo demás del menú se queda quieto */
      cambiosMenu[c.dataset.cambia] = (cambiosMenu[c.dataset.cambia] || 0) + 1;
      const [tk] = c.dataset.cambia.split(':'), t = menu(0).find((x) => x.k === tk), sec = $(`.menu-t[data-t="${tk}"]`, caja);
      t.items.forEach((x) => { const li = $(`[data-fila="${tk}:${x.i}"]`, sec), a = alimento(x.id); if(!li) return; $('b', li).textContent = a.nombre; $('small', li).textContent = `${nf.format(x.porciones)} × ${a.porcion} · ${n0.format(a.kcal * x.porciones)} kcal`; li.classList.remove('rebote'); void li.offsetWidth; li.classList.add('rebote'); });
      $('.t-cab .num', sec).textContent = `${n0.format(t.kcal)} kcal`; return; }
    const an = e.target.closest('[data-anota]');
    if(an){ const t = menu(0).find((x) => x.k === an.dataset.anota);
      for(const x of t.items){ const a = alimento(x.id), m = (y) => Math.round((y || 0) * x.porciones * 10) / 10;
        dia().comidas.push({ id: nuevoId(), nombre: a.nombre, cantidad: `${nf.format(x.porciones)} × ${a.porcion}`, tiempo: TIEMPO_DE[t.k], kcal: m(a.kcal), carb: m(a.carb), prot: m(a.prot), grasa: m(a.grasa), fibra: m(a.fibra), azucar: m(a.azucar) }); }
      guardar(); brindis(`${t.nombre} apuntada en tu día`); }
  });
  $('#aiPreguntar', v).addEventListener('click', async (e) => {
    const b = e.currentTarget, q = $('#aiPregunta', v).value.trim(), r = $('#aiRespuesta', v);
    if(!q){ brindis('Escribe tu pregunta'); return; }
    if(!conCuenta()){ hojaCuenta({ ...H(), alEntrar: () => {} }); brindis('Crea tu cuenta Mazi para preguntarle a la IA'); return; }
    b.disabled = true; b.lastChild.textContent = 'Pensando…'; r.innerHTML = '';
    try{ const t = await preguntar(q, p); r.innerHTML = `<p class="respuesta-ia">${esc(t)}</p>`; }
    catch(x){ r.innerHTML = `<div class="aviso vino">${ico('info')}<span>${esc(x.message)}</span></div>`; if(x.cuenta) hojaCuenta({ ...H(), alEntrar: () => {} }); }
    finally{ b.disabled = false; b.lastChild.textContent = 'Preguntar'; }
  });
  pinta();
}

/* ═════════ La apertura: el logo se dibuja y vuela a su lugar ═════════ */
function apertura(){
  try{ if(sessionStorage.getItem('vitalia-abrio')) return; sessionStorage.setItem('vitalia-abrio', '1'); }catch{ return; }
  if(reducido) return;
  const a = document.createElement('div'); a.id = 'apertura'; a.setAttribute('aria-hidden', 'true');
  const letras = [...'VITALIA'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') + '<span style="--i:7">&nbsp;</span>' + [...'360'].map((c, i) => `<span class="m" style="--i:${i + 8}">${c}</span>`).join('');
  a.innerHTML = `<div class="fondo"></div><div class="centro"><div class="logo-a">${logo()}</div><div class="nombre">${letras}</div><div class="lema">Tu salud, conectada en un solo lugar</div></div>`;
  document.body.append(a);
  let hecho = false;
  const cerrar = () => {
    if(hecho) return; hecho = true;
    const la = $('.logo-a', a), dest = $('#vista [data-logo]');
    if(!dest || !la.animate){ a.classList.add('fuera'); setTimeout(() => a.remove(), 500); return; }
    const r1 = la.getBoundingClientRect(), r2 = dest.getBoundingClientRect();
    const dx = r2.left + r2.width / 2 - (r1.left + r1.width / 2), dy = r2.top + r2.height / 2 - (r1.top + r1.height / 2), s = r2.width / r1.width;
    dest.style.visibility = 'hidden'; a.classList.add('vuela');
    la.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }], { duration: 720, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' })
      .finished.then(() => { dest.style.visibility = ''; a.remove(); });
  };
  a.addEventListener('click', cerrar);
  setTimeout(cerrar, 2500);
}

/* ── el toque: la onda sale del dedo y lo tocado rebota al soltar (sin volver a crear nada: sólo una clase y una gota) ── */
const TOCABLE = '.bt, .mini-bt, .op, .toc, .mod, .ind, .chk, .cara, .sos button, nav.barra a, .hero .atras';
if(!reducido){
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(TOCABLE); if(!el || el.disabled) return;
    if(getComputedStyle(el).overflow !== 'hidden') return;
    const r = el.getBoundingClientRect(), o = document.createElement('span');
    o.className = 'onda-toque'; o.style.left = (e.clientX - r.left) + 'px'; o.style.top = (e.clientY - r.top) + 'px';
    o.style.setProperty('--r', Math.ceil(Math.hypot(r.width, r.height) / 8));
    el.prepend(o); setTimeout(() => o.remove(), 650);
  }, { passive: true });
  document.addEventListener('pointerup', (e) => {
    const el = e.target.closest(TOCABLE); if(!el) return;
    el.classList.remove('rebote'); void el.offsetWidth; el.classList.add('rebote');
    el.addEventListener('animationend', () => el.classList.remove('rebote'), { once: true });
  }, { passive: true });
}

/* ── arranque ── */
ir();
apertura();
if('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
