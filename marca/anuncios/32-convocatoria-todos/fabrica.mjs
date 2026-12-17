/* LA FÁBRICA de la serie: prepara, graba y arma los reels de todos los proyectos sin escribir uno por uno.
     node fabrica.mjs preparar            → <id>/guion.json, proyectos.json y reels.json desde datos.mjs
     MAZI_LLAVE=… node ../voces.mjs <id>  → la voz (la corre `voces` para todos)
     node fabrica.mjs grabar [ids…]       → recorre cada app (entra, toca «empezar» si hay, baja y sube) → marca/video/rec/c32-<id>
     node fabrica.mjs armar <salida> [ids…] → el video de cada uno y borra su grabación (el disco no se llena)
   Recetas: comp.html es la de 31-convocatoria-uso (reels con la app en uso) leyendo proyectos.json de aquí. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync, spawn } from 'child_process';
import { PROYECTOS, TIPOS, guion, receta, tres } from './datos.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '../../..'), REC = path.join(RAIZ, 'marca/video/rec');
const [, , modo, ...args] = process.argv;
const VOCES = ['google:Charon', 'google:Orus', 'google:Fenrir', 'google:Despina'];
const ESTILOS = [['claro', 'pop'], ['oscuro', 'tragamonedas'], ['menta', 'barrido'], ['noche', 'tragamonedas'], ['claro', 'barrido'], ['oscuro', 'pop']];
const elegidos = (a) => a.length ? PROYECTOS.filter((p) => a.includes(p[0])) : PROYECTOS;
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;

if(modo === 'preparar'){
  const prov = [], reels = [];
  PROYECTOS.forEach((p, i) => {
    const [id, , nombre, h, tipo, gancho, que] = p, R = receta(i), estilo = R.fondo, oscuro = /oscuro|noche|neon/.test(estilo);
    const L = guion(p, i), dir = path.join(AQUI, id); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'guion.json'), JSON.stringify({ titulo: 'Convocatoria · ' + nombre, voces: { Narrador: VOCES[R.voz] },
      lineas: L.map((txt, k) => ({ id: String(k + 1).padStart(2, '0'), voz: 'Narrador', txt, pausa: k ? .3 : .4 })) }, null, 1));
    prov.push({ id, nombre, gancho, que, ...R, estilo: R.fondo, formato: 'tel', falta: tres(TIPOS[tipo].falta, i), busca: tres(TIPOS[tipo].busca, i),
      bg: oscuro ? hsl(h, 40, 8) : estilo === 'papel' ? hsl(h, 30, 88) : estilo === 'rayas' ? hsl(h, 80, 90) : hsl(h, 70, 95), ink: oscuro ? hsl(h, 50, 95) : hsl(h, 45, 13), ac: oscuro ? hsl(h, 85, 64) : hsl(h, 78, 46) });
    reels.push({ id, guion: id, estilo, formato: 'tel', ...R, clips: [] });
  });
  fs.writeFileSync(path.join(AQUI, 'proyectos.json'), JSON.stringify(prov, null, 1));
  /* las tomas se llenan al grabar (cuántos cuadros salieron) */
  const viejo = fs.existsSync(path.join(AQUI, 'reels.json')) ? JSON.parse(fs.readFileSync(path.join(AQUI, 'reels.json'))) : [];
  for(const r of reels) r.clips = viejo.find((x) => x.id === r.id)?.clips || [];
  fs.writeFileSync(path.join(AQUI, 'reels.json'), JSON.stringify(reels, null, 1));
  console.log('✓', PROYECTOS.length, 'preparados');
}

if(modo === 'voces'){
  for(const [id] of elegidos(args)){ try{ execFileSync('node', [path.join(AQUI, '../voces.mjs'), path.join(AQUI, id)], { stdio: ['ignore', 'ignore', 'inherit'] }); console.log('✓ voz', id); }catch(e){ console.log('✗ voz', id); } }
}

if(modo === 'grabar'){
  const { createRequire } = await import('module');
  const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
  const { grabar, dedo, mover, deslizar, lento } = await import('../../../fadori-campana/grabar/comun.mjs');
  const K = Number(process.env.LENTO || 4), PUERTO = 8600 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PUERTO), '--bind', '127.0.0.1'], { cwd: RAIZ, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--force-device-scale-factor=2', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const reels = JSON.parse(fs.readFileSync(path.join(AQUI, 'reels.json')));
  for(const [id, ruta] of elegidos(args)){
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-MX', timezoneId: 'America/Mexico_City', permissions: ['camera', 'microphone'] });
    await lento(ctx, K); const pg = await ctx.newPage(); await dedo(pg);
    const espera = (s) => pg.waitForTimeout(s * 1000 * K);
    try{
      await pg.goto(`http://127.0.0.1:${PUERTO}/${ruta}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      const rec = await grabar(pg, { calidad: 82 }); await espera(2.6);
      /* si la app abre con «empezar», «entrar» o «jugar», se toca: sin eso sólo se ve la portada */
      const boton = pg.locator('button:visible, a.btn:visible, [role=button]:visible').filter({ hasText: /^\s*(empezar|entrar|jugar|comenzar|iniciar|toca|abrir|probar)/i }).first();
      if(await boton.count().catch(() => 0)){ await boton.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await espera(.8); }
      const bb = await boton.boundingBox().catch(() => null);
      if(bb){ await mover(pg, bb.x + bb.width / 2, bb.y + bb.height / 2, K); await pg.mouse.down(); await pg.waitForTimeout(90 * K); await pg.mouse.up(); await espera(2.2); }
      await deslizar(pg, 430, 1300); await espera(1.3); await deslizar(pg, 430, 1300); await espera(1.3);
      await deslizar(pg, -860, 1500); await espera(1.4);
      const n = await rec.parar(path.join(REC, 'c32-' + id), 60, K), dur = n / 60;
      const r = reels.find((x) => x.id === id), m = dur / 2;
      r.clips = n > 120 ? [{ rec: '../../video/rec/c32-' + id, a: .3, b: m, vel: 1, nota: 'Así se ve', n }, { rec: '../../video/rec/c32-' + id, a: m + .2, b: dur, vel: 1, nota: 'Así funciona', n }] : [];
      console.log(n > 120 ? '✓' : '✗', id, n, 'cuadros');
    }catch(e){ console.log('✗', id, String(e.message).split('\n')[0]); }
    fs.writeFileSync(path.join(AQUI, 'reels.json'), JSON.stringify(reels, null, 1));
    await ctx.close();
  }
  await b.close(); srv.kill();
}

/* las tomas sin pantallas negras: una app 3D que en este navegador sin tarjeta pinta negro se corta antes */
if(modo === 'revisar'){
  const reels = JSON.parse(fs.readFileSync(path.join(AQUI, 'reels.json')));
  for(const r of reels){ const d = path.join(REC, 'c32-' + r.id); if(!fs.existsSync(d) || !r.clips.length) continue;
    const n = r.clips[0].n, luz = [];
    for(let k = 0; k < n; k += 15){ const f = path.join(d, String(k).padStart(5, '0') + '.jpg');
      luz.push(Number(execFileSync('python3.13', ['-c', `from PIL import Image,ImageStat;print(ImageStat.Stat(Image.open('${f}').convert('L').resize((40,86))).mean[0])`]).toString())); }
    /* el tramo bueno más largo (luz > 14) */
    let mejor = [0, 0], ini = -1; luz.concat([0]).forEach((v, j) => { if(v > 14 && ini < 0) ini = j; if(!(v > 14) && ini >= 0){ if(j - ini > mejor[1] - mejor[0]) mejor = [ini, j]; ini = -1; } });
    const a = mejor[0] * 15 / 60 + .2, b = Math.min(n - 1, mejor[1] * 15 - 1) / 60, m = (a + b) / 2;
    if(b - a < 3){ console.log('✗ casi todo negro', r.id); r.clips = []; continue; }
    if(a > .6 || b < (n - 1) / 60 - .3){ r.clips = [{ ...r.clips[0], a, b: m }, { ...r.clips[1], a: m + .2, b }]; console.log('· recortado', r.id, a.toFixed(1), b.toFixed(1)); }
  }
  fs.writeFileSync(path.join(AQUI, 'reels.json'), JSON.stringify(reels, null, 1));
}

if(modo === 'armar'){
  const sal = path.resolve(args[0]); fs.mkdirSync(sal, { recursive: true });
  for(const [id] of elegidos(args.slice(1))){
    const out = path.join(sal, id + '.mp4');
    if(fs.existsSync(out)){ console.log('· ya estaba', id); continue; }
    try{ execFileSync('node', [path.join(RAIZ, 'herramientas/video/armar.mjs'), path.join(AQUI, 'comp.html'), out], { env: { ...process.env, QUERY: 'p=' + id }, stdio: ['ignore', 'ignore', 'pipe'], cwd: RAIZ });
      fs.rmSync(path.join(REC, 'c32-' + id), { recursive: true, force: true }); console.log('✓', id, (fs.statSync(out).size / 1e6).toFixed(1), 'MB'); }
    catch(e){ console.log('✗', id, String(e.stderr ? e.stderr.toString() : e.message).slice(-300)); }
  }
}
