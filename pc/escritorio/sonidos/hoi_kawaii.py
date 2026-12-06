import numpy as np, pyworld as pw, sys
sys.path.insert(0,'/tmp/claude-0/-home-user-mazi-central/617efe1d-4733-537e-8ae2-f3b050e50e7a/scratchpad')
from wavio import leer, escribir
FP=5.0
x,fs=leer('o2.wav')
f0,sp,ap=pw.wav2world(x,fs,frame_period=FP)
x1,_=leer('o1.wav'); _,sp1,ap1=pw.wav2world(x1,fs,frame_period=FP)
IA,IB=190,203
H0,O0,I0,I1=1,8,88,104  # o estable de la toma 2 (sin la caida grave del final)
def tramo(a,b,n):  # indices fuente estirados a n cuadros
    return np.linspace(a,b-1,n)
def warp(sp,alfa):  # sube formantes (voz mas chiquita)
    m=sp.shape[1]; idx=np.arange(m)/alfa
    return np.array([np.interp(idx,np.arange(m),fila) for fila in sp])
def hacer(nombre, dur_o, dur_i, curva, alfa=1.17, vib=(6.5,0.035), amp_o=(0.75,1.0), cola=0.12):
    no,ni,nc=int(dur_o*1000/FP),int(dur_i*1000/FP),int(cola*1000/FP)
    src=np.concatenate([tramo(H0,O0,8), tramo(O0,I0,no), tramo(I0,I1,ni), np.full(nc,I1-1.0)])
    k=np.clip(src,0,len(f0)-1); k0=np.floor(k).astype(int); k1=np.minimum(k0+1,len(f0)-1); w=(k-k0)[:,None]
    s=np.exp(np.log(sp[k0]+1e-16)*(1-w)+np.log(sp[k1]+1e-16)*w); a=ap[k0]*(1-w)+ap[k1]*w
    # la i sale de la toma 1 (la 2 casi no la dice), con transicion suave desde la o
    j0=8+no; ref=np.log(s[j0-1]+1e-16); eref=np.log(s[j0-1].sum())
    for j in range(ni):
        v=j/max(ni-1,1); q=IA+v*(IB-IA); q0=int(q); q1=min(q0+1,IB); ww=q-q0
        li=np.log(sp1[q0]+1e-16)*(1-ww)+np.log(sp1[q1]+1e-16)*ww
        li=li-np.log(np.exp(li).sum())+eref
        c=np.clip(v/0.35,0,1); c=c*c*(3-2*c)
        s[j0+j]=np.exp(ref*(1-c)+li*c); a[j0+j]=a[j0-1]
    vz=slice(8,8+no+ni); pot=s[vz].sum(1); obj=np.median(s[8:8+no].sum(1))
    s[vz]=s[vz]*(obj/pot)[:,None]
    n=len(src); t=np.arange(n)*FP/1000
    # sonoridad: h sorda, vocal sonora, cola sorda
    sonoro=np.zeros(n,bool); sonoro[8:8+no+ni]=True
    g=np.ones(n); g[:8]=0.45
    vo=np.arange(no)/max(no-1,1); g[8:8+no]=np.interp(vo,[0,1],amp_o)
    vi=np.arange(ni)/max(ni-1,1); g[8+no:8+no+ni]=amp_o[1]*(1-0.35*vi**2)
    g[8+no+ni:]=np.linspace(0.4,0.0,nc)
    u=np.zeros(n); u[8:8+no+ni]=np.linspace(0,1,no+ni)
    F=np.interp(u,curva[0],curva[1])
    fv,dv=vib; dentro=np.clip((u-0.45)/0.3,0,1)
    F=F*(1+dv*dentro*np.sin(2*np.pi*fv*t))*(1+0.006*np.random.default_rng(3).standard_normal(n))
    F[~sonoro]=0
    s=warp(s,alfa)*(np.maximum(g,1e-3)**2)[:,None]+1e-14
    a[~sonoro]=np.maximum(a[~sonoro],0.9)
    F=F.astype(np.float64); a=np.ascontiguousarray(a)
    hop=int(fs*FP/1000)
    for _ in range(3):  # corrige el volumen cuadro por cuadro con lo que de verdad suena
        y=pw.synthesize(F,np.ascontiguousarray(s),a,fs,FP)
        r=np.array([np.sqrt((y[k*hop:(k+2)*hop]**2).mean()+1e-12) for k in range(n)])
        obj=np.median(r[8:8+no])*g
        c=np.ones(n); c[sonoro]=np.clip(obj[sonoro]/r[sonoro],0.25,4)
        c=np.convolve(c,np.ones(5)/5,'same'); s=s*(c**2)[:,None]
    y=pw.synthesize(F,np.ascontiguousarray(s),a,fs,FP)
    y=y/np.abs(y).max()*0.6
    escribir(nombre,y,fs)
# u: 0 = empieza la o, ~0.8 = llega a la i, 1 = fin de la i
hacer('k_a.wav',0.70,0.26,([0,.12,.55,.80,.88,1],[470,640,700,720,840,640]))           # hooo-OI~ (sube y cae)
hacer('k_b.wav',0.85,0.24,([0,.10,.45,.78,1],[520,600,660,760,900]),alfa=1.22)           # hooooi!? (sube emocionada)
hacer('k_c.wav',0.60,0.30,([0,.08,.35,.55,.75,.85,1],[560,760,690,740,700,880,700]),vib=(7,0.045))  # cantadita con brinco
hacer('k_d.wav',0.95,0.30,([0,.15,.70,.80,.9,1],[480,620,690,700,820,620]),alfa=1.15,amp_o=(0.6,1.0))  # la mas larga
