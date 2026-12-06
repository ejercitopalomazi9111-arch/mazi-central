# Sonidos de la PC de Carlos, v2: VIOLÍN + OCTOBAJO (Carlos, 5 dic: «básate en un violín y uno de los instrumentos más
# graves del mundo; no tanto agudo, sólo donde sea necesario»). Todo sintetizado aquí: cuerda pulsada (Karplus-Strong)
# y cuerda frotada (armónicos con vibrato, ruido de arco y resonancias de caja). Son nuestros.
import os, wave, numpy as np
SR=44100
rng=np.random.default_rng(91)
def t(s): return np.arange(int(s*SR))/SR
def biquad_bp(x,f0,q):
    w=2*np.pi*f0/SR; al=np.sin(w)/(2*q); c=np.cos(w); b0,b2,a0,a1,a2=al,-al,1+al,-2*c,1-al
    y=np.zeros_like(x); x1=x2=y1=y2=0.0
    for i in range(len(x)):
        yi=(b0*x[i]+b2*x2-a1*y1-a2*y2)/a0; x2,x1,y2,y1=x1,x[i],y1,yi; y[i]=yi
    return y
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); p=0.0
    for i in range(len(x)): p=(1-a)*x[i]+a*p; y[i]=p
    return y
def cuerpo(x, picos):   # resonancias de la caja del instrumento
    return x*.55+sum(biquad_bp(x,f,q)*g for f,q,g in picos)
VIOLIN=[(290,4,.9),(470,5,.6),(1050,4,.35),(2600,3,.06)]
OCTO=[(55,3,1.2),(110,4,.8),(230,4,.4),(600,3,.15)]
def pulsada(f, dur, brillo=.5, decai=.996, caja=VIOLIN, mute=False):
    """cuerda pulsada (pizzicato): Karplus-Strong. mute = la mano apaga la cuerda (sonido corto de tecla)"""
    n=int(dur*SR); N=max(2,int(round(SR/f))); y=np.zeros(n)
    exc=lp(lp(rng.uniform(-1,1,N), 250+brillo*1600), 250+brillo*1600)
    buf=exc.copy(); k=decai if not mute else decai*.97
    for i in range(n):
        j=i%N; v=buf[j]; y[i]=v; buf[j]=k*.5*(v+buf[(j+1)%N])
    y*=np.exp(-t(dur)*(1.2 if not mute else 18))
    return cuerpo(y,caja)
def frotada(f, dur, ataque=.12, vib=5.4, prof=.006, arm=14, brillo=.55, caja=VIOLIN, gliss=0.0):
    """cuerda frotada (arco): armónicos que caen, vibrato que entra tarde, ruido de arco"""
    tt=t(dur); vibr=1+prof*np.sin(2*np.pi*vib*tt)*np.clip((tt-.15)/.3,0,1)
    fi=f*(1+gliss*tt/dur)*vibr; fase=2*np.pi*np.cumsum(fi)/SR
    s=sum((1/k**(1.6-brillo))*np.sin(k*fase+rng.uniform(0,6.28)) for k in range(1,arm+1))
    arco=biquad_bp(rng.standard_normal(len(tt)),f*3,2)*.05
    e=np.minimum(1,tt/ataque)**1.5*np.clip((dur-tt)/max(.12,dur*.3),0,1)
    return cuerpo((s+arco)*e,caja)
def mez(*capas):
    n=max(int(a*SR)+len(x) for a,x,g in capas); y=np.zeros(n)
    for a,x,g in capas: i=int(a*SR); y[i:i+len(x)]+=x*g
    return y
def sala(x, cuanto=.25):  # un poco de recinto (ecos difusos)
    y=np.concatenate([x,np.zeros(int(.6*SR))])
    for d,g in [(.031,.35),(.047,.28),(.071,.22),(.113,.15),(.173,.1),(.251,.06)]:
        i=int(d*SR); y[i:i+len(x)]+=lp(x,2500)*g*cuanto*3
    return y
def guardar(nombre,x,db=-4.0,corte=7000):
    x=lp(lp(x,corte),corte); x=x-np.mean(x); x=x/(np.max(np.abs(x)) or 1)*10**(db/20)
    n=int(.004*SR); x[:n]*=np.linspace(0,1,n); x[-n*4:]*=np.linspace(1,0,n*4)
    r=np.concatenate([np.zeros(int(.0006*SR)),x])[:len(x)]; st=np.stack([x,x*.85+r*.15],1)
    with wave.open(nombre,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st,-1,1)*32767).astype(np.int16).tobytes())
    print(nombre, round(len(x)/SR,2),'s')
os.makedirs('teclas',exist_ok=True); os.makedirs('windows',exist_ok=True)
nota=lambda n: 440*2**((n-69)/12)   # MIDI → Hz
# ── teclas: pulsadas APAGADAS de cuerda grave (un «toc» cálido de madera), sin agudo
for i,m in enumerate([45,47,43,48],1):
    guardar(f'teclas/tecla{i}.wav', mez((0,pulsada(nota(m),.09,brillo=.25,mute=True,caja=OCTO),1),(0,pulsada(nota(m+12),.07,brillo=.2,mute=True),.35)), db=-11, corte=3500)
guardar('teclas/espacio.wav', pulsada(nota(36),.12,brillo=.2,mute=True,caja=OCTO), db=-10, corte=2500)
guardar('teclas/enter.wav', mez((0,pulsada(nota(33),.35,brillo=.25,caja=OCTO),1),(0.01,pulsada(nota(57),.3,brillo=.35),.45)), db=-9, corte=4000)
guardar('teclas/borrar.wav', pulsada(nota(50),.07,brillo=.3,mute=True), db=-12, corte=3500)
guardar('teclas/mod.wav', pulsada(nota(40),.07,brillo=.15,mute=True,caja=OCTO), db=-14, corte=2500)
# ── Windows
O=lambda m,d,**k: frotada(nota(m),d,**{**dict(caja=OCTO,arm=24,brillo=.35,ataque=.18,vib=4.2,prof=.004),**k})   # octobajo con arco
V=lambda m,d,**k: frotada(nota(m),d,**k)                                                          # violín con arco
OP=lambda m,d,**k: pulsada(nota(m),d,caja=OCTO,brillo=.3,decai=.998,**k)                            # octobajo pizzicato
VP=lambda m,d,**k: pulsada(nota(m),d,brillo=.45,**k)                                               # violín pizzicato
guardar('windows/inicio.wav', sala(mez((0,O(28,2.4),1),(.25,V(55,.5,ataque=.08),.55),(.6,V(59,.5,ataque=.08),.55),(.95,V(62,1.3,ataque=.1),.6))), db=-4)
guardar('windows/cierre.wav', sala(mez((0,V(62,.45),.55),(.35,V(59,.45),.55),(.7,V(55,1.0),.55),(.3,O(31,1.8,gliss=-.03),1))), db=-5)
guardar('windows/desbloquear.wav', sala(mez((0,OP(33,.6),1),(.06,VP(57,.5),.6),(.16,VP(62,.6),.6)),.15), db=-8)
guardar('windows/notificacion.wav', sala(mez((0,OP(36,.6),.9),(.02,VP(67,.6),.7),(.13,VP(74,.8),.6)),.2), db=-7)
guardar('windows/mensaje.wav', sala(mez((0,OP(38,.5),.9),(.03,VP(69,.6),.6)),.15), db=-8)
guardar('windows/correo.wav', sala(mez((0,OP(36,.7),.9),(.02,VP(60,.4),.55),(.12,VP(64,.4),.55),(.22,VP(67,.7),.6)),.2), db=-8)
guardar('windows/recordatorio.wav', sala(mez((0,V(64,.35,ataque=.05),.6),(.42,V(64,.35,ataque=.05),.6),(.84,V(67,.8,ataque=.06),.6),(0,O(28,1.7),.8)),.25), db=-6)
guardar('windows/info.wav', sala(mez((0,OP(38,.6),.8),(.01,VP(62,.7),.6)),.15), db=-8)
guardar('windows/pregunta.wav', sala(mez((0,OP(36,.5),.8),(.02,VP(60,.4),.6),(.14,VP(67,.6),.6)),.15), db=-8)
guardar('windows/aviso.wav', sala(mez((0,O(31,.7,ataque=.04),1),(.0,V(57,.45,ataque=.04),.45),(.0,V(64,.45,ataque=.04),.35)),.2), db=-6, corte=5000)
guardar('windows/error.wav', sala(mez((0,O(26,.8,ataque=.03,gliss=-.02),1),(.12,O(25,.7,ataque=.03),.8)),.15), db=-5, corte=3000)
guardar('windows/predeterminado.wav', mez((0,OP(40,.45),.9),(.01,VP(52,.35),.4)), db=-9, corte=4500)
guardar('windows/papelera.wav', sala(mez(*[(i*.055,VP(72-i*3,.35),.5-i*.04) for i in range(8)],(.42,OP(28,.8),1)),.2), db=-7)
guardar('windows/conectar.wav', sala(mez((0,OP(31,.5),1),(.09,VP(55,.5),.6)),.15), db=-8)
guardar('windows/desconectar.wav', sala(mez((0,VP(55,.4),.6),(.1,OP(26,.6),1)),.15), db=-8)
guardar('windows/fallo-conexion.wav', sala(mez((0,OP(31,.5),1),(.08,VP(56,.45),.5),(.16,VP(55,.6),.5)),.15), db=-8)
guardar('windows/bateria-baja.wav', sala(mez((0,O(33,.6,ataque=.05),1),(.55,O(29,.9,ataque=.05),1)),.2), db=-6, corte=4000)
guardar('windows/bateria-critica.wav', sala(mez((0,O(33,.4,ataque=.03),1),(.4,O(31,.4,ataque=.03),1),(.8,O(28,1.0,ataque=.03),1),(.8,V(57,.9,ataque=.05),.4)),.2), db=-5, corte=4500)
