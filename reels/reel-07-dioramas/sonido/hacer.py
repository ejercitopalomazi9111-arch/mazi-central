"""Efectos del reel 07, compuestos por código (son nuestros: no hay licencia de nadie que cuidar).
   python3 sonido/hacer.py  →  sonido/*.wav
   · huss.wav    un resoplido de esfuerzo («huss»): soplo de aire con un golpe de pecho debajo
   · tok.wav     pieza de madera/cartón que cae en su lugar (cada pieza que se arma)
   · papel.wav   papel que se dobla y se para (las piezas de papel del diorama)
   · zum.wav     el aire de la cámara viajando de una maqueta a otra
   · caja.wav    caja de cartón que pega en el piso
   · ronco.wav   la voz gastada del gritón: un «ejem» ronco hecho con ruido filtrado
"""
import numpy as np, wave, os
SR = 44100
D = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)

def guarda(n, x, pico=.89):
    x = x / (np.abs(x).max() + 1e-9) * pico
    with wave.open(os.path.join(D, n + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())

def banda(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

def seg(s): return np.arange(int(s * SR)) / SR

# HUSS: aire en la banda de la «s» que sube rápido y se apaga, con un empujón grave (el pecho)
t = seg(.24)
aire = banda(rng.standard_normal(len(t)), 1800, 7000) * np.minimum(1, t / .012) * np.exp(-t / .07)
pecho = np.sin(2 * np.pi * 95 * t * (1 - t)) * np.minimum(1, t / .004) * np.exp(-t / .035)
guarda('huss', aire + .55 * pecho)

# TOK: golpecito de madera (dos modos que se apagan rápido) + clic
t = seg(.18)
tok = (np.sin(2 * np.pi * 820 * t) + .6 * np.sin(2 * np.pi * 1730 * t)) * np.exp(-t / .025)
tok += banda(rng.standard_normal(len(t)), 2000, 9000) * np.exp(-t / .004) * .6
guarda('tok', tok)

# PAPEL: crujido corto (ruido a ráfagas) que se levanta
t = seg(.32)
raf = (rng.random(len(t)) < .03).astype(float) * rng.standard_normal(len(t))
pap = banda(raf + .25 * rng.standard_normal(len(t)), 1500, 11000) * np.sin(np.pi * t / t[-1]) ** .6
guarda('papel', pap, .7)

# ZUM: whoosh con el pico al final
t = seg(.7)
z = banda(rng.standard_normal(len(t)), 300, 4000)
z *= (t / t[-1]) ** 2.2 * np.exp(-np.maximum(0, t - .55) / .05)
guarda('zum', z)

# CAJA: golpe sordo de cartón
t = seg(.3)
cj = np.sin(2 * np.pi * 150 * t * (1 - .5 * t)) * np.exp(-t / .05) + banda(rng.standard_normal(len(t)), 200, 2500) * np.exp(-t / .03) * .8
guarda('caja', cj)

# RONCO: carraspeo
t = seg(.5)
r = banda(rng.standard_normal(len(t)), 120, 900) * (np.sin(2 * np.pi * 9 * t) * .5 + .5) * np.sin(np.pi * t / t[-1])
guarda('ronco', r, .6)
print('✓ efectos en', D)
