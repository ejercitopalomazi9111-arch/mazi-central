/* SUBTÍTULOS EN VIVO (Carlos, 16 dic: «subtítulos en tiempo real, ésos sí siempre»). Lo que dices sale debajo de tu
   cámara mientras hablas, y queda apuntado con su hora para que los clips lo pongan abajo en el momento justo.
   Usa el reconocimiento de voz del navegador: Edge y Chrome lo traen; Brave lo trae apagado (avisa y sigue sin él).
   En MAZI HUB lo hará el oído de Windows (pendiente). */
import { ahora } from './captura.js';

export class Subtitulos {
  constructor() { this.lista = []; this.vivo = ''; this.oyentes = []; this.frases = []; this.apagado = false; }
  alFrase(f) { this.frases.push(f); }
  al(f) { this.oyentes.push(f); }
  avisar() { for (const f of this.oyentes) f(this.vivo); }
  /** Lo que se dijo alrededor del instante t (o ''). */
  en(t) { for (let i = this.lista.length - 1; i >= 0; i--) { const s = this.lista[i]; if (t >= s.t0 - .2 && t <= s.t1 + .8) return s.texto; } return ''; }
  get disponible() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  iniciar(idioma = 'es-MX') {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { this.error = 'sin-reconocimiento'; return false; }
    const r = new R(); r.lang = idioma; r.continuous = true; r.interimResults = true; this.r = r;
    let inicio = null;
    r.onresult = (e) => {
      let parcial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i], txt = res[0].transcript.trim();
        if (res.isFinal) {
          if (txt) { const t1 = ahora(), t0 = inicio ?? t1 - Math.max(1, txt.split(' ').length * .38); this.lista.push({ t0, t1, texto: txt }); while (this.lista.length > 80) this.lista.shift(); for (const f of this.frases) f(txt); }
          inicio = null;
        } else { parcial += txt + ' '; if (inicio == null) inicio = ahora() - .4; }
      }
      this.vivo = parcial.trim() || (this.lista.at(-1) && ahora() - this.lista.at(-1).t1 < 3 ? this.lista.at(-1).texto : '');
      this.avisar();
    };
    r.onerror = (e) => { this.error = e.error; if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'network') this.apagado = true; };
    /* se cae solo cada tantos segundos: se vuelve a prender mientras no lo apaguen */
    r.onend = () => { if (!this.apagado && !this.parado) setTimeout(() => { try { r.start(); } catch {} }, 300); };
    try { r.start(); } catch {}
    /* el último subtítulo se borra solo a los 3 s de silencio */
    this.reloj = setInterval(() => { const u = this.lista.at(-1); if (this.vivo && u && this.vivo === u.texto && ahora() - u.t1 > 3) { this.vivo = ''; this.avisar(); } }, 500);
    return true;
  }
  parar() { this.parado = true; clearInterval(this.reloj); try { this.r?.stop(); } catch {} }
}
