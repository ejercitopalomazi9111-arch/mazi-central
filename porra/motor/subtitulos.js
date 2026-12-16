/* SUBTÍTULOS EN VIVO (Carlos, 16 dic: «subtítulos en tiempo real, ésos sí siempre»). Lo que dices sale debajo de tu
   cámara mientras hablas, y queda apuntado con su hora para que los clips lo pongan abajo en el momento justo.
   Usa el reconocimiento de voz del navegador: Edge y Chrome lo traen; Brave lo trae apagado (avisa y sigue sin él).
   En MAZI HUB lo hará el oído de Windows (pendiente). */
import { ahora } from './captura.js';
import { SALA, llave } from './ia.js';

/* EN INGLÉS (Carlos, 16 dic: «que los subtítulos estén en inglés»): hablas en español y sale traducido. Primero el
   traductor que trae el navegador (Chrome/Edge, en la compu, sin internet); si no hay, la IA de La Sala (Groq, rápida). */
let traductor = null;
async function aIngles(txt) {
  try { if ('Translator' in self) { traductor ??= await self.Translator.create({ sourceLanguage: 'es', targetLanguage: 'en' }); const r = await traductor.translate(txt); if (r) return r; } } catch {}
  const k = llave(); if (!k) return '';
  try { const r = await fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify({ motor: 'groq', sistema: 'Traduce al inglés lo que te pasen, natural y corto, como subtítulo. Contesta SÓLO la traducción.', texto: txt, tope: 200, espera: 15000 }) });
    return r.ok ? String((await r.json()).texto || '').trim().replace(/^"|"$/g, '') : ''; } catch { return ''; }
}

export class Subtitulos {
  constructor() { this.lista = []; this.vivo = ''; this.oyentes = []; this.frases = []; this.apagado = false; }
  alFrase(f) { this.frases.push(f); }
  al(f) { this.oyentes.push(f); }
  avisar() { for (const f of this.oyentes) f(this.vivo, this.provisional); }
  /** Lo que se dijo alrededor del instante t (o ''). */
  en(t) { for (let i = this.lista.length - 1; i >= 0; i--) { const s = this.lista[i]; if (t >= s.t0 - .2 && t <= s.t1 + .8) return s.en || s.texto; } return ''; }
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
          if (txt) { const t1 = ahora(), t0 = inicio ?? t1 - Math.max(1, txt.split(' ').length * .38), item = { t0, t1, texto: txt, en: '' };
            this.lista.push(item); while (this.lista.length > 80) this.lista.shift(); for (const f of this.frases) f(txt);
            /* en cuanto llega la traducción, se cambia el subtítulo (si sigue siendo el último) */
            aIngles(txt).then((en) => { if (!en) return; item.en = en; if (this.lista.at(-1) === item) { this.vivo = en; this.provisional = false; item.t1 = ahora(); this.avisar(); } }); }
          inicio = null;
        } else { parcial += txt + ' '; if (inicio == null) inicio = ahora() - .4; }
      }
      /* mientras hablas sale lo que va entendiendo (en gris); al terminar la frase, el inglés */
      const u = this.lista.at(-1);
      if (parcial.trim()) { this.vivo = parcial.trim(); this.provisional = true; } else { this.vivo = u && ahora() - u.t1 < 3 ? (u.en || u.texto) : ''; this.provisional = !u?.en; }
      this.avisar();
    };
    r.onerror = (e) => { this.error = e.error; if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'network') this.apagado = true; };
    /* se cae solo cada tantos segundos: se vuelve a prender mientras no lo apaguen */
    r.onend = () => { if (!this.apagado && !this.parado) setTimeout(() => { try { r.start(); } catch {} }, 300); };
    try { r.start(); } catch {}
    /* el último subtítulo se borra solo a los 3 s de silencio */
    this.reloj = setInterval(() => { const u = this.lista.at(-1); if (this.vivo && u && (this.vivo === u.texto || this.vivo === u.en) && ahora() - u.t1 > 4) { this.vivo = ''; this.avisar(); } }, 500);
    return true;
  }
  parar() { this.parado = true; clearInterval(this.reloj); try { this.r?.stop(); } catch {} }
}
