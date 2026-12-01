/* VITALIA 360 v2 · lo que en la v1 decía «Próximamente», ya funcionando.
   FitLife (rutinas con fotos y sesión guiada), HealthMap (servicios cercanos con OpenStreetMap), VitaShop (tienda
   de demostración), consultas y reporte para el médico, podómetro con el sensor del teléfono, recordatorios en el
   calendario del teléfono (.ics) y báscula o banda de pulso por Bluetooth.
   Cada pantalla recibe H: las piezas comunes de app.js (datos, hojas, brindis, íconos…). */

/* ═════════ FitLife · rutinas ═════════
   Fotos: Free Exercise DB (yuhonas, dominio público / Unlicense). Cada ejercicio trae dos fotos: alternarlas enseña
   el movimiento. Las instrucciones están escritas aquí, en español. */
import { rutaA } from './emergencia.js';
export const EJERCICIOS = {
  Bodyweight_Squat: ['Sentadilla', 'Pies al ancho de los hombros. Baja como si te sentaras, espalda recta y rodillas detrás de las puntas. Sube empujando con los talones.'],
  Pushups: ['Lagartija', 'Manos un poco más abiertas que los hombros y el cuerpo en línea. Baja el pecho y sube. Si cuesta, apoya las rodillas.'],
  Butt_Lift_Bridge: ['Puente de glúteo', 'Boca arriba, rodillas dobladas. Sube la cadera apretando los glúteos, sostén un segundo y baja despacio.'],
  Plank: ['Plancha', 'Antebrazos en el piso y el cuerpo recto de la cabeza a los talones. Aprieta el abdomen y respira.'],
  Bodyweight_Walking_Lunge: ['Desplante', 'Da un paso largo y baja hasta que las dos rodillas queden en ángulo recto. Sube y cambia de pierna.'],
  Crunches: ['Abdominal', 'Boca arriba, rodillas dobladas. Despega los hombros del piso con el abdomen, sin jalar el cuello.'],
  Mountain_Climbers: ['Escalador', 'En posición de lagartija, lleva una rodilla al pecho y cambia rápido, como si corrieras.'],
  Air_Bike: ['Bicicleta', 'Boca arriba, lleva el codo a la rodilla contraria mientras estiras la otra pierna. Alterna sin prisa.'],
  'Step-up_with_Knee_Raise': ['Subida al escalón', 'Sube a un escalón firme con una pierna y levanta la otra rodilla. Baja y alterna.'],
  Bench_Dips: ['Fondos en silla', 'Manos en el borde de una silla firme. Baja doblando los codos y sube con los brazos.'],
  Russian_Twist: ['Giro ruso', 'Sentado, inclínate un poco hacia atrás y gira el tronco de un lado al otro.'],
  Side_Bridge: ['Plancha lateral', 'De lado, apoyado en el antebrazo, sube la cadera y sostén. A la mitad cambia de lado.'],
  Superman: ['Superman', 'Boca abajo, levanta brazos y piernas al mismo tiempo, sostén y baja.'],
  Cat_Stretch: ['Gato', 'En cuatro puntos, redondea la espalda hacia arriba y luego déjala caer suave. Respira lento.'],
  Childs_Pose: ['Postura del niño', 'De rodillas, siéntate en los talones y estira los brazos al frente con la frente hacia el piso.'],
  Hamstring_Stretch: ['Estiramiento de pierna', 'Estira una pierna al frente e inclínate sin rebotar hasta sentir la parte de atrás del muslo.'],
  All_Fours_Quad_Stretch: ['Estiramiento de muslo', 'Desde cuatro puntos, toma un pie con la mano contraria y acércalo al glúteo. Cambia de lado.'],
  Leg_Press: ['Prensa de piernas', 'Pies al centro de la plataforma. Baja hasta 90° y empuja sin trabar las rodillas.'],
  Dumbbell_Bench_Press: ['Press de pecho', 'Acostado en la banca, sube las mancuernas sobre el pecho y baja despacio hasta la altura del pecho.'],
  'Full_Range-Of-Motion_Lat_Pulldown': ['Jalón al pecho', 'Jala la barra hacia la parte alta del pecho con la espalda, sin balancearte.'],
  Dumbbell_Shoulder_Press: ['Press de hombro', 'Sentado, sube las mancuernas sobre la cabeza y baja hasta la altura de las orejas.'],
  Seated_Cable_Rows: ['Remo sentado', 'Espalda recta, jala el agarre hacia el abdomen juntando los omóplatos.'],
  Barbell_Squat: ['Sentadilla con barra', 'Barra sobre la espalda alta. Baja con la espalda recta y sube con los talones.'],
  Leg_Extensions: ['Extensión de pierna', 'Sentado en la máquina, estira las piernas y baja despacio.'],
  Lying_Leg_Curls: ['Curl de pierna', 'Boca abajo en la máquina, dobla las rodillas llevando los talones al glúteo.'],
  Dumbbell_Bicep_Curl: ['Curl de bíceps', 'Codos pegados al cuerpo, sube las mancuernas doblando el codo y baja despacio.'],
  Triceps_Pushdown: ['Tríceps en polea', 'Codos pegados, empuja la barra hacia abajo hasta estirar los brazos.'],
  Walking_Treadmill: ['Caminadora', 'Camina a paso firme. Sube la inclinación un poco si se te hace fácil.'],
  Bicycling_Stationary: ['Bicicleta fija', 'Pedalea a un ritmo que te deje hablar con algo de esfuerzo.'],
  Elliptical_Trainer: ['Elíptica', 'Movimiento continuo, espalda recta y ayudándote con los brazos.'],
  Rowing_Stationary: ['Remadora', 'Empuja con las piernas, luego jala con los brazos; regresa en orden inverso.'],
};
/* [id, segundos] · vueltas · descanso entre ejercicios */
export const RUTINAS = [
  { id: 'casa1', nombre: 'Cuerpo completo en casa', lugar: 'Casa', nivel: 'Principiante', vueltas: 2, descanso: 20,
    lista: [['Bodyweight_Squat', 40], ['Pushups', 30], ['Butt_Lift_Bridge', 40], ['Plank', 30], ['Bodyweight_Walking_Lunge', 40], ['Crunches', 30]] },
  { id: 'estira', nombre: 'Estírate 10 minutos', lugar: 'Casa', nivel: 'Principiante', vueltas: 2, descanso: 10,
    lista: [['Cat_Stretch', 45], ['Childs_Pose', 45], ['Hamstring_Stretch', 60], ['All_Fours_Quad_Stretch', 60]] },
  { id: 'casa2', nombre: 'Quema en casa', lugar: 'Casa', nivel: 'Intermedio', vueltas: 3, descanso: 20,
    lista: [['Mountain_Climbers', 40], ['Air_Bike', 40], ['Step-up_with_Knee_Raise', 40], ['Bench_Dips', 30], ['Russian_Twist', 40], ['Side_Bridge', 40], ['Superman', 30]] },
  { id: 'gym1', nombre: 'Gimnasio: cuerpo completo', lugar: 'Gimnasio', nivel: 'Principiante', vueltas: 3, descanso: 45,
    lista: [['Leg_Press', 45], ['Dumbbell_Bench_Press', 45], ['Full_Range-Of-Motion_Lat_Pulldown', 45], ['Dumbbell_Shoulder_Press', 45], ['Seated_Cable_Rows', 45]] },
  { id: 'gym2', nombre: 'Gimnasio: piernas y brazos', lugar: 'Gimnasio', nivel: 'Intermedio', vueltas: 3, descanso: 45,
    lista: [['Barbell_Squat', 45], ['Leg_Extensions', 45], ['Lying_Leg_Curls', 45], ['Dumbbell_Bicep_Curl', 45], ['Triceps_Pushdown', 45]] },
  { id: 'cardio', nombre: 'Cardio en máquinas', lugar: 'Gimnasio', nivel: 'Principiante', vueltas: 1, descanso: 60,
    lista: [['Walking_Treadmill', 600], ['Bicycling_Stationary', 600], ['Elliptical_Trainer', 480], ['Rowing_Stationary', 300]] },
];
export const duracionRutina = (r) => Math.round((r.lista.reduce((s, [, t]) => s + t + r.descanso, 0) * r.vueltas - r.descanso) / 60);
const foto = (id, n) => `ejercicios/${id}-${n}.webp`;

export function pFit(v, H){
  const { $, $$, esc, ico, cabHero, vuelta, D, dia, leerDia, claveDia, ultimos7, barras, LETRA, guardar } = H;
  const p = D().perfil || {}, nivel = p.actividad === 'Mucha' ? 'Intermedio' : 'Principiante';
  const semana = () => { const dias = ultimos7(); return barras(dias.map((d) => (D().fit || []).filter((s) => s.fecha === claveDia(d)).reduce((a, s) => a + s.min, 0)), dias.map((d) => LETRA[d.getDay()]), { fmt: (x) => x + ' min' }); };
  let lugar = 'Casa';
  v.innerHTML = `${cabHero({ g: 'pasos', eti: 'FitLife', titulo: 'Rutinas', icono: 'dumbbell', atras: vuelta('inicio'), grande: `<span id="fMin">${(D().fit || []).filter((s) => s.fecha === claveDia()).reduce((a, s) => a + s.min, 0)}</span><small>min hoy</small>`, sub: 'Guiadas paso a paso, a tu ritmo' })}
    <div class="opciones" id="fLugar" style="margin-bottom:14px">${['Casa', 'Gimnasio'].map((x) => `<button class="op" data-l="${x}" aria-pressed="${x === lugar}">${x}</button>`).join('')}</div>
    <div id="fRutinas"></div>
    <section class="tarjeta"><h2>Tu semana</h2><p class="tenue chico">Minutos de rutina por día</p><div id="fSemana">${semana()}</div></section>
    <div class="aviso">${ico('info')}<span>Si tienes una lesión, presión alta sin control o estás embarazada, pregúntale a tu médico antes de empezar.</span></div>`;
  const pinta = () => { $('#fRutinas', v).innerHTML = RUTINAS.filter((r) => r.lugar === lugar).map((r) => `<button class="tarjeta toc rutina" data-r="${r.id}">
      <img src="${foto(r.lista[0][0], 0)}" alt="" loading="lazy" width="96" height="96"><span class="txt"><b>${esc(r.nombre)}</b><small>${duracionRutina(r)} min · ${r.lista.length} ejercicios · ${r.nivel}${r.nivel === nivel ? ' · <em>para ti</em>' : ''}</small></span>${ico('chevron-right')}</button>`).join(''); };
  $('#fLugar', v).addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if(!b) return; lugar = b.dataset.l; $$('[data-l]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pinta(); });
  $('#fRutinas', v).addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if(b) verRutina(RUTINAS.find((r) => r.id === b.dataset.r), H, () => { $('#fSemana', v).innerHTML = semana(); $('#fMin', v).textContent = (D().fit || []).filter((s) => s.fecha === claveDia()).reduce((a, s) => a + s.min, 0); }); });
  pinta();
}
function verRutina(r, H, listo){
  const { hoja, esc } = H;
  hoja(`<h2>${esc(r.nombre)}</h2><p class="tenue chico">${duracionRutina(r)} min · ${r.vueltas} ${r.vueltas === 1 ? 'vuelta' : 'vueltas'} · descanso de ${r.descanso} s</p>
    <ul class="lista">${r.lista.map(([id, t]) => `<li><img class="ej-mini" src="${foto(id, 1)}" alt="" width="56" height="56" loading="lazy"><span class="txt"><b>${EJERCICIOS[id][0]}</b><small>${t >= 120 ? Math.round(t / 60) + ' min' : t + ' s'} · ${esc(EJERCICIOS[id][1])}</small></span></li>`).join('')}</ul>
    <button class="bt prim ancho" data-empezar style="margin-top:14px">Empezar</button>`, (d) => {
    d.querySelector('[data-empezar]').addEventListener('click', () => { d.close(); setTimeout(() => sesion(r, H, listo), 240); });
  });
}
/* la sesión guiada: foto que alterna, cuenta regresiva con anillo, voz y el siguiente ejercicio */
function sesion(r, H, listo){
  const { $, ico, brindis, dia, guardar, D, claveDia, reducido } = H;
  const pasos = []; for(let v = 0; v < r.vueltas; v++) r.lista.forEach(([id, t], i) => { pasos.push({ id, t }); if(!(v === r.vueltas - 1 && i === r.lista.length - 1)) pasos.push({ descanso: true, t: r.descanso, sigue: r.lista[(i + 1) % r.lista.length][0] }); });
  const ov = document.createElement('div'); ov.id = 'fitOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', r.nombre);
  ov.innerHTML = `<div class="fit-arriba"><span id="fxPaso"></span><button class="mini-bt luz" id="fxCerrar" aria-label="Terminar">${ico('x')}</button></div>
    <div class="fit-foto"><img id="fxA" alt=""><img id="fxB" alt=""></div>
    <h2 id="fxNombre"></h2><p id="fxComo" class="fit-como"></p>
    <div class="fit-reloj"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff22" stroke-width="8"/><circle id="fxArco" cx="60" cy="60" r="52" fill="none" stroke="#7CE0B8" stroke-width="8" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="0" transform="rotate(-90 60 60)"/></svg><b id="fxSeg" class="num"></b></div>
    <div class="fila fit-bts"><button class="bt vidrio" id="fxPausa">${ico('timer')}<span>Pausa</span></button><button class="bt vidrio" id="fxSalta">${ico('chevron-right')}<span>Siguiente</span></button></div>`;
  document.body.append(ov);
  const voz = (t) => { try{ if(!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-MX'; speechSynthesis.speak(u); }catch{} };
  let i = -1, resta = 0, pausa = false, alterna = 0, hecho = 0; const t0 = Date.now();
  const ir = (n) => {
    i = n; if(i >= pasos.length) return fin(true);
    const p = pasos[i], id = p.descanso ? p.sigue : p.id; resta = p.t;
    $('#fxA').src = `ejercicios/${id}-0.webp`; $('#fxB').src = `ejercicios/${id}-1.webp`;
    $('#fxNombre').textContent = p.descanso ? 'Descansa' : EJERCICIOS[id][0];
    $('#fxComo').textContent = p.descanso ? `Sigue: ${EJERCICIOS[id][0]}` : EJERCICIOS[id][1];
    $('#fxPaso').textContent = `${pasos.slice(0, i + 1).filter((x) => !x.descanso).length} de ${pasos.filter((x) => !x.descanso).length}`;
    ov.classList.toggle('descanso', !!p.descanso);
    voz(p.descanso ? `Descansa. Sigue ${EJERCICIOS[id][0]}` : EJERCICIOS[id][0]);
    tick(true);
  };
  const tick = (nuevo) => {
    const p = pasos[i]; $('#fxSeg').textContent = resta >= 120 ? `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}` : resta;
    $('#fxArco').setAttribute('stroke-dashoffset', (326.7 * (1 - resta / p.t)).toFixed(1));
    if(!nuevo && resta <= 3 && resta > 0) voz(String(resta));
  };
  const hilo = setInterval(() => {
    if(pausa) return;
    alterna++; if(!reducido) ov.querySelector('.fit-foto').classList.toggle('b', alterna % 2 === 1);
    if(!pasos[i].descanso) hecho++;
    resta--; if(resta <= 0) ir(i + 1); else tick();
  }, 1000);
  const fin = (completa) => {
    clearInterval(hilo); try{ speechSynthesis.cancel(); }catch{}
    const min = Math.max(1, Math.round((Date.now() - t0) / 60000));
    if(hecho >= 30){ (D().fit ||= []).push({ fecha: claveDia(), rutina: r.id, min, t: Date.now() }); dia().minutos = (dia().minutos || 0) + min; guardar(); }
    ov.classList.add('fuera'); setTimeout(() => ov.remove(), 300);
    brindis(hecho >= 30 ? (completa ? `¡Rutina completa! ${min} min sumados` : `${min} min sumados a tu día`) : 'Rutina cancelada');
    listo?.();
  };
  $('#fxPausa').addEventListener('click', (e) => { pausa = !pausa; e.currentTarget.lastChild.textContent = pausa ? 'Seguir' : 'Pausa'; });
  $('#fxSalta').addEventListener('click', () => ir(i + 1));
  $('#fxCerrar').addEventListener('click', () => fin(false));
  ir(0);
}

/* ═════════ HealthMap · servicios cercanos ═════════
   Los lugares salen de OpenStreetMap (Overpass, gratis y sin llave). El mapa es Leaflet (BSD-2, en vendor/). */
export const TIPOS_SALUD = { hospital: ['Hospital', 'heart-pulse'], clinic: ['Clínica', 'heart-pulse'], doctors: ['Consultorio', 'user'], pharmacy: ['Farmacia', 'pill'],
  dentist: ['Dentista', 'shield-check'], psychotherapist: ['Psicología', 'brain'], psychologist: ['Psicología', 'brain'], dietitian: ['Nutrición', 'salad'], nutritionist: ['Nutrición', 'salad'], laboratory: ['Laboratorio', 'activity'], physiotherapist: ['Fisioterapia', 'dumbbell'] };
const distKm = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
export function lugaresDeOverpass(j, lat, lon){
  return (j.elements || []).map((e) => {
    const t = e.tags || {}, tipo = TIPOS_SALUD[t.healthcare] ? t.healthcare : t.amenity, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    if(!TIPOS_SALUD[tipo] || la == null) return null;
    return { id: e.type + e.id, tipo, nombre: t.name || `${TIPOS_SALUD[tipo][0]} sin nombre`, lat: la, lon: lo, km: distKm(lat, lon, la, lo), tel: t.phone || t['contact:phone'] || '', horario: t.opening_hours || '', calle: [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ') };
  }).filter(Boolean).sort((a, b) => a.km - b.km);
}
let leaflet = null;
/* el mapa se arma DESPUÉS de que su hoja de estilos cargó: sin ella los cuadros no se acomodan y en el iPhone sólo se
   veía el fondo con dos puntos (Carlos, 1 dic) */
const cargarLeaflet = () => leaflet || (leaflet = Promise.all([
  new Promise((ok) => { const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; css.onload = css.onerror = ok; document.head.append(css); }),
  new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = () => ok(window.L); s.onerror = () => mal(new Error('No cargó el mapa')); document.head.append(s); }),
]).then(([, L]) => L).catch((e) => { leaflet = null; throw e; }));
/* el color de cada tipo de lugar, para su pin */
const COLOR_TIPO = { Hospital: '#D7436A', Clínica: '#E0703F', Consultorio: '#6B5CE3', Farmacia: '#2BA88A', Dentista: '#1C8EAF', Psicología: '#7B2FC9', Nutrición: '#3B944A', Laboratorio: '#2463C9', Fisioterapia: '#C2410C' };
export function pMapa(v, H){
  const { $, $$, esc, ico, cabHero, vuelta } = H;
  v.innerHTML = `${cabHero({ g: 'salud', eti: 'HealthMap', titulo: 'Cerca de ti', icono: 'map-pin', atras: vuelta('inicio'), sub: 'Clínicas, hospitales, farmacias y especialistas' })}
    <section class="tarjeta mapa-t"><div id="hmMapa" class="hm-mapa" role="img" aria-label="Mapa de servicios de salud cercanos"></div>
      <div class="fila" style="margin-top:12px"><button class="bt prim" id="hmBuscar">${ico('navigation')}Buscar cerca de mí</button></div>
      <div class="opciones hm-radio" id="hmRadio">${[1, 3, 5].map((k) => `<button class="op" data-km="${k}" aria-pressed="${k === 3}">${k} km</button>`).join('')}</div>
      <p class="chico tenue" id="hmEstado" style="margin-top:10px">Toca «Buscar cerca de mí». Tu ubicación sólo se usa para esta búsqueda.</p></section>
    <div id="hmCercano"></div>
    <div class="carrusel-chips" id="hmFiltros" hidden></div>
    <ul class="lista hm-lista" id="hmLista"></ul>
    <p class="pie">Datos de lugares: colaboradores de OpenStreetMap. Revisa horarios por teléfono antes de ir.</p>`;
  let km = 3, lugares = [], filtro = 'todos', mapa = null, capa = null, yo = null, capaYo = null, marcas = {};
  const pinta = () => {
    const vis = lugares.filter((l) => filtro === 'todos' || TIPOS_SALUD[l.tipo][0] === filtro);
    $('#hmLista', v).innerHTML = vis.slice(0, 40).map((l) => `<li class="hm-lugar" data-id="${l.id}"><span class="ico vino">${ico(TIPOS_SALUD[l.tipo][1])}</span><span class="txt"><b>${esc(l.nombre)}</b><small>${TIPOS_SALUD[l.tipo][0]} · ${l.km < 1 ? Math.round(l.km * 1000) + ' m' : l.km.toFixed(1) + ' km'}${l.calle ? ' · ' + esc(l.calle) : ''}${l.horario ? ' · ' + esc(l.horario) : ''}</small><span class="rutas"><a href="${rutaA(l.lat, l.lon).maps}" target="_blank" rel="noopener" aria-label="Ruta a ${esc(l.nombre)} en Google Maps">${ico('route')}Maps</a><a href="${rutaA(l.lat, l.lon).waze}" target="_blank" rel="noopener" aria-label="Ruta a ${esc(l.nombre)} en Waze">${ico('car')}Waze</a></span></span>
      ${l.tel ? `<a class="mini-bt" href="tel:${esc(l.tel.replace(/[^\d+]/g, ''))}" aria-label="Llamar a ${esc(l.nombre)}">${ico('phone')}</a>` : ''}</li>`).join('')
      || '<li><span class="txt tenue">No encontramos lugares de ese tipo tan cerca. Prueba con más kilómetros.</span></li>';
    if(mapa && window.L){ const L = window.L; capa?.remove(); marcas = {};
      capa = L.layerGroup(vis.slice(0, 60).map((l) => { const [t, ic] = TIPOS_SALUD[l.tipo], r = rutaA(l.lat, l.lon);
        const m = L.marker([l.lat, l.lon], { icon: L.divIcon({ className: 'hm-pin', html: `<span style="--c:${COLOR_TIPO[t] || '#D7436A'}">${ico(ic)}</span>`, iconSize: [40, 48], iconAnchor: [20, 46], popupAnchor: [0, -42] }), title: l.nombre })
          .bindPopup(`<b>${esc(l.nombre)}</b><br><small>${t} · ${l.km < 1 ? Math.round(l.km * 1000) + ' m' : l.km.toFixed(1) + ' km'}</small><div class="hm-pop"><a href="${r.maps}" target="_blank" rel="noopener">Maps</a><a href="${r.waze}" target="_blank" rel="noopener">Waze</a></div>`);
        marcas[l.id] = m; return m; })).addTo(mapa);
      const puntos = vis.slice(0, 60).map((l) => [l.lat, l.lon]); if(yo) puntos.push([yo.lat, yo.lon]);
      if(puntos.length > 1) mapa.fitBounds(puntos, { padding: [36, 36], maxZoom: 16 }); else if(yo) mapa.setView([yo.lat, yo.lon], 15); }
  };
  const buscar = async (lat, lon) => {
    yo = { lat, lon }; $('#hmEstado', v).textContent = 'Buscando lugares cerca…';
    const q = `[out:json][timeout:25];(nwr["amenity"~"^(hospital|clinic|doctors|pharmacy|dentist)$"](around:${km * 1000},${lat},${lon});nwr["healthcare"~"^(psychotherapist|psychologist|dietitian|nutritionist|laboratory|physiotherapist)$"](around:${km * 1000},${lat},${lon}););out center 150;`;
    try{
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if(!r.ok) throw new Error('El servicio de mapas está ocupado (' + r.status + '). Prueba en un minuto.');
      lugares = lugaresDeOverpass(await r.json(), lat, lon);
      const h = lugares.find((l) => l.tipo === 'hospital') || lugares.find((l) => l.tipo === 'clinic'), rh = h && rutaA(h.lat, h.lon);
      $('#hmCercano', v).innerHTML = h ? `<section class="tarjeta hm-cercano"><div class="t-cab"><span class="ico vino">${ico('heart-pulse')}</span><h2>${TIPOS_SALUD[h.tipo][0]} más cercano</h2></div>
        <p class="fuerte">${esc(h.nombre)}</p><p class="chico tenue">${h.km < 1 ? Math.round(h.km * 1000) + ' m' : h.km.toFixed(1) + ' km'} de ti</p>
        <div class="fila" style="margin-top:12px"><a class="bt prim" href="${rh.maps}" target="_blank" rel="noopener">${ico('route')}Maps</a><a class="bt" href="${rh.waze}" target="_blank" rel="noopener">${ico('car')}Waze</a></div></section>` : '';
      $('#hmEstado', v).textContent = `${lugares.length} lugares a menos de ${km} km.`;
      const tipos = [...new Set(lugares.map((l) => TIPOS_SALUD[l.tipo][0]))];
      const f = $('#hmFiltros', v); f.hidden = !tipos.length;
      f.innerHTML = ['todos', ...tipos].map((t) => `<button class="op" data-f="${t}" aria-pressed="${t === filtro}">${t === 'todos' ? 'Todos' : t}</button>`).join('');
      try{
        const L = await cargarLeaflet();
        if(!mapa){
          mapa = L.map($('#hmMapa', v), { zoomControl: false, attributionControl: true });
          /* el dibujo del mapa: Esri (sin llave). Los de OpenStreetMap le contestaban «Access blocked» al iPhone de Carlos (el «fondo
             naranja» eran sus rayas amarillas y negras) y los de CARTO ya piden llave; OSM queda de respaldo si Esri falla */
          let capaMapa = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Mapa: Esri · Datos: OpenStreetMap y otros' });
          let fallas = 0; capaMapa.on('tileerror', () => { if(++fallas !== 5) return; mapa.removeLayer(capaMapa);
            capaMapa = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: 'Datos: OpenStreetMap' }).addTo(mapa); });
          capaMapa.addTo(mapa); L.control.zoom({ position: 'bottomright' }).addTo(mapa);
        }
        mapa.setView([lat, lon], km <= 1 ? 15 : km <= 3 ? 14 : 13); mapa.invalidateSize();
        capaYo?.remove();
        capaYo = L.layerGroup([L.circle([lat, lon], { radius: km * 1000, color: '#2463C9', weight: 1.5, opacity: .5, fillColor: '#2463C9', fillOpacity: .06, interactive: false }),
          L.marker([lat, lon], { icon: L.divIcon({ className: 'hm-yo', html: '<i></i>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, zIndexOffset: 1000 })]).addTo(mapa);
      }catch{}
      pinta();
    }catch(e){ $('#hmEstado', v).textContent = e.message.startsWith('El servicio') ? e.message : 'No hay conexión con el servicio de mapas. Prueba otra vez.'; }
  };
  $('#hmBuscar', v).addEventListener('click', () => {
    if(!navigator.geolocation){ $('#hmEstado', v).textContent = 'Este teléfono no deja saber la ubicación.'; return; }
    $('#hmEstado', v).textContent = 'Buscando dónde estás…';
    navigator.geolocation.getCurrentPosition((p) => buscar(p.coords.latitude, p.coords.longitude),
      () => { $('#hmEstado', v).innerHTML = 'No pudimos saber dónde estás. <button class="bt" id="hmQro" style="margin-top:8px;width:100%">Buscar en el centro de Querétaro</button>'; $('#hmQro', v).addEventListener('click', () => buscar(20.5931, -100.3920)); },
      { enableHighAccuracy: true, timeout: 15000 });
  });
  $('#hmRadio', v).addEventListener('click', (e) => { const b = e.target.closest('[data-km]'); if(!b) return; km = +b.dataset.km; $$('[data-km]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if(yo) buscar(yo.lat, yo.lon); });
  $('#hmLista', v).addEventListener('click', (e) => { if(e.target.closest('a')) return; const li = e.target.closest('[data-id]'); const m = li && marcas[li.dataset.id]; if(!m || !mapa) return;
    mapa.flyTo(m.getLatLng(), 16, { duration: .8 }); m.openPopup(); $('#hmMapa', v).scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#hmFiltros', v).addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if(!b) return; filtro = b.dataset.f; $$('[data-f]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pinta(); });
}

/* ═════════ VitaShop · tienda de demostración ═════════
   No cobra nada: el pedido queda apuntado como demostración. Lo que choca con lo que la persona no consume se marca,
   y las promociones van marcadas como tales (lo pide el documento del proyecto). */
export const PRODUCTOS = [
  { id: 'p1', nombre: 'Avena integral 1 kg', cat: 'Alimentación', precio: 54, icono: 'salad', contiene: ['gluten'] },
  { id: 'p2', nombre: 'Almendras naturales 200 g', cat: 'Alimentación', precio: 79, icono: 'leaf', contiene: ['almendra'] },
  { id: 'p3', nombre: 'Bebida de almendra sin azúcar 1 L', cat: 'Alimentación', precio: 46, icono: 'glass-water', contiene: ['almendra'], promo: '2×$80' },
  { id: 'p4', nombre: 'Leche deslactosada light 1 L', cat: 'Alimentación', precio: 29, icono: 'glass-water', contiene: ['leche', 'lacteos'] },
  { id: 'p5', nombre: 'Crema de cacahuate natural', cat: 'Alimentación', precio: 68, icono: 'apple', contiene: ['cacahuate'] },
  { id: 'p6', nombre: 'Tortillas de nopal (12 pzas)', cat: 'Alimentación', precio: 38, icono: 'leaf', contiene: [] },
  { id: 'p7', nombre: 'Atún en agua (3 latas)', cat: 'Alimentación', precio: 72, icono: 'utensils', contiene: ['atun', 'pescado'] },
  { id: 'p8', nombre: 'Té de manzanilla (25 sobres)', cat: 'Alimentación', precio: 32, icono: 'sun', contiene: [] },
  { id: 'p9', nombre: 'Jabón neutro para piel sensible', cat: 'Higiene', precio: 35, icono: 'droplets', contiene: [] },
  { id: 'p10', nombre: 'Bloqueador solar FPS 50', cat: 'Higiene', precio: 189, icono: 'sun', contiene: [], promo: '15 % menos' },
  { id: 'p11', nombre: 'Gel antibacterial 500 ml', cat: 'Higiene', precio: 49, icono: 'droplet', contiene: [] },
  { id: 'p12', nombre: 'Tapete de yoga', cat: 'Ejercicio', precio: 249, icono: 'dumbbell', contiene: [] },
  { id: 'p13', nombre: 'Ligas de resistencia (3 pzas)', cat: 'Ejercicio', precio: 159, icono: 'activity', contiene: [] },
  { id: 'p14', nombre: 'Termo de 1 litro con marcas de hora', cat: 'Ejercicio', precio: 199, icono: 'glass-water', contiene: [], promo: 'Envío gratis' },
  { id: 'p15', nombre: 'Báscula digital', cat: 'Monitoreo', precio: 329, icono: 'scale', contiene: [] },
  { id: 'p16', nombre: 'Baumanómetro digital de brazo', cat: 'Monitoreo', precio: 689, icono: 'gauge', contiene: [] },
  { id: 'p17', nombre: 'Glucómetro con 25 tiras', cat: 'Monitoreo', precio: 459, icono: 'droplets', contiene: [] },
  { id: 'p18', nombre: 'Pastillero semanal', cat: 'Monitoreo', precio: 89, icono: 'pill', contiene: [] },
];
export function pTienda(v, H){
  const { $, $$, esc, ico, cabHero, vuelta, D, guardar, avisosDe, hoja, brindis, n0, nuevoId } = H;
  const cats = ['Todo', ...new Set(PRODUCTOS.map((p) => p.cat))]; let cat = 'Todo';
  const carrito = () => (D().carrito ||= {});
  v.innerHTML = `${cabHero({ g: 'ai', eti: 'VitaShop', titulo: 'Tienda', icono: 'shopping-bag', atras: vuelta('inicio'), sub: 'Para tu bienestar, respetando lo que no consumes' })}
    <div class="carrusel-chips" id="tCats">${cats.map((c) => `<button class="op" data-c="${c}" aria-pressed="${c === cat}">${c}</button>`).join('')}</div>
    <div class="productos" id="tLista"></div>
    <div class="aviso ambar">${ico('info')}<span>Tienda de demostración: los precios son de ejemplo y no se cobra nada.</span></div>
    <button class="bt prim ancho carrito-bt" id="tCarrito" hidden></button>`;
  const total = () => Object.entries(carrito()).reduce((s, [id, n]) => s + PRODUCTOS.find((p) => p.id === id).precio * n, 0);
  const piezas = () => Object.values(carrito()).reduce((a, b) => a + b, 0);
  const barra = () => { const b = $('#tCarrito', v), n = piezas(); b.hidden = !n; b.textContent = `Ver carrito · ${n} ${n === 1 ? 'producto' : 'productos'} · $${n0.format(total())}`; };
  const pinta = () => { $('#tLista', v).innerHTML = PRODUCTOS.filter((p) => cat === 'Todo' || p.cat === cat).map((p) => {
    const av = avisosDe([p.nombre, ...p.contiene].join(' ')), n = carrito()[p.id] || 0;
    return `<article class="producto toc" data-p="${p.id}"><span class="prod-ico">${ico(p.icono)}</span>${p.promo ? `<span class="promo">Promoción · ${esc(p.promo)}</span>` : ''}
      <b>${esc(p.nombre)}</b><small>${p.cat}</small>${av.length ? `<small class="no-consume">Contiene algo que no consumes: ${esc(av.join(', '))}</small>` : ''}
      <div class="prod-pie"><span class="precio num">$${n0.format(p.precio)}</span><button class="mini-bt" data-mas="${p.id}" aria-label="Agregar ${esc(p.nombre)}">${ico('plus')}</button></div>
      <span class="prod-n num" data-n="${p.id}"${n ? '' : ' hidden'}>${n}</span></article>`; }).join(''); };
  $('#tCats', v).addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if(!b) return; cat = b.dataset.c; $$('[data-c]', v).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pinta(); });
  $('#tLista', v).addEventListener('click', (e) => { const b = e.target.closest('[data-mas]'); if(!b) return; const id = b.dataset.mas; carrito()[id] = (carrito()[id] || 0) + 1; guardar();
    const n = $(`[data-n="${id}"]`, v); n.textContent = carrito()[id]; n.hidden = false; barra(); brindis('Agregado al carrito'); });
  $('#tCarrito', v).addEventListener('click', () => hoja(`<h2>Tu carrito</h2><ul class="lista" id="cLista"></ul><p class="fuerte" id="cTotal" style="text-align:right;margin:10px 0"></p>
      <label class="campo"><span>¿A dónde lo mandamos?</span><input class="entrada" id="cDir" maxlength="120" placeholder="Calle, número y colonia"></label>
      <div class="opciones" id="cPago" style="margin-bottom:14px">${['Pago al recibir', 'Transferencia'].map((x, i) => `<button class="op" data-pago="${x}" aria-pressed="${!i}">${x}</button>`).join('')}</div>
      <p class="chico" id="cErr" style="color:var(--vino);min-height:22px;margin:0" role="alert"></p>
      <button class="bt prim ancho" data-pedir>Hacer pedido de demostración</button>`, (d) => {
    let pago = 'Pago al recibir';
    const lista = () => { $('#cLista', d).innerHTML = Object.entries(carrito()).map(([id, n]) => { const p = PRODUCTOS.find((x) => x.id === id); return `<li><span class="txt"><b>${esc(p.nombre)}</b><small>${n} × $${p.precio}</small></span><button class="mini-bt quitar" data-q="${id}" aria-label="Quitar uno">${ico('minus')}</button></li>`; }).join('') || '<li><span class="txt tenue">Tu carrito está vacío.</span></li>'; $('#cTotal', d).textContent = `Total: $${n0.format(total())}`; };
    d.addEventListener('click', (e) => {
      const q = e.target.closest('[data-q]'); if(q){ const id = q.dataset.q; if(--carrito()[id] <= 0) delete carrito()[id]; guardar(); lista(); barra(); pinta(); return; }
      const bp = e.target.closest('[data-pago]'); if(bp){ pago = bp.dataset.pago; $$('[data-pago]', d).forEach((x) => x.setAttribute('aria-pressed', String(x === bp))); }
      if(!e.target.closest('[data-pedir]')) return;
      if(!piezas()) return void ($('#cErr', d).textContent = 'Tu carrito está vacío.');
      if($('#cDir', d).value.trim().length < 6) return void ($('#cErr', d).textContent = 'Falta a dónde lo mandamos.');
      const folio = 'VS-' + nuevoId().slice(-5).toUpperCase();
      (D().pedidos ||= []).unshift({ folio, t: Date.now(), total: total(), pago, productos: { ...carrito() } }); D().carrito = {}; guardar();
      d.querySelector('.hoja').innerHTML = `<h2>¡Pedido recibido!</h2><p>Folio <b>${folio}</b> · ${esc(pago)}</p><p class="tenue" style="margin-top:8px">Es un pedido de demostración: no se cobró nada y nadie lo va a entregar.</p><button class="bt prim ancho" data-cerrar style="margin-top:14px">Listo</button>`;
      d.querySelector('[data-cerrar]').addEventListener('click', () => d.close()); barra(); pinta();
    });
    lista();
  }));
  pinta(); barra();
}

/* ═════════ Consultas y reporte para el médico ═════════ */
export function pConsultas(v, H){
  const { $, esc, ico, cabHero, vuelta, D, guardar, hoja, brindis, nuevoId } = H;
  const citas = () => (D().citas ||= []);
  v.innerHTML = `${cabHero({ g: 'salud', eti: 'MyHealth', titulo: 'Consultas', icono: 'calendar', atras: vuelta('salud'), sub: 'Tus citas y tu reporte para el médico' })}
    <section class="tarjeta"><h2>Próximas citas</h2><ul class="lista" id="qLista"></ul><button class="bt prim ancho" id="qNueva" style="margin-top:10px">${ico('plus')}Nueva cita</button></section>
    <section class="tarjeta"><div class="t-cab"><span class="ico azul">${ico('download')}</span><h2>Reporte para tu médico</h2></div>
      <p class="tenue chico">Tus medicamentos, indicadores, sueño, actividad y ánimo de los últimos 30 días, en una hoja para imprimir o guardar en PDF.</p>
      <button class="bt ancho" id="qReporte" style="margin-top:12px">${ico('download')}Ver y guardar el reporte</button></section>`;
  const pinta = () => { const hoy = new Date().toISOString().slice(0, 10), l = citas().filter((c) => c.fecha >= hoy).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    $('#qLista', v).innerHTML = l.map((c) => `<li><span class="ico azul">${ico('calendar')}</span><span class="txt"><b>${new Date(c.fecha + 'T12:00').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })} · ${c.hora}</b><small>${esc(c.medico)}${c.esp ? ' · ' + esc(c.esp) : ''}${c.lugar ? ' · ' + esc(c.lugar) : ''}</small></span>
      <button class="mini-bt" data-ics="${c.id}" aria-label="Agregar al calendario">${ico('bell')}</button><button class="mini-bt quitar" data-q="${c.id}" aria-label="Borrar cita">${ico('trash')}</button></li>`).join('') || '<li><span class="txt tenue">No tienes citas apuntadas.</span></li>'; };
  $('#qLista', v).addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]'); if(q){ D().citas = citas().filter((c) => c.id !== q.dataset.q); guardar(); pinta(); return; }
    const i = e.target.closest('[data-ics]'); if(i){ const c = citas().find((x) => x.id === i.dataset.ics); bajarICS(`cita-${c.fecha}.ics`, icsCita(c)); brindis('Ábrelo para agregarlo a tu calendario'); }
  });
  $('#qNueva', v).addEventListener('click', () => hoja(`<h2>Nueva cita</h2>
      <div class="fila"><label class="campo"><span>Día</span><input class="entrada" id="qFecha" type="date"></label><label class="campo"><span>Hora</span><input class="entrada" id="qHora" type="time" value="10:00"></label></div>
      <label class="campo"><span>Médico</span><input class="entrada" id="qMedico" maxlength="60" placeholder="Ej. Dra. López"></label>
      <label class="campo"><span>Especialidad (opcional)</span><input class="entrada" id="qEsp" maxlength="40"></label>
      <label class="campo"><span>Lugar (opcional)</span><input class="entrada" id="qLugar" maxlength="80"></label>
      <p class="chico" id="qErr" style="color:var(--vino);min-height:22px;margin:0" role="alert"></p>
      <div class="fila"><button class="bt" data-cerrar>Cancelar</button><button class="bt prim" data-ok>Guardar</button></div>`, (d) => {
    d.addEventListener('click', (e) => {
      if(e.target.closest('[data-cerrar]')) d.close();
      if(!e.target.closest('[data-ok]')) return;
      const c = { id: nuevoId(), fecha: $('#qFecha', d).value, hora: $('#qHora', d).value, medico: $('#qMedico', d).value.trim(), esp: $('#qEsp', d).value.trim(), lugar: $('#qLugar', d).value.trim() };
      if(!c.fecha || !c.hora || !c.medico) return void ($('#qErr', d).textContent = 'Falta el día, la hora o el médico.');
      citas().push(c); guardar(); d.close(); pinta(); brindis('Cita guardada');
    });
  }));
  $('#qReporte', v).addEventListener('click', () => reporte(H));
  pinta();
}
/* el reporte: una hoja limpia que se imprime o se guarda en PDF desde el diálogo del teléfono */
function reporte(H){
  const { esc, D, leerDia, claveDia, nf, n0 } = H, d = D(), p = d.perfil || {}, hace30 = Date.now() - 30 * 864e5;
  const dias = []; for(let i = 29; i >= 0; i--){ const x = new Date(); x.setDate(x.getDate() - i); dias.push(leerDia(claveDia(x))); }
  const prom = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const inds = (d.indicadores || []).filter((r) => r.t >= hace30), sue = (d.sueno || []).slice(0, 30).filter((s) => s.horas);
  const filasInd = inds.slice(0, 40).map((r) => `<tr><td>${new Date(r.t).toLocaleDateString('es-MX')}</td><td>${{ peso: 'Peso', presion: 'Presión', glucosa: 'Glucosa', pulso: 'Pulso' }[r.tipo]}</td><td>${r.tipo === 'presion' ? `${r.valor}/${r.valor2}` : nf.format(r.valor)} ${{ peso: 'kg', presion: 'mmHg', glucosa: 'mg/dL', pulso: 'lpm' }[r.tipo]}</td><td>${esc(r.momento || r.nota || '')}</td></tr>`).join('');
  const el = document.createElement('div'); el.id = 'imprimir';
  el.innerHTML = `<div class="rep"><div class="rep-cab"><div><h1>Reporte de salud</h1><p>${esc(p.nombre || '')}${p.edad ? ' · ' + p.edad + ' años' : ''} · ${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div><b>VITALIA 360</b></div>
    <h2>Medicamentos</h2>${(d.meds || []).length ? `<table><tr><th>Medicamento</th><th>Dosis</th><th>Horarios</th></tr>${d.meds.map((m) => `<tr><td>${esc(m.nombre)}</td><td>${esc(m.dosis)}</td><td>${(m.horas || []).join(', ')}</td></tr>`).join('')}</table>` : '<p>Sin medicamentos apuntados.</p>'}
    <h2>Indicadores (últimos 30 días)</h2>${filasInd ? `<table><tr><th>Fecha</th><th>Indicador</th><th>Valor</th><th>Nota</th></tr>${filasInd}</table>` : '<p>Sin registros.</p>'}
    <h2>Hábitos (promedio de 30 días)</h2><table><tr><th>Agua</th><th>Pasos</th><th>Actividad</th><th>Sueño</th><th>Ánimo</th></tr>
      <tr><td>${nf.format(prom(dias.map((x) => x.agua)))} vasos</td><td>${n0.format(prom(dias.map((x) => x.pasos)))}</td><td>${n0.format(prom(dias.map((x) => x.minutos)))} min</td><td>${sue.length ? nf.format(prom(sue.map((s) => s.horas))) + ' h' : '—'}</td><td>${(() => { const a = dias.map((x) => x.animo).filter(Boolean); return a.length ? nf.format(prom(a)) + ' de 5' : '—'; })()}</td></tr></table>
    ${p.alergias || p.noConsume ? `<h2>Alergias y restricciones</h2><p>${esc([p.alergias && 'Alergias: ' + p.alergias, p.noConsume && 'No consume: ' + p.noConsume].filter(Boolean).join(' · '))}</p>` : ''}
    <p class="rep-pie">Registros hechos por la persona en VITALIA 360. No es un diagnóstico.</p></div>
    <div class="rep-bts"><button class="bt prim" data-imp>Imprimir o guardar PDF</button><button class="bt" data-cerrar>Cerrar</button></div>`;
  document.body.append(el); document.documentElement.classList.add('con-reporte'); scrollTo(0, 0);
  el.querySelector('[data-imp]').addEventListener('click', () => print());
  el.querySelector('[data-cerrar]').addEventListener('click', () => { el.remove(); document.documentElement.classList.remove('con-reporte'); });
}

/* ═════════ Recordatorios en el calendario del teléfono (.ics) ═════════
   Una web no puede sonar a la hora exacta con la app cerrada; el calendario del teléfono sí. */
const pad = (n) => String(n).padStart(2, '0');
const fechaICS = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const escICS = (t) => String(t || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
const evento = ({ uid, inicio, min = 10, titulo, desc = '', regla = '', aviso = 0 }) => ['BEGIN:VEVENT', `UID:${uid}@vitalia360`, `DTSTAMP:${fechaICS(new Date())}`, `DTSTART:${fechaICS(inicio)}`, `DTEND:${fechaICS(new Date(+inicio + min * 6e4))}`,
  `SUMMARY:${escICS(titulo)}`, desc && `DESCRIPTION:${escICS(desc)}`, regla && `RRULE:${regla}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escICS(titulo)}`, `TRIGGER:-PT${aviso}M`, 'END:VALARM', 'END:VEVENT'].filter(Boolean);
const envolver = (evs) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Grupo Mazi//VITALIA 360//ES', 'CALSCALE:GREGORIAN', ...evs.flat(), 'END:VCALENDAR'].join('\r\n');
export function icsMedicinas(meds, { agua = false } = {}){
  const hoy = new Date(); const evs = [];
  for(const m of meds) for(const h of m.horas || []){ const [a, b] = h.split(':').map(Number), d = new Date(hoy); d.setHours(a, b, 0, 0);
    evs.push(evento({ uid: `${m.id}-${h.replace(':', '')}`, inicio: d, titulo: `Tomar ${m.nombre}`, desc: `${m.dosis}. Márcalo en VITALIA 360.`, regla: 'FREQ=DAILY' })); }
  if(agua) for(const h of [9, 11, 13, 15, 17, 19]){ const d = new Date(hoy); d.setHours(h, 0, 0, 0); evs.push(evento({ uid: `agua-${h}`, inicio: d, min: 5, titulo: 'Toma un vaso de agua', regla: 'FREQ=DAILY' })); }
  return envolver(evs);
}
export const icsCita = (c) => envolver([evento({ uid: 'cita-' + c.id, inicio: new Date(`${c.fecha}T${c.hora}`), min: 60, titulo: `Cita: ${c.medico}`, desc: [c.esp, c.lugar].filter(Boolean).join(' · '), aviso: 120 })]);
export function bajarICS(nombre, texto){
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/calendar;charset=utf-8' })); a.download = nombre;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}

/* ═════════ Podómetro: contar pasos con el sensor del teléfono ═════════
   Un paso es un pico de la aceleración (sin la gravedad) arriba de un umbral, con al menos 0.3 s entre picos. */
export function nuevoContador(){
  let lento = 9.81, suave = 0, sube = false, ultimo = -1e9, pasos = 0;
  return { muestra(ax, ay, az, t){
    const m = Math.hypot(ax, ay, az); lento += (m - lento) * .02; const x = m - lento; suave += (x - suave) * .4;
    if(suave > 1.2 && !sube && t - ultimo > 300){ sube = true; ultimo = t; pasos++; } else if(suave < .3) sube = false;
    return pasos; }, get pasos(){ return pasos; } };
}
export async function podometro(H, alPaso){
  const { brindis } = H;
  if(typeof DeviceMotionEvent === 'undefined'){ brindis('Este teléfono no tiene sensor de movimiento'); return null; }
  /* el iPhone pide permiso; otros navegadores también traen la función y a veces contestan que no aunque sí manden
     datos. Por eso se escucha de todos modos y, si en 3 s no llega nada, se dice qué revisar. */
  if(typeof DeviceMotionEvent.requestPermission === 'function'){ try{ await DeviceMotionEvent.requestPermission(); }catch{} }
  const c = nuevoContador(); let llego = false;
  const oir = (e) => { const a = e.accelerationIncludingGravity; if(!a || a.x == null) return; llego = true; alPaso(c.muestra(a.x, a.y, a.z, e.timeStamp || performance.now())); };
  addEventListener('devicemotion', oir);
  const vigia = setTimeout(() => { if(!llego) brindis('No llegan datos del sensor: revisa el permiso de movimiento'); }, 3000);
  return { parar(){ clearTimeout(vigia); removeEventListener('devicemotion', oir); return c.pasos; } };
}

/* ═════════ Báscula o banda de pulso por Bluetooth (servicios estándar) ═════════
   Chrome en Android y computadora; Safari del iPhone no deja usar Bluetooth desde una página. */
export const leerPulso = (dv) => (dv.getUint8(0) & 1) ? dv.getUint16(1, true) : dv.getUint8(1);
export const leerPeso = (dv) => { const libras = dv.getUint8(0) & 1, crudo = dv.getUint16(1, true); return libras ? Math.round(crudo * .01 * .4536 * 10) / 10 : Math.round(crudo * .005 * 10) / 10; };
export async function conectarBLE(alDato){
  if(!navigator.bluetooth) throw new Error('Este navegador no deja conectar aparatos por Bluetooth. En Android usa Chrome; en iPhone, Safari no lo permite.');
  const disp = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }, { services: ['weight_scale'] }] });
  const srv = await disp.gatt.connect();
  const conecta = async (servicio, caract, tipo, leer) => { try{ const s = await srv.getPrimaryService(servicio), c = await s.getCharacteristic(caract); await c.startNotifications(); c.addEventListener('characteristicvaluechanged', (e) => alDato(tipo, leer(e.target.value))); return true; }catch{ return false; } };
  const ok = (await conecta('heart_rate', 'heart_rate_measurement', 'pulso', leerPulso)) | (await conecta('weight_scale', 'weight_measurement', 'peso', leerPeso));
  if(!ok) throw new Error('Ese aparato no manda pulso ni peso.');
  return disp.name || 'aparato';
}
