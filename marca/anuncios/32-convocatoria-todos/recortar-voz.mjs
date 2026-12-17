/* Re-parte la voz de un jalón cuando el corte por «los silencios más largos» falló (una coma con pausa larga le ganó
   al punto entre renglones). Junta los renglones que se pidieron juntos (los que se escribieron después de DESDE),
   busca todos los silencios y elige los cortes que mejor cuadran con lo largo de cada frase (programación dinámica).
     DESDE=2026-12-17T09:15Z node recortar-voz.mjs [ids…] */
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { PROYECTOS } from './datos.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), DESDE = Date.parse(process.env.DESDE || '2026-12-17T09:15:00Z');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : PROYECTOS.map((p) => p[0]);
const LIMPIA = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=44100';
const dura = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
for (const id of ids) {
  const dir = path.join(AQUI, id), g = JSON.parse(fs.readFileSync(path.join(dir, 'guion.json'))), vd = path.join(dir, 'voz');
  const lote = g.lineas.filter((l) => fs.statSync(path.join(vd, l.id + '.mp3')).mtimeMs > DESDE);
  if (lote.length < 2) { console.log('·', id, 'nada que re-partir'); continue; }
  /* se vuelven a juntar con medio segundo entre cada pedazo */
  const tmp = path.join(vd, 'junto.wav'), ent = [];
  lote.forEach((l, i) => { if (i) ent.push('-f', 'lavfi', '-t', '0.45', '-i', 'anullsrc=r=24000:cl=mono'); ent.push('-i', path.join(vd, l.id + '.mp3')); });
  const n = lote.length * 2 - 1, filtro = Array.from({ length: n }, (_, i) => `[${i}:a]aresample=24000,aformat=channel_layouts=mono[a${i}]`).join(';') + ';' + Array.from({ length: n }, (_, i) => `[a${i}]`).join('') + `concat=n=${n}:v=0:a=1[o]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...ent, '-filter_complex', filtro, '-map', '[o]', tmp]);
  const log = execFileSync('bash', ['-c', `ffmpeg -hide_banner -i "${tmp}" -af silencedetect=noise=-38dB:d=0.15 -f null - 2>&1`]).toString();
  const total = dura(tmp), sil = [...log.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => ({ a: +m[1], b: +m[2] })).filter((s) => s.a > .2 && s.b < total - .1);
  /* lo esperado de cada frase: proporcional a sus letras (las comas cuentan como pausa) */
  const peso = lote.map((l) => l.txt.length + (l.txt.match(/[,.;:?¿!¡]/g) || []).length * 6), suma = peso.reduce((a, b) => a + b, 0), esp = peso.map((p) => total * p / suma);
  const c = sil.map((s) => ({ m: (s.a + s.b) / 2, d: s.b - s.a })), k = lote.length - 1;
  /* DP: mejor[j][i] = costo de terminar la frase j en el corte i */
  const costo = (dur, e, d) => ((dur - e) / e) ** 2 + (d != null ? .08 / Math.max(.15, d) : 0);
  let mejor = c.map((x) => ({ v: costo(x.m, esp[0], x.d), atras: -1 }));
  const tabla = [mejor];
  for (let j = 1; j < k; j++) { const nuevo = c.map((x, i) => { let b = { v: Infinity, atras: -1 }; for (let h = 0; h < i; h++) { const v = tabla[j - 1][h].v + costo(x.m - c[h].m, esp[j], x.d); if (v < b.v) b = { v, atras: h }; } return b; }); tabla.push(nuevo); }
  let fin = -1, mv = Infinity; tabla[k - 1].forEach((x, i) => { const v = x.v + costo(total - c[i].m, esp[k], null); if (v < mv) { mv = v; fin = i; } });
  if (fin < 0) { console.log('✗', id, 'sin cortes'); continue; }
  const cortes = []; for (let j = k - 1, i = fin; j >= 0; i = tabla[j][i].atras, j--) cortes.unshift(c[i].m);
  const bordes = [0, ...cortes, total], durs = [];
  lote.forEach((l, i) => { const f = path.join(vd, l.id + '.mp3'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(bordes[i]), '-to', String(bordes[i + 1]), '-i', tmp, '-af', LIMPIA, '-b:a', '128k', f]); durs.push(dura(f)); });
  fs.rmSync(tmp);
  const dj = {}; for (const l of g.lineas) dj[l.id] = dura(path.join(vd, l.id + '.mp3')); fs.writeFileSync(path.join(vd, 'duraciones.json'), JSON.stringify(dj, null, 1));
  /* ¿cuadra? segundos por letra entre .035 y .11 */
  const raro = lote.map((l, i) => durs[i] / l.txt.length).some((r) => r < .035 || r > .11);
  console.log(raro ? '⚠' : '✓', id, durs.map((d) => d.toFixed(1)).join(' '), '| esperado', esp.map((d) => d.toFixed(1)).join(' '));
}
