"""Música y efectos del reel 10, generados aquí (son nuestros: sin licencia de nadie).
   python3 sonido.py  → audio/*.wav"""
import numpy as np, wave, os
SR = 44100; rng = np.random.default_rng(7); os.makedirs('audio', exist_ok=True)
def guarda(n, x):
    x = np.clip(x / (np.max(np.abs(x)) + 1e-9) * .89, -1, 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    with wave.open(f'audio/{n}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
def t(d): return np.arange(int(SR * d)) / SR
def env(d, a=.003, r=.1):
    x = t(d); return np.minimum(1, x / a) * np.exp(-x / r)
def filtro(x, k):  # pasa bajas sencillo de un polo
    y = np.zeros_like(x); s = 0
    for i, v in enumerate(x): s += k * (v - s); y[i] = s
    return y
def ruido(d): return rng.uniform(-1, 1, int(SR * d))
# ── efectos ──
def kick():
    x = t(.35); f = 45 + 110 * np.exp(-x * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(.35, .002, .12)
def caja(): n = ruido(.2); return (n - filtro(n, .25)) * env(.2, .001, .05) * .8 + np.sin(2 * np.pi * 190 * t(.2)) * env(.2, .001, .03) * .5
def plato(): n = ruido(.06); return (n - filtro(n, .6)) * env(.06, .001, .015) * .35
whoosh = ruido(.45); whoosh = filtro(whoosh, .08) * np.sin(np.pi * np.linspace(0, 1, len(whoosh))) ** 2
guarda('whoosh', whoosh)
pop = np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-t(.12) * 40)) / SR) * env(.12, .001, .03); guarda('pop', pop)
golpe = kick() * 1.2 + filtro(ruido(.35), .1) * env(.35, .001, .08); guarda('golpe', golpe)
ding = sum(np.sin(2 * np.pi * f * t(.9)) * a for f, a in [(1318.5, 1), (1975.5, .5), (2637, .25)]) * env(.9, .002, .3); guarda('ding', ding)
buzz = np.sign(np.sin(2 * np.pi * 110 * t(.35))) * env(.35, .002, .2) * .5; guarda('mal', filtro(buzz, .3))
tecla = np.concatenate([np.concatenate([filtro(ruido(.012), .5) * env(.012, .0005, .004), np.zeros(int(SR * rng.uniform(.035, .07)))]) for _ in range(9)]); guarda('teclas', tecla)
# huss: exhalación de esfuerzo (ruido con formante de «s/h»), cuatro seguidas
def huss():
    n = ruido(.17); b = filtro(n, .55) - filtro(n, .12)
    x = t(.17); return b * np.minimum(1, x / .02) * np.exp(-x / .06)
h = np.zeros(int(SR * .8))
for k in range(4):
    s = huss(); i = int(SR * k * .19); h[i:i + len(s)] += s * (1 - k * .08)
guarda('huss', h)
# ── música: 112 BPM, 32 s, bajo + batería + acordes suaves ──
BPM = 112; b = 60 / BPM; D = 34; m = np.zeros(int(SR * D))
def pon(x, s, g=1):
    i = int(s * SR); j = min(len(m), i + len(x)); m[i:j] += x[:j - i] * g
notas = [55, 55, 43.65, 49]  # A, A, F, G (Hz del bajo)
for paso in range(int(D / (b / 2))):
    s = paso * b / 2; comp = paso // 8
    if paso % 4 == 0: pon(kick(), s, .9)
    if paso % 8 == 4: pon(caja(), s, .55)
    pon(plato(), s, .5 if paso % 2 else .25)
    f = notas[comp % 4]; x = t(b / 2 * .9)
    pon(filtro(np.sign(np.sin(2 * np.pi * f * x)), .08) * env(b / 2 * .9, .005, .18), s, .5)
for c in range(int(D / (4 * b))):
    f = notas[c % 4] * 4; x = t(4 * b)
    acorde = sum(np.sin(2 * np.pi * f * r * x) for r in (1, 1.26, 1.5)) * np.minimum(1, x / .3) * np.exp(-x / 2.2)
    pon(acorde * .12, c * 4 * b)
guarda('musica', m)
print('listo')
