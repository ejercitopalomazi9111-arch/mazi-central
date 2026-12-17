/* LO QUE SE VE: el «live» (tu cámara en una esquina con EN VIVO, espectadores y el chat que nunca para), el escáner
   que te sigue la cara antes de cada clip, los clips que se asoman desde una orilla, y los gags: una mano que te
   hace «pat pat» y un bate que hace «bonk». Nada se puede tocar en el escritorio: los clics pasan de largo.
   Si «Guardar» está prendido, cada clip mostrado se graba (video + audio) y se guardan los últimos 15. */
import { pintarClip } from './editor.js';
import { comentario, usuario, colorUsuario, azar, uno, gag } from './memes.js';
import { FondoVivo } from './fondo.js';
import { nuevoAccesorio, pintarAccesorio } from './cara.js';

const ARTE = new URL('../arte/', import.meta.url).href;
const ESTILO = `
.p-carta{position:fixed;z-index:5;pointer-events:none;will-change:transform;filter:drop-shadow(0 14px 30px rgba(0,0,0,.45))}
.p-marco{background:#fff;padding:7px;border-radius:18px;transform-origin:50% 50%}
.p-marco canvas{display:block;border-radius:12px;width:100%;height:auto}
.p-vivo{position:fixed;left:18px;bottom:84px;z-index:4;pointer-events:none;display:flex;align-items:flex-end;gap:12px;font-family:"Segoe UI",Arial,sans-serif}
.p-cam{position:relative;width:240px;border-radius:16px;overflow:hidden;background:#000;box-shadow:0 10px 28px rgba(0,0,0,.5);border:3px solid #fff}
.p-cam canvas{display:block;width:100%;height:auto}
.p-badge{position:absolute;left:8px;top:8px;display:flex;gap:6px;font:800 12px "Segoe UI",Arial,sans-serif}
.p-badge span{padding:3px 7px;border-radius:6px;color:#fff;background:rgba(0,0,0,.6)}
.p-badge .rojo{background:#e8112d}
.p-sub{position:absolute;left:6px;right:6px;bottom:6px;max-height:46%;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;font:700 14px/1.25 "Segoe UI",Arial,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 3px #000,0 0 2px #000}
.p-sub:empty{display:none}
.p-subs{position:fixed;left:0;right:0;bottom:14px;z-index:9;pointer-events:none;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;padding:0 4vw;
  font:700 clamp(16px,2.1vw,26px)/1.3 "Segoe UI",Arial,sans-serif;color:#fff;text-shadow:0 2px 4px #000,0 0 3px #000,0 0 1px #000}
.p-subs.vacia{display:none}
.p-subs.solo{grid-template-columns:minmax(0,1fr);padding:0 12vw} .p-subs.solo .en{display:none}
.p-subs>div{text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;align-self:end}
.p-subs .en{color:#fff6c9}
.p-subs .prov{color:#d8d2e6;font-style:italic}
.p-sub .prov{color:#d8d2e6;font-style:italic;background:rgba(0,0,0,.45)}
.p-sub span{background:rgba(0,0,0,.62);padding:2px 6px;border-radius:5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.p-col{display:flex;flex-direction:column;gap:6px;justify-content:flex-end}
.p-chat{width:290px;display:flex;flex-direction:column;gap:5px;max-height:300px;overflow:hidden;justify-content:flex-end}
/* LAS BURBUJAS (Carlos, 17 dic: «dales otro estilo más tipo Mazi, igual a mi cámara»): el mismo canto blanco de la cámara,
   cara con luz arriba, canto oscuro abajo como los botones de la casa, y entran con un rebote corto */
.p-msg{font:700 14px/1.28 "Segoe UI","Yu Gothic UI","Malgun Gothic",Arial,sans-serif;color:#fff;overflow-wrap:anywhere;padding:6px 11px 7px;border-radius:14px;border:2px solid #fff;
  background:linear-gradient(180deg,rgba(52,42,70,.96),rgba(22,17,32,.96));box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 4px 0 rgba(0,0,0,.55),0 10px 22px rgba(0,0,0,.35);transform-origin:0 100%}
.p-msg .red{display:inline-grid;place-items:center;width:19px;height:19px;border-radius:50%;margin-right:6px;vertical-align:-4px;box-shadow:0 2px 0 rgba(0,0,0,.45)}
.p-msg .red img{width:11px;height:11px;display:block}
.p-msg .red.porra{background:#2a2333} .p-msg .red.porra img{width:15px;height:15px}
.p-msg b{margin-right:6px}
.p-msg .ins{display:inline-block;font:800 9.5px "Segoe UI",Arial,sans-serif;padding:1px 5px;border-radius:4px;margin-right:5px;background:#6b46ff;color:#fff;vertical-align:1px}
.p-msg.mod{border-color:#3ddc84;background:linear-gradient(180deg,rgba(24,70,50,.96),rgba(10,36,26,.96))} .p-msg.mod .ins{background:#1fa855} .p-msg.sis{border-color:#ffd23f;background:linear-gradient(180deg,rgba(84,52,150,.96),rgba(46,24,100,.96));color:#f4edff}
.p-msg.real{border-color:#ffd23f}
.p-msg.borrado{color:#8c84a3;font-style:italic} .p-msg.borrado i{display:none}
.p-encuesta{width:290px;background:rgba(14,10,22,.9);border-radius:12px;padding:10px 12px;color:#fff;font:700 13px "Segoe UI",Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.4)}
.p-encuesta .q{font-size:14px;margin:2px 0 8px} .p-encuesta .t{font-size:11px;color:#c9b8ff;display:flex;justify-content:space-between}
.p-encuesta .op{position:relative;margin-top:5px;padding:5px 8px;border-radius:7px;background:rgba(255,255,255,.08);overflow:hidden}
.p-encuesta .op span{position:relative} .p-encuesta .op u{position:absolute;left:0;top:0;bottom:0;background:#7c4dff;opacity:.55;text-decoration:none;transition:width .6s ease-out}
.p-msg img.stk{display:block;width:56px;height:56px;margin-top:3px}
.p-alerta{position:fixed;left:50%;top:70px;z-index:9;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:14px 22px;border-radius:18px;background:linear-gradient(135deg,#5b21b6,#db2777);color:#fff;box-shadow:0 18px 40px rgba(0,0,0,.45);font:800 22px "Segoe UI",Arial,sans-serif;max-width:min(92vw,620px);pointer-events:none}
.p-alerta.chico{font-size:17px;padding:10px 16px;background:linear-gradient(135deg,#0f766e,#2563eb)} .p-alerta img{width:58px;height:58px} .p-alerta small{display:block;font-weight:700;font-size:.72em;opacity:.95} .p-alerta i{display:block;font:italic 600 13px "Segoe UI",Arial,sans-serif;opacity:.8}
.p-meme{position:fixed;z-index:8;max-width:min(34vw,420px);max-height:46vh;border:6px solid #fff;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.5);pointer-events:none;background:#111}
.p-muro{position:fixed;z-index:8;width:54px;height:54px;pointer-events:none}
.p-creditos{position:fixed;inset:0;z-index:12;background:rgba(5,3,12,.86);color:#fff;overflow:hidden;pointer-events:none;font:700 22px "Segoe UI",Arial,sans-serif;text-align:center}
.p-creditos .rollo{position:absolute;left:0;right:0;top:100%} .p-creditos h3{font-size:30px;color:#c4a5ff;margin:44px 0 10px} .p-creditos p{margin:6px 0}
.p-apuntador{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:7;width:min(760px,calc(100vw - 32px));padding:10px 16px;border-radius:14px;background:rgba(8,6,14,.82);color:#fff;font:700 24px/1.3 "Segoe UI",Arial,sans-serif;text-align:center;pointer-events:none}
.p-apuntador .dicho{opacity:.38} .p-apuntador .toca{color:#ffd23f;text-decoration:underline 3px} .p-apuntador .va{font-size:16px;opacity:.6;margin-top:4px}
.p-tren{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9;width:min(520px,calc(100vw - 24px));padding:8px 12px;border-radius:12px;background:linear-gradient(90deg,#7c3aed,#db2777);color:#fff;font:800 14px "Segoe UI",Arial,sans-serif;box-shadow:0 10px 26px rgba(0,0,0,.4);pointer-events:none}
.p-tren .b{height:9px;border-radius:5px;background:rgba(255,255,255,.25);margin-top:5px;overflow:hidden} .p-tren .b u{display:block;height:100%;background:#ffe14d;transition:width .4s;text-decoration:none}
.p-brb{position:fixed;inset:0;z-index:11;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(circle at 50% 40%,#2a1b4a,#0b0814);color:#fff;text-align:center;padding:20px;pointer-events:none}
.p-brb h2{font:900 clamp(34px,7vw,72px) "Arial Black",Impact,sans-serif;margin:0;letter-spacing:-.02em} .p-brb p{font:700 clamp(15px,2.4vw,22px) "Segoe UI",Arial,sans-serif;margin:0;opacity:.9} .p-brb .r{font:800 clamp(28px,5vw,48px) Consolas,monospace;color:#ffe14d}
.p-brb img{max-width:min(78vw,520px);max-height:46vh;border:6px solid #fff;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.5);object-fit:contain;background:#111}
.p-quien{position:absolute;left:16px;top:-11px;box-shadow:0 3px 8px rgba(0,0,0,.35);padding:3px 8px;border-radius:6px;background:rgba(0,0,0,.7);color:#fff;font:700 11px "Segoe UI",Arial,sans-serif;z-index:2}
.p-msg i{display:block;font:italic 600 11.5px "Segoe UI",Arial,sans-serif;color:#cfc6ea;margin-top:1px}
.p-vivo.completa{left:0;bottom:0;right:0;top:0;align-items:flex-end;padding:12px 12px 84px}
.p-vivo.completa .p-cam{position:fixed;inset:0;width:auto;border:0;border-radius:0;box-shadow:none;z-index:-1}
.p-vivo.completa .p-cam canvas{width:100%;height:100%}
.p-vivo.completa .p-badge{left:12px;top:12px}
.p-vivo.completa .p-sub{position:fixed;top:auto;bottom:22vh;left:8%;right:8%;max-height:24vh;font-size:22px}
@media (max-width:640px){.p-vivo:not(.completa){flex-direction:column;align-items:flex-start}.p-chat,.p-encuesta{width:min(230px,calc(100vw - 36px))}.p-chat{max-height:30vh;gap:3px}.p-msg{font-size:11.5px;padding:4px 8px;border-radius:8px}.p-msg i{font-size:9.5px}.p-msg img.stk{width:38px;height:38px}.p-encuesta{font-size:11px;padding:7px 9px}}
.p-gag{position:fixed;z-index:7;pointer-events:none;will-change:transform}
.p-gagtxt{position:fixed;z-index:8;pointer-events:none;font:900 34px Impact,"Arial Black",sans-serif;color:#fff;-webkit-text-stroke:2px #000;paint-order:stroke;text-shadow:0 3px 0 #000;text-align:center}
.p-gagtxt i{display:block;font:italic 700 14px "Segoe UI",Arial,sans-serif;-webkit-text-stroke:0;text-shadow:0 1px 3px #000;color:#eee}
`;

export class Escena {
  constructor(raiz = document.body) {
    this.raiz = raiz; this.ocupado = false; this.volumen = .7; this.chat = true; this.guardar = true; this.vivo = true; this.audio = null;
    const st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st);
    new Image().src = ARTE + 'mano.svg';
    this.bate = Object.assign(new Image(), { src: ARTE + 'bate.png' });
  }
  ctx() { if (!this.audio) this.audio = new AudioContext(); return this.audio; }
  /** A dónde va el sonido: a las bocinas, o (Porra en el teléfono mandando a la compu, salida.js) a la transmisión. */
  destino() { return this.salidaAudio || this.ctx().destination; }

  /* ── EL LIVE: tu cámara, EN VIVO, espectadores y el chat ── */
  montarVivo(video, vigia, { completa = false } = {}) {
    /* la cámara se puede cambiar en caliente (la del teléfono): el lienzo lee siempre la de ahora */
    this.videoVivo = video;
    if (this.panel) return;
    const p = document.createElement('div'); p.className = 'p-vivo' + (completa ? ' completa' : '');
    p.innerHTML = '<div class="p-cam"><canvas></canvas><div class="p-badge"><span class="rojo">EN VIVO</span><span class="ver">0</span></div><div class="p-sub"></div></div><div class="p-col"><div class="p-encuesta" hidden></div><div class="p-chat"></div></div>';
    this.raiz.appendChild(p); this.panel = p; this.chatCaja = p.querySelector('.p-chat'); this.cvVivo = p.querySelector('canvas');
    const cv = p.querySelector('canvas'), g = cv.getContext('2d'), ver = p.querySelector('.ver');
    let gente = 300 + Math.floor(azar() * 900), sig = 0;
    this.escaneo = null;
    const cuadro = (ms) => {
      const video = this.videoVivo;
      /* el lienzo mide lo que se ve: chiquito en la esquina o toda la pantalla («Cámara completa»); con la cámara
         vertical (el teléfono parado), la esquina también va parada */
      const parada = video?.videoHeight > video?.videoWidth * 1.1;
      const cw = completa ? innerWidth : parada ? 270 : 480, ch = completa ? innerHeight : parada ? 480 : 270;
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      if (video && video.readyState >= 2) {
        const vw = video.videoWidth, vh = video.videoHeight, r = cw / ch; let sw = vw, sh = vw / r; if (sh > vh) { sh = vh; sw = vh * r; }
        const sx = (vw - sw) / 2, sy = (vh - sh) / 2;
        /* el reloj de verdad (no el del cuadro: en algunos navegadores empieza en otro lado) para que el efecto SIEMPRE se quite */
        const ya = performance.now() / 1000, fx = this.fx && ya < this.fx.hasta ? this.fx : null; if (this.fx && !fx) this.fx = null;
        if (this.cabeza && ya > this.cabeza) this.cabeza = 0;
        if (this.cabeza) { g.save(); g.translate(cw / 2, ch / 2); g.rotate(Math.PI); g.translate(-cw / 2, -ch / 2); }
        if (fx) this.fondoVivo.pintar(g, video, { vw, vh, sx, sy, sw, sh, cw, ch }, fx.tipo, ya);
        else { g.save(); if (this.espejo !== false) { g.translate(cw, 0); g.scale(-1, 1); } g.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch); g.restore(); }
        if (this.avisoCam) this.avisoCam = '';
        if (this.cabeza) g.restore();
        /* el marco con las manos y su filtro (marcos.js) */
        try { this.marcos?.pintar(g, { vw, vh, sx, sy, sw, sh, cw, ch }, this.espejo !== false, ya); } catch (e) { if (!this.errMarco) { this.errMarco = true; console.warn('Porra: el marco falló', e); } }
        this.pintarEscaneo(g, vigia, ms / 1000, { vw, vh, sx, sy, sw, sh, cw, ch });
        /* el gag de la cara (lentes, cuernos, láser, doge…) sobre tu cámara del live */
        const cg = this.caraGag, c = vigia?.estado?.caja;
        if (cg) { const k = (ms / 1000 - cg.desde) / cg.dur; if (k > 1) this.caraGag = null;
          else if (c) { const px = (v) => ((v * vw) - sx) / sw * cw, py = (v) => ((v * vh) - sy) / sh * ch;
            pintarAccesorio(g, cg.a, { x: px(c.x), y: py(c.y), w: px(c.x + c.w) - px(c.x), h: py(c.y + c.h) - py(c.y) }, k, ms / 1000, cw, ch); } }
      } else { g.fillStyle = '#111'; g.fillRect(0, 0, cw, ch); if (this.avisoCam) { g.fillStyle = '#d9d2e9'; g.font = '700 22px "Segoe UI",Arial,sans-serif'; g.textAlign = 'center'; g.fillText(this.avisoCam, cw / 2, ch / 2); g.textAlign = 'start'; } }
      if (ms > sig) { gente = this.gente || Math.max(40, Math.round(gente * (1 + (azar() - .47) * .04))); ver.textContent = gente >= 1000 ? (gente / 1000).toFixed(1) + 'K viendo' : gente + ' viendo'; sig = ms + 2500; }
      this.rafVivo = requestAnimationFrame(cuadro);
    };
    this.rafVivo = requestAnimationFrame(cuadro);
    this.ponerVivo(this.vivo);
  }
  ponerVivo(si) { this.vivo = si; if (this.panel) this.panel.style.display = si ? '' : 'none'; }
  quitarVivo() { cancelAnimationFrame(this.rafVivo); this.panel?.remove(); this.panel = null; }

  /** El escáner: esquinas alrededor de tu cara que la siguen, y una línea que sube y baja dos veces (≈1.6 s). */
  escanear() { this.escaneo = { desde: performance.now() / 1000 }; return new Promise((r) => setTimeout(r, 1700)); }
  pintarEscaneo(g, vigia, t, m) {
    const e = this.escaneo; if (!e) return; const k = t - e.desde; if (k > 1.7) { this.escaneo = null; return; }
    const c = vigia?.estado?.caja || { x: .35, y: .2, w: .3, h: .55 };
    /* la caja viene en la imagen completa de la cámara; se pasa al recorte que se ve */
    const px = (v) => ((v * m.vw) - m.sx) / m.sw * m.cw, py = (v) => ((v * m.vh) - m.sy) / m.sh * m.ch;
    const esc = m.cw / 480, x = px(c.x) - 14 * esc, y = py(c.y) - 18 * esc, w = px(c.x + c.w) - px(c.x) + 28 * esc, h = py(c.y + c.h) - py(c.y) + 30 * esc, l = Math.min(w, h) * .25;
    g.save(); g.strokeStyle = '#39ff88'; g.lineWidth = 3 * Math.max(1, esc * .7); g.shadowColor = '#39ff88'; g.shadowBlur = 10;
    for (const [qx, qy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.beginPath(); g.moveTo(qx, qy + dy * l); g.lineTo(qx, qy); g.lineTo(qx + dx * l, qy); g.stroke(); }
    const ida = (k / .8) % 2, yy = y + h * (ida < 1 ? ida : 2 - ida);
    const gr = g.createLinearGradient(0, yy - 16, 0, yy + 2); gr.addColorStop(0, 'rgba(57,255,136,0)'); gr.addColorStop(1, 'rgba(57,255,136,.55)');
    g.fillStyle = gr; g.fillRect(x, yy - 16, w, 18); g.fillStyle = '#39ff88'; g.fillRect(x, yy, w, 2);
    g.font = `700 ${Math.round(13 * Math.max(1, esc * .8))}px Consolas, monospace`; g.fillText(k < 1.6 ? 'ANALIZANDO' + '.'.repeat(1 + Math.floor(k * 4) % 3) : 'LISTO', x, Math.max(14, y - 6));
    g.restore();
  }

  /** El subtítulo en vivo bajo la cámara (lo que vas diciendo). */
  /* SUBTÍTULOS DE PELÍCULA (Carlos: «siempre abajo en toda la pantalla, a la izquierda en español y a la derecha en
     inglés»). Se crean una vez y sólo cambia el texto (cero parpadeo). */
  subtitulo(es, en = '', provisional = false) {
    if (!this.barraSubs) { const b = document.createElement('div'); b.className = 'p-subs'; b.innerHTML = '<div class="es"></div><div class="en"></div>'; this.raiz.appendChild(b); this.barraSubs = b; }
    const [ces, cen] = this.barraSubs.children, poner = (el, t, prov) => { t = (t || '').slice(-160); if (el.textContent !== t) el.textContent = t; el.classList.toggle('prov', !!prov); };
    poner(ces, es, provisional); poner(cen, en, false);
    this.barraSubs.classList.toggle('vacia', !es && !en);
    /* sin inglés, el español va solo y al centro (antes se quedaba en la mitad izquierda) */
    this.barraSubs.classList.toggle('solo', !en);
  }
  /* ── EL CHAT: siempre corriendo, con su inglés abajo ── */
  /** El fondo detrás de ti cambia unos segundos (fuego, espacio, nada, matrix, disco). */
  fondo(tipo, seg = 12) { if (!this.fondoVivo) this.fondoVivo = new FondoVivo(new URL('../', import.meta.url).href); this.fondoVivo.preparar(); this.fx = { tipo, hasta: performance.now() / 1000 + seg }; this.sonido('whoosh'); }
  deCabeza(seg = 10) { this.cabeza = performance.now() / 1000 + seg; this.sonido('whoosh'); }
  /** Una alerta grande arriba (seguir, sub, bits, canje), una a la vez, con su sonido; los bits se leen en voz alta. */
  alerta(a) {
    (this.colaAlertas ||= []).push(a); if (this.alertando) return; this.alertando = true;
    const sig = () => { const x = this.colaAlertas.shift(); if (!x) { this.alertando = false; return; }
      const d = document.createElement('div'); d.className = 'p-alerta' + (x.chico ? ' chico' : '');
      if (x.sticker) { const im = document.createElement('img'); im.src = x.sticker; im.alt = ''; d.appendChild(im); }
      const tx = document.createElement('div'); tx.textContent = x.arriba; const sm = document.createElement('small'); sm.textContent = x.abajo; tx.appendChild(sm);
      if (x.ingles) { const i = document.createElement('i'); i.textContent = x.ingles; tx.appendChild(i); } d.appendChild(tx); this.raiz.appendChild(d); this.sonido(x.sonido || 'canje');
      if (x.leer && !this.sinVoz && 'speechSynthesis' in window && this.volumen > 0) { try { const u = new SpeechSynthesisUtterance(x.leer); u.lang = 'es-MX'; u.volume = Math.min(1, this.volumen); speechSynthesis.speak(u); } catch {} }
      const dur = x.chico ? 2600 : 4200;
      d.animate([{ opacity: 0, transform: 'translate(-50%,-40px) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1.06)', offset: .1 }, { transform: 'translate(-50%,0) scale(1)', offset: .16 }, { opacity: 1, offset: .88 }, { opacity: 0, transform: 'translate(-50%,-30px)' }], { duration: dur }).finished.then(() => { d.remove(); sig(); }); };
    sig();
  }
  /** Un meme del banco en la pantalla: entra de un lado, se queda unos segundos y se va. */
  meme(url) {
    if (this.memeVisible) return; const im = new Image(); im.className = 'p-meme'; im.alt = ''; im.referrerPolicy = 'no-referrer'; this.memeVisible = true;
    /* si la imagen no carga ni falla (pasa en el iPhone), a los 8 s se da por perdida y el siguiente meme sí sale */
    let listo = false; const perder = () => { if (listo) return; listo = true; im.remove(); this.memeVisible = false; this.memesFallidos = (this.memesFallidos || 0) + 1; };
    im.onerror = perder; setTimeout(() => { if (!im.complete || !im.naturalWidth) perder(); }, 8000);
    im.onload = () => { listo = true; this.memesFallidos = 0; const lado = uno(['izq', 'der', 'arriba']), gira = (azar() * 2 - 1) * 8;
      if (innerWidth < 700) { im.style.left = '50%'; im.style.marginLeft = '-36vw'; im.style.width = '72vw'; im.style.maxWidth = '72vw'; im.style.top = '110px'; im.style.objectFit = 'contain'; }
      else if (lado === 'izq') { im.style.left = '24px'; im.style.top = 80 + azar() * 120 + 'px'; } else if (lado === 'der') { im.style.right = '24px'; im.style.top = 80 + azar() * 140 + 'px'; } else { im.style.left = 30 + azar() * 40 + 'vw'; im.style.top = '20px'; }
      this.sonido(uno(['pop', 'whoosh', 'bonk']));
      im.animate([{ opacity: 0, transform: `scale(.2) rotate(${gira * 3}deg)` }, { opacity: 1, transform: `scale(1.08) rotate(${gira}deg)`, offset: .08 }, { transform: `scale(1) rotate(${gira}deg)`, offset: .14 }, { opacity: 1, offset: .9 }, { opacity: 0, transform: `scale(.85) rotate(${gira}deg) translateY(30px)` }], { duration: 6500 }).finished.then(() => { im.remove(); this.memeVisible = false; }); };
    this.raiz.appendChild(im); im.src = url;
  }
  /** El muro de emojis: suben flotando desde abajo, cada uno a su ritmo. */
  muroEmojis(lista) {
    lista.forEach((src, i) => setTimeout(() => { const im = new Image(); im.className = 'p-muro'; im.src = src; im.alt = ''; im.style.left = (5 + azar() * 90) + 'vw'; im.style.top = '100vh'; this.raiz.appendChild(im);
      const dx = (azar() - .5) * 160, s = .7 + azar() * .9; im.animate([{ transform: `translate(0,0) scale(${s})`, opacity: 1 }, { transform: `translate(${dx}px,-${60 + azar() * 40}vh) scale(${s}) rotate(${(azar() - .5) * 60}deg)`, opacity: 0 }], { duration: 2600 + azar() * 1800, easing: 'cubic-bezier(.2,.6,.4,1)' }).finished.then(() => im.remove()); }, i * 90));
    this.sonido('pop');
  }
  /** Los créditos del stream, subiendo como en el cine. */
  creditos(secciones) {
    if (this.creditando) return; this.creditando = true; const d = document.createElement('div'); d.className = 'p-creditos'; const r = document.createElement('div'); r.className = 'rollo';
    const h = document.createElement('h3'); h.textContent = 'Gracias por estar aquí'; r.appendChild(h);
    for (const [t, l] of secciones) { const s = document.createElement('h3'); s.textContent = t; r.appendChild(s); for (const n of l) { const p = document.createElement('p'); p.textContent = n; r.appendChild(p); } }
    d.appendChild(r); this.raiz.appendChild(d);
    const alto = () => r.offsetHeight + innerHeight; d.animate([{ opacity: 0 }, { opacity: 1, offset: .05 }, { opacity: 1, offset: .95 }, { opacity: 0 }], { duration: 16000 });
    r.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${alto()}px)` }], { duration: 16000, easing: 'linear' }).finished.then(() => { d.remove(); this.creditando = false; });
  }
  /** El tren del hype: barra arriba con su nivel; `null` la quita. Se crea una vez. */
  tren(t) {
    if (!t) { this.trenEl?.remove(); this.trenEl = null; return; }
    if (!this.trenEl) { const d = document.createElement('div'); d.className = 'p-tren'; d.innerHTML = '<div class="t"></div><div class="b"><u></u></div>'; this.raiz.appendChild(d); this.trenEl = d; }
    this.trenEl.querySelector('.t').textContent = `TREN DEL HYPE · NIVEL ${t.nivel} · ${t.resta} s`; this.trenEl.querySelector('u').style.width = Math.round(t.avance * 100) + '%';
  }
  /** «Vuelvo en 5 minutos»: letrero con un meme que cambia cada 15 s y su cuenta regresiva; `null` lo quita. */
  brb(meme, frase) {
    if (meme === null) { this.brbEl?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished.then(() => this.brbEl?.remove()).then(() => { this.brbEl = null; }); clearInterval(this.brbReloj); return; }
    if (!this.brbEl) { const d = document.createElement('div'); d.className = 'p-brb'; d.innerHTML = '<h2>VUELVO EN 5 MINUTOS</h2><p class="f"></p><img alt="" referrerpolicy="no-referrer"><div class="r">5:00</div>'; this.raiz.appendChild(d); this.brbEl = d;
      d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); const fin = Date.now() + 300000;
      this.brbReloj = setInterval(() => { const s = Math.max(0, Math.round((fin - Date.now()) / 1000)); d.querySelector('.r').textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '…mentira, ya merito'; }, 1000); }
    if (frase) this.brbEl.querySelector('.f').textContent = frase;
    const im = this.brbEl.querySelector('img'); if (meme) { im.src = meme; im.hidden = false; im.animate([{ transform: 'scale(.8) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' }); im.onerror = () => { im.hidden = true; }; }
  }
  /** Un mensaje que el mod borra: se queda el hueco, como en Twitch. */
  /** LA CARTA DEL CLIP en la compu que sólo repite (salida.html): el clip lo arma y lo pinta el teléfono y llega como
      video; aquí sólo entra, se queda lo que dura y se va, con el acomodo de esta pantalla (no la del teléfono). */
  cartaReplica(info, video) {
    if (info.fase === 'sale') { const c = this.cartaRep; this.cartaRep = null; if (c) c.el.animate([{ transform: c.hasta }, { transform: c.desde }], { duration: 480, easing: 'cubic-bezier(.55,0,.8,.2)', fill: 'forwards' }).finished.then(() => c.el.remove(), () => c.el.remove()); return; }
    this.cartaRep?.el.remove();
    const W = info.W || 16, H = info.H || 9, vw = innerWidth, vh = innerHeight, gira = Number(info.gira) || 0;
    const ancho = W > H ? Math.round(Math.min(560, Math.max(320, vw * .36))) : Math.round(Math.min(W === H ? 380 : 300, (vh - 140) * W / H)), alto = Math.round(ancho * H / W) + 14;
    const el = document.createElement('div'); el.className = 'p-carta'; const marco = document.createElement('div'); marco.className = 'p-marco'; marco.style.width = ancho + 'px';
    video.style.cssText = 'display:block;width:100%;height:auto;border-radius:12px;background:#000'; marco.appendChild(video); el.appendChild(marco);
    if (info.clipero) { const q = document.createElement('div'); q.className = 'p-quien'; q.textContent = 'Clip de ' + info.clipero; q.style.color = info.color || '#fff'; marco.style.position = 'relative'; marco.appendChild(q); }
    let desde, hasta;
    if (info.lado === 'abajo') { el.style.left = Math.max(300, vw * .55 - ancho / 2) + 'px'; el.style.top = (vh - alto - 24) + 'px'; desde = `translate(0, ${alto + 60}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .5}deg)`; }
    else if (info.lado === 'arriba') { el.style.left = (vw - ancho - 28) + 'px'; el.style.top = '64px'; desde = `translate(0, ${-alto - 60}px) rotate(${-gira}deg)`; hasta = `translate(0,0) rotate(${-gira * .4}deg)`; }
    else { el.style.top = Math.max(16, Math.min(vh - alto - 20, 80)) + 'px'; el.style.left = (vw - ancho - 22) + 'px'; desde = `translate(${ancho + 60}px, 0) rotate(12deg)`; hasta = 'translate(0,0) rotate(-3deg)'; }
    el.style.transform = desde; this.raiz.appendChild(el); video.play?.().catch(() => {});
    el.animate([{ transform: desde }, { transform: hasta }], { duration: 650, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    this.cartaRep = { el, desde, hasta };
    /* si el teléfono se corta a medio clip, la carta no se queda pegada */
    clearTimeout(this.cartaTope); this.cartaTope = setTimeout(() => this.cartaReplica({ fase: 'sale' }), ((Number(info.dur) || 10) + 4) * 1000);
  }
  tacharRid(rid) { this.tachar(this.raiz.querySelector(`.p-msg[data-rid="${CSS.escape(String(rid))}"]`)); }
  tachar(d) { if (!d) return; d.className = 'p-msg borrado'; d.replaceChildren(document.createTextNode('<mensaje eliminado por un moderador>')); }
  /** La encuesta o la apuesta arriba del chat; `null` la quita. Se crea una vez y sólo cambia lo que cambió. */
  tarjeta(t) {
    const c = this.panel?.querySelector('.p-encuesta'); if (!c) return; if (!t) { c.hidden = true; c.dataset.q = ''; return; }
    if (c.dataset.q !== t.q) { c.dataset.q = t.q; c.innerHTML = `<div class="t"><span></span><span class="r"></span></div><div class="q"></div>` + t.ops.map(() => '<div class="op"><u></u><span></span></div>').join('');
      c.querySelector('.t span').textContent = t.titulo.toUpperCase(); c.querySelector('.q').textContent = t.q; c.querySelectorAll('.op span').forEach((s, i) => { s.dataset.o = t.ops[i]; }); }
    c.hidden = false; const tot = t.votos.reduce((a, b) => a + b, 0) || 1;
    c.querySelector('.r').textContent = t.resta + ' s';
    c.querySelectorAll('.op').forEach((o, i) => { o.querySelector('u').style.width = (t.votos[i] / tot * 100).toFixed(1) + '%';
      o.querySelector('span').textContent = `${o.querySelector('span').dataset.o} · ${t.puntos ? t.votos[i].toLocaleString('es-MX') + ' pts' : Math.round(t.votos[i] / tot * 100) + '%'}`; });
  }
  /** Cuánta luz hay en la cámara del live y qué tan pareja es (tapada, apagada o el puro techo). */
  medirLuz() {
    const cv = this.cvVivo; if (!cv || !cv.width) return null;
    const m = this.muestra || (this.muestra = Object.assign(document.createElement('canvas'), { width: 32, height: 18 })), g = m.getContext('2d', { willReadFrequently: true });
    g.drawImage(cv, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let s = 0, s2 = 0; const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { const y = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; s += y; s2 += y * y; }
    const media = s / n; return { media, desv: Math.sqrt(Math.max(0, s2 / n - media * media)) };
  }
  comentar(m) {
    if (!m) return; if (typeof m === 'string') m = { texto: m, ingles: '' };
    /* «Nada» de gente inventada: sólo pasan los de verdad, los mods y los avisos del sistema */
    if (this.callados && !m.de?.real && !/\b(mod|sis|real)\b/.test(m.clase || '')) return null;
    /* lo último del chat, para el control del teléfono */
    (this.ultimos ||= []).push({ t: String(m.texto || '').slice(0, 160), de: m.de?.nombre || '', red: m.de?.red || '', c: m.clase || '' }); if (this.ultimos.length > 12) this.ultimos.shift();
    const d = document.createElement('div'); d.className = 'p-msg' + (m.clase ? ' ' + m.clase : '');
    /* quién lo dice: su insignia (SUB, VIP, MOD, BOT), su nombre y su color de siempre */
    /* a la izquierda del nombre, de dónde escribe: el logo de su red (Twitch, YouTube, Kick, TikTok); los de Porra, la porra */
    if (!m.clase || !/sis/.test(m.clase)) { const s = document.createElement('span'), im = document.createElement('img'); im.alt = ''; im.decoding = 'async';
      if (m.de?.red && m.de.marca) { s.className = 'red'; s.style.background = m.de.marca[1]; im.src = `${ARTE}redes/${m.de.red}.svg`; s.title = m.de.marca[0]; }
      else { s.className = 'red porra'; im.src = `${ARTE}../logo.svg`; }
      s.appendChild(im); d.appendChild(s); }
    if (m.de?.insignia) { const s = document.createElement('span'); s.className = 'ins'; s.textContent = m.de.insignia; d.appendChild(s); }
    if (!m.de || m.de.nombre) { const n = document.createElement('b'); n.textContent = m.de?.nombre || usuario(); n.style.color = m.de?.color || colorUsuario(); d.appendChild(n); }
    /* cada mensaje con su número: así la compu que repite (salida.html) sabe cuál tachar */
    if (!m.rid) m.rid = 'r' + (this.nRid = (this.nRid || 0) + 1); d.dataset.rid = m.rid;
    d.appendChild(document.createTextNode(m.texto));
    if (m.sticker) { const im = document.createElement('img'); im.className = 'stk'; im.src = m.sticker; im.alt = ''; d.appendChild(im); }
    if (m.ingles) { const i = document.createElement('i'); i.textContent = m.ingles; d.appendChild(i); }
    if (this.chatCaja && this.vivo) {
      this.chatCaja.appendChild(d); while (this.chatCaja.children.length > 7) this.chatCaja.firstChild.remove();
      d.animate([{ opacity: 0, transform: 'translateY(14px) scale(.86)' }, { opacity: 1, transform: 'translateY(-2px) scale(1.03)', offset: .65 }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
    } else {
      d.style.cssText = `position:fixed;z-index:6;pointer-events:none;max-width:300px;right:${20 + azar() * 30}px;bottom:${120 + azar() * 140}px`;
      this.raiz.appendChild(d);
      d.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .82 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: 3600 }).finished.then(() => d.remove());
    }
    return d;
  }

  /* ── LOS GAGS ── */
  objetivo() {
    /* a qué le pegan o acarician: a tu cámara del live, al clip que está saliendo, o a un lugar del escritorio */
    const cand = [this.panel?.querySelector('.p-cam'), document.querySelector('.p-carta .p-marco')].filter((x) => x?.isConnected);
    if (cand.length && azar() < .8) { const r = uno(cand).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .35, el: uno(cand) }; }
    return { x: 200 + azar() * (innerWidth - 400), y: 160 + azar() * (innerHeight - 360), el: null };
  }
  sonido(tipo) {
    if (this.replica) return;   /* la compu que sólo repite: el sonido ya viene del teléfono */
    const ac = this.ctx(), t = ac.currentTime, g = ac.createGain(); g.connect(this.destino());
    const o = ac.createOscillator();
    if (['seguir', 'sub', 'regalo', 'bits', 'canje', 'pop', 'whoosh'].includes(tipo)) {
      /* los timbres de las alertas: arpegios cortos, cada uno con su forma */
      const notas = { seguir: [660, 880], sub: [523, 659, 784, 1046], regalo: [784, 988, 1175, 1568, 1175], bits: [1318, 1568, 1976, 2637], canje: [440, 660], pop: [900], whoosh: [] }[tipo];
      if (tipo === 'whoosh') { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length); n.buffer = b;
        const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + .45); g.gain.value = .5 * this.volumen; n.connect(f).connect(g); n.start(t); return; }
      notas.forEach((fr, i) => { const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = tipo === 'bits' ? 'triangle' : 'sine'; o2.frequency.value = fr; const t0 = t + i * (tipo === 'pop' ? 0 : .09);
        g2.gain.setValueAtTime(0, t0); g2.gain.linearRampToValueAtTime(.28 * this.volumen, t0 + .01); g2.gain.exponentialRampToValueAtTime(.001, t0 + (tipo === 'pop' ? .12 : .35)); o2.connect(g2).connect(ac.destination); o2.start(t0); o2.stop(t0 + .4); });
      return;
    }
    if (tipo === 'laser') { o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(140, t + 1.3); g.gain.setValueAtTime(.25 * this.volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); o.connect(g); o.start(t); o.stop(t + 1.5); return; }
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
  /** Te ponen algo en la cara durante unos segundos (lentes, cuernos, láser, doge, memes de 2012). */
  gagCara(tipo) { if (!this.panel) return false; const a = nuevoAccesorio(tipo); this.caraGag = { a, desde: performance.now() / 1000, dur: a.tipo === 'laser' ? 4.5 : 6 };
    if (a.tipo === 'laser') setTimeout(() => this.sonido('laser'), 1300); else if (a.tipo !== 'doge') this.sonido('pat'); return true; }
  /* la manita 2D de los streamers: baja, da cinco palmaditas (lo que acaricia se aplasta tantito) y se va */
  async pat() {
    const o = this.objetivo(); const im = document.createElement('img'); im.className = 'p-gag'; im.src = ARTE + 'mano.svg';
    const w = 120; im.style.width = w + 'px'; im.style.left = (o.x - w / 2) + 'px'; im.style.top = (o.y - w * .95) + 'px'; im.style.transformOrigin = '50% 100%';
    this.raiz.appendChild(im);
    await im.animate([{ transform: 'translateY(-320px) rotate(-10deg)', opacity: 0 }, { transform: 'translateY(0) rotate(0)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'forwards' }).finished;
    this.letreroGag(gag('pat'), o.x, o.y - w * 1.2);
    for (let i = 0; i < 5; i++) {
      this.sonido('pat');
      if (o.el) o.el.animate([{ transform: 'none' }, { transform: 'scale(1.05,.9)', transformOrigin: '50% 100%' }, { transform: 'none' }], { duration: 260, easing: 'ease-in-out' });
      await im.animate([{ transform: 'translate(0,0) scale(1,1)' }, { transform: `translate(${i % 2 ? 4 : -4}px,14px) scale(1.12,.84)` }, { transform: 'translate(0,0) scale(1,1)' }], { duration: 260, easing: 'ease-in-out', fill: 'forwards' }).finished;
    }
    await im.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-300px) rotate(8deg)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' }).finished; im.remove();
  }
  /* el bate de madera: sube, se columpia desde el mango y la punta pega justo en el blanco */
  async bonk() {
    const o = this.objetivo(); const im = document.createElement('img'); im.className = 'p-gag'; im.src = this.bate.src;
    const L = 250, w = L * 94 / 436, lado = o.x > innerWidth / 2 ? -1 : 1;
    const gx = o.x + lado * 160, gy = o.y + 45, golpe = Math.atan2(-lado * 160, 45) * 180 / Math.PI, arriba = lado * 30;
    Object.assign(im.style, { height: L + 'px', width: w + 'px', left: (gx - w / 2) + 'px', top: (gy - L * .92) + 'px', transformOrigin: '50% 92%' });
    this.raiz.appendChild(im);
    await im.animate([{ transform: `translateY(120px) rotate(${arriba + lado * 40}deg)`, opacity: 0 }, { transform: `rotate(${arriba}deg)`, opacity: 1 }], { duration: 300, easing: 'ease-out', fill: 'forwards' }).finished;
    await im.animate([{ transform: `rotate(${arriba}deg)` }, { transform: `rotate(${golpe - lado * 6}deg)` }], { duration: 160, easing: 'cubic-bezier(.7,0,1,.6)', fill: 'forwards' }).finished;
    this.sonido('bonk'); this.letreroGag(gag('bonk'), o.x, o.y);
    if (o.el) o.el.animate([{ transform: 'none' }, { transform: `translate(${-lado * 10}px,6px) rotate(${-lado * 3}deg) scale(1.04,.88)` }, { transform: `translate(${lado * 5}px,-3px)` }, { transform: 'none' }], { duration: 340 });
    await im.animate([{ transform: `rotate(${golpe - lado * 6}deg)` }, { transform: `rotate(${golpe + lado * 8}deg)` }, { transform: `rotate(${golpe}deg)` }], { duration: 260, fill: 'forwards' }).finished;
    await im.animate([{ transform: `rotate(${golpe}deg)`, opacity: 1 }, { transform: `translateY(140px) rotate(${arriba}deg)`, opacity: 0 }], { duration: 420, delay: 200, easing: 'ease-in', fill: 'forwards' }).finished; im.remove();
  }

  /* ── LOS CLIPS: se asoman desde una orilla ── */
  async mostrar(clip) {
    if (this.ocupado || !clip) return false; this.ocupado = true;
    try {
      const W = clip.ancho, H = clip.alto, vw = innerWidth, vh = innerHeight;
      /* el tamaño de la carta según el formato: horizontal ancho, vertical alto (que quepa en la pantalla) */
      const tel = vw < 700;
      /* en el teléfono (Carlos, 16 dic: «los clips salen muy arriba y no los veo»): centrado, del ancho de la pantalla y sin
         pasarse de 62 % del alto, para que no lo tapen la barra de arriba ni el chat */
      let ancho = tel ? Math.round(Math.min(vw - 28, vh * .62 * W / H)) : W > H ? Math.round(Math.min(560, Math.max(320, vw * .36))) : Math.round(Math.min(W === H ? 380 : 300, (vh - 140) * W / H));
      const alto = Math.round(ancho * H / W) + 14;
      const carta = document.createElement('div'); carta.className = 'p-carta';
      const marco = document.createElement('div'); marco.className = 'p-marco'; marco.style.width = ancho + 'px';
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; marco.appendChild(cv); carta.appendChild(marco); this.raiz.appendChild(carta);
      if (clip.clipero) { const q = document.createElement('div'); q.className = 'p-quien'; q.textContent = 'Clip de ' + clip.clipero; q.style.color = clip.cliperoColor || '#fff'; marco.style.position = 'relative'; marco.appendChild(q); }
      const g = cv.getContext('2d');
      const lado = tel ? 'tel' : uno(['abajo', 'derecha', 'derecha', 'arriba']), gira = (azar() * 2 - 1) * 5; let desde, hasta;
      if (lado === 'tel') { carta.style.left = Math.round((vw - ancho - 14) / 2) + 'px'; carta.style.top = Math.round(Math.max(100, (vh - alto) * .42)) + 'px'; desde = `translate(0, ${vh}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .3}deg)`; }
      else if (lado === 'abajo') { carta.style.left = Math.max(300, vw * .55 - ancho / 2 + (azar() - .5) * 200) + 'px'; carta.style.top = (vh - alto - 24) + 'px'; desde = `translate(0, ${alto + 60}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .5}deg)`; }
      else if (lado === 'arriba') { carta.style.left = (vw - ancho - 28) + 'px'; carta.style.top = '64px'; desde = `translate(0, ${-alto - 60}px) rotate(${-gira}deg)`; hasta = `translate(0,0) rotate(${-gira * .4}deg)`; }
      else { carta.style.top = Math.max(16, Math.min(vh - alto - 20, 60 + azar() * Math.max(10, vh - alto - 380))) + 'px'; carta.style.left = (vw - ancho - 22) + 'px'; desde = `translate(${ancho + 60}px, 0) rotate(12deg)`; hasta = 'translate(0,0) rotate(-3deg)'; }
      carta.style.transform = desde; pintarClip(g, clip, 0);
      this.alCarta?.({ fase: 'entra', W, H, lado, gira, clipero: clip.clipero || '', color: clip.cliperoColor || '', dur: clip.duracion });
      await carta.animate([{ transform: desde }, { transform: hasta }], { duration: 650, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }).finished;
      const ac = this.ctx(); if (ac.state === 'suspended') await ac.resume().catch(() => {});
      const fuente = ac.createBufferSource(); fuente.buffer = clip.audio; const vol = ac.createGain(); vol.gain.value = this.volumen; fuente.connect(vol).connect(this.destino());
      let grab = null; const partes = [];
      if (this.guardar && window.MediaRecorder) {
        try { const dest = ac.createMediaStreamDestination(); vol.connect(dest);
          const st = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
          /* Safari graba MP4, no WebM: se pide el que sí soporte (antes en el iPhone tronaba aquí) */
          const tipo = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((x) => MediaRecorder.isTypeSupported?.(x));
          grab = new MediaRecorder(st, { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: 2_000_000 });
          grab.ondataavailable = (e) => e.data.size && partes.push(e.data); grab.start(); } catch { grab = null; }
      }
      const t0 = ac.currentTime + .05, r0 = performance.now() / 1000; fuente.start(t0);
      /* el chat reacciona al clip (lo que escribió la IA, si hay) */
      const lista = clip.comentarios || (clip.plantilla === 'silla' ? Array.from({ length: 7 }, (_, i) => (i % 3 === 1 ? comentario('se_fue') : { texto: 'F', ingles: '' })) : Array.from({ length: 5 }, () => comentario(clip.ev.tipo)));
      lista.forEach((m, i) => setTimeout(() => this.comentar(m), 400 + i * (clip.duracion * 900 / lista.length)));
      await new Promise((listo) => {
        /* pase lo que pase, el clip se quita a su tiempo (Carlos: «los clips no desaparecen» en el iPhone) */
        let fin = false; const tope = setTimeout(() => { fin = true; listo(); }, (clip.duracion + 3) * 1000);
        const cuadro = () => {
          if (fin) return;
          /* si el audio no corre (el iPhone lo suspende), el clip sigue con el reloj normal: nunca se queda congelado */
          const real = performance.now() / 1000 - r0, t = ac.state === 'running' && ac.currentTime - t0 > real - 1 ? ac.currentTime - t0 : real - .05; if (t >= clip.duracion) { fin = true; clearTimeout(tope); return listo(); }
          if (t >= 0) { try { pintarClip(g, clip, t); this.alCuadroCarta?.(cv); } catch (e) { if (!this.errDibujo) { this.errDibujo = true; console.warn('Porra: el cuadro del clip falló', e); this.comentar({ texto: 'Falló un cuadro del clip: ' + String(e?.message || e).slice(0, 100), ingles: '', de: { nombre: 'Porra', color: '#ff6b6b' }, clase: 'sis' }); } } let d = 9; for (const b of clip.plan.beats) { const x = t - b; if (x >= 0 && x < d) d = x; } marco.style.transform = `scale(${(1 + .035 * Math.exp(-d * 10)).toFixed(4)})`; }
          requestAnimationFrame(cuadro);
        };
        requestAnimationFrame(cuadro);
      });
      /* Safari a veces nunca avisa que paró: a los 2 s se sigue igual (antes el clip se quedaba «ocupado» para siempre) */
      if (grab) await Promise.race([new Promise((r) => { grab.onstop = r; try { grab.stop(); } catch { r(); } }), new Promise((r) => setTimeout(r, 2000))]);
      await Promise.race([carta.animate([{ transform: hasta }, { transform: desde }], { duration: 480, easing: 'cubic-bezier(.55,0,.8,.2)', fill: 'forwards' }).finished, new Promise((r) => setTimeout(r, 900))]);
      carta.remove(); this.alCarta?.({ fase: 'sale' });
      if (partes.length) { const b = new Blob(partes, { type: grab?.mimeType || 'video/webm' }); guardarClip(b, clip).catch(() => {}); try { this.alClipGuardado?.(b, clip); } catch {} }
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
