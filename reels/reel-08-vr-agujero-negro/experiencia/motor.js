/* EL MOTOR DEL AGUJERO NEGRO · sin pantalla y sin three: sólo manos que entran y estados que salen.
   Lo usan la experiencia (cámara, celular y visor) y el reel, y se prueba en Node (pruebas-motor.mjs).

   Entrada de cada cuadro:
     manos: [{ p: [[x,y,z] × 21] }]   puntos en METROS, mismo orden que MediaPipe (0 muñeca, 4 pulgar, 8 índice…)
     cam:   { pos:[x,y,z], fwd:[x,y,z] }  de dónde y hacia dónde mira la persona
     pared: distancia a la pared en metros (si el visor la encontró); si no, PARED_FABRICA

   La secuencia: chispas → juntas las manos (nace la bola, crece) → aprietas (agujero negro) → empujas
   (vuela a la pared y la quiebra) → portal al espacio → abres las manos (sales) → cruzas las manos (vuelves).
   Cruzar las manos sirve SIEMPRE para salir: todo regresa al cuarto normal. */

export const PARED_FABRICA = 2.4;
const v = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  lerp: (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  prom: (ps) => { const s = [0, 0, 0]; for(const p of ps){ s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return [s[0] / ps.length, s[1] / ps.length, s[2] / ps.length]; },
};
export const vec = v;
const sat = (x) => Math.max(0, Math.min(1, x));
const suave = (x) => { x = sat(x); return x * x * (3 - 2 * x); };

const PUNTAS = [8, 12, 16, 20], MEDIOS = [6, 10, 14, 18], NUDILLOS = [5, 9, 13, 17];

/* Lo que hace UNA mano en este cuadro. `antes` es lo que hacía en el anterior (para la histéresis y la velocidad). */
export function leerMano(p, antes, dt){
  const tam = Math.max(0.04, v.dist(p[0], p[9]));
  const pinzaD = v.dist(p[4], p[8]) / tam;
  const pinza = antes?.pinza ? pinzaD < 0.5 : pinzaD < 0.3;
  let estirados = 0, doblados = 0;
  for(let i = 0; i < 4; i++){
    const dp = v.dist(p[PUNTAS[i]], p[0]), dm = v.dist(p[MEDIOS[i]], p[0]), dn = v.dist(p[NUDILLOS[i]], p[0]);
    if(dp > dm * 1.12) estirados++;
    if(dp < dn * 1.15) doblados++;
  }
  const abierta = estirados >= 4 && !pinza, puno = doblados >= 3;
  const palma = v.prom([p[0], p[5], p[9], p[13], p[17]]);
  let vel = [0, 0, 0];
  if(antes && dt > 0){ const cruda = v.mul(v.sub(palma, antes.palma), 1 / dt); vel = v.lerp(antes.vel, cruda, Math.min(1, dt * 14)); }
  return { p, tam, pinza, pinzaIni: pinza && !antes?.pinza, abierta, puno, palma, vel, puntaPinza: v.lerp(p[4], p[8], 0.5), puntas: PUNTAS.map((i) => p[i]).concat([p[4]]) };
}

export function crearMotor(op = {}){
  const E = {
    fase: 'inicio', t: 0, total: 0, manos: [], eventos: [], pista: 'Enseña tus manos',
    pellizcos: 0, sinManos: 0,
    bola: { pos: [0, 0, -0.5], carga: 0, radio: 0, vida: 0 },
    agujero: { pos: [0, 0, -0.6], masa: 0, radio: 0, desde: null, hacia: null },
    pared: { centro: null, normal: [0, 0, 1], rotura: 0, abierta: 0, radio: 0 },
    espacio: 0, cruce: 0, abrirDesde: null, salida: 0,
  };
  let antes = [];
  const ev = (n, datos = {}) => E.eventos.push({ n, ...datos });
  const ir = (f) => { E.fase = f; E.t = 0; ev('fase', { fase: f }); };

  function reiniciar(motivo = 'salir'){
    ev(motivo);
    Object.assign(E.bola, { carga: 0, radio: 0, vida: 0 });
    Object.assign(E.agujero, { masa: 0, radio: 0, desde: null, hacia: null });
    Object.assign(E.pared, { centro: null, rotura: 0, abierta: 0, radio: 0 });
    E.espacio = 0; E.cruce = 0; E.abrirDesde = null;
    ir(E.manos.length ? 'chispas' : 'inicio');
  }

  function paso(dt, entrada = {}){
    dt = Math.min(0.1, Math.max(0, dt));
    E.eventos = []; E.t += dt; E.total += dt;
    const cam = entrada.cam || { pos: [0, 0, 0], fwd: [0, 0, -1] }, fwd = v.norm(cam.fwd);
    /* las manos: se empareja cada una con la del cuadro anterior por cercanía, para que la velocidad no brinque */
    const crudas = (entrada.manos || []).filter((m) => m && m.p && m.p.length === 21).slice(0, 2);
    const nuevas = crudas.map((m) => {
      const pal = v.prom([m.p[0], m.p[5], m.p[9], m.p[13], m.p[17]]);
      let mejor = null, md = 0.25;
      for(const a of antes){ const d = v.dist(a.palma, pal); if(d < md){ md = d; mejor = a; } }
      return leerMano(m.p, mejor, dt);
    });
    antes = nuevas; E.manos = nuevas;
    if(nuevas.length) E.sinManos = 0; else E.sinManos += dt;
    const [A, B] = nuevas, dos = nuevas.length === 2;
    const dPalmas = dos ? v.dist(A.palma, B.palma) : 9, dPuntas = dos ? v.dist(A.p[12], B.p[12]) : 9, dMunecas = dos ? v.dist(A.p[0], B.p[0]) : 9;
    const tam = dos ? (A.tam + B.tam) / 2 : (A?.tam || 0.09);
    /* hacia dónde apunta cada mano: paralelas al sostener la bola, abiertas en V al cruzarlas */
    const cosDedos = dos ? v.dot(v.norm(v.sub(A.p[9], A.p[0])), v.norm(v.sub(B.p[9], B.p[0]))) : 1;

    for(const m of nuevas) if(m.pinzaIni){ E.pellizcos++; ev('chispa', { pos: m.puntaPinza }); }

    /* SALIR, en cualquier momento: las muñecas juntas y los dedos abiertos hacia afuera (una X) por 0.8 s */
    const enX = dos && dMunecas < tam * 1.1 && cosDedos < 0.3 && dPuntas > tam * 1.6 && A.abierta && B.abierta;
    E.cruce = enX ? E.cruce + dt : Math.max(0, E.cruce - dt * 2);
    if(E.fase !== 'inicio' && E.fase !== 'chispas' && E.cruce > 0.8){ reiniciar(E.fase === 'espacio' ? 'volver' : 'salir'); return E; }
    if(E.fase === 'chispas' && E.cruce > 0.8) E.cruce = 0;

    const juntas = dos && cosDedos > 0.35 && dPalmas < Math.max(0.2, tam * 2.2) && dPuntas < tam * 2.4;
    const medio = dos ? v.lerp(A.palma, B.palma, 0.5) : null;

    switch(E.fase){
      case 'inicio':
        E.pista = 'Enseña tus manos';
        if(nuevas.length) ir('chispas');
        break;
      case 'chispas':
        E.pista = !nuevas.length ? 'Enseña tus manos' : E.pellizcos < 1 ? 'Pellizca' : 'Junta las manos';
        if(!op.guion && E.sinManos > 1.5) ir('inicio');
        if(juntas){ Object.assign(E.bola, { pos: medio, carga: 0, radio: 0.01, vida: 0 }); ev('nace-bola', { pos: medio }); ir('carga'); }
        break;
      case 'carga': {
        E.pista = 'Sostén';
        const cerca = dos && dPalmas < 0.34;
        if(cerca){
          E.bola.carga = Math.min(1, E.bola.carga + dt / (op.tiempoCarga || 2.2));
          E.bola.pos = v.lerp(E.bola.pos, medio, Math.min(1, dt * 10));
        } else if(!op.guion) E.bola.carga -= dt * 0.8;
        E.bola.vida += dt;
        const hueco = dos ? Math.max(0.02, dPalmas * 0.32) : 0.03;
        E.bola.radio += (Math.min(0.075, hueco) * (0.35 + 0.65 * E.bola.carga) - E.bola.radio) * Math.min(1, dt * 8);
        if(E.bola.carga <= 0){ ev('bola-muere', { pos: E.bola.pos }); E.bola.radio = 0; ir('chispas'); }
        else if(E.bola.carga >= 1){ ev('bola-lista', { pos: E.bola.pos }); ir('lista'); }
        break;
      }
      case 'lista': {
        E.pista = 'Aprieta';
        E.bola.vida += dt;
        if(dos) E.bola.pos = v.lerp(E.bola.pos, medio, Math.min(1, dt * 8));
        const aprieta = dos && ((A.puno && B.puno) || dPalmas < Math.max(0.065, tam * 0.75));
        if(aprieta){
          Object.assign(E.agujero, { pos: E.bola.pos.slice(), masa: 0.05, radio: E.bola.radio * 0.6, desde: null, hacia: null });
          ev('colapso', { pos: E.bola.pos }); E.bola.radio = 0; E.bola.carga = 0; ir('agujero');
        } else if(!op.guion && (!dos || dPalmas > 0.5)){ E.bola.carga = 0.92; ir('carga'); }
        break;
      }
      case 'agujero': {
        E.pista = E.t < 1.2 ? '' : 'Empuja';
        E.agujero.masa = Math.min(1, E.agujero.masa + dt / 1.4);
        E.agujero.radio += (0.045 + 0.02 * E.agujero.masa - E.agujero.radio) * Math.min(1, dt * 3);
        /* flota y se acomoda poco a poco frente a ti, sin perderse de vista */
        const comodo = v.add(cam.pos, v.mul(fwd, 0.6)), ofs = v.sub(E.agujero.pos, comodo);
        if(v.len(ofs) > 0.25) E.agujero.pos = v.lerp(E.agujero.pos, v.add(comodo, v.mul(v.norm(ofs), 0.25)), Math.min(1, dt * 1.5));
        let empuje = null;
        for(const m of nuevas){
          const haciaAdelante = v.dot(m.vel, fwd);
          m.empuje = (m.empuje || 0);
          if(m.abierta && haciaAdelante > (op.umbralEmpuje || 0.55) && v.dist(m.palma, E.agujero.pos) < 0.6) empuje = m;
        }
        E.empujando = empuje ? (E.empujando || 0) + dt : 0;
        if(E.t > 0.8 && E.empujando > 0.06) lanzar(cam, fwd, entrada.pared, empuje.vel);
        break;
      }
      case 'lanzado': {
        const k = suave(E.t / 0.7);
        E.agujero.pos = v.lerp(E.agujero.desde, E.agujero.hacia, k * k);
        if(E.t >= 0.7){ ev('impacto', { pos: E.pared.centro }); ir('grieta'); }
        break;
      }
      case 'grieta':
        E.pista = '';
        E.pared.rotura = sat(E.t / 1.3);
        E.agujero.masa = 1;
        if(E.t >= 1.3){ ev('rompe', { pos: E.pared.centro }); ir('portal'); }
        break;
      case 'portal': {
        E.pared.abierta = suave(E.t / 1.4);
        E.pared.radio = 0.95 * E.pared.abierta;
        /* el agujero se mete al otro lado y se queda girando allá */
        E.agujero.pos = v.lerp(E.agujero.pos, v.sub(E.pared.centro, v.mul(E.pared.normal, 1.4)), Math.min(1, dt * 0.8));
        E.agujero.masa = Math.max(0.55, E.agujero.masa - dt * 0.2);
        E.pista = E.t < 1.6 ? '' : 'Abre las manos';
        /* asomarte: abrir las manos de juntas a separadas, o cruzar la pared con la cabeza en el visor */
        if(dos && A.abierta && B.abierta){
          if(dPalmas < 0.3 && E.abrirDesde === null) E.abrirDesde = E.total;
          if(E.abrirDesde !== null && E.total - E.abrirDesde > 1.4) E.abrirDesde = dPalmas < 0.3 ? E.total : null;
          if(E.abrirDesde !== null && dPalmas > 0.58 && E.t > 1.2){ ev('al-espacio'); ir('espacio'); }
        }
        if(v.dot(v.sub(cam.pos, E.pared.centro), E.pared.normal) < 0.05 && E.t > 0.5){ ev('al-espacio', { cruzaste: true }); ir('espacio'); }
        break;
      }
      case 'espacio':
        E.espacio = suave(E.t / 1.6);
        E.pista = E.t < 4 ? '' : 'Cruza las manos';
        break;
    }
    return E;
  }

  function lanzar(cam, fwd, paredDist, vel){
    const d = paredDist || PARED_FABRICA;
    /* la dirección es la del empujón, mezclada con hacia dónde miras para no fallarle a la pared */
    const dir = v.norm(v.add(v.mul(fwd, 1.4), v.mul(v.norm(vel || fwd), 0.6)));
    const origen = E.agujero.pos, planoP = v.add(cam.pos, v.mul(fwd, d));
    const den = v.dot(dir, fwd) || 1, s = v.dot(v.sub(planoP, origen), fwd) / den;
    const hacia = v.add(origen, v.mul(dir, Math.max(0.5, s)));
    Object.assign(E.pared, { centro: hacia, normal: v.mul(fwd, -1), rotura: 0, abierta: 0, radio: 0 });
    Object.assign(E.agujero, { desde: origen.slice(), hacia });
    ev('empuje', { pos: origen }); ir('lanzado');
  }

  /* para el teclado, la prueba y el reel: saltar al siguiente paso sin manos */
  function siguiente(cam = { pos: [0, 0, 0], fwd: [0, 0, -1] }){
    const fwd = v.norm(cam.fwd), frente = v.add(cam.pos, v.mul(fwd, 0.5));
    if(E.fase === 'inicio' || E.fase === 'chispas'){ E.pellizcos++; Object.assign(E.bola, { pos: frente, carga: 0, radio: 0.02, vida: 0 }); ev('nace-bola', { pos: frente }); ir('carga'); }
    else if(E.fase === 'carga'){ E.bola.carga = 1; E.bola.radio = 0.07; ev('bola-lista', { pos: E.bola.pos }); ir('lista'); }
    else if(E.fase === 'lista'){ Object.assign(E.agujero, { pos: E.bola.pos.slice(), masa: 0.05, radio: 0.04 }); ev('colapso', { pos: E.bola.pos }); E.bola.radio = 0; ir('agujero'); }
    else if(E.fase === 'agujero') lanzar(cam, fwd, null, fwd);
    else if(E.fase === 'portal'){ ev('al-espacio'); ir('espacio'); }
    else if(E.fase === 'espacio') reiniciar('volver');
  }

  return { estado: E, op, paso, siguiente, salir: () => reiniciar('salir') };
}
