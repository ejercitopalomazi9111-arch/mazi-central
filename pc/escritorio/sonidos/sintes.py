# Sonidos v3 (Carlos, 5 dic): teclas de cristal (las de antes) con Enter/Espacio/Borrar que destaquen SIN agudo;
# Windows «dark tech anime»: sinfónicos y armonizados (acordes que suben y resuelven), cuerdas + pad + subgrave,
# en una sala grande. Batería baja se queda como en v2.
import os, wave, shutil, numpy as np, subprocess
SR=44100; rng=np.random.default_rng(7)
def t(s): return np.arange(int(s*SR))/SR
def lp1(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); p=0.0
    for i in range(len(x)): p=(1-a)*x[i]+a*p; y[i]=p
    return y
def svf_lp(x, fc, q=.7):
    """pasabajos de estado variable con corte que cambia en el tiempo (el «abrir el filtro» de los pads)"""
    fc=np.broadcast_to(np.asarray(fc,float),x.shape); y=np.zeros_like(x); lo=bp=0.0
    for i in range(len(x)):
        f=2*np.sin(np.pi*min(fc[i],SR/6)/SR); hi=x[i]-lo-bp/q*1.0; bp+=f*hi; lo+=f*bp; y[i]=lo
    return y
nota=lambda m: 440*2**((m-69)/12)
def sierra(f,dur,det=0.0,fmax=5000):
    tt=t(dur); ph=rng.uniform(0,6.28); s=np.zeros_like(tt); k=1
    while k*f<fmax: s+=np.sin(2*np.pi*k*f*(1+det)*tt+ph*k)/k; k+=1
    return s
def pad(notas,dur,ataque=.35,abre=(300,2200),sale=.6,voces=5,brillo=1.0):
    """pad de sintetizador: sierras desafinadas por voz, filtro que se abre"""
    tt=t(dur); L=np.zeros_like(tt); R=np.zeros_like(tt)
    for m in notas:
        for v in range(voces):
            d=(v-(voces-1)/2)*.0045; s=sierra(nota(m),dur,d,fmax=3500*brillo)
            if v%2: L+=s
            else: R+=s
    corte=abre[0]+(abre[1]-abre[0])*np.minimum(1,tt/(ataque*2.2))**1.5
    env=np.minimum(1,tt/ataque)**1.8*np.clip((dur-tt)/sale,0,1)
    return np.stack([svf_lp(L,corte)*env, svf_lp(R,corte)*env],1)/ (len(notas)*voces)**.5
def cuerdas(notas,dur,ataque=.25,sale=.5,brillo=.5):
    """sección de cuerdas: varios «violines» por nota, con vibrato distinto"""
    tt=t(dur); L=np.zeros_like(tt); R=np.zeros_like(tt)
    for m in notas:
        f=nota(m)
        for v in range(3):
            vib=1+.005*np.sin(2*np.pi*(5+v*.4)*tt+v)*np.clip((tt-.2)/.4,0,1)
            fase=2*np.pi*np.cumsum(f*(1+(v-1)*.003)*vib)/SR
            s=sum(np.sin(k*fase+rng.uniform(0,6))/k**(1.4-brillo*.4) for k in range(1,12) if k*f<6000)
            (L if v!=1 else R)[:]+=s
            if v==1: L[:]+=s*.4
    env=np.minimum(1,tt/ataque)**1.6*np.clip((dur-tt)/sale,0,1)
    return np.stack([lp1(L,3200)*env, lp1(R,3200)*env],1)/(len(notas)*3)**.5
def sub(m,dur,ataque=.02,cae=1.5):
    tt=t(dur); s=np.sin(2*np.pi*nota(m)*tt)+.25*np.sin(4*np.pi*nota(m)*tt)
    e=np.minimum(1,tt/ataque)*np.exp(-tt*cae)
    return np.stack([s*e,s*e],1)
def fm(m,dur,ind=2.5,razon=2.0,cae=5.0,ataque=.004):
    """campanita FM (el «ping» tech), en registro medio"""
    tt=t(dur); f=nota(m); mod=ind*np.exp(-tt*cae*.7)*np.sin(2*np.pi*f*razon*tt)
    s=np.sin(2*np.pi*f*tt+mod)*np.minimum(1,tt/ataque)*np.exp(-tt*cae)
    return np.stack([s,s],1)
def golpe(dur=.6):   # impacto grave (cinemático), sin agudos
    tt=t(dur); f=80*np.exp(-tt*10)+38; s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*6)
    n=lp1(rng.standard_normal(len(tt)),400)*np.exp(-tt*25)*.6
    return np.stack([s+n,s+n],1)
def subida(dur=.6):  # «swell» de ruido filtrado que sube y entra al acorde (reverse cymbal suave)
    tt=t(dur); n=rng.standard_normal(len(tt)); c=200+3000*(tt/dur)**2
    s=svf_lp(n,c)*(tt/dur)**2.5*.5
    return np.stack([s,s*.95],1)
def mez(*capas):
    n=max(int(a*SR)+len(x) for a,x,g in capas); y=np.zeros((n,2))
    for a,x,g in capas: i=int(a*SR); y[i:i+len(x)]+=x*g
    return y
_IR={}
def sala(x, mezcla=.35, largo=2.2):
    if largo not in _IR:
        n=int(largo*SR); tt=np.arange(n)/SR
        ir=np.stack([lp1(rng.standard_normal(n),5500)*np.exp(-tt*3.2/largo*2.3) for _ in range(2)],1)
        ir[:int(.012*SR)]=0; _IR[largo]=ir/np.sqrt((ir**2).sum(0))
    ir=_IR[largo]; m=len(x)+len(ir)
    F=lambda a: np.fft.irfft(np.fft.rfft(a,m*2),m*2)[:m]
    w=np.stack([F(x[:,0])*0+np.fft.irfft(np.fft.rfft(x[:,0],m*2)*np.fft.rfft(ir[:,0],m*2),m*2)[:m],
                np.fft.irfft(np.fft.rfft(x[:,1],m*2)*np.fft.rfft(ir[:,1],m*2),m*2)[:m]],1)
    y=np.zeros((m,2)); y[:len(x)]+=x*(1-mezcla); y+=w*mezcla*1.6
    return y
def guardar(nombre,x,db=-4.0):
    x=x-x.mean(0); x=x/(np.abs(x).max() or 1)*10**(db/20)
    n=int(.003*SR); x[:n]*=np.linspace(0,1,n)[:,None]
    # recorta el silencio final
    e=np.abs(x).max(1); fin=len(e)-np.argmax(e[::-1]>3e-3); x=x[:min(len(x),fin+int(.05*SR))]
    k=int(.04*SR); x[-k:]*=np.linspace(1,0,k)[:,None]
    with wave.open(nombre,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
    print(nombre, round(len(x)/SR,2),'s')
