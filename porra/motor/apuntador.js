/* EL APUNTADOR DENTRO DE PORRA (Carlos, 16 dic: «el apuntador… mejóralo y ponlo con efectos de sonido en porra»).
   Pegas tu guion; arriba de la pantalla va el renglón que toca y el que sigue, y avanza solo mientras hablas (con el
   mismo reconocimiento de voz de los subtítulos). Las marcas entre corchetes hacen algo justo cuando llegas a ellas,
   como en el Apuntador ([sonido: …] [emoji: …]) y además todo lo de Porra:
     [sonido: bonk|pat|laser|sub|bits|seguir|regalo|whoosh|pop]  [meme] [meme: risa]  [fuego] [espacio] [sin fondo]
     [matrix] [fiesta] [cabeza]  [clip] [emojis] [bits] [encuesta] [sorteo] [créditos] [raid]  [emoji: 😂] */
const limpia = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zñ0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

export class Apuntador {
  constructor({ escena, director }) { this.escena = escena; this.director = director; this.el = null; this.cargar(''); }
  /** Parte el guion en palabras; cada marca queda pegada a la palabra en la que se dispara. */
  cargar(texto) {
    this.palabras = []; this.marcas = []; this.pos = 0; this.hechas = new Set();
    for (const linea of (texto || '').split('\n')) {
      const partes = linea.split(/(\[[^\]]+\])/);
      for (const p of partes) {
        if (/^\[.+\]$/.test(p)) { this.marcas.push({ en: this.palabras.length, que: p.slice(1, -1).trim() }); continue; }
        for (const w of p.split(/\s+/).filter(Boolean)) this.palabras.push({ w, k: limpia(w)[0] || '' });
      }
      if (this.palabras.length) this.palabras[this.palabras.length - 1].fin = true;
    }
    this.pintar();
  }
  get activo() { return this.palabras.length > 0; }
  /** Lo que vas diciendo: busca adelante dónde vas (las últimas palabras dichas) y avanza. */
  oir(frase) {
    if (!this.activo) return; const dichas = limpia(frase).slice(-4); if (!dichas.length) return;
    const desde = this.pos, hasta = Math.min(this.palabras.length, this.pos + 40); let mejor = -1, puntos = 0;
    for (let i = desde; i < hasta; i++) {
      let p = 0; for (let j = 0; j < dichas.length; j++) { const w = this.palabras[i - dichas.length + 1 + j]; if (w && w.k === dichas[j]) p++; }
      if (p > puntos || (p === puntos && p > 0 && i > mejor)) { puntos = p; mejor = i; }
    }
    if (mejor >= 0 && puntos >= Math.min(2, dichas.length)) { this.pos = mejor + 1; this.disparar(); this.pintar(); }
  }
  /** Las marcas que ya quedaron atrás se disparan una vez. */
  disparar() {
    for (const [i, m] of this.marcas.entries()) if (m.en <= this.pos && !this.hechas.has(i)) { this.hechas.add(i); this.hacer(m.que); }
    if (this.pos >= this.palabras.length) setTimeout(() => { this.escena.sonido('sub'); }, 300);
  }
  hacer(q) {
    const e = this.escena, d = this.director, s = d.stream, [cmd, arg = ''] = q.split(':').map((x) => x.trim()), c = cmd.toLowerCase();
    const fondos = { fuego: 'fuego', espacio: 'espacio', 'sin fondo': 'nada', matrix: 'matrix', fiesta: 'disco' };
    if (c === 'sonido') return e.sonido(arg.toLowerCase() || 'pop');
    if (c === 'meme') return s?.meme(arg || 'random');
    if (fondos[c]) return e.fondo(fondos[c], 10);
    if (c === 'cabeza') return e.deCabeza(8);
    if (c === 'clip') return d.hacer({ tipo: 'cualquiera', t: performance.now() / 1000 - 3, forzar: true, sinIA: true });
    if (c === 'emojis') return s?.muro();
    if (c === 'bits') return s?.bits(d.comunidad.alguien());
    if (c === 'encuesta') return d.comunidad?.encuesta();
    if (c === 'sorteo') return d.comunidad?.sorteo();
    if (c === 'raid') return d.comunidad?.cambioAudiencia();
    if (c === 'créditos' || c === 'creditos') return s?.creditos();
    if (c === 'emoji') return d.comunidad?.decir(d.comunidad.alguien(), [arg.repeat(3), '']);
    if (c === 'bonk') return e.bonk(); if (c === 'pat') return e.pat();
  }
  /** La franja de arriba: lo ya dicho tenue, la palabra que sigue resaltada, y el renglón siguiente. Se crea una vez. */
  pintar() {
    if (!this.activo) { this.el?.remove(); this.el = null; return; }
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'p-apuntador'; this.el.innerHTML = '<div class="ya"></div><div class="va"></div>'; document.body.appendChild(this.el); }
    let ini = this.pos; while (ini > 0 && !this.palabras[ini - 1].fin) ini--;
    let fin = this.pos; while (fin < this.palabras.length && !this.palabras[fin].fin) fin++;
    const renglon = this.palabras.slice(ini, fin + 1), sig = []; for (let i = fin + 1; i < this.palabras.length && sig.length < 14; i++) { sig.push(this.palabras[i].w); if (this.palabras[i].fin) break; }
    const ya = this.el.firstChild; ya.replaceChildren(...renglon.map((p, i) => { const s = document.createElement('span'); s.textContent = p.w + ' '; if (ini + i < this.pos) s.className = 'dicho'; else if (ini + i === this.pos) s.className = 'toca'; return s; }));
    this.el.lastChild.textContent = sig.join(' ');
  }
}
