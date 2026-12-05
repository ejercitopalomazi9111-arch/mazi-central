import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1024,height:1024}});
await p.goto('file://'+process.cwd()+'/mano.html'); await p.screenshot({path:'mano-trazo.png'}); await b.close();
// después: la silueta rellena y los trazos (los lee cursores.py)
import { execFileSync } from 'child_process';
execFileSync('python3.13',['-c',`
from PIL import Image; import numpy as np, cv2
a=np.asarray(Image.open('mano-trazo.png').convert('L'))<128; st=a.astype(np.uint8)*255
fl=st.copy(); h,w=fl.shape; m=np.zeros((h+2,w+2),np.uint8); cv2.floodFill(fl,m,(0,0),128)
Image.fromarray(((fl!=128)*255).astype(np.uint8)).save('mano-sil.png'); Image.fromarray(st).save('mano-st.png')`]);
