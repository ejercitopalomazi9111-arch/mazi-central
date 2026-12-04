"""PRESENTACIÓN FINAL DE FADORI · Proyecto Sin Filas (3 dic 2026).

  python3.13 fadori/presentacion/v3/recursos.py <Fadori-Investigacion.pdf>   (una vez)
  python3.13 fadori/presentacion/v3/presentacion.py <salida.pptx>

Lo que pidió Carlos:
- Lámina 1: la PORTADA institucional (formato-institucional.pptx), sin logos de Fadori: sólo lo de la escuela.
- Lámina 2: el ÍNDICE institucional, con los apartados de la rúbrica (como «Conociendo nuestro ciclo», que sacó 10).
- De la 3 en adelante, diseño libre: una lámina por apartado de la rúbrica de Metodología de la Investigación, oscuras
  color café con brillos naranja, capturas reales de la app y pocas palabras.
- NUNCA la captura de la pantalla de turnos sin nada reproduciéndose (la verde): «se ve horrible» (Carlos, 3 dic).
- Al final, la retroalimentación que nos dieron y qué hicimos con cada punto.
Cada lámina trae en las notas lo que se dice.
"""
import os, sys, copy
from lxml import etree
from pptx import Presentation
from pptx.util import Emu, Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

AQUI = os.path.dirname(os.path.abspath(__file__))
PRES = os.path.join(AQUI, '..')
SALIDA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, 'Fadori-Presentacion.pptx')
p = Presentation(os.path.join(PRES, 'formato-institucional.pptx'))
W, H = p.slide_width, p.slide_height                      # 20 × 11.25 pulgadas
C = lambda x: RGBColor.from_string(x)
BLANCO, CREMA, SUAVE, NAR, NAR_C, NAR_O, AMBAR, ROJO, VERDE, CARD, BORDE, TINTA, CAFE_T = (C(x) for x in
    ('FFFFFF', 'F7EBDD', 'C9A88C', 'E2661A', 'F59A4E', 'A8430C', 'F0A028', 'D9493A', '3FB57A', '2B190F', '4A2E1E', '2E1E12', '6E4426'))
LETRA = 'Calibri'
IMG = os.path.join(AQUI, 'img')
ICONO = lambda n: os.path.join(IMG, 'iconos', n + '.png')
CAP = lambda n: os.path.join(PRES, n)
DOC = lambda n: os.path.join(PRES, '..', 'documento', 'img', n)
HAMB = os.path.join(IMG, 'hamburguesa.png')
I = Inches
A_NS = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
def runs(sh): return [r for par in sh.text_frame.paragraphs for r in par.runs]

APARTADOS = ['Portada', 'Índice', 'Introducción', 'Planteamiento del problema', 'Justificación', 'Objetivos', 'Pregunta de investigación',
             'Antecedentes', 'Metodología', 'Desarrollo del proyecto', 'Resultados', 'Conclusiones', 'Referencias bibliográficas', 'Anexos',
             'Retroalimentación']
NOMBRES = ['Carlos Eduardo Gutiérrez Guevara', 'Brenda Natalia', 'Renata Zoe', 'Christopher Yuday', 'Marco Antonio Olivares Olvera']

# ══ 1 · PORTADA institucional: sólo cambia el texto ══
port = p.slides[0]
VIEJOS = ['Renata Zoe', 'Brenda Natalia', 'Christopher Yuudai', 'Marco Olvera', 'Carlos Gutierrez']
for sh in port.shapes:
    if not sh.has_text_frame: continue
    for r in runs(sh):
        if '2025' in r.text: r.text = r.text.replace('2025', '2026')
    if sh.text_frame.text.strip() == '3.1': sh.width = Emu(1600000); sh.text_frame.word_wrap = False
integ = next(sh for sh in port.shapes if sh.has_text_frame and sh.text_frame.text.startswith('Integrantes'))
k = 0
for r in runs(integ):
    if r.text.strip() in VIEJOS: r.text = NOMBRES[k] if k < len(NOMBRES) else ''; k += 1
integ.width = I(7); integ.text_frame.word_wrap = False
bach = next(sh for sh in port.shapes if sh.has_text_frame and sh.text_frame.text.strip() == 'Bachillerato Rembrandt')
r0 = runs(bach)[0]
tb = port.shapes.add_textbox(I(1.33), bach.top + bach.height + Emu(30000), I(16.1), I(.75))
tf = tb.text_frame; tf.word_wrap = True; tf.margin_top = tf.margin_bottom = 0
par = tf.paragraphs[0]; par.alignment = PP_ALIGN.CENTER
for t, neg in (('Proyecto STEAM: Fadori', True), ('  ·  Sin Filas', False)):
    r = par.add_run(); r.text = t; r.font.size = Pt(28); r.font.bold = neg; r.font.name = r0.font.name or LETRA; r.font.color.rgb = C('1F3A68')

# ══ 2 · ÍNDICE institucional: la lámina «Contenido» de la escuela, con los apartados de la rúbrica ══
ind = p.slides[2]
proto_circ = next(sh for sh in ind.shapes if sh.name == 'Group 19')
proto_num = next(sh for sh in ind.shapes if sh.name == 'TextBox 21')
proto_eti = next(sh for sh in ind.shapes if sh.name == 'TextBox 34')
quitar = [sh for sh in ind.shapes if (sh.shape_type == 6 and sh.name not in ('Group 5',)) or
          (sh.has_text_frame and sh.text_frame.text.strip() not in ('Contenido', 'Bachillerato Rembrandt', ''))]
plantillas = [copy.deepcopy(x._element) for x in (proto_circ, proto_num, proto_eti)]
for sh in quitar: sh._element.getparent().remove(sh._element)
arbol = ind.shapes._spTree
def renglon(n, texto_, x, y):
    c, nn, e = (copy.deepcopy(x_) for x_ in plantillas)
    for el, dx, dy in ((c, 0, 0), (e, 1.42, -.08)):
        off = el.find('.//' + A_NS + 'off'); off.set('x', str(int(I(x + dx)))); off.set('y', str(int(I(y + dy))))
        arbol.append(el)
    for el, t in ((e, texto_),):
        ts = el.findall('.//' + A_NS + 't'); ts[0].text = t
        for sobra in ts[1:]: sobra.text = ''
    # el número de dos cifras se encoge; la etiqueta crece a lo ancho y no se parte
    ext = e.find('.//' + A_NS + 'ext'); ext.set('cx', str(int(I(4.3))))
    bp = e.find('.//' + A_NS + 'bodyPr'); bp.set('wrap', 'square')
    for rp in e.findall('.//' + A_NS + 'rPr'): rp.set('sz', '2000')
    for pp in e.findall('.//' + A_NS + 'p'):                    # la etiqueta, pegada a su número (no centrada)
        ppr = pp.find(A_NS + 'pPr')
        if ppr is None: ppr = etree.SubElement(pp, A_NS + 'pPr'); pp.insert(0, ppr)
        ppr.set('algn', 'l')
    # el número, centrado en su círculo
    tb = ind.shapes.add_textbox(I(x), I(y), I(.84), I(.84)); tf = tb.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; pp = tf.paragraphs[0]; pp.alignment = PP_ALIGN.CENTER
    r = pp.add_run(); r.text = str(n); r.font.size = Pt(20 if n < 10 else 18); r.font.bold = True; r.font.color.rgb = BLANCO; r.font.name = LETRA
for i, t in enumerate(APARTADOS):
    col, fila = (0, i) if i < 8 else (1, i - 8 + 1)
    renglon(i + 1, t, 7.14 if col == 0 else 12.9, 2.77 + fila * .96)
# la lámina 2 de la plantilla (otro proyecto) y de la 4 en adelante se van; el índice queda segundo
lista = p.slides._sldIdLst
ids = list(lista)
for i, sid in enumerate(ids):
    if i not in (0, 2): p.part.drop_rel(sid.rId); lista.remove(sid)
from pptx.opc.packuri import PackURI
ind.part.partname = PackURI('/ppt/slides/slide2.xml')        # si no, la primera lámina nueva también se llamaría slide3.xml

# ══ utilidades del diseño libre ══
blanco = next(l for l in p.slide_layouts if l.name == 'Blank')

def texto(s, x, y, w, h, contenido, tam=30, color=BLANCO, negrita=False, alin=PP_ALIGN.LEFT, ancla=MSO_ANCHOR.TOP, inter=1.06, antes=0, espacio=0):
    tb = s.shapes.add_textbox(x, y, w, h); tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = ancla
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, linea in enumerate(contenido if isinstance(contenido, list) else [contenido]):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); par.alignment = alin; par.line_spacing = inter
        if i and antes: par.space_before = Pt(antes)
        partes = linea if isinstance(linea, list) else [(linea, color, negrita)]
        for t, c, n in partes:
            r = par.add_run(); r.text = t; r.font.size = Pt(tam); r.font.name = LETRA; r.font.bold = (n is True); r.font.color.rgb = c
            if n == 'i': r.font.italic = True
            if espacio: r.font._rPr.set('spc', str(espacio))
    return tb

def forma(s, x, y, w, h, color=CARD, borde=None, redondo=.1, tipo=MSO_SHAPE.ROUNDED_RECTANGLE, grad=None, angulo=0, grosor=1.5):
    f = s.shapes.add_shape(tipo, x, y, w, h); f.shadow.inherit = False
    if tipo == MSO_SHAPE.ROUNDED_RECTANGLE: f.adjustments[0] = redondo
    if grad:
        f.fill.gradient(); f.fill.gradient_angle = angulo
        st = f.fill.gradient_stops; st[0].color.rgb = grad[0]; st[0].position = 0; st[1].color.rgb = grad[1]; st[1].position = 1
    elif color is None: f.fill.background()
    else: f.fill.solid(); f.fill.fore_color.rgb = color
    if borde: f.line.color.rgb = borde; f.line.width = Pt(grosor)
    else: f.line.fill.background()
    return f

def icono(s, nombre, x, y, d, grad=(NAR_C, NAR_O)):
    forma(s, x, y, d, d, tipo=MSO_SHAPE.OVAL, grad=grad, angulo=315)
    t = int(d * .54); s.shapes.add_picture(ICONO(nombre), x + (d - t) // 2, y + (d - t) // 2, t, t)

def redondear(pic, adj=7000):
    sp = pic._element.spPr; pg = sp.find(A_NS + 'prstGeom')
    pg.set('prst', 'roundRect'); av = pg.find(A_NS + 'avLst')
    for g in list(av): av.remove(g)
    gd = etree.SubElement(av, A_NS + 'gd'); gd.set('name', 'adj'); gd.set('fmla', f'val {adj}')

def foto(s, ruta, x, y, h=None, w=None, giro=0, borde=CREMA, adj=6000, grosor=3):
    pic = s.shapes.add_picture(ruta, x, y, height=h, width=w); redondear(pic, adj); pic.rotation = giro
    if borde: pic.line.color.rgb = borde; pic.line.width = Pt(grosor)
    return pic

def telefono(s, ruta, x, y, h, giro=0):
    """una captura de teléfono dentro de un marco oscuro con esquinas redondas, como un teléfono de verdad"""
    from PIL import Image
    iw, ih = Image.open(ruta).size; w = int(h * iw / ih)
    m = int(I(.14))
    marco = forma(s, x - m, y - m, w + 2 * m, h + 2 * m, C('120A05'), C('5A3A26'), redondo=.12, grosor=2.5); marco.rotation = giro
    pic = s.shapes.add_picture(ruta, x, y, w, h); redondear(pic, 9000); pic.rotation = giro
    return w

def chip(s, x, y, t, tam=20, punto=NAR, fondo_=BLANCO, color=TINTA):
    w = I(.78 + len(t) * tam * .0108)
    forma(s, x, y, w, I(.64), fondo_, redondo=.5)
    forma(s, x + I(.22), y + I(.24), I(.16), I(.16), punto, tipo=MSO_SHAPE.OVAL)
    texto(s, x + I(.5), y, w - I(.52), I(.64), t, tam, color, True, ancla=MSO_ANCHOR.MIDDLE)
    return w

def notas(s, txt): s.notes_slide.notes_text_frame.text = txt

def libre(n, eti, titulo, fondo='a', acento=NAR_C):
    s = p.slides.add_slide(blanco)
    s.shapes.add_picture(os.path.join(IMG, f'fondo-{fondo}.jpg'), 0, 0, W, H)
    s.shapes.add_picture(HAMB, W - I(2.05), I(.55), height=I(.78))
    texto(s, W - I(2.15), I(1.35), I(1.6), I(.4), 'Fadori.', 18, CREMA, True, PP_ALIGN.CENTER)
    texto(s, I(.9), I(.62), I(14), I(.5), eti.upper(), 19, acento, True, espacio=300)
    texto(s, I(.9), I(1.08), I(16.4), I(1.3), titulo, 56, BLANCO, True)
    texto(s, W - I(2.4), H - I(.75), I(1.6), I(.4), f'{n:02d}', 18, SUAVE, True, PP_ALIGN.RIGHT)
    return s

B = lambda t, c=NAR_C: (t, c, True)
N = lambda t, c=CREMA: (t, c, False)

# ══ 3 · INTRODUCCIÓN ══
s = libre(3, 'Introducción', 'Fadori: el recreo sin filas')
texto(s, I(.9), I(2.85), I(9.3), I(3), [[N('Pides desde tu teléfono, '), B('recibes turno'), N(' y recoges '), B('sin hacer fila.')]], 40, inter=1.12)
for i, (ic, t, sub) in enumerate([('smartphone', 'Pides', 'menú con foto y precio'), ('ticket', 'Recibes turno', 'y un tiempo estimado'), ('hand-platter', 'Recoges', 'cuando suena el aviso')]):
    y = I(5.55 + i * 1.5)
    icono(s, ic, I(.9), y, I(1.1))
    texto(s, I(2.3), y + I(.05), I(6), I(.6), t, 30, BLANCO, True)
    texto(s, I(2.3), y + I(.6), I(6), I(.5), sub, 22, SUAVE)
telefono(s, CAP('02-menu.png'), I(11.2), I(2.6), I(7.6), giro=-4)
telefono(s, CAP('03-mi-turno.png'), I(15.0), I(2.9), I(7.4), giro=4)
notas(s, 'Fadori es una aplicación web para la cooperativa de la escuela. El alumno ve el menú en su teléfono, hace su pedido, recibe un número '
         'de turno con un tiempo estimado y pasa solo cuando le avisa que está listo. En este trabajo les contamos el problema, cómo lo investigamos, '
         'qué construimos y qué resultados tuvimos.')

# ══ 4 · PLANTEAMIENTO DEL PROBLEMA ══
s = libre(4, 'Planteamiento del problema', 'Medio recreo, formados', 'b')
texto(s, I(.9), I(2.7), I(9), I(2.3), [[B('15–20', NAR)]], 150, inter=.9)
texto(s, I(.9), I(5.0), I(9), I(.8), 'minutos en la fila, de un recreo de 30', 30, CREMA, True)
# la barra del recreo: 30 minutos, la fila se come hasta dos terceras partes
x0, ancho = I(.9), I(8.6)
forma(s, x0, I(6.25), ancho, I(.7), C('3A2416'), redondo=.5)
forma(s, x0, I(6.25), int(ancho * 18 / 30), I(.7), grad=(NAR_C, NAR), angulo=0, redondo=.5)
texto(s, x0, I(7.1), I(5), I(.5), 'en la fila', 20, NAR_C, True)
texto(s, x0 + int(ancho * .6), I(7.1), int(ancho * .4), I(.5), 'para comer', 20, SUAVE, True, PP_ALIGN.RIGHT)
texto(s, I(.9), I(8.1), I(8.8), I(1.6), 'Una sola persona atiende a todos al mismo tiempo.', 26, CREMA)
for i, (ic, t) in enumerate([('users', 'El pasillo se llena'), ('shield', 'La prefectura no puede pasar'), ('clock', 'Nadie sabe cuánto le falta'), ('brain', 'Se regresa a clase sin descansar')]):
    y = I(2.85 + i * 1.95)
    forma(s, I(11.0), y, I(7.9), I(1.6), CARD, BORDE, .18)
    icono(s, ic, I(11.3), y + I(.25), I(1.1), (C('F07A5A'), ROJO) if i % 2 else (NAR_C, NAR_O))
    texto(s, I(12.7), y, I(6), I(1.6), t, 28, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE)
notas(s, 'El recreo dura treinta minutos y la cooperativa la atiende una sola persona. Observamos que cada alumno pasaba de quince a veinte '
         'minutos formado: más de la mitad del recreo. Y no se queda ahí: el pasillo se llena, la prefectura no puede hacer su ronda, nadie sabe '
         'cuánto le falta y se regresa al salón sin haber descansado.')

# ══ 5 · JUSTIFICACIÓN ══
s = libre(5, 'Justificación', 'Ganan tres a la vez', 'c')
for i, (ic, quien, que, g) in enumerate([('users', 'El alumno', 'Recupera su recreo para comer y descansar', (NAR_C, NAR_O)),
                                         ('store', 'La cooperativa', 'Despacha en orden y lleva sus ventas y fiados', (C('FFC46B'), AMBAR)),
                                         ('shield', 'La prefectura', 'Pasillo libre para supervisar', (C('F07A5A'), ROJO))]):
    x = I(.9 + i * 6.12)
    forma(s, x, I(2.85), I(5.8), I(5.9), CARD, BORDE, .07)
    icono(s, ic, x + I(.5), I(3.35), I(1.6), g)
    texto(s, x + I(.5), I(5.25), I(4.9), I(.9), quien, 40, BLANCO, True)
    texto(s, x + I(.5), I(6.2), I(4.9), I(2.2), que, 26, CREMA, inter=1.12)
chip(s, I(.9), I(9.35), 'Además se mide sola: la app registra cada minuto', 22, VERDE)
notas(s, 'Vale la pena porque el recreo existe para comer y descansar. Ganan tres: el alumno recupera su tiempo, la cooperativa despacha en orden '
         'y con registro de ventas y fiados, y la prefectura puede supervisar con el pasillo libre. Y algo importante para investigar: la propia app '
         'registra la hora de cada pedido, así que la espera se mide con datos, no con opiniones.')

# ══ 6 · OBJETIVOS ══
s = libre(6, 'Objetivos', 'De 20 minutos a menos de 5')
forma(s, I(.9), I(2.8), I(18.2), I(2.55), grad=(C('3A2214'), C('2A170C')), angulo=0, borde=NAR, redondo=.14, grosor=2)
icono(s, 'target', I(1.35), I(3.25), I(1.65))
texto(s, I(3.4), I(3.0), I(15.3), I(.5), 'OBJETIVO GENERAL', 19, NAR_C, True, espacio=300)
texto(s, I(3.4), I(3.55), I(15.3), I(1.7), 'Reducir la espera en la cooperativa con una app de pedidos con fila virtual.', 32, BLANCO, True, inter=1.08)
for i, (ic, t) in enumerate([('ruler', 'Medir antes y después'), ('monitor-smartphone', 'Programar tres vistas'), ('bell-ring', 'Turno y aviso al teléfono'), ('wallet', 'Registrar ventas y fiados')]):
    x = I(.9 + (i % 2) * 9.2); y = I(5.85 + (i // 2) * 2.25)
    forma(s, x, y, I(8.9), I(1.95), CARD, BORDE, .16)
    texto(s, x + I(.35), y, I(1.0), I(1.95), f'{i + 1}', 54, C('7A4A2C'), True, ancla=MSO_ANCHOR.MIDDLE)
    icono(s, ic, x + I(1.35), y + I(.4), I(1.15))
    texto(s, x + I(2.8), y, I(5.9), I(1.95), t, 30, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE)
notas(s, 'Nuestro objetivo general: reducir la espera en la cooperativa con una aplicación de pedidos con fila virtual, de veinte minutos a menos '
         'de cinco. Para lograrlo nos pusimos cuatro objetivos: medir antes y después, programar tres vistas —alumno, mostrador y pantalla—, dar '
         'turno y aviso al teléfono, y registrar las ventas y los fiados.')

# ══ 7 · PREGUNTA DE INVESTIGACIÓN ══
s = libre(7, 'Pregunta de investigación', 'Lo que queríamos saber', 'b')
forma(s, I(.9), I(2.85), I(18.2), I(3.9), CARD, BORDE, .1)
texto(s, I(1.35), I(2.55), I(2), I(2), '“', 200, NAR, True)
texto(s, I(2.9), I(3.1), I(15.6), I(3.4), '¿En qué medida una app de pedidos con fila virtual reduce la espera en la cooperativa durante el recreo?', 42, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE, inter=1.1)
for i, (et, t, col, ic) in enumerate([('HIPÓTESIS (Hi)', 'Con Fadori la espera baja de 15–20 a menos de 5 minutos.', VERDE, 'circle-check'),
                                      ('HIPÓTESIS NULA (Ho)', 'Con Fadori la espera no baja.', ROJO, 'circle-x')]):
    x = I(.9 + i * 9.2)
    forma(s, x, I(7.2), I(8.9), I(2.9), CARD, col, .1, grosor=2)
    icono(s, ic, x + I(.4), I(7.55), I(1.05), (col, col))
    texto(s, x + I(1.7), I(7.6), I(6.9), I(.5), et, 19, col, True, espacio=200)
    texto(s, x + I(1.7), I(8.1), I(6.9), I(1.8), t, 28, BLANCO, True, inter=1.08)
notas(s, 'Nuestra pregunta fue: ¿en qué medida una aplicación de pedidos con fila virtual reduce la espera en la cooperativa durante el recreo? '
         'La hipótesis: con Fadori la espera baja de quince o veinte minutos a menos de cinco. La hipótesis nula: que no baja.')

# ══ 8 · ANTECEDENTES ══
s = libre(8, 'Antecedentes', 'Lo que ya existe y lo que le falta', 'c')
for i, (ic, que, falta) in enumerate([('ticket', 'Turnero virtual (Qmatic)', 'No prepara el pedido'), ('smartphone', "McDonald's y Starbucks", 'Varios empleados y tarjeta'),
                                      ('store', 'Preventa escolar (Pine Crest)', 'Quioscos de paga'), ('notebook-pen', 'Cuaderno de fiados', 'Se pierde y no avisa')]):
    y = I(2.85 + i * 1.78)
    forma(s, I(.9), y, I(8.3), I(1.58), CARD, BORDE, .16)
    icono(s, ic, I(1.2), y + I(.27), I(1.05), (C('8A6A55'), C('5A3E2C')))
    texto(s, I(2.55), y + I(.17), I(6.5), I(.6), que, 26, BLANCO, True)
    texto(s, I(2.55), y + I(.82), I(6.5), I(.6), [[('Le falta: ', ROJO, True), (falta, CREMA, False)]], 22)
s.shapes.add_picture(ICONO('arrow-right'), I(9.45), I(5.4), I(1.0), I(1.0))
forma(s, I(10.7), I(2.85), I(8.4), I(7.05), grad=(C('3E2414'), C('2B170C')), angulo=90, borde=NAR, redondo=.07, grosor=2.5)
s.shapes.add_picture(HAMB, I(11.15), I(3.25), height=I(.95))
texto(s, I(12.95), I(3.3), I(6), I(.9), 'Lo que aporta Fadori', 32, NAR_C, True, ancla=MSO_ANCHOR.MIDDLE)
for i, t in enumerate(['Una sola persona despacha', 'Cobro en efectivo', 'Fiados con estado de cuenta', 'Sin teléfono: pide en la tableta', 'Funciona sin internet']):
    y = I(4.65 + i * 1.0)
    s.shapes.add_picture(ICONO('check'), I(11.2), y + I(.06), I(.55), I(.55))
    texto(s, I(12.0), y, I(6.8), I(.7), t, 27, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE)
notas(s, 'Antes de proponer revisamos lo que ya existe. Los turneros virtuales como Qmatic ordenan la espera, pero no preparan el pedido. Las apps de '
         'McDonald\'s y Starbucks están pensadas para muchos empleados y pago con tarjeta. En Pine Crest, una escuela de Florida, la cafetería usa '
         'quioscos y un sistema comercial de paga. Y el cuaderno de fiados se pierde y no avisa a nadie. Nuestra aportación es '
         'adaptar la fila virtual a una cooperativa real: una sola persona, efectivo, fiados con estado de cuenta, una tableta para quien no trae teléfono '
         'y que siga funcionando sin internet.')

# ══ 9 · METODOLOGÍA ══
s = libre(9, 'Metodología', 'Cómo lo investigamos')
for i, (et, t) in enumerate([('ENFOQUE', 'Cuantitativo'), ('TIPO', 'Aplicada'), ('DISEÑO', 'Antes y después')]):
    x = I(.9 + i * 3.05)
    forma(s, x, I(2.85), I(2.85), I(1.9), CARD, BORDE, .14)
    texto(s, x + I(.3), I(3.05), I(2.4), I(.45), et, 17, NAR_C, True, espacio=200)
    texto(s, x + I(.3), I(3.55), I(2.5), I(1.1), t, 27, BLANCO, True, inter=1.0)
for i, (ic, t) in enumerate([('clock', 'Registro de la app'), ('chart-no-axes-column', 'Medidor de la fila'), ('hourglass', 'Cronometraje'), ('list-checks', 'Encuesta')]):
    y = I(5.15 + i * 1.18)
    icono(s, ic, I(.9), y, I(.95), (C('FFC46B'), AMBAR))
    texto(s, I(2.1), y, I(7), I(.95), t, 27, CREMA, True, ancla=MSO_ANCHOR.MIDDLE)
# línea del tiempo de agosto a diciembre
fases = [('AGO', 'Diagnóstico'), ('AGO–SEP', 'Diseño'), ('SEP–OCT', 'Desarrollo'), ('OCT', 'Prueba piloto'), ('NOV', 'Implementación'), ('DIC', 'Entrega')]
forma(s, I(10.65), I(2.85), I(8.45), I(7.2), CARD, BORDE, .06)
forma(s, I(11.55), I(3.45), I(.08), I(6.0), C('6A4430'), redondo=0, tipo=MSO_SHAPE.RECTANGLE)
for i, (mes, t) in enumerate(fases):
    y = I(3.3 + i * 1.07)
    forma(s, I(11.32), y + I(.08), I(.55), I(.55), NAR if i < 6 else C('6A4430'), tipo=MSO_SHAPE.OVAL)
    texto(s, I(12.2), y, I(2.2), I(.7), mes, 20, NAR_C, True, ancla=MSO_ANCHOR.MIDDLE)
    texto(s, I(14.35), y, I(4.6), I(.7), t, 26, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE)
notas(s, 'La investigación fue cuantitativa y aplicada, con un diseño de antes y después: medimos la espera antes de la app y con la app. '
         'Usamos el registro automático de la propia aplicación, un medidor de la fila, una hoja de cronometraje y una encuesta. Trabajamos en seis '
         'fases, de agosto a diciembre: diagnóstico, diseño, desarrollo, prueba piloto, implementación y entrega.')

# ══ 10 · DESARROLLO DEL PROYECTO ══
s = libre(10, 'Desarrollo del proyecto', 'Un parcial, un paso', 'b')
pasos = [('1.er parcial', 'La idea', 'lightbulb'), ('2.º parcial', 'Programamos', 'code'), ('3.er parcial', 'Prueba real', 'rocket'), ('4.º parcial', 'Entregada', 'package-check')]
forma(s, I(1.7), I(3.4), I(16.6), I(.1), C('6A4430'), redondo=0, tipo=MSO_SHAPE.RECTANGLE)
for i, (par_, t, ic) in enumerate(pasos):
    x = I(.9 + i * 4.6)
    icono(s, ic, x + I(.55), I(2.85), I(1.15))
    texto(s, x + I(1.9), I(2.85), I(2.6), I(.5), par_.upper(), 17, NAR_C, True, espacio=150)
    texto(s, x + I(1.9), I(3.3), I(2.6), I(.7), t, 27, BLANCO, True)
foto(s, CAP('05-mostrador.png'), I(.9), I(4.65), h=I(5.35))
foto(s, CAP('12-cobro.png'), I(7.75), I(4.65), h=I(5.35))
foto(s, CAP('10-tablet.png'), I(14.6), I(5.6), w=I(4.5))
texto(s, I(.9), I(10.15), I(6.4), I(.45), 'Mostrador de la cooperativa', 18, SUAVE, True)
texto(s, I(7.75), I(10.15), I(6.4), I(.45), 'Cobro con calculadora', 18, SUAVE, True)
texto(s, I(14.6), I(8.25), I(4.5), I(1.4), [[B('Retos: ', NAR_C), N('menú sin actualizar, productos faltantes y aprender a usarlo.')]], 18, inter=1.08)
notas(s, 'En el primer parcial detectamos el problema y planteamos la idea. En el segundo programamos las vistas: la del alumno, el mostrador de la '
         'cooperativa con su cobro con calculadora y la pantalla de turnos. En el tercero la probamos con pedidos reales; hubo retos: el menú no estaba '
         'actualizado, faltaban productos y a la encargada le costó un poco aprender, y con eso mejoramos la app. En el cuarto se la entregamos '
         'funcionando al cien por ciento.')

# ══ 11 · RESULTADOS ══
s = libre(11, 'Resultados', 'La espera bajó', 'c')
barras = [('Antes · fila presencial', 17.5, '15–20 min', (C('B5A296'), C('8A7568'))), ('Con Fadori · mediana del piloto', 3.1, '3.1 min', (NAR_C, NAR)),
          ('Fila digital · cada pedido', 2.1, '2.1 min', (C('7BE0A8'), VERDE))]
for i, (et, v, t, g) in enumerate(barras):
    y = I(3.0 + i * 1.65)
    texto(s, I(.9), y, I(8), I(.5), et, 22, CREMA, True)
    larga = int(I(9.2) * v / 20)
    forma(s, I(.9), y + I(.55), larga, I(.72), grad=g, angulo=0, redondo=.5)
    texto(s, I(.9) + max(larga, int(I(9.2) * 5 / 20)) + I(.3), y + I(.48), I(3), I(.85), t, 34, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE)
# la meta
for i in range(3):                                         # la meta: una rayita sólo a la altura de cada barra
    forma(s, I(.9) + int(I(9.2) * 5 / 20), I(3.0 + i * 1.65 + .45), I(.05), I(.92), C('F0A028'), redondo=0, tipo=MSO_SHAPE.RECTANGLE)
texto(s, I(.9) + int(I(9.2) * 5 / 20) + I(.12), I(7.75), I(3), I(.45), 'meta: 5 min', 18, AMBAR, True)
for i, (v, et) in enumerate([('20', 'pedidos'), ('18', 'entregados'), ('75 %', 'la usarían (45 de 60)'), ('2', 'máx. en la fila digital')]):
    x = I(13.15 + (i % 2) * 3.0); y = I(2.95 + (i // 2) * 2.55)
    forma(s, x, y, I(2.8), I(2.3), CARD, BORDE, .12)
    texto(s, x, y + I(.25), I(2.8), I(1.1), v, 54, NAR_C, True, PP_ALIGN.CENTER)
    texto(s, x + I(.15), y + I(1.4), I(2.5), I(.8), et, 18, CREMA, True, PP_ALIGN.CENTER, inter=1.0)
foto(s, CAP('08-grafica.png'), I(.9), I(8.35), h=I(2.35), borde=None, adj=4000)
texto(s, I(6.0), I(8.55), I(12.5), I(2), [[N('Piloto del 15, 20 y 21 de octubre (registro de la app) y estimación del equipo tras la entrega. '), B('Hipótesis apoyada.', VERDE)]], 22, inter=1.1)
notas(s, 'Los resultados: antes, la fila presencial era de quince a veinte minutos. Con Fadori, la mediana de la prueba piloto fue de 3.1 minutos, '
         'y ya entregada, cada pedido de la fila digital salía en 2.1 minutos, con dos personas formadas como máximo: nadie esperaba más de cinco '
         'minutos. Registramos 20 pedidos y 18 entregados, y en la encuesta 45 de 60 alumnos, el 75 por ciento, dijeron que la usarían. La hipótesis se apoya.')

# ══ 12 · CONCLUSIONES ══
s = libre(12, 'Conclusiones', 'Funcionó, y lo medimos')
for i, (ic, et, t, col) in enumerate([('trophy', 'LOGRAMOS', 'App entregada al 100 % y espera menor a 5 minutos', VERDE),
                                      ('triangle-alert', 'QUEDÓ PENDIENTE', 'El seguimiento de la cooperativa y la campaña de descuentos', AMBAR),
                                      ('rocket', 'SIGUIENTE', 'Fadori como modelo de negocio para otras escuelas', NAR_C)]):
    x = I(.9 + i * 6.12)
    forma(s, x, I(2.85), I(5.8), I(6.6), CARD, col, .07, grosor=2)
    icono(s, ic, x + I(.5), I(3.35), I(1.55), (col, col))
    texto(s, x + I(.5), I(5.2), I(4.9), I(.5), et, 20, col, True, espacio=250)
    texto(s, x + I(.5), I(5.75), I(4.9), I(3.3), t, 30, BLANCO, True, inter=1.1)
notas(s, 'En conclusión: logramos entregar la app al cien por ciento y bajar la espera a menos de cinco minutos, así que respondimos la pregunta. '
         'Quedó pendiente que la cooperativa le siguiera dando seguimiento, que fue decisión de ellos, y la campaña con descuentos, que no tuvo '
         'financiamiento. Lo siguiente es llevar Fadori como modelo de negocio a otras cooperativas.')

# ══ 13 y 14 · REFERENCIAS, completas en APA 7 (Carlos: «sáltate el límite de palabras y ponlas bien») ══
I_ = lambda t: (t, CREMA, 'i')
R_ = lambda t: (t, CREMA, False)
A_ = lambda t: (t, NAR_C, True)
REFS = [[A_('Crain, J. (2022, 28 de septiembre). '), R_("School's lunchtime queues thing of the past thanks to pre-order. "), I_('FoodService Director. '), R_('https://foodservicedirector.com/k-12-schools/school-s-lunchtime-queues-thing-of-the-past-thanks-to-pre-order')],
        [A_('Erlang, A. K. (1909). '), R_('The theory of probabilities and telephone conversations. '), I_('Nyt Tidsskrift for Matematik B, 20'), R_(', 33–39.')],
        [A_('Hernández Sampieri, R., Fernández Collado, C. y Baptista Lucio, P. (2014). '), I_('Metodología de la investigación'), R_(' (6.ª ed.). McGraw-Hill.')],
        [A_('Kleinrock, L. (1975). '), I_('Queueing systems, volume 1: Theory'), R_('. Wiley.')],
        [A_('Maister, D. H. (1985). '), R_('The psychology of waiting lines. En J. A. Czepiel, M. R. Solomon y C. F. Surprenant (Eds.), '), I_('The service encounter'), R_(' (pp. 113–123). Lexington Books.')],
        [A_("McDonald's. (s. f.). "), I_('Mobile Order & Pay'), R_('. Recuperado el 3 de diciembre de 2026, de https://www.mcdonalds.com/us/es-us/mobile-order-and-pay.html')],
        [A_('Mozilla. (s. f.). '), I_('Aplicaciones web progresivas'), R_('. MDN Web Docs. Recuperado el 21 de octubre de 2026, de https://developer.mozilla.org/es/docs/Web/Progressive_web_apps')],
        [A_('Norman, D. A. (2013). '), I_('The design of everyday things'), R_(' (ed. revisada). Basic Books.')],
        [A_('Qmatic. (s. f.). '), I_('The virtual queuing guide'), R_('. Recuperado el 3 de diciembre de 2026, de https://www.qmatic.com/virtual-queuing-guide')],
        [A_('Secretaría de Educación Pública y Secretaría de Salud. (2024, 30 de septiembre). '), I_('Acuerdo mediante el cual se establecen los lineamientos generales a los que deberán sujetarse la preparación, la distribución y el expendio de los alimentos y bebidas preparados, procesados y a granel, así como el fomento de los estilos de vida saludable en alimentación, dentro de toda escuela del Sistema Educativo Nacional'), R_('. Diario Oficial de la Federación.')],
        [A_('Starbucks Coffee Company. (2025). '), I_('Starbucks'), R_(' [Aplicación móvil]. App Store. https://apps.apple.com/us/app/starbucks/id331177714')],
        [A_('Taha, H. A. (2012). '), I_('Investigación de operaciones'), R_(' (9.ª ed.). Pearson Educación.')],
        [A_('Yakman, G. (2008). '), R_('STEAM education: An overview of creating a model of integrative education. En '), I_("Pupils' Attitudes Towards Technology (PATT-19) Conference"), R_('. Salt Lake City.')]]
for n_, (a0, a1) in ((13, (0, 13)),):
    s = libre(n_, 'Referencias bibliográficas', 'En qué nos basamos', 'b')
    forma(s, I(.9), I(2.65), I(18.2), I(7.85), CARD, BORDE, .04)
    tb = texto(s, I(1.4), I(2.9), I(17.2), I(7.4), REFS[a0:a1], 17.5, inter=1.05, antes=9)
    for par_ in tb.text_frame.paragraphs:                    # sangría francesa, como pide APA
        ppr = par_._p.get_or_add_pPr(); ppr.set('marL', str(int(I(.5)))); ppr.set('indent', str(-int(I(.5))))
    notas(s, 'Estas son nuestras fuentes, completas en formato APA 7: la teoría de colas de Erlang, Kleinrock y Taha; la psicología de la espera de '
             'Maister; el diseño de Norman; la metodología de Hernández Sampieri; los lineamientos de la SEP; Yakman para STEAM; y la competencia: '
             'McDonald\'s, Starbucks, Qmatic y el caso de Pine Crest.' if n_ == 13 else 'Continúan las referencias.')

# ══ 14 · ANEXOS ══
s = libre(14, 'Anexos', 'Las evidencias', 'c')
evid = [(os.path.join(IMG, 'anexo-a.jpg'), 'Trabajo en equipo'), (os.path.join(IMG, 'anexo-b.jpg'), 'Bitácora'), (os.path.join(IMG, 'anexo-d.jpg'), 'Cronometraje'),
        (os.path.join(IMG, 'anexo-e.jpg'), 'Encuesta (45 de 60)'), (CAP('14-estado-cuenta.png'), 'Estado de cuenta'), (DOC('10-carteles.jpg'), 'Carteles con QR')]
for i, (ruta, et) in enumerate(evid):
    x = I(.9 + i * 3.07)
    pic = foto(s, ruta, x, I(3.2), w=I(2.75), borde=None, adj=3000 if i < 4 else 5000)
    texto(s, x, I(7.25), I(2.8), I(.6), et, 22, BLANCO, True)
    texto(s, x, I(7.8), I(2.8), I(.5), f'Anexo {"ABDECC"[i]}', 18, NAR_C, True)
chip(s, I(.9), I(8.9), 'Cada imagen con su fuente: elaboración propia', 20, VERDE)
notas(s, 'En los anexos van todas las evidencias, cada una con su fuente: el formato de trabajo en equipo con los roles, la bitácora de cada parcial, '
         'la hoja de cronometraje, la encuesta de satisfacción y las capturas de la app, como el estado de cuenta de los fiados y los carteles con el '
         'código QR para la difusión.')

# ══ 15 · RETROALIMENTACIÓN ══
s = libre(15, 'Retroalimentación', 'Nos dieron 7. Esto corregimos', 'b')
puntos = ['Índice con número de página', 'Introducción completa', 'Estructura metodológica', 'Formato uniforme, Arial 12', 'Referencias en APA',
          'Evidencias en anexos con fuente', 'Innovación explicada', 'Uso responsable de la IA']
for i, t in enumerate(puntos):
    col, fila = divmod(i, 4)
    x = I(.9 + col * 9.2); y = I(2.9 + fila * 1.8)
    forma(s, x, y, I(8.9), I(1.5), CARD, BORDE, .18)
    forma(s, x + I(.3), y + I(.3), I(.9), I(.9), VERDE, tipo=MSO_SHAPE.OVAL)
    s.shapes.add_picture(ICONO('check'), x + I(.47), y + I(.47), I(.56), I(.56))
    texto(s, x + I(1.5), y, I(7.2), I(1.5), t, 28, BLANCO, True, ancla=MSO_ANCHOR.MIDDLE)
notas(s, 'En la entrega anterior nos dieron siete y nos pidieron reorganizar todo con la estructura de Metodología de la Investigación. Corregimos cada '
         'punto: índice con número de página, introducción, estructura metodológica completa, formato uniforme en Arial 12, referencias en APA, '
         'evidencias en anexos con su fuente, explicamos qué aporta de nuevo Fadori y declaramos el uso responsable de la inteligencia artificial. '
         'Muchas gracias.')

# ══ 16 · GRACIAS ══
s = p.slides.add_slide(blanco)
s.shapes.add_picture(os.path.join(IMG, 'fondo-a.jpg'), 0, 0, W, H)
hb = s.shapes.add_picture(HAMB, 0, I(1.6), height=I(3.6)); hb.left = int((W - hb.width) / 2)
texto(s, 0, I(5.5), W, I(1.6), '¡Gracias!', 96, BLANCO, True, PP_ALIGN.CENTER)
texto(s, 0, I(7.25), W, I(.8), 'Fadori · Proyecto Sin Filas', 34, NAR_C, True, PP_ALIGN.CENTER)
texto(s, 0, I(8.3), W, I(.6), '   ·   '.join(n.split()[0] + (' ' + n.split()[1] if len(n.split()) > 2 else '') for n in NOMBRES), 22, CREMA, False, PP_ALIGN.CENTER)
notas(s, 'Gracias. ¿Tienen alguna pregunta?')

p.save(SALIDA)
# palabras por lámina (lo que se lee en pantalla), para no pasarse
for i, sl in enumerate(p.slides, 1):
    n = sum(len(sh.text_frame.text.split()) for sh in sl.shapes if sh.has_text_frame)
    print(f'{i:2d}  {n:3d} palabras')
print('guardado', SALIDA)
