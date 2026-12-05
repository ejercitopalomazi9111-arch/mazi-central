import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const R=new URL('../../../', import.meta.url).pathname;
const luc=JSON.parse(fs.readFileSync(R+'presentaciones/vendor/lucide-1.48.0.json','utf8')).iconos;
const logo=fs.readFileSync(R+'marca/paloma-2026/logo-icono.svg','utf8');
const defsLogo=logo.match(/<defs>[\s\S]*?<\/defs>/)[0].replace(/id="(g1|g2|fi|brillo)"/g,'id="L$1"');
const polys=logo.replace(/<g filter[\s\S]*?<\/g>/,'').match(/<polygon[^>]*>/g).join('').replace(/url\(#(g1|g2)\)/g,'url(#L$1)');
const CARPETAS=[
 ['Grupo Mazi','mazi','#9b2cf0','#4e1186','#cf8bff'],
 ['Proyectos personales','rocket','#17a5bf','#0b5868','#79e6f5'],
 ['Escuela','graduation-cap','#3b6ff0','#1b358f','#93b6ff'],
 ['Documentos escuela','clipboard-list','#ee9322','#97510a','#ffd27c'],
 ['Juegos','gamepad-2','#e8467c','#86183f','#ffa3c2'],
 ['Desarrollo de juegos','blocks','#2cbd6e','#0f6639','#93f2bb'],
 ['Por acomodar','inbox','#7b7690','#3f3b54','#c3bddb'],
];
const svg=(c,t)=>{const [n,g,base,osc,cla]=c; const sw=t<=24?3.1:t<=48?2.5:2.1;
 const glifo=g==='mazi'
  ? `<g filter="url(#gs)"><svg x="83" y="104" width="90" height="90" viewBox="290 470 540 560">${polys.replace(/fill="[^"]*"/g,'fill="#fff"')}</svg></g>`
  : `<g transform="translate(92 118) scale(3)" fill="none" stroke="#fff" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" filter="url(#gs)">${luc[g]}</g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 256 256">
<defs>${defsLogo}
<linearGradient id="fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cla}"/><stop offset=".45" stop-color="${base}"/><stop offset="1" stop-color="${osc}"/></linearGradient>
<linearGradient id="at" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${osc}"/></linearGradient>
<filter id="som" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".35"/></filter>
<filter id="gs" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#000" flood-opacity=".35"/></filter>
</defs>
<g filter="url(#som)">
<path d="M22 58q0-18 18-18h56q10 0 16 8l10 12h94q18 0 18 18v118H22z" fill="url(#at)"/>
<rect x="38" y="70" width="180" height="120" rx="8" fill="#f5f1fb" transform="rotate(-3 128 130)"/>
<rect x="46" y="64" width="168" height="110" rx="8" fill="#ffffff" opacity=".85" transform="rotate(2.5 128 120)"/>
<rect x="16" y="92" width="224" height="136" rx="20" fill="url(#fr)"/>
<path d="M16 112q0-20 20-20h70l-60 136H36q-20 0-20-20z" fill="#fff" opacity=".10"/>
<path d="M36 93.5h184q18 0 18.5 16" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</g>${glifo}</svg>`;};
const b=await chromium.launch(); const p=await b.newPage();
fs.mkdirSync('png',{recursive:true});
for(const c of CARPETAS){ for(const t of [16,24,32,48,64,128,256]){
  await p.setViewportSize({width:t,height:t}); await p.setContent(`<html><body style="margin:0;background:transparent">${svg(c,t)}</body></html>`);
  await p.screenshot({path:`png/${c[0]}-${t}.png`,omitBackground:true,clip:{x:0,y:0,width:t,height:t}}); }
  console.log(c[0]); }
await b.close();
