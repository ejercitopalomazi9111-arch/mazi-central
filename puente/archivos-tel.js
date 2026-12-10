/* PUENTE · ARCHIVOS Y REELS en el teléfono (Carlos, 10 dic: «pasar archivos», «reels automáticos»).
   Dos páginas fijas del Deck:
   · Archivos: del teléfono a la PC (van a Descargas\Del teléfono, sin pisar nada) y de la PC al teléfono (Descargas,
     Escritorio, Videos…). Va un pedazo a la vez y el siguiente sale cuando la PC dice «llegó».
   · Reels: guardar lo último con OBS, encontrar tu último video, que Matzi escriba la descripción y dejarlo listo en
     Videos\Reels listos; o bajarlo al teléfono y compartirlo directo a Instagram con la descripción copiada.
   Mensajes: ver mazi-os/hub/src-tauri/src/archivos.rs */
const TROZO = 384 * 1024;
const CARPETAS = [['descargas', 'Descargas'], ['escritorio', 'Escritorio'], ['videos', 'Videos'], ['imagenes', 'Imágenes'], ['documentos', 'Documentos'], ['deltel', 'Del teléfono']];
const CSS = `
#archivos,#reels{display:none;flex-direction:column;gap:12px}
#archivos .caja,#reels .caja{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:20px;background:var(--vidrio,rgba(30,16,46,.55));border:1px solid var(--borde,rgba(214,170,255,.16))}
#archivos h3,#reels h3{margin:0;font:700 15px 'Inter Mazi',system-ui;color:#f4ecff}
#archivos small,#reels small{color:#bfaedb;font:500 12.5px/1.35 'Inter Mazi',system-ui}
.ar-b{all:unset;box-sizing:border-box;min-height:48px;padding:0 16px;border-radius:14px;display:grid;place-items:center;text-align:center;font:700 15px 'Inter Mazi',system-ui;color:#fff;
 background:linear-gradient(#C77DFF,#8E2BE8);box-shadow:0 4px 0 #4F1290;cursor:pointer}
.ar-b.gris{background:linear-gradient(#3a2752,#24173a);box-shadow:0 4px 0 #0e0818}.ar-b.rosa{background:linear-gradient(#FF4F8B,#C02A63);box-shadow:0 4px 0 #6b1438}
.ar-b:active{transform:translateY(3px);box-shadow:0 1px 0 #0e0818}.ar-b[disabled]{opacity:.45;pointer-events:none}
.ar-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x}.ar-chips::-webkit-scrollbar{display:none}
.ar-chips button{all:unset;flex:none;padding:8px 13px;border-radius:999px;font:600 13px 'Inter Mazi',system-ui;color:#e8dcff;background:rgba(255,255,255,.07);cursor:pointer}
.ar-chips button.si{background:linear-gradient(135deg,#C77DFF,#8E2BE8);color:#fff}
.ar-fila{display:flex;align-items:center;gap:10px;padding:8px 4px;border-top:1px solid rgba(214,170,255,.1);font:500 14px 'Inter Mazi',system-ui;color:#f4ecff}
.ar-fila span{flex:1;min-width:0;overflow-wrap:anywhere}.ar-fila span small{display:block}
.ar-fila button{all:unset;flex:none;padding:8px 12px;border-radius:10px;background:#3a2752;color:#fff;font:600 13px 'Inter Mazi',system-ui;cursor:pointer}
.ar-barra{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}.ar-barra i{display:block;height:100%;width:0;background:linear-gradient(90deg,#C77DFF,#9EE8FF);transition:width .2s}
#reels textarea{box-sizing:border-box;width:100%;min-height:88px;resize:vertical;border-radius:14px;border:1px solid rgba(214,170,255,.2);background:rgba(10,5,18,.6);color:#f4ecff;font:500 15px/1.4 'Inter Mazi',system-ui;padding:10px 12px}
#reels .video{font:600 14px 'Inter Mazi',system-ui;color:#f4ecff;overflow-wrap:anywhere}
.ar-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}`;

const peso = (b) => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : b >= 1e3 ? Math.round(b / 1e3) + ' KB' : b + ' B';
const cuando = (ms) => { const d = new Date(ms), h = new Date(); return d.toDateString() === h.toDateString() ? 'hoy ' + d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }); };
const aB64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const TIPOS = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic', mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', txt: 'text/plain', mp3: 'audio/mpeg', zip: 'application/zip' };
const tipoDe = (n) => TIPOS[(n.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const el = (t, c, txt) => { const e = document.createElement(t); if(c) e.className = c; if(txt != null) e.textContent = txt; return e; };

export function crearArchivos({ mandar, mandarGrande, avisar, matzi }){
  if(!document.getElementById('arCss')){ const s = el('style'); s.id = 'arCss'; s.textContent = CSS; document.head.append(s); }
  /* una sola respuesta a la vez: la siguiente petición espera a que llegue ésta */
  let espera = null;
  const pedir = (m, tipo, ms = 25000) => new Promise((ok, mal) => {
    if(espera) espera.mal(new Error('ocupado'));
    const t = setTimeout(() => { espera = null; mal(new Error('La PC no contestó. ¿Sigue abierta la barra MAZI HUB?')); }, ms);
    espera = { tipo, ok: (r) => { clearTimeout(t); espera = null; ok(r); }, mal: (e) => { clearTimeout(t); espera = null; mal(e); } };
    if(!(m.b64 ? mandarGrande(m) : mandar(m))){ espera.mal(new Error('No hay conexión con la PC.')); }
  });

  /* ══ ARCHIVOS ══ */
  const nA = el('div'); nA.id = 'archivos';
  const subir = el('div', 'caja');
  const elegir = el('button', 'ar-b', 'Mandar fotos o archivos a la PC'), entrada = el('input'); entrada.type = 'file'; entrada.multiple = true; entrada.hidden = true;
  const barraS = el('div', 'ar-barra'); barraS.append(el('i')); barraS.hidden = true;
  const notaS = el('small', '', 'Llegan a la PC en Descargas › Del teléfono. Si ya hay uno con ese nombre, se guarda como «(2)»: nunca se pisa nada.');
  subir.append(el('h3', '', 'Del teléfono a la PC'), elegir, entrada, barraS, notaS);
  const bajar = el('div', 'caja'), chips = el('div', 'ar-chips'), lista = el('div'), barraB = el('div', 'ar-barra'); barraB.append(el('i')); barraB.hidden = true;
  const notaB = el('small', '', 'Toca una carpeta para ver lo más nuevo. «Bajar» lo trae al teléfono; en el iPhone te sale para guardarlo en Fotos o Archivos.');
  bajar.append(el('h3', '', 'De la PC al teléfono'), chips, barraB, lista, notaB);
  nA.append(subir, bajar);
  let ocupado = false;
  const barra = (b, f) => { b.hidden = f == null; b.firstChild.style.width = Math.round((f || 0) * 100) + '%'; };

  elegir.onclick = () => { if(!ocupado) entrada.click(); };
  entrada.onchange = async () => {
    const fs = [...entrada.files]; entrada.value = ''; if(!fs.length) return;
    ocupado = true; elegir.disabled = true;
    const total = fs.reduce((a, f) => a + f.size, 0) || 1; let hecho = 0, bien = 0;
    try{
      for(const f of fs){
        if(f.size > 500 * 1024 * 1024){ avisar(`${f.name}: pesa más de 500 MB, ése no.`, 4000); continue; }
        let nombre = f.name || 'archivo', desde = 0;
        do{
          const pedazo = await f.slice(desde, desde + TROZO).arrayBuffer(), fin = desde + pedazo.byteLength >= f.size;
          const r = await pedir({ t: 'archivo_escribir', n: nombre, desde, b64: aB64(pedazo), fin }, 'archivo_ok', 60000);
          if(r.error) throw new Error(r.error);
          nombre = r.n || nombre; desde += pedazo.byteLength; hecho += pedazo.byteLength; barra(barraS, hecho / total);
        } while(desde < f.size);
        bien++;
      }
      avisar(bien === 1 ? 'Listo: quedó en la PC, en Descargas › Del teléfono.' : `Listo: ${bien} archivos en Descargas › Del teléfono.`, 4500);
      try{ navigator.vibrate?.([12, 60, 12]); }catch{}
    }catch(e){ avisar('No se pudo mandar: ' + e.message, 5000); }
    ocupado = false; elegir.disabled = false; barra(barraS, null);
    if(carpetaVista === 'deltel') ver('deltel');
  };

  let carpetaVista = '';
  for(const [k, t] of CARPETAS){ const b = el('button', '', t); b.dataset.c = k; b.onclick = () => ver(k); chips.append(b); }
  async function ver(c){
    carpetaVista = c; for(const b of chips.children) b.classList.toggle('si', b.dataset.c === c);
    lista.replaceChildren(el('small', '', 'Buscando…'));
    try{
      const r = await pedir({ t: 'archivos', carpeta: c }, 'archivos');
      if(r.error) throw new Error(r.error);
      if(!r.lista?.length){ lista.replaceChildren(el('small', '', 'Aquí no hay archivos.')); return; }
      lista.replaceChildren(...r.lista.slice(0, 40).map((x) => {
        const f = el('div', 'ar-fila'), s = el('span', '', x.n.split('/').pop()); s.append(el('small', '', `${peso(x.tam)} · ${cuando(x.fecha)}`));
        const b = el('button', '', 'Bajar'); b.onclick = () => traer(c, x.n, x.tam, b);
        f.append(s, b); return f;
      }));
    }catch(e){ lista.replaceChildren(el('small', '', e.message)); }
  }
  /* trae un archivo de la PC por pedazos; al final, un botón «Guardar» (el iPhone pide que lo toques tú) */
  async function traer(c, n, tam, boton){
    if(ocupado) return avisar('Espera a que termine el que va.', 2500);
    if(tam > 500 * 1024 * 1024) return avisar('Pesa más de 500 MB: muy grande para el teléfono.', 3500);
    ocupado = true; const partes = []; let desde = 0, total = tam || 1;
    try{
      for(;;){
        const r = await pedir({ t: 'archivo_leer', carpeta: c, n, desde }, 'archivo_trozo', 60000);
        if(r.error) throw new Error(r.error);
        const u = deB64(r.b64 || ''); partes.push(u); desde += u.length; total = r.total || total; barra(barraB, desde / total);
        if(r.fin || !u.length) break;
      }
      const nombre = n.split('/').pop(), archivo = new File(partes, nombre, { type: tipoDe(nombre) });
      boton.textContent = 'Guardar'; boton.classList.add('listo');
      boton.onclick = () => guardarEnTel(archivo);
      avisar('Listo. Toca «Guardar».', 3000);
      return archivo;
    }catch(e){ avisar('No se pudo bajar: ' + e.message, 5000); }
    finally{ ocupado = false; barra(barraB, null); }
  }
  async function guardarEnTel(archivo, texto){
    if(navigator.canShare?.({ files: [archivo] })){ try{ await navigator.share({ files: [archivo], ...(texto ? { text: texto } : {}) }); return; }catch(e){ if(e.name === 'AbortError') return; } }
    const a = el('a'); a.href = URL.createObjectURL(archivo); a.download = archivo.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  /* ══ REELS ══ */
  const nR = el('div'); nR.id = 'reels';
  const clip = el('div', 'caja'), bClip = el('button', 'ar-b rosa', 'Guardar lo último (OBS)');
  clip.append(el('h3', '', 'Lo que acaba de pasar'), bClip, el('small', '', 'Guarda los últimos segundos con el búfer de repetición de OBS (OBS abierto y el búfer prendido). Sólo gasta mientras OBS está abierto.'));
  const paso = el('div', 'caja'), bBuscar = el('button', 'ar-b gris', 'Buscar mi último video'), video = el('div', 'video', 'Todavía ninguno.');
  paso.append(el('h3', '', '1. El video'), bBuscar, video);
  const desc = el('div', 'caja'), idea = el('textarea'), bEscribir = el('button', 'ar-b', 'Que Matzi escriba la descripción'), texto = el('textarea');
  idea.placeholder = '¿De qué trata? (ej. «mi primer stream de Warframe, jugada épica»)'; texto.placeholder = 'Aquí sale la descripción con sus hashtags. La puedes cambiar.';
  desc.append(el('h3', '', '2. La descripción'), idea, bEscribir, texto);
  const fin = el('div', 'caja'), dos = el('div', 'ar-dos'), bListo = el('button', 'ar-b', 'Dejar listo en la PC'), bTel = el('button', 'ar-b rosa', 'Bajar y compartir');
  dos.append(bListo, bTel);
  const notaR = el('small', '', '«Dejar listo» lo copia a Videos › Reels listos con su descripción al lado. «Bajar y compartir» lo trae al teléfono: eliges Instagram y pegas la descripción (ya va copiada). Publicarlo solo, sin tocar nada, se prende cuando conectemos tu cuenta de Instagram de Empresa o Creador.');
  fin.append(el('h3', '', '3. Publicar'), dos, notaR);
  nR.append(clip, paso, desc, fin);
  let elVideo = null, escribiendo = false;
  const pintarVideo = () => { bListo.disabled = bTel.disabled = !elVideo; };
  pintarVideo();

  bClip.onclick = async () => { try{ const r = await pedir({ t: 'obs_clip' }, 'obs_clip', 8000);
    avisar(r.bien ? 'Guardado: OBS lo deja en su carpeta de grabaciones (Videos).' : 'Abre OBS en la PC y prende «Búfer de repetición».', 4500); }catch(e){ avisar(e.message, 4000); } };
  bBuscar.onclick = async () => {
    video.textContent = 'Buscando…';
    try{ const r = await pedir({ t: 'reel_ultimo' }, 'reel_ultimo'); if(r.error) throw new Error(r.error);
      elVideo = r; bTel.textContent = 'Bajar y compartir'; bTel.onclick = bajarYCompartir; video.textContent = `${r.n.split('/').pop()} · ${peso(r.tam)} · ${cuando(r.fecha)}`; }
    catch(e){ elVideo = null; video.textContent = e.message; }
    pintarVideo();
  };
  bEscribir.onclick = () => {
    if(escribiendo) return;
    const de = idea.value.trim() || (elVideo ? 'un video llamado ' + elVideo.n.split('/').pop() : '');
    if(!de) return avisar('Dime de qué trata el video (o busca tu último video).', 3500);
    escribiendo = true; bEscribir.disabled = true; bEscribir.textContent = 'Matzi está escribiendo…';
    if(!matzi(`Escribe SOLO la descripción para un reel de Instagram (y TikTok) sobre: ${de}. En español de México, tono natural y con gancho en la primera línea, máximo 3 líneas cortas y luego 8 a 12 hashtags relevantes. Sin comillas, sin explicar nada más.`)){
      escribiendo = false; bEscribir.disabled = false; bEscribir.textContent = 'Que Matzi escriba la descripción'; avisar('No hay conexión con la PC.', 3000);
    }
    setTimeout(() => { if(escribiendo){ escribiendo = false; bEscribir.disabled = false; bEscribir.textContent = 'Que Matzi escriba la descripción'; avisar('Matzi tardó demasiado; vuelve a intentar.', 3500); } }, 60000);
  };
  bListo.onclick = async () => {
    if(!elVideo) return;
    try{ const r = await pedir({ t: 'reel_listo', carpeta: elVideo.carpeta, n: elVideo.n, texto: texto.value.trim() }, 'reel_listo', 120000);
      if(r.error) throw new Error(r.error); avisar(`Listo: Videos › Reels listos › ${r.n}`, 5000); }
    catch(e){ avisar('No se pudo: ' + e.message, 5000); }
  };
  bTel.onclick = bajarYCompartir;
  async function bajarYCompartir(){
    if(!elVideo) return;
    const t = texto.value.trim(); if(t) try{ await navigator.clipboard.writeText(t); }catch{}
    bTel.disabled = true; bTel.textContent = 'Bajando…';
    const a = await traer(elVideo.carpeta, elVideo.n, elVideo.tam, bTel);
    bTel.disabled = false;
    if(!a){ bTel.textContent = 'Bajar y compartir'; bTel.onclick = bajarYCompartir; return; }
    bTel.textContent = 'Compartir a Instagram';
    bTel.onclick = async () => { if(t) try{ await navigator.clipboard.writeText(t); }catch{} await guardarEnTel(a, t); };
    avisar(t ? 'Listo: la descripción ya va copiada. Toca «Compartir a Instagram».' : 'Listo: toca «Compartir a Instagram».', 4500);
  }

  return {
    nodos: { 'Archivos': nA, 'Reels': nR },
    /* ¿este mensaje de la PC es para nosotros? */
    recibir(m){
      if(m.t === 'matzi' && escribiendo){
        if(m.pensando) return true;
        escribiendo = false; bEscribir.disabled = false; bEscribir.textContent = 'Que Matzi escriba la descripción';
        if(m.error) avisar('Matzi: ' + m.error, 5000); else { texto.value = (m.texto || '').trim(); try{ navigator.vibrate?.(10); }catch{} }
        return true;
      }
      if(m.t === 'matzi' && m.solo_texto) return true;
      if(espera && m.t === espera.tipo){ espera.ok(m); return true; }
      return /^(archivos|archivo_trozo|archivo_ok|reel_ultimo|reel_listo|obs_clip)$/.test(m.t);
    },
    alMostrar(pagina){ if(pagina === 'Archivos' && !carpetaVista) ver('descargas'); },
  };
}
