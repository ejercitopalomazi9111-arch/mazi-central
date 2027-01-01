# Presentaciones editables: texto y tablas nativos, una por capítulo.
import re, os, sys, unicodedata
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor as C_
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree
from PIL import Image
from libro import cargar, img64, FIG, CORTO
NAVY, INK, GR, LN, BG = C_(0x22,0x38,0x4A), C_(0x26,0x26,0x26), C_(0x66,0x66,0x66), C_(0xC4,0xC4,0xC4), C_(0xF4,0xF3,0xF0)
ROJO = C_(0x8A,0x3B,0x34)
W, Y0, YM = 11.93, 1.62, 6.72   # ancho útil, inicio y fin del contenido (pulgadas)
limpio = lambda t: re.sub(r'\*+', '', t)
def frases(t, n=2):
    if len(t.split()) <= 48: return t
    s = re.split(r'(?<=[.?!])\s+(?=[A-ZÁÉÍÓÚ¿«*])', t); r = ' '.join(s[:n])
    return r + ('**' if r.count('**') % 2 else '')
def corridas(p, t, pt, col=INK, bold=False):
    for i, x in enumerate(re.split(r'\*\*(.+?)\*\*', t)):
        if x:
            r = p.add_run(); r.text = limpio(x); f = r.font; f.size = Pt(pt); f.name = 'Calibri'; f.color.rgb = col; f.bold = bool(i % 2) or bold
from PIL import ImageFont
_F = ImageFont.truetype(os.popen('fc-match -f %{file} Carlito:bold').read(), 100)
_w = {}
def ancho_(x):
    if x not in _w: _w[x] = _F.getlength(x) / 100
    return _w[x]
def lineas(t, w, pt):
    cap = w * 72 / pt * .985; n = 1; c = 0; e = ancho_(' ')
    for x in limpio(t).split():
        a = ancho_(x)
        if c and c + e + a > cap: n += 1; c = a
        else: c += (e if c else 0) + a
    return n
class Deck:
    def __init__(s, c):
        s.c = c; s.p = Presentation(); s.p.slide_width = Inches(13.333); s.p.slide_height = Inches(7.5); s.n = 0
    def caja(s, sl, x, y, w, h, anchor=None):
        b = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)); t = b.text_frame; t.word_wrap = True
        t.margin_left = t.margin_right = t.margin_top = t.margin_bottom = 0
        if anchor: t.vertical_anchor = anchor
        return t
    def rect(s, sl, x, y, w, h, fill, line=None):
        r = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)); r.shadow.inherit = False
        r.fill.solid(); r.fill.fore_color.rgb = fill
        st = r._element.find(qn('p:style'));  r._element.remove(st) if st is not None else None
        if line: r.line.color.rgb = line; r.line.width = Pt(1)
        else: r.line.fill.background()
        return r
    def nueva(s, titulo, sobre=''):
        sl = s.p.slides.add_slide(s.p.slide_layouts[5]); s.n += 1; t = sl.shapes.title
        t.left, t.top, t.width, t.height = Inches(.7), Inches(.62), Inches(W), Inches(.76); tf = t.text_frame; tf.word_wrap = True; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.LEFT
        r = p.add_run(); r.text = titulo; r.font.name = 'Georgia'; r.font.bold = True; r.font.color.rgb = NAVY; r.font.size = Pt(28 if len(titulo) < 48 else 22 if len(titulo) < 100 else 18)
        if sobre: corridas(s.caja(sl, .7, .34, W, .28).paragraphs[0], sobre, 13, GR)
        s.rect(sl, .7, 1.43, W, .015, NAVY)
        corridas(s.caja(sl, .7, 7.02, 10.5, .25).paragraphs[0], f"GERALDMED · {s.c['n']}. {s.c['t']}", 11, GR)
        q = s.caja(sl, 11.6, 7.02, 1.03, .25).paragraphs[0]; q.alignment = PP_ALIGN.RIGHT; corridas(q, str(s.n), 11, GR)
        return sl
    def tema(s, titulo, sobre, bs, fig=None, nota=''):
        op = []
        for z in (24, 22, 20, 18, 17, 16):
            try: k, y = s.pinta(titulo, sobre, bs, fig, nota, z, True)
            except Exception: continue
            op.append((k, y < 3.6 and k > 1, -z))
        # menos láminas primero; sin última lámina casi vacía; letra más grande
        m = min(o[0] for o in op); base = min((o for o in op if o[0] == m), key=lambda o: (o[1], o[2]))
        if -base[2] < 18 or base[1]:
            mas = [o for o in op if o[0] == m + 1 and -o[2] >= 18]
            if mas: base = min(mas, key=lambda o: (o[1], o[2]))
        s.pinta(titulo, sobre, bs, fig, nota, -base[2], False)
    def pinta(s, titulo, sobre, bs, fig, nota, PT, seco):
        """reparte los bloques en las láminas que hagan falta"""
        st = dict(sl=None, y=0, w=W, k=0)
        def abre():
            st['sl'] = True if seco else s.nueva(titulo + (' (continúa)' if st['k'] else ''), sobre); st['y'] = Y0; st['w'] = W
            if fig and not st['k']:
                f, pie = fig; o = img64(f); iw, ih = Image.open(o).size; bw, bh = 3.5, 3.7; e = min(bw/iw, bh/ih); w, h = iw*e, ih*e
                st['w'] = 8.1
                if not seco: st['sl'].shapes.add_picture(o, Inches(9.13 + (bw-w)/2), Inches(Y0), Inches(w), Inches(h))
                if not seco: corridas(s.caja(st['sl'], 9.13, Y0 + h + .1, bw, .8).paragraphs[0], pie, 12, GR)
            if nota and not seco: st['sl'].notes_slide.notes_text_frame.text = nota
            st['k'] += 1
        def cabe(h): return st['sl'] is not None and st['y'] + h <= YM
        abre()
        for i, b in enumerate(bs):
            if b[0] in ('p', 'ej', 'aviso'):
                marco = b[0] != 'p'; t = b[1]; pt = PT; w = st['w'] - (.5 if marco else 0); h = lineas(t, w, pt) * pt * 1.22 / 72 + (.34 if marco else 0)
                sig = .9 if b[0] == 'p' and t.rstrip('*').endswith(':') and i + 1 < len(bs) else 0
                if not cabe(h + sig): abre(); w = st['w'] - (.5 if marco else 0); h = lineas(t, w, pt) * pt * 1.22 / 72 + (.34 if marco else 0)
                if seco: pass
                elif marco:
                    s.rect(st['sl'], .7, st['y'], st['w'], h, BG if b[0] == 'ej' else C_(255,255,255), None if b[0] == 'ej' else ROJO)
                    corridas(s.caja(st['sl'], .95, st['y'] + .15, w, h - .3).paragraphs[0], ('**Ejemplo.** ' if b[0] == 'ej' else '**Alerta.** ') + t, pt - 1)
                else: corridas(s.caja(st['sl'], .7, st['y'], w, h).paragraphs[0], t, pt)
                st['y'] += h + .17
            elif b[0] in ('ul', 'ol'):
                pt = PT; xs = list(b[1]); num = 1
                while xs:
                    g = []; y = st['y']
                    while xs:
                        h = lineas(xs[0], st['w'] - .35, pt) * pt * 1.22 / 72 + .075
                        if y + h > YM: break
                        g.append(xs.pop(0)); y += h
                    if g and not (len(g) == 1 and xs):
                        tf = None if seco else s.caja(st['sl'], .7, st['y'], st['w'], y - st['y'])
                        for k, x in enumerate([] if seco else g):
                            p = tf.paragraphs[0] if not k else tf.add_paragraph(); p.space_after = Pt(5); pPr = p._p.get_or_add_pPr(); pPr.set('marL', '320040'); pPr.set('indent', '-320040')
                            if b[0] == 'ul': e = etree.SubElement(pPr, qn('a:buChar')); e.set('char', '•')
                            else: e = etree.SubElement(pPr, qn('a:buAutoNum')); e.set('type', 'arabicPeriod'); e.set('startAt', str(num + k))
                            corridas(p, x, pt)
                        num += len(g); st['y'] = y + .12
                    else: xs = g + xs
                    if xs: abre()
            elif b[0] == 'tabla':
                head, rows = b[1], list(b[2]); nc = len(rows[0]); pt = min(PT - 2, 20) if nc < 5 else min(PT - 3, 16); al = ([head] if head else []) + rows
                pes = [max(6, max(len(limpio(r[k])) for r in al)) ** .62 for k in range(nc)]
                def ancho(): return [st['w'] * x / sum(pes) for x in pes]
                def alto(r, ws): return max(lineas(x, w - .2, pt) for x, w in zip(r, ws)) * pt * 1.22 / 72 + .13
                while rows:
                    ws = ancho(); hh = alto(head, ws) if head else 0; y = st['y'] + hh; g = []
                    for r in rows:
                        h = alto(r, ws)
                        if y + h > YM: break
                        g.append((r, h)); y += h
                    if len(g) < len(rows) and (len(g) < 2 or len(rows) - len(g) < 1) and st['y'] > Y0: abre(); continue
                    if st['w'] < W and len(g) < len(rows): abre(); continue
                    if not g: raise Exception('fila muy alta')
                    if seco: rows = rows[len(g):]; st['y'] = y + .22; (abre() if rows else 0); continue
                    gs = st['sl'].shapes.add_table(len(g) + bool(head), nc, Inches(.7), Inches(st['y']), Inches(st['w']), Inches(y - st['y'])); tb = gs.table
                    tp = tb._tbl.tblPr; tp.set('firstRow', '1' if head else '0'); tp.set('bandRow', '0'); sid = tp.find(qn('a:tableStyleId')); sid.text = '{2D5ABB26-0587-4C30-8999-92F81FD0307C}'
                    for k, w in enumerate(ws): tb.columns[k].width = Inches(w)
                    for i2, (r, h) in enumerate(([(head, hh)] if head else []) + g):
                        tb.rows[i2].height = Inches(h); cab = bool(head) and i2 == 0
                        for k, x in enumerate(r):
                            ce = tb.cell(i2, k); ce.margin_left = ce.margin_right = Inches(.1); ce.margin_top = ce.margin_bottom = Inches(.055)
                            corridas(ce.text_frame.paragraphs[0], x, pt, NAVY if cab else INK, cab or (k == 0 and nc > 1))
                            tc = ce._tc.get_or_add_tcPr(); ln = etree.SubElement(tc, qn('a:lnB')); ln.set('w', '15875' if cab else '6350'); sf = etree.SubElement(ln, qn('a:solidFill')); c_ = etree.SubElement(sf, qn('a:srgbClr')); c_.set('val', '22384A' if cab else 'C4C4C4')
                    rows = rows[len(g):]; st['y'] = y + .22
                    if rows: abre()
        return st['k'], st['y']
def hacer(c, ruta):
    D = Deck(c); cn, cnom, sem, hs, comp = c['donde']
    sl = D.p.slides.add_slide(D.p.slide_layouts[5]); D.n = 1; D.rect(sl, 0, 0, 13.333, .32, NAVY); sl.shapes.add_picture('geraldmed.jpg', Inches(.95), Inches(1.0), height=Inches(1.5))
    corridas(D.caja(sl, 1, 2.85, 11, .4).paragraphs[0], f"Atención médica prehospitalaria · Nivel básico · Capítulo {c['n']}", 18, GR)
    t = sl.shapes.title; t.left, t.top, t.width, t.height = Inches(1), Inches(3.3), Inches(11.3), Inches(1.9); tf = t.text_frame; tf.word_wrap = True; tf.vertical_anchor = MSO_ANCHOR.TOP; tf.margin_left = 0; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.LEFT
    r = p.add_run(); r.text = c['t']; r.font.name = 'Georgia'; r.font.size = Pt(42); r.font.bold = True; r.font.color.rgb = NAVY
    corridas(D.caja(sl, 1, 6.5, 11, .4).paragraphs[0], f"Consultoría Libra · GERALDMED · Cuatrimestre {cn}, semana{'s' if '–' in sem else ''} {sem}", 14, GR)
    D.tema('Al terminar este capítulo', '', [('p', c['obj']), ('p', c['intro'])], nota='Pregunta para abrir la clase: ' + c['guia']['d'])
    D.tema('Contenido', '', [('ol', [f"**{u['t']}**" + (f". {len(u['temas'])} temas" if len(u['temas']) > 1 else '') for u in c['u']])])
    for u in c['u']:
        for te in u['temas']:
            full = '\n\n'.join(limpio(b[1]) if b[0] in ('p', 'ej', 'aviso') else '\n'.join('- ' + limpio(x) for x in b[1]) if b[0] == 'ul' else '\n'.join(' | '.join(map(limpio, r)) for r in ([b[1]] if b[1] else []) + b[2]) for b in te['b'])
            D.tema(te['t'], f"{te['id']} · {u['t']}", [(b[0], frases(b[1])) if b[0] == 'p' else b for b in te['b']], FIG.get(te['id']), full)
            g = {'30.1.5': ('start', 'Método START para adultos', 1.94), '18.1.2': ('ecg', 'Ondas e intervalos del electrocardiograma', 2.78)}.get(te['id'])
            if g: sl = D.nueva(g[1], f"{te['id']} · {u['t']}"); h = min(5.05, 11 / g[2]); sl.shapes.add_picture(f'img/opt/{g[0]}.png', Inches((13.333 - h * g[2]) / 2), Inches(1.7), height=Inches(h))
    D.tema('Resumen', '', [('ul', c['claves'])]); D.tema('Errores frecuentes', '', [('ul', c['errores'])])
    D.tema('Estudio de caso', '', [('p', c['caso']), ('ol', ['¿Qué amenaza la vida primero?', '¿Qué haces y en qué orden?', '¿A dónde lo trasladas?', '¿Qué anotas en el FRAP?'])], nota='Resolución: ' + limpio(c['resol']))
    D.tema('Resolución del caso', '', [('p', c['resol'])]); D.tema('Preguntas de repaso', '', [('ol', c['preg'])], nota='\n'.join(c['resp']))
    D.tema('Referencias', '', [('ul', [CORTO[i] for i in c['ref']] + (['Ilustraciones: Servier Medical Art, CC BY 4.0'] if any(k.startswith(f"{c['n']}.") for k in FIG) else []))])
    D.p.save(ruta); return D.n
slug = lambda t: re.sub(r'[^A-Za-z0-9]+', '_', unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode()).strip('_')
if __name__ == '__main__':
    os.makedirs('dp', exist_ok=True); [os.remove('dp/' + f) for f in os.listdir('dp')]; tot = 0
    for c in cargar(): n = hacer(c, f"dp/{c['cod']}_{slug(c['t'])[:60]}.pptx"); tot += n; print(c['cod'], n, end=' ')
    print('\ntotal', tot)
