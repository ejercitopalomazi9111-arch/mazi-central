import numpy as np, cv2, math, random, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R='/home/user/mazi-central/'
W,H=3840,2160
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)/255
def radial(cx,cy,rx,ry,pw=2.0):
    y,x=np.mgrid[0:H,0:W].astype(np.float32)
    d=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2); return np.clip(1-d,0,1)**pw
def lin(a): return np.where(a<=0.04045,a/12.92,((a+0.055)/1.055)**2.4)
def srgb(a): a=np.clip(a,0,1); return np.where(a<=0.0031308,a*12.92,1.055*a**(1/2.4)-0.055)
def pegar(base,img,x,y):  # base float lineal HxWx3, img RGBA PIL, alfa normal
    a=np.asarray(img).astype(np.float32)/255; h,w=a.shape[:2]
    x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
    s=a[y0-y:y1-y,x0-x:x1-x]; al=s[...,3:4]
    base[y0:y1,x0:x1]=base[y0:y1,x0:x1]*(1-al)+lin(s[...,:3])*al
def sumar(base,img,x,y,color=None,k=1.0):
    a=np.asarray(img).astype(np.float32)/255; h,w=a.shape[:2]
    x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
    s=a[y0-y:y1-y,x0-x:x1-x]
    add=(lin(color)[None,None,:] if color is not None else lin(s[...,:3]))*s[...,3:4]*k
    base[y0:y1,x0:x1]+=add
def brillo(img,r):  # desenfoque premultiplicado (sin que el fondo transparente sangre)
    a=np.asarray(img).astype(np.float32)/255; pm=a[...,:3]*a[...,3:4]
    pm=cv2.GaussianBlur(pm,(0,0),r); al=cv2.GaussianBlur(a[...,3],(0,0),r)
    return pm,al
def sumarpm(base,pm,x,y,k):
    h,w=pm.shape[:2]; x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
    base[y0:y1,x0:x1]+=lin(np.clip(pm[y0-y:y1-y,x0-x:x1-x],0,1))*k
def estrella(d,cx,cy,r,col,ang=0,fino=.22):
    pts=[]
    for i in range(8):
        rr=r if i%2==0 else r*fino; t=ang+i*math.pi/4
        pts.append((cx+rr*math.sin(t),cy-rr*math.cos(t)))
    d.polygon(pts,fill=col)
def grano(base,k=.018,seed=3):
    rng=np.random.default_rng(seed); n=rng.normal(0,1,(H,W,1)).astype(np.float32)
    return base+n*k*(0.25+np.sqrt(np.clip(base.mean(2,keepdims=True),0,1)))

def escritorio(sal,base_sola=False):
    random.seed(11)
    top,mid,bot=hexc('#06040b'),hexc('#100919'),hexc('#07050c')
    t=np.linspace(0,1,H)[:,None,None]
    base=lin(np.where(t<.55, top+(mid-top)*(t/.55), mid+(bot-mid)*((t-.55)/.45))*np.ones((1,W,3),np.float32))
    LX,LY=int(os.environ.get('LX',2020)),1000   # centro del logo
    TX=int(os.environ.get('TX',3180))           # centro de Temmie
    base+=radial(LX,LY-60,1500,1050,2.2)[...,None]*lin(hexc('#7b2fd0'))*.22
    base+=radial(LX,LY-120,560,520,1.6)[...,None]*lin(hexc('#c77dff'))*.10
    base+=radial(TX,1350,900,950,2.4)[...,None]*lin(hexc('#2fa6c8'))*.11
    base+=radial(600,300,1400,900,2.5)[...,None]*lin(hexc('#3a1660'))*.10
    # rayos de luz desde detrás del logo (muy tenues)
    ray=Image.new('L',(W,H),0); d=ImageDraw.Draw(ray)
    for i in range(14):
        a=-math.pi/2+(i-6.5)*0.21+random.uniform(-.05,.05); w=random.uniform(.015,.04); L=3200
        d.polygon([(LX,LY-150),(LX+L*math.cos(a-w),LY-150+L*math.sin(a-w)),(LX+L*math.cos(a+w),LY-150+L*math.sin(a+w))],fill=int(random.uniform(60,140)))
    ray=np.asarray(ray.filter(ImageFilter.GaussianBlur(40))).astype(np.float32)/255*radial(LX,LY-150,2300,1800,1.4)
    if not base_sola: base+=ray[...,None]*lin(hexc('#b45cff'))*.07
    # cristales/estrellas tipo Waterfall: pocas y finas
    capa=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(capa)
    cols=['#e9d6ff','#c77dff','#9ee8ff','#ffffff','#f3e98a']
    pts=[]
    while len(pts)<80:
        x,y=random.uniform(0,W),random.uniform(0,H*.78)
        if (x-LX)**2/700**2+(y-LY)**2/820**2<1: continue
        if abs(x-TX)<380 and y>180: continue
        pts.append((x,y))
    for (x,y) in pts:
        r=random.choice([3,4,5,6,8,10,14]) if random.random()<.9 else random.uniform(20,34)
        c=random.choices(cols,[4,3,3,2,1])[0]; al=int(random.uniform(90,230)*(0.55+0.45*(1-y/H)))
        cc=tuple(int(v*255) for v in hexc(c))
        if r<7: d.ellipse([x-r/2,y-r/2,x+r/2,y+r/2],fill=cc+(al,))
        else: estrella(d,x,y,r,cc+(al,),fino=.2)
    g=capa.filter(ImageFilter.GaussianBlur(9))
    if not base_sola: sumar(base,g,0,0,k=1.6); sumar(base,capa,0,0,k=1.0)
    # el logo, con su resplandor
    logo=Image.open(R+'marca/paloma-2026/logo-transparente-2048.png').convert('RGBA')
    lh=1560; lw=round(logo.width*lh/logo.height); logo=logo.resize((lw,lh),Image.LANCZOS)
    lx,ly=LX-lw//2,LY-lh//2
    pad=360; lp=Image.new('RGBA',(lw+2*pad,lh+2*pad),(0,0,0,0)); lp.alpha_composite(logo,(pad,pad))
    g1,_=brillo(lp,30); g2,_=brillo(lp,110)
    sumarpm(base,g2,lx-pad,ly-pad,.9); sumarpm(base,g1,lx-pad,ly-pad,.55)
    if not base_sola: pegar(base,logo,lx,ly)
    # Temmie: piso, sombra, reflejo, luz de borde
    tm=Image.open('temmie-grande.png').convert('RGBA'); tm=tm.crop(tm.getbbox())
    th=1880; tw=round(tm.width*th/tm.height); tm=tm.resize((tw,th),Image.LANCZOS)
    pie=int(os.environ.get('PIE',2045)); tx,ty=TX-tw//2,pie-th
    # luz de piso y sombra
    base+=radial(TX,pie-8,int(os.environ.get('PISO',700)),60,2.2)[...,None]*lin(hexc('#7fd8ff'))*.06
    sh=Image.new('L',(W,H),0); ImageDraw.Draw(sh).ellipse([TX-330,pie-38,TX+300,pie+22],fill=200)
    sh=np.asarray(sh.filter(ImageFilter.GaussianBlur(26))).astype(np.float32)/255
    base*=(1-sh*.75)[...,None]
    a=np.asarray(tm).astype(np.float32)[...,3]/255
    def borde(dx,dy,blur):
        M=np.float32([[1,0,dx],[0,1,dy]]); s=cv2.warpAffine(a,M,(tw,th))
        e=np.clip(a-s,0,1); return cv2.GaussianBlur(e,(0,0),blur)*a
    rimL=borde(7,2,1.4); rimR=borde(-5,3,1.3)
    ta=np.asarray(tm).astype(np.float32); ta[...,:3]*=np.array([.86,.86,.93],np.float32); tm=Image.fromarray(np.clip(ta,0,255).astype(np.uint8))
    if not base_sola: pegar(base,tm,tx,ty)
    def addm(m,col,k):
        im=Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)); rgba=Image.new('RGBA',im.size,(255,255,255,0)); rgba.putalpha(im)
        sumar(base,rgba,tx,ty,color=hexc(col),k=k)
    if not base_sola: addm(rimL,'#e2bcff',.6); addm(rimR,'#9ff2ff',.4)
    # un poco de luz morada sobre ella del lado del logo
    lado=np.clip((np.arange(tw)[None,:]/tw)*-1+1,0,1)**2*a*.10
    if not base_sola: addm(lado,'#b45cff',1)
    # lema discreto bajo el logo
    txt=Image.new('RGBA',(W,140),(0,0,0,0)); d=ImageDraw.Draw(txt)
    f=ImageFont.truetype('/usr/share/fonts/truetype/inter/InterDisplay-Medium.ttf' if False else fuente('Inter Display:style=Light'),34)
    lema='SI NO EXISTE LA HERRAMIENTA, SE CONSTRUYE' if base_sola else 'SI NO EXISTE LA HERRAMIENTA, SE CONSTRUYE LA HERRAMIENTA'
    esp=' '.join(lema)  # espaciado ancho
    tw2=d.textlength(lema,font=f)+len(lema)*9
    x=LX-tw2/2
    for ch in lema:
        d.text((x,40),ch,font=f,fill=(214,196,236,150)); x+=d.textlength(ch,font=f)+9
    pegar(base,txt,0,LY+lh//2+40)
    # viñeta y grano
    y,x=np.mgrid[0:H,0:W].astype(np.float32)
    v=np.clip(np.sqrt(((x-W*.55)/(W*.75))**2+((y-H*.48)/(H*.8))**2),0,1.4)
    if not base_sola: base*=(1-.55*np.clip(v-.45,0,1)**1.6)[...,None]
    base=grano(base)
    out=(srgb(base)*255+.5).astype(np.uint8)
    Image.fromarray(out).save(sal,quality=95) if sal.endswith('.jpg') else Image.fromarray(out).save(sal,optimize=True)

def fuente(q):
    import subprocess
    return subprocess.check_output(['fc-match','-f','%{file}',q]).decode()


def bloqueo(sal):
    t=np.linspace(0,1,H)[:,None,None]
    a,b=hexc('#0b0a10'),hexc('#060509')
    base=lin((a+(b-a)*t)*np.ones((1,W,3),np.float32))
    CX,CY=W//2,int(H*.44)
    base+=radial(CX,CY,1700,1150,2.6)[...,None]*lin(hexc('#4a2a78'))*.13
    # la cabeza enorme, casi invisible, a la derecha
    ic=Image.open(R+'marca/paloma-2026/icono-1024.png').convert('RGBA')
    # sólo la silueta: se toma lo más claro del icono como máscara
    arr=np.asarray(ic).astype(np.float32)/255; m=np.clip((arr[...,:3].max(2)-.35)/.5,0,1)*arr[...,3]
    m=cv2.resize(m,(2600,2600),interpolation=cv2.INTER_CUBIC)
    sil=np.zeros((H,W),np.float32); x0,y0=W-1900,-260
    sil[max(y0,0):min(y0+2600,H),max(x0,0):min(x0+2600,W)]=m[max(-y0,0):max(-y0,0)+min(y0+2600,H)-max(y0,0),max(-x0,0):max(-x0,0)+min(x0+2600,W)-max(x0,0)]
    base+=sil[...,None]*lin(hexc('#8a63b8'))*.02
    logo=Image.open(R+'marca/paloma-2026/logo-transparente-2048.png').convert('RGBA')
    lh=860; lw=round(logo.width*lh/logo.height); logo=logo.resize((lw,lh),Image.LANCZOS)
    # un poco más apagado: serio
    la=np.asarray(logo).astype(np.float32); la[...,:3]*=.88; logo=Image.fromarray(np.clip(la,0,255).astype(np.uint8))
    lx,ly=CX-lw//2,CY-lh//2
    pad=260; lp=Image.new('RGBA',(lw+2*pad,lh+2*pad),(0,0,0,0)); lp.alpha_composite(logo,(pad,pad))
    g,_=brillo(lp,70); sumarpm(base,g,lx-pad,ly-pad,.35)
    pegar(base,logo,lx,ly)
    # línea fina y lema muy discreto
    txt=Image.new('RGBA',(W,200),(0,0,0,0)); d=ImageDraw.Draw(txt)
    d.line([(CX-170,30),(CX+170,30)],fill=(180,160,210,70),width=2)
    f=ImageFont.truetype(fuente('Inter Display:style=Light'),30)
    lema='SI NO EXISTE LA HERRAMIENTA, SE CONSTRUYE'
    sp=12; tw=sum(d.textlength(c,font=f)+sp for c in lema)-sp; x=CX-tw/2
    for ch in lema: d.text((x,70),ch,font=f,fill=(200,188,220,120)); x+=d.textlength(ch,font=f)+sp
    pegar(base,txt,0,ly+lh+50)
    y,x=np.mgrid[0:H,0:W].astype(np.float32)
    v=np.sqrt(((x-W/2)/(W*.7))**2+((y-H*.45)/(H*.75))**2)
    base*=(1-.6*np.clip(v-.4,0,1)**1.5)[...,None]
    base=grano(base,.012,5)
    Image.fromarray((srgb(base)*255+.5).astype(np.uint8)).save(sal,optimize=True)

if __name__=='__main__':
    if 'base' in sys.argv[1]: escritorio(sys.argv[1],base_sola=True)
    else: (bloqueo if "bloqueo" in sys.argv[1] else escritorio)(sys.argv[1])
