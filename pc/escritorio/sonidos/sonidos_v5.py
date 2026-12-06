# Sonidos v4 (Carlos, 5 dic): tecleo de MÁQUINA DE ESCRIBIR; Windows CORTOS y cada uno con su propio instrumento.
import os, shutil, numpy as np
from sintes import *
import sintes
_g=sintes.guardar
def guardar(n,x,db=-4.0):
    x=np.stack([lp1(lp1(x[:,0],5000),5000),lp1(lp1(x[:,1],5000),5000)],1)
    k=int(.006*SR); x[:k]*=np.linspace(0,1,k)[:,None]
    _g(n,x,db-3)
Dm9=[50,57,60,64,65]; Fmaj9=[53,60,64,67,69]
rng=np.random.default_rng(23)
def st(s): return np.stack([s,s],1)
def env(dur,a,cae): tt=t(dur); return np.minimum(1,tt/max(a,1e-4))*np.exp(-tt*cae)
def bp(x,f,q):
    w=2*np.pi*f/SR; al=np.sin(w)/(2*q); c=np.cos(w); b0,b2,a0,a1,a2=al,-al,1+al,-2*c,1-al
    y=np.zeros_like(x); x1=x2=y1=y2=0.0
    for i in range(len(x)): yi=(b0*x[i]+b2*x2-a1*y1-a2*y2)/a0; x2,x1,y2,y1=x1,x[i],y1,yi; y[i]=yi
    return y
def corta(x,maxs):   # tope de duración con salida suave
    n=int(maxs*SR); x=x[:n].copy(); k=min(len(x),int(.12*SR)); x[-k:]*=np.linspace(1,0,k)[:,None]**2; return x
# ── MÁQUINA DE ESCRIBIR ──────────────────────────────────────────────
def golpe_tipo(var):
    """la barra golpea el rodillo: chasquido seco con resonancias metálicas medias + golpe de madera del cuerpo"""
    dur=.11; tt=t(dur); n=len(tt); r=np.random.default_rng(100+var)
    imp=r.standard_normal(n)*np.exp(-tt*900)
    met=sum(bp(imp,f,q)*g for f,q,g in [(950+r.uniform(-80,80),8,1.0),(1500+r.uniform(-100,100),10,.35),(2200+r.uniform(-150,150),12,.08)])
    madera=np.sin(2*np.pi*(170+r.uniform(-15,15))*tt)*np.exp(-tt*55)*.8
    tic=lp1(r.standard_normal(n),2500)*np.exp(-tt*300)*.5
    return st(lp1(lp1(met*1.0+madera*1.1+tic*.4,3200),3200))
for i in range(1,5): guardar(f'teclas/tecla{i}.wav', golpe_tipo(i), db=-10)
guardar('teclas/mod.wav', golpe_tipo(9)*.5, db=-15)
def espacio():   # la barra espaciadora: golpe más sordo y el «clac» del carro que avanza un paso
    tt=t(.13); r=np.random.default_rng(5); n=len(tt)
    sordo=np.sin(2*np.pi*120*tt)*np.exp(-tt*35)
    escape=bp(r.standard_normal(n)*np.exp(-np.maximum(0,tt-.035)*400)*(tt>.035),900,6)*.9
    return st(lp1(sordo+escape,3000))
guardar('teclas/espacio.wav', espacio(), db=-8)
def enter():     # la campanita del margen + el carro que regresa (trinquete)
    dur=.75; tt=t(dur); r=np.random.default_rng(8)
    campana=fm(81,.6,1.1,2.76,5)[:,0]*.5              # «ding», en registro medio-alto pero suave
    trinquete=np.zeros(len(tt))
    for k in range(14):                                  # dientes del carro, cada vez más rápido
        i=int((.16+k*.028*(1-k/30))*SR); m=int(.02*SR)
        if i+m<len(tt): trinquete[i:i+m]+=bp(r.standard_normal(m),1400,5)*np.exp(-np.arange(m)/SR*220)*.7
    golpe_final=np.zeros(len(tt)); i=int(.56*SR); g=t(.15); golpe_final[i:i+len(g)]=np.sin(2*np.pi*110*g)*np.exp(-g*30)
    return st(lp1(lp1(trinquete*.7+golpe_final,2600),2600))
guardar('teclas/enter.wav', enter(), db=-7)
def borrar():    # borrar un error: un «bwomp» grave que se hunde, con un rocecito de goma
    tt=t(.14); r=np.random.default_rng(3); n=len(tt)
    a=np.sin(2*np.pi*np.cumsum(190*np.exp(-tt*16)+62)/SR)*np.minimum(1,tt/.004)*np.exp(-tt*22)
    goma=lp1(lp1(r.standard_normal(n),600),600)*np.sin(np.pi*np.minimum(1,tt/.08))*(tt<.08)*.5
    return st(a+goma)
guardar('teclas/borrar.wav', borrar(), db=-9)
# ── WINDOWS: cortos, cada uno con su instrumento ─────────────────────
def marimba(m,d=.5): tt=t(d); f=nota(m); s=(np.sin(2*np.pi*f*tt)+.12*np.sin(2*np.pi*f*3.9*tt)*np.exp(-tt*35))*np.exp(-tt*7); return st(s*np.minimum(1,tt/.002))
def burbuja(m1,m2,d=.25): tt=t(d); f=nota(m1)*(nota(m2)/nota(m1))**np.minimum(1,tt/(d*.6)); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*np.minimum(1,tt/d))**.6; return st(s)
def arpa(m,d=.6):
    N=int(SR/nota(m)); n=int(d*SR); y=np.zeros(n); buf=lp1(rng.uniform(-1,1,N),2500)
    for i in range(n): j=i%N; y[i]=buf[j]; buf[j]=.996*.5*(buf[j]+buf[(j+1)%N])
    return st(y*np.exp(-t(d)*3))
def campana_tubular(m,d=1.0):
    tt=t(d); f=nota(m); s=sum(g*np.sin(2*np.pi*f*r*tt)*np.exp(-tt*(2+r)) for r,g in [(1,1),(2.0,.4),(3.0,.18),(4.2,.06)]); return st(s*np.minimum(1,tt/.003))
def metales(notas,d=.35):     # «brass» de sintetizador: sierra filtrada con ataque rápido
    tt=t(d); s=sum(sierra(nota(m),d,0,3000) for m in notas); c=250+1200*np.exp(-tt*9)
    return st(svf_lp(s,c)*np.minimum(1,tt/.03)*np.clip((d-tt)/.1,0,1)/len(notas))
def taiko(d=.6): tt=t(d); f=95*np.exp(-tt*8)+45; s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*7)+lp1(rng.standard_normal(len(tt)),350)*np.exp(-tt*40)*.7; return st(s)
def zumbido(m,d=.16):   # «buzz» grave: onda cuadrada filtrada
    tt=t(d); s=np.arcsin(np.sin(2*np.pi*nota(m)*tt)); return st(lp1(lp1(s,500),500)*np.minimum(1,tt/.005)*np.clip((d-tt)/.03,0,1))
def papel(d=.5):  # (más suave)        # papel que se arruga: ráfagas de ruido filtrado
    tt=t(d); n=np.zeros(len(tt)); r=np.random.default_rng(4)
    for k in range(18):
        i=int(r.uniform(0,.38)*SR); m=int(r.uniform(.008,.03)*SR); 
        if i+m<len(n): n[i:i+m]+=bp(r.standard_normal(m),r.uniform(700,2200),2)*r.uniform(.3,1)
    return st(lp1(lp1(n,2200),2200)*.7)
def arp_digital(notas,sep=.07,d=.16):
    return mez(*[(i*sep, st(lp1(np.arcsin(np.sin(2*np.pi*nota(m)*t(d)))*.5,1500)*np.minimum(1,t(d)/.006)*np.exp(-t(d)*12)), 1) for i,m in enumerate(notas)])
S_=lambda x,m=.18,l=.9: sala(x,m,l)
guardar('windows/inicio.wav', corta(S_(mez((0,subida(.45),.5),(.4,golpe(.9),.9),(.4,sub(26,1.8,.01,1.2),.8),(.4,pad(Dm9,.9,.15,(300,2400),.5),1),(.4,cuerdas([62,65,69],.9,.2,.5),.6),(1.0,pad(Fmaj9,1.2,.15,(500,2600),.7),1),(1.0,fm(76,.9,1.5,3,3.5),.16)),.22,1.4),2.4), db=-3)
guardar('windows/cierre.wav', corta(S_(mez((0,pad(Fmaj9,.6,.1,(1800,700),.3),1),(.45,pad(Dm9,1.1,.15,(1200,350),.7),1),(.45,sub(26,1.2,.05,1.6),.8)),.2,1.2),1.8), db=-4)
guardar('windows/desbloquear.wav', corta(S_(mez((0,golpe_tipo(3)*.6,1),(.07,golpe_tipo(4)*.5,1),(.14,burbuja(62,74,.22),.45),(.14,sub(26,.35,.004,6),.4))),0.7), db=-6)
guardar('windows/notificacion.wav', corta(S_(mez((0,marimba(72),.8),(.11,marimba(79),.8),(0,sub(29,.35,.003,8),.35))),0.8), db=-6)
guardar('windows/mensaje.wav', corta(S_(mez((0,burbuja(60,72,.18),.8),(0,sub(24,.25,.003,10),.3))),0.5), db=-7)
guardar('windows/correo.wav', corta(S_(mez((0,arpa(60),.6),(.07,arpa(64),.6),(.14,arpa(67),.6),(.21,arpa(72),.7))),0.9), db=-6)
guardar('windows/recordatorio.wav', corta(S_(mez((0,campana_tubular(67,.8),.6),(.35,campana_tubular(72,1.0),.6),(0,pad(Fmaj9,1.1,.1,(500,1400),.5),.35))),1.3), db=-5)
guardar('windows/info.wav', corta(S_(mez((0,fm(74,.5,1.0,3.5,7),.6),(0,sub(26,.3,.003,8),.3))),0.55), db=-8)
guardar('windows/pregunta.wav', corta(S_(mez((0,burbuja(64,67,.15),.6),(.16,burbuja(67,72,.22),.7))),0.6), db=-7)
guardar('windows/error.wav', corta(S_(mez((0,metales([43,50,55]),1),(.2,metales([43,50,55]),.9),(0,sub(31,.5,.004,4),.6))),0.8), db=-4)
guardar('windows/aviso.wav', corta(S_(mez((0,taiko(),1),(0,pad([38,45,50,53],.7,.01,(600,900),.4),.7),(0,sub(26,.7,.003,3),.7))),0.9), db=-3)
guardar('windows/predeterminado.wav', corta(mez((0,marimba(60,.35),.7),(0,sub(24,.2,.003,12),.3)),0.4), db=-9)
guardar('windows/papelera.wav', corta(S_(mez((0,papel(),.8),(.42,taiko(.35),.5))),0.9), db=-5)
guardar('windows/conectar.wav', corta(S_(mez((0,arp_digital([62,66,69]),.8),(0,sub(26,.3,.003,8),.35))),0.55), db=-7)
guardar('windows/desconectar.wav', corta(S_(mez((0,arp_digital([69,66,62]),.8),(0,sub(22,.3,.003,8),.35))),0.55), db=-7)
guardar('windows/fallo-conexion.wav', corta(mez((0,zumbido(38),.9),(.2,zumbido(38),.9)),0.45), db=-7)
shutil.copy('v2bak/bateria-baja.wav','windows/bateria-baja.wav'); print('windows/bateria-baja.wav (v2, igual)')
guardar('windows/bateria-critica.wav', corta(mez(*[(i*.24,metales([38,45]),1) for i in range(3)],(0,sub(26,.9,.003,2),.6)),1.0), db=-4)

# batería: baja y crítica, intercambiadas (Carlos)
import shutil as _sh
_sh.move('windows/bateria-baja.wav','windows/_b.wav'); _sh.move('windows/bateria-critica.wav','windows/bateria-baja.wav'); _sh.move('windows/_b.wav','windows/bateria-critica.wav')
print('bateria baja <-> critica')
# «hOI!» de Temmie al conectar el cargador (la voz de VS TILES)
_sh.copy('/home/user/mazi-central/juegos/vs-tiles/sonidos/hoi.wav','teclas/hoi.wav'); _sh.copy('/home/user/mazi-central/juegos/vs-tiles/sonidos/hoi.wav','windows/hoi.wav')
