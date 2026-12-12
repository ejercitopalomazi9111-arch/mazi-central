// Saca cuadros sueltos para revisar: node vista.mjs 0 5 10.5 12 ...
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const out=process.env.OUT||'.'; const ts=process.argv.slice(2).map(Number);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const pg=await b.newPage({viewport:{width:1920,height:1080}});
pg.on('pageerror',e=>console.log('ERR',e.message)); pg.on('console',m=>{if(m.type()==='error')console.log('C',m.text())});
await pg.goto('http://127.0.0.1:8761/pc/escritorio/palomazi/escena.html'); await pg.waitForFunction(()=>window.listo,null,{timeout:300000});
for(const t of ts){ await pg.evaluate(t=>window.pintar(t),t); await pg.screenshot({path:`${out}/v-${t}.png`}); }
await b.close();
