// node porra/arte/sprites.mjs  (con pc/escritorio/servir.mjs corriendo en 8761): deja mano-a.png, mano-b.png y bate.png
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const aqui = path.dirname(new URL(import.meta.url).pathname);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://127.0.0.1:8761/porra/arte/sprites.html'); await p.waitForFunction(() => window.listo);
const guarda = (n, d) => fs.writeFileSync(path.join(aqui, n), Buffer.from(d.split(',')[1], 'base64'));
const pruebas = JSON.parse(process.argv[2] || 'null');
if (pruebas) { for (const [n, que, args] of pruebas) { await p.evaluate((q) => window.poner(q), que); guarda(n, await p.evaluate((a) => window.foto(...a), args)); } }
else console.log(await p.evaluate(() => window.poner('mano')));
await b.close();
