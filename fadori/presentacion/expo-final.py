"""La presentación FINAL de Fadori (Carlos, 1 dic 2026): 10 láminas para 10 minutos.

  python3.13 fadori/presentacion/expo-final.py <carpeta de clips> <salida.pptx>

- Láminas 1 y 2 (portada e índice): las INSTITUCIONALES de formato-institucional.pptx; sólo cambia el texto.
- De la 3 a la 9: libres, con los colores de Fadori y un clip en cada una (videos/fadori/clips.html).
- La 10: bibliografía en APA 7.
- Regla de la rúbrica: máximo 15 palabras por lámina además del título (los nombres del equipo y la
  bibliografía no cuentan). El contador del final avisa si alguna se pasa.
"""
import sys, os, copy, subprocess
from pptx import Presentation
from pptx.util import Emu, Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

AQUI = os.path.dirname(os.path.abspath(__file__))
clips, salida = sys.argv[1], sys.argv[2]
p = Presentation(os.path.join(AQUI, 'formato-institucional.pptx'))
W, H = p.slide_width, p.slide_height                      # 20 × 11.25 pulgadas

CAFE, TENUE, NARANJA, VIVO, CREMA, PAPEL, CORTEZA = (RGBColor.from_string(x) for x in
    ('2E1B10', '7A5A42', 'C2410C', 'E8590C', 'FDF8F0', 'FFFDF9', 'E6D5BE'))
LETRA = 'Calibri'

# ── 1 · la portada institucional: sólo el ciclo, el nombre del proyecto y los integrantes ──
def runs(sh): return [r for par in sh.text_frame.paragraphs for r in par.runs]
port = p.slides[0]
for sh in port.shapes:
    if not sh.has_text_frame: continue
    for r in runs(sh):
        if '2025' in r.text: r.text = r.text.replace('2025', '2026')
        if r.text.strip() == 'Carlos Gutierrez': r.text = r.text.replace('Gutierrez', 'Gutiérrez')
for sh in port.shapes:
    if sh.has_text_frame and sh.text_frame.text.strip() == '3.1': sh.width = Emu(1600000); sh.text_frame.word_wrap = False
# el nombre del proyecto, con la misma letra y el mismo azul del «Bachillerato Rembrandt» de la portada
bach = next(sh for sh in port.shapes if sh.has_text_frame and sh.text_frame.text.strip() == 'Bachillerato Rembrandt')
r0 = runs(bach)[0]
tb = port.shapes.add_textbox(bach.left - Emu(400000), bach.top + bach.height + Emu(60000), bach.width + Emu(800000), Emu(700000))
par = tb.text_frame.paragraphs[0]; par.alignment = PP_ALIGN.CENTER
r = par.add_run(); r.text = 'Proyecto Fadori · Sin Filas'
r.font.size = Pt(30); r.font.bold = True; r.font.name = r0.font.name or LETRA
r.font.color.rgb = RGBColor.from_string('1F3A68')

# ── 2 · el índice institucional (la lámina 3 de la plantilla) ──
indice = p.slides[2]
ETIQ = ['Portada', 'Índice', '¿Qué es Fadori?', 'Objetivo', 'Equipo', 'Inicio', 'Desarrollo', 'Resultados', 'Cierre', 'Bibliografía']
viejas = {'Portada': 0, 'Introducción': 1, 'Indice': 2, 'Problema': 3, 'Descripción': 4, 'Objetivo': 5, 'Misión': 6, 'Visión': 7, 'proposito general': 8, 'Proposito específico': 9}
for sh in indice.shapes:
    if not sh.has_text_frame: continue
    k = viejas.get(sh.text_frame.text.strip())
    if k is None: continue
    rs = runs(sh); rs[0].text = ETIQ[k]
    for x in rs[1:]: x.text = ''
    sh.width = Emu(3600000); sh.text_frame.word_wrap = True
    for par in sh.text_frame.paragraphs: par.alignment = PP_ALIGN.LEFT

# ── se quitan las demás láminas de la plantilla ──
lista = p.slides._sldIdLst
for i in sorted([1, 3, 4, 5, 6, 7, 8, 9], reverse=True):
    sid = lista[i]; p.part.drop_rel(sid.rId); lista.remove(sid)

# ── las láminas libres ──
blanco = next(l for l in p.slide_layouts if l.name == 'Blank')
LOGO = os.path.join(AQUI, '..', '..', 'fadori-campana', 'img', 'logo-fadori.png')

def texto(s, x, y, w, h, contenido, tam=34, color=CAFE, negrita=False, alin=PP_ALIGN.LEFT, ancla=MSO_ANCHOR.TOP, interlinea=1.1):
    tb = s.shapes.add_textbox(x, y, w, h); tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = ancla
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, linea in enumerate(contenido if isinstance(contenido, list) else [contenido]):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); par.alignment = alin; par.line_spacing = interlinea
        partes = linea if isinstance(linea, list) else [(linea, color, negrita)]
        for t, c, n in partes:
            r = par.add_run(); r.text = t; r.font.size = Pt(tam); r.font.name = LETRA; r.font.bold = (n is True); r.font.italic = (n == 'i'); r.font.color.rgb = c
    return tb

def rect(s, x, y, w, h, color, redondo=False):
    f = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if redondo else MSO_SHAPE.RECTANGLE, x, y, w, h)
    f.fill.solid(); f.fill.fore_color.rgb = color; f.line.fill.background(); f.shadow.inherit = False
    if redondo: f.adjustments[0] = 0.08
    return f

def portada_de(video):
    img = os.path.join(clips, os.path.splitext(os.path.basename(video))[0] + '-portada.jpg')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', '7', '-i', video, '-frames:v', '1', '-q:v', '3', img], check=True)
    return img

def libre(n, eti, titulo, cuerpo, video=None, imagen=None):
    s = p.slides.add_slide(blanco)
    rect(s, 0, 0, W, H, CREMA)
    s.shapes.add_picture(LOGO, W - Inches(2.6), Inches(.45), height=Inches(1.2))
    texto(s, Inches(.9), Inches(.65), Inches(8), Inches(.5), eti.upper(), 20, NARANJA, True)
    texto(s, Inches(.9), Inches(1.15), Inches(16), Inches(1.4), titulo, 60, CAFE, True)
    medio = Inches(9.1) if (video or imagen) else Inches(18)
    texto(s, Inches(.9), Inches(3.1), medio - Inches(.9), Inches(6.5), cuerpo, 44, CAFE, interlinea=1.15)
    if video:
        x, y, w = Inches(9.6), Inches(3.0), Inches(9.6); h = int(w * 9 / 16)
        rect(s, x - Inches(.12), y - Inches(.12), w + Inches(.24), h + Inches(.24), CORTEZA, redondo=True)
        s.shapes.add_movie(video, x, y, w, h, poster_frame_image=portada_de(video), mime_type='video/mp4')
    if imagen:
        from PIL import Image
        iw, ih = Image.open(imagen).size; cw, ch = Inches(9.6), Inches(7.6)      # cabe en la caja sin salirse ni deformarse
        if iw / ih > cw / ch: w, h = cw, int(cw * ih / iw)
        else: w, h = int(ch * iw / ih), ch
        s.shapes.add_picture(imagen, Inches(9.6) + (cw - w) // 2, Inches(2.7) + (ch - h) // 2, w, h)
    texto(s, Inches(.9), H - Inches(.75), Inches(4), Inches(.4), f'{n}', 18, TENUE)
    return s

CLIP = lambda k: os.path.join(clips, {1: 'Fadori-1-como-funciona.mp4', 2: 'Fadori-2-cooperativa.mp4', 3: 'Fadori-3-historia.mp4', 4: 'Fadori-4-resultados.mp4'}[k])
B = lambda t: (t, NARANJA, True)
N = lambda t: (t, CAFE, False)

libre(3, 'Fadori', '¿Qué es Fadori?', [[N('Pides desde tu teléfono, '), B('recibes turno'), N(' y recoges sin hacer fila.')]], video=CLIP(1))
libre(4, 'El reto', 'Objetivo', [[N('Bajar la espera del recreo de '), B('20 minutos'), N(' a '), B('menos de 5.')]],
      imagen=os.path.join(AQUI, '03-mi-turno.png'))

# equipo: los cinco nombres (no cuentan como palabras) con su inicial en un círculo
s = libre(5, 'Quiénes lo hicimos', 'Nuestro equipo', [])
EQUIPO = [('Carlos Eduardo Gutiérrez', 'Líder y exposición'), ('Brenda Natalia', 'Exposición'), ('Renata Zoe', ''), ('Christopher Yuudai', ''), ('Marco Olvera', '')]
for i, (nom, rol) in enumerate(EQUIPO):
    x = Inches(.9 + i * 3.7); y = Inches(3.6)
    c = s.shapes.add_shape(MSO_SHAPE.OVAL, x + Inches(.6), y, Inches(2.2), Inches(2.2))
    c.fill.solid(); c.fill.fore_color.rgb = VIVO if i < 2 else NARANJA; c.line.fill.background(); c.shadow.inherit = False
    c.text_frame.text = ''.join(w[0] for w in nom.split()[:2]); par = c.text_frame.paragraphs[0]; par.alignment = PP_ALIGN.CENTER
    rr = par.runs[0]; rr.font.size = Pt(54); rr.font.bold = True; rr.font.name = LETRA; rr.font.color.rgb = RGBColor(255, 255, 255)
    texto(s, x - Inches(.2), y + Inches(2.5), Inches(3.8), Inches(1.2), nom, 28, CAFE, True, PP_ALIGN.CENTER)
    if rol: texto(s, x - Inches(.2), y + Inches(3.7), Inches(3.8), Inches(.6), rol, 22, NARANJA, True, PP_ALIGN.CENTER)

libre(6, '1.er y 2.º parcial', 'Inicio', [[N('Detectamos el problema, planteamos la idea y '), B('empezamos a programar.')]], video=CLIP(3))
libre(7, '3.er parcial', 'Desarrollo', [[B('Prueba piloto real.')], [N('Retos: menú sin actualizar, productos faltantes, capacitación.')]], video=CLIP(2))
libre(8, 'Lo que medimos', 'Resultados', [[N('Mediana de '), B('3.1 minutos'), N('; la fila digital se atendía casi al instante.')]], video=CLIP(4))
libre(9, '4.º parcial', 'Cierre', [[B('Entregada al 100 %.')], [N('Pendiente: campaña de descuentos.')], [N('Siguiente: modelo de negocio.')]],
      imagen=os.path.join(AQUI, '04-pantalla-turnos.png'))

# bibliografía, APA 7 con sangría francesa
s = p.slides.add_slide(blanco); rect(s, 0, 0, W, H, CREMA)
s.shapes.add_picture(LOGO, W - Inches(2.6), Inches(.45), height=Inches(1.2))
texto(s, Inches(.9), Inches(.65), Inches(8), Inches(.5), 'FUENTES', 20, NARANJA, True)
texto(s, Inches(.9), Inches(1.15), Inches(16), Inches(1.4), 'Bibliografía', 60, CAFE, True)
REFS = [
    [N('Hernández Sampieri, R., Fernández Collado, C. y Baptista Lucio, P. (2014). '), ('Metodología de la investigación', CAFE, 'i'), N(' (6.ª ed.). McGraw-Hill.')],
    [N('Kleinrock, L. (1975). '), ('Queueing systems, volume 1: Theory', CAFE, 'i'), N('. Wiley.')],
    [N('Maister, D. H. (1985). The psychology of waiting lines. En J. A. Czepiel, M. R. Solomon y C. F. Surprenant (Eds.), '), ('The service encounter', CAFE, 'i'), N(' (pp. 113–123). Lexington Books.')],
    [N('Norman, D. A. (2013). '), ('The design of everyday things', CAFE, 'i'), N(' (ed. revisada). Basic Books.')],
    [N('Taha, H. A. (2012). '), ('Investigación de operaciones', CAFE, 'i'), N(' (9.ª ed.). Pearson Educación.')],
    [N('Yakman, G. (2008). STEAM education: An overview of creating a model of integrative education. En '), ('PATT-19 Conference', CAFE, 'i'), N('. Salt Lake City.')],
]
tb = texto(s, Inches(.9), Inches(2.9), Inches(18), Inches(7.6), REFS, 24, CAFE, interlinea=1.15)
for par in tb.text_frame.paragraphs:                       # sangría francesa de 1.27 cm
    pPr = par._p.get_or_add_pPr(); pPr.set('marL', str(Inches(.5))); pPr.set('indent', str(-Inches(.5))); par.space_after = Pt(12)
texto(s, Inches(.9), H - Inches(.75), Inches(4), Inches(.4), '10', 18, TENUE)

# el guion de cada lámina va en sus notas, para verlo en el modo presentador
import re
G = open(os.path.join(AQUI, 'guion-final.md'), encoding='utf-8').read()
for i, sl in enumerate(p.slides, 1):
    m = re.search(rf'^## {i} · (.+?)$(.*?)(?=^## |\Z)', G, re.S | re.M)
    if m: sl.notes_slide.notes_text_frame.text = (m.group(1) + '\n' + m.group(2).strip()).replace('**', '')
# al borrar láminas de la plantilla quedan huecos en la numeración y python-pptx repite «slide3.xml» al agregar:
# se renombran todas en orden antes de guardar (con el nombre repetido PowerPoint lo da por dañado)
from pptx.opc.packuri import PackURI
for i, sl in enumerate(p.slides, 1): sl.part.partname = PackURI(f'/ppt/slides/tmp{i}.xml')
for i, sl in enumerate(p.slides, 1): sl.part.partname = PackURI(f'/ppt/slides/slide{i}.xml')
p.save(salida)

# ── el contador de palabras de la rúbrica (sin título, sin etiqueta, sin número, sin nombres ni bibliografía) ──
for i, sl in enumerate(p.slides, 1):
    if i in (1, 2, 5, 10): continue
    cajas = [sh for sh in sl.shapes if sh.has_text_frame and sh.text_frame.text.strip()]
    cuerpo = [c.text_frame.text for c in cajas if c.text_frame.paragraphs[0].runs and c.text_frame.paragraphs[0].runs[0].font.size == Pt(44)]
    n = sum(len(t.split()) for t in cuerpo)
    print(('  ✓' if n <= 15 else '  ✗ SE PASA'), f'lámina {i}: {n} palabras')
print('✓', salida, '·', len(p.slides), 'láminas')
