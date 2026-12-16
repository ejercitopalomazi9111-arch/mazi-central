import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const [W,H,dir,desde,hasta,paso]=[+process.argv[2],+process.argv[3],process.argv[4],+(process.argv[5]||0),+(process.argv[6]||1200),+(process.argv[7]||1)];
fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:8761/${process.env.PAGINA||'__s/vida.html'}?w=${W}&h=${H}&ang=62${process.env.EXTRA||''}`);
await p.waitForFunction(()=>window.listo);
await p.evaluate(()=>{const c=new THREE.Vector3(0,.74,-.08);encuadrar(c,1.62);});
// calentar el resorte una vuelta completa (sin pintar)
await p.evaluate(()=>{for(let i=-1200;i<0;i++){estado(i/30);fisica(1/30);}});
for(let i=0;i<hasta;i++){ await p.evaluate(t=>{estado(t);fisica(1/30);},i/30);
  if(i>=desde && (i-desde)%paso===0){ await p.evaluate(()=>foto()); await p.locator('canvas').screenshot({path:`${dir}/v${String(i).padStart(4,'0')}.png`,omitBackground:true}); } }
await b.close();
