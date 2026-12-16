/* LO QUE TE PONEN EN LA CARA (Carlos, 16 dic: «que me puedan poner cuernos, lentes negros como ese meme viejo, la boca
   que dispara un rayo láser, y un chingo de memes de 2012»). Todo sigue la caja de tu cara; se usa en el live (la
   cámara de la esquina o la completa) y dentro de los clips. `k` va de 0 a 1 en lo que dura el gag.
   El arte: lentes y cuernos de Twemoji (CC BY); el rayo y las letras son efectos. */
import { azar, uno } from './memes.js';

const ARTE = new URL('../arte/', import.meta.url).href;
const IM = { lentes: Object.assign(new Image(), { src: ARTE + 'lentes.svg' }), cuernos: Object.assign(new Image(), { src: ARTE + 'cuernos.svg' }) };
export const ACCESORIOS = ['lentes', 'cuernos', 'laser', 'doge', 'thug', 'boss', 'texto2012'];
const DOGE = ['much wow', 'such stream', 'very guapo', 'so funk', 'wow', 'much chat', 'very aura', 'such cara', 'many memes', 'so 2012', 'much amaze', 'very skill'];
const VIEJOS = ['Y U NO', 'CHALLENGE ACCEPTED', 'EPIC WIN', 'EPIC FAIL', 'ME GUSTA', 'U MAD BRO?', 'PROBLEM?', 'YOLO', 'SWAG', 'ERMAHGERD', 'FOREVER ALONE', 'NOT BAD', 'TROLOLOL', 'IT\'S OVER 9000!', 'O RLY?', 'FAIL', 'LIKE A SIR', 'TRUE STORY', 'MOTHER OF GOD', 'NOPE', 'ALL THE THINGS!', 'SUCCESS'];
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = (u) => u * u * (3 - 2 * u);

/** Un gag nuevo: qué es y sus detalles al azar (para que no salga igual dos veces). */
export function nuevoAccesorio(tipo = uno(ACCESORIOS)) {
  return { tipo, frase: uno(VIEJOS), doge: Array.from({ length: 5 }, () => ({ t: uno(DOGE), x: azar(), y: azar(), c: `hsl(${Math.floor(azar() * 360)} 95% 60%)`, r: (azar() - .5) * .4 })), lado: azar() < .5 ? -1 : 1 };
}

function letras(g, txt, x, y, tam, color = '#fff', alfa = 1, fuente = 'Impact, "Arial Black", sans-serif') {
  if (alfa <= 0) return; g.save(); g.globalAlpha = cl(alfa); g.font = `900 ${tam}px ${fuente}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, tam * .16); g.strokeStyle = '#000'; g.strokeText(txt, x, y); g.fillStyle = color; g.fillText(txt, x, y); g.restore();
}

/** Pinta el accesorio. `c` = la caja de la cara en píxeles del lienzo {x, y, w, h}; W, H = el lienzo. */
export function pintarAccesorio(g, a, c, k, t, W, H) {
  if (!a || !c || c.w < 8) return;
  const cx = c.x + c.w / 2, ojos = c.y + c.h * .4, boca = c.y + c.h * .8, tam = Math.max(14, Math.min(W, H) * .07);
  const sale = 1 - cl((k - .88) / .12);                       // todo se va al final
  if (a.tipo === 'lentes' || a.tipo === 'thug' || a.tipo === 'boss') {
    /* caen desde arriba de la pantalla y aterrizan en los ojos */
    const baja = suave(cl(k / .28)), w = c.w * 1.08, h = w * .42, y = -h + (ojos - h * .45 + h) * baja;
    if (IM.lentes.complete) { g.save(); g.globalAlpha = sale; g.drawImage(IM.lentes, cx - w / 2, y, w, h * 1.0); g.restore(); }
    if (baja >= 1) { const txt = a.tipo === 'thug' ? 'THUG LIFE' : a.tipo === 'boss' ? 'LIKE A BOSS' : 'DEAL WITH IT';
      letras(g, txt, W / 2, H - tam * 1.3, tam * (1 + .15 * Math.exp(-(k - .28) * 30)), '#fff', sale); }
    if (a.tipo === 'thug' && baja >= 1) { g.save(); g.globalAlpha = .25 * sale; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore(); }
  } else if (a.tipo === 'cuernos') {
    const crece = suave(cl(k / .2)), w = c.w * 1.15 * crece, h = w * 13 / 36, y = c.y - h * .85 + Math.sin(t * 6) * 2;
    if (IM.cuernos.complete && w > 1) { g.save(); g.globalAlpha = sale; g.shadowColor = '#ff2040'; g.shadowBlur = 14; g.drawImage(IM.cuernos, cx - w / 2, y, w, h); g.restore(); }
    if (k > .25) letras(g, uno(['666']) , cx, Math.max(tam, c.y - h - tam * .6), tam * .9, '#ff2a2a', sale * (.6 + .4 * Math.sin(t * 8) ** 2));
  } else if (a.tipo === 'laser') {
    /* «IMMA FIRIN MAH LAZER»: se carga una bola de luz en la boca y sale el rayo hacia un lado */
    const carga = cl(k / .3), dispara = cl((k - .3) / .1), lado = a.lado, r = c.w * .12 * (.4 + carga);
    g.save(); g.globalAlpha = sale; g.globalCompositeOperation = 'lighter';
    const bola = g.createRadialGradient(cx, boca, 0, cx, boca, r * 2.4); bola.addColorStop(0, 'rgba(255,255,255,1)'); bola.addColorStop(.35, 'rgba(120,220,255,.9)'); bola.addColorStop(1, 'rgba(0,120,255,0)');
    g.fillStyle = bola; g.fillRect(cx - r * 2.4, boca - r * 2.4, r * 4.8, r * 4.8);
    if (dispara > 0) {
      const fin = lado > 0 ? W + 20 : -20, grosor = c.h * .22 * (1 + .12 * Math.sin(t * 40));
      for (const [gr, col] of [[grosor * 1.8, 'rgba(0,140,255,.35)'], [grosor, 'rgba(120,220,255,.8)'], [grosor * .4, 'rgba(255,255,255,1)']]) {
        g.fillStyle = col; g.beginPath(); g.moveTo(cx, boca - gr * .3); g.lineTo(cx + (fin - cx) * dispara, boca - gr / 2); g.lineTo(cx + (fin - cx) * dispara, boca + gr / 2); g.lineTo(cx, boca + gr * .3); g.fill();
      }
    }
    g.restore();
    letras(g, 'IMMA FIRIN MAH LAZER!!', W / 2, tam * 1.2, tam * .85, '#bfe9ff', sale);
    if (dispara > 0) letras(g, 'BLAAAAARGH', cx + lado * c.w, boca - c.h * .45, tam * .7, '#fff', sale * dispara);
  } else if (a.tipo === 'doge') {
    a.doge.forEach((d, i) => { const ent = cl((k - i * .1) / .1); if (ent <= 0) return;
      const x = cl(d.x < .5 ? c.x - c.w * (.2 + d.x) : c.x + c.w * (1 + d.x - .5), tam * 2, W - tam * 2), y = cl(c.y + c.h * (d.y * 1.4 - .2), tam, H - tam);
      g.save(); g.translate(x, y); g.rotate(d.r); letras(g, d.t, 0, 0, tam * .8, d.c, ent * sale, '"Comic Sans MS", "Comic Neue", cursive'); g.restore(); });
  } else if (a.tipo === 'texto2012') {
    const ent = suave(cl(k / .12));
    letras(g, a.frase, W / 2, tam * 1.3, tam * (1.6 - .6 * ent), '#fff', ent * sale);
  }
}
