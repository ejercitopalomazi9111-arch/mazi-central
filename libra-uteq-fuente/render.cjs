// uso: node render.cjs laminas <html> <pdf> <carpeta-png>
//      node render.cjs doc <html> <pdf> <pie>
const { chromium } = require('playwright');
const fs = require('fs');
const [modo, htmlF, pdfF, extra] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  if (modo === 'laminas') {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    await p.goto('file://' + process.cwd() + '/' + htmlF); await p.waitForLoadState('networkidle');
    await p.pdf({ path: pdfF, width: '1280px', height: '720px', printBackground: true });
    fs.rmSync(extra, { recursive: true, force: true }); fs.mkdirSync(extra, { recursive: true });
    const ls = await p.$$('section.l');
    for (let i = 0; i < ls.length; i++) await ls[i].screenshot({ path: `${extra}/${String(i + 1).padStart(2, '0')}.png` });
    const malos = await p.$$eval('section.l', ss => ss.map((s, i) => { const q = s.getBoundingClientRect();
      return [...s.querySelectorAll('*')].some(e => { const r = e.getBoundingClientRect(); return !e.closest('.pie') && r.height > 0 && (r.bottom > q.bottom - 62 || r.right > q.right - 40); }) ? i + 1 : 0; }).filter(Boolean));
    console.log(pdfF, ls.length, 'desborde', malos);
  } else {
    const p = await b.newPage();
    await p.goto('file://' + process.cwd() + '/' + htmlF); await p.waitForLoadState('networkidle');
    await p.pdf({ path: pdfF, format: 'Letter', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-size:8pt;color:#666;text-align:center;font-family:Carlito">${extra} · <span class="pageNumber"></span> de <span class="totalPages"></span></div>` });
    console.log(pdfF);
  }
  await b.close();
})();
