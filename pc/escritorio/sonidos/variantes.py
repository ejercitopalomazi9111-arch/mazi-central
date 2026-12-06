# Variantes de las teclas (Carlos, 6 dic: «que varíe un poco cada vez que suena cada botón»).
# Parte de los sonidos ya aprobados y saca copias con el tono y el volumen un poquito movidos
# (como una máquina de verdad: ninguna tecla suena idéntica dos veces). Uso: python3 variantes.py <carpeta sonidos>
import sys, os, wave, numpy as np
d=sys.argv[1]
def leer(p):
    w=wave.open(p); n=w.getnchannels(); fs=w.getframerate()
    x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float).reshape(-1,n)/32767
    return x,fs
def escribir(p,x,fs):
    with wave.open(p,'wb') as o:
        o.setnchannels(x.shape[1]); o.setsampwidth(2); o.setframerate(fs); o.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
def tono(x,f):   # f>1 más agudo y cortito; f<1 más grave y largo
    n=len(x); m=int(n/f); i=np.linspace(0,n-1,m)
    return np.stack([np.interp(i,np.arange(n),x[:,c]) for c in range(x.shape[1])],1)
# cuántas suenan por botón y cuánto se mueve el tono
PLAN={'tecla':(8,[1,.95,1.05,.97,1.03,.94,1.06,.98]),
      'espacio':(4,[1,.95,1.04,.92]),
      'enter':(3,[1,.96,1.04]),
      'borrar':(4,[1,.94,1.05,.9]),
      'mod':(3,[1,.94,1.06])}
rng=np.random.default_rng(6)
# las 4 teclas originales son la base de las 8
base={k:[f'{k}.wav'] for k in PLAN}; base['tecla']=[f'tecla{i}.wav' for i in range(1,5)]
fuentes={k:[leer(os.path.join(d,f)) for f in v] for k,v in base.items()}
for k,(cuantas,tonos) in PLAN.items():
    for j in range(cuantas):
        x,fs=fuentes[k][j%len(fuentes[k])]
        y=tono(x,tonos[j])*(10**(rng.uniform(-1.2,1.2)/20))
        escribir(os.path.join(d,f'{k}-{j+1}.wav'),y,fs)
for k,v in base.items():
    for f in v: os.remove(os.path.join(d,f))
print(sorted(os.listdir(d)))
