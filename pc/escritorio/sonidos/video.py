import wave, numpy as np, subprocess, os
from PIL import Image, ImageDraw, ImageFont
SR=44100
def leer(f):
    w=wave.open(f); ch=w.getnchannels(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,ch).astype(np.float32)/32767
    return np.repeat(x,2,1) if ch==1 else x
F=lambda st,s: ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}',st]).decode(),s)
fT,fS,fP=F('Inter Display:style=SemiBold',64),F('Inter:style=Medium',30),F('Inter:style=Medium',22)
items=[]
# demo tecleando: "Grupo Mazi" + espacio + enter + borrar
rg=np.random.default_rng(3); demo=np.zeros((int(SR*9),2),np.float32); t=0.25
frase='hola carlos, ya quedo'
for ch in frase:
    f='espacio' if ch==' ' else ('tecla%d'%rg.integers(1,5))
    x=leer(f'teclas/{f}.wav'); i=int(t*SR); demo[i:i+len(x)]+=x; t+=rg.uniform(.09,.2)+(.12 if ch in ', ' else 0)
for f in ['borrar','borrar','enter']:
    t+=.25; x=leer(f'teclas/{f}.wav'); i=int(t*SR); demo[i:i+len(x)]+=x
demo=demo[:int((t+.6)*SR)]
items.append(('Teclas Mazi','Escribiendo (demo)',demo))
for f,n in [('tecla1','Tecla 1'),('tecla2','Tecla 2'),('tecla3','Tecla 3'),('tecla4','Tecla 4'),('espacio','Espacio'),('enter','Enter'),('borrar','Borrar'),('mod','Ctrl / Shift / Alt')]:
    items.append(('Teclas Mazi',n,leer(f'teclas/{f}.wav')))
W=[('inicio','Inicio de sesión'),('desbloquear','Desbloquear'),('cierre','Cierre de sesión'),('notificacion','Notificación'),('mensaje','Mensaje'),('correo','Correo'),('recordatorio','Recordatorio'),
   ('info','Información'),('pregunta','Pregunta'),('aviso','Aviso'),('error','Error'),('predeterminado','Sonido de fábrica'),('papelera','Vaciar papelera'),
   ('conectar','Conectar USB'),('desconectar','Desconectar USB'),('fallo-conexion','Falló la conexión'),('bateria-baja','Batería baja'),('bateria-critica','Batería crítica'),('hoi','Conectar el cargador')]
for f,n in W: items.append(('Sonidos de Windows',n,leer(f'windows/{f}.wav')))
os.makedirs('vid',exist_ok=True); pista=[]; lista=open('vid/lista.txt','w')
for k,(grupo,nombre,x) in enumerate(items):
    pre=.55; dur=pre+len(x)/SR+.9
    seg=np.zeros((int(dur*SR),2),np.float32); i=int(pre*SR); seg[i:i+len(x)]=x; pista.append(seg)
    im=Image.new('RGB',(1280,720),(16,10,24)); d=ImageDraw.Draw(im)
    d.ellipse([440,40,840,440],fill=(40,18,64)); 
    d.text((640,250),nombre,font=fT,fill=(246,236,255),anchor='mm')
    d.text((640,330),grupo,font=fS,fill=(199,125,255),anchor='mm')
    d.text((640,660),f'{k+1} de {len(items)}',font=fP,fill=(150,140,170),anchor='mm')
    # onda del sonido
    m=np.abs(x).max(1); n=600; step=max(1,len(m)//n); env=[m[j:j+step].max() for j in range(0,len(m),step)][:n]
    mx=max(env) or 1
    for j,v in enumerate(env):
        h=int(70*v/mx)+1; X=340+j; d.line([(X,470-h),(X,470+h)],fill=(158,232,255) if grupo.startswith('Sonidos') else (199,125,255))
    p=f'vid/s{k:02d}.png'; im.save(p); lista.write(f"file 's{k:02d}.png'\nduration {dur:.3f}\n")
lista.write(f"file 's{len(items)-1:02d}.png'\n"); lista.close()
a=np.concatenate(pista); s=(np.clip(a,-1,1)*32767).astype(np.int16)
with wave.open('vid/pista.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(s.tobytes())
print(len(items),'sonidos', round(len(a)/SR,1),'s')
