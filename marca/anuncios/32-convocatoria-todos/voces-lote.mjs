/* LA VOZ DE UN JALÓN: Google topa por número de peticiones (429), no por letras. Así que cada reel pide TODOS sus
   renglones pendientes en una sola petición (separados por un párrafo, que Gemini lee con pausa) y aquí se parte por
   los silencios más largos. Deja voz/<id>.mp3, hechas.json y duraciones.json igual que ../voces.mjs, así que ése no
   los vuelve a pedir.   MAZI_LLAVE=… node voces-lote.mjs [ids…] */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { PROYECTOS } from './datos.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SALA = 'https://sala.palomazi9111.workers.dev', LL = process.env.MAZI_LLAVE;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : PROYECTOS.map((p) => p[0]);
const AJ = { stability: .42, similarity_boost: .8, style: .4, use_speaker_boost: true };
const LIMPIA = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120,aresample=44100';
const dura = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
for (const id of ids) {
  const dir = path.join(AQUI, id), g = JSON.parse(fs.readFileSync(path.join(dir, 'guion.json'))), vd = path.join(dir, 'voz'); fs.mkdirSync(vd, { recursive: true });
  const hechas = fs.existsSync(path.join(vd, 'hechas.json')) ? JSON.parse(fs.readFileSync(path.join(vd, 'hechas.json'))) : {};
  const voz = g.voces.Narrador, firma = (t) => crypto.createHash('sha1').update(voz + t + JSON.stringify(AJ)).digest('hex');
  const pend = g.lineas.filter((l) => hechas[l.id] !== firma(l.txt.replace(/\*/g, '')) || !fs.existsSync(path.join(vd, l.id + '.mp3')));
  if (process.env.REVISAR) { console.log(pend.length ? '·' : '✓', id, pend.length); continue; }
  if (pend.length) {
    let j = null;
    for (let i = 0; i < 4 && !(j && j.bien); i++) {
      if (i) await new Promise((ok) => setTimeout(ok, 30000 * i));
      const r = await fetch(`${SALA}/api/sala/GRUPAZ/ia-voz`, { method: 'POST', headers: { 'X-Llave': LL, 'content-type': 'application/json' }, body: JSON.stringify({ texto: pend.map((l) => l.txt.replace(/\*/g, '')).join('\n\n'), voz }) });
      j = await r.json().catch(() => null);
    }
    if (!j?.bien) { console.log('✗', id, j?.error || 'sin voz'); continue; }
    const crudo = Buffer.from(j.data, 'base64'), wav = path.join(vd, 'todo.wav'), tasa = String((/rate=(\d+)/.exec(j.mime || '') || [])[1] || 24000);
    fs.writeFileSync(wav + '.in', crudo);
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...(crudo.subarray(0, 4).toString('latin1') !== 'RIFF' ? ['-f', 's16le', '-ar', tasa, '-ac', '1'] : []), '-i', wav + '.in', '-ar', '24000', '-ac', '1', wav]);
    /* los silencios: se queda con los (n-1) más largos, en orden */
    const err = execFileSync('bash', ['-c', `ffmpeg -hide_banner -i "${wav}" -af silencedetect=noise=-38dB:d=0.25 -f null - 2>&1`]).toString();
    const sil = [...err.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => ({ a: +m[1], b: +m[2] })).filter((s) => s.a > .3);
    const total = dura(wav), cortes = sil.sort((x, y) => (y.b - y.a) - (x.b - x.a)).slice(0, pend.length - 1).sort((x, y) => x.a - y.a);
    if (cortes.length < pend.length - 1) { console.log('✗', id, 'no se distinguen los renglones', cortes.length, '/', pend.length - 1); fs.rmSync(wav); fs.rmSync(wav + '.in'); continue; }
    const bordes = [0, ...cortes.map((c) => (c.a + c.b) / 2), total];
    pend.forEach((l, k) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(bordes[k]), '-to', String(bordes[k + 1]), '-i', wav, '-af', LIMPIA, '-b:a', '128k', path.join(vd, l.id + '.mp3')]); hechas[l.id] = firma(l.txt.replace(/\*/g, '')); });
    fs.rmSync(wav); fs.rmSync(wav + '.in');
  }
  const dur = {}; for (const l of g.lineas) dur[l.id] = dura(path.join(vd, l.id + '.mp3'));
  fs.writeFileSync(path.join(vd, 'hechas.json'), JSON.stringify(hechas, null, 1)); fs.writeFileSync(path.join(vd, 'duraciones.json'), JSON.stringify(dur, null, 1));
  console.log('✓', id, pend.length ? `${pend.length} renglones en una petición` : 'ya estaba', Object.values(dur).map((d) => d.toFixed(1)).join(' '));
}
