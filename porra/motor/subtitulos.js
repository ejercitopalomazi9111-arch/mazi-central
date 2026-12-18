/* SUBTÍTULOS EN VIVO (Carlos, 16 dic: «subtítulos en tiempo real, ésos sí siempre»). Lo que dices sale debajo de tu
   cámara mientras hablas, y queda apuntado con su hora para que los clips lo pongan abajo en el momento justo.
   Usa el reconocimiento de voz del navegador: Edge y Chrome lo traen; Brave lo trae apagado (avisa y sigue sin él).
   En MAZI HUB lo hará el oído de Windows (pendiente). */
import { ahora } from './captura.js';
import { SALA, llave } from './ia.js';

/* EN INGLÉS (Carlos, 16 dic: «que los subtítulos estén en inglés»): hablas en español y sale traducido. Primero el
   traductor que trae el navegador (Chrome/Edge, en la compu, sin internet); si no hay, la IA de La Sala (Groq, rápida). */
let traductor = null, sinTraductor = false;
/* (Carlos, 17 dic: «arregla los subtítulos de inglés porque hasta ahora no se activan nunca») El traductor de Chrome/Edge
   puede quedarse esperando PARA SIEMPRE (pide bajar el idioma y eso necesita un toque): antes el await nunca regresaba y
   nunca se llegaba a los respaldos. Ahora todo lleva tope de tiempo y, si el del navegador falla una vez, ya no se usa. */
const conTope = (p, ms) => Promise.race([p, new Promise((_, x) => setTimeout(() => x(new Error('tope')), ms))]);
const OPC = { sourceLanguage: 'es', targetLanguage: 'en' };
/** Se llama con el toque de «Empezar»: si el navegador trae traductor pero falta bajar el inglés, ése es el momento. */
export function prepararTraductor() {
  if (!('Translator' in self) || traductor) return;
  try { self.Translator.create(OPC).then((t) => { traductor = t; sinTraductor = false; }, () => {}); } catch {}
}
async function memoria(txt) {
  try { const r = await conTope(fetch('https://api.mymemory.translated.net/get?langpair=es|en&q=' + encodeURIComponent(txt.slice(0, 450))), 6000); const j = await r.json(); const t = String(j?.responseData?.translatedText || '').trim(); return /MYMEMORY WARNING|QUERY LENGTH|INVALID/i.test(t) ? '' : t; } catch { return ''; }
}
export async function aIngles(txt) {
  if (!sinTraductor && 'Translator' in self) {
    try {
      if (!traductor) { const a = await conTope(self.Translator.availability(OPC), 1500); if (a !== 'available') throw new Error(a); traductor = await conTope(self.Translator.create(OPC), 3000); }
      const r = await conTope(traductor.translate(txt), 3000); if (r) return r;
    } catch { if (!traductor) sinTraductor = true; }
  }
  const k = llave();
  if (k) { try { const r = await conTope(fetch(SALA, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Llave': k }, body: JSON.stringify({ motor: 'groq', sistema: 'Traduce al inglés lo que te pasen, natural y corto, como subtítulo. Contesta SÓLO la traducción.', texto: txt, tope: 200, espera: 15000 }) }), 9000);
    const en = r.ok ? String((await r.json()).texto || '').trim().replace(/^"|"$/g, '') : ''; if (en) return en; } catch {} }
  /* sin llave, o si La Sala no contestó: el traductor gratis de MyMemory, que no pide cuenta */
  return memoria(txt);
}

export class Subtitulos {
  constructor() { this.lista = []; this.vivo = ''; this.oyentes = []; this.frases = []; this.apagado = false; }
  alFrase(f) { this.frases.push(f); }
  al(f) { this.oyentes.push(f); }
  avisar() { for (const f of this.oyentes) f(this.es || '', this.en || '', this.provisional); }
  /** Lo que se dijo alrededor del instante t (o ''). */
  dichoEn(t) { for (let i = this.lista.length - 1; i >= 0; i--) { const s = this.lista[i]; if (t >= s.t0 - .2 && t <= s.t1 + .8) return s.en || s.texto; } return ''; }
  get disponible() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  iniciar(idioma = 'es-MX') {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { this.error = 'sin-reconocimiento'; return false; }
    /* el iPhone no aguanta el modo continuo (repite y nunca cierra la frase): ahí se oye frase por frase y se vuelve a
       prender en cuanto termina; si se acaba sin «final», lo último que entendió cuenta como la frase */
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const r = new R(); r.lang = idioma; r.continuous = !ios; r.interimResults = true; this.r = r; this.ios = ios;
    let inicio = null, pendiente = '';
    r.onresult = (e) => {
      this.ultimo = ahora(); this.fallas = 0; this.oyoAlgo = true;
      let parcial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i], txt = res[0].transcript.trim();
        if (res.isFinal) {
          if (txt) { const t1 = ahora(), t0 = inicio ?? t1 - Math.max(1, txt.split(' ').length * .38), item = { t0, t1, texto: txt, en: '' };
            this.lista.push(item); while (this.lista.length > 80) this.lista.shift(); for (const f of this.frases) f(txt);
            /* en cuanto llega la traducción, se cambia el subtítulo (si sigue siendo el último) */
            if (this.ingles !== false) aIngles(txt).then((en) => { if (!en) return; item.en = en; if (this.lista.at(-1) === item) { this.vivo = en; this.en = en; this.es = txt; this.provisional = false; item.t1 = ahora(); this.avisar(); } }); }
          inicio = null;
        } else { parcial += txt + ' '; if (inicio == null) inicio = ahora() - .4; }
        if (res.isFinal) pendiente = ''; 
      }
      /* mientras hablas sale lo que va entendiendo (en gris); al terminar la frase, el inglés */
      pendiente = parcial.trim();
      const u = this.lista.at(-1);
      if (parcial.trim()) { this.vivo = parcial.trim(); this.es = this.vivo; this.provisional = true; } else { this.vivo = u && ahora() - u.t1 < 3 ? (u.en || u.texto) : ''; this.es = u ? u.texto : ''; this.en = u?.en || ''; this.provisional = !u?.en; }
      this.avisar();
    };
    /* que nunca se quede callado (Carlos: «dejó de traducir»): Chrome lo corta solo cada tanto o por un error de red.
       Sólo se rinde si le negaron el micrófono; con cualquier otra cosa se vuelve a prender, esperando un poco más
       cada vez, y si en 25 s no oyó nada, se reinicia de cero. */
    r.onstart = () => { this.ultimo = ahora(); };
    r.onerror = (e) => { this.error = e.error;
      /* «no me dejan» sólo es de verdad si pasa con la ventana al frente y antes de haber oído algo; con la ventana atrás
         (Carlos: «se cortan si abro otra ventana») es Chrome pausándolo: se reintenta y se reinicia al volver */
      const alFrente = !document.hidden && document.hasFocus();
      if ((e.error === 'not-allowed' || e.error === 'service-not-allowed') && alFrente && !this.oyoAlgo) this.apagado = true;
      else if (e.error !== 'no-speech' && e.error !== 'aborted') this.fallas = (this.fallas || 0) + 1; };
    r.onend = () => {
      if (pendiente) { const txt = pendiente; pendiente = ''; r.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: txt }], { isFinal: true })] }); }
      if (this.apagado || this.parado || this.r !== r) return;
      if (ios && !this.fallas) { try { r.start(); return; } catch {} } const espera = Math.min(15000, 300 * 2 ** Math.min(6, this.fallas || 0)); setTimeout(() => { if (this.r === r && !this.parado) { try { r.start(); } catch { this.nuevo(idioma); } } }, espera); };
    try { r.start(); } catch {}
    this.ultimo = ahora();
    if (!this.oyendoVentana) { this.oyendoVentana = true;
      const volver = () => { if (!this.parado && (!this.apagado || this.oyoAlgo)) { this.apagado = false; this.fallas = 0; this.ultimo = ahora(); this.nuevo(idioma); } };
      addEventListener('focus', volver); document.addEventListener('visibilitychange', () => { if (!document.hidden) volver(); }); }
    clearInterval(this.guardia); this.guardia = setInterval(() => { if (!this.apagado && !this.parado && ahora() - (this.ultimo || 0) > 25) { this.ultimo = ahora(); this.nuevo(idioma); } }, 5000);
    /* el último subtítulo se borra solo a los 4 s de silencio */
    clearInterval(this.reloj); this.reloj = setInterval(() => { const u = this.lista.at(-1); if ((this.vivo || this.es) && u && (this.vivo === u.texto || this.vivo === u.en) && ahora() - u.t1 > 4) { this.vivo = ''; this.es = ''; this.en = ''; this.avisar(); } }, 500);
    return true;
  }
  /** Tira el reconocedor y arranca uno nuevo (cuando el viejo se trabó). */
  nuevo(idioma) { const v = this.r; this.r = null; try { v?.abort(); } catch {} this.iniciar(idioma); }
  parar() { this.parado = true; clearInterval(this.reloj); clearInterval(this.guardia); try { this.r?.stop(); } catch {} }
}
