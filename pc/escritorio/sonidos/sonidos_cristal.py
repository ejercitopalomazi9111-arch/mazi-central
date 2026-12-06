# Sonidos de la PC de Carlos: teclas y eventos de Windows. Cristal, como el logo. Hechos con matemáticas: son nuestros.
import sys, os, wave, numpy as np
sys.path.insert(0, '/home/user/mazi-central/sala/sonidos')
import hacer as H
SR=H.SR; t=H.t; env=H.env_ad; ruido=H.ruido; pb=H.pasabandas; pbaj=H.pasabajos; camp=H.campana; mez=H.mezclar
H.rng = np.random.default_rng(2025)
def guardar(nombre, x, db=-4.0, ancho=.18, eco=.0):
    x = H.normalizar(x, db); x = H.suavizar_bordes(x, 2)
    if eco:   # un poco de espacio: eco corto y suave
        d=int(.055*SR); y=np.concatenate([x,np.zeros(d*4)]); 
        for k,g in [(1,.28),(2,.12),(3,.05)]: y[k*d:k*d+len(x)]+=x*g*eco
        x=H.normalizar(y,db)
    # estéreo con un poquito de anchura (retraso de unos ms en un canal)
    r=np.concatenate([np.zeros(int(ancho*.001*SR)),x])[:len(x)]
    st=np.stack([x, x*(1-ancho)+r*ancho],1)
    s=(np.clip(st,-1,1)*32767).astype(np.int16)
    with wave.open(nombre,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(s.tobytes())
    print(nombre, round(len(x)/SR,2),'s')
os.makedirs('teclas',exist_ok=True); os.makedirs('windows',exist_ok=True)
# ── teclas: «toc» suave de teclado mecánico silencioso; cada una un poco distinta para que no suene a metralleta
def tecla(f0, clic, cuerpo):
    n=int(.06*SR); tt=t(.06)
    c=pb(ruido(n), clic, 4)*env(n,.0004,.010,5)
    b=np.sin(2*np.pi*(f0*np.exp(-tt*30)+f0*.55)*tt)*env(n,.0006,.035,6)*cuerpo
    return pbaj(c+b, 7000)
for i,(f0,cl,cu) in enumerate([(420,2600,.9),(460,2900,.8),(390,2400,1.0),(440,3100,.85)],1):
    guardar(f'teclas/tecla{i}.wav', tecla(f0,cl,cu), db=-10)
guardar('teclas/espacio.wav', tecla(300,1800,1.2)+0.5*np.concatenate([np.zeros(int(.012*SR)),tecla(260,1500,.8)])[:int(.06*SR)], db=-9)
guardar('teclas/enter.wav', mez((0,tecla(330,2000,1.1),1),(0.012,camp(1568,.25,((1,1),(2.76,.3)),caida=.5),.35)), db=-8)
guardar('teclas/borrar.wav', tecla(520,3600,.6)[:int(.05*SR)], db=-11)
guardar('teclas/mod.wav', tecla(360,2200,.7)*.8, db=-13)
# ── Windows
C5,E5,G5,A5,C6,D6,E6,G6=523.25,659.25,783.99,880.0,1046.5,1174.66,1318.5,1567.98
def arpegio(notas, sep, dur=.9, g=1.0):
    return mez(*[(i*sep, camp(f, dur if i==len(notas)-1 else dur*.7), g*(.85+.05*i)) for i,f in enumerate(notas)])
def brillo(f=3136, dur=1.2):
    return camp(f, dur, ((1,1),(2.4,.3),(3.9,.12)), caida=1.6)*.35
guardar('windows/inicio.wav', mez((0,arpegio([C5,G5,C6,E6,G6],.11,1.6),1),(.5,brillo(),1),(.62,brillo(4186,1.1),.8)), db=-5, eco=1)
guardar('windows/cierre.wav', mez((0,arpegio([G6,E6,C6,G5],.12,1.3),1)), db=-6, eco=1)
guardar('windows/desbloquear.wav', arpegio([E6,G6],.07,.55), db=-8, eco=.6)
guardar('windows/notificacion.wav', mez((0,camp(G6,.5),1),(.09,camp(C6*2,.7),.9)), db=-7, eco=.6)
guardar('windows/info.wav', camp(E6,.7), db=-8, eco=.5)
guardar('windows/aviso.wav', mez((0,camp(A5,.45),1),(.13,camp(A5,.55),.9)), db=-7, eco=.4)
guardar('windows/error.wav', pbaj(mez((0,camp(330,.5,((1,1),(2.0,.3),(3.0,.1)),caida=.7),1),(.1,camp(277,.6,((1,1),(2.0,.3),(3.0,.1)),caida=.8),1)),2200), db=-6)
guardar('windows/pregunta.wav', mez((0,camp(C6,.4),1),(.1,camp(G6,.6),1)), db=-8, eco=.5)
guardar('windows/predeterminado.wav', camp(D6,.35,((1,1),(2.76,.35))), db=-9)
def cristales_cayendo():
    rg=np.random.default_rng(5); capas=[]
    for i in range(11): capas.append((i*.045+rg.uniform(0,.02), camp(rg.uniform(1800,4200),.35,((1,1),(2.7,.3)),caida=.5), .9-i*.06))
    return mez(*capas)
guardar('windows/papelera.wav', mez((0,cristales_cayendo(),1),(0,H.whoosh()[::-1][:int(.3*SR)]*.25,1)), db=-7)
guardar('windows/conectar.wav', arpegio([G5,D6],.08,.5), db=-8)
guardar('windows/desconectar.wav', arpegio([D6,G5],.08,.5), db=-8)
guardar('windows/fallo-conexion.wav', mez((0,camp(G5,.3),1),(.1,camp(D6*0.944,.45),1)), db=-8)
guardar('windows/bateria-baja.wav', mez((0,camp(E6,.4),1),(.18,camp(C6,.5),1)), db=-7)
guardar('windows/bateria-critica.wav', mez((0,camp(E6,.3),1),(.14,camp(C6,.3),1),(.28,camp(A5,.6),1)), db=-5)
guardar('windows/correo.wav', mez((0,camp(C6,.4),1),(.08,camp(E6,.4),1),(.16,camp(G6,.7),1)), db=-8, eco=.5)
guardar('windows/mensaje.wav', mez((0,H.pop(),1),(.05,camp(E6,.5),.8)), db=-8)
guardar('windows/recordatorio.wav', mez((0,camp(G6,.5),1),(.2,camp(G6,.5),.8),(.4,camp(C6*2,.8),.9)), db=-7, eco=.6)
