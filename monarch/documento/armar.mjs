/* Arma el documento institucional (formato Rembrandt) de MONARCH con la herramienta de Reportes.
   Uso: con un servidor en la raíz del repo (python3 -m http.server 8765 --bind 127.0.0.1)
        node monarch/documento/armar.mjs [salida.pdf] [http://127.0.0.1:8765]
   El cuerpo vive en cuerpo.md; la marca de agua se hornea opaca para que el PDF salga sin transparencias. */
import { readFileSync } from 'node:fs';
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const chromium = pw.chromium || pw.default.chromium;
const cuerpo = readFileSync(new URL('./cuerpo.md', import.meta.url), 'utf-8');
const salida = process.argv[2] || new URL('./MONARCH-investigacion-VR.pdf', import.meta.url).pathname;
const BASE = process.argv[3] || 'http://127.0.0.1:8765';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{ width:1100, height:1000 } });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('ERROR', String(e)));
page.on('dialog', d => { console.log('DIALOGO', d.message()); d.accept(); });
await page.goto(BASE + '/reportes/', { waitUntil:'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil:'networkidle' });
await page.evaluate(() => document.querySelector('[data-tipo="proyecto"]').click());
await page.evaluate(() => cambiarPapel('rembrandt'));
const campos = {
  fTitulo: 'MONARCH: investigación científica y experiencia de realidad virtual sobre la mariposa monarca',
  fFecha: '2026-12-01',
  fGrupo: '3.1',
  fPara: 'Comunidad docente del Bachillerato Rembrandt',
  fLugar: 'Santiago de Querétaro, Qro.',
  fSemestre: 'Tercero',
  fTutor: '',
  fPeriodo: 'Otoño 2026',
  fAutor: 'Carlos Eduardo Gutiérrez Guevara',
  fCargo: 'Responsable del proyecto MONARCH',
  fAutor2: '', fCargo2: '',
  fCuerpo: cuerpo,
};
await page.evaluate((c) => {
  for(const [id, v] of Object.entries(c)){
    const el = document.getElementById(id); el.value = v;
    el.dispatchEvent(new Event('input', { bubbles:true }));
    el.dispatchEvent(new Event('change', { bubbles:true }));
  }
  const s = document.getElementById('oImpresion'); s.value = '1';
  s.dispatchEvent(new Event('input', { bubbles:true })); s.dispatchEvent(new Event('change', { bubbles:true }));
}, campos);
await page.waitForTimeout(800);
await page.evaluate(() => { window.print = () => {}; imprimir(); });
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  for(const img of document.querySelectorAll('.hoja .agua img')){
    if(!img.complete) await new Promise(r => { img.onload = r; img.onerror = r; });
    const op = parseFloat(img.style.opacity || getComputedStyle(img).opacity) || 1;
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height);
    g.globalAlpha = op; g.drawImage(img, 0, 0);
    img.src = c.toDataURL('image/jpeg', .92); img.style.opacity = '1';
    await new Promise(r => { img.onload = r; });
  }
  for(const l of document.querySelectorAll('.hoja .agua .letras')){ l.style.opacity = '1'; l.style.color = '#F1F1F1'; }
});
const info = await page.evaluate(() => ({ hojas: document.querySelectorAll('.hoja').length, inst: R.formato.institucion, tipo: R.tipo, esc: R.formato.impresion }));
console.log(info);
await page.emulateMedia({ media:'print' });
await page.pdf({ path: salida, format:'Letter', printBackground:true, margin:{top:0,bottom:0,left:0,right:0}, preferCSSPageSize:true });
await b.close();
