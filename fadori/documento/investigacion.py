"""EL DOCUMENTO DE INVESTIGACIÓN DE FADORI sobre la plantilla institucional (FORMATO_GENERAL.docx).

  python3.13 fadori/documento/investigacion.py <FORMATO_GENERAL.docx> <salida.docx>

Sigue el «Reporte de retroalimentación de proyectos STEAM» (Metodología de la Investigación, 7.0):
  · formato uniforme: Arial 12 en TODO (títulos, tablas y pies), texto justificado, interlineado 1.5;
  · sólo el encabezado y el pie de la escuela; nada de marca de agua ni nada en el centro (Carlos, 3 dic);
  · portada institucional, índice con el número de página REAL de cada apartado (dos pasadas con LibreOffice);
  · tablas y figuras numeradas, cada una con su fuente; las evidencias, en anexos.
El texto vive en investigacion.md. Las imágenes salen de img/ y de ../presentacion/ (capturas de la app real).
"""
import sys, os, re, subprocess, tempfile, shutil
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
PLANTILLA, SALIDA = sys.argv[1], sys.argv[2]
LETRA, TAM = 'Arial', 12
INTEGRANTES = ['Carlos Eduardo Gutiérrez Guevara', 'Brenda Natalia', 'Renata Zoe', 'Christopher Yuday', 'Marco Antonio Olivares Olvera']
FUENTE_MD = open(os.path.join(AQUI, 'investigacion.md'), encoding='utf-8').read()
FUENTE_MD = re.sub(r'<!--.*?-->', '', FUENTE_MD, flags=re.S)
APARTADOS = re.findall(r'^## (.+)$', FUENTE_MD, flags=re.M)

def imagen(nombre):
    for d in (os.path.join(AQUI, 'img'), os.path.join(AQUI, '..', 'presentacion')):
        if os.path.exists(os.path.join(d, nombre)): return os.path.join(d, nombre)
    raise FileNotFoundError(nombre)

def armar(paginas):
    doc = Document(PLANTILLA)
    cuerpo = doc.element.body
    for hijo in list(cuerpo):                      # se vacía el cuerpo; el encabezado y el pie se quedan
        if hijo.tag != qn('w:sectPr'): cuerpo.remove(hijo)
    st = doc.styles['Normal']; st.font.name = LETRA; st.font.size = Pt(TAM)
    st.element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), LETRA)

    # número de página en el pie, a la derecha, antes de lo institucional (se cuenta desde la portada)
    pie = doc.sections[0].footer
    p0 = pie.paragraphs[0]._p
    np_ = OxmlElement('w:p'); p0.addprevious(np_)
    from docx.text.paragraph import Paragraph
    pn = Paragraph(np_, pie); pn.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    pn.paragraph_format.space_before = Pt(6); pn.paragraph_format.space_after = Pt(2)
    campo(pn, 'PAGE')

    def run(p, texto, negrita=False, cursiva=False, tam=TAM, color=None):
        r = p.add_run(texto); r.font.name = LETRA; r.font.size = Pt(tam); r.bold = negrita; r.italic = cursiva
        r._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), LETRA)
        if color: r.font.color.rgb = RGBColor.from_string(color)
        return r

    def enlinea(p, texto, negrita=False, tam=TAM):
        """**negrita** y *cursiva* dentro del texto"""
        for parte in re.split(r'(\*\*[^*]+\*\*|\*[^*]+\*)', texto):
            if not parte: continue
            if parte.startswith('**'): run(p, parte[2:-2], True, tam=tam)
            elif parte.startswith('*'): run(p, parte[1:-1], negrita, True, tam=tam)
            else: run(p, parte, negrita, tam=tam)

    def parrafo(texto='', alin='j', antes=0, despues=6, inter=1.5, sangria=None, negrita=False, sin_partir=False):
        p = doc.add_paragraph(); f = p.paragraph_format
        f.space_before = Pt(antes); f.space_after = Pt(despues); f.line_spacing = inter
        p.alignment = {'j': WD_ALIGN_PARAGRAPH.JUSTIFY, 'c': WD_ALIGN_PARAGRAPH.CENTER, 'i': WD_ALIGN_PARAGRAPH.LEFT}[alin]
        if sangria is not None: f.first_line_indent = sangria
        if sin_partir: f.keep_with_next = True
        if texto: enlinea(p, texto, negrita)
        return p

    def salto():
        p = doc.add_paragraph(); p.add_run().add_break(WD_BREAK.PAGE)

    def titulo(texto, nivel):
        p = parrafo(alin='i', antes=0 if nivel == 1 else 6, despues=6, inter=1.5, sin_partir=True)
        run(p, texto.upper() if nivel == 1 else texto, True)
        p.paragraph_format.keep_together = True
        return p

    # ── PORTADA institucional: sólo el encabezado de la escuela y sus datos, centrados ──
    for t, n, a in [('Bachillerato Rembrandt', True, 12), ('Instituto Tecnológico en Programación', True, 0),
                    ('Metodología de la Investigación I · STEAM', False, 18), ('Proyecto de investigación STEAM', False, 36)]:
        parrafo(t, 'c', antes=a, despues=0, negrita=n)
    parrafo('FADORI · PROYECTO SIN FILAS', 'c', antes=6, despues=0, negrita=True)
    parrafo('Aplicación web de pedidos con fila virtual para reducir el tiempo de espera en la cooperativa escolar', 'c', antes=6, despues=0)
    parrafo('Integrantes:', 'c', antes=36, despues=0, negrita=True)
    for n in INTEGRANTES: parrafo(n, 'c', despues=0, inter=1.0)
    parrafo('Grupo: 3.1 · Tercer semestre', 'c', antes=18, despues=0)
    parrafo('Docente: ______________________________', 'c', antes=6, despues=0)
    parrafo('Ciclo académico agosto – diciembre 2026', 'c', antes=6, despues=0)
    parrafo('Santiago de Querétaro, Querétaro, a 3 de diciembre de 2026', 'c', antes=18, despues=0)
    salto()

    # ── ÍNDICE con número de página (lo llena la segunda pasada) ──
    titulo('Índice', 1)
    ancho = doc.sections[0].page_width - doc.sections[0].left_margin - doc.sections[0].right_margin
    for a in APARTADOS:
        p = parrafo(alin='i', antes=1, despues=0, inter=1.0)
        p.paragraph_format.tab_stops.add_tab_stop(ancho, WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
        run(p, a); run(p, '\t' + str((paginas or {}).get(a, "00")))
        for sub in re.findall(r'^### (.+)$', FUENTE_MD.split('## ' + a, 1)[1].split('\n## ', 1)[0], flags=re.M):
            q = parrafo(alin='i', despues=0, inter=1.0); q.paragraph_format.left_indent = Cm(1)
            q.paragraph_format.tab_stops.add_tab_stop(ancho - Cm(1), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
            run(q, sub); run(q, '\t' + str((paginas or {}).get(sub, "00")))
    salto()

    # ── el cuerpo ──
    figura = 0
    bloques = re.split(r'\n\s*\n', FUENTE_MD.strip())
    primero = True
    for b in bloques:
        b = b.strip()
        if not b: continue
        if b.startswith('## '):
            if not primero and not b.startswith('## 1.'): salto()   # cada apartado en hoja nueva
            primero = False
            titulo(b[3:].strip(), 1); continue
        if b.startswith('### '):
            titulo(b[4:].strip(), 2); continue
        if b == '[hoja]': salto(); continue
        if b.startswith('[figura:'):
            for linea in b.splitlines():
                m = re.match(r'\[figura:([^|]+)\|([^\]]+)\]', linea.strip())
                if not m: continue
                figura += 1
                ruta = imagen(m.group(1)); w, h = Image.open(ruta).size
                alto_max, ancho_max = 9.5, 14.5
                ancho_cm = min(ancho_max, alto_max * w / h)
                p = parrafo(alin='c', antes=6, despues=2, inter=1.0, sin_partir=True)
                p.add_run().add_picture(ruta, width=Cm(ancho_cm))
                q = parrafo(alin='c', despues=2, inter=1.15, sin_partir=True)
                run(q, f'Figura {figura}. ', True); run(q, m.group(2).strip(), cursiva=True)
                parrafo('Fuente: elaboración propia (captura de la aplicación Fadori).', 'c', despues=10, inter=1.15)
            continue
        lineas = b.splitlines()
        if all(l.strip().startswith('|') for l in lineas):
            filas = [[c.strip() for c in l.strip().strip('|').split('|')] for l in lineas]
            tabla(doc, filas, run)
            continue
        if re.match(r'^(- |\d+\. )', lineas[0]):
            for l in lineas:
                m = re.match(r'^(- |(\d+)\. )(.*)$', l.strip())
                p = parrafo(despues=3, inter=1.5); p.paragraph_format.left_indent = Cm(1); p.paragraph_format.first_line_indent = Cm(-0.6)
                run(p, ('•' if m.group(1) == '- ' else m.group(2) + '.') + '\t')
                p.paragraph_format.tab_stops.add_tab_stop(Cm(1))
                enlinea(p, m.group(3))
            continue
        texto = ' '.join(l.strip() for l in lineas)
        if texto.startswith('*Fuente') or texto.startswith('*Fuente'):
            parrafo(texto, 'i', despues=10, inter=1.15); continue
        es_tabla = texto.startswith('**Tabla ')
        p = parrafo(texto, 'i' if es_tabla else 'j', antes=6 if es_tabla else 0, despues=4 if es_tabla else 8, sin_partir=es_tabla)
        # referencias APA: sangría francesa
        if APARTADO_ACTUAL(b) == 'ref':
            p.paragraph_format.left_indent = Cm(1.27); p.paragraph_format.first_line_indent = Cm(-1.27); p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    # sin transparencias: las imágenes con canal alfa (los logos del encabezado y el pie, capturas) se asientan sobre
    # blanco, para que el PDF no traiga /SMask (las impresoras las pintan como cuadros negros o tardan horas)
    import io
    for parte in doc.part.package.iter_parts():
        if parte.content_type in ('image/png', 'image/gif'):
            im = Image.open(io.BytesIO(parte.blob))
            if im.mode in ('RGBA', 'LA', 'P'):
                im = im.convert('RGBA'); fondo = Image.new('RGB', im.size, 'white'); fondo.paste(im, mask=im.split()[3])
                b = io.BytesIO(); fondo.save(b, 'PNG', optimize=True); parte._blob = b.getvalue()
    doc.save(SALIDA_TMP if paginas is None else SALIDA)

def APARTADO_ACTUAL(bloque):
    return 'ref' if re.match(r'^[A-ZÁÉÍÓÚÑ][^.]*?\. \((19|20)\d\d|^[A-Z][a-z]+\. \(s\. f\.\)|^Secretaría de Educación Pública y Secretaría de Salud\. \(', bloque) else ''

def campo(p, instr):
    r = p.add_run(); r.font.name = LETRA; r.font.size = Pt(TAM)
    for tipo, txt in (('begin', None), (None, instr), ('separate', None), (None, '1'), ('end', None)):
        if tipo:
            e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), tipo); r._r.append(e)
        elif txt == instr:
            e = OxmlElement('w:instrText'); e.set(qn('xml:space'), 'preserve'); e.text = f' {instr} '; r._r.append(e)
        else:
            e = OxmlElement('w:t'); e.text = txt; r._r.append(e)

def tabla(doc, filas, run):
    n = max(len(f) for f in filas)
    t = doc.add_table(rows=len(filas), cols=n); t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False
    # el ancho de cada columna, según lo que trae (la más larga de cada una, con tope)
    col = lambda j: [re.sub(r'\*', '', f[j]) if j < len(f) else '' for f in filas]
    palabra = lambda j: max((len(w) for c in col(j) for w in c.split()), default=1)
    # la palabra más larga de la columna nunca se parte: ése es su mínimo
    minimos = [palabra(j) * .25 + .5 for j in range(n)]                 # cm: Arial 12 mide ~0.22 cm por letra
    pesos = [min(40, max(len(c) for c in col(j))) for j in range(n)]
    resto = max(0, 15.5 - sum(minimos))
    anchos = [Cm(minimos[j] + resto * pesos[j] / sum(pesos)) for j in range(n)]
    grid = t._tbl.tblGrid
    for j, gc in enumerate(grid.findall(qn('w:gridCol'))): gc.set(qn('w:w'), str(int(anchos[j].twips)))
    tblPr = t._tbl.tblPr; b = OxmlElement('w:tblBorders')
    for lado in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        e = OxmlElement(f'w:{lado}'); e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), '4'); e.set(qn('w:color'), '000000'); b.append(e)
    despues = next((x for x in tblPr if x.tag in (qn('w:shd'), qn('w:tblLayout'), qn('w:tblCellMar'), qn('w:tblLook'))), None)
    if despues is not None: despues.addprevious(b)            # el esquema pide tblBorders antes de tblLayout y tblLook
    else: tblPr.append(b)
    for i, fila in enumerate(filas):
        tr = t.rows[i]._tr; trPr = tr.get_or_add_trPr(); cs = OxmlElement('w:cantSplit'); trPr.append(cs)
        if i == 0: h = OxmlElement('w:tblHeader'); trPr.append(h)
        for j in range(n):
            c = t.cell(i, j); txt = fila[j] if j < len(fila) else ''; c.width = anchos[j]
            p = c.paragraphs[0]; p.paragraph_format.space_after = Pt(2); p.paragraph_format.line_spacing = 1.15
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for parte in re.split(r'(\*\*[^*]+\*\*)', txt):
                if parte.startswith('**'): run(p, parte[2:-2], True)
                elif parte: run(p, parte, i == 0)
            if i == 0:
                tcPr = c._tc.get_or_add_tcPr(); s = OxmlElement('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), 'E7E6E6'); tcPr.append(s)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)

def paginas_de(docx):
    """convierte a PDF con LibreOffice y busca en qué página empieza cada apartado y subapartado"""
    d = tempfile.mkdtemp()
    subprocess.run(['soffice', '--headless', '--norestore', f'-env:UserInstallation=file://{d}/ui', '--convert-to', 'pdf', '--outdir', d, docx], check=True, capture_output=True, timeout=300)
    pdf = os.path.join(d, os.path.basename(docx).rsplit('.', 1)[0] + '.pdf')
    texto = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout
    hojas = texto.split('\f'); res = {}
    titulos = APARTADOS + re.findall(r'^### (.+)$', FUENTE_MD, flags=re.M)
    for t in titulos:
        buscado = (t.upper() if t in APARTADOS else t)
        for i, h in enumerate(hojas[2:], start=3):          # desde la hoja 3: la 1 es la portada y la 2 el índice
            if any(l.strip() == buscado for l in h.splitlines()): res[t] = i; break
    return res, pdf, len(hojas) - (1 if not hojas[-1].strip() else 0)

SALIDA_TMP = SALIDA + '.tmp.docx'
armar(None)
pags, _, _ = paginas_de(SALIDA_TMP)
faltan = [t for t in APARTADOS if t not in pags]
armar(pags)
pags2, pdf, total = paginas_de(SALIDA)
os.remove(SALIDA_TMP)
shutil.copy(pdf, SALIDA.rsplit('.', 1)[0] + '.pdf')
print('páginas:', total, '· índice estable:', pags == pags2, '· sin encontrar:', faltan or 'ninguno')
for t in APARTADOS: print(f'  {pags2.get(t, "?"):>3}  {t}')
