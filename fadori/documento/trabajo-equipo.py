"""FORMATO DE TRABAJO EN EQUIPO de Fadori, sobre la plantilla institucional que mandó Carlos
(FORMATO_GENERAL.docx: sólo el encabezado del Rembrandt y el pie; nada de marca de agua ni nada en el centro).

  python3.13 fadori/documento/trabajo-equipo.py <plantilla.docx> <salida.docx> [carpeta de evidencias]

Los datos salen del documento del proyecto (fadori/documento/proyecto.md) y de lo que contó Carlos
el 1 de diciembre. Lo que no sabemos (el nombre del maestro, quién tuvo cada rol fuera del líder y la
exposición) se deja en blanco para llenarlo: «ningún dato sin confirmar».
"""
import sys, os, glob
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

plantilla, salida = sys.argv[1], sys.argv[2]
evidencias = sys.argv[3] if len(sys.argv) > 3 else None
doc = Document(plantilla)
cuerpo = doc.element.body
for hijo in list(cuerpo):                       # se vacía el cuerpo; el encabezado y el pie se quedan
    if hijo.tag != qn('w:sectPr'): cuerpo.remove(hijo)

LETRA = 'Calibri'
def estilo(run, tam=11, negrita=False, color=None):
    run.font.name = LETRA; run._element.rPr.rFonts.set(qn('w:eastAsia'), LETRA)
    run.font.size = Pt(tam); run.bold = negrita
    if color: run.font.color.rgb = RGBColor.from_string(color)

def parrafo(texto='', tam=11, negrita=False, centro=False, antes=0, despues=6, color=None):
    p = doc.add_paragraph()
    pf = p.paragraph_format; pf.space_before = Pt(antes); pf.space_after = Pt(despues); pf.line_spacing = 1.15
    if centro: p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if texto: estilo(p.add_run(texto), tam, negrita, color)
    return p

def bordes(tabla):
    tblPr = tabla._tbl.tblPr
    b = OxmlElement('w:tblBorders')
    for lado in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        e = OxmlElement(f'w:{lado}'); e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), '4'); e.set(qn('w:color'), '000000'); b.append(e)
    tblPr.append(b)

def celda(c, texto, negrita=False, tam=10, sombra=None):
    c.paragraphs[0].text = ''
    lineas = texto if isinstance(texto, list) else [texto]
    for i, l in enumerate(lineas):
        p = c.paragraphs[0] if i == 0 else c.add_paragraph()
        p.paragraph_format.space_after = Pt(1); p.paragraph_format.line_spacing = 1.05
        if isinstance(l, tuple): estilo(p.add_run(l[0]), tam, True); estilo(p.add_run(l[1]), tam)
        else: estilo(p.add_run(l), tam, negrita)
    if sombra:
        tcPr = c._tc.get_or_add_tcPr(); s = OxmlElement('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), sombra); tcPr.append(s)

def tabla(filas, anchos, encabezado=False):
    t = doc.add_table(rows=len(filas), cols=len(anchos)); t.alignment = WD_TABLE_ALIGNMENT.CENTER; bordes(t)
    for i, fila in enumerate(filas):
        for j, txt in enumerate(fila):
            c = t.cell(i, j); c.width = Cm(anchos[j])
            celda(c, txt, negrita=(j == 0 or (encabezado and i == 0)), sombra='EDEDED' if (encabezado and i == 0) else None)
    parrafo(despues=4)
    return t

def caja(titulo, contenido):
    """Un apartado como los del formato: el título en la primera fila y el texto abajo."""
    t = doc.add_table(rows=2, cols=1); t.alignment = WD_TABLE_ALIGNMENT.CENTER; bordes(t)
    celda(t.cell(0, 0), titulo, negrita=True, sombra='EDEDED'); t.cell(0, 0).width = Cm(17)
    celda(t.cell(1, 0), contenido); t.cell(1, 0).width = Cm(17)
    parrafo(despues=4)

# ── página 1 ─────────────────────────────────────────────────────────────
parrafo('FORMATO DE TRABAJO EN EQUIPO', 13, True, centro=True, despues=6)
tabla([['FECHA DEL DÍA', '1 de diciembre de 2026'], ['GRADO', '3.er semestre          GRUPO: 3.1'], ['NOMBRE DEL MAESTRO', '']], [5, 12])
tabla([['NOMBRE DE LA MATERIA', 'Metodología de la Investigación I · STEAM'], ['NOMBRE DEL PROYECTO', 'Fadori · Proyecto Sin Filas']], [5, 12])
caja('OBJETIVO DEL PROYECTO:', 'Reducir el tiempo de espera de los alumnos en la cooperativa del Bachillerato Rembrandt mediante una '
     'aplicación web de pedidos con fila virtual, durante el ciclo escolar agosto – diciembre de 2026.')
caja('OBSERVACIONES O ACUERDOS: (Lo llena el maestro)', ['', ''])

parrafo('ROLES Y FUNCIONES', 11, True, antes=4, despues=4)
tabla([
    ['NOMBRE', 'FUNCIÓN DENTRO DE LA SESIÓN'],
    [['LÍDER', 'Carlos Eduardo Gutiérrez Guevara'], 'Coordinó al equipo y las fechas de cada parcial, programó la aplicación y fue el enlace con el encargado de la cooperativa.'],
    [['INVESTIGACIÓN', ''], 'Observó las filas del recreo, midió los tiempos de espera y reunió las fuentes del marco referencial.'],
    [['MATERIALES', ''], 'Preparó el menú, los precios y las fotos de los platillos, el material de difusión y los carteles para los salones.'],
    [['PRESENTACIÓN', ''], 'Armó la presentación y el documento, con las capturas y los resultados de la aplicación.'],
    [['RELATORÍA', ''], 'Llevó el registro de los acuerdos, los problemas y las mejoras de cada parcial.'],
    [['EXPOSICIÓN', 'Carlos Eduardo Gutiérrez Guevara · Brenda Natalia'], 'Expusieron el proyecto ante el grupo y pasaron a los salones a presentar la aplicación.'],
], [6, 11], encabezado=True)

# ── página 2: las fases ──────────────────────────────────────────────────
doc.add_page_break()
parrafo('FASES', 11, True, despues=4)
caja('INICIO', [
    ('Primer parcial · la idea. ', 'Detectamos que en el recreo, de 10:00 a 10:30, los alumnos pasaban de 15 a 20 minutos formados en '
     'la cooperativa, que atiende una sola persona. Planteamos el problema, la hipótesis y la propuesta: una aplicación en la que '
     'el alumno pide desde su teléfono, recibe un turno y pasa sólo cuando su pedido está listo.'),
    ('Segundo parcial · el inicio del desarrollo. ', 'Diseñamos y programamos las tres partes de Fadori: la app del alumno '
     '(menú, pedido y turno), el mostrador de la cooperativa (tomar, preparar, cobrar y entregar) y la pantalla de turnos.'),
])
caja('DESARROLLO', [
    ('Tercer parcial · implementación y prueba piloto. ', 'La aplicación se puso a funcionar en la cooperativa con pedidos reales. '
     'En la prueba piloto se registraron 20 pedidos, 18 entregados, con una mediana de espera de 3.1 minutos contra los 15 a 20 de antes.'),
    ('Problemas que tuvimos. ', 'Al abrirla al público el menú no se había actualizado con lo que de verdad se vendía ese día, así que '
     'aparecían platillos que no había; faltaban algunos productos que se agregaron después; y al encargado le costó un poco aprender '
     'a usar el mostrador, aunque lo aprendió rápido.'),
    ('Mejoras que hicimos. ', 'Menú editable desde el mostrador, productos nuevos, avisos al teléfono cuando el pedido está listo, '
     'pantalla de turnos para el recreo, cobro con calculadora y control de fiados con estado de cuenta.'),
    ('Difusión. ', 'Pasamos a los grupos y a los salones a presentar la aplicación; en esas semanas sí hubo movimiento y se usó.'),
])
caja('CIERRE', [
    ('Cuarto parcial · entrega. ', 'Se le entregó la aplicación funcionando al 100 % al encargado de la cooperativa. La fila se dividió en '
     'dos: la física, de quienes no quisieron usar la app, y la digital, con atención casi inmediata: unos 2 minutos después de pedir, '
     'el pedido estaba listo y esos alumnos tenían prioridad para recogerlo. Los resultados quedan medidos en la propia aplicación.'),
    ('Lo que quedó pendiente. ', 'Con el tiempo, el encargado dejó de darle seguimiento por decisión propia; es un tema institucional, '
     'no del proyecto. También se quiso lanzar una campaña con descuentos, pero no se consiguió el financiamiento y al equipo le faltó '
     'tiempo para organizarla; queda para el siguiente semestre.'),
    ('Conclusión. ', 'Cumplimos todos los apartados solicitados. Si la escuela no le da continuidad, seguiremos con Fadori como modelo '
     'de negocio fuera de la escuela.'),
])

# ── evidencias ───────────────────────────────────────────────────────────
fotos = sorted(glob.glob(os.path.join(evidencias, '*'))) if evidencias else []
fotos = [f for f in fotos if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
if fotos:
    doc.add_page_break()
    parrafo('EVIDENCIAS', 11, True, despues=6)
    t = doc.add_table(rows=(len(fotos) + 1) // 2 * 2, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, f in enumerate(fotos):
        fila, col = (i // 2) * 2, i % 2
        p = t.cell(fila, col).paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        from PIL import Image
        w, h = Image.open(f).size; alto = min(6.5, 7.8 * h / w)   # cabe en 7.8 × 6.5 cm sin deformarse
        p.add_run().add_picture(f, height=Cm(alto))
        pie = t.cell(fila + 1, col).paragraphs[0]; pie.alignment = WD_ALIGN_PARAGRAPH.CENTER
        nombre = os.path.splitext(os.path.basename(f))[0].split('-', 1)[-1].replace('-', ' ')
        estilo(pie.add_run(nombre[:1].upper() + nombre[1:]), 9, color='555555')
        p.paragraph_format.keep_with_next = True       # el pie de foto no se separa de su foto
    for fila in t.rows: fila._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
doc.save(salida)
print('✓', salida, '·', len(fotos), 'evidencias')
