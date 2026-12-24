/* LA VOZ DEL NARRADOR: cada renglón de guion.json → voz/<id>.mp3 con la voz de Google de la casa (Fenrir) por La Sala,
   más voz/<id>.env.json: lo fuerte que suena cada 1/30 s (para mover la boca) y voz/duraciones.json.
   Sólo pide lo que cambió. La llave va en MAZI_LLAVE (o la lee de .llaves/grupaz.txt), nunca aquí.
     node reels/reel-05-escena-de-bloques/voces.mjs */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
const AQUI = path.dirname(new URL(import.meta.url).pathname), VD = path.join(AQUI, 'voz');
const g = JSON.parse(fs.readFileSync(path.join(AQUI, 'guion.json'), 'utf8'));
const LLAVE = process.env.MAZI_LLAVE || fs.readFileSync(path.join(AQUI, '../../.llaves/grupaz.txt'), 'utf8').trim();
const SALA = 'https://sala.palomazi9111.workers.dev';
const hechas = fs.existsSync(path.join(VD, 'hechas.json')) ? JSON.parse(fs.readFileSync(path.join(VD, 'hechas.json'))) : {};
const dur = {};
for (const l of g.lineas) {
  const voz = l.voz || g.voz, firma = crypto.createHash('sha1').update(voz + l.dice + (l.toma || '') + (l.tempo || g.tempo || 1)).digest('hex');
  const mp3 = path.join(VD, l.id + '.mp3');
  if (hechas[l.id] !== firma || !fs.existsSync(mp3) || process.argv.includes(l.id)) {
    let j = null;
    for (let i = 0; i < 5 && !(j && j.bien); i++) {
      if (i) await new Promise(r => setTimeout(r, 15000 * i));
      const r = await fetch(`${SALA}/api/sala/GRUPAZ/ia-voz`, { method: 'POST', headers: { 'X-Llave': LLAVE, 'content-type': 'application/json' }, body: JSON.stringify({ texto: l.dice, voz }) });
      j = await r.json().catch(() => null);
    }
    if (!j || !j.bien) { console.error('✗', l.id, j && j.error); process.exit(1); }
    const wav = mp3.replace('.mp3', '.wav'), crudo = Buffer.from(j.data, 'base64'); fs.writeFileSync(wav, crudo);
    const sin = crudo.subarray(0, 4).toString('latin1') !== 'RIFF', tasa = String((/rate=(\d+)/.exec(j.mime || '') || [])[1] || 24000);
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...(sin ? ['-f', 's16le', '-ar', tasa, '-ac', '1'] : []), '-i', wav, '-af',
      (l.esfuerzo ? 'atempo=1.35,' : 'atempo=' + (l.tempo || g.tempo || 1) + ',') + 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120,aresample=44100',
      '-ac', '2', '-b:a', '160k', mp3]);
    fs.renameSync(wav, wav.replace('.wav', '.crudo.wav')); hechas[l.id] = firma; fs.writeFileSync(path.join(VD, 'hechas.json'), JSON.stringify(hechas, null, 1)); console.log('✓', l.id);
  }
  dur[l.id] = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]).toString().trim();
  /* envolvente a 30 por segundo, de 0 a 1 */
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', mp3, '-ac', '1', '-ar', '3000', '-f', 's16le', '-']);
  const m = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2), env = [];
  for (let i = 0; i < m.length; i += 100) { let s = 0; for (let k = i; k < Math.min(m.length, i + 100); k++) s += m[k] * m[k]; env.push(Math.sqrt(s / 100) / 32768); }
  const max = Math.max(...env, 1e-6); fs.writeFileSync(path.join(VD, l.id + '.env.json'), JSON.stringify(env.map(v => +(v / max).toFixed(2))));
}
fs.writeFileSync(path.join(VD, 'duraciones.json'), JSON.stringify(dur, null, 1));
console.log(dur);
