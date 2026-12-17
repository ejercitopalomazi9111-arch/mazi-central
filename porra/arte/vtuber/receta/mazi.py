"""El avatar de la casa (Carlos, 17 dic: «ponle una camisa de Grupo Mazi, ojos morados y pelo gris; se queda como
de la casa»). Toma la muestra de pixiv (licencia VRM 1.0: modificar y redistribuir permitido) y le cambia SÓLO las
texturas y tres colores de material: pelo y cejas grises, iris morado, y la playera morado oscuro con el logo de la
paloma en el pecho. Las mallas, los huesos y los gestos quedan igual.

    python3.13 -I arte/vtuber/receta/mazi.py arte/vtuber/muestra.vrm ../marca/paloma-2026/logo-transparente-2048.png arte/vtuber/mazi.vrm .23 arte/vtuber/receta/cabeza.png
"""
import sys, io, json, struct, colorsys
import numpy as np
from PIL import Image

src, logo_ruta, dst = sys.argv[1:4]
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
binl = struct.unpack('<I', b[20 + n:24 + n])[0]; BIN = b[bin0:bin0 + binl]

def leer(i):
    bv = j['bufferViews'][j['images'][i]['bufferView']]; o = bv.get('byteOffset', 0)
    return Image.open(io.BytesIO(BIN[o:o + bv['byteLength']])).convert('RGBA')
idx = {im.get('name'): i for i, im in enumerate(j['images'])}
nuevas = {}

def gris(im, claro=.32, rango=.62, tinte=(.97, .97, 1.04)):
    a = np.asarray(im).astype(np.float32) / 255; L = (a[..., :3] @ [.299, .587, .114])
    L = (L - L.min()) / max(1e-6, L.max() - L.min())          # el pelo café era oscuro: se estira a plata
    v = claro + rango * L
    out = a.copy(); out[..., 0], out[..., 1], out[..., 2] = [np.clip(v * t, 0, 1) for t in tinte]
    return Image.fromarray((out * 255).astype(np.uint8), 'RGBA')

for nombre in ('Hair_00', 'HairBack_00'): nuevas[idx[nombre]] = gris(leer(idx[nombre]))
nuevas[idx['FaceBrow_00']] = gris(leer(idx['FaceBrow_00']), claro=.38, rango=.3)

# el iris: mismo dibujo, en morado de la casa (#AC27FF)
iris = np.asarray(leer(idx['EyeIris_00'])).astype(np.float32) / 255
rgb = iris[..., :3]; L = rgb @ [.299, .587, .114]
h, s = 0.775, 0.85
col = np.array(colorsys.hsv_to_rgb(h, s, 1.0))
out = iris.copy(); out[..., :3] = np.clip((L[..., None] * 1.9) ** .8 * col + (L[..., None] > .8) * .25, 0, 1)
nuevas[idx['EyeIris_00']] = Image.fromarray((out * 255).astype(np.uint8), 'RGBA')

# OJOS CON VIDA (Carlos, 17 dic: «parece que está muerta, ponle brillito»): en cada iris la cabeza de la paloma muy
# oscura en la pupila (casi no se nota), un brillo grande arriba y uno chiquito abajo
from PIL import ImageDraw, ImageFilter
iris_im = nuevas[idx['EyeIris_00']]; ia = np.asarray(iris_im)
icono = Image.open(sys.argv[5] if len(sys.argv) > 5 else 'cabeza.png').convert('RGBA'); icono = icono.crop(icono.getbbox())
for lo, hi in ((0, iris_im.width // 2), (iris_im.width // 2, iris_im.width)):
    m = ia[:, lo:hi, :3].sum(2) > 30; ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min() + lo, xs.max() + lo, ys.min(), ys.max()
    w, h = x1 - x0, y1 - y0; cx, cy = (x0 + x1) // 2, int(y0 + h * .55)
    s = int(w * .34); ic = icono.resize((s, int(s * icono.height / icono.width)), Image.LANCZOS)
    oscuro = Image.new('RGBA', ic.size, (18, 6, 30, 0)); al = np.asarray(ic)[..., 3].astype(np.float32) * .62
    oscuro.putalpha(Image.fromarray(al.astype(np.uint8)))
    iris_im.alpha_composite(oscuro, (cx - ic.width // 2, cy - ic.height // 2))
    brillo = Image.new('RGBA', iris_im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(brillo)
    bx, by, r = cx - w * .2, y0 + h * .28, w * .13
    d.ellipse((bx - r, by - r * 1.15, bx + r, by + r * 1.15), fill=(255, 255, 255, 235))
    bx2, by2, r2 = cx + w * .2, y0 + h * .72, w * .055
    d.ellipse((bx2 - r2, by2 - r2, bx2 + r2, by2 + r2), fill=(255, 240, 255, 210))
    iris_im.alpha_composite(brillo.filter(ImageFilter.GaussianBlur(1.5)))
nuevas[idx['EyeIris_00']] = iris_im

# EL LUNAR (Carlos, 17 dic): arriba del cachete derecho (el de la derecha al verla de frente). La boca en W y los
# colmillos se probaron y Carlos los quitó el mismo día: la boca se queda la original.
cara = leer(idx['Face_00']); W2, H2 = cara.size; k = W2 / 1024; d = ImageDraw.Draw(cara)
mx, my, mr = 700 * k, 640 * k, 4.2 * k
d.ellipse((mx - mr, my - mr, mx + mr, my + mr), fill=(92, 52, 46, 255))
nuevas[idx['Face_00']] = cara

# la playera: morado oscuro de la casa (#24123A) conservando los pliegues, y el logo en el pecho
top = leer(idx['Tops_01']); a = np.asarray(top).astype(np.float32) / 255
morado = np.array([0x2c, 0x16, 0x48]) / 255
a[..., :3] = a[..., :3] * morado * 1.15
top = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA')
# en el pecho, la cabeza de la paloma en oscuro, tono sobre tono (Carlos, 17 dic: «cambia el logo por el icono de la
# cabeza en oscuro»)
cab = Image.open(sys.argv[5] if len(sys.argv) > 5 else 'cabeza.png').convert('RGBA'); cab = cab.crop(cab.getbbox())
W, H = top.size; ancho = int(W * .15); cab = cab.resize((ancho, int(ancho * cab.height / cab.width)), Image.LANCZOS)
al = np.asarray(cab)[..., 3].astype(np.float32); osc = Image.new('RGBA', cab.size, (14, 6, 26, 0)); osc.putalpha(Image.fromarray((al * .9).astype(np.uint8)))
cx, cy = W // 2, int(H * float(sys.argv[4]) if len(sys.argv) > 4 else H * .2)
top.alpha_composite(osc, (cx - ancho // 2, cy - cab.height // 2))
nuevas[idx['Tops_01']] = top

# los colores del material que acompañan: sombra de la playera morada, contornos del pelo gris
for m in j['materials']:
    e = m.get('extensions', {}).get('VRMC_materials_mtoon')
    if not e: continue
    if m['name'].startswith('Tops'): e['shadeColorFactor'] = [0.55, 0.45, 0.75]
    if 'HAIR' in m['name'] or 'Brow' in m['name']: e['shadeColorFactor'] = [0.78, 0.78, 0.86]; e['outlineColorFactor'] = [0.12, 0.12, 0.15]
meta = j['extensions']['VRMC_vrm']['meta']; meta['name'] = 'Mazi'
meta['authors'] = ['pixiv Inc. (modelo original)', 'Grupo Mazi (colores y playera)']

# rearmar el binario: cada vista en orden, las imágenes cambiadas con sus bytes nuevos
bytes_img = {}
for i, im in nuevas.items():
    o = io.BytesIO(); im.save(o, 'PNG', optimize=True); bytes_img[j['images'][i]['bufferView']] = o.getvalue()
nuevo = bytearray()
for k, bv in enumerate(j['bufferViews']):
    o = bv.get('byteOffset', 0); datos = bytes_img.get(k, BIN[o:o + bv['byteLength']])
    while len(nuevo) % 4: nuevo.append(0)
    bv['byteOffset'] = len(nuevo); bv['byteLength'] = len(datos); nuevo += datos
while len(nuevo) % 4: nuevo.append(0)
j['buffers'][0]['byteLength'] = len(nuevo)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
total = 12 + 8 + len(js) + 8 + len(nuevo)
with open(dst, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total)); f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(nuevo), b'BIN\x00')); f.write(nuevo)
print(dst, total)
