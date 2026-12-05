import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2});
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://127.0.0.1:8761/__s/anim/escena-fija.html'); await pg.waitForFunction(()=>window.listo,null,{timeout:120000});
for(let i=0;i<=150;i++) await pg.evaluate(t=>window.pintar(t),i/30);
await pg.screenshot({path:'fijo-4k.png'}); await b.close();
