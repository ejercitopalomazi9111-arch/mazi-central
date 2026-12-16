/* LO QUE SE VE: el «live» (tu cámara en una esquina con EN VIVO, espectadores y el chat que nunca para), el escáner
   que te sigue la cara antes de cada clip, los clips que se asoman desde una orilla, y los gags: una mano que te
   hace «pat pat» y un bate que hace «bonk». Nada se puede tocar en el escritorio: los clics pasan de largo.
   Si «Guardar» está prendido, cada clip mostrado se graba (video + audio) y se guardan los últimos 15. */
import { pintarClip } from './editor.js';
import { comentario, usuario, colorUsuario, azar, uno, gag } from './memes.js';

const ARTE = new URL('../arte/', import.meta.url).href;
const ESTILO = `
.p-carta{position:fixed;z-index:5;pointer-events:none;will-change:transform;filter:drop-shadow(0 14px 30px rgba(0,0,0,.45))}
.p-marco{background:#fff;padding:7px;border-radius:18px;transform-origin:50% 50%}
.p-marco canvas{display:block;border-radius:12px;width:100%;height:auto}
.p-vivo{position:fixed;left:18px;bottom:18px;z-index:4;pointer-events:none;display:flex;align-items:flex-end;gap:12px;font-family:"Segoe UI",Arial,sans-serif}
.p-cam{position:relative;width:240px;border-radius:16px;overflow:hidden;background:#000;box-shadow:0 10px 28px rgba(0,0,0,.5);border:3px solid #fff}
.p-cam canvas{display:block;width:100%;height:auto}
.p-badge{position:absolute;left:8px;top:8px;display:flex;gap:6px;font:800 12px "Segoe UI",Arial,sans-serif}
.p-badge span{padding:3px 7px;border-radius:6px;color:#fff;background:rgba(0,0,0,.6)}
.p-badge .rojo{background:#e8112d}
.p-sub{position:absolute;left:6px;right:6px;bottom:6px;font:700 14px/1.25 "Segoe UI",Arial,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 3px #000,0 0 2px #000}
.p-sub:empty{display:none}
.p-sub span{background:rgba(0,0,0,.62);padding:2px 6px;border-radius:5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.p-chat{width:290px;display:flex;flex-direction:column;gap:5px;max-height:300px;overflow:hidden;justify-content:flex-end}
.p-msg{font:700 14px/1.25 "Segoe UI","Yu Gothic UI","Malgun Gothic",Arial,sans-serif;color:#fff;background:rgba(14,10,22,.78);padding:6px 10px;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.p-msg b{margin-right:6px}
.p-msg i{display:block;font:italic 600 11.5px "Segoe UI",Arial,sans-serif;color:#cfc6ea;margin-top:1px}
.p-gag{position:fixed;z-index:7;pointer-events:none;will-change:transform}
.p-gagtxt{position:fixed;z-index:8;pointer-events:none;font:900 34px Impact,"Arial Black",sans-serif;color:#fff;-webkit-text-stroke:2px #000;paint-order:stroke;text-shadow:0 3px 0 #000;text-align:center}
.p-gagtxt i{display:block;font:italic 700 14px "Segoe UI",Arial,sans-serif;-webkit-text-stroke:0;text-shadow:0 1px 3px #000;color:#eee}
`;

export class Escena {
  constructor(raiz = document.body) {
    this.raiz = raiz; this.ocupado = false; this.volumen = .7; this.chat = true; this.guardar = true; this.vivo = true; this.audio = null;
    const st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st);
    this.manos = ['mano-a.png', 'mano-b.png'].map((f) => Object.assign(new Image(), { src: ARTE + f }));
    this.bate = Object.assign(new Image(), { src: ARTE + 'bate.png' });
  }
  ctx() { if (!this.audio) this.audio = new AudioContext(); return this.audio; }

  /* ── EL LIVE: tu cámara, EN VIVO, espectadores y el chat ── */
  montarVivo(video, vigia) {
    if (this.panel) return;
    const p = document.createElement('div'); p.className = 'p-vivo';
    p.innerHTML = '<div class="p-cam"><canvas width="480" height="270"></canvas><div class="p-badge"><span class="rojo">EN VIVO</span><span class="ver">0</span></div><div class="p-sub"></div></div><div class="p-chat"></div>';
    this.raiz.appendChild(p); this.panel = p; this.chatCaja = p.querySelector('.p-chat');
    const cv = p.querySelector('canvas'), g = cv.getContext('2d'), ver = p.querySelector('.ver');
    let gente = 300 + Math.floor(azar() * 900), sig = 0;
    this.escaneo = null;
    const cuadro = (ms) => {
      if (video && video.readyState >= 2) {
        g.save(); g.translate(480, 0); g.scale(-1, 1);
        const vw = video.videoWidth, vh = video.videoHeight, r = 16 / 9; let sw = vw, sh = vw / r; if (sh > vh) { sh = vh; sw = vh * r; }
        g.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, 480, 270); g.restore();
        this.pintarEscaneo(g, vigia, ms / 1000);
      } else { g.fillStyle = '#111'; g.fillRect(0, 0, 480, 270); }
      if (ms > sig) { gente = Math.max(40, Math.round(gente * (1 + (azar() - .47) * .04))); ver.textContent = gente >= 1000 ? (gente / 1000).toFixed(1) + 'K viendo' : gente + ' viendo'; sig = ms + 2500; }
      this.rafVivo = requestAnimationFrame(cuadro);
    };
    this.rafVivo = requestAnimationFrame(cuadro);
    this.ponerVivo(this.vivo);
  }
  /** El subtítulo en vivo bajo la cámara (lo que vas diciendo). */
  subtitulo(txt) { const e = this.panel?.querySelector('.p-sub'); if (!e) return; const t = txt ? txt.slice(-90) : '';
    if (e.dataset.t === t) return; e.dataset.t = t; e.replaceChildren(); if (t) { const sp = document.createElement('span'); sp.textContent = t; e.appendChild(sp); } }
  ponerVivo(si) { this.vivo = si; if (this.panel) this.panel.style.display = si ? '' : 'none'; }
  quitarVivo() { cancelAnimationFrame(this.rafVivo); this.panel?.remove(); this.panel = null; }

  /** El escáner: esquinas alrededor de tu cara que la siguen, y una línea que sube y baja dos veces (≈1.6 s). */
  escanear() { this.escaneo = { desde: performance.now() / 1000 }; return new Promise((r) => setTimeout(r, 1700)); }
  pintarEscaneo(g, vigia, t) {
    const e = this.escaneo; if (!e) return; const k = t - e.desde; if (k > 1.7) { this.escaneo = null; return; }
    const c = vigia?.estado?.caja || { x: .35, y: .2, w: .3, h: .55 };
    const x = c.x * 480 - 14, y = c.y * 270 - 18, w = c.w * 480 + 28, h = c.h * 270 + 30, l = Math.min(w, h) * .25;
    g.save(); g.strokeStyle = '#39ff88'; g.lineWidth = 3; g.shadowColor = '#39ff88'; g.shadowBlur = 10;
    for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.beginPath(); g.moveTo(px, py + dy * l); g.lineTo(px, py); g.lineTo(px + dx * l, py); g.stroke(); }
    const ida = (k / .8) % 2, yy = y + h * (ida < 1 ? ida : 2 - ida);
    const gr = g.createLinearGradient(0, yy - 16, 0, yy + 2); gr.addColorStop(0, 'rgba(57,255,136,0)'); gr.addColorStop(1, 'rgba(57,255,136,.55)');
    g.fillStyle = gr; g.fillRect(x, yy - 16, w, 18); g.fillStyle = '#39ff88'; g.fillRect(x, yy, w, 2);
    g.font = '700 13px Consolas, monospace'; g.fillText(k < 1.6 ? 'ANALIZANDO' + '.'.repeat(1 + Math.floor(k * 4) % 3) : 'LISTO', x, Math.max(14, y - 6));
    g.restore();
  }

  /* ── EL CHAT: siempre corriendo, con su inglés abajo ── */
  comentar(m) {
    if (!m) return; if (typeof m === 'string') m = { texto: m, ingles: '' };
    const d = document.createElement('div'); d.className = 'p-msg';
    const n = document.createElement('b'); n.textContent = usuario(); n.style.color = colorUsuario(); d.append(n, document.createTextNode(m.texto));
    if (m.ingles) { const i = document.createElement('i'); i.textContent = m.ingles; d.appendChild(i); }
    if (this.chatCaja && this.vivo) {
      this.chatCaja.appendChild(d); while (this.chatCaja.children.length > 7) this.chatCaja.firstChild.remove();
      d.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    } else {
      d.style.cssText = `position:fixed;z-index:6;pointer-events:none;max-width:300px;right:${20 + azar() * 30}px;bottom:${120 + azar() * 140}px`;
      this.raiz.appendChild(d);
      d.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .82 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: 3600 }).finished.then(() => d.remove());
    }
  }

  /* ── LOS GAGS ── */
  objetivo() {
    /* a qué le pegan o acarician: a tu cámara del live, al clip que está saliendo, o a un lugar del escritorio */
    const cand = [this.panel?.querySelector('.p-cam'), document.querySelector('.p-carta .p-marco')].filter((x) => x?.isConnected);
    if (cand.length && azar() < .8) { const r = uno(cand).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .35, el: uno(cand) }; }
    return { x: 200 + azar() * (innerWidth - 400), y: 160 + azar() * (innerHeight - 360), el: null };
  }
  sonido(tipo) {
    const ac = this.ctx(), t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    const o = ac.createOscillator();
    if (tipo === 'bonk') { o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(170, t + .12); g.gain.setValueAtTime(.9 * this.volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); }
    else { o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(90, t + .07); g.gain.setValueAtTime(.35 * this.volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); }
    o.connect(g); o.start(t); o.stop(t + .4);
  }
  letreroGag(m, x, y) {
    const d = document.createElement('div'); d.className = 'p-gagtxt'; d.textContent = m.texto;
    if (m.ingles) { const i = document.createElement('i'); i.textContent = m.ingles; d.appendChild(i); }
    d.style.left = Math.min(innerWidth - 330, Math.max(10, x - 160)) + 'px'; d.style.top = Math.max(10, y - 110) + 'px'; d.style.width = '320px'; this.raiz.appendChild(d);
    d.animate([{ opacity: 0, transform: 'scale(.4) rotate(-8deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(3deg)', offset: .15 }, { opacity: 1, transform: 'scale(1) rotate(0)', offset: .3 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 1900 }).finished.then(() => d.remove());
  }
  async pat() {
    const o = this.objetivo(); const im = document.createElement('img'); im.className = 'p-gag'; im.src = this.manos[0].src;
    const w = 130; im.style.width = w + 'px'; im.style.left = (o.x - w / 2) + 'px'; im.style.top = (o.y - w * 1.45) + 'px'; this.raiz.appendChild(im);
    await im.animate([{ transform: 'translateY(-420px)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'forwards' }).finished;
    this.letreroGag(gag('pat'), o.x, o.y - w * 1.45 - 20);
    for (let i = 0; i < 4; i++) {
      im.src = this.manos[1].src; this.sonido('pat'); if (o.el) o.el.animate([{ transform: 'scaleY(.94)' }, { transform: 'none' }], { duration: 180 });
      await im.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(16px) scaleY(.92)' }, { transform: 'translateY(0)' }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' }).finished;
      im.src = this.manos[0].src;
    }
    await im.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-460px)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' }).finished; im.remove();
  }
  async bonk() {
    const o = this.objetivo(); const im = document.createElement('img'); im.className = 'p-gag'; im.src = this.bate.src;
    const w = 190, izq = o.x > innerWidth / 2; im.style.width = w + 'px';
    /* el bate gira desde su mango (abajo a la derecha del dibujo) y pega con la punta */
    im.style.left = (o.x - w * .25 + (izq ? 0 : 0)) + 'px'; im.style.top = (o.y - w * .78) + 'px'; im.style.transformOrigin = '85% 90%';
    if (!izq) im.style.scale = '-1 1';
    this.raiz.appendChild(im);
    await im.animate([{ transform: 'translate(160px,-120px) rotate(70deg)', opacity: 0 }, { transform: 'translate(40px,-40px) rotate(45deg)', opacity: 1, offset: .5 }, { transform: 'translate(0,0) rotate(-12deg)' }], { duration: 380, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }).finished;
    this.sonido('bonk'); this.letreroGag(gag('bonk'), o.x, o.y);
    if (o.el) o.el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-8px,6px) rotate(-2deg) scaleY(.9)' }, { transform: 'translate(6px,-3px)' }, { transform: 'none' }], { duration: 320 });
    await im.animate([{ transform: 'rotate(-12deg)' }, { transform: 'rotate(4deg)' }, { transform: 'translate(120px,-160px) rotate(80deg)', opacity: 0 }], { duration: 700, delay: 250, easing: 'ease-in', fill: 'forwards' }).finished; im.remove();
  }

  /* ── LOS CLIPS: se asoman desde una orilla ── */
  async mostrar(clip) {
    if (this.ocupado || !clip) return false; this.ocupado = true;
    try {
      const W = clip.ancho, H = clip.alto, vw = innerWidth, vh = innerHeight;
      /* el tamaño de la carta según el formato: horizontal ancho, vertical alto (que quepa en la pantalla) */
      let ancho = W > H ? Math.round(Math.min(560, Math.max(320, vw * .36))) : Math.round(Math.min(W === H ? 380 : 300, (vh - 140) * W / H));
      const alto = Math.round(ancho * H / W) + 14;
      const carta = document.createElement('div'); carta.className = 'p-carta';
      const marco = document.createElement('div'); marco.className = 'p-marco'; marco.style.width = ancho + 'px';
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; marco.appendChild(cv); carta.appendChild(marco); this.raiz.appendChild(carta);
      const g = cv.getContext('2d');
      const lado = uno(['abajo', 'derecha', 'derecha', 'arriba']), gira = (azar() * 2 - 1) * 5; let desde, hasta;
      if (lado === 'abajo') { carta.style.left = Math.max(300, vw * .55 - ancho / 2 + (azar() - .5) * 200) + 'px'; carta.style.top = (vh - alto - 24) + 'px'; desde = `translate(0, ${alto + 60}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .5}deg)`; }
      else if (lado === 'arriba') { carta.style.left = (vw - ancho - 28) + 'px'; carta.style.top = '64px'; desde = `translate(0, ${-alto - 60}px) rotate(${-gira}deg)`; hasta = `translate(0,0) rotate(${-gira * .4}deg)`; }
      else { carta.style.top = Math.max(16, Math.min(vh - alto - 20, 60 + azar() * Math.max(10, vh - alto - 380))) + 'px'; carta.style.left = (vw - ancho - 22) + 'px'; desde = `translate(${ancho + 60}px, 0) rotate(12deg)`; hasta = 'translate(0,0) rotate(-3deg)'; }
      carta.style.transform = desde; pintarClip(g, clip, 0);
      await carta.animate([{ transform: desde }, { transform: hasta }], { duration: 650, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }).finished;
      const ac = this.ctx(); if (ac.state === 'suspended') await ac.resume().catch(() => {});
      const fuente = ac.createBufferSource(); fuente.buffer = clip.audio; const vol = ac.createGain(); vol.gain.value = this.volumen; fuente.connect(vol).connect(ac.destination);
      let grab = null; const partes = [];
      if (this.guardar && window.MediaRecorder) {
        try { const dest = ac.createMediaStreamDestination(); vol.connect(dest);
          const st = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
          grab = new MediaRecorder(st, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : 'video/webm', videoBitsPerSecond: 2_000_000 });
          grab.ondataavailable = (e) => e.data.size && partes.push(e.data); grab.start(); } catch { grab = null; }
      }
      const t0 = ac.currentTime + .05; fuente.start(t0);
      /* el chat reacciona al clip (lo que escribió la IA, si hay) */
      const lista = clip.comentarios || Array.from({ length: 5 }, () => comentario(clip.ev.tipo));
      lista.forEach((m, i) => setTimeout(() => this.comentar(m), 400 + i * (clip.duracion * 900 / lista.length)));
      await new Promise((listo) => {
        const cuadro = () => {
          const t = ac.currentTime - t0; if (t >= clip.duracion) return listo();
          if (t >= 0) { pintarClip(g, clip, t); let d = 9; for (const b of clip.plan.beats) { const x = t - b; if (x >= 0 && x < d) d = x; } marco.style.transform = `scale(${(1 + .035 * Math.exp(-d * 10)).toFixed(4)})`; }
          requestAnimationFrame(cuadro);
        };
        requestAnimationFrame(cuadro);
      });
      if (grab) await new Promise((r) => { grab.onstop = r; grab.stop(); });
      await carta.animate([{ transform: hasta }, { transform: desde }], { duration: 480, easing: 'cubic-bezier(.55,0,.8,.2)', fill: 'forwards' }).finished;
      carta.remove();
      if (partes.length) guardarClip(new Blob(partes, { type: 'video/webm' }), clip).catch(() => {});
      return true;
    } finally { clip.soltar(); this.ocupado = false; }
  }
}

/* ── los clips guardados (IndexedDB, los últimos 15) ── */
function db() { return new Promise((r, x) => { const q = indexedDB.open('porra', 1); q.onupgradeneeded = () => q.result.createObjectStore('clips', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => x(q.error); }); }
export async function guardarClip(blob, clip) {
  const d = await db(); const id = Date.now();
  await new Promise((r) => { const tx = d.transaction('clips', 'readwrite'); tx.objectStore('clips').put({ id, blob, titulo: clip.titulo?.texto || '', tipo: clip.plantilla }); tx.oncomplete = r; });
  const todos = await listarClips(); for (const c of todos.slice(15)) await borrarClip(c.id);
}
export async function listarClips() { const d = await db(); return new Promise((r) => { const q = d.transaction('clips').objectStore('clips').getAll(); q.onsuccess = () => r(q.result.sort((a, b) => b.id - a.id)); }); }
export async function borrarClip(id) { const d = await db(); return new Promise((r) => { const tx = d.transaction('clips', 'readwrite'); tx.objectStore('clips').delete(id); tx.oncomplete = r; }); }
