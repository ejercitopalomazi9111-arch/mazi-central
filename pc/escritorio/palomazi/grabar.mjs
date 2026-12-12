// Graba los cuadros del fondo: node grabar.mjs <desde> <hasta> <carpeta>   (30 por segundo, 1200 = 40 s)
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const [desde,hasta,dir]=[+process.argv[2],+process.argv[3],process.argv[4]]; fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const pg=await b.newPage({viewport:{width:1920,height:1080}});
pg.on('pageerror',e=>console.log('ERR',e.message)); pg.on('console',m=>{if(m.type()==='error')console.log('C',m.text())});
await pg.goto('http://127.0.0.1:8761/pc/escritorio/palomazi/escena.html'); await pg.waitForFunction(()=>window.listo,null,{timeout:300000});
for(let i=desde;i<hasta;i++){ const f=`${dir}/c${String(i).padStart(4,'0')}.png`; if(fs.existsSync(f)) continue;
  await pg.evaluate(t=>window.pintar(t),i/30); await pg.screenshot({path:f}); if(i%100===0) console.log('cuadro',i); }
await b.close();
