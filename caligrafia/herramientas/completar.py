"""Completa un perfil del Taller de letra con las letras que le faltan, armadas SÓLO con trazos de la misma
mano (Carlos, 30 nov: «revisa las similares y úsalas de referencia, y usa las líneas de las letras para las que
falten»). Nada se dibuja desde cero: cada glifo nuevo sale de voltear, girar, recortar, escalar o juntar glifos
reales del perfil, y lleva en `from.sintetica` de qué se armó.
   python3 completar.py "Perfil - X.json" "Perfil - X (completa).json"            """
import json, sys, io, base64, uuid, random
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
J = json.load(open(src, encoding='utf-8')); P = J['profile']; GL = P['glyphs']

def lee(g):
    im = Image.open(io.BytesIO(base64.b64decode(g['src'].split(',')[1]))).convert('RGBA')
    return {'a': np.array(im)[:, :, 3].astype(np.float32), 'b': float(g['base'])}
def var(ch): return [lee(g) for g in GL.get(ch, [])]
def alto(c): return c['a'].shape[0]
def ancho(c): return c['a'].shape[1]
def recorta(c):  # quita bordes vacíos y conserva la línea base
    a = c['a']; ys, xs = np.nonzero(a > 12)
    if not len(ys): return c
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return {'a': a[y0:y1, x0:x1], 'b': c['b'] - y0}
def escala(c, f):
    h, w = c['a'].shape; nw, nh = max(1, round(w * f)), max(1, round(h * f))
    im = Image.fromarray(c['a'].astype(np.uint8)).resize((nw, nh), Image.LANCZOS)
    return {'a': np.array(im).astype(np.float32), 'b': c['b'] * nh / h}
def a_alto(c, h): return escala(c, h / alto(c))
def adelgaza(c, f):  # al agrandar, el trazo engorda: se adelgaza para que la tinta quede del grosor de la mano
    from PIL import ImageFilter
    k = int(round((f - 1) * 0.6))
    if k < 1: return c
    im = Image.fromarray(c['a'].astype(np.uint8)).filter(ImageFilter.MinFilter(2 * k + 1))
    a = np.array(im).astype(np.float32)
    return {'a': np.clip((a - 45) * 1.55, 0, 255), 'b': c['b']}  # curva de contraste: la tinta queda pareja con la de la mano
def espejo(c): return {'a': c['a'][:, ::-1].copy(), 'b': c['b']}
def gira(c, grados, base=None):  # gira en torno al centro; la base se da a mano
    im = Image.fromarray(c['a'].astype(np.uint8)).rotate(grados, resample=Image.BICUBIC, expand=True)
    r = recorta({'a': np.array(im).astype(np.float32), 'b': 0}); r['b'] = alto(r) if base is None else base(r); return r
def corte(c, x0=0, x1=1, y0=0, y1=1):
    h, w = c['a'].shape; X0, X1, Y0, Y1 = int(w * x0), max(int(w * x0) + 1, int(w * x1)), int(h * y0), max(int(h * y0) + 1, int(h * y1))
    return recorta({'a': c['a'][Y0:Y1, X0:X1], 'b': c['b'] - Y0})
def junta(*partes):  # cada parte: (glifo, x, y) con y = dónde cae SU línea base respecto a la del resultado (negativo = arriba)
    top = min(y - p['b'] for p, x, y in partes); bot = max(y - p['b'] + alto(p) for p, x, y in partes)
    izq = min(x for p, x, y in partes); der = max(x + ancho(p) for p, x, y in partes)
    H, W = int(np.ceil(bot - top)) + 1, int(np.ceil(der - izq)) + 1; A = np.zeros((H, W), np.float32)
    for p, x, y in partes:
        oy, ox = int(round(y - p['b'] - top)), int(round(x - izq)); h, w = p['a'].shape
        A[oy:oy + h, ox:ox + w] = np.maximum(A[oy:oy + h, ox:ox + w], p['a'][:H - oy, :W - ox])
    return recorta({'a': A, 'b': -top})

XH = np.median([alto(recorta(c)) for k in 'acemnorsuvwxz' for c in var(k)]) if any(var(k) for k in 'aceo') else 13
ASC = np.median([recorta(c)['b'] for k in 'bdlhk' for c in var(k)]) if var('l') else XH * 2
CAP = np.median([recorta(c)['b'] for k in 'ABCDEHST' for c in var(k)]) if var('A') else ASC
print(f'altura x {XH:.1f} · ascendente {ASC:.1f} · mayúscula {CAP:.1f}')

R = random.Random(7)
def cual(ch, i):
    v = [recorta(c) for c in var(ch)]
    return v[i % len(v)] if v else None
def trazo(i, largo):  # un trazo corto de la misma mano: el cuerpo de una «l» real, recortado y achicado
    l = cual('l', i); t = corte(l, 0, 1, 0.25, 0.75); return a_alto(t, largo)
def acento(i): return gira(trazo(i, XH * 0.55), -38)
def punto(i):
    p = cual('.', i); return p if p is not None else a_alto(trazo(i, XH * 0.25), XH * 0.25)
def sin_punto_i(i):
    c = cual('i', i); return corte(c, 0, 1, 0.42, 1) if c is not None else trazo(i, XH)

RECETAS = {}
def receta(chs):
    def r(f):
        for ch in chs: RECETAS[ch] = f
        return f
    return r
@receta('b')
def _(i, ch): return espejo(cual('d', i)), 'b ← «d» volteada'
@receta('h')
def _(i, ch):
    l = cual('l', i); n = a_alto(cual('n', i + 1), XH); arco = corte(n, 0.38, 1)
    return junta((l, 0, 0), (arco, ancho(l) * 0.55, 0)), 'h ← «l» + arco de la «n»'
@receta('k')
def _(i, ch):
    l = cual('l', i); v = a_alto(gira(cual('v', i), -90), XH * 0.95)
    return junta((l, 0, 0), (v, ancho(l) * 0.6, 0)), 'k ← «l» + «v» girada'
@receta('j')
def _(i, ch):
    cuerpo = a_alto(cual(')', i), XH + (ASC - XH) * 0.9); p = punto(i)
    return junta((cuerpo, 0, alto(cuerpo) - XH), (p, ancho(cuerpo) * 0.45, -XH * 1.45)), 'j ← punto + «)»'
@receta('w')
def _(i, ch):
    a, b = cual('v', i), cual('v', i + 1); return junta((a, 0, 0), (b, ancho(a) * 0.72, 0)), 'w ← dos «v»'
@receta('x')
def _(i, ch):
    c = a_alto(cual('c', i), XH); return junta((espejo(c), 0, 0), (c, ancho(c) * 0.62, 0)), 'x ← «c» al espejo + «c»'
@receta('z')
def _(i, ch): return a_alto(cual('2', i), XH * 1.05), 'z ← «2»'
@receta('ñ')
def _(i, ch):
    n = cual('n', i); m = cual('m', i); onda = corte(m, 0.05, 0.95, 0, 0.55); onda = escala(onda, ancho(n) * 0.55 / ancho(onda))
    onda = {'a': np.array(Image.fromarray(onda['a'].astype(np.uint8)).resize((ancho(onda), max(2, int(XH * 0.2))), Image.LANCZOS)).astype(np.float32), 'b': 0}
    return junta((n, 0, 0), (onda, ancho(n) * 0.22, -XH * 1.25)), 'ñ ← «n» + onda de la «m»'
for base_v, acc in [('a', 'á'), ('e', 'é'), ('o', 'ó'), ('u', 'ú')]:
    def hacer(i, ch, v=base_v):
        g = cual(v, i); return junta((g, 0, 0), (acento(i), ancho(g) * 0.45, -XH * 1.18)), f'{ch} ← «{v}» + trazo de la «l»'
    RECETAS[acc] = hacer
RECETAS['í'] = lambda i, ch: (junta((sin_punto_i(i), 0, 0), (acento(i), 0, -XH * 1.18)), 'í ← «i» sin punto + trazo de la «l»')
RECETAS['ü'] = lambda i, ch: (junta((cual('u', i), 0, 0), (punto(i), 1, -XH * 1.2), (punto(i + 1), ancho(cual('u', i)) * 0.6, -XH * 1.2)), 'ü ← «u» + dos puntos')
RECETAS['9'] = lambda i, ch: (gira(cual('6', i), 180), '9 ← «6» de cabeza')
def coma(i):
    c = gira(trazo(i, XH * 0.5), -28); c['b'] = alto(c) * 0.45; return c
RECETAS[','] = lambda i, ch: (coma(i), ', ← trazo corto de la «l»')
@receta(';')
def _(i, ch):
    dos = cual(':', i); arriba = corte(dos, 0, 1, 0, 0.45)
    return junta((arriba, 0, -XH * 0.55), (coma(i), 0, 0)), '; ← punto de «:» + coma'
@receta('?')
def _(i, ch):
    gancho = a_alto(corte(cual('2', i), 0, 0.8, 0, 0.72), XH * 1.1); tallo = trazo(i + 1, XH * 0.45); p = punto(i)
    return junta((gancho, 0, -XH * 0.95), (tallo, ancho(gancho) * 0.4, -XH * 0.38), (p, ancho(gancho) * 0.38, 0)), '? ← gancho del «2» + punto'
RECETAS['¿'] = lambda i, ch: (gira(RECETAS['?'](i, ch)[0], 180, base=lambda r: alto(r) * 0.6), '¿ ← «?» de cabeza')
@receta('!')
def _(i, ch):
    p = punto(i); s = trazo(i, XH * 1.3); return junta((s, 0, -XH * 0.45), (p, 0, 0)), '! ← trazo de la «l» + punto'
RECETAS['¡'] = lambda i, ch: (gira(RECETAS['!'](i, ch)[0], 180, base=lambda r: alto(r) * 0.6), '¡ ← «!» de cabeza')
# mayúsculas: la minúscula o el número parecidos, en grande; las que no tienen pareja, con trazos juntos
for may, de in [('O', '0'), ('U', 'u'), ('W', 'w'), ('X', 'x'), ('Z', 'z'), ('M', 'm'), ('N', 'n'), ('Ñ', 'ñ'), ('V', 'v'), ('Y', 'y'), ('J', 'j'), ('C', 'c'), ('S', 's'), ('Ó', 'ó'), ('Ú', 'ú'), ('Á', 'á'), ('É', 'é')]:
    def hacer(i, ch, de=de):
        g = RECETAS[de](i, de)[0] if de in RECETAS and not GL.get(de) else cual(de, i)
        # sólo un poco más grande que la minúscula (como se escribe a mano): estirarla 2.5 veces rompe el trazo
        meta = CAP * 0.85 if de == '0' else XH * 1.6
        f = meta / max(1, g['b']) if de not in 'jqy' else meta * 1.35 / max(1, alto(g))
        r = adelgaza(escala(g, f), f); return r, f'{ch} ← «{de}» un poco más grande'
    RECETAS[may] = hacer
RECETAS['Q'] = lambda i, ch: (junta((escala(cual('0', i), CAP / max(1, cual('0', i)['b'])), 0, 0), (gira(trazo(i, XH * 0.6), 40), ancho(cual('0', i)) * CAP / max(1, cual('0', i)['b']) * 0.55, XH * 0.15)), 'Q ← «0» en grande + trazo')
RECETAS['I'] = lambda i, ch: (a_alto(cual('l', i), CAP), 'I ← «l»')
RECETAS['Í'] = lambda i, ch: (junta((a_alto(cual('l', i), CAP), 0, 0), (acento(i), 2, -CAP * 1.08)), 'Í ← «l» + trazo')
RECETAS['L'] = lambda i, ch: (junta((a_alto(cual('l', i), CAP), 0, 0), (a_alto(cual('-', i), XH * 0.35), ancho(cual('l', i)) * 0.3, XH * 0.1)), 'L ← «l» + «-»')
RECETAS['K'] = lambda i, ch: (junta((a_alto(cual('l', i), CAP), 0, 0), (a_alto(gira(cual('v', i), -90), CAP * 0.95), ancho(cual('l', i)) * 0.55, 0)), 'K ← «l» + «v» girada')
RECETAS['P'] = lambda i, ch: (escala(cual('p', i), CAP / alto(cual('p', i))) | {'b': CAP}, 'P ← «p» en grande')
RECETAS['R'] = lambda i, ch: (junta((RECETAS['P'](i, ch)[0], 0, 0), (a_alto(gira(cual('l', i), 35), CAP * 0.5), ancho(cual('p', i)) * 0.6, 0)), 'R ← «P» + trazo de la «l»')
RECETAS['F'] = lambda i, ch: (junta((a_alto(cual('l', i), CAP), 0, 0), (a_alto(cual('-', i), XH * 0.35), 1, -CAP * 0.95), (a_alto(cual('-', i + 1), XH * 0.3), 1, -CAP * 0.5)), 'F ← «l» + dos «-»')
RECETAS['G'] = lambda i, ch: (junta((cual('C', i), 0, 0), (a_alto(cual('-', i), XH * 0.3), ancho(cual('C', i)) * 0.5, -CAP * 0.35)), 'G ← «C» + «-»')

faltan = [c for c in 'abcdefghijklmnñopqrstuvwxyzáéíóúüABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚ0123456789.,;:¿?¡!' if not GL.get(c)]
hechas = []
for ch in faltan:
    if ch not in RECETAS: print('sin receta:', ch); continue
    nv = []
    for i in range(3):
        try: c, de = RECETAS[ch](i, ch)
        except Exception as e: print('✗', ch, i, e); continue
        c = recorta(c); a = np.clip(c['a'], 0, 255).astype(np.uint8); h, w = a.shape
        rgba = np.zeros((h, w, 4), np.uint8); rgba[:, :, 3] = a
        b = io.BytesIO(); Image.fromarray(rgba).save(b, 'PNG')
        nv.append({'id': uuid.uuid4().hex[:12], 'ch': ch, 'pos': 'any', 'w': int(w), 'h': int(h), 'base': round(float(c['b']), 1),
                   'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), 'from': {'sintetica': de}, 'added': '2026-11-30'})
    # quita repetidas exactas (cuando una pieza sólo tiene una variante)
    vistos, uni = set(), []
    for g in nv:
        if g['src'] not in vistos: vistos.add(g['src']); uni.append(g)
    if uni: GL[ch] = uni; hechas.append(ch)
P['id'] = uuid.uuid4().hex[:12]; P['name'] = P['name'] + ' (completa)'
P['notes'] = (P.get('notes') or '') + f"\n\n[30 nov] Completada con {len(hechas)} caracteres armados con trazos de esta misma mano (voltear, girar, recortar, escalar y juntar glifos reales): {' '.join(hechas)}. Cada uno dice en from.sintetica de qué salió."
json.dump(J, open(dst, 'w', encoding='utf-8'), ensure_ascii=False)
print(f'✓ {len(hechas)} hechas:', ' '.join(hechas)); print('  siguen faltando:', ' '.join(c for c in faltan if c not in hechas) or 'ninguna')
