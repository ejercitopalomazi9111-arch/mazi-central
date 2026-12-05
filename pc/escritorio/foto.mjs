import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const [,,q,sal]=process.argv; const P=new URLSearchParams(q); const W=+P.get('w')||1200,H=+P.get('h')||1600;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>{if(m.type()!=='log')console.log('C',m.type(),m.text().slice(0,600))});
await p.goto('http://127.0.0.1:8761/__s/modelo.html?'+q);  // node servir.mjs primero
await p.waitForFunction(()=>window.listo,null,{timeout:120000});
console.log(JSON.stringify(await p.evaluate(()=>[window.info,window.anims])));
await p.locator('canvas').screenshot({path:sal,omitBackground:true});
await b.close();
