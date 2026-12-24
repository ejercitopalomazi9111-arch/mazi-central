/* LA MÚSICA DEL REEL 05, cortada a la línea de tiempo: suena del arranque hasta el portazo (ahí se corta en seco:
   es parte del chiste), silencio de noche con grillos, y el remate de la canción debajo del logo.
     node musica.mjs   → recursos/musica-reel.wav  (la canción es de Mixkit: no se sube al repo) */
import fs from 'fs'; import { execFileSync } from 'child_process';
import { armarLinea, golpes } from './linea.js';
const J = (f) => JSON.parse(fs.readFileSync(f));
const D = J('voz/duraciones.json'), H = {}; for(const h of ['h1', 'h2', 'h3']) H[h] = golpes(J(`voz/${h}.env.json`));
const { T, E, dur } = armarLinea(D, H);
const corte = E.portazo, cola = dur - T.logo.a + .15, finCancion = 110.7;
const silencio = T.logo.a - .15 - corte;
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'recursos/musica.mp3', '-filter_complex',
  `[0:a]atrim=0:${corte},afade=t=out:st=${(corte - .05).toFixed(3)}:d=0.05,asetpts=PTS-STARTPTS[a];` +
  `anullsrc=r=44100:cl=stereo,atrim=0:${silencio}[s];` +
  `[0:a]atrim=${finCancion - cola}:${finCancion},asetpts=PTS-STARTPTS,afade=t=in:d=0.08[c];` +
  `[a]aformat=sample_rates=44100:channel_layouts=stereo[a2];[c]aformat=sample_rates=44100:channel_layouts=stereo[c2];[a2][s][c2]concat=n=3:v=0:a=1[o]`,
  '-map', '[o]', 'recursos/musica-reel.wav']);
console.log('✓ música: corte en', corte.toFixed(2), 's · logo en', T.logo.a.toFixed(2), '· total', dur, 's');
