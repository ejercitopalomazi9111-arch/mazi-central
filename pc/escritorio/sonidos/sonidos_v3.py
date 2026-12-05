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
os.makedirs('teclas',exist_ok=True); os.makedirs('windows',exist_ok=True)
# ── teclas: las de cristal de antes (v1) + Enter / Espacio / Borrar nuevos, graves y con cuerpo
subprocess.run(['python3.13','sonidos_cristal.py'],check=True,stdout=subprocess.DEVNULL)   # deja teclas/tecla1-4 y mod de cristal
def toc(f0,cl,dur=.09,cuerpo=1.0):
    tt=t(dur); n=len(tt)
    c=lp1(lp1(lp1(rng.standard_normal(n),cl),cl),cl)*np.exp(-tt*120)*1.6
    b=np.sin(2*np.pi*np.cumsum(f0*(1+.6*np.exp(-tt*60)))/SR)*np.exp(-tt*28)*cuerpo
    s=c+b; return np.stack([s,s],1)
guardar('teclas/espacio.wav', mez((0,toc(150,900,.13,1.3),1),(0,sub(26,.15,.002,25),.35)), db=-8)
guardar('teclas/enter.wav', mez((0,toc(120,800,.14,1.4),1),(0.015,fm(57,.22,1.2,2,14),.35),(0.015,fm(64,.22,1.0,2,14),.25),(0,sub(28,.2,.002,18),.4)), db=-7)
def borrar():
    tt=t(.09); f=360*np.exp(-tt*14)+170; b=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*30)
    c=lp1(lp1(lp1(rng.standard_normal(len(tt)),700),700),700)*np.exp(-tt*90)*.9; s=b+c; return np.stack([s,s],1)
guardar('teclas/borrar.wav', borrar(), db=-9)
# ── Windows: armonía en Re menor que resuelve (Dm9 → Fmaj9 → Asus4 → A), nada disonante
Dm9=[50,57,60,64,65]; Fmaj9=[53,60,64,67,69]; Am9=[57,60,64,67,71]; Bbmaj7=[46,53,57,62,65]; Asus=[57,62,64,69]; A=[57,61,64,69]; Gm9=[55,58,62,65,69]; Cadd9=[48,55,62,64,67]
guardar('windows/inicio.wav', sala(mez((0,subida(.7),.5),(.6,golpe(1.2),.9),(.6,sub(26,2.6,.01,.9),.8),(.6,pad(Dm9,1.3,.25,(250,2400)),1),(.6,cuerdas([62,65,69],1.4,.3),.7),
    (1.5,pad(Fmaj9,1.5,.3,(400,2600),.9),1),(1.5,cuerdas([64,67,72],1.6,.3),.7),(1.55,fm(76,1.2,1.5,3,3),.18),(1.75,fm(81,1.0,1.2,3,3),.14))), db=-3)
guardar('windows/cierre.wav', sala(mez((0,pad(Fmaj9,1.2,.2,(2000,700)),1),(0,cuerdas([67,72],1.1,.2),.6),(.9,pad(Dm9,1.8,.3,(1400,400),1.2),1),(.9,sub(26,2.2,.05,1.2),.8),(.9,cuerdas([62,65,69],1.6,.35),.6))), db=-4)
guardar('windows/desbloquear.wav', sala(mez((0,subida(.35),.45),(.3,pad(Fmaj9,.9,.06,(600,2600),.5),1),(.3,fm(72,.6,1.5,2,6),.25),(.38,fm(76,.6,1.5,2,6),.2),(.3,sub(29,.8,.005,3),.6)),.3,1.6), db=-5)
guardar('windows/notificacion.wav', sala(mez((0,fm(69,.7,2,2,6),.35),(0,fm(72,.7,2,2,6),.3),(.12,fm(76,.9,2,2,5),.35),(.12,fm(81,.9,2,2,5),.25),(0,pad(Fmaj9,.9,.04,(700,2000),.5),.7),(0,sub(29,.6,.004,4),.5)),.3,1.6), db=-6)
guardar('windows/mensaje.wav', sala(mez((0,fm(72,.6,1.8,2,7),.35),(.07,fm(76,.6,1.8,2,7),.3),(0,pad(Am9,.7,.04,(600,1800),.45),.6)),.28,1.4), db=-7)
guardar('windows/correo.wav', sala(mez(*[(i*.09,fm(m,.7,1.6,2,6),.3) for i,m in enumerate([64,67,72,76])],(0,pad(Cadd9,1.0,.05,(600,2000),.6),.7),(0,sub(24,.7,.004,4),.45)),.3,1.6), db=-6)
guardar('windows/recordatorio.wav', sala(mez((0,fm(76,.6,2,2,5),.3),(0,fm(72,.6,2,2,5),.3),(.45,fm(76,.6,2,2,5),.3),(.45,fm(72,.6,2,2,5),.3),(.9,fm(81,1.0,2,2,4),.3),(.9,fm(76,1.0,2,2,4),.3),(0,pad(Fmaj9,1.8,.3,(500,1800),.6),.7),(0,cuerdas([60,65],1.8,.4),.4))), db=-5)
guardar('windows/info.wav', sala(mez((0,pad(Fmaj9,.8,.03,(900,2200),.5),.8),(0,fm(72,.6,1.5,2,6),.25),(0,sub(29,.5,.004,5),.4)),.3,1.4), db=-7)
guardar('windows/pregunta.wav', sala(mez((0,pad(Bbmaj7,.5,.03,(800,2000),.3),.8),(.25,pad(Asus,.9,.04,(900,2300),.6),.8),(.25,fm(74,.7,1.6,2,5),.25),(0,sub(22,.9,.004,3),.45)),.3,1.6), db=-6)
guardar('windows/aviso.wav', sala(mez((0,golpe(.7),.8),(0,pad(Gm9,1.0,.02,(600,1500),.6),1),(0,cuerdas([55,62],0.9,.05,.5),.6),(0,sub(31,.9,.004,2.5),.7)),.3,1.8), db=-4)
guardar('windows/error.wav', sala(mez((0,golpe(.9),1),(0,pad([38,45,50,53,57],1.2,.02,(500,1100),.7),1),(0,cuerdas([50,57],1.1,.05,.6),.55),(0,sub(26,1.2,.004,2),.9)),.3,1.8), db=-3)
guardar('windows/predeterminado.wav', sala(mez((0,pad(Fmaj9,.55,.02,(900,1800),.35),.8),(0,fm(69,.45,1.2,2,8),.2),(0,sub(29,.4,.003,6),.4)),.25,1.2), db=-8)
def disolver():
    tt=t(1.0); n=rng.standard_normal(len(tt)); s=svf_lp(n,2500*np.exp(-tt*3)+120)*np.exp(-tt*2.5)*.5
    return np.stack([s,s*.9],1)
guardar('windows/papelera.wav', sala(mez((0,disolver(),.8),(.05,pad(Dm9,.9,.02,(1800,400),.6),.8),(.45,golpe(.6),.8),(.45,sub(26,.6,.004,4),.6)),.3,1.6), db=-5)
guardar('windows/conectar.wav', sala(mez((0,pad(Asus,.35,.02,(900,2000),.2),.7),(.18,pad(Dm9,.9,.03,(900,2400),.6),.9),(.18,fm(74,.6,1.4,2,6),.25),(.18,sub(26,.7,.004,4),.5)),.28,1.4), db=-6)
guardar('windows/desconectar.wav', sala(mez((0,pad(Dm9,.35,.02,(1600,900),.2),.7),(.18,pad(Bbmaj7,.9,.03,(1200,600),.6),.9),(.18,sub(22,.7,.004,4),.5)),.28,1.4), db=-6)
guardar('windows/fallo-conexion.wav', sala(mez((0,pad(Bbmaj7,.35,.02,(900,1600),.2),.7),(.2,pad(Asus,.9,.03,(900,1800),.6),.9),(.2,sub(22,.8,.004,3),.5)),.28,1.4), db=-6)
# batería baja: la de v2 (octobajo), tal cual
shutil.copy('v2bak/bateria-baja.wav','windows/bateria-baja.wav'); print('windows/bateria-baja.wav (v2, igual)')
guardar('windows/bateria-critica.wav', sala(mez((0,golpe(.6),.7),(0,pad(Dm9,.5,.02,(700,1500),.2),.8),(.45,pad(Dm9,.5,.02,(700,1500),.2),.8),(.9,pad([38,45,50,53,57],1.3,.02,(700,1400),.7),.9),(0,sub(26,2.2,.004,.9),.8),(.9,cuerdas([50,57,62],1.2,.05),.5)),.3,1.8), db=-3)
