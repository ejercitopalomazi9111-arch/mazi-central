/* PUENTE · TU TELÉFONO EN LA PC (10 dic, Carlos: «que así como la compu se puede ver en mi teléfono, también mi teléfono se
   pueda mostrar en la computadora y mi computadora pueda controlar el teléfono»).
   Lo que Apple deja hacer a una página web en el iPhone (no deja compartir la pantalla del iPhone ni que otro lo maneje):
   · La CÁMARA del teléfono en vivo en la PC (de atrás o de frente), siempre con tu «Permitir» en el teléfono.
   · Tomar una FOTO desde la PC (a resolución completa; se guarda en la PC).
   · Hacer SONAR el teléfono (para encontrarlo): suena, vibra y la pantalla parpadea hasta que lo tocas.
   · Mandarle un TEXTO (con botón Copiar) o un ENLACE (con botón Abrir).
   Mensajes: PC → teléfono  {t:'tel_pedir', cara} · {t:'tel_parar'} · {t:'tel_foto_pedir'} · {t:'tel_sonar'} · {t:'tel_texto', texto} · {t:'tel_enlace', url}
             teléfono → PC  {t:'tel_estado', camara, cara} · {t:'tel_cuadro', img} · {t:'tel_foto', img} */

const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };

export function crearTelEnPC({ mandar, mandarGrande, hayCanal, avisar, raiz = document.body }){
  let flujo = null, cara = 'environment', reloj = 0, enviando = false;
  const video = el('video'); video.muted = true; video.playsInline = true; video.setAttribute('playsinline', '');
  const lienzo = el('canvas');
  /* la tarjeta que sale en el teléfono (pedir permiso, texto, enlace, sonar) */
  const tarjeta = el('div', 'tp-tarjeta'); raiz.append(tarjeta);
  function mostrar(titulo, texto, botones){
    tarjeta.replaceChildren();
    const c = el('div', 'tp-caja'); c.append(el('b', '', titulo));
    if(texto) c.append(el('p', '', texto));
    const fila = el('div', 'tp-fila');
    for(const [t, f, cls] of botones){ const b = el('button', cls || '', t); b.onclick = () => { ocultar(); f?.(); }; fila.append(b); }
    c.append(fila); tarjeta.append(c); tarjeta.classList.add('si');
  }
  const ocultar = () => tarjeta.classList.remove('si');
  const estado = () => mandar({ t: 'tel_estado', camara: !!flujo, cara });

  async function prender(c){
    parar(false); cara = c === 'user' ? 'user' : 'environment';
    try{
      flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cara, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      video.srcObject = flujo; await video.play();
      reloj = setInterval(cuadro, 160); estado(); avisar('La PC está viendo tu cámara · «Dejar de compartir» en la PC o aquí abajo', 4000);
      mostrarParar();
    }catch(e){ flujo = null; estado(); avisar('No se pudo usar la cámara: ' + (e.message || e), 5000); }
  }
  function mostrarParar(){
    const b = el('button', 'tp-parar', 'Cámara en la PC · Dejar de compartir'); b.onclick = () => { parar(); b.remove(); };
    raiz.querySelector('.tp-parar')?.remove(); raiz.append(b);
  }
  function parar(avisarPC = true){
    clearInterval(reloj); reloj = 0; flujo?.getTracks().forEach((t) => t.stop()); flujo = null; video.srcObject = null;
    raiz.querySelector('.tp-parar')?.remove(); if(avisarPC) estado();
  }
  /* un cuadro chiquito (480 px) cada 160 ms; si el anterior no ha salido, éste se salta */
  function cuadro(){
    if(!flujo || enviando || !video.videoWidth || !hayCanal()) return;
    const w = Math.min(480, video.videoWidth), h = Math.round(w * video.videoHeight / video.videoWidth);
    if(lienzo.width !== w || lienzo.height !== h){ lienzo.width = w; lienzo.height = h; }
    lienzo.getContext('2d').drawImage(video, 0, 0, w, h);
    enviando = true;
    try{ mandarGrande({ t: 'tel_cuadro', img: lienzo.toDataURL('image/jpeg', .55) }); }finally{ setTimeout(() => { enviando = false; }, 60); }
  }
  function foto(){
    if(!flujo || !video.videoWidth) return avisar('Primero deja que la PC vea tu cámara.', 3000);
    const c = el('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0);
    mandarGrande({ t: 'tel_foto', img: c.toDataURL('image/jpeg', .9) });
    raiz.classList.add('tp-flash'); setTimeout(() => raiz.classList.remove('tp-flash'), 250);
  }
  /* SONAR: un pitido que sube y baja (WebAudio), vibra y parpadea; para al tocar «Ya lo encontré» o a los 30 s */
  let sonando = null;
  function sonar(){
    if(sonando) return;
    let ctx; try{ ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); }catch{}
    const osc = ctx?.createOscillator(), g = ctx?.createGain();
    if(osc){ osc.type = 'square'; osc.connect(g); g.connect(ctx.destination); g.gain.value = .25; osc.start();
      let k = 0; sonando = setInterval(() => { k++; osc.frequency.setValueAtTime(k % 2 ? 1760 : 1320, ctx.currentTime); g.gain.setValueAtTime(k % 4 < 3 ? .25 : 0, ctx.currentTime); try{ navigator.vibrate?.(200); }catch{} }, 180); }
    else sonando = setInterval(() => { try{ navigator.vibrate?.(300); }catch{} }, 400);
    raiz.classList.add('tp-sonando');
    let listo = false, limite = 0;
    const fin = () => { if(listo) return; listo = true; clearTimeout(limite); clearInterval(sonando); sonando = null; try{ osc?.stop(); ctx?.close(); }catch{} raiz.classList.remove('tp-sonando'); ocultar(); };
    limite = setTimeout(fin, 30000);
    mostrar('¡Aquí estoy!', 'La PC está buscando este teléfono.', [['Ya lo encontré', fin, 'si']]);
  }

  return {
    /* un mensaje de la PC; regresa true si era de aquí */
    recibir(m){
      if(m.t === 'tel_pedir') mostrar('La PC quiere ver tu cámara', m.cara === 'user' ? 'La de frente (selfie).' : 'La de atrás.', [['Permitir', () => prender(m.cara), 'si'], ['No', () => estado()]]);
      else if(m.t === 'tel_parar') parar();
      else if(m.t === 'tel_foto_pedir') foto();
      else if(m.t === 'tel_sonar') sonar();
      else if(m.t === 'tel_texto' && typeof m.texto === 'string'){
        const t = m.texto.slice(0, 4000);
        mostrar('Te mandaron desde la PC', t, [['Copiar', () => navigator.clipboard?.writeText(t).then(() => avisar('Copiado', 1500)).catch(() => avisar('No se pudo copiar', 2000)), 'si'], ['Cerrar']]);
      }
      else if(m.t === 'tel_enlace' && typeof m.url === 'string' && /^https:\/\//.test(m.url)){
        const u = m.url.slice(0, 2000);
        mostrar('Enlace desde la PC', u, [['Abrir', () => window.open(u, '_blank', 'noopener'), 'si'], ['Copiar', () => navigator.clipboard?.writeText(u)], ['Cerrar']]);
      }
      else return false;
      return true;
    },
    parar, get camara(){ return !!flujo; },
  };
}
