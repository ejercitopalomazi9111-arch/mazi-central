# hoooy en un solo tiempo: la voz dice "hoooy" de verdad y sólo se sube el tono (sin pegar una i de otra toma)
import numpy as np, pyworld as pw, sys
sys.path.insert(0,'/tmp/claude-0/-home-user-mazi-central/617efe1d-4733-537e-8ae2-f3b050e50e7a/scratchpad')
from wavio import leer, escribir
def warp(sp,alfa):
    m=sp.shape[1]; idx=np.arange(m)/alfa
    return np.array([np.interp(idx,np.arange(m),f) for f in sp])
def hacer(toma, nombre, sube, piso=0.8, alfa=1.08):
    x,fs=leer(toma); f0,sp,ap=pw.wav2world(x,fs,frame_period=5)
    v=f0>0; pico=np.percentile(f0[v],90)
    F=f0.copy(); F[v]=np.maximum(f0[v],piso*pico)*sube   # la caida del final se queda suave, no se va a grave
    F[v]=np.convolve(np.pad(F[v],4,mode='edge'),np.ones(9)/9,'valid')
    y=pw.synthesize(F,np.ascontiguousarray(warp(sp,alfa)),ap,fs,5)
    escribir(nombre,y/np.abs(y).max()*0.6,fs)
hacer('o3.wav','a.wav',1.55)
hacer('o3.wav','b.wav',1.4,piso=0.85)
hacer('o1.wav','c.wav',1.5)
