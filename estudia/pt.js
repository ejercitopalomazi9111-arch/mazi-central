/* Estudia · Packet Tracer: el simulador de consola Cisco, la calculadora de IP y los juegos.
   Cada pieza se arma una sola vez; los toques sólo cambian clases y textos. */
(() => {
  const { $, $$, ico, sumar, fiesta, leer, guardar, esc } = window.E;

  /* ══════════ utilidades de IP ══════════ */
  const aNum = ip => { const p = ip.trim().split('.'); if (p.length !== 4) return null; let n = 0; for (const x of p) { if (!/^\d{1,3}$/.test(x) || +x > 255) return null; n = n * 256 + +x; } return n >>> 0; };
  const aIP = n => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.');
  const mascara = p => p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0;
  const prefijoDe = m => { const n = aNum(m); if (n === null) return null; const b = n.toString(2).padStart(32, '0'); if (!/^1*0*$/.test(b)) return null; return b.indexOf('0') === -1 ? 32 : b.indexOf('0'); };
  const redDe = (ip, p) => (ip & mascara(p)) >>> 0;
  const bcast = (ip, p) => (redDe(ip, p) | (~mascara(p) >>> 0)) >>> 0;

  /* ══════════ IPv6 ══════════ */
  function v6Expandir(s) {
    s = s.trim().toLowerCase().replace(/\/\d+$/, '');
    if (!/^[0-9a-f:]+$/.test(s) || (s.match(/::/g) || []).length > 1) return null;
    let g;
    if (s.includes('::')) { const [a, b] = s.split('::'); const A = a ? a.split(':') : [], B = b ? b.split(':') : []; const faltan = 8 - A.length - B.length; if (faltan < 1) return null; g = [...A, ...Array(faltan).fill('0'), ...B]; }
    else g = s.split(':');
    if (g.length !== 8 || g.some(x => !/^[0-9a-f]{1,4}$/.test(x))) return null;
    return g.map(x => x.padStart(4, '0'));
  }
  function v6Comprimir(g) {
    const c = g.map(x => x.replace(/^0+(?=.)/, ''));
    let mejor = -1, largo = 0;
    for (let i = 0; i < 8;) { if (c[i] === '0') { let j = i; while (j < 8 && c[j] === '0') j++; if (j - i > largo && j - i >= 2) { mejor = i; largo = j - i; } i = j; } else i++; }
    if (mejor < 0) return c.join(':');
    const izq = c.slice(0, mejor).join(':'), der = c.slice(mejor + largo).join(':');
    return izq + '::' + der;
  }

  /* ══════════ dibujitos de red (SVG con iconos de Lucide) ══════════ */
  function diagrama(el) {
    const d = JSON.parse(el.dataset.red);
    const W = 360, H = d.alto || 230;
    const pos = n => [n.x / 100 * W, n.y / 100 * H];
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d.titulo || 'Diagrama de red')}">`;
    for (const [a, b, c, tipo] of d.cables || []) {
      const [x1, y1] = pos(d.nodos[a]), [x2, y2] = pos(d.nodos[b]);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c || '#14213D'}" stroke-width="3" ${tipo === 'cruzado' ? 'stroke-dasharray="7 6"' : ''} stroke-linecap="round"/>`;
      if (d.focos !== false) { const fx = x1 + (x2 - x1) * .16, fy = y1 + (y2 - y1) * .16, gx = x2 - (x2 - x1) * .16, gy = y2 - (y2 - y1) * .16; s += `<circle cx="${fx}" cy="${fy}" r="4" fill="#2EBD6B"/><circle cx="${gx}" cy="${gy}" r="4" fill="#2EBD6B"/>`; }
    }
    for (const n of d.nodos) {
      const [x, y] = pos(n); const r = n.r || 22;
      s += `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${n.color || '#1593E6'}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3" transform="translate(0 2)"/>`;
      s += `<g transform="translate(${x - 12} ${y - 12})" color="#fff">${ico(n.ico || 'monitor').replace('<svg ', '<svg width="24" height="24" ')}</g>`;
      if (n.t) s += `<text x="${x}" y="${y + r + 14}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14213D" font-family="ui-rounded,system-ui,sans-serif">${esc(n.t)}</text>`;
      if (n.t2) s += `<text x="${x}" y="${y + r + 27}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#55617A" font-family="ui-monospace,Menlo,monospace">${esc(n.t2)}</text>`;
    }
    el.innerHTML = s + '</svg>';
  }

  /* ══════════ la pantalla de Packet Tracer, por zonas ══════════ */
  function interfaz(el) {
    const Z = {
      menu: ['Barra de menú', 'Arriba de todo: File, Edit, Options, View, Tools, Extensions, Window y Help. En File guardas tu práctica (.pkt). En Extensions vive el «Builder Code Editor».'],
      herr: ['Herramientas', 'Los botones rápidos: seleccionar, inspeccionar (lupa), borrar (bote), notas, dibujar, y los sobrecitos para mandar un paquete de prueba (PDU) de una PC a otra.'],
      area: ['Área de trabajo', 'El lienzo blanco. Aquí arrastras los aparatos y los unes con cables. Arriba a la izquierda eliges la vista «Logical» (la normal) o «Physical».'],
      tipos: ['Tipos de aparato', 'Abajo a la izquierda. Primero eliges el grupo: «Network Devices» (routers, switches), «End Devices» (PCs, servidores), «Connections» (cables)…'],
      modelos: ['Modelos', 'Junto a los tipos. Ya que elegiste el grupo, aquí sale cada modelo: el switch 2960, el router 1941, la PC, el Server… Lo arrastras al área de trabajo.'],
      modo: ['Tiempo real / Simulación', 'Abajo a la derecha. «Realtime» es la red funcionando normal. «Simulation» la pone en cámara lenta para ver cada paquete viajar: así se demuestra lo de TCP en la tarea.'],
    };
    el.innerHTML = `<div class="pt-ventana">
      <button data-z="menu" class="z z-menu"><span>File · Edit · Options · View · Tools · Extensions</span></button>
      <button data-z="herr" class="z z-herr">${['mouse-pointer-2', 'search', 'trash', 'sticky-note', 'mail'].map(n => ico(n)).join('')}</button>
      <button data-z="area" class="z z-area">${ico('monitor')}<i class="lin"></i>${ico('router')}<i class="lin"></i>${ico('monitor')}<span>Área de trabajo</span></button>
      <div class="z-abajo">
        <button data-z="tipos" class="z z-tipos">${['router', 'monitor', 'cable', 'zap'].map(n => ico(n)).join('')}</button>
        <button data-z="modelos" class="z z-modelos"><b>2960</b><b>1941</b><b>PC</b><b>Server</b></button>
        <button data-z="modo" class="z z-modo"><b>Realtime</b><b>Simulation</b></button>
      </div></div>
      <div class="aviso info pt-info">${ico('hand')}<span>Toca una parte de la pantalla de arriba para ver para qué sirve.</span></div>`;
    const info = $('.pt-info', el); const vistas = new Set(leer('zonas', []));
    $$('.z', el).forEach(b => {
      b.type = 'button';
      b.onclick = () => {
        $$('.z', el).forEach(x => x.classList.toggle('activo', x === b));
        const [t, d] = Z[b.dataset.z];
        info.innerHTML = `${ico('lightbulb')}<span><b></b> </span>`;
        info.querySelector('b').textContent = t + ':'; info.lastChild.append(d);
        vistas.add(b.dataset.z); guardar('zonas', [...vistas]);
        if (vistas.size === 6) sumar('zonas', 20, b);
      };
    });
  }

  /* ══════════ ¿qué cable va? ══════════ */
  const CABLES = {
    directo: ['Cobre directo', 'Copper Straight-Through', 'Raya negra'],
    cruzado: ['Cobre cruzado', 'Copper Cross-Over', 'Raya negra punteada'],
    consola: ['Consola', 'Console', 'Raya azul clarito'],
    serial: ['Serial', 'Serial DCE / DTE', 'Raya roja (con reloj)'],
  };
  const RONDAS = [
    ['monitor', 'PC', 'ethernet-port', 'Switch', 'directo', 'Aparatos DIFERENTES (PC con switch) van con directo.'],
    ['ethernet-port', 'Switch', 'router', 'Router', 'directo', 'Switch con router también son diferentes: directo.'],
    ['monitor', 'PC', 'monitor', 'PC', 'cruzado', 'Dos aparatos IGUALES (PC con PC) van con cruzado.'],
    ['ethernet-port', 'Switch', 'ethernet-port', 'Switch', 'cruzado', 'Switch con switch: iguales, entonces cruzado.'],
    ['monitor', 'PC', 'router', 'Router', 'cruzado', 'Truco raro pero cierto: PC con router va CRUZADO (los dos «hablan» igual).'],
    ['monitor', 'PC (puerto RS-232)', 'router', 'Router (puerto Console)', 'consola', 'Para entrar a configurar un router o switch desde la Terminal de la PC: cable de consola.'],
    ['router', 'Router (Serial)', 'router', 'Router (Serial)', 'serial', 'Entre dos routers lejanos con puertos Serial: cable serial.'],
    ['server', 'Server', 'ethernet-port', 'Switch', 'directo', 'Server y switch son diferentes: directo.'],
  ];
  function juegoCables(el) {
    let r = 0, puntos = 0, bloqueado = false;
    el.innerHTML = `<div class="jc-esc"><div class="jc-ap"><span class="jc-c">${ico('monitor')}</span><b></b></div><div class="jc-linea"><i></i></div><div class="jc-ap"><span class="jc-c">${ico('router')}</span><b></b></div></div>
      <p class="jc-preg"><b>Ronda <span class="jc-n">1</span> de ${RONDAS.length}.</b> ¿Qué cable conectas?</p>
      <div class="jc-ops">${Object.entries(CABLES).map(([k, [n, en, c]]) => `<button type="button" data-c="${k}" class="jc-op jc-${k}"><i></i><span><b>${n}</b><small>${en} · ${c}</small></span></button>`).join('')}</div>
      <div class="aviso jc-fb" hidden></div>
      <div class="fila-btn"><button type="button" class="btn chico jc-sig" hidden>Siguiente ${ico('arrow-right')}</button></div>`;
    const [a1, a2] = $$('.jc-ap', el), fb = $('.jc-fb', el), sig = $('.jc-sig', el), lin = $('.jc-linea i', el);
    function pintar() {
      const [i1, t1, i2, t2] = RONDAS[r];
      a1.querySelector('.jc-c').innerHTML = ico(i1); a1.querySelector('b').textContent = t1;
      a2.querySelector('.jc-c').innerHTML = ico(i2); a2.querySelector('b').textContent = t2;
      $('.jc-n', el).textContent = r + 1; fb.hidden = true; sig.hidden = true; lin.className = '';
      $$('.jc-op', el).forEach(b => b.classList.remove('bien', 'mal')); bloqueado = false;
    }
    $$('.jc-op', el).forEach(b => b.onclick = () => {
      if (bloqueado) return;
      const ok = b.dataset.c === RONDAS[r][4];
      b.classList.add(ok ? 'bien' : 'mal');
      fb.hidden = false; fb.className = 'aviso jc-fb ' + (ok ? 'si' : 'no');
      fb.innerHTML = ico(ok ? 'check' : 'x') + '<span></span>'; fb.lastChild.textContent = (ok ? '¡Bien! ' : 'Casi. ') + RONDAS[r][5];
      if (ok) { bloqueado = true; puntos++; lin.className = 'jc-' + b.dataset.c; sig.hidden = false; sumar('cable-' + r, 5, b); }
    });
    sig.onclick = () => {
      if (r < RONDAS.length - 1) { r++; pintar(); }
      else { fb.className = 'aviso jc-fb si'; fb.innerHTML = ico('trophy') + '<span>¡Terminaste las 8 rondas! Ya sabes elegir cable como pro.</span>'; sig.hidden = true; fiesta(); sumar('cables-todo', 20, sig); }
    };
    pintar();
  }

  /* ══════════ calculadora de IP ══════════ */
  function calcIP(el) {
    el.innerHTML = `<div class="dosc"><label class="campo"><span>Dirección IP</span><input class="ci-ip" inputmode="decimal" value="192.168.1.10" autocomplete="off" spellcheck="false"></label>
      <label class="campo"><span>Prefijo: <b class="ci-p">/24</b> · máscara <b class="ci-m">255.255.255.0</b></span><input class="ci-r" type="range" min="8" max="30" value="24"></label></div>
      <div class="ci-bits" aria-hidden="true"></div>
      <div class="ci-res"></div>`;
    const ip = $('.ci-ip', el), rg = $('.ci-r', el), bits = $('.ci-bits', el), res = $('.ci-res', el);
    const etiquetas = [['Red (el «apellido»)', 'red'], ['Primera PC posible', 'pri'], ['Última PC posible', 'ult'], ['Broadcast (a todos)', 'bc'], ['PCs que caben', 'n'], ['Máscara', 'm']];
    res.innerHTML = etiquetas.map(([t, k]) => `<div class="ci-c ci-${k}"><small>${t}</small><b></b></div>`).join('');
    for (let o = 0; o < 4; o++) { const g = document.createElement('span'); g.className = 'oct'; for (let k = 0; k < 8; k++) g.append(document.createElement('i')); bits.append(g); }
    const casillas = $$('i', bits);
    function calc() {
      const p = +rg.value; const n = aNum(ip.value);
      $('.ci-p', el).textContent = '/' + p; $('.ci-m', el).textContent = aIP(mascara(p));
      ip.classList.toggle('mal', n === null);
      const pone = (k, v) => { const b = $('.ci-' + k + ' b', el); if (b.textContent !== v) b.textContent = v; };
      if (n === null) { etiquetas.forEach(([, k]) => pone(k, '—')); return; }
      const r = redDe(n, p), b = bcast(n, p);
      pone('red', aIP(r)); pone('pri', aIP(r + 1)); pone('ult', aIP(b - 1)); pone('bc', aIP(b));
      pone('n', (2 ** (32 - p) - 2).toLocaleString('es-MX')); pone('m', aIP(mascara(p)));
      const s = n.toString(2).padStart(32, '0');
      casillas.forEach((c, k) => { c.textContent = s[k]; c.className = k < p ? 'r' : 'h'; });
    }
    ip.oninput = calc; rg.oninput = () => { calc(); if (+rg.value !== 24) sumar('calc-ip', 10, rg); };
    calc();
  }

  /* ══════════ ¿están en la misma red? ══════════ */
  function mismaRed(el) {
    el.innerHTML = `<div class="dosc"><label class="campo"><span>PC 1</span><input class="mr-a" value="192.168.1.10" inputmode="decimal" spellcheck="false"></label>
      <label class="campo"><span>PC 2</span><input class="mr-b" value="192.168.2.20" inputmode="decimal" spellcheck="false"></label>
      <label class="campo"><span>Máscara de las dos</span><input class="mr-m" value="255.255.255.0" inputmode="decimal" spellcheck="false"></label></div>
      <div class="aviso mr-r"></div>`;
    const a = $('.mr-a', el), b = $('.mr-b', el), m = $('.mr-m', el), r = $('.mr-r', el);
    let veces = 0;
    function ver() {
      const A = aNum(a.value), B = aNum(b.value), p = prefijoDe(m.value);
      [a, b].forEach((x, k) => x.classList.toggle('mal', (k ? B : A) === null)); m.classList.toggle('mal', p === null);
      if (A === null || B === null || p === null) { r.className = 'aviso info mr-r'; r.innerHTML = ico('info') + '<span>Escribe IPs completas (4 números del 0 al 255 con puntos).</span>'; return; }
      const si = redDe(A, p) === redDe(B, p);
      r.className = 'aviso mr-r ' + (si ? 'si' : 'no');
      r.innerHTML = ico(si ? 'check' : 'x') + '<span></span>';
      r.lastChild.textContent = si ? `¡Sí! Las dos son de la red ${aIP(redDe(A, p))}. Se hacen ping sin router.`
        : `No. PC 1 es de la red ${aIP(redDe(A, p))} y PC 2 de la ${aIP(redDe(B, p))}. Para hablarse necesitan un ROUTER (y su gateway).`;
      if (++veces === 4) sumar('misma-red', 10, r);
    }
    [a, b, m].forEach(x => x.oninput = ver); ver();
  }

  /* ══════════ ventanita «IP Configuration» de la PC ══════════ */
  function formPC(el) {
    const d = el.dataset; const red = aNum(d.red), p = +d.p, gw = d.gw, ocupadas = (d.ocupadas || '').split(',').filter(Boolean);
    el.innerHTML = `<div class="ventana"><div class="titulo"><i></i><i></i><i></i>${esc(d.pc || 'PC0')} · Desktop › IP Configuration</div><div class="cuerpo">
      <p class="fp-tarea"></p>
      <label class="campo"><span>IPv4 Address</span><input class="fp-ip" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="0.0.0.0"></label>
      <label class="campo"><span>Subnet Mask</span><input class="fp-m" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="0.0.0.0"></label>
      <label class="campo"><span>Default Gateway</span><input class="fp-gw" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="0.0.0.0"></label>
      <button type="button" class="btn verde fp-ok">${ico('check')} Revisar</button>
      <div class="aviso fp-r" hidden></div></div></div>`;
    $('.fp-tarea', el).textContent = d.tarea;
    const ip = $('.fp-ip', el), m = $('.fp-m', el), g = $('.fp-gw', el), r = $('.fp-r', el);
    $('.fp-ok', el).onclick = (e) => {
      const errores = [];
      const I = aNum(ip.value), M = prefijoDe(m.value), G = aNum(g.value);
      const okM = M === p; m.classList.toggle('bien', okM); m.classList.toggle('mal', !okM);
      if (!okM) errores.push(`La máscara de esta red es ${aIP(mascara(p))}.`);
      let okI = I !== null && redDe(I, p) === red && I !== red && I !== bcast(red, p) && aIP(I) !== gw && !ocupadas.includes(aIP(I));
      if (I === null) errores.push('La IP no está completa.');
      else if (redDe(I, p) !== red) errores.push(`Esa IP no es de la red ${aIP(red)}: los primeros números deben ser iguales.`);
      else if (I === red) errores.push('Esa es la dirección de la RED, no se le da a una PC.');
      else if (I === bcast(red, p)) errores.push('Esa es la de broadcast (la última), no se le da a una PC.');
      else if (aIP(I) === gw) errores.push('Esa ya es del router (gateway). Usa otra.');
      else if (ocupadas.includes(aIP(I))) errores.push('Esa IP ya la tiene otra PC. Si se repite, ninguna de las dos funciona bien.');
      ip.classList.toggle('bien', okI); ip.classList.toggle('mal', !okI);
      const okG = (gw ? G !== null && aIP(G) === gw : g.value.trim() === '' || G !== null);
      g.classList.toggle('bien', okG); g.classList.toggle('mal', !okG);
      if (!okG) errores.push(`El gateway es la IP del router de tu red: ${gw}.`);
      r.hidden = false; r.className = 'aviso fp-r ' + (errores.length ? 'no' : 'si');
      r.innerHTML = ico(errores.length ? 'x' : 'party-popper') + '<span></span>';
      r.lastChild.textContent = errores.length ? errores.join(' ') : '¡Quedó! Así se configura en Packet Tracer de verdad.';
      if (!errores.length) { sumar('pc-' + (el.id || d.pc), 20, e.currentTarget); }
    };
  }

  /* ══════════ IPv6: largo ⇄ corto ══════════ */
  function ipv6(el) {
    el.innerHTML = `<label class="campo"><span>Escribe una IPv6 (larga o corta)</span><input class="v6-i" value="2001:0DB8:0000:0001:0000:0000:0000:0001" spellcheck="false" autocapitalize="off" autocomplete="off"></label>
      <div class="v6-c"><small>Larga (completa)</small><b class="v6-l"></b></div><div class="v6-c"><small>Corta (como se escribe)</small><b class="v6-s"></b></div><div class="aviso v6-r"></div>`;
    const i = $('.v6-i', el); let veces = 0;
    const ver = () => {
      const g = v6Expandir(i.value); const r = $('.v6-r', el);
      i.classList.toggle('mal', !g);
      $('.v6-l', el).textContent = g ? g.join(':').toUpperCase() : '—';
      $('.v6-s', el).textContent = g ? v6Comprimir(g).toUpperCase() : '—';
      r.className = 'aviso v6-r ' + (g ? 'si' : 'no');
      r.innerHTML = ico(g ? 'check' : 'x') + '<span></span>';
      r.lastChild.textContent = g ? 'Reglas: 1) quita los ceros de ADELANTE de cada bloque; 2) UNA sola vez, cambia el tramo más largo de bloques en cero por «::».' : 'Así no es válida: son 8 bloques de hasta 4 caracteres (0-9 y A-F) separados por «:», y «::» sólo una vez.';
      if (g && ++veces === 4) sumar('ipv6', 10, r);
    };
    i.oninput = ver; ver();
  }

  /* ══════════ acomoda las capas del modelo OSI ══════════ */
  const OSI = [[1, 'Física', 'Cables, luz, bits 0 y 1', 'Bits'], [2, 'Enlace de datos', 'MAC, switch, Ethernet', 'Trama'], [3, 'Red', 'Direcciones IP, router', 'Paquete'], [4, 'Transporte', 'TCP, UDP, puertos', 'Segmento'], [5, 'Sesión', 'Abre y cierra la plática', 'Datos'], [6, 'Presentación', 'Formato y cifrado (JPG, SSL)', 'Datos'], [7, 'Aplicación', 'HTTP, DNS, FTP, correo', 'Datos']];
  function osi(el) {
    el.innerHTML = `<p class="osi-ins"><b>Toca las capas en orden, de la 1 (abajo) a la 7 (arriba).</b> Truco: «<b>F</b>rida <b>E</b>s <b>R</b>eina, <b>T</b>odo <b>S</b>u <b>P</b>ueblo <b>A</b>plaude».</p>
      <div class="osi-sueltas"></div><ol class="osi-pila" reversed></ol><div class="aviso osi-r" hidden></div>
      <div class="fila-btn"><button type="button" class="btn gris chico osi-otra">${ico('rotate-ccw')} Otra vez</button></div>`;
    const sueltas = $('.osi-sueltas', el), pila = $('.osi-pila', el), r = $('.osi-r', el);
    const botones = OSI.map(([n, nom, ej, pdu]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'osi-b'; b.dataset.n = n; b.innerHTML = `<b></b><small></small>`; b.querySelector('b').textContent = nom; b.querySelector('small').textContent = ej; return b; });
    let sigue = 1;
    function barajar() {
      sigue = 1; r.hidden = true;
      const orden = [...botones].sort(() => Math.random() - .5);
      orden.forEach(b => { b.disabled = false; b.classList.remove('puesta'); b.querySelector('em')?.remove(); sueltas.append(b); });
    }
    botones.forEach(b => b.onclick = () => {
      if (+b.dataset.n === sigue) {
        b.disabled = true; b.classList.add('puesta');
        b.insertAdjacentHTML('afterbegin', `<em>${sigue}</em>`);
        b.querySelector('small').textContent = OSI[sigue - 1][2] + ' · PDU: ' + OSI[sigue - 1][3];
        pila.prepend(b); sigue++;
        if (sigue === 8) { r.hidden = false; r.className = 'aviso osi-r si'; r.innerHTML = ico('trophy') + '<span>¡Las 7 en su lugar! Física, Enlace, Red, Transporte, Sesión, Presentación, Aplicación.</span>'; sumar('osi', 25, r); fiesta(); }
      } else { b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude'); r.hidden = false; r.className = 'aviso osi-r no'; r.innerHTML = ico('x') + `<span>Esa no. Sigue la capa ${sigue}: ${OSI[sigue - 1][1]}.</span>`; }
    });
    $('.osi-otra', el).onclick = barajar; barajar();
  }

  /* ══════════ TCP contra UDP, en cámara lenta ══════════ */
  function saludo(el) {
    el.innerHTML = `<div class="tc-esc"><div class="tc-ap"><span>${ico('monitor')}</span><b>PC</b></div><div class="tc-via"><i class="tc-paq"><span></span></i></div><div class="tc-ap"><span>${ico('server')}</span><b>Servidor</b></div></div>
      <div class="fila-btn"><button type="button" class="btn chico tc-tcp">${ico('play')} Ver TCP</button><button type="button" class="btn amarillo chico tc-udp">${ico('play')} Ver UDP</button></div>
      <ol class="tc-log"></ol>`;
    const paq = $('.tc-paq', el), et = $('.tc-paq span', el), log = $('.tc-log', el), via = $('.tc-via', el);
    let corriendo = false, vistos = new Set();
    const TCP = [['SYN', 1, '«¿Platicamos?» La PC pide abrir conexión.'], ['SYN-ACK', -1, '«¡Sí, platicamos!» El servidor acepta.'], ['ACK', 1, '«Va.» Conexión abierta: el SALUDO DE 3 PASOS.'], ['DATOS', 1, 'Ahora sí manda el archivo…'], ['ACK', -1, '…y el servidor confirma que le llegó. Si no confirma, se reenvía.'], ['FIN', 1, 'Al terminar, se despiden y se cierra.']];
    const UDP = [['DATOS', 1, 'UDP no saluda: avienta los datos y ya.'], ['DATOS', 1, 'Otro…'], ['DATOS', 1, 'Éste se perdió en el camino y NADIE avisa.', true], ['DATOS', 1, 'Más rápido, pero sin garantía. Sirve para video en vivo, llamadas, juegos y DNS.']];
    async function correr(pasos, cual, b) {
      if (corriendo) return; corriendo = true; log.replaceChildren();
      el.classList.toggle('udp', cual === 'udp');
      for (const [t, dir, txt, pierde] of pasos) {
        et.textContent = t; const w = via.clientWidth - paq.offsetWidth;
        const a = dir > 0 ? 0 : w, z = dir > 0 ? w : 0;
        const frames = pierde ? [{ transform: `translateX(${a}px)`, opacity: 1 }, { transform: `translateX(${(a + z) / 2}px) scale(.6)`, opacity: 0 }] : [{ transform: `translateX(${a}px)` }, { transform: `translateX(${z}px)` }];
        await paq.animate(frames, { duration: E.quieto ? 1 : (cual === 'udp' ? 650 : 1100), easing: 'ease-in-out', fill: 'forwards' }).finished;
        const li = document.createElement('li'); li.innerHTML = `<b></b> <span></span>`; li.firstChild.textContent = t; li.lastChild.textContent = txt; if (pierde) li.className = 'perdido'; log.append(li);
      }
      vistos.add(cual); if (vistos.size === 2) sumar('tcp-udp', 15, b);
      corriendo = false;
    }
    $('.tc-tcp', el).onclick = e => correr(TCP, 'tcp', e.currentTarget);
    $('.tc-udp', el).onclick = e => correr(UDP, 'udp', e.currentTarget);
  }

  /* ══════════ junta cada servicio con su puerto ══════════ */
  const PUERTOS = [['HTTP', 'Páginas web', '80'], ['HTTPS', 'Web segura', '443'], ['FTP', 'Archivos', '21'], ['SMTP', 'Mandar correo', '25'], ['POP3', 'Bajar correo', '110'], ['DNS', 'Nombres → IP', '53'], ['SSH', 'Consola segura', '22'], ['Telnet', 'Consola sin seguridad', '23']];
  function puertos(el) {
    el.innerHTML = `<p><b>Toca un servicio y luego su puerto.</b></p><div class="pu-cols"><div class="pu-s"></div><div class="pu-p"></div></div><div class="aviso pu-r" hidden></div>
      <div class="fila-btn"><button type="button" class="btn gris chico pu-otra">${ico('rotate-ccw')} Otra vez</button></div>`;
    const S = $('.pu-s', el), P = $('.pu-p', el), r = $('.pu-r', el);
    const bs = PUERTOS.map(([s, d, p]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pu-b'; b.dataset.p = p; b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = s; b.lastChild.textContent = d; return b; });
    const bp = PUERTOS.map(([, , p]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pu-b pu-num'; b.dataset.p = p; b.innerHTML = '<b></b>'; b.firstChild.textContent = p; return b; });
    let elegido = null, juntos = 0;
    function barajar() {
      juntos = 0; elegido = null; r.hidden = true;
      [...bs].sort(() => Math.random() - .5).forEach(b => { b.disabled = false; b.className = 'pu-b'; S.append(b); });
      [...bp].sort(() => Math.random() - .5).forEach(b => { b.disabled = false; b.className = 'pu-b pu-num'; P.append(b); });
    }
    bs.forEach(b => b.onclick = () => { bs.forEach(x => x.classList.toggle('elegido', x === b)); elegido = b; });
    bp.forEach(b => b.onclick = () => {
      if (!elegido) { r.hidden = false; r.className = 'aviso pu-r info'; r.innerHTML = ico('hand') + '<span>Primero toca un servicio (columna izquierda).</span>'; return; }
      if (elegido.dataset.p === b.dataset.p) {
        [elegido, b].forEach(x => { x.disabled = true; x.classList.remove('elegido'); x.classList.add('junto'); });
        elegido = null; juntos++; r.hidden = true;
        if (juntos === PUERTOS.length) { r.hidden = false; r.className = 'aviso pu-r si'; r.innerHTML = ico('trophy') + '<span>¡Todos juntos! Te los sabes.</span>'; sumar('puertos', 25, r); fiesta(); }
      } else { b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude'); r.hidden = false; r.className = 'aviso pu-r no'; r.innerHTML = ico('x') + '<span></span>'; r.lastChild.textContent = `${elegido.firstChild.textContent} no usa el ${b.dataset.p}. Intenta otro.`; }
    });
    $('.pu-otra', el).onclick = barajar; barajar();
  }

  /* ══════════ práctica de formularios de servidor (DNS, correo) ══════════ */
  function formServidor(el) {
    const campos = JSON.parse(el.dataset.campos);
    el.innerHTML = `<div class="ventana"><div class="titulo"><i></i><i></i><i></i>${esc(el.dataset.titulo)}</div><div class="cuerpo"><p class="fs-t"></p>
      ${campos.map((c, k) => c.ops ? `<label class="campo"><span>${esc(c.n)}</span><select data-k="${k}"><option value="">Elige…</option>${c.ops.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>` : `<label class="campo"><span>${esc(c.n)}</span><input data-k="${k}" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${esc(c.ph || '')}"></label>`).join('')}
      <button type="button" class="btn verde fs-ok">${ico('check')} Revisar</button><div class="aviso fs-r" hidden></div></div></div>`;
    $('.fs-t', el).textContent = el.dataset.tarea;
    $('.fs-ok', el).onclick = e => {
      const malos = [];
      campos.forEach((c, k) => {
        const x = el.querySelector(`[data-k="${k}"]`); const v = x.value.trim();
        const ok = c.re ? new RegExp(c.re, 'i').test(v) : v.toLowerCase() === String(c.v).toLowerCase();
        x.classList.toggle('bien', ok); x.classList.toggle('mal', !ok); if (!ok) malos.push(c.ayuda || c.n);
      });
      const r = $('.fs-r', el); r.hidden = false; r.className = 'aviso fs-r ' + (malos.length ? 'no' : 'si');
      r.innerHTML = ico(malos.length ? 'x' : 'party-popper') + '<span></span>';
      r.lastChild.textContent = malos.length ? 'Revisa: ' + malos.join(' · ') : '¡Perfecto! Así se llena en Packet Tracer.';
      if (!malos.length) sumar('fs-' + el.id, 20, e.currentTarget);
    };
  }

  /* ══════════════════════════════════════════════════════════════════
     EL SIMULADOR DE CONSOLA (una versión chiquita del IOS de Cisco)
     ══════════════════════════════════════════════════════════════════ */
  const PROMPT = { user: '>', priv: '#', config: '(config)#', if: '(config-if)#', range: '(config-if-range)#', line: '(config-line)#', vlan: '(config-vlan)#' };
  const INVALIDO = "% Invalid input detected at '^' marker.";

  function nuevoEquipo(tipo) {
    const s = { tipo, hostname: tipo === 'router' ? 'Router' : 'Switch', modo: 'user', ints: {}, vlans: { 1: 'default' }, enableSecret: '', enablePass: '', lineas: { console: {}, vty: {} }, banner: '', ipv6Routing: false, domainLookup: true, cifrado: false, hechos: new Set(), pendiente: null, actual: [] };
    if (tipo === 'switch') {
      for (let k = 1; k <= 24; k++) s.ints['FastEthernet0/' + k] = { vlan: 1, modoSw: 'dynamic auto', apagado: false, desc: '' };
      s.ints['GigabitEthernet0/1'] = { vlan: 1, modoSw: 'dynamic auto', apagado: false, desc: '' };
      s.ints['GigabitEthernet0/2'] = { vlan: 1, modoSw: 'dynamic auto', apagado: false, desc: '' };
      s.ints['Vlan1'] = { apagado: true, ip: '', mask: '', desc: '', svi: true };
    } else {
      s.ints['GigabitEthernet0/0'] = { apagado: true, ip: '', mask: '', desc: '', v6: [] };
      s.ints['GigabitEthernet0/1'] = { apagado: true, ip: '', mask: '', desc: '', v6: [] };
      s.pendiente = { tipo: 'dialogo' };
    }
    return s;
  }
  function nombreInt(s, texto) {
    const t = texto.replace(/\s+/g, '').toLowerCase();
    const m = t.match(/^([a-z]+)(\d+(?:\/\d+)*)$/); if (!m) return null;
    let base = null;
    if (m[1].length && 'fastethernet'.startsWith(m[1])) base = 'FastEthernet';
    else if ('gigabitethernet'.startsWith(m[1])) base = 'GigabitEthernet';
    else if ('vlan'.startsWith(m[1])) base = 'Vlan';
    if (!base) return null;
    const nom = base + m[2];
    if (base === 'Vlan' && s.tipo === 'switch' && /^\d+$/.test(m[2]) && +m[2] >= 1 && +m[2] <= 4094) { if (!s.ints[nom]) s.ints[nom] = { apagado: true, ip: '', mask: '', desc: '', svi: true }; return nom; }
    return s.ints[nom] ? nom : null;
  }
  function rango(s, texto) {
    const lista = [];
    for (const parte of texto.split(',')) {
      const m = parte.replace(/\s+/g, '').toLowerCase().match(/^([a-z]+)(\d+)\/(\d+)(?:-(\d+))?$/); if (!m) return null;
      const a = +m[3], b = m[4] ? +m[4] : a; if (b < a) return null;
      for (let k = a; k <= b; k++) { const n = nombreInt(s, `${m[1]}${m[2]}/${k}`); if (!n) return null; lista.push(n); }
    }
    return lista.length ? lista : null;
  }
  const corto = n => n.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gig');

  /* la tabla de comandos de cada modo: k = palabras clave, h = ayuda, f = qué hace */
  function tablas() {
    const T = {};
    const comunesSub = [
      { k: ['exit'], h: 'Salir al modo anterior', f: (s) => { s.modo = 'config'; s.actual = []; } },
      { k: ['end'], h: 'Regresar al modo privilegiado', f: (s) => { s.modo = 'priv'; s.actual = []; return '\n%SYS-5-CONFIG_I: Configured from console by console'; } },
      { k: ['do'], h: 'Correr un comando del modo #', f: (s, a) => correrEn(s, 'priv', a.join(' ')) },
    ];
    T.user = [
      { k: ['enable'], h: 'Entrar al modo privilegiado (#)', f: (s) => { if (s.enableSecret || s.enablePass) { s.pendiente = { tipo: 'clave' }; return ''; } s.modo = 'priv'; } },
      { k: ['ping'], h: 'Probar si llega a una IP', f: (s, a) => ping(s, a) },
      { k: ['show', 'ip', 'interface', 'brief'], h: 'Ver las interfaces', f: (s) => showIpInt(s) },
      { k: ['exit'], h: 'Cerrar la sesión', f: (s) => { s.pendiente = { tipo: 'regreso' }; return `\n${s.hostname} con0 is now available\n\n\n\n\n\nPress RETURN to get started.`; } },
    ];
    T.priv = [
      { k: ['configure', 'terminal'], h: 'Entrar a configurar', f: (s) => { s.modo = 'config'; return 'Enter configuration commands, one per line.  End with CNTL/Z.'; } },
      { k: ['disable'], h: 'Regresar al modo usuario (>)', f: (s) => { s.modo = 'user'; } },
      { k: ['exit'], h: 'Cerrar la sesión', f: (s) => { s.modo = 'user'; s.pendiente = { tipo: 'regreso' }; return `\n${s.hostname} con0 is now available\n\n\n\n\n\nPress RETURN to get started.`; } },
      { k: ['show', 'running-config'], h: 'Ver TODA la configuración actual', f: (s) => { s.hechos.add('show-run'); return showRun(s); } },
      { k: ['show', 'startup-config'], h: 'Ver la configuración guardada', f: (s) => s.guardada ? showRun(s, true) : 'startup-config is not present' },
      { k: ['show', 'vlan', 'brief'], h: 'Ver las VLAN y sus puertos', f: (s) => { if (s.tipo !== 'switch') return null; s.hechos.add('show-vlan'); return showVlan(s); }, solo: 'switch' },
      { k: ['show', 'mac', 'address-table'], h: 'Ver la tabla de direcciones MAC', f: (s) => { s.hechos.add('show-mac'); return showMac(s); }, solo: 'switch' },
      { k: ['show', 'ip', 'interface', 'brief'], h: 'Ver las interfaces, sus IP y si están arriba', f: (s) => { s.hechos.add('show-ip-int'); return showIpInt(s); } },
      { k: ['show', 'ipv6', 'interface', 'brief'], h: 'Ver las direcciones IPv6', f: (s) => { s.hechos.add('show-ipv6'); return showV6(s); }, solo: 'router' },
      { k: ['copy', 'running-config', 'startup-config'], h: 'Guardar la configuración', f: (s) => { s.pendiente = { tipo: 'copiar' }; return ''; } },
      { k: ['enable'], h: 'Ya estás en el modo privilegiado', f: () => '' },
      { k: ['write', 'memory'], h: 'Guardar la configuración (atajo)', f: (s) => guardarCfg(s) },
      { k: ['write'], h: 'Guardar la configuración (atajo)', f: (s) => guardarCfg(s) },
      { k: ['ping'], h: 'Probar si llega a una IP', f: (s, a) => ping(s, a) },
    ];
    T.config = [
      { k: ['hostname'], h: 'Ponerle nombre al equipo', f: (s, a) => { if (a.length !== 1) return a.length ? INVALIDO : '% Incomplete command.'; if (!/^[A-Za-z][\w-]{0,62}$/.test(a[0])) return '% Hostname contains one or more illegal characters.'; s.hostname = a[0]; } },
      { k: ['enable', 'secret'], h: 'Contraseña cifrada para entrar a #', f: (s, a) => { if (!a.length) return '% Incomplete command.'; s.enableSecret = a.join(' '); } },
      { k: ['enable', 'password'], h: 'Contraseña (sin cifrar) para entrar a #', f: (s, a) => { if (!a.length) return '% Incomplete command.'; s.enablePass = a.join(' '); } },
      { k: ['line', 'console'], h: 'Configurar el puerto de consola', f: (s, a) => { if (a[0] !== '0') return a.length ? INVALIDO : '% Incomplete command.'; s.modo = 'line'; s.actual = ['console']; } },
      { k: ['line', 'vty'], h: 'Configurar el acceso remoto (Telnet/SSH)', f: (s, a) => { if (a.length !== 2 || !/^\d+$/.test(a[0]) || !/^\d+$/.test(a[1])) return '% Incomplete command.'; s.modo = 'line'; s.actual = ['vty']; } },
      { k: ['banner', 'motd'], h: 'Mensaje del día (aviso al entrar)', f: (s, a, crudo) => banner(s, crudo) },
      { k: ['vlan'], h: 'Crear una VLAN', f: (s, a) => { if (a.length !== 1) return '% Incomplete command.'; const n = +a[0]; if (!/^\d+$/.test(a[0]) || n < 1 || n > 4094) return '% Bad VLAN list - character #1 is a non-numeric'; if (!s.vlans[n]) s.vlans[n] = 'VLAN' + String(n).padStart(4, '0'); s.modo = 'vlan'; s.actual = [n]; }, solo: 'switch' },
      { k: ['interface', 'range'], h: 'Configurar varios puertos de un jalón', f: (s, a) => { const l = rango(s, a.join(' ')); if (!l) return INVALIDO; s.modo = 'range'; s.actual = l; } },
      { k: ['interface'], h: 'Entrar a una interfaz (puerto)', f: (s, a) => { if (!a.length) return '% Incomplete command.'; const n = nombreInt(s, a.join(' ')); if (!n) return INVALIDO; s.modo = 'if'; s.actual = [n]; } },
      { k: ['ipv6', 'unicast-routing'], h: 'Que el router enrute IPv6', f: (s) => { s.ipv6Routing = true; }, solo: 'router' },
      { k: ['ip', 'default-gateway'], h: 'Gateway del switch', f: (s, a) => { if (aNum(a[0] || '') === null) return INVALIDO; s.gateway = a[0]; }, solo: 'switch' },
      { k: ['no', 'ip', 'domain-lookup'], h: 'Que no busque palabras mal escritas en internet', f: (s) => { s.domainLookup = false; } },
      { k: ['service', 'password-encryption'], h: 'Cifrar las contraseñas que se ven en show run', f: (s) => { s.cifrado = true; } },
      { k: ['exit'], h: 'Regresar al modo #', f: (s) => { s.modo = 'priv'; return '\n%SYS-5-CONFIG_I: Configured from console by console'; } },
      { k: ['end'], h: 'Regresar al modo #', f: (s) => { s.modo = 'priv'; return '\n%SYS-5-CONFIG_I: Configured from console by console'; } },
      { k: ['do'], h: 'Correr un comando del modo #', f: (s, a) => correrEn(s, 'priv', a.join(' ')) },
    ];
    const intCmds = [
      { k: ['switchport', 'mode', 'access'], h: 'Puerto para UNA VLAN (para PCs)', f: (s) => porInt(s, i => { if (!i.modoSw) return INVALIDO; i.modoSw = 'access'; }), solo: 'switch' },
      { k: ['switchport', 'mode', 'trunk'], h: 'Puerto que lleva TODAS las VLAN (entre switches)', f: (s) => porInt(s, (i, n) => { if (!i.modoSw) return INVALIDO; i.modoSw = 'trunk'; return `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to down\n\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to up`; }), solo: 'switch' },
      { k: ['switchport', 'access', 'vlan'], h: 'A qué VLAN pertenece el puerto', f: (s, a) => { const n = +a[0]; if (a.length !== 1 || !/^\d+$/.test(a[0]) || n < 1 || n > 4094) return '% Incomplete command.'; let msg = ''; if (!s.vlans[n]) { s.vlans[n] = 'VLAN' + String(n).padStart(4, '0'); msg = `% Access VLAN does not exist. Creating vlan ${n}`; } const r = porInt(s, i => { if (!i.modoSw) return INVALIDO; i.vlan = n; }); return r || msg; }, solo: 'switch' },
      { k: ['description'], h: 'Una nota para saber qué es ese puerto', f: (s, a) => { if (!a.length) return '% Incomplete command.'; porInt(s, i => { i.desc = a.join(' '); }); } },
      { k: ['ip', 'address'], h: 'Ponerle IP y máscara', f: (s, a) => ipAddress(s, a) },
      { k: ['ipv6', 'address'], h: 'Ponerle IPv6 (con /64)', f: (s, a) => v6Address(s, a), solo: 'router' },
      { k: ['ipv6', 'enable'], h: 'Prender IPv6 en la interfaz', f: (s) => porInt(s, i => { if (!i.v6) return INVALIDO; i.v6on = true; }), solo: 'router' },
      { k: ['no', 'shutdown'], h: 'PRENDER la interfaz', f: (s) => porInt(s, (i, n) => { if (!i.apagado) return; i.apagado = false; return `\n%LINK-5-CHANGED: Interface ${n}, changed state to up\n\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to up`; }) },
      { k: ['shutdown'], h: 'APAGAR la interfaz', f: (s) => porInt(s, (i, n) => { if (i.apagado) return; i.apagado = true; return `\n%LINK-5-CHANGED: Interface ${n}, changed state to administratively down\n\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to down`; }) },
    ];
    T.if = [...intCmds, ...comunesSub];
    T.range = [...intCmds, ...comunesSub];
    T.line = [
      { k: ['password'], h: 'La contraseña de esta línea', f: (s, a) => { if (!a.length) return '% Incomplete command.'; s.lineas[s.actual[0]].pass = a.join(' '); } },
      { k: ['login'], h: 'Que PIDA la contraseña', f: (s) => { s.lineas[s.actual[0]].login = true; } },
      { k: ['logging', 'synchronous'], h: 'Que los avisos no te corten lo que escribes', f: (s) => { s.lineas[s.actual[0]].sync = true; } },
      ...comunesSub,
    ];
    T.vlan = [
      { k: ['name'], h: 'Ponerle nombre a la VLAN', f: (s, a) => { if (a.length !== 1) return a.length ? INVALIDO : '% Incomplete command.'; s.vlans[s.actual[0]] = a[0]; } },
      ...comunesSub,
    ];
    return T;
  }
  const TABLAS = tablas();
  function porInt(s, fn) { let out = []; for (const n of s.actual) { const r = fn(s.ints[n], n); if (r === INVALIDO) return INVALIDO; if (r) out.push(r); } return out.join('\n'); }
  function ipAddress(s, a) {
    if (a.length < 2) return '% Incomplete command.';
    const I = aNum(a[0]), p = prefijoDe(a[1]);
    if (I === null || aNum(a[1]) === null) return INVALIDO;
    if (p === null) return `Bad mask 0x${aNum(a[1]).toString(16).toUpperCase()} for address ${a[0]}`;
    const n = s.actual[0]; const i = s.ints[n];
    if (i.modoSw) return INVALIDO;
    if (I === redDe(I, p) || I === bcast(I, p)) return `Bad mask /${p} for address ${a[0]}`;
    for (const [m, o] of Object.entries(s.ints)) if (m !== n && o.ip) { const po = prefijoDe(o.mask); if (redDe(aNum(o.ip), Math.min(p, po)) === redDe(I, Math.min(p, po))) return `% ${aIP(redDe(I, p))} overlaps with ${m}`; }
    i.ip = a[0]; i.mask = a[1];
  }
  function v6Address(s, a) {
    if (!a.length) return '% Incomplete command.';
    const i = s.ints[s.actual[0]]; if (!i.v6) return INVALIDO;
    const link = a[1] && 'link-local'.startsWith(a[1].toLowerCase());
    const m = a[0].match(/^([0-9a-f:]+)(?:\/(\d{1,3}))?$/i); if (!m) return INVALIDO;
    const g = v6Expandir(m[1]); if (!g) return INVALIDO;
    if (!link && !m[2]) return '% Incomplete command.';
    const txt = v6Comprimir(g).toUpperCase();
    if (link) i.v6ll = txt; else { if (!i.v6.some(x => x.dir === txt)) i.v6.push({ dir: txt, p: +m[2] }); }
    i.v6on = true;
  }
  function banner(s, crudo) {
    const resto = crudo.replace(/^\s*\S+\s+\S+\s?/, '');
    if (!resto) return '% Incomplete command.';
    const d = resto[0], fin = resto.indexOf(d, 1);
    if (fin > 0) { s.banner = resto.slice(1, fin); return; }
    s.pendiente = { tipo: 'banner', d, txt: resto.slice(1) };
    return `Enter TEXT message.  End with the character '${d}'.`;
  }
  function guardarCfg(s) { s.guardada = true; s.hechos.add('guardado'); return 'Building configuration...\n[OK]'; }
  function correrEn(s, modo, linea) {
    const antes = s.modo; s.modo = modo; const r = ejecutar(s, linea, true); if (s.modo === modo) s.modo = antes; return r;
  }
  function ping(s, a) {
    if (!a.length) return '% Incomplete command.';
    const destino = a[0];
    const v4 = aNum(destino), v6 = v4 === null ? v6Expandir(destino) : null;
    if (v4 === null && !v6) return `% Unrecognized host or address, or protocol not running.`;
    let llega = false, propia = false;
    if (v4 !== null) for (const i of Object.values(s.ints)) { if (!i.ip || i.apagado) continue; const p = prefijoDe(i.mask); if (aNum(i.ip) === v4) propia = true; if (redDe(aNum(i.ip), p) === redDe(v4, p) && v4 !== redDe(v4, p) && v4 !== bcast(v4, p)) llega = true; }
    if (v6) for (const i of Object.values(s.ints)) { if (!i.v6 || i.apagado) continue; for (const x of i.v6) { const g = v6Expandir(x.dir); if (g.slice(0, 4).join() === v6.slice(0, 4).join()) llega = true; } }
    const enc = v6 ? `Sending 5, 100-byte ICMP Echos to ${v6Comprimir(v6).toUpperCase()}, timeout is 2 seconds:` : `Sending 5, 100-byte ICMP Echos to ${destino}, timeout is 2 seconds:`;
    if (llega || propia) { s.hechos.add('ping-ok'); s.hechos.add('ping-' + destino.toLowerCase()); return `Type escape sequence to abort.\n${enc}\n${propia || v6 ? '!!!!!' : '.!!!!'}\nSuccess rate is ${propia || v6 ? '100 percent (5/5)' : '80 percent (4/5)'}, round-trip min/avg/max = 0/0/1 ms`; }
    return `Type escape sequence to abort.\n${enc}\n.....\nSuccess rate is 0 percent (0/5)`;
  }
  function showIpInt(s) {
    const f = (t, n) => (t + ' '.repeat(n)).slice(0, n);
    let o = 'Interface              IP-Address      OK? Method Status                Protocol \n';
    for (const [n, i] of Object.entries(s.ints)) {
      const st = i.apagado ? 'administratively down' : 'up', pr = i.apagado ? 'down' : 'up';
      o += f(n, 23) + f(i.ip || 'unassigned', 16) + 'YES ' + f(i.ip ? 'manual' : 'unset', 7) + f(st, 22) + pr + ' \n';
    }
    return o.trimEnd();
  }
  function lincLocal(n) { const k = n.endsWith('1') ? '1B02' : '1B01'; return `FE80::201:42FF:FE8A:${k}`; }
  function showV6(s) {
    let o = '';
    for (const [n, i] of Object.entries(s.ints)) {
      if (!i.v6) continue;
      o += (n + ' '.repeat(23)).slice(0, 23) + (i.apagado ? '[administratively down/down]' : '[up/up]') + '\n';
      if (!i.v6on && !i.v6.length) { o += '    unassigned\n'; continue; }
      o += '    ' + (i.v6ll || lincLocal(n)) + '\n';
      for (const x of i.v6) o += '    ' + x.dir + '\n';
    }
    return o.trimEnd();
  }
  function showVlan(s) {
    const f = (t, n) => (t + ' '.repeat(n)).slice(0, n);
    let o = 'VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n';
    for (const v of Object.keys(s.vlans).map(Number).sort((a, b) => a - b)) {
      const ps = Object.entries(s.ints).filter(([n, i]) => i.modoSw && i.modoSw !== 'trunk' && i.vlan === v).map(([n]) => corto(n));
      const filas = []; for (let k = 0; k < ps.length; k += 4) filas.push(ps.slice(k, k + 4).join(', '));
      o += f(String(v), 5) + f(s.vlans[v], 33) + f('active', 10) + (filas[0] || '') + '\n';
      for (const fl of filas.slice(1)) o += ' '.repeat(48) + fl + '\n';
    }
    o += '1002 fddi-default                     active    \n1003 token-ring-default               active    \n1004 fddinet-default                  active    \n1005 trnet-default                    active    ';
    return o;
  }
  function showMac(s) {
    let o = '          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n\n';
    const con = s.conectados || [];
    con.forEach((n, k) => { const i = s.ints[n]; const mac = `00${(0xd0 + k).toString(16)}.97${(10 + k * 7).toString(16).padStart(2, '0')}.${(0x3a1c + k * 1111).toString(16).slice(-4)}`; o += `   ${String(i.vlan).padEnd(5)}${mac.padEnd(18)}DYNAMIC     ${corto(n)}\n`; });
    return o.trimEnd();
  }
  function showRun(s, guardada) {
    const L = ['Building configuration...', '', `Current configuration : ${1100 + Object.keys(s.vlans).length * 30} bytes`, '!', 'version 15.' + (s.tipo === 'router' ? '1' : '0'), 'no service timestamps log datetime msec', 'no service timestamps debug datetime msec'];
    L.push(s.cifrado ? 'service password-encryption' : 'no service password-encryption', '!', `hostname ${s.hostname}`, '!');
    if (s.enableSecret) L.push('enable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0');
    if (s.enablePass) L.push('enable password ' + (s.cifrado ? '7 0822455D0A16' : s.enablePass));
    L.push('!');
    if (!s.domainLookup) L.push('no ip domain-lookup', '!');
    if (s.ipv6Routing) L.push('ipv6 unicast-routing', '!');
    for (const [n, i] of Object.entries(s.ints)) {
      L.push(`interface ${n}`);
      if (i.desc) L.push(` description ${i.desc}`);
      if (i.modoSw === 'access') L.push(' switchport mode access');
      if (i.modoSw === 'trunk') L.push(' switchport mode trunk');
      if (i.modoSw && i.vlan !== 1) L.push(` switchport access vlan ${i.vlan}`);
      if (i.ip) L.push(` ip address ${i.ip} ${i.mask}`); else if (!i.modoSw) L.push(' no ip address');
      if (i.v6ll) L.push(` ipv6 address ${i.v6ll} link-local`);
      for (const x of i.v6 || []) L.push(` ipv6 address ${x.dir}/${x.p}`);
      if (i.v6on && !(i.v6 || []).length && !i.v6ll) L.push(' ipv6 enable');
      if (i.apagado && !i.modoSw) L.push(' shutdown');
      L.push('!');
    }
    if (s.banner) L.push(`banner motd ^C${s.banner}^C`, '!');
    L.push('line con 0'); if (s.lineas.console.pass) L.push(' password ' + (s.cifrado ? '7 0822455D0A16' : s.lineas.console.pass)); if (s.lineas.console.login) L.push(' login'); if (s.lineas.console.sync) L.push(' logging synchronous');
    L.push('!', 'line vty 0 4'); if (s.lineas.vty.pass) L.push(' password ' + (s.cifrado ? '7 0822455D0A16' : s.lineas.vty.pass)); L.push(s.lineas.vty.login ? ' login' : ' no login');
    L.push('!', 'end');
    return L.join('\n');
  }

  /* resolver qué comando escribió (acepta abreviaturas como «conf t» o «sh vl br») */
  function resolver(tokens, tabla) {
    let cands = tabla;
    for (let i = 0; ; i++) {
      const conK = cands.filter(e => e.k.length > i), term = cands.filter(e => e.k.length === i);
      if (i >= tokens.length) return term.length ? { e: term[0], args: [] } : { incompleto: true };
      if (!conK.length) return term.length ? { e: term[0], args: tokens.slice(i), desde: i } : { invalido: i };
      const w = tokens[i].toLowerCase();
      const ops = [...new Set(conK.map(e => e.k[i]))];
      let el = ops.filter(o => o === w); if (!el.length) el = ops.filter(o => o.startsWith(w));
      if (!el.length) return term.length ? { e: term[0], args: tokens.slice(i), desde: i } : { invalido: i };
      if (el.length > 1) return { ambiguo: tokens[i] };
      cands = conK.filter(e => e.k[i] === el[0]);
    }
  }
  function tablaDe(s, modo) { return TABLAS[modo].filter(e => !e.solo || e.solo === s.tipo); }

  function ejecutar(s, linea, interno) {
    const t = linea.trim();
    if (!t || t.startsWith('!')) return '';
    if (t.endsWith('?')) return ayuda(s, t.slice(0, -1));
    const tokens = t.split(/\s+/);
    let tabla = tablaDe(s, s.modo);
    let r = resolver(tokens, tabla);
    // como en el IOS de verdad: desde un sub-modo también se pueden escribir comandos de (config)
    if (r.invalido === 0 && ['if', 'range', 'line', 'vlan'].includes(s.modo)) {
      const r2 = resolver(tokens, tablaDe(s, 'config'));
      if (r2.e) { s.modo = 'config'; s.actual = []; r = r2; }
    }
    if (r.ambiguo) return `% Ambiguous command: "${t}"`;
    if (r.incompleto) return '% Incomplete command.';
    if (r.invalido !== undefined) {
      let col = 0, k = 0; for (const m of t.matchAll(/\S+/g)) { if (k++ === r.invalido) { col = m.index; break; } }
      const pre = interno ? '' : s.hostname + PROMPT[s.modo];
      return ' '.repeat(pre.length + col) + '^\n' + INVALIDO;
    }
    const sal = r.e.f(s, r.args, t);
    if (sal === null) return INVALIDO;
    if (sal === INVALIDO) { const pre = interno ? '' : s.hostname + PROMPT[s.modo]; return ' '.repeat(pre.length) + '^\n' + INVALIDO; }
    return sal || '';
  }
  const ARGS = { 'hostname': ['WORD', 'El nombre nuevo (una palabra)'], 'enable secret': ['WORD', 'La contraseña'], 'enable password': ['WORD', 'La contraseña'],
    'line console': ['<0-0>', 'Número de la consola: 0'], 'line vty': ['<0-15>', 'Primera línea y última (0 15)'], 'vlan': ['<1-4094>', 'Número de la VLAN'],
    'interface': ['FastEthernet | GigabitEthernet | Vlan', 'El puerto, ej. fa0/1 o g0/0'], 'interface range': ['FastEthernet | GigabitEthernet', 'Varios, ej. fa0/1 - 5'],
    'ip address': ['A.B.C.D A.B.C.D', 'La IP y la máscara'], 'ipv6 address': ['X:X:X:X::X/<0-128>', 'La IPv6 con su /64'], 'switchport access vlan': ['<1-4094>', 'La VLAN del puerto'],
    'description': ['LINE', 'El texto que quieras'], 'name': ['WORD', 'El nombre de la VLAN'], 'password': ['LINE', 'La contraseña'], 'ping': ['WORD', 'La IP a probar'],
    'banner motd': ['LINE', 'c mensaje c  (c = un símbolo, ej. #)'], 'ip default-gateway': ['A.B.C.D', 'La IP del router'], 'do': ['LINE', 'Un comando del modo #'] };
  function ayuda(s, antes) {
    const tokens = antes.trim() ? antes.trim().split(/\s+/) : [];
    const pegado = antes.length && !/\s$/.test(antes);
    const tabla = tablaDe(s, s.modo);
    let cands = tabla, i = 0;
    const lim = pegado ? tokens.length - 1 : tokens.length;
    for (; i < lim; i++) { const w = tokens[i].toLowerCase(); const c = cands.filter(e => e.k.length > i && e.k[i].startsWith(w)); if (!c.length) { cands = []; break; } const ex = c.filter(e => e.k[i] === w); cands = ex.length ? ex : c; }
    const pref = pegado ? tokens[tokens.length - 1].toLowerCase() : '';
    const vistos = new Map();
    for (const e of cands) {
      if (e.k.length > i) { if (e.k[i].startsWith(pref) && !vistos.has(e.k[i])) vistos.set(e.k[i], e.k.length === i + 1 ? e.h : ''); }
      else { const a = ARGS[e.k.join(' ')]; if (a && !vistos.has(a[0])) vistos.set(a[0], a[1]); else if (!a && !vistos.has('<cr>')) vistos.set('<cr>', 'Dale Enter y listo'); }
    }
    if (!vistos.size) return '% Unrecognized command';
    return [...vistos].map(([k, h]) => '  ' + k.padEnd(20) + (h || '')).join('\n');
  }

  /* las misiones: lo que hay que lograr en cada nivel */
  const MISIONES = {
    basico: {
      tipo: 'switch', titulo: 'Misión: deja al switch con nombre, contraseñas y guardado',
      obj: [
        ['Entra al modo privilegiado (#)', s => s.vio.has('priv'), 'enable'],
        ['Entra al modo de configuración', s => s.vio.has('config'), 'configure terminal'],
        ['Ponle de nombre SW-PISO1', s => s.hostname === 'SW-PISO1', 'hostname SW-PISO1'],
        ['Contraseña cifrada para el modo # (enable secret)', s => !!s.enableSecret, 'enable secret cisco123'],
        ['Contraseña a la consola y que la pida', s => s.lineas.console.pass && s.lineas.console.login, 'line console 0  →  password cisco  →  login'],
        ['Un mensaje de aviso al entrar (banner)', s => !!s.banner, 'banner motd #Solo personal autorizado#'],
        ['Regresa al # y mira toda tu configuración', s => s.hechos.has('show-run'), 'end  →  show running-config'],
        ['Guarda todo', s => s.hechos.has('guardado'), 'copy running-config startup-config  (y Enter)'],
      ],
    },
    vlans: {
      tipo: 'switch', titulo: 'Misión: las VLAN de Administración y Ventas',
      conectados: ['FastEthernet0/1', 'FastEthernet0/2', 'FastEthernet0/3', 'FastEthernet0/4', 'FastEthernet0/5', 'FastEthernet0/6', 'FastEthernet0/7', 'FastEthernet0/8', 'FastEthernet0/9', 'FastEthernet0/10'],
      obj: [
        ['Nombre del switch: SW-EMPRESA', s => s.hostname === 'SW-EMPRESA', 'enable → conf t → hostname SW-EMPRESA'],
        ['Crea la VLAN 10 con nombre ADMIN', s => s.vlans[10] === 'ADMIN', 'vlan 10  →  name ADMIN  →  exit'],
        ['Crea la VLAN 20 con nombre VENTAS', s => s.vlans[20] === 'VENTAS', 'vlan 20  →  name VENTAS  →  exit'],
        ['Puertos Fa0/1 a Fa0/5 en VLAN 10 (modo access)', s => [1, 2, 3, 4, 5].every(k => { const i = s.ints['FastEthernet0/' + k]; return i.vlan === 10 && i.modoSw === 'access'; }), 'interface range fa0/1 - 5  →  switchport mode access  →  switchport access vlan 10'],
        ['Puertos Fa0/6 a Fa0/10 en VLAN 20 (modo access)', s => [6, 7, 8, 9, 10].every(k => { const i = s.ints['FastEthernet0/' + k]; return i.vlan === 20 && i.modoSw === 'access'; }), 'interface range fa0/6 - 10  →  switchport mode access  →  switchport access vlan 20'],
        ['Seguridad: enable secret y contraseña de consola con login', s => s.enableSecret && s.lineas.console.pass && s.lineas.console.login, 'enable secret … / line console 0 → password … → login'],
        ['Comprueba con show vlan brief', s => s.hechos.has('show-vlan'), 'end  →  show vlan brief'],
        ['Mira la tabla MAC (captura que pide la tarea)', s => s.hechos.has('show-mac'), 'show mac address-table'],
        ['Guarda', s => s.hechos.has('guardado'), 'write'],
      ],
    },
    router: {
      tipo: 'router', titulo: 'Misión: un router que une la red 1 y la red 2',
      obj: [
        ['Contesta «no» a la pregunta del inicio', s => s.vio.has('dialogo'), 'no'],
        ['Entra al modo # y luego a configurar', s => s.vio.has('config'), 'enable  →  configure terminal'],
        ['Nombre del router: R1', s => s.hostname === 'R1', 'hostname R1'],
        ['G0/0 con 192.168.1.1 / 255.255.255.0', s => s.ints['GigabitEthernet0/0'].ip === '192.168.1.1' && s.ints['GigabitEthernet0/0'].mask === '255.255.255.0', 'interface g0/0  →  ip address 192.168.1.1 255.255.255.0'],
        ['Prende la G0/0 (no shutdown)', s => !s.ints['GigabitEthernet0/0'].apagado, 'no shutdown'],
        ['G0/1 con 192.168.2.1 / 255.255.255.0 y prendida', s => s.ints['GigabitEthernet0/1'].ip === '192.168.2.1' && s.ints['GigabitEthernet0/1'].mask === '255.255.255.0' && !s.ints['GigabitEthernet0/1'].apagado, 'interface g0/1  →  ip address 192.168.2.1 255.255.255.0  →  no shutdown'],
        ['Ponle descripción a las dos interfaces', s => s.ints['GigabitEthernet0/0'].desc && s.ints['GigabitEthernet0/1'].desc, 'interface g0/0 → description Red de la PC1'],
        ['Comprueba con show ip interface brief', s => s.hechos.has('show-ip-int'), 'end  →  show ip interface brief'],
        ['Ping a la PC de la red 2 (192.168.2.10)', s => s.hechos.has('ping-192.168.2.10'), 'ping 192.168.2.10'],
        ['Guarda', s => s.hechos.has('guardado'), 'copy running-config startup-config'],
      ],
    },
    ipv6: {
      tipo: 'router', titulo: 'Misión: el mismo router, ahora con IPv6',
      obj: [
        ['Contesta «no», entra a # y a configurar', s => s.vio.has('config'), 'no  →  enable  →  conf t'],
        ['Activa el enrutamiento IPv6', s => s.ipv6Routing, 'ipv6 unicast-routing'],
        ['G0/0 con 2001:DB8:1::1/64 y prendida', s => s.ints['GigabitEthernet0/0'].v6.some(x => x.dir === '2001:DB8:1::1' && x.p === 64) && !s.ints['GigabitEthernet0/0'].apagado, 'interface g0/0  →  ipv6 address 2001:DB8:1::1/64  →  no shutdown'],
        ['G0/1 con 2001:DB8:2::1/64 y prendida', s => s.ints['GigabitEthernet0/1'].v6.some(x => x.dir === '2001:DB8:2::1' && x.p === 64) && !s.ints['GigabitEthernet0/1'].apagado, 'interface g0/1  →  ipv6 address 2001:DB8:2::1/64  →  no shutdown'],
        ['También IPv4 en las dos (192.168.1.1 y 192.168.2.1, /24)', s => s.ints['GigabitEthernet0/0'].ip === '192.168.1.1' && s.ints['GigabitEthernet0/1'].ip === '192.168.2.1', 'interface g0/0 → ip address 192.168.1.1 255.255.255.0'],
        ['Comprueba con show ipv6 interface brief', s => s.hechos.has('show-ipv6'), 'end  →  show ipv6 interface brief'],
        ['Ping IPv6 a la PC de la red 2 (2001:DB8:2::10)', s => s.hechos.has('ping-2001:db8:2::10'), 'ping 2001:DB8:2::10'],
        ['Guarda', s => s.hechos.has('guardado'), 'write'],
      ],
    },
  };

  function terminal(el) {
    const id = el.dataset.mision, M = MISIONES[id];
    el.innerHTML = `<div class="tm-obj"><b class="tm-tit"></b><ol class="tm-lista"></ol></div>
      <div class="tm"><div class="tm-barra"><i></i><i></i><i></i><span></span></div><div class="tm-pant" role="log" aria-live="polite"></div>
      <form class="tm-fila"><label class="tm-pr" for="${id}-in"></label><input id="${id}-in" class="tm-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Escribe un comando"></form></div>
      <div class="fila-btn"><button type="button" class="btn amarillo chico tm-pista">${ico('lightbulb')} Pista</button><button type="button" class="btn gris chico tm-q">${ico('circle-question-mark')} ¿Qué puedo escribir?</button><button type="button" class="btn gris chico tm-re">${ico('rotate-ccw')} Reiniciar</button></div>
      <div class="aviso info tm-ayuda" hidden></div>`;
    $('.tm-tit', el).textContent = M.titulo;
    $('.tm-barra span', el).textContent = (M.tipo === 'router' ? 'R1 · Router 1941' : 'Switch 2960') + ' › CLI';
    const lista = $('.tm-lista', el), pant = $('.tm-pant', el), inp = $('.tm-in', el), pr = $('.tm-pr', el), ay = $('.tm-ayuda', el);
    const items = M.obj.map(([t]) => { const li = document.createElement('li'); li.textContent = t; lista.append(li); return li; });
    let s, hist = [], hi = 0, logrados = new Set();
    function escribir(txt, cls) { if (txt == null || txt === '') return; const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt; pant.append(d); while (pant.childNodes.length > 400) pant.firstChild.remove(); pant.scrollTop = pant.scrollHeight; }
    function promptTxt() {
      const p = s.pendiente;
      if (p?.tipo === 'dialogo') return 'Would you like to enter the initial configuration dialog? [yes/no]: ';
      if (p?.tipo === 'clave' || p?.tipo === 'clavecon') return 'Password: ';
      if (p?.tipo === 'copiar') return 'Destination filename [startup-config]? ';
      if (p?.tipo === 'banner' || p?.tipo === 'regreso') return '';
      return s.hostname + PROMPT[s.modo];
    }
    function pintar() {
      pr.textContent = promptTxt(); inp.type = /^clave/.test(s.pendiente?.tipo || '') ? 'password' : 'text';
      M.obj.forEach(([, ok], k) => {
        let si = false; try { si = !!ok(s); } catch (e) {}
        items[k].classList.toggle('listo', si);
        if (si && !logrados.has(k)) { logrados.add(k); sumar(`mision-${id}-${k}`, 5, items[k]); }
      });
      if (logrados.size === M.obj.length && !s.felicitado) { s.felicitado = true; escribir('★ ¡MISIÓN CUMPLIDA! Esto mismo lo escribes en Packet Tracer y queda.', 'tm-gana'); sumar('mision-' + id, 40, el); fiesta(); }
    }
    function reiniciar() {
      s = nuevoEquipo(M.tipo); s.vio = new Set(); s.conectados = M.conectados || []; logrados.clear();
      pant.replaceChildren(); ay.hidden = true;
      if (M.tipo === 'router') escribir('         --- System Configuration Dialog ---\n\n(El router te hace una pregunta: la ves abajo, en tu renglón.)');
      else escribir('Press RETURN to get started.\n\n(Escribe abajo y dale Enter. Puedes abreviar: «en», «conf t», «sh vl br»…)');
      pintar();
    }
    function enviar(txt) {
      const p = s.pendiente;
      if (p?.tipo === 'clave') { escribir('Password: '); s.pendiente = null; if (txt === (s.enableSecret || s.enablePass)) s.modo = 'priv'; else escribir('% Bad secrets'); }
      else if (p?.tipo === 'dialogo') {
        escribir(promptTxt() + txt);
        if (/^n(o)?$/i.test(txt.trim())) { s.pendiente = null; s.vio.add('dialogo'); escribir('\n\nPress RETURN to get started!\n'); }
        else if (/^y(es)?$/i.test(txt.trim())) escribir('(En la práctica se contesta «no»: así configuras tú todo a mano.)');
        else escribir('% Please answer \'yes\' or \'no\'.');
      }
      else if (p?.tipo === 'copiar') { escribir(promptTxt() + txt); s.pendiente = null; if (!txt.trim() || txt.trim() === 'startup-config') escribir(guardarCfg(s)); else escribir('%Error opening flash:' + txt.trim() + ' (No such file or directory)'); }
      else if (p?.tipo === 'banner') { escribir(txt); const f = txt.indexOf(p.d); if (f >= 0) { s.banner = (p.txt ? p.txt + '\n' : '') + txt.slice(0, f); s.pendiente = null; } else p.txt += (p.txt ? '\n' : '') + txt; }
      else if (p?.tipo === 'regreso') { s.pendiente = null; if (s.banner) escribir('\n' + s.banner + '\n'); if (s.lineas.console.login && s.lineas.console.pass) { escribir('User Access Verification\n'); s.pendiente = { tipo: 'clavecon' }; } }
      else if (p?.tipo === 'clavecon') { escribir('Password: '); if (txt === s.lineas.console.pass) { s.pendiente = null; s.vio.add('login-con'); } else escribir('% Login invalid\n'); }
      else {
        escribir(promptTxt() + txt, 'tm-yo');
        const r = ejecutar(s, txt);
        if (r) escribir(r, /(^|\n)% (Invalid|Incomplete|Ambiguous|Unrecognized|Bad|Access)|^Bad mask|overlaps|Hostname contains/.test(r) ? (/Access VLAN/.test(r) ? 'tm-nota' : 'tm-error') : '');
      }
      s.vio.add(s.modo); pintar();
    }
    $('form', el).onsubmit = e => { e.preventDefault(); const v = inp.value; inp.value = ''; if (v.trim()) { hist.push(v); hi = hist.length; } enviar(v); };
    inp.onkeydown = e => {
      if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); inp.value = hist[hi]; }
      if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; }
    };
    pant.onclick = () => inp.focus({ preventScroll: true });
    $('.tm-pista', el).onclick = () => {
      const k = M.obj.findIndex((o, j) => !items[j].classList.contains('listo'));
      ay.hidden = false; ay.className = 'aviso info tm-ayuda';
      if (k < 0) { ay.innerHTML = ico('trophy') + '<span>¡Ya hiciste todo! Reinicia y hazlo otra vez SIN pistas para que se te grabe.</span>'; return; }
      ay.innerHTML = ico('lightbulb') + '<span><b></b> <code class="k"></code></span>';
      ay.querySelector('b').textContent = 'Siguiente paso: ' + M.obj[k][0] + '. Escribe:'; ay.querySelector('code').textContent = M.obj[k][2];
    };
    $('.tm-q', el).onclick = () => { if (s.pendiente) { inp.focus(); return; } escribir(promptTxt() + '?', 'tm-yo'); escribir(ayuda(s, '')); escribir('(Truco: escribe una palabra y «?» pegado, como «sh?», para ver cómo sigue.)', 'tm-nota'); };
    $('.tm-re', el).onclick = reiniciar;
    reiniciar();
  }

  /* ══════════ arranque ══════════ */
  E.arrancar();
  $$('.red-dib').forEach(diagrama);
  $$('.interfaz').forEach(interfaz);
  $$('.juego-cables').forEach(juegoCables);
  $$('.calc-ip').forEach(calcIP);
  $$('.misma-red').forEach(mismaRed);
  $$('.form-pc').forEach(formPC);
  $$('.ipv6-calc').forEach(ipv6);
  $$('.osi-juego').forEach(osi);
  $$('.saludo-tcp').forEach(saludo);
  $$('.puertos-juego').forEach(puertos);
  $$('.form-servidor').forEach(formServidor);
  $$('.terminal').forEach(terminal);
  window.PT = { nuevoEquipo, ejecutar, MISIONES, v6Expandir, v6Comprimir, aNum, aIP, redDe, bcast, mascara };
})();
