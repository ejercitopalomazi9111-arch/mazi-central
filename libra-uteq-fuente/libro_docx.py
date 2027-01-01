# Edición en Word, con estilos de título reales (sirve el panel de navegación) y tabla de contenido.
import re, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH as AL, WD_BREAK
from docx.oxml.ns import qn
from docx.oxml import OxmlElement as OE
from libro import cargar, FIG, img64, CORTO, BIBLIO, LISTA
NAVY = RGBColor(0x22,0x38,0x4A); GR = RGBColor(0x66,0x66,0x66)
def runs(p, t, size=None, color=None):
    for i, x in enumerate(re.split(r'\*\*(.+?)\*\*', t)):
        for j, y in enumerate(re.split(r'\*(.+?)\*', x)):
            if y: r = p.add_run(y); r.bold = bool(i % 2) or None; r.italic = bool(j % 2) or None; r.font.size = Pt(size) if size else None
            if y and color: r.font.color.rgb = color
    return p
def borde(el, lados, sz=6, c='22384A', tag='w:pBdr'):
    b = OE(tag)
    for l in lados: e = OE('w:' + l); e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), str(sz)); e.set(qn('w:space'), '6'); e.set(qn('w:color'), c); b.append(e)
    el.append(b)
def sombra(pPr): s = OE('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:fill'), 'F4F3F0'); pPr.append(s)
def campo(p, ins, ph=''):
    for t, v in (('begin', 0), ('i', ins), ('separate', 0), ('t', ph), ('end', 0)):
        r = p.add_run()
        if t == 'i': e = OE('w:instrText'); e.set(qn('xml:space'), 'preserve'); e.text = v; r._r.append(e)
        elif t == 't': r.text = v
        else: e = OE('w:fldChar'); e.set(qn('w:fldCharType'), t); r._r.append(e)
def hacer(caps, doc, ruta):
    D = Document(); s = D.sections[0]; s.page_width, s.page_height = Cm(21.59), Cm(27.94); s.left_margin = s.right_margin = Cm(2.4); s.top_margin = s.bottom_margin = Cm(2.2); s.different_first_page_header_footer = True
    st = D.styles; n = st['Normal']; n.font.name = 'Cambria'; n.font.size = Pt(11); n.paragraph_format.space_after = Pt(7); n.paragraph_format.line_spacing = 1.15; n.element.rPr.rFonts.set(qn('w:eastAsia'), 'Cambria')
    for k, z in ((1, 24), (2, 17), (3, 12.5), (4, 11.5)):
        h = st[f'Heading {k}']; h.font.name = 'Calibri'; h.font.size = Pt(z); h.font.bold = True; h.font.italic = False; h.font.color.rgb = NAVY if k != 3 else RGBColor(0x26,0x26,0x26); h.paragraph_format.space_before = Pt(14 if k > 1 else 0); h.paragraph_format.space_after = Pt(5); h.paragraph_format.keep_with_next = True
        rf = h.element.rPr.rFonts; [rf.attrib.pop(a, None) for a in list(rf.attrib) if 'Theme' in a]
    for b in ('List Bullet', 'List Number'): st[b].paragraph_format.space_after = Pt(3)
    p = s.header.paragraphs[0]; runs(p, 'GERALDMED · Atención médica prehospitalaria, nivel básico', 8.5, GR); p = s.footer.paragraphs[0]; p.alignment = AL.CENTER; campo(p, 'PAGE', '1')
    num = [0]
    def lista(xs, orden=False, sz=None):
        for i, x in enumerate(xs, 1):
            if orden: q = D.add_paragraph(); q.paragraph_format.left_indent = Cm(.9); q.paragraph_format.first_line_indent = Cm(-.6); q.paragraph_format.tab_stops.add_tab_stop(Cm(.9)); q.paragraph_format.space_after = Pt(3); runs(q, f'{i}.\t{x}', sz)
            else: runs(D.add_paragraph(style='List Bullet'), x, sz)
    def caja(t, tit, alerta=False):
        q = D.add_paragraph(); q.paragraph_format.left_indent = q.paragraph_format.right_indent = Cm(.3); q.paragraph_format.keep_together = True; pr = q._p.get_or_add_pPr()
        borde(pr, ('top', 'left', 'bottom', 'right'), 6, '8A3B34') if alerta else (borde(pr, ('left',), 12, 'C4C4C4'), sombra(pr)); runs(q, f'**{tit}.** {t}', 10.5)
    def tabla(head, rows):
        nc = len(rows[0]); T = D.add_table(rows=0, cols=nc); borde(T._tbl.tblPr, ('top', 'bottom', 'insideH'), 4, 'B0B0B0', 'w:tblBorders'); T.autofit = False; T._tbl.tblPr.find(qn('w:tblLayout'))
        limp = lambda x: re.sub(r'\*', '', x); al = ([head] if head else []) + rows; pes = [max(6, max(len(limp(r[k])) for r in al)) ** .6 for k in range(nc)]; ws = [16.7 * x / sum(pes) for x in pes]
        for k, w in enumerate(ws): T.columns[k].width = Cm(w)
        for i, r in enumerate(al):
            f = T.add_row(); cab = head and not i; tp = f._tr.get_or_add_trPr(); tp.append(OE('w:cantSplit'))
            if cab: tp.append(OE('w:tblHeader'))
            for k, x in enumerate(r):
                c = f.cells[k]; c.width = Cm(ws[k]); q = c.paragraphs[0]; q.paragraph_format.space_after = Pt(2); q.paragraph_format.space_before = Pt(2); q.paragraph_format.line_spacing = 1.0; runs(q, f'**{limp(x)}**' if cab and x else x, 9.5, NAVY if cab else None)
                for z in q.runs: z.font.name = 'Calibri'
        D.add_paragraph().paragraph_format.space_after = Pt(2)
    def guia(f):  # bloque del docente
        a = len(D.element.body); f()
        for e in list(D.element.body)[a-1:]:
            if e.tag == qn('w:p') and e.find('.//' + qn('w:pBdr')) is None and e.getnext() is not None: borde(e.get_or_add_pPr(), ('left',), 18, '22384A')
    for _ in range(3): D.add_paragraph()
    q = D.add_paragraph(); q.alignment = AL.CENTER; q.add_run().add_picture('geraldmed.jpg', width=Cm(4.4)); q = runs(D.add_paragraph(), 'Consultoría Libra · GERALDMED', 12, GR); q.alignment = AL.CENTER
    for _ in range(3): D.add_paragraph()
    q = runs(D.add_paragraph(), '**Atención médica prehospitalaria**', 32, NAVY); q.alignment = AL.CENTER; q = runs(D.add_paragraph(), 'Nivel básico', 16, GR); q.alignment = AL.CENTER; D.add_paragraph()
    q = runs(D.add_paragraph(), 'Manual del docente' if doc else 'Manual del alumno', 18, NAVY); q.alignment = AL.CENTER; D.add_page_break()
    D.add_heading('Aviso', 2)
    for t in ('Este manual es material de estudio para el programa Técnico en Atención Médica Prehospitalaria, nivel básico. No sustituye la formación presencial, el juicio clínico ni los protocolos autorizados por el responsable médico de cada servicio. Los procedimientos de niveles superiores se explican para reconocerlos, asistir y avisar.', 'Las cifras clínicas deben verificarse contra la guía vigente antes de aplicarse. Requiere la revisión y firma del responsable médico del programa antes de usarse en clase.', 'Revisó (nombre, cédula y firma): ______________________________   Fecha: ______________', 'Texto original. Ilustraciones médicas: Servier Medical Art (smart.servier.com), con licencia Creative Commons Atribución 4.0.'): runs(D.add_paragraph(), t)
    D.add_page_break(); D.add_heading('Contenido', 2); 
    for c in caps:
        q = D.add_paragraph(); q.paragraph_format.space_after = Pt(3); k = OE('w:hyperlink'); k.set(qn('w:anchor'), f"cap{c['n']}"); q._p.append(k); r = q.add_run(f"{c['n']}. {c['t']}"); r.font.color.rgb = NAVY; k.append(r._r)
    for c in caps:
        D.add_page_break(); h = D.add_heading(f"{c['n']}. {c['t']}", 1); borde(h._p.get_or_add_pPr(), ('bottom',), 10); z = OE('w:bookmarkStart'); z.set(qn('w:id'), str(c['n'])); z.set(qn('w:name'), f"cap{c['n']}"); h._p.append(z); z = OE('w:bookmarkEnd'); z.set(qn('w:id'), str(c['n'])); h._p.append(z); cn, cnom, sem, hs, comp = c['donde']; fg = 0
        runs(D.add_paragraph(), f"**Al terminar este capítulo.** {c['obj']}"); runs(D.add_paragraph(), f"Cuatrimestre {cn} · Semana{'s' if '–' in sem else ''} {sem} · {hs} horas{' compartidas con otros módulos' if comp > 1 else ''}", 9.5, GR); runs(D.add_paragraph(), c['intro'], 12)
        if doc:
            g = c['guia']
            def f():
                D.add_heading('Guía del docente', 4); runs(D.add_paragraph(), f"**Pregunta para abrir la clase.** {g['d']}"); runs(D.add_paragraph(), f"**Material.** {g['m']}"); runs(D.add_paragraph(), '**Actividades, en este orden.**'); lista(g['p'], True); runs(D.add_paragraph(), f"**Cuidado con esto.** {g['o']}")
            guia(f)
        for u in c['u']:
            D.add_heading(u['t'], 2)
            for te in u['temas']:
                D.add_heading(f"{te['id']}  {te['t']}", 3)
                fs = ([(img64(FIG[te['id']][0]), FIG[te['id']][1], 5.6)] if te['id'] in FIG else []) + {'30.1.5': [('img/opt/start.png', 'Método START para adultos.', 14)], '18.1.2': [('img/opt/ecg.png', 'Ondas e intervalos del electrocardiograma. Esquema sin escala exacta.', 14)]}.get(te['id'], [])
                for im, pie, w in fs:
                    from PIL import Image; a, b = Image.open(im).size; fg += 1; q = D.add_paragraph(); q.alignment = AL.CENTER; q.paragraph_format.keep_with_next = True; q.paragraph_format.space_after = Pt(2); q.add_run().add_picture(im, width=Cm(min(w, 6.2 * a / b) if w < 10 else w)); q = runs(D.add_paragraph(), f"**Figura {c['n']}-{fg}.** {pie}", 9, GR); q.alignment = AL.CENTER
                for b in te['b']:
                    if b[0] == 'p': q = runs(D.add_paragraph(), b[1]); q.paragraph_format.keep_with_next = b[1].rstrip('*').endswith(':')
                    elif b[0] == 'ul': lista(b[1])
                    elif b[0] == 'tabla': tabla(b[1], b[2])
                    else: caja(b[1], 'Alerta' if b[0] == 'aviso' else 'Ejemplo', b[0] == 'aviso')
        D.add_heading('Resumen del capítulo', 2); lista(c['claves']); D.add_heading('Errores frecuentes', 4); lista(c['errores']); D.add_heading('Estudio de caso', 4); runs(D.add_paragraph(), c['caso']); runs(D.add_paragraph(), '¿Qué amenaza la vida primero? ¿Qué haces y en qué orden? ¿A dónde lo trasladas y qué anotas?')
        if doc: guia(lambda: (D.add_heading('Resolución del caso', 4), runs(D.add_paragraph(), c['resol'])))
        D.add_heading('Preguntas de repaso', 4); lista(c['preg'], True)
        if doc: guia(lambda: (D.add_heading('Respuestas', 4), lista(c['resp'], True)))
        D.add_heading('Práctica', 4); runs(D.add_paragraph(), c['prac'])
        if doc: D.add_heading('Lista de cotejo', 4); tabla(['Criterio', 'Sí / No'], [[x, '☐   ☐'] for x in LISTA + ['Evita los errores frecuentes del capítulo', 'Explica por qué hizo cada acción']])
        D.add_heading('Términos clave', 4)
        for a, b in c['glos']: runs(D.add_paragraph(), f'**{a}.** {b}', 10.5)
        D.add_heading('Referencias del capítulo', 4); lista([CORTO[i] for i in c['ref']], sz=10)
    if not doc:
        D.add_page_break(); D.add_heading('Respuestas', 1)
        for c in caps: D.add_heading(f"Capítulo {c['n']}. {c['t']}", 4); runs(D.add_paragraph(), '**Caso.** ' + c['resol']); lista(c['resp'], True)
    D.add_page_break(); D.add_heading('Bibliografía', 1)
    for b in sorted(BIBLIO): q = runs(D.add_paragraph(), b); q.paragraph_format.left_indent = Cm(1.27); q.paragraph_format.first_line_indent = Cm(-1.27)
    D.save(ruta)
if __name__ == '__main__':
    k = sys.argv[1] == 'd'; hacer(cargar(), k, f"GERALDMED_TAMP_Manual_{'Docente' if k else 'Alumno'}.docx")
