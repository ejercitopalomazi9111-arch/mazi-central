// GERALDMED Central — app.js
// Centro de mando prehospitalario · operado por Consultoría Libra para el programa TAMP de GERALDMED.
'use strict';
(function(){
const $ = s => document.querySelector(s);
const svg = window.svg;

// ---------- h() ----------
function h(tag, props){
  const el = document.createElement(tag);
  if(props) for(const k in props){
    const v = props[k];
    if(v==null||v===false) continue;
    if(k==='html') el.innerHTML = v;
    else if(k==='text') el.textContent = v;
    else if(k==='class') el.className = v;
    else if(k.slice(0,2)==='on') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if(k==='style') el.setAttribute('style', v);
    else el.setAttribute(k, v);
  }
  for(let i=2;i<arguments.length;i++) add(el, arguments[i]);
  return el;
}
function add(el, c){
  if(c==null||c===false) return;
  if(Array.isArray(c)){ c.forEach(x=>add(el,x)); return; }
  el.appendChild(c.nodeType?c:document.createTextNode(c));
}
function frag(){ const f=document.createDocumentFragment(); for(let i=0;i<arguments.length;i++) add(f,arguments[i]); return f; }
function raw(s){ const d=document.createElement('span'); d.style.display='contents'; d.innerHTML=s; return d; }

// ---------- IndexedDB ----------
let DB;
function abrir(){
  return new Promise((res,rej)=>{
    const r = indexedDB.open('geraldmed', 2);
    r.onupgradeneeded = e => {
      const db = e.target.result;
      if(!db.objectStoreNames.contains('fraps')) db.createObjectStore('fraps',{keyPath:'id'});
      if(!db.objectStoreNames.contains('pacientes')) db.createObjectStore('pacientes',{keyPath:'id'});
      if(!db.objectStoreNames.contains('ambulatoria')) db.createObjectStore('ambulatoria',{keyPath:'id'});
      if(!db.objectStoreNames.contains('checklists')) db.createObjectStore('checklists',{keyPath:'id'});
      if(!db.objectStoreNames.contains('kv')) db.createObjectStore('kv',{keyPath:'k'});
    };
    r.onsuccess = e => { DB=e.target.result; res(DB); };
    r.onerror = e => rej(e);
  });
}
function tx(store, modo){ return DB.transaction(store, modo).objectStore(store); }
function put(store, val){ return new Promise((res,rej)=>{ const r=tx(store,'readwrite').put(val); r.onsuccess=()=>res(val); r.onerror=rej; }); }
function del(store, key){ return new Promise((res,rej)=>{ const r=tx(store,'readwrite').delete(key); r.onsuccess=()=>res(); r.onerror=rej; }); }
function all(store){ return new Promise((res,rej)=>{ const r=tx(store,'readonly').getAll(); r.onsuccess=()=>res(r.result||[]); r.onerror=rej; }); }
function get(store, key){ return new Promise((res,rej)=>{ const r=tx(store,'readonly').get(key); r.onsuccess=()=>res(r.result); r.onerror=rej; }); }

const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);

// perfil en memoria (para la marca de agua y firmas)
let PERFIL = {};

// ---------- UI base ----------
function toast(msg){
  let t=$('#toast'); if(!t){ t=h('div',{class:'toast',id:'toast'}); document.body.appendChild(t); }
  t.innerHTML = svg('check')+'<span></span>'; t.querySelector('span').textContent = msg;
  requestAnimationFrame(()=>t.classList.add('on'));
  clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('on'), 2200);
}

// ---------- Marca de agua rastreable (anti-fuga) ----------
function iniciarMarca(){
  const capa = $('#marcaAgua'); if(!capa) return;
  const nombre = (PERFIL.nombre||'GERALDMED').toUpperCase();
  const num = PERFIL.num ? (' · '+PERFIL.num) : '';
  const fecha = new Date().toLocaleDateString('es-MX',{day:'2-digit',month:'2-digit',year:'numeric'});
  const esc = t => t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const svgTile = "data:image/svg+xml;utf8,"+encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='210'>"+
    "<g transform='rotate(-24 150 105)' text-anchor='middle' font-family='Arial,sans-serif' font-size='14' font-weight='700' fill='#0B1220'>"+
    "<text x='150' y='96'>"+esc((nombre+num).slice(0,30))+"</text><text x='150' y='116'>GERALDMED · "+fecha+"</text></g></svg>");
  capa.style.backgroundImage = "url(\""+svgTile+"\")";
  capa.style.display = 'block';
}
// difuminar al mandar la app al fondo (una grabación de reojo capta menos)
function protegerFondo(){
  let velo = h('div',{id:'veloPriv', style:'position:fixed;inset:0;z-index:9000;background:var(--ink);color:#fff;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;text-align:center;padding:30px'},
    h('span',{class:'logo', style:'width:52px;height:52px'}, raw(svg('cruz'))),
    h('div',{style:'font-weight:800;font-size:18px'},'Contenido protegido'),
    h('div',{class:'sub', style:'color:#8EA0C6;max-width:260px'},'Vuelve a GERALDMED para seguir. El contenido clínico es confidencial.'));
  document.body.appendChild(velo);
  document.addEventListener('visibilitychange', ()=>{ velo.style.display = document.hidden ? 'flex' : 'none'; });
  document.addEventListener('contextmenu', e=>{ if(e.target.closest('#app')) e.preventDefault(); });
}

// ---------- Menú ----------
const MENU = [
 {g:"General"},
 {id:'dashboard', n:'Dashboard', ic:'dash'},
 {id:'frap', n:'FRAP', ic:'frap'},
 {id:'pacientes', n:'Atención al paciente', ic:'camilla'},
 {id:'ambulatoria', n:'Atención ambulatoria', ic:'gota'},
 {g:"Consulta clínica"},
 {id:'alfaclinica', n:'Guía clínica', ic:'libro'},
 {id:'farmacopedia', n:'Farmacopedia', ic:'pastilla'},
 {id:'viaaerea', n:'Vía aérea y ventilación', ic:'pulmon'},
 {g:"Simulación y estudio"},
 {id:'simcardio', n:'Simulación cardiovascular', ic:'corazon'},
 {id:'ecg', n:'ECG / Electrocardiografía', ic:'ecg'},
 {id:'manuales', n:'Manuales y temario', ic:'carpeta'},
 {g:"Operación"},
 {id:'checkunidad', n:'Checklist de unidad', ic:'camion'},
 {id:'checkinsumos', n:'Checklist de insumos', ic:'checkbox'},
 {id:'guardias', n:'Guardias', ic:'calendario'},
 {g:"Cuenta"},
 {id:'perfil', n:'Mi perfil', ic:'user'},
 {id:'ajustes', n:'Ajustes', ic:'gear'}
];

// ---------- Shell ----------
let ACTUAL='dashboard';
function shell(){
  const app = $('#app');
  app.innerHTML='';
  const top = h('div',{class:'top'},
    h('button',{class:'ic-btn', 'aria-label':'Menú', onclick:()=>abrirDrawer(true)}, raw(svg('menu'))),
    h('h1',{}, h('span',{class:'logo'}, raw(svg('cruz'))), h('span',{}, 'GERALDMED ', h('span',{class:'marca'},'CENTRAL'))),
    h('div',{class:'sp'}),
    h('button',{class:'ic-btn','aria-label':'Mi perfil', onclick:()=>go('perfil')}, raw(svg('user')))
  );
  const cont = h('div',{id:'contenido'});
  const velo = h('div',{class:'velo',id:'velo', onclick:()=>abrirDrawer(false)});
  const drawer = h('aside',{class:'drawer',id:'drawer'},
    h('div',{class:'cab'},
      h('span',{class:'logo'}, raw(svg('cruz'))),
      h('div',{}, h('div',{class:'tit'},'GERALDMED'), h('div',{class:'sub'},'por Consultoría Libra'))
    ),
    buildNav()
  );
  app.append(top, cont, velo, drawer);
}

function buildNav(){
  const nav = h('nav',{});
  MENU.forEach(m=>{
    if(m.g){ nav.appendChild(h('div',{class:'gr'}, m.g)); return; }
    const b = h('button',{class:'mi'+(m.id===ACTUAL?' sel':''), 'data-id':m.id, onclick:()=>go(m.id)},
      raw(svg(m.ic)), h('span',{}, m.n), m.pill?h('span',{class:'pill'}, m.pill):null);
    nav.appendChild(b);
  });
  return nav;
}
function abrirDrawer(on){ $('#drawer').classList.toggle('on',on); $('#velo').classList.toggle('on',on); }

function go(id){
  ACTUAL=id; abrirDrawer(false);
  document.querySelectorAll('.mi').forEach(e=>e.classList.toggle('sel', e.getAttribute('data-id')===id));
  const cont=$('#contenido'); cont.innerHTML='';
  const v = (VIEWS[id]||VIEWS.pronto)(id);
  cont.appendChild(v);
  window.scrollTo(0,0);
}

// ---------- helpers de formulario ----------
function campo(label, el){ return h('div',{class:'campo'}, h('label',{}, label), el); }
function input(val, on, attrs){
  const i=h('input',{class:'inp', value:val||'', oninput:e=>on(e.target.value)});
  if(attrs) for(const k in attrs) i.setAttribute(k,attrs[k]);
  return i;
}
function area(val, on, attrs){
  const t=h('textarea',{class:'inp', oninput:e=>on(e.target.value)}, val||'');
  if(attrs) for(const k in attrs) t.setAttribute(k,attrs[k]);
  return t;
}
function sel(opts, val, on){
  const s=h('select',{class:'inp', onchange:e=>on(e.target.value)});
  opts.forEach(o=> s.appendChild(h('option',{value:o, selected:o===val?'selected':null}, o||'— seleccionar —')));
  return s;
}
function vacio(ic,t,d){ return h('div',{class:'vacio'}, raw(svg(ic)), h('div',{class:'t'},t), d?h('div',{},d):null); }
function fab(txt,fn){ return h('div',{class:'fab'}, h('button',{class:'btn pri', onclick:fn}, raw(svg('mas')), txt)); }
function cab(t,sub,extra){ return h('div',{class:'fila', style:'justify-content:space-between;align-items:flex-start'},
  h('div',{}, h('div',{class:'h2'},t), sub?h('div',{class:'sub', style:'margin:0'},sub):null), extra||null); }

// ---------- Vistas ----------
const VIEWS = {};

// Dashboard
VIEWS.dashboard = function(){
  const v = h('div',{class:'vista'});
  const relojH = h('div',{class:'h'}); const relojF = h('div',{class:'f'});
  const reloj = h('div',{class:'reloj'},
    h('div',{}, relojH, relojF),
    h('div',{class:'t'}, 'Hora local · Querétaro', h('b',{id:'relojHora'},''))
  );
  function tic(){
    const d=new Date();
    relojH.textContent = d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'});
    relojF.textContent = d.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
    const rh=$('#relojHora'); if(rh) rh.textContent = d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  }
  tic(); clearInterval(window._tic); window._tic=setInterval(tic,1000);
  v.appendChild(reloj);

  v.appendChild(h('div',{class:'h3'},'Accesos rápidos'));
  const accesos = [
    ['frap','Nuevo FRAP','frap'],['pacientes','Pacientes','camilla'],
    ['farmacopedia','Farmacopedia','pastilla'],['alfaclinica','Guía clínica','libro'],
    ['simcardio','Simulación','corazon'],['manuales','Manuales','carpeta']
  ];
  const g = h('div',{class:'grid2'});
  accesos.forEach(a=> g.appendChild(
    h('button',{class:'acc', onclick:()=>go(a[0])}, h('span',{class:'ico'}, raw(svg(a[2]))), h('span',{class:'t'}, a[1]))
  ));
  v.appendChild(g);

  v.appendChild(h('div',{class:'h3'},'Mis FRAPs recientes'));
  const lista = h('div',{}); v.appendChild(lista);
  all('fraps').then(fr=>{
    fr.sort((a,b)=>b.creado-a.creado);
    if(!fr.length){ lista.appendChild(vacio('camilla','Sin FRAPs registrados','Crea el primero desde el botón rojo.')); return; }
    fr.slice(0,5).forEach(f=> lista.appendChild(itemFrap(f)));
  });

  v.appendChild(h('div',{class:'h3'},'Aviso operativo'));
  v.appendChild(h('div',{class:'aviso'}, raw(svg('alerta')),
    h('div',{class:'t'}, h('b',{},'Plataforma de entrenamiento y operación de GERALDMED. '),'El contenido clínico es de referencia educativa: verifica siempre contra el protocolo institucional vigente y el criterio médico antes de administrar.')));

  v.appendChild(fab('Nuevo FRAP', ()=>go('frap')));
  return v;
};

function itemFrap(f){
  const nom = f.paciente && f.paciente.nombre ? f.paciente.nombre : 'Paciente sin nombre';
  const fecha = new Date(f.creado).toLocaleDateString('es-MX',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
  return h('button',{class:'item', style:'width:100%', onclick:()=>frapEditar(f.id)},
    h('div',{class:'av'}, (nom[0]||'P').toUpperCase()),
    h('div',{class:'tx'}, h('div',{class:'n'}, nom), h('div',{class:'d'}, (f.tipo||'Atención')+' · '+(f.folio||'sin folio')+' · '+fecha)),
    h('span',{class:'chip '+(f.estado==='Cerrado'?'v':'g')}, f.estado||'Borrador')
  );
}

// ---------- FRAP ----------
let FRAP=null, FTAB='tipo';
const FTABS=[['tipo','Tipo','frap'],['tiempo','Tiempos','reloj'],['paciente','Paciente','user'],
  ['vitales','Vitales','corazon'],['eval','Evaluación','checkbox'],['atencion','Atención','jeringa'],
  ['traslado','Traslado','camion'],['firma','Firmas','firma']];

VIEWS.frap = function(){ if(!FRAP) FRAP = nuevoFrap(); return frapVista(); };
function nuevoFrap(){
  return {id:uid(), creado:Date.now(), estado:'Borrador', tipo:'Atención', causa:'Clínica',
    folio:'', unidad:'', tiempos:{}, paciente:{}, vitales:{}, serie:[], eval:{}, lesiones:{regiones:[]},
    via:[], atencion:'', notas:'', proc:[], meds:[], gps:{}, traslado:{}, firmas:[]};
}
function frapEditar(id){ get('fraps',id).then(f=>{ FRAP=f||nuevoFrap(); if(!FRAP.serie)FRAP.serie=[]; if(!FRAP.eval)FRAP.eval={}; if(!FRAP.lesiones)FRAP.lesiones={regiones:[]}; if(!FRAP.via)FRAP.via=[]; if(!FRAP.traslado)FRAP.traslado={}; FTAB='tiempo'; go('frap'); }); }

function frapVista(){
  const v = h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between;margin-bottom:4px'},
    h('div',{}, h('div',{class:'h2'},'FRAP'), h('div',{class:'sub', style:'margin:0'}, (FRAP.folio||'Nuevo')+' · '+FRAP.tipo)),
    h('div',{class:'fila', style:'gap:8px'},
      h('button',{class:'btn gh sm', onclick:()=>{ if(confirm('¿Empezar un FRAP nuevo? Se perderá lo no guardado.')){ FRAP=nuevoFrap(); FTAB='tipo'; go('frap'); } }}, raw(svg('mas')),'Nuevo'),
      h('button',{class:'btn pri sm', onclick:guardarFrap}, raw(svg('check')),'Guardar'))
  ));
  const tabs = h('div',{class:'tabs'});
  FTABS.forEach(t=> tabs.appendChild(
    h('button',{class:'tab'+(t[0]===FTAB?' on':''), onclick:()=>{FTAB=t[0]; pintarTab();}}, raw(svg(t[2])), t[1])
  ));
  v.appendChild(tabs);
  const panel = h('div',{id:'fpanel'}); v.appendChild(panel);
  const navBtns = h('div',{class:'fila', style:'gap:10px;margin-top:18px'},
    h('button',{class:'btn gh', onclick:()=>moverTab(-1)}, 'Anterior'),
    h('button',{class:'btn sec', onclick:()=>moverTab(1)}, 'Siguiente'));
  v.appendChild(navBtns);
  setTimeout(pintarTab,0);
  return v;
}
function moverTab(d){
  let i=FTABS.findIndex(t=>t[0]===FTAB)+d;
  if(i<0)i=0; if(i>=FTABS.length){ guardarFrap(); return; }
  FTAB=FTABS[i][0]; pintarTab(); window.scrollTo({top:0,behavior:'smooth'});
}
function pintarTab(){
  const panel=$('#fpanel'); if(!panel) return;
  document.querySelectorAll('.tabs .tab').forEach((e,i)=>e.classList.toggle('on', FTABS[i][0]===FTAB));
  panel.innerHTML='';
  panel.appendChild(({tipo:tabTipo,tiempo:tabTiempo,paciente:tabPaciente,vitales:tabVitales,
    eval:tabEval,atencion:tabAtencion,traslado:tabTraslado,firma:tabFirma})[FTAB]());
}

function tabTipo(){
  const f=FRAP;
  return frag(
    h('div',{class:'dos'},
      campo('Tipo de FRAP', sel(CAT.tipoFrap, f.tipo, v=>{f.tipo=v;})),
      campo('Causa de la atención', sel(CAT.causa, f.causa, v=>f.causa=v))),
    h('div',{class:'dos'},
      campo('Folio / servicio', input(f.folio, v=>f.folio=v, {placeholder:'Ej. 2026-0001'})),
      campo('Unidad', input(f.unidad, v=>f.unidad=v, {placeholder:'Ej. A-01'}))),
    campo('Dirección / lugar del evento', input(f.lugar, v=>f.lugar=v, {placeholder:'Calle, colonia, referencias'})),
    h('div',{class:'aviso', style:'margin-top:4px'}, raw(svg('alerta')),
      h('div',{class:'t'},'Formato propio de práctica. Si eliges causa traumática, en Evaluación aparecen las lesiones.'))
  );
}
function tabTiempo(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Cronometría del servicio'));
  CAT.tiempos.forEach(t=>{
    const row=h('div',{class:'fila'});
    const i=input(f.tiempos[t[0]]||'', v=>f.tiempos[t[0]]=v, {type:'time'});
    const b=h('button',{class:'btn gh sm', style:'flex:none', onclick:()=>{ const d=new Date(); i.value=d.toTimeString().slice(0,5); f.tiempos[t[0]]=i.value; }}, raw(svg('reloj')),'Ahora');
    row.append(i,b);
    fr.appendChild(campo(t[1], row));
  });
  return fr;
}
function tabPaciente(){
  const p=FRAP.paciente;
  return frag(
    campo('Nombre completo', input(p.nombre, v=>p.nombre=v, {placeholder:'Nombre del paciente'})),
    h('div',{class:'dos'},
      campo('Edad', input(p.edad, v=>p.edad=v, {type:'number', inputmode:'numeric', placeholder:'años'})),
      campo('Sexo', sel(CAT.sexo, p.sexo, v=>p.sexo=v))),
    h('div',{class:'dos'},
      campo('Tipo de sangre', sel(CAT.sangre, p.sangre, v=>p.sangre=v)),
      campo('Teléfono', input(p.tel, v=>p.tel=v, {type:'tel', inputmode:'tel'}))),
    h('div',{class:'dos'},
      campo('Derechohabiencia', sel(CAT.derecho, p.derecho, v=>p.derecho=v)),
      campo('Servicio', sel(CAT.servicio, p.servicio, v=>p.servicio=v))),
    campo('Domicilio / referencia', input(p.dir, v=>p.dir=v)),
    campo('Motivo de la llamada', area(p.motivo, v=>p.motivo=v, {placeholder:'Qué refiere el paciente o el testigo'})),
    campo('Antecedentes / alergias / medicamentos', area(p.antec, v=>p.antec=v, {placeholder:'Padecimientos, alergias, medicamentos habituales...'}))
  );
}
function tabVitales(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Signos vitales iniciales'));
  VITALES.forEach(vi=>{
    const cur = f.vitales[vi.k]!=null ? f.vitales[vi.k] : '';
    const box = h('div',{class:'vital'});
    const valSpan = h('span',{class:'val'});
    const pin = h('div',{class:'pin'});
    function paint(val){
      if(val===''||val==null){ valSpan.innerHTML='—'; pin.style.left='50%'; pin.style.opacity='.25'; return; }
      valSpan.innerHTML = val+' <small>'+vi.u+'</small>';
      const pct = Math.max(0,Math.min(1,(val-vi.min)/(vi.max-vi.min)));
      pin.style.left=(pct*100)+'%'; pin.style.opacity='1';
      const dentro = val>=vi.ok[0] && val<=vi.ok[1];
      pin.style.borderColor = dentro?'var(--verde)':'var(--rojo)';
    }
    const inp = h('input',{class:'inp', type:'number', inputmode:'decimal', step:vi.step, value:cur,
      placeholder:vi.def, style:'margin-top:4px', oninput:e=>{ const n=e.target.value===''?'':parseFloat(e.target.value); f.vitales[vi.k]=n; paint(n); }});
    box.append(
      h('div',{class:'vt'}, h('span',{class:'n'}, vi.n), valSpan),
      h('div',{class:'escala'}, pin),
      h('div',{class:'rango'}, h('span',{},vi.min+''), h('span',{style:'color:var(--verde)'},'normal '+vi.ok[0]+'–'+vi.ok[1]), h('span',{},vi.max+'')),
      inp
    );
    paint(cur); fr.appendChild(box);
  });
  // Serie de tomas (seriados)
  fr.appendChild(h('div',{class:'h3'},'Tomas seriadas'));
  const cont=h('div',{});
  function pintarSerie(){
    cont.innerHTML='';
    if(!f.serie.length) cont.appendChild(h('div',{class:'sub', style:'margin:0 0 8px'},'Sin tomas adicionales. Agrega una por cada reevaluación.'));
    f.serie.forEach((s,idx)=>{
      cont.appendChild(h('div',{class:'item'},
        h('div',{class:'tx'}, h('div',{class:'n'}, (s.hora||'--')+'  ·  TA '+(s.ta||'--')+'  FC '+(s.fc||'--')+'  FR '+(s.fr||'--')),
          h('div',{class:'d'}, 'SpO2 '+(s.spo2||'--')+'%  ·  Glasgow '+(s.gl||'--')+'  ·  Glu '+(s.glu||'--'))),
        h('button',{class:'ic-btn', style:'background:var(--rojoBg);color:var(--rojo)', 'aria-label':'Quitar', onclick:()=>{f.serie.splice(idx,1);pintarSerie();}}, raw(svg('x')))
      ));
    });
    const nuevo={};
    const form=h('div',{class:'card pad', style:'margin-top:6px'});
    form.appendChild(h('div',{class:'dos'},
      campo('Hora', input('', v=>nuevo.hora=v, {type:'time'})),
      campo('TA', input('', v=>nuevo.ta=v, {placeholder:'120/80'}))));
    form.appendChild(h('div',{class:'tres'},
      campo('FC', input('', v=>nuevo.fc=v, {type:'number', inputmode:'numeric'})),
      campo('FR', input('', v=>nuevo.fr=v, {type:'number', inputmode:'numeric'})),
      campo('SpO2', input('', v=>nuevo.spo2=v, {type:'number', inputmode:'numeric'}))));
    form.appendChild(h('div',{class:'dos'},
      campo('Glasgow', input('', v=>nuevo.gl=v, {type:'number', inputmode:'numeric'})),
      campo('Glucosa', input('', v=>nuevo.glu=v, {type:'number', inputmode:'numeric'}))));
    form.appendChild(h('button',{class:'btn sec sm', onclick:()=>{ if(Object.keys(nuevo).length){ if(!nuevo.hora) nuevo.hora=new Date().toTimeString().slice(0,5); f.serie.push(Object.assign({},nuevo)); pintarSerie(); } }}, raw(svg('mas')),'Agregar toma'));
    cont.appendChild(form);
  }
  pintarSerie(); fr.appendChild(cont);
  return fr;
}
function tabEval(){
  const f=FRAP, e=f.eval; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Evaluación inicial'));
  fr.appendChild(h('div',{class:'dos'},
    campo('Estado de alerta (AVDI)', sel(CAT.avdi, e.avdi, v=>e.avdi=v)),
    campo('Condición', sel(CAT.condicion, e.condicion, v=>e.condicion=v))));
  fr.appendChild(h('div',{class:'dos'},
    campo('Pupilas', sel(CAT.pupilas, e.pupilas, v=>e.pupilas=v)),
    campo('Llenado capilar', sel(CAT.llenado, e.llenado, v=>e.llenado=v))));

  // Glasgow guiado
  fr.appendChild(h('div',{class:'h3'},'Escala de Glasgow'));
  const total=h('span',{class:'chip r', style:'font-size:14px'}, '—');
  function calc(){
    const o=+(e.gl_o||0), ve=+(e.gl_v||0), m=+(e.gl_m||0);
    if(o&&ve&&m){ const t=o+ve+m; total.textContent=t+' / 15'; total.className='chip '+(t>=14?'v':t>=9?'a':'r')+' '; total.style.fontSize='14px'; f.vitales.glasgow=t; }
    else { total.textContent='—'; total.className='chip g'; total.style.fontSize='14px'; }
  }
  const gbox=h('div',{class:'card pad'});
  gbox.appendChild(h('div',{class:'fila', style:'justify-content:space-between;margin-bottom:10px'}, h('b',{},'Puntaje'), total));
  gbox.appendChild(campo('Apertura ocular', sel(['— seleccionar —'].concat(GLASGOW.ocular.map(x=>x[1])), labelGl(GLASGOW.ocular,e.gl_o), v=>{e.gl_o=valGl(GLASGOW.ocular,v);calc();})));
  gbox.appendChild(campo('Respuesta verbal', sel(['— seleccionar —'].concat(GLASGOW.verbal.map(x=>x[1])), labelGl(GLASGOW.verbal,e.gl_v), v=>{e.gl_v=valGl(GLASGOW.verbal,v);calc();})));
  gbox.appendChild(campo('Respuesta motora', sel(['— seleccionar —'].concat(GLASGOW.motora.map(x=>x[1])), labelGl(GLASGOW.motora,e.gl_m), v=>{e.gl_m=valGl(GLASGOW.motora,v);calc();})));
  fr.appendChild(gbox); calc();

  // Manejo de vía aérea (toggles)
  fr.appendChild(h('div',{class:'h3'},'Manejo de vía aérea'));
  fr.appendChild(chipsMulti(CAT.viaManejo, f.via));

  // Causa traumática / zona de lesiones
  if(f.causa==='Traumática'){
    fr.appendChild(h('div',{class:'h3'},'Lesiones'));
    fr.appendChild(campo('Agente causal', sel(CAT.agenteTrauma, f.lesiones.agente, v=>f.lesiones.agente=v)));
    fr.appendChild(h('label',{class:'campo', style:'display:block;font-size:11.5px;font-weight:800;letter-spacing:.6px;color:var(--tx2);text-transform:uppercase;margin-bottom:6px'},'Regiones afectadas'));
    fr.appendChild(chipsMulti(CAT.regiones, f.lesiones.regiones));
    fr.appendChild(campo('Descripción de las lesiones', area(f.lesiones.desc, v=>f.lesiones.desc=v, {placeholder:'Tipo y localización de cada lesión'})));
  }
  return fr;
}
function labelGl(arr,val){ const x=arr.find(a=>a[0]===val); return x?x[1]:'— seleccionar —'; }
function valGl(arr,label){ const x=arr.find(a=>a[1]===label); return x?x[0]:''; }
function chipsMulti(opts, arr){
  const cont=h('div',{class:'fila', style:'flex-wrap:wrap;gap:8px'});
  opts.forEach(o=>{
    const on=arr.indexOf(o)>=0;
    const b=h('button',{class:'chip '+(on?'r':'g'), style:'flex:none', onclick:()=>{ const i=arr.indexOf(o); if(i>=0)arr.splice(i,1); else arr.push(o); b.className='chip '+(arr.indexOf(o)>=0?'r':'g'); b.style.flex='none'; }}, o);
    cont.appendChild(b);
  });
  return cont;
}
function tabAtencion(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Atención brindada'));
  fr.appendChild(campo('Descripción de la atención', area(f.atencion, v=>f.atencion=v, {style:'min-height:120px', placeholder:'Evaluación, hallazgos y maniobras realizadas...'})));
  fr.appendChild(h('div',{class:'h3'},'Procedimientos'));
  fr.appendChild(listaEditable(f.proc, 'Agregar procedimiento', ['Procedimiento']));
  fr.appendChild(h('div',{class:'h3'},'Medicamentos ministrados'));
  fr.appendChild(listaEditable(f.meds, 'Agregar medicamento', ['Medicamento','Dosis','Vía','Hora']));
  fr.appendChild(campo('Notas adicionales', area(f.notas, v=>f.notas=v)));
  return fr;
}
function listaEditable(arr, btn, campos){
  const cont=h('div',{});
  function pintar(){
    cont.innerHTML='';
    arr.forEach((it,idx)=>{
      const desc = campos.map(c=>it[c]).filter(Boolean).join(' · ') || '—';
      cont.appendChild(h('div',{class:'item'},
        h('div',{class:'tx'}, h('div',{class:'n'}, desc)),
        h('button',{class:'ic-btn', style:'background:var(--rojoBg);color:var(--rojo)', 'aria-label':'Quitar', onclick:()=>{arr.splice(idx,1);pintar();}}, raw(svg('x')))
      ));
    });
    const form=h('div',{class:'card pad', style:'margin-top:6px'});
    const nuevo={};
    campos.forEach(c=> form.appendChild(campo(c, input('', v=>nuevo[c]=v, {placeholder:c}))));
    form.appendChild(h('button',{class:'btn sec sm', onclick:()=>{ if(Object.keys(nuevo).length){arr.push(Object.assign({},nuevo));pintar();} }}, raw(svg('mas')), btn));
    cont.appendChild(form);
  }
  pintar(); return cont;
}
function tabTraslado(){
  const f=FRAP, t=f.traslado; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Destino del paciente'));
  fr.appendChild(campo('Tipo de traslado', sel(CAT.traslado, t.tipo, v=>{t.tipo=v; pintarTab();})));
  if(t.tipo==='A hospital'){
    fr.appendChild(campo('Hospital receptor', input(t.hospital, v=>t.hospital=v, {placeholder:'Nombre del hospital'})));
    fr.appendChild(campo('Médico que recibe', input(t.medico, v=>t.medico=v)));
  }
  if(t.tipo==='Negativa de atención'){
    fr.appendChild(h('div',{class:'aviso'}, raw(svg('alerta')), h('div',{class:'t'},'El paciente (o su responsable), consciente y orientado, rechaza la atención o el traslado. Debe firmar la negativa en la pestaña de Firmas.')));
  }
  // GPS
  fr.appendChild(h('div',{class:'h3'},'Ubicación'));
  [['recep','Recepción del paciente'],['entrega','Entrega del paciente']].forEach(l=>{
    const estado=h('div',{class:'sub', style:'margin:0 0 8px'}, f.gps[l[0]]?('Lat '+f.gps[l[0]].lat.toFixed(5)+', Lng '+f.gps[l[0]].lng.toFixed(5)):'Sin ubicación registrada');
    fr.appendChild(h('div',{class:'card pad', style:'margin-bottom:12px'},
      h('div',{class:'fila', style:'margin-bottom:8px'}, raw(svg('gps')), h('b',{}, l[1])),
      estado,
      h('button',{class:'btn gh sm', onclick:()=>{
        if(!navigator.geolocation){ toast('Este dispositivo no tiene GPS'); return; }
        toast('Obteniendo ubicación...');
        navigator.geolocation.getCurrentPosition(
          p=>{ f.gps[l[0]]={lat:p.coords.latitude,lng:p.coords.longitude}; estado.textContent='Lat '+f.gps[l[0]].lat.toFixed(5)+', Lng '+f.gps[l[0]].lng.toFixed(5); toast('Ubicación guardada'); },
          ()=>toast('No se pudo obtener la ubicación'), {enableHighAccuracy:true, timeout:10000});
      }}, raw(svg('gps')),'Guardar ubicación actual')
    ));
  });
  return fr;
}
function tabFirma(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Elaboró el FRAP'));
  fr.appendChild(h('div',{class:'sub', style:'margin:-4px 0 10px'}, 'Nombre tomado de tu perfil: '+(PERFIL.nombre||'sin configurar')));
  fr.appendChild(h('div',{class:'h3'},'Consentimiento y firmas'));
  (f.firmas.length?f.firmas:[{}]).forEach((fm,idx)=>{
    if(!f.firmas[idx]) f.firmas[idx]=fm;
    fr.appendChild(firmaCard(f.firmas[idx], idx));
  });
  fr.appendChild(h('button',{class:'btn gh sm', style:'margin-top:4px', onclick:()=>{ f.firmas.push({}); pintarTab(); }}, raw(svg('mas')),'Agregar firmante'));
  return fr;
}
function firmaCard(fm, idx){
  const card=h('div',{class:'card pad', style:'margin-bottom:12px'});
  card.appendChild(h('div',{class:'fila', style:'justify-content:space-between'},
    h('b',{},'Firmante '+(idx+1)),
    idx>0?h('button',{class:'ic-btn', style:'background:var(--rojoBg);color:var(--rojo)', onclick:()=>{ FRAP.firmas.splice(idx,1); pintarTab(); }}, raw(svg('x'))):null));
  card.appendChild(campo('Tipo de firmante', sel([''].concat(CAT.firmante), fm.tipo, v=>fm.tipo=v)));
  card.appendChild(campo('Nombre del firmante', input(fm.nombre, v=>fm.nombre=v, {placeholder:'Nombre completo'})));
  const cv=h('canvas',{class:'firma', width:600, height:150});
  card.appendChild(h('label',{style:'display:block;font-size:11.5px;font-weight:800;letter-spacing:.6px;color:var(--tx2);text-transform:uppercase;margin-bottom:6px'},'Firma digital'));
  card.appendChild(cv);
  card.appendChild(h('button',{class:'btn gh sm', style:'margin-top:8px', onclick:()=>{ const ctx=cv.getContext('2d'); ctx.clearRect(0,0,cv.width,cv.height); fm.firma=null; }}, raw(svg('x')),'Limpiar'));
  setTimeout(()=>firmaPad(cv, fm),0);
  return card;
}
function firmaPad(cv, fm){
  const ctx=cv.getContext('2d'); ctx.lineWidth=2.4; ctx.lineCap='round'; ctx.strokeStyle='#0F1A2E';
  if(fm.firma){ const img=new Image(); img.onload=()=>ctx.drawImage(img,0,0,cv.width,cv.height); img.src=fm.firma; }
  let dibujando=false, px=0, py=0;
  function pos(e){ const r=cv.getBoundingClientRect(); const t=e.touches?e.touches[0]:e; return [ (t.clientX-r.left)*(cv.width/r.width), (t.clientY-r.top)*(cv.height/r.height) ]; }
  function ini(e){ e.preventDefault(); dibujando=true; [px,py]=pos(e); }
  function mov(e){ if(!dibujando) return; e.preventDefault(); const [x,y]=pos(e); ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(x,y); ctx.stroke(); [px,py]=[x,y]; }
  function fin(){ if(!dibujando) return; dibujando=false; fm.firma=cv.toDataURL('image/png'); }
  cv.addEventListener('pointerdown',ini); cv.addEventListener('pointermove',mov);
  cv.addEventListener('pointerup',fin); cv.addEventListener('pointerleave',fin);
}

function guardarFrap(){
  if(!FRAP.folio && !(FRAP.paciente&&FRAP.paciente.nombre)){ toast('Pon al menos el folio o el nombre'); FTAB='tipo'; pintarTab(); return; }
  FRAP.elaboro = PERFIL.nombre||'';
  put('fraps', FRAP).then(()=>{ toast('FRAP guardado'); });
}

// ---------- Pacientes ----------
VIEWS.pacientes = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Atención al paciente','Expediente de pacientes y registros.'));
  const busq=input('', filtrar, {placeholder:'Buscar por nombre'});
  v.appendChild(h('div',{class:'campo'}, h('div',{class:'fila', style:'background:var(--card);border:1.5px solid var(--borde2);border-radius:12px;padding:0 12px'}, raw(svg('buscar')), (busq.style.border='0',busq.style.minHeight='46px',busq))));
  const lista=h('div',{}); v.appendChild(lista);
  let datos=[];
  function pintar(arr){
    lista.innerHTML='';
    if(!arr.length){ lista.appendChild(vacio('camilla','Sin pacientes','Registra el primero.')); return; }
    arr.sort((a,b)=>b.creado-a.creado).forEach(p=> lista.appendChild(
      h('button',{class:'item', style:'width:100%', onclick:()=>fichaPaciente(p)}, h('div',{class:'av'}, (p.nombre[0]||'P').toUpperCase()),
        h('div',{class:'tx'}, h('div',{class:'n'},p.nombre), h('div',{class:'d'}, (p.edad?p.edad+' años · ':'')+(p.tel||'Sin teléfono'))),
        h('span',{class:'chip g'}, p.sangre||'—'))
    ));
  }
  function filtrar(q){ q=(q||'').toLowerCase(); pintar(datos.filter(p=>(p.nombre||'').toLowerCase().includes(q))); }
  all('pacientes').then(d=>{ datos=d; pintar(d); });
  v.appendChild(fab('Nuevo paciente', ()=>nuevoPaciente()));
  return v;
};
function nuevoPaciente(p0){
  const p=p0?Object.assign({},p0):{}; const cont=$('#contenido'); cont.innerHTML='';
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between'}, h('div',{class:'h2'}, p0?'Editar paciente':'Nuevo paciente'),
    h('button',{class:'ic-btn', style:'background:#EEF1F6;color:var(--tx)', onclick:()=>go('pacientes')}, raw(svg('x')))));
  v.appendChild(campo('Nombre completo', input(p.nombre, x=>p.nombre=x, {placeholder:'Nombre del paciente'})));
  v.appendChild(h('div',{class:'dos'}, campo('Edad', input(p.edad, x=>p.edad=x, {type:'number'})), campo('Sexo', sel(CAT.sexo,p.sexo,x=>p.sexo=x))));
  v.appendChild(h('div',{class:'dos'}, campo('Tipo de sangre', sel(CAT.sangre,p.sangre,x=>p.sangre=x)), campo('Teléfono', input(p.tel, x=>p.tel=x, {type:'tel'}))));
  v.appendChild(campo('Domicilio', input(p.dir, x=>p.dir=x)));
  v.appendChild(campo('Alergias', input(p.alergias, x=>p.alergias=x, {placeholder:'Negadas, penicilina...'})));
  v.appendChild(campo('Antecedentes / medicamentos', area(p.antec, x=>p.antec=x)));
  v.appendChild(campo('Contacto de emergencia', input(p.emg, x=>p.emg=x, {placeholder:'Nombre y teléfono'})));
  v.appendChild(h('button',{class:'btn pri', onclick:()=>{ if(!p.nombre){toast('Pon el nombre');return;} if(!p.id){p.id=uid(); p.creado=Date.now();} put('pacientes',p).then(()=>{toast('Paciente guardado'); go('pacientes');}); }}, raw(svg('check')),'Guardar paciente'));
  cont.appendChild(v);
}
function fichaPaciente(p){
  const cont=$('#contenido'); cont.innerHTML='';
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between'}, h('div',{class:'h2'},'Ficha del paciente'),
    h('button',{class:'ic-btn', style:'background:#EEF1F6;color:var(--tx)', onclick:()=>go('pacientes')}, raw(svg('x')))));
  v.appendChild(h('div',{class:'card pad', style:'text-align:center;margin-bottom:14px'},
    h('div',{class:'av', style:'width:60px;height:60px;font-size:24px;margin:0 auto 10px'}, (p.nombre[0]||'P').toUpperCase()),
    h('div',{style:'font-weight:800;font-size:18px'}, p.nombre)));
  function dato(l,d){ return h('div',{class:'card pad', style:'margin-bottom:9px'}, h('div',{class:'h3', style:'margin:0 0 3px'},l), h('div',{}, d||'—')); }
  v.appendChild(h('div',{class:'dos'}, dato('Edad', p.edad?p.edad+' años':'—'), dato('Sexo', p.sexo)));
  v.appendChild(h('div',{class:'dos'}, dato('Tipo de sangre', p.sangre), dato('Teléfono', p.tel)));
  v.appendChild(dato('Alergias', p.alergias));
  v.appendChild(dato('Antecedentes', p.antec));
  v.appendChild(dato('Contacto de emergencia', p.emg));
  v.appendChild(h('div',{class:'fila', style:'gap:10px;margin-top:6px'},
    h('button',{class:'btn gh', onclick:()=>nuevoPaciente(p)}, raw(svg('firma')),'Editar'),
    h('button',{class:'btn gh', style:'color:var(--rojo)', onclick:()=>{ if(confirm('¿Eliminar este paciente?')) del('pacientes',p.id).then(()=>{toast('Eliminado');go('pacientes');}); }}, raw(svg('x')),'Eliminar')));
  cont.appendChild(v);
}

// ---------- Atención ambulatoria ----------
VIEWS.ambulatoria = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Atención ambulatoria','Registro de atenciones en servicio y eventos.'));
  const lista=h('div',{}); v.appendChild(lista);
  all('ambulatoria').then(d=>{
    d.sort((a,b)=>b.creado-a.creado);
    lista.innerHTML='';
    if(!d.length){ lista.appendChild(vacio('gota','Sin atenciones','Registra la primera.')); return; }
    d.forEach(a=> lista.appendChild(h('div',{class:'card pad', style:'margin-bottom:10px'},
      h('div',{class:'fila', style:'justify-content:space-between'},
        h('b',{}, a.nombre||'Sin nombre'), h('span',{class:'chip g'}, a.tipo||'Otro')),
      h('div',{class:'d', style:'color:var(--tx2);margin-top:4px'}, (a.lugar||'')+' · '+new Date(a.creado).toLocaleDateString('es-MX',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})),
      a.nota?h('div',{style:'margin-top:6px'}, a.nota):null,
      h('div',{class:'fila', style:'gap:10px;margin-top:10px'},
        h('button',{class:'btn gh sm', onclick:()=>del('ambulatoria',a.id).then(()=>{toast('Eliminada');go('ambulatoria');})}, raw(svg('x')),'Eliminar')))));
  });
  v.appendChild(fab('Nueva atención', nuevaAmb));
  return v;
};
function nuevaAmb(){
  const a={}; const cont=$('#contenido'); cont.innerHTML='';
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between'}, h('div',{class:'h2'},'Nueva atención'),
    h('button',{class:'ic-btn', style:'background:#EEF1F6;color:var(--tx)', onclick:()=>go('ambulatoria')}, raw(svg('x')))));
  v.appendChild(campo('Nombre', input('', x=>a.nombre=x, {placeholder:'Nombre del paciente'})));
  v.appendChild(h('div',{class:'dos'}, campo('Tipo', sel(AMB_TIPOS, AMB_TIPOS[0], x=>a.tipo=x)), campo('Lugar', input('', x=>a.lugar=x))));
  v.appendChild(campo('Nota de atención', area('', x=>a.nota=x, {placeholder:'Qué se atendió, signos, manejo...'})));
  v.appendChild(h('button',{class:'btn pri', onclick:()=>{ if(!a.nombre){toast('Pon el nombre');return;} a.id=uid(); a.creado=Date.now(); if(!a.tipo)a.tipo=AMB_TIPOS[0]; put('ambulatoria',a).then(()=>{toast('Atención guardada');go('ambulatoria');}); }}, raw(svg('check')),'Guardar'));
  cont.appendChild(v);
}

// ---------- Farmacopedia ----------
VIEWS.farmacopedia = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Farmacopedia','Catálogo prehospitalario con dosis por peso. Referencia educativa.',
    h('button',{class:'btn gh sm', style:'flex:none', onclick:calculadoraDosis}, raw(svg('pastilla')),'Calculadora')));
  const busq=h('input',{class:'inp', placeholder:'Buscar nombre, familia o indicación', oninput:e=>filtrar()});
  v.appendChild(h('div',{class:'campo', style:'margin-top:10px'}, busq));
  const chips=h('div',{class:'fila', style:'flex-wrap:wrap;gap:8px;margin-bottom:12px'});
  let fam='Todas';
  FARM_FAMILIAS.forEach(fm=> chips.appendChild(h('button',{class:'chip '+(fm===fam?'r':'g'), style:'flex:none', onclick:()=>{fam=fm; marcarChips(); filtrar();}}, fm)));
  function marcarChips(){ [...chips.children].forEach((c,i)=>{ c.className='chip '+(FARM_FAMILIAS[i]===fam?'r':'g'); c.style.flex='none'; }); }
  v.appendChild(chips);
  const lista=h('div',{}); v.appendChild(lista);
  function filtrar(){
    const q=(busq.value||'').toLowerCase();
    const arr=FARMACOS.filter(f=> (fam==='Todas'||f.fam===fam) &&
      (f.n.toLowerCase().includes(q)||f.fam.toLowerCase().includes(q)||f.ind.toLowerCase().includes(q)||(f.esc||[]).join(' ').toLowerCase().includes(q)));
    lista.innerHTML='';
    if(!arr.length){ lista.appendChild(vacio('buscar','Sin resultados','Prueba otra palabra.')); return; }
    arr.forEach(f=> lista.appendChild(cardFarmaco(f)));
  }
  filtrar();
  return v;
};
function cardFarmaco(f){
  const card=h('div',{class:'card pad', style:'margin-bottom:11px'});
  const cuerpo=h('div',{hidden:true, style:'margin-top:10px'});
  const cab=h('button',{style:'width:100%;text-align:left;display:flex;align-items:center;gap:11px', onclick:()=>{ cuerpo.hidden=!cuerpo.hidden; }},
    h('span',{class:'acc', style:'width:40px;height:40px;min-height:0;padding:0;align-items:center;justify-content:center;flex:none'}, raw(svg('pastilla'))),
    h('div',{style:'flex:1;min-width:0'}, h('div',{style:'font-weight:800'}, f.n), h('div',{class:'d', style:'color:var(--tx2);font-size:12.5px'}, f.fam+' · '+f.pres)),
    raw(svg('flecha')));
  function reng(t,d){ return h('div',{style:'margin-bottom:9px'}, h('div',{class:'h3', style:'margin:0 0 3px'}, t), h('div',{}, d)); }
  cuerpo.appendChild(frag(
    reng('Dosis', f.dosis),
    f.peso?reng('Por peso / pediátrico', f.peso):null,
    reng('Vía', f.via),
    reng('Indicación', f.ind),
    f.bandera?h('div',{class:'aviso'}, raw(svg('alerta')), h('div',{class:'t'}, f.bandera)):null,
    h('div',{class:'d', style:'font-size:11.5px;color:var(--tx3);margin-top:8px'}, 'Ref: '+(f.ref||[]).map(i=>CORTO(i)).join(', '))
  ));
  card.append(cab,cuerpo); return card;
}
function CORTO(i){ return (window.SHORT&&SHORT[i])||(BIBLIO[i]||'').split('.')[0]; }

function calculadoraDosis(){
  const cont=$('#contenido'); cont.innerHTML='';
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between'}, h('div',{class:'h2'},'Dosis pediátrica'),
    h('button',{class:'ic-btn', style:'background:#EEF1F6;color:var(--tx)', 'aria-label':'Cerrar', onclick:()=>go('farmacopedia')}, raw(svg('x')))));
  v.appendChild(h('div',{class:'sub'},'Sólo pacientes pediátricos, hasta 40 kg. En adultos usa la dosis fija de la ficha. Para estudio.'));
  let med=CALC[0], peso='';
  const res=h('div',{class:'card pad', id:'resCalc', style:'margin-top:4px'});
  const caja=(t,n,u)=>h('div',{class:'vital', style:'margin:0;text-align:center'}, h('div',{class:'h3', style:'margin:0'},t), h('div',{class:'val', style:'font-size:24px'}, n), h('small',{},u));
  function calc(){
    res.innerHTML='';
    const kg=parseFloat(peso);
    if(!(kg>0)){ res.appendChild(h('div',{class:'sub', style:'margin:0'},'Escribe el peso para ver la dosis.')); return; }
    if(kg>40){ res.appendChild(h('div',{class:'aviso'}, raw(svg('alerta')), h('div',{class:'t'},'Más de 40 kg: usa la dosis fija de adulto que viene en la ficha del medicamento.'))); return; }
    const cruda=med.k*kg; const dosis=Math.min(med.max, Math.max(med.min||0, cruda));
    const tope=cruda>med.max?' (máxima)':cruda<(med.min||0)?' (mínima)':'';
    res.append(
      h('div',{class:'fila', style:'justify-content:space-between;margin-bottom:8px'}, h('b',{}, med.n), h('span',{class:'chip r'}, kg+' kg')),
      h('div',{class:'dos'}, caja('Dosis', dosis.toFixed(2), med.u+tope), caja('Volumen', (dosis/med.conc).toFixed(2), 'mL')),
      h('div',{class:'d', style:'font-size:12px;color:var(--tx2);margin-top:8px'}, med.k+' '+med.u+'/kg · '+med.conc+' '+med.u+'/mL'+(med.nota?' · '+med.nota:'')),
      h('div',{class:'aviso', style:'margin-top:10px'}, raw(svg('alerta')), h('div',{class:'t'}, 'Verifica la concentración real de tu presentación.'))
    );
  }
  v.appendChild(campo('Medicamento e indicación', sel(CALC.map(f=>f.n), med.n, n=>{ med=CALC.find(f=>f.n===n); calc(); })));
  v.appendChild(campo('Peso (kg)', input('', x=>{peso=x;calc();}, {type:'number', inputmode:'decimal', placeholder:'Ej. 15'})));
  v.appendChild(res); calc();
  cont.appendChild(v);
}

// ---------- Guía clínica ----------
VIEWS.alfaclinica = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Guía clínica','Protocolos guiados por AHA, PHTLS, NAEMT y NOM. Referencia educativa.'));
  const busq=h('input',{class:'inp', placeholder:'Buscar patología o síntoma', oninput:()=>filtrar()});
  v.appendChild(h('div',{class:'campo', style:'margin-top:10px'}, busq));
  const chips=h('div',{class:'fila', style:'flex-wrap:wrap;gap:8px;margin-bottom:12px'});
  let cat='Todas';
  PROTO_CATS.forEach(c=> chips.appendChild(h('button',{class:'chip '+(c===cat?'r':'g'), style:'flex:none', onclick:()=>{cat=c; [...chips.children].forEach((x,i)=>{x.className='chip '+(PROTO_CATS[i]===cat?'r':'g');x.style.flex='none';}); filtrar();}}, c)));
  v.appendChild(chips);
  const lista=h('div',{}); v.appendChild(lista);
  function filtrar(){
    const q=(busq.value||'').toLowerCase();
    const arr=PROTOCOLOS.filter(p=>(cat==='Todas'||p.cat===cat)&&(p.n.toLowerCase().includes(q)||p.cat.toLowerCase().includes(q)));
    lista.innerHTML='';
    if(!arr.length){ lista.appendChild(vacio('buscar','Sin resultados')); return; }
    arr.forEach(p=> lista.appendChild(cardProto(p)));
  }
  filtrar();
  return v;
};
function cardProto(p){
  const card=h('div',{class:'card pad', style:'margin-bottom:11px'});
  const cuerpo=h('div',{hidden:true, style:'margin-top:12px'});
  const cab=h('button',{style:'width:100%;text-align:left;display:flex;align-items:center;gap:11px', onclick:()=>cuerpo.hidden=!cuerpo.hidden},
    h('span',{class:'acc', style:'width:40px;height:40px;min-height:0;padding:0;align-items:center;justify-content:center;flex:none;background:'+(p.color==='r'?'var(--rojoBg)':'var(--ambarBg)')+';color:'+(p.color==='r'?'var(--rojo)':'var(--ambar)')}, raw(svg('libro'))),
    h('div',{style:'flex:1;min-width:0'}, h('div',{style:'font-weight:800'}, p.n), h('div',{class:'d', style:'color:var(--tx2);font-size:12.5px'}, p.cat)),
    raw(svg('flecha')));
  function bloque(t,arr,orden){
    const L=h(orden?'ol':'ul',{style:'margin:4px 0 14px;padding-left:20px;line-height:1.6'});
    arr.forEach(x=>L.appendChild(h('li',{},x)));
    return frag(h('div',{class:'h3', style:'margin:0 0 2px'},t), L);
  }
  cuerpo.append(
    bloque('Cómo se reconoce', p.rec),
    bloque('Manejo', p.manejo, true),
    h('div',{class:'aviso'}, raw(svg('alerta')), h('div',{class:'t'}, h('b',{},'Banderas rojas. '), p.banderas.join(' '))),
    h('div',{class:'d', style:'font-size:11.5px;color:var(--tx3);margin-top:10px'}, 'Ref: '+p.ref.map(i=>CORTO(i)).join(', '))
  );
  card.append(cab,cuerpo); return card;
}

// ---------- Vía aérea ----------
VIEWS.viaaerea = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Vía aérea y ventilación','Indicaciones, escalera de manejo y calibres. Referencia educativa.'));
  v.appendChild(h('div',{class:'h3'},'Cuándo asegurar la vía aérea'));
  const c1=h('div',{class:'card pad'}); VIAAEREA.indicaciones.forEach(i=> c1.appendChild(fila2(i))); v.appendChild(c1);
  v.appendChild(h('div',{class:'h3'},'Vía aérea difícil prevista'));
  const c2=h('div',{class:'card pad'}); VIAAEREA.dificil.forEach(i=> c2.appendChild(fila2(i,'a'))); v.appendChild(c2);
  v.appendChild(h('div',{class:'h3'},'Escalera de manejo'));
  VIAAEREA.escalera.forEach(e=> v.appendChild(h('div',{class:'card pad', style:'margin-bottom:9px'}, h('div',{style:'font-weight:800;margin-bottom:3px'}, e.t), h('div',{class:'d', style:'color:var(--tx2)'}, e.d))));
  v.appendChild(h('div',{class:'h3'},'Calibres de referencia'));
  const c3=h('div',{class:'card pad'});
  VIAAEREA.tubo.forEach(t=> c3.appendChild(h('div',{class:'fila', style:'justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--borde)'}, h('b',{}, t.g), h('span',{class:'d', style:'color:var(--tx2)'}, t.v))));
  v.appendChild(c3);
  v.appendChild(refNota([1,2,4]));
  return v;
};
function fila2(t,color){ return h('div',{class:'fila', style:'gap:10px;padding:7px 0;border-bottom:1px solid var(--borde);align-items:flex-start'},
  h('span',{style:'color:var(--'+(color==='a'?'ambar':'rojo')+');margin-top:2px'}, raw(svg('check'))), h('div',{}, t)); }
function refNota(ids){ return h('div',{class:'d', style:'font-size:11.5px;color:var(--tx3);margin-top:14px'}, 'Referencias: '+ids.map(i=>CORTO(i)).join(', ')); }

// ---------- Simulación cardiovascular (aprender) ----------
VIEWS.simcardio = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Simulación cardiovascular','Ritmos y algoritmo ACLS. Modo estudio paso a paso.'));
  ['Paro','Con pulso','Isquemia'].forEach(gr=>{
    v.appendChild(h('div',{class:'h3'}, gr==='Paro'?'Ritmos de paro':gr==='Con pulso'?'Taquiarritmias con pulso':'Isquemia'));
    RITMOS.filter(r=>r.grupo===gr).forEach(r=> v.appendChild(cardRitmo(r)));
  });
  v.appendChild(h('div',{class:'h3'},'Causas reversibles (H y T)'));
  v.appendChild(h('div',{class:'dos'},
    h('div',{class:'card pad'}, h('div',{class:'h3', style:'margin:0 0 6px'},'Las H'), h('ul',{style:'margin:0;padding-left:18px;line-height:1.7'}, HT.H.map(x=>h('li',{},x)))),
    h('div',{class:'card pad'}, h('div',{class:'h3', style:'margin:0 0 6px'},'Las T'), h('ul',{style:'margin:0;padding-left:18px;line-height:1.7'}, HT.T.map(x=>h('li',{},x))))));
  return v;
};
function cardRitmo(r){
  const card=h('div',{class:'card pad', style:'margin-bottom:11px'});
  const cuerpo=h('div',{hidden:true, style:'margin-top:12px'});
  const cabEl=h('button',{style:'width:100%;text-align:left;display:flex;align-items:center;gap:11px', onclick:()=>cuerpo.hidden=!cuerpo.hidden},
    h('span',{class:'acc', style:'width:40px;height:40px;min-height:0;padding:0;align-items:center;justify-content:center;flex:none;background:var(--rojoBg);color:var(--rojo)'}, raw(svg('corazon'))),
    h('div',{style:'flex:1;min-width:0'}, h('div',{style:'font-weight:800'}, r.n), h('div',{class:'d', style:'color:var(--tx2);font-size:12.5px'}, r.desf?'Desfibrilable':'No desfibrilable')),
    raw(svg('flecha')));
  cuerpo.append(
    h('div',{style:'margin-bottom:10px'}, r.desc),
    h('div',{class:'chip '+(r.desf?'r':'g'), style:'margin-bottom:12px'}, 'Energía: '+r.energia),
    (function(){ const L=h('ol',{style:'margin:4px 0 14px;padding-left:20px;line-height:1.6'}); r.pasos.forEach(x=>L.appendChild(h('li',{},x))); return frag(h('div',{class:'h3', style:'margin:0 0 2px'},'Secuencia'), L); })(),
    h('div',{class:'aviso'}, raw(svg('alerta')), h('div',{class:'t'}, h('b',{},'Errores que cuestan el caso. '), r.errores.join(' '))),
    h('div',{class:'d', style:'font-size:11.5px;color:var(--tx3);margin-top:10px'}, 'Ref: '+r.ref.map(i=>CORTO(i)).join(', '))
  );
  card.append(cabEl,cuerpo); return card;
}

// ---------- ECG ----------
VIEWS.ecg = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('ECG / Electrocardiografía','Ritmos de referencia para reconocimiento rápido. Uso educativo.'));
  v.appendChild(h('div',{class:'aviso', style:'margin-bottom:14px'}, raw(svg('alerta')), h('div',{class:'t'},'Esta es una guía de estudio. La interpretación de un ECG real debe correlacionarse siempre con la clínica y el criterio médico.')));
  ECG.forEach(e=> v.appendChild(h('div',{class:'card pad', style:'margin-bottom:9px'},
    h('div',{class:'fila', style:'justify-content:space-between;margin-bottom:4px'}, h('b',{}, e.n), h('span',{class:'chip '+e.c}, e.c==='r'?'Crítico':e.c==='a'?'Alerta':'Normal')),
    h('div',{class:'d', style:'color:var(--tx2)'}, e.d))));
  v.appendChild(refNota([0,2]));
  return v;
};

// ---------- Manuales y temario ----------
VIEWS.manuales = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Manuales y temario','Material del programa TAMP de GERALDMED. Operado por Consultoría Libra.'));
  const docs=[
    ['Manual interactivo','Los 32 capítulos, con buscador y preguntas','../libra-uteq/manual/','libro'],
    ['Temario TAMP Básico','Plan de estudios, 4 cuatrimestres','../libra-uteq/pdf/GERALDMED_Temario_TAMP_Basico.pdf','pdf'],
    ['Manual del docente','Guía de clase por módulo','../libra-uteq/pdf/GERALDMED_TAMP_Manual_Docente.pdf','libro'],
    ['Manual del alumno','Material de estudio del participante','../libra-uteq/pdf/GERALDMED_TAMP_Manual_Alumno.pdf','libro'],
    ['Presentaciones por módulo','Las 32 presentaciones del curso','../libra-uteq/','carpeta']
  ];
  docs.forEach(d=> v.appendChild(
    h('a',{class:'item', style:'width:100%;text-decoration:none', href:d[2], target:'_blank', rel:'noopener'},
      h('span',{class:'acc', style:'width:40px;height:40px;min-height:0;padding:0;align-items:center;justify-content:center;flex:none'}, raw(svg(d[3]))),
      h('div',{class:'tx'}, h('div',{class:'n'}, d[0]), h('div',{class:'d'}, d[1])),
      raw(svg('flecha')))
  ));
  v.appendChild(h('div',{class:'h3'},'Bibliografía base del programa'));
  const L=h('div',{class:'card pad'});
  BIBLIO.forEach(b=> L.appendChild(h('div',{style:'font-size:12.5px;color:var(--tx2);padding:7px 0;border-bottom:1px solid var(--borde)'}, b)));
  v.appendChild(L);
  return v;
};

// ---------- Checklist de unidad ----------
VIEWS.checkunidad = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Checklist de unidad','Revisión del vehículo y el equipo fijo.'));
  const datos={unidad:'',resp:PERFIL.nombre||'',gasolina:'',km:'',marc:{}};
  v.appendChild(h('div',{class:'dos'}, campo('Unidad', input('', x=>datos.unidad=x, {placeholder:'A-01'})), campo('Responsable', input(datos.resp, x=>datos.resp=x))));
  v.appendChild(h('div',{class:'dos'}, campo('KM odómetro', input('', x=>datos.km=x, {type:'number'})), campo('Gasolina', sel(['','1/4','1/2','3/4','Lleno'],'',x=>datos.gasolina=x))));
  function grupo(t, items){
    v.appendChild(h('div',{class:'h3'}, t));
    const card=h('div',{class:'card pad'});
    items.forEach(it=> card.appendChild(toggleItem(it, datos.marc)));
    v.appendChild(card);
  }
  grupo('Vehículo', CHECK_UNIDAD.vehiculo);
  grupo('Cabina y equipo', CHECK_UNIDAD.cabina);
  v.appendChild(h('button',{class:'btn pri', style:'margin-top:14px', onclick:()=>{ datos.id=uid(); datos.creado=Date.now(); datos.tipo='unidad'; put('checklists',datos).then(()=>toast('Checklist guardado')); }}, raw(svg('check')),'Guardar checklist'));
  return v;
};
function toggleItem(it, marc){
  const row=h('button',{style:'width:100%;display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid var(--borde);text-align:left'},
    (function(){ const b=h('span',{style:'width:24px;height:24px;border-radius:7px;border:2px solid var(--borde2);display:grid;place-items:center;flex:none;color:#fff'}); return b; })(),
    h('span',{style:'flex:1'}, it));
  const box=row.firstChild;
  function paint(){ const on=marc[it]; box.style.background=on?'var(--verde)':'transparent'; box.style.borderColor=on?'var(--verde)':'var(--borde2)'; box.innerHTML=on?svg('check'):''; }
  row.addEventListener('click',()=>{ marc[it]=!marc[it]; paint(); });
  paint(); return row;
}

// ---------- Checklist de insumos ----------
VIEWS.checkinsumos = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Checklist de insumos','Inventario de insumos y equipo por área.'));
  const marc={};
  CHECK_INSUMOS.forEach(g=>{
    v.appendChild(h('div',{class:'h3'}, g.g));
    const card=h('div',{class:'card pad'});
    g.items.forEach(it=> card.appendChild(toggleItem(it, marc)));
    v.appendChild(card);
  });
  v.appendChild(h('button',{class:'btn pri', style:'margin-top:14px', onclick:()=>{ put('checklists',{id:uid(),creado:Date.now(),tipo:'insumos',marc:marc}).then(()=>toast('Inventario guardado')); }}, raw(svg('check')),'Guardar inventario'));
  return v;
};

// ---------- Guardias ----------
VIEWS.guardias = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(cab('Guardias','Cobertura de base y postulación de guardias.'));
  const hoy=new Date();
  const dias=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  get('kv','guardias').then(r=>{
    const data=(r&&r.v)||{};
    for(let i=0;i<7;i++){
      const d=new Date(hoy); d.setDate(hoy.getDate()+i);
      const key=d.toISOString().slice(0,10);
      const dia=data[key]||[];
      const card=h('div',{class:'card pad', style:'margin-bottom:10px'});
      card.appendChild(h('div',{class:'fila', style:'justify-content:space-between;margin-bottom:8px'},
        h('b',{}, dias[d.getDay()]+' '+d.getDate()),
        h('span',{class:'chip '+(dia.length?'v':'g')}, dia.length?(dia.length+' cubierta(s)'):'Sin cobertura')));
      dia.forEach((g,idx)=> card.appendChild(h('div',{class:'fila', style:'justify-content:space-between;padding:6px 0;border-top:1px solid var(--borde)'},
        h('div',{}, h('b',{},g.hora), ' · ', g.nombre),
        h('button',{class:'ic-btn', style:'background:var(--rojoBg);color:var(--rojo);width:32px;height:32px', onclick:()=>{ dia.splice(idx,1); data[key]=dia; put('kv',{k:'guardias',v:data}).then(()=>go('guardias')); }}, raw(svg('x'))))));
      card.appendChild(h('button',{class:'btn gh sm', style:'margin-top:8px', onclick:()=>{
        const hora=prompt('Horario (ej. 08:00-16:00)'); if(!hora)return;
        const nombre=prompt('Nombre del paramédico')||PERFIL.nombre||'Yo';
        dia.push({hora:hora,nombre:nombre}); data[key]=dia; put('kv',{k:'guardias',v:data}).then(()=>go('guardias'));
      }}, raw(svg('mas')),'Postularme / agregar'));
      v.appendChild(card);
    }
  });
  return v;
};

// ---------- Perfil ----------
VIEWS.perfil = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'},'Mi perfil'));
  get('kv','perfil').then(r=>{
    const p=(r&&r.v)||{};
    v.appendChild(h('div',{class:'card pad', style:'display:flex;align-items:center;gap:13px;margin-bottom:14px'},
      h('div',{class:'av', style:'width:54px;height:54px;font-size:20px'}, ((p.nombre||'G')[0]).toUpperCase()),
      h('div',{}, h('div',{style:'font-weight:800;font-size:17px'}, p.nombre||'Tu nombre'), h('div',{class:'sub', style:'margin:0'}, (p.cat||'Paramédico')+' · '+(p.num||'Sin número')))));
    v.appendChild(campo('Nombre completo', input(p.nombre, x=>p.nombre=x)));
    v.appendChild(h('div',{class:'dos'}, campo('N° de colaborador', input(p.num, x=>p.num=x)), campo('Categoría', input(p.cat, x=>p.cat=x, {placeholder:'TAMP básico'}))));
    v.appendChild(h('div',{class:'dos'}, campo('Turno', input(p.turno, x=>p.turno=x)), campo('Base', input(p.base, x=>p.base=x))));
    v.appendChild(h('button',{class:'btn pri', onclick:()=>put('kv',{k:'perfil',v:p}).then(()=>{PERFIL=p; iniciarMarca(); toast('Perfil guardado');})}, raw(svg('check')),'Guardar cambios'));
  });
  return v;
};
VIEWS.ajustes = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'},'Ajustes'));
  v.appendChild(h('div',{class:'card pad'},
    h('div',{style:'font-weight:700;margin-bottom:6px'},'GERALDMED Central'),
    h('div',{class:'sub', style:'margin:0'},'Versión 0.2.1 · centro de mando prehospitalario. Operado por Consultoría Libra para el programa TAMP. Los datos se guardan solo en este dispositivo.')));
  v.appendChild(h('div',{class:'h3'},'Protección del contenido'));
  v.appendChild(h('div',{class:'card pad'},
    h('div',{style:'font-weight:700;margin-bottom:6px'}, raw(svg('candado')),' Marca de agua activa'),
    h('div',{class:'sub', style:'margin:0'},'Cada pantalla lleva tu nombre y la fecha de forma tenue, así que una captura o grabación queda rastreable hasta quién la tomó. Al mandar la app al fondo, el contenido se cubre. Nota honesta: una página web no puede impedir del todo las capturas ni la grabación de pantalla en el iPhone (eso solo lo hace una app nativa); por eso la defensa real es que la fuga sea identificable.')));
  v.appendChild(h('div',{class:'h3'},'Bibliografía clínica'));
  const L=h('div',{class:'card pad'});
  BIBLIO.forEach(b=> L.appendChild(h('div',{style:'font-size:12.5px;color:var(--tx2);padding:7px 0;border-bottom:1px solid var(--borde)'}, b)));
  v.appendChild(L);
  return v;
};

// Placeholder
VIEWS.pronto = function(id){
  const m=MENU.find(x=>x.id===id)||{n:'Módulo'};
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'}, m.n));
  v.appendChild(h('div',{class:'card pad', style:'text-align:center;padding:40px 20px'},
    h('div',{style:'opacity:.5;margin-bottom:12px'}, raw(svg(m.ic||'gear'))),
    h('div',{style:'font-weight:700'},'En construcción'),
    h('div',{class:'sub', style:'margin-top:4px'},'Este módulo llega en la siguiente entrega.')));
  return v;
};

// ---------- Init ----------
abrir().then(()=> get('kv','perfil')).then(r=>{ PERFIL=(r&&r.v)||{}; })
  .catch(()=>{}).then(()=>{ shell(); go('dashboard'); iniciarMarca(); protegerFondo(); });
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
})();
