"""El avatar de la casa (Carlos, 17 dic: «ponle una camisa de Grupo Mazi, ojos morados y pelo gris; se queda como
de la casa»). Toma la muestra de pixiv (licencia VRM 1.0: modificar y redistribuir permitido) y le cambia SÓLO las
texturas y tres colores de material: pelo y cejas grises, iris morado, y la playera morado oscuro con el logo de la
paloma en el pecho. Las mallas, los huesos y los gestos quedan igual.

    python3.13 receta/mazi.py muestra.vrm logo-transparente-2048.png mazi.vrm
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

# la playera: morado oscuro de la casa (#24123A) conservando los pliegues, y el logo en el pecho
top = leer(idx['Tops_01']); a = np.asarray(top).astype(np.float32) / 255
morado = np.array([0x2c, 0x16, 0x48]) / 255
a[..., :3] = a[..., :3] * morado * 1.15
top = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA')
logo = Image.open(logo_ruta).convert('RGBA'); bb = logo.getbbox(); logo = logo.crop(bb)
W, H = top.size; ancho = int(W * .30); logo = logo.resize((ancho, int(ancho * logo.height / logo.width)), Image.LANCZOS)
cx, cy = W // 2, int(H * float(sys.argv[4]) if len(sys.argv) > 4 else H * .2)
top.alpha_composite(logo, (cx - ancho // 2, cy - logo.height // 2))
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
