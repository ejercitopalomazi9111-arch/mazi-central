// ── Un PDF mínimo, sin librerías ──────────────────────────────────────────
// Letra Times (viene en todo lector de PDF), acentos con WinAnsi, páginas
// tamaño carta, títulos de capítulo y párrafos con sangría. Los emojis no
// caben en estas letras y se quitan.

const ANCHO = 612, ALTO = 792, MARGEN = 72;
const ESPECIALES = { '—': 0x97, '–': 0x96, '…': 0x85, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92, '«': 0xab, '»': 0xbb, '¡': 0xa1, '¿': 0xbf, '•': 0x95, '·': 0xb7 };

// texto → bytes WinAnsi (lo que no existe ahí se va)
function winAnsi(t) {
  const out = [];
  for (const ch of String(t)) {
    const c = ch.codePointAt(0);
    if (ESPECIALES[ch]) out.push(ESPECIALES[ch]);
    else if (c >= 32 && c < 127) out.push(c);
    else if (c >= 160 && c <= 255) out.push(c);
  }
  return out;
}
const escapar = (bytes) => bytes.map((b) => (b === 40 || b === 41 || b === 92 ? `\\${String.fromCharCode(b)}` : b < 128 ? String.fromCharCode(b) : `\\${b.toString(8).padStart(3, '0')}`)).join('');

// ancho aproximado de Times-Roman (en milésimas)
const ANGOSTAS = 'iljtfI.,;:!\'"()[]| ';
const anchoLetra = (ch) => (ANGOSTAS.includes(ch) ? 280 : /[mwMW]/.test(ch) ? 830 : /[A-Z]/.test(ch) ? 660 : 480);
const anchoTexto = (t, tam) => [...t].reduce((s, ch) => s + anchoLetra(ch), 0) * tam / 1000;

function partir(texto, tam, ancho) {
  const lineas = [];
  let linea = '';
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const prueba = linea ? `${linea} ${palabra}` : palabra;
    if (anchoTexto(prueba, tam) > ancho && linea) { lineas.push(linea); linea = palabra; } else linea = prueba;
  }
  if (linea) lineas.push(linea);
  return lineas;
}

// bloques: [{ tipo: 'titulo' | 'capitulo' | 'parrafo' | 'centro', texto }]
export function crearPdf(bloques, { titulo = 'Novela' } = {}) {
  const paginas = [];
  let ops = [], y = ALTO - MARGEN;
  const nueva = () => { if (ops.length) paginas.push(ops); ops = []; y = ALTO - MARGEN; };
  const linea = (t, tam, fuente, x) => { ops.push(`BT /${fuente} ${tam} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${escapar(winAnsi(t))}) Tj ET`); };
  for (const b of bloques) {
    if (b.tipo === 'titulo') {
      nueva(); y = ALTO / 2 + 60;
      for (const l of partir(b.texto, 30, ANCHO - 2 * MARGEN)) { linea(l, 30, 'F2', (ANCHO - anchoTexto(l, 30)) / 2); y -= 40; }
      continue;
    }
    if (b.tipo === 'centro') {
      for (const l of partir(b.texto, 13, ANCHO - 2 * MARGEN)) { linea(l, 13, 'F3', (ANCHO - anchoTexto(l, 13)) / 2); y -= 20; }
      continue;
    }
    if (b.tipo === 'capitulo') {
      nueva(); y -= 80;
      for (const l of partir(b.texto, 20, ANCHO - 2 * MARGEN)) { linea(l, 20, 'F2', MARGEN); y -= 28; }
      y -= 20;
      continue;
    }
    const tam = 12, alto = 17;
    const ls = partir(b.texto, tam, ANCHO - 2 * MARGEN - 24);
    ls.forEach((l, k) => {
      if (y < MARGEN) nueva();
      linea(l, tam, 'F1', MARGEN + (k === 0 ? 24 : 0));
      y -= alto;
    });
    y -= 6;
  }
  nueva();
  paginas.forEach((p, k) => p.push(`BT /F1 9 Tf ${(ANCHO / 2 - 6).toFixed(1)} 40 Td (${k + 1}) Tj ET`));

  // ── armar el archivo ──
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const catalogo = add(null), arbol = add(null);
  const fuentes = ['Times-Roman', 'Times-Bold', 'Times-Italic'].map((f) => add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
  const hojas = paginas.map((p) => {
    const flujo = p.join('\n');
    const c = add(`<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`);
    return add(`<< /Type /Page /Parent ${arbol} 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Contents ${c} 0 R /Resources << /Font << /F1 ${fuentes[0]} 0 R /F2 ${fuentes[1]} 0 R /F3 ${fuentes[2]} 0 R >> >> >>`);
  });
  const info = add(`<< /Title (${escapar(winAnsi(titulo))}) /Producer (Grupo Mazi) >>`);
  objs[catalogo - 1] = `<< /Type /Catalog /Pages ${arbol} 0 R >>`;
  objs[arbol - 1] = `<< /Type /Pages /Kids [${hojas.map((h) => `${h} 0 R`).join(' ')}] /Count ${hojas.length} >>`;
  let s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offs = [];
  objs.forEach((o, k) => { offs.push(s.length); s += `${k + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = s.length;
  s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  s += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogo} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  // cada carácter de s ya es un byte (0–255)
  const bytes = new Uint8Array(s.length);
  for (let k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k) & 255;
  return bytes;
}
