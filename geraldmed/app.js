// GERALDMED Central — app.js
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

// ---------- IndexedDB ----------
let DB;
function abrir(){
  return new Promise((res,rej)=>{
    const r = indexedDB.open('geraldmed', 1);
    r.onupgradeneeded = e => {
      const db = e.target.result;
      if(!db.objectStoreNames.contains('fraps')) db.createObjectStore('fraps',{keyPath:'id'});
      if(!db.objectStoreNames.contains('pacientes')) db.createObjectStore('pacientes',{keyPath:'id'});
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

// ---------- UI base ----------
function toast(msg){
  let t=$('#toast'); if(!t){ t=h('div',{class:'toast',id:'toast'}); document.body.appendChild(t); }
  t.innerHTML = svg('check')+'<span></span>'; t.querySelector('span').textContent = msg;
  requestAnimationFrame(()=>t.classList.add('on'));
  clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('on'), 2200);
}

// ---------- Menú ----------
const MENU = [
 {g:"General"},
 {id:'dashboard', n:'Dashboard', ic:'dash'},
 {id:'frap', n:'FRAP', ic:'frap'},
 {id:'pacientes', n:'Atención al paciente', ic:'camilla'},
 {g:"Consulta clínica"},
 {id:'alfaclinica', n:'Guía clínica', ic:'libro'},
 {id:'farmacopedia', n:'Farmacopedia', ic:'pastilla'},
 {id:'viaaerea', n:'Vía aérea y ventilación', ic:'pulmon', pill:'Pronto'},
 {g:"Simulación"},
 {id:'simcardio', n:'Simulación cardiovascular', ic:'corazon', pill:'Pronto'},
 {id:'ecg', n:'ECG / Electrocardiografía', ic:'ecg', pill:'Pronto'},
 {g:"Operación"},
 {id:'checkunidad', n:'Checklist de unidad', ic:'camion', pill:'Pronto'},
 {id:'checkinsumos', n:'Checklist de insumos', ic:'checkbox', pill:'Pronto'},
 {id:'guardias', n:'Guardias', ic:'calendario', pill:'Pronto'},
 {id:'ambulatoria', n:'Atención ambulatoria', ic:'camilla', pill:'Pronto'},
 {id:'manuales', n:'Manuales', ic:'carpeta', pill:'Pronto'},
 {id:'ptt', n:'Radio (PTT)', ic:'radio', pill:'Pronto'},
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
      h('div',{}, h('div',{class:'tit'},'GERALDMED'), h('div',{class:'sub'},'CENTRO DE MANDO'))
    ),
    buildNav()
  );
  app.append(top, cont, velo, drawer);
}
function raw(s){ const d=document.createElement('span'); d.style.display='contents'; d.innerHTML=s; return d; }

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

// ---------- Vistas ----------
const VIEWS = {};

// Dashboard
VIEWS.dashboard = function(){
  const v = h('div',{class:'vista'});
  // reloj
  const relojH = h('div',{class:'h'}); const relojF = h('div',{class:'f'});
  const reloj = h('div',{class:'reloj'},
    h('div',{}, relojH, relojF),
    h('div',{class:'t'}, 'Turno activo', h('b',{},'A-01'))
  );
  function tic(){
    const d=new Date();
    relojH.textContent = d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    relojF.textContent = d.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
  }
  tic(); clearInterval(window._tic); window._tic=setInterval(tic,1000);
  v.appendChild(reloj);

  v.appendChild(h('div',{class:'h3'},'Accesos rápidos'));
  const accesos = [
    ['frap','Nuevo FRAP','frap'],['pacientes','Pacientes','camilla'],
    ['farmacopedia','Farmacopedia','pastilla'],['alfaclinica','Guía clínica','libro'],
    ['simcardio','Simulación','corazon'],['checkunidad','Unidad','camion']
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
    h('div',{class:'t'}, h('b',{},'Lineamientos de cobertura. '),'Esta es la plataforma de entrenamiento y operación de GERALDMED. El contenido clínico es de referencia: verifica siempre contra el protocolo institucional vigente antes de administrar.')));

  v.appendChild(fab('Nuevo FRAP', ()=>go('frap')));
  return v;
};

function itemFrap(f){
  const nom = f.paciente && f.paciente.nombre ? f.paciente.nombre : 'Paciente sin nombre';
  const fecha = new Date(f.creado).toLocaleDateString('es-MX',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
  return h('button',{class:'item', style:'width:100%', onclick:()=>frapEditar(f.id)},
    h('div',{class:'av'}, (nom[0]||'P').toUpperCase()),
    h('div',{class:'tx'}, h('div',{class:'n'}, nom), h('div',{class:'d'}, (f.tipo||'Atención')+' · '+fecha)),
    h('span',{class:'chip '+(f.estado==='Cerrado'?'v':'g')}, f.estado||'Borrador')
  );
}
function vacio(ic,t,d){ return h('div',{class:'vacio'}, raw(svg(ic)), h('div',{class:'t'},t), d?h('div',{},d):null); }
function fab(txt,fn){ return h('div',{class:'fab'}, h('button',{class:'btn pri', onclick:fn}, raw(svg('mas')), txt)); }

// ---------- FRAP ----------
let FRAP=null, FTAB='tipo';
const FTABS=[['tipo','Tipo','frap'],['tiempo','Tiempo','reloj'],['paciente','Paciente','user'],
  ['vitales','Vitales','corazon'],['atencion','Atención','pastilla'],['proced','Proced.','jeringa'],
  ['gps','GPS','gps'],['firma','Firmas','firma']];

VIEWS.frap = function(){
  if(!FRAP) FRAP = nuevoFrap();
  return frapVista();
};
function nuevoFrap(){
  return {id:uid(), creado:Date.now(), estado:'Borrador', tipo:'Atención', causa:'Clínica',
    tiempos:{}, paciente:{}, vitales:{}, atencion:'', notas:'', proc:[], meds:[], gps:{}, firmas:[]};
}
function frapEditar(id){ get('fraps',id).then(f=>{ FRAP=f||nuevoFrap(); FTAB='tiempo'; go('frap'); }); }

function frapVista(){
  const v = h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between'},
    h('div',{}, h('div',{class:'h2'},'FRAP'), h('div',{class:'sub', style:'margin:0'}, 'Registro de atención prehospitalaria')),
    h('button',{class:'btn pri sm', onclick:guardarFrap}, raw(svg('check')),'Guardar')
  ));
  // tabs
  const tabs = h('div',{class:'tabs'});
  FTABS.forEach(t=> tabs.appendChild(
    h('button',{class:'tab'+(t[0]===FTAB?' on':''), onclick:()=>{FTAB=t[0]; pintarTab();}}, raw(svg(t[2])), t[1])
  ));
  v.appendChild(tabs);
  const panel = h('div',{id:'fpanel'}); v.appendChild(panel);
  v._panel=panel; v._tabs=tabs;
  setTimeout(pintarTab,0);
  return v;
};
function pintarTab(){
  const panel=$('#fpanel'); if(!panel) return;
  document.querySelectorAll('.tabs .tab').forEach((e,i)=>e.classList.toggle('on', FTABS[i][0]===FTAB));
  panel.innerHTML='';
  panel.appendChild(({tipo:tabTipo,tiempo:tabTiempo,paciente:tabPaciente,vitales:tabVitales,
    atencion:tabAtencion,proced:tabProced,gps:tabGps,firma:tabFirma})[FTAB]());
}
function campo(label, el){ return h('div',{class:'campo'}, h('label',{}, label), el); }
function input(val, on, attrs){
  const i=h('input',{class:'inp', value:val||'', oninput:e=>on(e.target.value)});
  if(attrs) for(const k in attrs) i.setAttribute(k,attrs[k]);
  return i;
}
function sel(opts, val, on){
  const s=h('select',{class:'inp', onchange:e=>on(e.target.value)});
  opts.forEach(o=> s.appendChild(h('option',{value:o, selected:o===val?'selected':null}, o||'— seleccionar —')));
  return s;
}

function tabTipo(){
  const f=FRAP;
  return frag(
    campo('Tipo de FRAP', sel(CAT.tipoFrap, f.tipo, v=>f.tipo=v)),
    campo('Causa de la atención', sel(CAT.causa, f.causa, v=>f.causa=v)),
    campo('Folio / número de servicio', input(f.folio, v=>f.folio=v, {placeholder:'Ej. 2026-0001'})),
    campo('Unidad', input(f.unidad, v=>f.unidad=v, {placeholder:'Ej. A-01'})),
    h('div',{class:'aviso', style:'margin-top:4px'}, raw(svg('alerta')),
      h('div',{class:'t'},'El formato se adapta según el tipo y la causa que elijas. La cronometría y las firmas son obligatorias según la NOM-034.'))
  );
}
function tabTiempo(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Cronometría del servicio'));
  CAT.tiempos.forEach(t=>{
    fr.appendChild(campo(t[1], (function(){
      const row=h('div',{class:'fila'});
      const i=input(f.tiempos[t[0]]||'', v=>f.tiempos[t[0]]=v, {type:'time'});
      const b=h('button',{class:'btn gh sm', style:'flex:none', onclick:()=>{ const d=new Date(); i.value=d.toTimeString().slice(0,5); f.tiempos[t[0]]=i.value; }}, raw(svg('reloj')),'Ahora');
      row.append(i,b); return row;
    })()));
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
    campo('Domicilio / referencia', input(p.dir, v=>p.dir=v)),
    campo('Antecedentes / alergias', h('textarea',{class:'inp', oninput:e=>p.antec=e.target.value, placeholder:'Padecimientos, alergias, medicamentos...'}, p.antec||''))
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
  return fr;
}
function tabAtencion(){
  const f=FRAP;
  return frag(
    campo('Descripción de la atención brindada', h('textarea',{class:'inp', style:'min-height:130px', oninput:e=>f.atencion=e.target.value, placeholder:'Evaluación, hallazgos, maniobras realizadas...'}, f.atencion||'')),
    campo('Notas adicionales', h('textarea',{class:'inp', oninput:e=>f.notas=e.target.value}, f.notas||''))
  );
}
function tabProced(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Procedimientos'));
  fr.appendChild(listaEditable(f.proc, 'Agregar procedimiento', ['Procedimiento (ej. O2 por mascarilla 10 L)']));
  fr.appendChild(h('div',{class:'h3'},'Medicamentos ministrados'));
  fr.appendChild(listaEditable(f.meds, 'Agregar medicamento', ['Medicamento','Dosis','Vía','Hora']));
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
function tabGps(){
  const f=FRAP; const fr=frag();
  [['recep','Localización de recepción del paciente'],['entrega','Localización de entrega del paciente']].forEach(l=>{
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
  fr.appendChild(campo('Dirección complementaria', input(f.gps.dir, v=>f.gps.dir=v, {placeholder:'Calle, colonia, referencias'})));
  return fr;
}
function tabFirma(){
  const f=FRAP; const fr=frag();
  fr.appendChild(h('div',{class:'h3', style:'margin-top:4px'},'Consentimiento y firmas'));
  (f.firmas.length?f.firmas:[{}]).forEach((fm,idx)=>{
    if(!f.firmas[idx]) f.firmas[idx]=fm;
    fr.appendChild(firmaCard(f.firmas[idx], idx));
  });
  fr.appendChild(h('button',{class:'btn gh sm', style:'margin-top:4px', onclick:()=>{ f.firmas.push({}); pintarTab(); }}, raw(svg('mas')),'Agregar firmante'));
  return fr;
}
function firmaCard(fm, idx){
  const card=h('div',{class:'card pad', style:'margin-bottom:12px'});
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
  put('fraps', FRAP).then(()=>{ toast('FRAP guardado'); });
}

// ---------- Pacientes ----------
VIEWS.pacientes = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'},'Atención al paciente'));
  v.appendChild(h('div',{class:'sub'},'Pacientes y registros de atención.'));
  const busq=input('', filtrar, {placeholder:'Buscar por nombre'});
  v.appendChild(h('div',{class:'campo'}, h('div',{class:'fila', style:'background:var(--card);border:1.5px solid var(--borde2);border-radius:12px;padding:0 12px'}, raw(svg('buscar')), (busq.style.border='0',busq.style.minHeight='46px',busq))));
  const lista=h('div',{}); v.appendChild(lista);
  let datos=[];
  function pintar(arr){
    lista.innerHTML='';
    if(!arr.length){ lista.appendChild(vacio('camilla','Sin pacientes','Registra el primero.')); return; }
    arr.sort((a,b)=>b.creado-a.creado).forEach(p=> lista.appendChild(
      h('div',{class:'item'}, h('div',{class:'av'}, (p.nombre[0]||'P').toUpperCase()),
        h('div',{class:'tx'}, h('div',{class:'n'},p.nombre), h('div',{class:'d'}, (p.edad?p.edad+' años · ':'')+(p.tel||'Sin teléfono'))),
        h('span',{class:'chip g'}, p.sangre||'—'))
    ));
  }
  function filtrar(q){ q=(q||'').toLowerCase(); pintar(datos.filter(p=>(p.nombre||'').toLowerCase().includes(q))); }
  all('pacientes').then(d=>{ datos=d; pintar(d); });
  v.appendChild(fab('Nuevo paciente', nuevoPaciente));
  return v;
};
function nuevoPaciente(){
  const p={}; const cont=$('#contenido'); cont.innerHTML='';
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'fila', style:'justify-content:space-between'}, h('div',{class:'h2'},'Nuevo paciente'),
    h('button',{class:'ic-btn', style:'background:#EEF1F6;color:var(--tx)', onclick:()=>go('pacientes')}, raw(svg('x')))));
  v.appendChild(campo('Nombre completo', input('', v=>p.nombre=v, {placeholder:'Nombre del paciente'})));
  v.appendChild(h('div',{class:'dos'}, campo('Edad', input('', v=>p.edad=v, {type:'number'})), campo('Sexo', sel(CAT.sexo,'',v=>p.sexo=v))));
  v.appendChild(h('div',{class:'dos'}, campo('Tipo de sangre', sel(CAT.sangre,'',v=>p.sangre=v)), campo('Teléfono', input('', v=>p.tel=v, {type:'tel'}))));
  v.appendChild(campo('Domicilio', input('', v=>p.dir=v)));
  v.appendChild(h('button',{class:'btn pri', onclick:()=>{ if(!p.nombre){toast('Pon el nombre');return;} p.id=uid(); p.creado=Date.now(); put('pacientes',p).then(()=>{toast('Paciente guardado'); go('pacientes');}); }}, raw(svg('check')),'Guardar paciente'));
  cont.appendChild(v);
}

// ---------- Farmacopedia ----------
VIEWS.farmacopedia = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'},'Farmacopedia'));
  v.appendChild(h('div',{class:'sub'},'Catálogo prehospitalario con dosis por peso. Referencia educativa.'));
  const busq=h('input',{class:'inp', placeholder:'Buscar nombre, familia o indicación', oninput:e=>filtrar()});
  v.appendChild(h('div',{class:'campo'}, busq));
  const chips=h('div',{class:'tabs', style:'background:transparent;padding:0;margin-bottom:12px'});
  let fam='Todas';
  FARM_FAMILIAS.forEach(fm=> chips.appendChild(h('button',{class:'chip '+(fm===fam?'r':'g'), style:'flex:none', onclick:()=>{fam=fm; marcarChips(); filtrar();}}, fm)));
  function marcarChips(){ [...chips.children].forEach((c,i)=>{ c.className='chip '+(FARM_FAMILIAS[i]===fam?'r':'g'); c.style.flex='none'; }); }
  v.appendChild(chips);
  const lista=h('div',{}); v.appendChild(lista);
  function filtrar(){
    const q=(busq.value||'').toLowerCase();
    const arr=FARMACOS.filter(f=> (fam==='Todas'||f.fam===fam) &&
      (f.n.toLowerCase().includes(q)||f.fam.toLowerCase().includes(q)||f.ind.toLowerCase().includes(q)||f.esc.join(' ').toLowerCase().includes(q)));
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
    h('div',{class:'d', style:'font-size:11.5px;color:var(--tx3);margin-top:8px'}, 'Ref: '+f.ref.map(i=>CORTO(i)).join(', '))
  ));
  card.append(cab,cuerpo); return card;
}
function CORTO(i){ return (window.SHORT&&SHORT[i])||(BIBLIO[i]||'').split('.')[0]; }

// ---------- AlfaClínica / Guía clínica ----------
VIEWS.alfaclinica = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'},'Guía clínica'));
  v.appendChild(h('div',{class:'sub'},'Protocolos guiados por AHA, PHTLS, NAEMT y NOM. Referencia educativa.'));
  const busq=h('input',{class:'inp', placeholder:'Buscar patología o síntoma', oninput:()=>filtrar()});
  v.appendChild(h('div',{class:'campo'}, busq));
  const chips=h('div',{class:'tabs', style:'background:transparent;padding:0;margin-bottom:12px'});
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
    v.appendChild(h('div',{class:'dos'}, campo('N° de colaborador', input(p.num, x=>p.num=x)), campo('Categoría', input(p.cat, x=>p.cat=x, {placeholder:'Paramédico básico'}))));
    v.appendChild(h('div',{class:'dos'}, campo('Turno', input(p.turno, x=>p.turno=x)), campo('Base', input(p.base, x=>p.base=x))));
    v.appendChild(h('button',{class:'btn pri', onclick:()=>put('kv',{k:'perfil',v:p}).then(()=>toast('Perfil guardado'))}, raw(svg('check')),'Guardar cambios'));
  });
  return v;
};
VIEWS.ajustes = function(){
  const v=h('div',{class:'vista'});
  v.appendChild(h('div',{class:'h2'},'Ajustes'));
  v.appendChild(h('div',{class:'card pad'},
    h('div',{style:'font-weight:700;margin-bottom:6px'},'GERALDMED Central'),
    h('div',{class:'sub', style:'margin:0'},'Versión 0.1 · plataforma de entrenamiento y operación. Los datos se guardan en este dispositivo.')));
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
abrir().then(()=>{ shell(); go('dashboard'); }).catch(()=>{ shell(); go('dashboard'); });
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
})();
