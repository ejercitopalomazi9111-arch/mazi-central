# Cursores de Grupo Mazi: los 17 de Windows, en .cur (varios tamaños) y .ani (animados)
import numpy as np, cv2, math, struct, os, subprocess
from PIL import Image, ImageDraw, ImageFont
SS=8
TAM=[32,48,64,96,128]
C={'luz':(236,214,255),'clara':(201,140,255),'media':(160,62,236),'oscura':(102,26,178),'tinta':(23,10,38),
   'vino':(214,64,108),'vinoc':(244,128,160),'vinoo':(150,28,66),'blanco':(255,255,255)}
def rot(pts,ang,cx=16,cy=16):
    c,s=math.cos(ang),math.sin(ang); return [(cx+x*c-y*s,cy+x*s+y*c) for x,y in pts]
def flecha():
    tip=(3,3);L=(3,25.6);N1=(8.7,20.4);T1=(12.4,28.6);T2=(16.3,26.9);N2=(12.7,18.9);R=(20.4,18.9);Cc=(9.8,16.6)
    return [([tip,L,N1,Cc],'clara'),([tip,Cc,N2,R],'media'),([Cc,N1,T1,T2,N2],'oscura')]
def doble(ang,largo=13,cab=6.6,ancho=2.1,abre=6.4):
    top=[(largo,0),(largo-cab,-abre),(largo-cab,-ancho),(-(largo-cab),-ancho),(-(largo-cab),-abre),(-largo,0)]
    bot=[(-largo,0),(-(largo-cab),abre),(-(largo-cab),ancho),(largo-cab,ancho),(largo-cab,abre),(largo,0)]
    return [(rot(top,ang),'clara'),(rot(bot,ang),'media')]
def estrella4(cx,cy,r,fino=.3,ang=0):
    pts=[]
    for i in range(8):
        rr=r if i%2==0 else r*fino; t=ang+i*math.pi/4; pts.append((cx+rr*math.sin(t),cy-rr*math.cos(t)))
    # 4 facetas: cada punta partida en dos tonos
    fac=[]
    for i in range(4):
        a,b,c=pts[(2*i-1)%8],pts[2*i],pts[2*i+1]
        fac.append(([(cx,cy),a,b],'luz' if i%2==0 else 'clara')); fac.append(([(cx,cy),b,c],'media' if i%2==0 else 'clara'))
    return fac
def pluma():
    # pluma como las del logo: cañón abajo a la izquierda, punta arriba a la derecha
    A=np.array([3.0,29.0]);B=np.array([28.5,3.5]);d=(B-A)/np.linalg.norm(B-A);n=np.array([-d[1],d[0]])
    def w(t): return 0 if t<.16 else (5.6*math.sin(min(1,(t-.16)/.84)*math.pi)**.8)
    izq=[];der=[]
    ts=np.linspace(0,1,40)
    for t in ts:
        p=A+(B-A)*t; ww=w(t)
        izq.append(tuple(p+n*ww)); der.append(tuple(p-n*ww*.8))
    # muescas en un lado
    for k,t0 in enumerate([.42,.66]):
        i=int(t0*39); p=A+(B-A)*(t0-.05); izq[i]=tuple(p+n*w(t0)*.35)
    lomo=[tuple(A+(B-A)*t) for t in ts]
    caña=[tuple(A+n*.9),tuple(A-n*.9),tuple(A+(B-A)*.2-n*.9),tuple(A+(B-A)*.2+n*.9)]
    return [(lomo+izq[::-1],'clara'),(lomo+der[::-1],'media'),(caña,'luz')]
def no():
    return None  # se dibuja aparte (anillo)
def ibeam():
    return [([(10.5,3),(16,3),(16,29),(10.5,29),(10.5,27),(14.8,27),(14.8,5),(10.5,5)],'clara'),
            ([(16,3),(21.5,3),(21.5,5),(17.2,5),(17.2,27),(21.5,27),(21.5,29),(16,29)],'media')]
def cruz():
    f=[];g=3.0;l=13;a=1.15
    for ang,c in [(0,'clara'),(math.pi/2,'media'),(math.pi,'clara'),(-math.pi/2,'media')]:
        f.append((rot([(g,-a),(l,-a),(l,a),(g,a)],ang),c))
    return f+estrella4(16,16,2.4,.35)
def arriba():
    return [([(16,3),(16,29),(12.9,29),(12.9,12.6),(7.6,12.6)],'clara'),([(16,3),(24.4,12.6),(19.1,12.6),(19.1,29),(16,29)],'media')]
def mover():
    f=[]
    for ang in [0,math.pi/2]: f+=doble(ang,largo=14,cab=5.4,ancho=1.6,abre=5.0)
    return f+estrella4(16,16,4.2,.32)

FN={'bold':subprocess.check_output(['fc-match','-f','%{file}','Inter:style=Bold']).decode()}
def pintar(tam,piezas,insignia=None,anillo=None,mano=False,extra=None):
    S=tam*SS; k=S/32
    col=np.zeros((S,S,3),np.float32); mask=np.zeros((S,S),np.float32)
    def poly(pts,c):
        im=Image.new('L',(S,S),0); ImageDraw.Draw(im).polygon([(x*k,y*k) for x,y in pts],fill=255)
        m=np.asarray(im).astype(np.float32)/255
        col[:]=col*(1-m[...,None])+np.array(C[c],np.float32)[None,None,:]*m[...,None]; mask[:]=np.maximum(mask,m)
    for pts,c in piezas or []: poly(pts,c)
    if anillo:
        cx,cy,r1,r2=anillo
        im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im); d.ellipse([(cx-r1)*k,(cy-r1)*k,(cx+r1)*k,(cy+r1)*k],fill=255); d.ellipse([(cx-r2)*k,(cy-r2)*k,(cx+r2)*k,(cy+r2)*k],fill=0)
        bar=Image.new('L',(S,S),0); ImageDraw.Draw(bar).polygon([(x*k,y*k) for x,y in rot([(-r1+.6,-1.9),(r1-.6,-1.9),(r1-.6,1.9),(-r1+.6,1.9)],math.pi/4,cx,cy)],fill=255)
        m=np.maximum(np.asarray(im),np.asarray(bar)).astype(np.float32)/255
        yy=np.mgrid[0:S,0:S][0]/S
        tono=np.where((np.mgrid[0:S,0:S][1]/S+yy)<1,1,0)[...,None]
        cc=np.array(C['vinoc'],np.float32)*tono+np.array(C['vino'],np.float32)*(1-tono)
        col[:]=col*(1-m[...,None])+cc*m[...,None]; mask[:]=np.maximum(mask,m)
    if mano:
        sil=cv2.imread('mano-sil.png',0).astype(np.float32)/255; st=cv2.imread('mano-st.png',0).astype(np.float32)/255
        # lucide 24 → caja de 32: punta del índice (8,2) en (9.5,2.6)
        sc=32/24*.88; ox=10.5-8*sc; oy=2.8-2*sc
        M=np.float32([[sc*k*24/1024,0,ox*k],[0,sc*k*24/1024,oy*k]])
        s2=cv2.warpAffine(sil,M,(S,S),flags=cv2.INTER_AREA); t2=cv2.warpAffine(st,M,(S,S),flags=cv2.INTER_AREA)
        er=cv2.erode((s2>.5).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(k*1.6)|1,int(k*1.6)|1)))
        dedos=t2*er
        yy=(np.mgrid[0:S,0:S][0]/S)[...,None]
        cc=np.array(C['luz'],np.float32)*(1-yy)+np.array(C['media'],np.float32)*yy
        col[:]=col*(1-s2[...,None])+cc*s2[...,None]; mask[:]=np.maximum(mask,s2)
        col[:]=col*(1-dedos[...,None]*.85)+np.array(C['oscura'],np.float32)*dedos[...,None]*.85
    if extra: extra(col,mask,k,S)
    # brillo: más claro arriba
    yy=(np.mgrid[0:S,0:S][0]/S)[...,None]; col*=1.06-.12*yy
    def dil(m,r):
        r=max(1,int(round(r))); ker=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); return cv2.dilate(m,ker)
    ow=max(1.25,tam/24)*SS; dw=max(.9,tam/44)*SS
    blanco=dil(mask,ow); tinta=dil(blanco,dw)
    if insignia:
        bcol,bmask=insignia(k,S)
        bb=dil(bmask,ow); bt=dil(bb,dw)
        # la insignia corta el contorno de la flecha
        hueco=dil(bt,.4*SS)
        mask*= (1-hueco); blanco*=(1-hueco)
        tinta=np.maximum(tinta*(1-hueco),bt); blanco=np.maximum(blanco,bb)
        col=col*(1-bmask[...,None])+bcol*bmask[...,None]; mask=np.maximum(mask,bmask)
    dy,dx=int(tam/32*SS*1.0),int(tam/32*SS*.7); sh=np.zeros_like(tinta); sh[dy:,dx:]=tinta[:S-dy,:S-dx]; sh=cv2.GaussianBlur(sh,(0,0),tam/44*SS)*.34
    # componer (premultiplicado)
    out=np.zeros((S,S,4),np.float32)
    def capa(rgb,a):
        rgb=np.broadcast_to(np.array(rgb,np.float32),(S,S,3)) if not isinstance(rgb,np.ndarray) or rgb.ndim==1 else rgb
        out[...,:3]=out[...,:3]*(1-a[...,None])+rgb/255*a[...,None]; out[...,3]=out[...,3]*(1-a)+a
    capa(np.array([10,4,18],np.float32),sh); capa(np.array(C['tinta'],np.float32),tinta); capa(np.array([255,255,255],np.float32),blanco); capa(np.clip(col,0,255),mask)
    pm=out[...,:3]*1  # ya premultiplicado por la forma de capa()
    small=cv2.resize(np.dstack([pm,out[...,3:]]),(tam,tam),interpolation=cv2.INTER_AREA)
    a=small[...,3:]; rgb=np.where(a>1e-4,small[...,:3]/np.maximum(a,1e-4),0)
    return Image.fromarray((np.dstack([np.clip(rgb,0,1),np.clip(a,0,1)])*255+.5).astype(np.uint8),'RGBA')

def insignia_circulo(texto=None,dibujo=None,cx=24.2,cy=24.2,r=6.6):
    def f(k,S):
        im=Image.new('L',(S,S),0); ImageDraw.Draw(im).ellipse([(cx-r)*k,(cy-r)*k,(cx+r)*k,(cy+r)*k],fill=255)
        m=np.asarray(im).astype(np.float32)/255
        yy=(np.mgrid[0:S,0:S][0]/S)[...,None]
        c=np.array(C['media'],np.float32)*(1-yy)+np.array(C['oscura'],np.float32)*yy
        sim=Image.new('L',(S,S),0); d=ImageDraw.Draw(sim)
        if texto:
            fn=ImageFont.truetype(FN['bold'],int(r*1.75*k)); bb=d.textbbox((0,0),texto,font=fn)
            d.text((cx*k-(bb[0]+bb[2])/2,cy*k-(bb[1]+bb[3])/2),texto,font=fn,fill=255)
        if dibujo: dibujo(d,k)
        s=np.asarray(sim).astype(np.float32)/255*m
        c=c*(1-s[...,None])+255*s[...,None]
        return c,m
    return f
def dib_pin(d,k,cx=24.2,cy=24.2):
    d.ellipse([(cx-2.9)*k,(cy-4.2)*k,(cx+2.9)*k,(cy+1.6)*k],fill=255)
    d.polygon([((cx-2.6)*k,(cy-.6)*k),((cx+2.6)*k,(cy-.6)*k),(cx*k,(cy+4.4)*k)],fill=255)
    d.ellipse([(cx-1.15)*k,(cy-2.45)*k,(cx+1.15)*k,(cy-.15)*k],fill=0)
def dib_persona(d,k,cx=24.2,cy=24.2):
    d.ellipse([(cx-1.9)*k,(cy-4.3)*k,(cx+1.9)*k,(cy-.5)*k],fill=255)
    d.chord([(cx-4.0)*k,(cy+.2)*k,(cx+4.0)*k,(cy+8.2)*k],180,360,fill=255)
def insignia_giro(fase,cx=24.2,cy=24.2):
    def f(k,S):
        m=np.zeros((S,S),np.float32); c=np.zeros((S,S,3),np.float32)
        def pon(pts,colr,al=1):
            im=Image.new('L',(S,S),0); ImageDraw.Draw(im).polygon([(x*k,y*k) for x,y in pts],fill=int(255*al)); mm=np.asarray(im).astype(np.float32)/255
            c[:]=c*(1-mm[...,None])+np.array(C[colr],np.float32)*mm[...,None]; m[:]=np.maximum(m,mm)
        n=6
        for i in range(n):
            t=fase*2*math.pi+i*2*math.pi/n; px,py=cx+5.0*math.cos(t),cy+5.0*math.sin(t); s=1.05+0.95*(i/(n-1))
            pon(rot([(0,-s*1.5),(s*.9,0),(0,s*1.5),(-s*.9,0)],t,px,py),'clara' if i%2 else 'media')
        for pts,cl in estrella4(cx,cy,2.3,.34,ang=fase*math.pi/2): pon(pts,cl)
        return c,m
    return f
def giro_grande(fase):
    def extra(col,mask,k,S):
        def pon(pts,colr,al=1.0):
            im=Image.new('L',(S,S),0); ImageDraw.Draw(im).polygon([(x*k,y*k) for x,y in pts],fill=255); mm=np.asarray(im).astype(np.float32)/255*al
            col[:]=col*(1-mm[...,None])+np.array(C[colr],np.float32)*mm[...,None]; mask[:]=np.maximum(mask,mm)
        n=8
        for i in range(n):
            t=-math.pi/2+fase*2*math.pi+i*2*math.pi/n; px,py=16+11*math.cos(t),16+11*math.sin(t)
            s=.45+.75*(i/(n-1)); al=1.0
            pon(rot([(0,-s*3.2),(s*1.9,0),(0,s*3.2),(-s*1.9,0)],t,px,py),'clara' if i%2 else 'media',al)
        pul=1+.12*math.sin(fase*2*math.pi*2)
        for pts,cl in estrella4(16,16,6.4*pul,.3,ang=0): pon(pts,cl)
    return extra

# ---------- archivos .cur / .ani ----------
def bmp_entry(im):
    w,h=im.size; a=np.asarray(im).astype(np.uint8)
    bgra=a[...,[2,1,0,3]][::-1].tobytes()
    rowmask=((w+31)//32)*4; andm=bytes(rowmask*h)
    hdr=struct.pack('<IiiHHIIiiII',40,w,h*2,1,32,0,len(bgra)+len(andm),0,0,0,0)
    return hdr+bgra+andm
def cur(imgs,hot):  # hot en la caja de 32
    n=len(imgs); data=[bmp_entry(i) for i in imgs]; off=6+16*n; dirs=b''; body=b''
    for im,d in zip(imgs,data):
        w=im.size[0]; s=w/32; hx=min(w-1,round(hot[0]*s)); hy=min(w-1,round(hot[1]*s))
        dirs+=struct.pack('<BBBBHHII',w%256,w%256,0,0,hx,hy,len(d),off+len(body)); body+=d
    return struct.pack('<HHH',0,2,n)+dirs+body
def chunk(id,data): return id+struct.pack('<I',len(data))+data+(b'\0' if len(data)%2 else b'')
def ani(frames_cur,jif):
    anih=struct.pack('<9I',36,len(frames_cur),len(frames_cur),0,0,0,0,jif,1)
    fram=b'fram'+b''.join(chunk(b'icon',f) for f in frames_cur)
    info=b'INFO'+chunk(b'INAM',b'Grupo Mazi\0')+chunk(b'IART',b'Grupo Mazi\0')
    body=b'ACON'+chunk(b'LIST',info)+chunk(b'anih',anih)+chunk(b'LIST',fram)
    return b'RIFF'+struct.pack('<I',len(body))+body

LISTA=[  # (archivo, clave del registro, nombre en español, función, hotspot)
 ('normal.cur','Arrow','Selección normal',lambda t:pintar(t,flecha()),(2.2,2.2)),
 ('ayuda.cur','Help','Ayuda',lambda t:pintar(t,flecha(),insignia=insignia_circulo('?')),(2.2,2.2)),
 ('segundo-plano.ani','AppStarting','Trabajando en segundo plano',None,(2.2,2.2)),
 ('ocupado.ani','Wait','Ocupado',None,(16,16)),
 ('precision.cur','Crosshair','Selección de precisión',lambda t:pintar(t,cruz()),(16,16)),
 ('texto.cur','IBeam','Selección de texto',lambda t:pintar(t,ibeam()),(16,16)),
 ('escritura.cur','NWPen','Escritura a mano',lambda t:pintar(t,pluma()),(3,29)),
 ('no-disponible.cur','No','No disponible',lambda t:pintar(t,[],anillo=(16,16,12.2,8.4)),(16,16)),
 ('vertical.cur','SizeNS','Cambiar tamaño vertical',lambda t:pintar(t,doble(math.pi/2)),(16,16)),
 ('horizontal.cur','SizeWE','Cambiar tamaño horizontal',lambda t:pintar(t,doble(0)),(16,16)),
 ('diagonal-1.cur','SizeNWSE','Cambiar tamaño diagonal 1',lambda t:pintar(t,doble(math.pi/4)),(16,16)),
 ('diagonal-2.cur','SizeNESW','Cambiar tamaño diagonal 2',lambda t:pintar(t,doble(-math.pi/4)),(16,16)),
 ('mover.cur','SizeAll','Mover',lambda t:pintar(t,mover()),(16,16)),
 ('alternativa.cur','UpArrow','Selección alternativa',lambda t:pintar(t,arriba()),(16,2.2)),
 ('vinculo.cur','Hand','Selección de vínculo',lambda t:pintar(t,[],mano=True),(10.5,2.4)),
 ('ubicacion.cur','Pin','Selección de ubicación',lambda t:pintar(t,flecha(),insignia=insignia_circulo(dibujo=dib_pin)),(2.2,2.2)),
 ('persona.cur','Person','Selección de persona',lambda t:pintar(t,flecha(),insignia=insignia_circulo(dibujo=dib_persona)),(2.2,2.2)),
]
if __name__=='__main__':
    os.makedirs('Grupo Mazi',exist_ok=True); prev={}
    NF=16
    for arch,clave,nom,fn,hot in LISTA:
        if arch=='segundo-plano.ani':
            frames=[cur([pintar(t,flecha(),insignia=insignia_giro(i/NF)) for t in TAM],hot) for i in range(NF)]
            open('Grupo Mazi/'+arch,'wb').write(ani(frames,4)); prev[clave]=pintar(128,flecha(),insignia=insignia_giro(0))
            prev['_giro1']=[pintar(64,flecha(),insignia=insignia_giro(i/NF)) for i in range(0,NF,4)]
        elif arch=='ocupado.ani':
            frames=[cur([pintar(t,[],extra=giro_grande(i/NF)) for t in TAM],hot) for i in range(NF)]
            open('Grupo Mazi/'+arch,'wb').write(ani(frames,4)); prev[clave]=pintar(128,[],extra=giro_grande(0))
            prev['_giro2']=[pintar(64,[],extra=giro_grande(i/NF)) for i in range(0,NF,4)]
        else:
            ims=[fn(t) for t in TAM]; open('Grupo Mazi/'+arch,'wb').write(cur(ims,hot)); prev[clave]=ims[-1]; prev[clave+'32']=ims[0]
        print('ok',arch)
    import pickle; pickle.dump({k:(v.tobytes(),v.size) if not isinstance(v,list) else [(x.tobytes(),x.size) for x in v] for k,v in prev.items()},open('prev.pkl','wb'))
