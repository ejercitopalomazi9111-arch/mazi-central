"""La respiración de esfuerzo «huss huss huss huss», hecha aquí con código (es nuestra: sin licencia de nadie).
Cuatro exhalaciones cortas: ruido filtrado en la banda de un soplido (~500-3500 Hz), ataque rápido, cola corta,
cada una un poco distinta en tono y fuerza para que no suene a máquina.
   python3 reels/reel-04-video-de-marca/audio/hacer-huss.py   → huss.wav (0.85 s)"""
import numpy as np, wave, os
SR = 44100; rng = np.random.default_rng(4)
def bandpass(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.exp(-((np.log(np.maximum(f, 1)) - np.log(np.sqrt(lo * hi))) ** 2) / (2 * (np.log(hi / lo) / 2.4) ** 2))
    return np.fft.irfft(X * g, len(x))
def soplo(dur, fuerza, centro):
    n = int(dur * SR); t = np.arange(n) / SR
    r = bandpass(rng.standard_normal(n), centro * .45, centro * 2.2)
    # una «s» suave encima (la h aspirada termina en silbido corto)
    s = bandpass(rng.standard_normal(n), 3500, 7000) * .25 * np.clip((t - dur * .35) / (dur * .3), 0, 1)
    env = np.minimum(t / .018, 1) * np.exp(-np.maximum(t - .03, 0) / (dur * .32))
    return (r + s) * env * fuerza
total = np.zeros(int(.85 * SR))
for i, (t0, f, c) in enumerate([(0, 1, 1250), (.2, .85, 1150), (.4, .95, 1300), (.6, .8, 1100)]):
    b = soplo(.19, f, c); k = int(t0 * SR); total[k:k + len(b)] += b
total = total / np.max(np.abs(total)) * .89
pcm = (np.stack([total, total], 1) * 32767).astype('<i2')
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'huss.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('✓ huss.wav')
