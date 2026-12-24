/* LAS APPS DEL ESCRITORIO FLOTANTE. Cada una se dibuja en un lienzo 2D (la ventana lo vuelve textura) y sólo se vuelve
   a dibujar cuando algo cambió (regla 13 de la casa: cero parpadeo, nada se rehace porque sí).
     const A = await prepararApps({ base, audio });   A.lista → [{ id, titulo, icono, w, h, crear }]
     const app = A.lista[0].crear();   app.dibujar(ctx, w, h)  app.tocar(x, y)  app.arrastrar(dx, dy)  app.tick(t) → ¿cambió?
   Los iconos son de Lucide (ISC, iconos/LUCIDE-LICENCIA.txt); las pinturas, de dominio público (galeria/lista.json); la
   música, Creative Commons con crédito (musica/lista.json); el video es nuestro. El reel importa este mismo archivo:
   lo que sale en el video son estas pantallas de verdad. */
export const PAL = { fondo: 'rgba(28,20,16,.9)', fondo2: '#2A1E17', barra: '#3A2A20', tinta: '#F7F0E4', tenue: '#C9B9A6', naranja: '#E2661A', naranja2: '#B5480A', cafe: '#6E4426', verde: '#3FA34D' };
const LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/* ── iconos de Lucide, pintados una vez por color ── */
let LUCIDE = {};
const imgs = new Map();
function icono(nombre, color = PAL.tinta){
  const k = nombre + color;
  if(imgs.has(k)) return imgs.get(k);
  const im = new Image();
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[nombre] || ''}</svg>`);
  imgs.set(k, im); return im;
}
async function cargarIconos(colores){
  const ps = [];
  for(const n of Object.keys(LUCIDE)) for(const c of colores){ const im = icono(n, c); ps.push(im.decode().catch(() => {})); }
  await Promise.all(ps);
}

/* ── piezas de dibujo ── */
export function redondo(x, X, Y, W, H, r){ x.beginPath(); x.roundRect(X, Y, W, H, r); }
/* el botón de la casa: degradado, brillo arriba y el canto de color debajo; apretado, se hunde */
export function boton(x, X, Y, W, H, { texto = '', ico = '', activo = false, hundido = false, chico = false } = {}){
  const d = hundido ? 4 : 0;
  redondo(x, X, Y + 6, W, H, H * .28); x.fillStyle = activo ? PAL.naranja2 : '#1A120D'; x.fill();
  const g = x.createLinearGradient(0, Y + d, 0, Y + d + H);
  if(activo){ g.addColorStop(0, '#F07A2E'); g.addColorStop(1, '#C85514'); } else { g.addColorStop(0, '#5A4334'); g.addColorStop(1, '#3E2D22'); }
  redondo(x, X, Y + d, W, H, H * .28); x.fillStyle = g; x.fill();
  redondo(x, X + 3, Y + d + 3, W - 6, H * .42, H * .24); x.fillStyle = 'rgba(255,255,255,.10)'; x.fill();
  const s = chico ? H * .46 : H * .52;
  x.fillStyle = PAL.tinta; x.font = `700 ${Math.round(H * (chico ? .34 : .36))}px ${LETRA}`; x.textBaseline = 'middle';
  if(ico && texto){
    const tw = x.measureText(texto).width, total = s + 12 + tw, x0 = X + (W - total) / 2;
    x.drawImage(icono(ico), x0, Y + d + (H - s) / 2, s, s); x.textAlign = 'left'; x.fillText(texto, x0 + s + 12, Y + d + H / 2 + 1);
  } else if(ico){ x.drawImage(icono(ico), X + (W - s) / 2, Y + d + (H - s) / 2, s, s); }
  else { x.textAlign = 'center'; x.fillText(texto, X + W / 2, Y + d + H / 2 + 1); }
}
function renglones(x, texto, ancho){
  const out = [];
  for(const parrafo of String(texto).split('\n')){
    if(!parrafo.trim()){ out.push(''); continue; }
    let r = '';
    for(const pal of parrafo.split(/\s+/)){
      const p = r ? r + ' ' + pal : pal;
      if(x.measureText(p).width > ancho && r){ out.push(r); r = pal; } else r = p;
    }
    out.push(r);
  }
  return out;
}

/* cada app lleva sus botones con el lugar donde se dibujaron la última vez: tocar busca ahí */
class App {
  constructor(){ this.btns = []; this.sucio = true; this.apretado = null; }
  b(x, X, Y, W, H, fn, op = {}){ this.btns.push({ X, Y, W, H, fn }); boton(x, X, Y, W, H, { ...op, hundido: this.apretado === fn }); }
  tocar(px, py){ const b = this.btns.find(b => px >= b.X && px <= b.X + b.W && py >= b.Y && py <= b.Y + b.H); if(b){ b.fn(); this.sucio = true; return true; } return false; }
  arrastrar(){}
  tick(){ const s = this.sucio; this.sucio = false; return s; }
  cerrar(){}
}

/* ═══ WEB: un lector de Wikipedia. Un navegador de verdad no se puede pintar dentro del 3D (la página de otro sitio
   no deja que la copiemos a una textura), así que es honesto: lee artículos, con «Al azar» y temas. ═══ */
class Web extends App {
  constructor(){ super(); this.pag = null; this.hist = []; this.scroll = 0; this.estado = 'inicio'; this.lineas = null; }
  async abrir(titulo, empujar = true){
    this.estado = 'cargando'; this.sucio = true;
    try{
      const u = titulo ? `titles=${encodeURIComponent(titulo)}` : 'generator=random&grnnamespace=0';
      const r = await fetch(`https://es.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain&exchars=6000&${u}&format=json&origin=*`);
      const j = await r.json(); const p = Object.values(j.query.pages)[0];
      if(!p || !p.extract) throw new Error('sin texto');
      if(this.pag && empujar) this.hist.push(this.pag.titulo);
      this.pag = { titulo: p.title, texto: p.extract.replace(/\n{2,}/g, '\n\n').slice(0, 6000) }; this.scroll = 0; this.lineas = null; this.estado = 'pagina';
    }catch(e){ this.estado = navigator.onLine === false ? 'sinred' : 'error'; }
    this.sucio = true;
  }
  arrastrar(dx, dy){ if(this.estado === 'pagina'){ this.scroll = Math.max(0, Math.min(this.maxScroll || 0, this.scroll - dy)); this.sucio = true; } }
  dibujar(x, w, h){
    this.btns = [];
    if(this.estado === 'pagina'){
      this.b(x, 24, 18, 140, 70, () => { const t = this.hist.pop(); if(t) this.abrir(t, false); else { this.estado = 'inicio'; this.pag = null; } }, { ico: 'arrow-left', texto: 'Atrás', chico: true });
      this.b(x, w - 184, 18, 160, 70, () => this.abrir(), { ico: 'dices', texto: 'Al azar', chico: true });
      x.fillStyle = PAL.tinta; x.font = `800 46px ${LETRA}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.save(); redondo(x, 0, 104, w, h - 104, 0); x.clip();
      const t = renglones(x, this.pag.titulo, w - 64);
      let y = 160 - this.scroll;
      for(const r of t){ x.fillText(r, 32, y); y += 54; }
      x.font = `400 30px ${LETRA}`; x.fillStyle = PAL.tenue;
      if(!this.lineas) this.lineas = renglones(x, this.pag.texto, w - 64);
      y += 12;
      for(const r of this.lineas){ if(y > 90 && y < h + 40) x.fillText(r, 32, y); y += 42; }
      this.maxScroll = Math.max(0, y + this.scroll - h + 40);
      x.restore();
      x.font = `600 22px ${LETRA}`; x.fillStyle = 'rgba(201,185,166,.7)'; x.textAlign = 'right'; x.fillText('Texto de Wikipedia, CC BY-SA', w - 24, h - 14);
      return;
    }
    x.fillStyle = PAL.tinta; x.font = `800 52px ${LETRA}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText(this.estado === 'cargando' ? 'Cargando…' : this.estado === 'sinred' ? 'Sin internet' : this.estado === 'error' ? 'No cargó' : 'Lee algo', 32, 86);
    const temas = ['Querétaro', 'Realidad aumentada', 'Paramédico', 'Mariposa monarca', 'Cubo de Rubik', 'Volcán Popocatépetl'];
    const cw = (w - 32 * 3) / 2;
    temas.forEach((tm, i) => this.b(x, 32 + (i % 2) * (cw + 32), 130 + Math.floor(i / 2) * 104, cw, 80, () => this.abrir(tm), { texto: tm, chico: true }));
    this.b(x, 32, h - 112, w - 64, 86, () => this.abrir(), { ico: 'dices', texto: 'Al azar', activo: true });
  }
}

/* ═══ NOTAS: se dictan (el teclado no se puede usar con el visor puesto) y se guardan en el teléfono ═══ */
class Notas extends App {
  constructor(){ super(); try{ this.notas = JSON.parse(localStorage.getItem('escritorio-notas') || '[]'); }catch{ this.notas = []; }
    if(!this.notas.length) this.notas = ['Pellizca la barra de arriba para mover esta ventana.', 'La esquina de abajo la agranda.'];
    this.oyendo = false; this.aviso = ''; }
  guardar(){ try{ localStorage.setItem('escritorio-notas', JSON.stringify(this.notas.slice(-30))); }catch{} }
  dictar(){
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!R){ this.aviso = 'Este navegador no dicta'; this.sucio = true; return; }
    if(this.oyendo){ this.rec?.stop(); return; }
    const rec = this.rec = new R(); rec.lang = 'es-MX'; rec.interimResults = false;
    rec.onresult = (e) => { const t = e.results[0][0].transcript.trim(); if(t){ this.notas.push(t[0].toUpperCase() + t.slice(1)); this.guardar(); } this.sucio = true; };
    rec.onerror = (e) => { this.aviso = e.error === 'not-allowed' ? 'Falta permiso del micrófono' : e.error === 'network' ? 'Dictar pide internet' : 'No se oyó'; this.sucio = true; };
    rec.onend = () => { this.oyendo = false; this.sucio = true; };
    try{ rec.start(); this.oyendo = true; this.aviso = ''; }catch{ this.aviso = 'No se pudo dictar'; }
  }
  dibujar(x, w, h){
    this.btns = [];
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    let y = 40;
    x.font = `500 32px ${LETRA}`;
    for(const n of this.notas.slice(-6)){
      const rs = renglones(x, n, w - 104).slice(0, 2);
      const alto = rs.length * 42 + 30;
      redondo(x, 24, y, w - 48, alto, 18); x.fillStyle = 'rgba(247,240,228,.08)'; x.fill();
      x.fillStyle = PAL.naranja; x.beginPath(); x.arc(50, y + 34, 7, 0, 7); x.fill();
      x.fillStyle = PAL.tinta; rs.forEach((r, i) => x.fillText(r, 72, y + 44 + i * 42));
      y += alto + 14;
    }
    if(this.aviso){ x.fillStyle = PAL.naranja; x.font = `700 28px ${LETRA}`; x.fillText(this.aviso, 32, h - 130); }
    const bw = (w - 32 * 3) / 2;
    this.b(x, 32, h - 104, bw, 80, () => this.dictar(), { ico: 'mic', texto: this.oyendo ? 'Oyendo…' : 'Dictar', activo: true });
    this.b(x, 64 + bw, h - 104, bw, 80, () => { this.notas.pop(); this.guardar(); }, { ico: 'minus', texto: 'Quitar última' });
  }
}

/* ═══ RELOJ: de manecillas, con la fecha y un cronómetro ═══ */
class Reloj extends App {
  constructor(){ super(); this.seg = -1; this.crono = 0; this.corre = false; this.desde = 0; }
  tick(t){ const s = Math.floor(Date.now() / 1000); const c = this.corre && Math.floor(performance.now() / 100); if(s !== this.seg || c !== this.dec){ this.seg = s; this.dec = c; this.sucio = true; } return super.tick(); }
  dibujar(x, w, h){
    this.btns = [];
    const d = new Date(), cx = w / 2, cy = 250, r = 190;
    x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = 'rgba(247,240,228,.07)'; x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(247,240,228,.25)'; x.stroke();
    for(let i = 0; i < 60; i++){ const a = i / 60 * Math.PI * 2, l = i % 5 ? 10 : 26; x.beginPath(); x.moveTo(cx + Math.sin(a) * (r - 14), cy - Math.cos(a) * (r - 14)); x.lineTo(cx + Math.sin(a) * (r - 14 - l), cy - Math.cos(a) * (r - 14 - l)); x.lineWidth = i % 5 ? 3 : 7; x.strokeStyle = i % 5 ? 'rgba(247,240,228,.35)' : PAL.tinta; x.lineCap = 'round'; x.stroke(); }
    const mano = (a, l, g, c) => { x.beginPath(); x.moveTo(cx - Math.sin(a) * 20, cy + Math.cos(a) * 20); x.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); x.lineWidth = g; x.strokeStyle = c; x.lineCap = 'round'; x.stroke(); };
    const hr = d.getHours() % 12 + d.getMinutes() / 60, mn = d.getMinutes() + d.getSeconds() / 60;
    mano(hr / 12 * Math.PI * 2, r * .5, 14, PAL.tinta); mano(mn / 60 * Math.PI * 2, r * .75, 9, PAL.tinta); mano(d.getSeconds() / 60 * Math.PI * 2, r * .82, 4, PAL.naranja);
    x.beginPath(); x.arc(cx, cy, 12, 0, 7); x.fillStyle = PAL.naranja; x.fill();
    x.fillStyle = PAL.tinta; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 64px ${LETRA}`;
    x.fillText(d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }), cx, 530);
    x.font = `500 30px ${LETRA}`; x.fillStyle = PAL.tenue; x.fillText(d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }), cx, 576);
    const ms = this.crono + (this.corre ? performance.now() - this.desde : 0);
    x.font = `700 46px ui-monospace, Menlo, monospace`; x.fillStyle = this.corre ? PAL.naranja : PAL.tinta;
    x.fillText(`${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${Math.floor(ms / 100) % 10}`, cx, 660);
    const bw = (w - 32 * 3) / 2;
    this.b(x, 32, h - 104, bw, 80, () => { if(this.corre){ this.crono += performance.now() - this.desde; this.corre = false; } else { this.desde = performance.now(); this.corre = true; } }, { ico: this.corre ? 'pause' : 'timer', texto: this.corre ? 'Pausa' : 'Medir', activo: true });
    this.b(x, 64 + bw, h - 104, bw, 80, () => { this.crono = 0; this.desde = performance.now(); }, { ico: 'rotate-ccw', texto: 'Cero' });
  }
}

/* ═══ GALERÍA: pinturas de dominio público; se pasan con las flechas o deslizando ═══ */
class Galeria extends App {
  constructor(lista, base){ super(); this.lista = lista; this.i = 0; this.ims = lista.map(p => { const im = new Image(); im.onload = () => this.sucio = true; im.src = base + 'galeria/' + p.archivo; return im; }); this.dx = 0; }
  mover(k){ this.i = (this.i + k + this.lista.length) % this.lista.length; }
  arrastrar(dx){ this.dx += dx; if(Math.abs(this.dx) > 120){ this.mover(this.dx > 0 ? -1 : 1); this.dx = 0; } this.sucio = true; }
  dibujar(x, w, h){
    this.btns = [];
    const im = this.ims[this.i], p = this.lista[this.i], aw = w - 48, ah = h - 210;
    redondo(x, 24, 24, aw, ah, 18); x.fillStyle = '#0E0A08'; x.fill();
    if(im.complete && im.naturalWidth){ const s = Math.min(aw / im.naturalWidth, ah / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s;
      x.save(); redondo(x, 24, 24, aw, ah, 18); x.clip(); x.drawImage(im, 24 + (aw - iw) / 2, 24 + (ah - ih) / 2, iw, ih); x.restore(); }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = PAL.tinta; x.font = `700 32px ${LETRA}`;
    x.fillText(renglones(x, p.titulo, w - 300)[0], 32, h - 140);
    x.font = `500 24px ${LETRA}`; x.fillStyle = PAL.tenue; x.fillText(p.autor + ' · ' + p.fuente, 32, h - 104);
    this.b(x, w - 228, h - 180, 92, 76, () => this.mover(-1), { ico: 'chevron-left' });
    this.b(x, w - 124, h - 180, 92, 76, () => this.mover(1), { ico: 'chevron-right', activo: true });
    x.fillStyle = PAL.tenue; x.font = `600 24px ${LETRA}`; x.textAlign = 'center';
    this.lista.forEach((_, k) => { x.beginPath(); x.arc(w / 2 - (this.lista.length - 1) * 14 + k * 28, h - 40, k === this.i ? 8 : 5, 0, 7); x.fillStyle = k === this.i ? PAL.naranja : 'rgba(247,240,228,.3)'; x.fill(); });
  }
}

/* ═══ MÚSICA: tres canciones Creative Commons, con sus barras de sonido ═══ */
class Musica extends App {
  constructor(lista, base, audio){ super(); this.lista = lista; this.base = base; this.audio = audio; this.i = 0; this.el = new Audio(); this.el.crossOrigin = 'anonymous'; this.el.preload = 'none';
    this.el.onended = () => this.ir(1); this.el.onplay = this.el.onpause = () => this.sucio = true; this.barras = new Uint8Array(32); this.ult = 0; }
  conectar(){ if(this.an || !this.audio()) return; const ac = this.audio(); try{ const s = ac.createMediaElementSource(this.el); this.an = ac.createAnalyser(); this.an.fftSize = 64; s.connect(this.an); this.an.connect(ac.destination); }catch{} }
  ir(k){ this.i = (this.i + k + this.lista.length) % this.lista.length; this.el.src = this.base + 'musica/' + this.lista[this.i].archivo; this.el.play().catch(() => {}); }
  play(){ this.conectar(); if(!this.el.src) this.el.src = this.base + 'musica/' + this.lista[this.i].archivo; this.el.paused ? this.el.play().catch(() => {}) : this.el.pause(); }
  tick(){ const ahora = performance.now(); if(!this.el.paused && ahora - this.ult > 60){ this.ult = ahora; this.an?.getByteFrequencyData(this.barras); this.sucio = true; } return super.tick(); }
  cerrar(){ this.el.pause(); }
  dibujar(x, w, h){
    this.btns = [];
    const c = this.lista[this.i];
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = PAL.tinta; x.font = `800 50px ${LETRA}`; x.fillText(c.titulo, 32, 84);
    x.font = `500 30px ${LETRA}`; x.fillStyle = PAL.tenue; x.fillText(c.autor + ' · ' + c.licencia, 32, 128);
    const n = 24, bw = (w - 64) / n;
    for(let k = 0; k < n; k++){ const v = this.el.paused ? .06 : Math.max(.05, (this.barras[k + 2] || 0) / 255); const bh = v * 200;
      redondo(x, 32 + k * bw + 3, 360 - bh, bw - 6, bh, 6); x.fillStyle = k % 3 ? 'rgba(247,240,228,.75)' : PAL.naranja; x.fill(); }
    const p = this.el.duration ? this.el.currentTime / this.el.duration : 0;
    redondo(x, 32, 390, w - 64, 10, 5); x.fillStyle = 'rgba(247,240,228,.15)'; x.fill(); redondo(x, 32, 390, (w - 64) * p, 10, 5); x.fillStyle = PAL.naranja; x.fill();
    const bw2 = (w - 32 * 4) / 3;
    this.b(x, 32, h - 104, bw2, 80, () => { this.conectar(); this.ir(-1); }, { ico: 'skip-back' });
    this.b(x, 64 + bw2, h - 104, bw2, 80, () => this.play(), { ico: this.el.paused ? 'play' : 'pause', activo: true });
    this.b(x, 96 + bw2 * 2, h - 104, bw2, 80, () => { this.conectar(); this.ir(1); }, { ico: 'skip-forward' });
  }
}

/* ═══ VIDEO: uno de los nuestros, dibujado en la ventana mientras corre ═══ */
class Video extends App {
  constructor(base){ super(); const v = this.v = document.createElement('video'); v.src = base + 'video/nueva-imagen.mp4'; v.playsInline = true; v.loop = true; v.preload = 'metadata'; v.muted = false;
    v.onloadeddata = v.onplay = v.onpause = () => this.sucio = true; this.ult = 0; }
  tick(){ const a = performance.now(); if(!this.v.paused && a - this.ult > 33){ this.ult = a; this.sucio = true; } return super.tick(); }
  cerrar(){ this.v.pause(); }
  dibujar(x, w, h){
    this.btns = [];
    const aw = w - 48, ah = h - 150;
    redondo(x, 24, 24, aw, ah, 18); x.fillStyle = '#000'; x.fill();
    if(this.v.readyState >= 2){ const s = Math.min(aw / this.v.videoWidth, ah / this.v.videoHeight), iw = this.v.videoWidth * s, ih = this.v.videoHeight * s;
      x.drawImage(this.v, 24 + (aw - iw) / 2, 24 + (ah - ih) / 2, iw, ih); }
    const p = this.v.duration ? this.v.currentTime / this.v.duration : 0;
    redondo(x, 140, h - 70, w - 172, 10, 5); x.fillStyle = 'rgba(247,240,228,.15)'; x.fill(); redondo(x, 140, h - 70, (w - 172) * p, 10, 5); x.fillStyle = PAL.naranja; x.fill();
    this.b(x, 32, h - 106, 88, 76, () => { this.v.paused ? this.v.play().catch(() => {}) : this.v.pause(); }, { ico: this.v.paused ? 'play' : 'pause', activo: true });
  }
}

/* ═══ RITMO (la sorpresa): seis pads que suenan, hechos con el sintetizador del navegador ═══ */
class Ritmo extends App {
  constructor(audio){ super(); this.audio = audio; this.luz = new Array(6).fill(0); this.ult = 0; }
  sonar(k){
    const ac = this.audio(); if(!ac) return; const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    const ruido = (dur) => { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; return s; };
    if(k === 0){ const o = ac.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g); o.start(t); o.stop(t + .4); }
    else if(k === 1 || k === 3){ const s = ruido(.3), f = ac.createBiquadFilter(); f.type = k === 1 ? 'bandpass' : 'highpass'; f.frequency.value = k === 1 ? 1800 : 900; g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 1 ? .2 : .14)); s.connect(f); f.connect(g); s.start(t); }
    else if(k === 2){ const s = ruido(.1), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(.45, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); s.connect(f); f.connect(g); s.start(t); }
    else { const o = ac.createOscillator(); o.type = k === 4 ? 'triangle' : 'sine'; const fr = k === 4 ? 220 : 880; o.frequency.setValueAtTime(fr, t); if(k === 4) o.frequency.exponentialRampToValueAtTime(110, t + .3); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 4 ? .35 : .8)); o.connect(g); o.start(t); o.stop(t + .9); }
    this.luz[k] = performance.now();
  }
  tick(){ const a = performance.now(); if(this.luz.some(l => a - l < 300) && a - this.ult > 30){ this.ult = a; this.sucio = true; } return super.tick(); }
  dibujar(x, w, h){
    this.btns = [];
    const nombres = ['Bombo', 'Tarola', 'Plato', 'Palmas', 'Tom', 'Campana'], cw = (w - 32 * 4) / 3, ch = (h - 32 * 3) / 2, a = performance.now();
    nombres.forEach((n, k) => { const X = 32 + (k % 3) * (cw + 32), Y = 32 + Math.floor(k / 3) * (ch + 32), l = Math.max(0, 1 - (a - this.luz[k]) / 300);
      this.btns.push({ X, Y, W: cw, H: ch, fn: () => this.sonar(k) });
      boton(x, X, Y, cw, ch, { texto: n, activo: l > 0 || k === 0, hundido: l > .6 });
      if(l > 0){ redondo(x, X - 6 * l, Y - 6 * l, cw + 12 * l, ch + 12 * l, ch * .3); x.strokeStyle = `rgba(240,122,46,${l})`; x.lineWidth = 6; x.stroke(); } });
  }
}

/* ═══ VISOR: los ajustes de los lentes, para cambiarlos con el visor puesto ═══ */
class Visor extends App {
  constructor(ajustes){ super(); this.aj = ajustes; }
  dibujar(x, w, h){
    this.btns = [];
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = PAL.tinta; x.font = `700 36px ${LETRA}`;
    x.fillText('Separación', 32, 76); x.font = `800 60px ${LETRA}`; x.textAlign = 'center'; x.fillText(String(this.aj.sep()), w / 2, 180);
    this.b(x, 32, 120, 140, 80, () => this.aj.sep(-4), { ico: 'minus' });
    this.b(x, w - 172, 120, 140, 80, () => this.aj.sep(4), { ico: 'plus', activo: true });
    x.textAlign = 'left'; x.font = `700 36px ${LETRA}`; x.fillText('Tamaño de lo que ves', 32, 280);
    x.font = `800 60px ${LETRA}`; x.textAlign = 'center'; x.fillText(this.aj.zoom().toFixed(2) + '×', w / 2, 384);
    this.b(x, 32, 324, 140, 80, () => this.aj.zoom(-.05), { ico: 'minus' });
    this.b(x, w - 172, 324, 140, 80, () => this.aj.zoom(.05), { ico: 'plus', activo: true });
    this.b(x, 32, h - 104, w - 64, 80, () => this.aj.recentrar(), { ico: 'house', texto: 'Recentrar todo' });
  }
}

export async function prepararApps({ base = './', audio = () => null, ajustes } = {}){
  const [luc, gal, mus] = await Promise.all(['iconos/lucide.json', 'galeria/lista.json', 'musica/lista.json'].map(f => fetch(base + f).then(r => r.json())));
  LUCIDE = luc; await cargarIconos([PAL.tinta, PAL.naranja, PAL.tenue]);
  return {
    icono,
    lista: [
      { id: 'web', titulo: 'Web', icono: 'globe', w: 1024, h: 760, crear: () => new Web() },
      { id: 'notas', titulo: 'Notas', icono: 'sticky-note', w: 820, h: 760, crear: () => new Notas() },
      { id: 'reloj', titulo: 'Reloj', icono: 'clock', w: 640, h: 820, crear: () => new Reloj() },
      { id: 'galeria', titulo: 'Galería', icono: 'image', w: 1024, h: 820, crear: () => new Galeria(gal, base) },
      { id: 'musica', titulo: 'Música', icono: 'music', w: 820, h: 560, crear: () => new Musica(mus, base, audio) },
      { id: 'video', titulo: 'Video', icono: 'clapperboard', w: 620, h: 980, crear: () => new Video(base) },
      { id: 'ritmo', titulo: 'Ritmo', icono: 'drum', w: 900, h: 620, crear: () => new Ritmo(audio) },
      { id: 'visor', titulo: 'Visor', icono: 'glasses', w: 640, h: 560, crear: () => new Visor(ajustes) },
    ],
  };
}
