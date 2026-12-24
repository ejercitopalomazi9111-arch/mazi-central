/* LA LÍNEA DE TIEMPO DEL REEL 05, sacada de lo que dura cada frase del narrador (voz/duraciones.json) y de dónde cae
   cada «huss» (voz/hN.env.json). La usan la escena (index.html) y el corte de la música (musica.mjs): por eso es un
   módulo sin nada del navegador. Si se regraba una voz, todo se reacomoda solo. */
export const FPS = 30;

/* dónde empieza cada «huss» dentro de su archivo (s): subida de la envolvente */
export function golpes(env, umbral = .35){
  const on = []; let antes = 0;
  env.forEach((v, i) => { if(v > umbral && antes <= umbral) on.push(i / 30); antes = v; });
  return on;
}

export function armarLinea(D, H){
  const T = {}, V = {}, E = {}; let t = 0;
  const toma = (id, dura) => { T[id] = { a: t, b: t + dura }; t += dura; return T[id]; };
  const voz = (id, desde) => (V[id] = desde, desde + D[id]);

  // 1 · el gancho: la casa de la vecina se arma sola mientras el narrador habla a cámara
  let f = voz('v01', 0.08); toma('gancho', f + 0.12);
  // 1b · su terreno: un solo bloque chueco
  f = voz('v02', t + 0.12); toma('excepto', f - T.gancho.b + 0.3);
  // 2 · camina por el pueblo; cada casa se arma al nombrarla
  f = voz('v03', t + 0.1); f = voz('v04', f + 0.12); toma('camina', f - T.excepto.b + 0.12);
  // 3 · le echa ganas
  f = voz('v05', t + 0.05); toma('ganas', f - T.camina.b + 0.05);
  // 4 · HUSS 1: construye una torre rapidísimo (cada «huss» sube un tramo)
  V.h1 = t + 0.05; E.h1 = H.h1.map(g => V.h1 + g); toma('huss1', D.h1 + 0.15);
  // 5 · la torre se tambalea · 6 · se le cae encima (cámara lenta en el golpe)
  toma('tambalea', 1.0); toma('cae', 1.75);
  // 7 · enterrado
  f = voz('v06', t + 0.2); toma('enterrado', f - T.cae.b + 0.1);
  // 8 · se levanta decidido
  f = voz('v07', t + 0.08); toma('decide', f - T.enterrado.b + 0.05);
  // 9 · HUSS 2: arma la máquina
  V.h2 = t + 0.05; E.h2 = H.h2.map(g => V.h2 + g); toma('huss2', D.h2 + 0.15);
  // 10 · la máquina despierta
  f = voz('v08', t + 0.1); toma('revela', f - T.huss2.b + 0.05);
  // 11 · la máquina arma la casa en un segundo
  toma('obra', 1.15);
  // 12 · por fin
  f = voz('v09', t + 0.05); toma('festeja', f - T.obra.b + 0.02);
  // 13 · HUSS 3: corre a la puerta… y la máquina se la cierra en la cara
  V.h3 = t + 0.05; E.h3 = H.h3.map(g => V.h3 + g); E.portazo = V.h3 + D.h3 + 0.12; toma('portazo', D.h3 + 0.55);
  // 14 · de noche, afuera
  f = voz('v10', t + 0.3); f = voz('v11', f + 0.32); toma('noche', f - T.portazo.b + 0.35);
  // 15 · el logo
  toma('logo', 2.1);
  return { T, V, E, dur: +t.toFixed(3) };
}
