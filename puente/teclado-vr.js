/* PUENTE · EL TECLADO DEL CONTROL (10 dic, Carlos: «en caso de querer escribir, que salga un teclado y pueda yo escribir con la
   cruceta del control, moverme dentro del teclado, y con X o con gatillo seleccionar la letra y que se escriba»).
   En VR sale DOS veces (una por ojo, para el visor); en los demás modos, una sola abajo.
     Cruceta o palanca izquierda = moverte · A / X / gatillo derecho = escribir la letra · B = borrar · Y = cerrar
     Start = Enter · gatillo izquierdo = mayúsculas · L1 / R1 = mover el cursor de la PC a la izquierda / derecha */

const FILAS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ñ'],
  [{ k: 'mayus', t: '⇧' }, 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
  [{ k: '@', t: '@' }, { k: '?', t: '?' }, { k: 'espacio', t: 'espacio', s: 4 }, { k: 'borrar', t: '⌫', s: 2 }, { k: 'enter', t: '⏎', s: 2 }],
].map((f) => { let c = 0; return f.map((x) => { const o = typeof x === 'string' ? { k: x, t: x, s: 1 } : { s: 1, ...x }; o.c0 = c; c += o.s; return o; }); });

export function crearTecladoVR(raiz, { escribir, tecla }){
  const caja = document.createElement('div'); caja.className = 'tv'; raiz.append(caja);
  let abierto = false, f = 1, i = 0, mayus = false, texto = '', estereo = false;
  function pintar(){
    const hacerUno = () => {
      const o = document.createElement('div'); o.className = 'tv-teclado';
      const ver = document.createElement('div'); ver.className = 'tv-texto'; ver.textContent = texto.slice(-34) || 'Escribe con la cruceta y A';
      o.append(ver);
      FILAS.forEach((fila, a) => { const r = document.createElement('div'); r.className = 'tv-fila';
        fila.forEach((x, b) => { const k = document.createElement('span'); k.className = 'tv-k' + (a === f && b === i ? ' si' : '') + (x.k === 'mayus' && mayus ? ' on' : '');
          k.style.gridColumn = `span ${x.s}`; k.textContent = x.k.length === 1 && mayus ? x.t.toUpperCase() : x.t; r.append(k); });
        o.append(r); });
      const ay = document.createElement('div'); ay.className = 'tv-ayuda'; ay.textContent = 'A/X escribir · B borrar · Start Enter · Y cerrar'; o.append(ay);
      return o;
    };
    caja.classList.toggle('estereo', estereo);
    caja.replaceChildren(...(estereo ? [hacerUno(), hacerUno()] : [hacerUno()]));
  }
  /* arriba/abajo: la tecla de la otra fila que queda debajo del centro de ésta */
  function mover(df, di){
    if(df){
      const centro = FILAS[f][i].c0 + FILAS[f][i].s / 2;
      f = (f + df + FILAS.length) % FILAS.length;
      i = FILAS[f].findIndex((x) => centro >= x.c0 && centro < x.c0 + x.s + .001); if(i < 0) i = FILAS[f].length - 1;
    }
    if(di) i = (i + di + FILAS[f].length) % FILAS[f].length;
    pintar();
  }
  function apretar(){
    const x = FILAS[f][i];
    if(x.k === 'mayus'){ mayus = !mayus; }
    else if(x.k === 'borrar'){ tecla('Backspace'); texto = texto.slice(0, -1); }
    else if(x.k === 'enter'){ tecla('Enter'); texto = ''; }
    else { const c = x.k === 'espacio' ? ' ' : mayus ? x.k.toUpperCase() : x.k; escribir(c); texto += c; if(mayus && x.k.length === 1) mayus = false; }
    caja.classList.remove('pum'); void caja.offsetWidth; caja.classList.add('pum');
    pintar();
  }
  /* el control: se llama cada cuadro con el gamepad; repite al mantener (350 ms, luego cada 90 ms) */
  let antes = [], rep = { d: '', t: 0 }, primero = false;
  function pad(p, ahora = performance.now()){
    const b = (n) => !!(p.buttons[n]?.pressed || p.buttons[n]?.value > .5);
    /* el primer cuadro sólo apunta qué está apretado (el botón que abrió el teclado no cuenta como toque) */
    if(primero){ primero = false; antes = p.buttons.map((x) => !!(x?.pressed || x?.value > .5)); return; }
    const nuevo = (n) => b(n) && !antes[n];
    const dz = (x) => Math.abs(x || 0) > .55 ? Math.sign(x) : 0;
    const dir = b(12) || dz(p.axes[1]) < 0 ? 'ar' : b(13) || dz(p.axes[1]) > 0 ? 'ab' : b(14) || dz(p.axes[0]) < 0 ? 'iz' : b(15) || dz(p.axes[0]) > 0 ? 'de' : '';
    if(dir && (dir !== rep.d || ahora >= rep.t)){
      rep = { d: dir, t: ahora + (dir !== rep.d ? 350 : 90) };
      mover(dir === 'ar' ? -1 : dir === 'ab' ? 1 : 0, dir === 'iz' ? -1 : dir === 'de' ? 1 : 0);
    } else if(!dir) rep.d = '';
    if(nuevo(0) || nuevo(2) || nuevo(7)) apretar();
    if(nuevo(1)){ tecla('Backspace'); texto = texto.slice(0, -1); pintar(); }
    if(nuevo(9)){ tecla('Enter'); texto = ''; pintar(); }
    if(nuevo(6) || nuevo(10)){ mayus = !mayus; pintar(); }
    if(nuevo(4)) tecla('Izquierda');
    if(nuevo(5)) tecla('Derecha');
    const cerrar = nuevo(3);
    antes = p.buttons.map((x) => !!(x?.pressed || x?.value > .5));
    if(cerrar) poner(false);
  }
  function poner(si, en3d = estereo){
    abierto = si; estereo = en3d; caja.classList.toggle('si', si);
    if(si){ pintar(); antes = []; rep = { d: '', t: 0 }; primero = true; }
  }
  return { pad, poner, get abierto(){ return abierto; }, set estereo(v){ if(v !== estereo){ estereo = v; if(abierto) pintar(); } },
    /* para las pruebas */ get pos(){ return [f, i]; }, get texto(){ return texto; } };
}
