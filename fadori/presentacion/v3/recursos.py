"""Fondos, íconos y recortes de la presentación final de Fadori (3 dic 2026). Se corre una vez; salen en img/.

  python3.13 fadori/presentacion/v3/recursos.py <Fadori-Investigacion.pdf>

- Tres fondos oscuros color café espresso con brillos naranja y ámbar, rayas finas y polvito (hechos con numpy).
- Íconos de Lucide 1.48.0 (ISC) en blanco, pintados con el Chromium.
- La hamburguesa del logo de Fadori, recortada sin la palabra (la palabra es oscura y no se lee sobre café).
- Miniaturas de las hojas de anexos del documento de investigación, para la lámina de Anexos.
"""
import os, sys, subprocess, json, random
import numpy as np
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(AQUI, 'img'); os.makedirs(IMG, exist_ok=True)
FADORI = os.path.join(AQUI, '..', '..')
W, H = 2400, 1350

def fondo(nombre, brillos, sem):
    r = random.Random(sem)
    yy, xx = np.mgrid[0:H, 0:W].astype('float32')
    t = np.clip((xx / W * .55 + yy / H * .45), 0, 1)[..., None]
    a, b = np.array((22, 12, 7), 'float32'), np.array((40, 22, 12), 'float32')
    im = a * (1 - t) + b * t
    for (x, y, rad, col, k) in brillos:
        g = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * (rad * 1.1) ** 2))[..., None]
        im = im + np.array(col, 'float32') * g * k
    raya = ((xx - yy * .6) % 120 < 44).astype('float32')[..., None]
    im = im + raya * 5
    im = Image.fromarray(np.clip(im, 0, 255).astype('uint8'))
    d = ImageDraw.Draw(im)
    for _ in range(120):
        x, y, s = r.randint(0, W), r.randint(0, H), r.choice((2, 2, 3, 4))
        c = r.randint(120, 210); d.ellipse([x, y, x + s, y + s], fill=(c, int(c * .78), int(c * .55)))
    im.save(os.path.join(IMG, nombre), quality=90)

NARANJA, AMBAR, ROJO = (226, 102, 26), (240, 160, 40), (190, 60, 30)
fondo('fondo-a.jpg', [(320, 180, 430, NARANJA, .55), (2200, 1260, 480, AMBAR, .38)], 1)
fondo('fondo-b.jpg', [(2150, 140, 430, NARANJA, .5), (200, 1260, 470, ROJO, .45)], 2)
fondo('fondo-c.jpg', [(1200, -120, 540, NARANJA, .5), (2300, 1220, 380, AMBAR, .35), (0, 1300, 360, ROJO, .4)], 3)

# la hamburguesa del logo, sin la palabra
logo = Image.open(os.path.join(FADORI, 'marca', 'logo-fadori.png')).convert('RGBA')
a = np.array(logo)[..., 3]; filas = np.where(a.max(1) > 20)[0]
# la palabra está abajo: se corta en el primer hueco transparente debajo de la hamburguesa
corte = next(y for y in range(int(logo.height * .45), logo.height) if (a[y] > 20).sum() == 0)
hb = logo.crop((0, 0, logo.width, corte)); hb = hb.crop(hb.getbbox()); hb.save(os.path.join(IMG, 'hamburguesa.png'))

# íconos de Lucide en blanco
L = json.load(open(os.path.join(FADORI, '..', 'presentaciones', 'vendor', 'lucide-1.48.0.json')))['iconos']
NOMBRES = ['smartphone', 'ticket', 'hand-platter', 'clock', 'users', 'shield', 'footprints', 'brain', 'store', 'chart-no-axes-column',
           'target', 'ruler', 'monitor-smartphone', 'bell-ring', 'wallet', 'landmark', 'utensils', 'notebook-pen',
           'circle-check', 'circle-x', 'flask-conical', 'cpu', 'cog', 'palette', 'sigma', 'lightbulb', 'code', 'rocket', 'package-check',
           'trophy', 'hourglass', 'triangle-alert', 'arrow-right', 'book-open', 'paperclip', 'message-square-quote', 'list-checks',
           'tablet-smartphone', 'receipt', 'search', 'file-text', 'sparkles', 'briefcase', 'calendar-days', 'check']
falta = [n for n in NOMBRES if n not in L]
if falta: sys.exit('No existen en Lucide: ' + ', '.join(falta))
os.makedirs(os.path.join(IMG, 'iconos'), exist_ok=True)
html = '<html><body style="margin:0;background:transparent">' + ''.join(
    f'<svg id="{n}" xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block">{L[n]}</svg>'
    for n in NOMBRES) + '</body></html>'
tmp = os.path.join(IMG, '_iconos.html'); open(tmp, 'w').write(html)
js = f"""const pw=require('/opt/node-tools/node_modules/playwright');(async()=>{{const b=await pw.chromium.launch();const p=await b.newPage();
await p.goto('file://{tmp}');for(const n of {json.dumps(NOMBRES)}){{await p.locator('#'+n).screenshot({{path:'{IMG}/iconos/'+n+'.png',omitBackground:true}});}}await b.close();}})();"""
subprocess.run(['node', '-e', js], check=True); os.remove(tmp)

# miniaturas de las hojas de anexos del documento (si se pasa el PDF)
if len(sys.argv) > 1:
    pdf = sys.argv[1]
    texto = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout.split('\f')
    buscar = {'anexo-a': 'Anexo A. Formato de trabajo en equipo', 'anexo-b': 'Anexo B. Bitácora del proyecto',
              'anexo-d': 'Anexo D. Hoja de cronometraje de la fila', 'anexo-e': 'Anexo E. Encuesta de intención de uso'}
    for k, t in buscar.items():
        pag = next(i + 1 for i, h in enumerate(texto) if any(l.strip() == t for l in h.splitlines()) and i > 3)
        subprocess.run(['pdftoppm', '-jpeg', '-r', '70', '-f', str(pag), '-l', str(pag), '-singlefile', pdf, os.path.join(IMG, k)], check=True)
print('listo')
