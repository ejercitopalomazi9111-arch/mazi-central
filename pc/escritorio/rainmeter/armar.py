# Skins de Rainmeter de Grupo Mazi: Reloj, Sistema y Ondas. Todo ASCII y CRLF (Rainmeter lee ASCII o UTF-16).
import os, shutil, math
from PIL import Image, ImageDraw, ImageFilter
R='GrupoMazi'; shutil.rmtree(R,ignore_errors=True)
for d in ['@Resources/Fonts','@Resources/Images','Reloj','Sistema','Ondas']: os.makedirs(f'{R}/{d}',exist_ok=True)
for f in ['InterDisplay-Light.otf','InterDisplay-SemiBold.otf','Inter-Medium.otf']: shutil.copy('/usr/share/fonts/opentype/inter/'+f,f'{R}/@Resources/Fonts/'+f)
# la estrella del logo, en facetas, con brillo
S=512; im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); c=S/2; r=S*.40
pts=[(c+(r if i%2==0 else r*.3)*math.sin(i*math.pi/4),c-(r if i%2==0 else r*.3)*math.cos(i*math.pi/4)) for i in range(8)]
cols=[(246,236,255),(201,140,255),(172,39,255),(226,184,255)]
for i in range(4):
    a,b,cc=pts[(2*i-1)%8],pts[2*i],pts[2*i+1]
    d.polygon([(c,c),a,b],fill=cols[i%2]+(255,)); d.polygon([(c,c),b,cc],fill=cols[2+i%2]+(255,))
g=im.filter(ImageFilter.GaussianBlur(18)); a=Image.new('RGBA',(S,S),(199,125,255,0)); a.putalpha(g.split()[3].point(lambda v:int(v*.8)))
out=Image.alpha_composite(a,im); out.resize((96,96),Image.LANCZOS).save(f'{R}/@Resources/Images/estrella.png')
def w(path,txt): open(f'{R}/{path}','w',encoding='ascii',newline='\r\n').write(txt.strip()+'\n')
w('@Resources/Variables.inc','''
[Variables]
Blanco=255,255,255,240
Suave=226,212,255,210
Tenue=226,212,255,120
Acento=199,125,255,255
Morado=172,39,255,255
Turquesa=158,232,255,255
Alerta=255,110,150,255
Pista=255,255,255,36
Sombra=10,4,18,160
Letra=Inter Display
''')
w('Reloj/Reloj.ini','''
[Rainmeter]
Update=40
AccurateText=1
DynamicWindowSize=1

[Metadata]
Name=Grupo Mazi - Reloj
Author=Grupo Mazi
Information=Hora, fecha y la estrella del logo girando con el anillo de segundos.
Version=1.0

[Variables]
@Include=#@#Variables.inc

[mHora]
Measure=Time
Format=%H:%M

[mFecha]
Measure=Time
Format=%A %#d de %B
FormatLocale=es-MX

[mReloj]
Measure=Time

[mSeg]
Measure=Calc
Formula=Trunc(mReloj) % 60

[mSegS]
Measure=Calc
Formula=(mSegS + (((mSeg - mSegS) < -30) ? (mSeg + 60 - mSegS) : (mSeg - mSegS)) * 0.25) % 60
MinValue=0
MaxValue=60

[mGiro]
Measure=Calc
Formula=(mGiro + 1.2) % 360

[mLatido]
Measure=Calc
Formula=(mLatido + 1) % 100
[mBrillo]
Measure=Calc
Formula=190 + 65 * Sin(mLatido / 100 * 2 * PI)

[Pista]
Meter=Roundline
X=6
Y=10
W=76
H=76
StartAngle=4.712
RotationAngle=6.2832
LineStart=31
LineLength=35
LineColor=#Pista#
Solid=1
AntiAlias=1

[Anillo]
Meter=Roundline
MeasureName=mSegS
X=6
Y=10
W=76
H=76
StartAngle=4.712
RotationAngle=6.2832
LineStart=31
LineLength=35
LineColor=#Acento#
Solid=1
AntiAlias=1

[Estrella]
Meter=Image
ImageName=#@#Images\\estrella.png
X=20
Y=24
W=48
H=48
ImageRotate=[mGiro]
ImageAlpha=[mBrillo]
DynamicVariables=1
AntiAlias=1

[Hora]
Meter=String
MeasureName=mHora
X=96
Y=0
FontFace=#Letra#
FontWeight=300
FontSize=48
FontColor=#Blanco#
StringEffect=Shadow
FontEffectColor=#Sombra#
AntiAlias=1

[Fecha]
Meter=String
MeasureName=mFecha
X=99
Y=70
FontFace=#Letra#
FontWeight=500
FontSize=12
FontColor=#Suave#
StringEffect=Shadow
FontEffectColor=#Sombra#
AntiAlias=1
''')
# sistema: tres anillos que se mueven suave
anillos=[('CPU','mCPU','CPU'),('RAM','mRAM','RAM'),('Disco','mDisco','Disco C')]
txt='''
[Rainmeter]
Update=50
AccurateText=1
DynamicWindowSize=1

[Metadata]
Name=Grupo Mazi - Sistema
Author=Grupo Mazi
Information=CPU, RAM y disco en anillos que se mueven suave. Se ponen rosas arriba de 85 por ciento.
Version=1.0

[Variables]
@Include=#@#Variables.inc

[mCPU]
Measure=CPU
Processor=0
UpdateDivider=20

[mRAMu]
Measure=PhysicalMemory
UpdateDivider=20
[mRAMt]
Measure=PhysicalMemory
Total=1
UpdateDivider=200
[mRAM]
Measure=Calc
Formula=mRAMt > 0 ? mRAMu / mRAMt * 100 : 0
UpdateDivider=20

[mLibre]
Measure=FreeDiskSpace
Drive=C:
UpdateDivider=600
[mTotal]
Measure=FreeDiskSpace
Drive=C:
Total=1
UpdateDivider=600
[mDisco]
Measure=Calc
Formula=mTotal > 0 ? (1 - mLibre / mTotal) * 100 : 0
UpdateDivider=600
'''
for i,(n,m,lab) in enumerate(anillos):
    x=i*96
    txt+=f'''
[{m}S]
Measure=Calc
Formula={m}S + ({m} - {m}S) * 0.12
MinValue=0
MaxValue=100
IfCondition={m}S > 85
IfTrueAction=[!SetOption a{n} LineColor "#Alerta#"][!UpdateMeter a{n}]
IfFalseAction=[!SetOption a{n} LineColor "{'#Acento#' if i!=1 else '#Turquesa#'}"][!UpdateMeter a{n}]

[p{n}]
Meter=Roundline
X={x}
Y=0
W=80
H=80
StartAngle=4.712
RotationAngle=6.2832
LineStart=33
LineLength=39
LineColor=#Pista#
Solid=1
AntiAlias=1

[a{n}]
Meter=Roundline
MeasureName={m}S
X={x}
Y=0
W=80
H=80
StartAngle=4.712
RotationAngle=6.2832
LineStart=33
LineLength=39
LineColor={'#Acento#' if i!=1 else '#Turquesa#'}
Solid=1
AntiAlias=1

[t{n}]
Meter=String
MeasureName={m}S
X={x+40}
Y=28
StringAlign=Center
NumOfDecimals=0
Postfix="%"
FontFace=#Letra#
FontWeight=600
FontSize=15
FontColor=#Blanco#
StringEffect=Shadow
FontEffectColor=#Sombra#
AntiAlias=1

[e{n}]
Meter=String
Text={lab}
X={x+40}
Y=86
StringAlign=Center
FontFace=#Letra#
FontWeight=500
FontSize=10
FontColor=#Suave#
StringEffect=Shadow
FontEffectColor=#Sombra#
AntiAlias=1
'''
w('Sistema/Sistema.ini',txt)
# ondas: barras que bailan con lo que suena
N=24; BW=10; G=6; HMAX=64
def mez(a,b,u): return tuple(int(a[k]+(b[k]-a[k])*u) for k in range(3))
txt=f'''
[Rainmeter]
Update=33
AccurateText=1

[Metadata]
Name=Grupo Mazi - Ondas
Author=Grupo Mazi
Information=Barras que bailan con lo que suena en la compu (plugin AudioLevel, viene con Rainmeter).
Version=1.0

[Variables]
@Include=#@#Variables.inc

[mAudio]
Measure=Plugin
Plugin=AudioLevel
Port=Output
FFTSize=1024
FFTOverlap=512
FFTAttack=10
FFTDecay=220
Bands={N}
FreqMin=40
FreqMax=14000
Sensitivity=38

[Base]
Meter=Shape
X=0
Y={HMAX+2}
Shape=Rectangle 0,0,{N*(BW+G)-G},2,1 | Fill Color 199,125,255,60 | StrokeWidth 0
'''
for i in range(N):
    u=i/(N-1); col=mez((199,125,255),(158,232,255),u)
    txt+=f'''
[mB{i}]
Measure=Plugin
Plugin=AudioLevel
Parent=mAudio
Type=Band
BandIdx={i}

[b{i}]
Meter=Bar
MeasureName=mB{i}
X={i*(BW+G)}
Y=0
W={BW}
H={HMAX}
BarOrientation=Vertical
BarColor={col[0]},{col[1]},{col[2]},235
SolidColor=0,0,0,1
AntiAlias=1
'''
w('Ondas/Ondas.ini',txt)
w('LEEME.txt','''
GRUPO MAZI - Rainmeter

1. Instala Rainmeter (winget install Rainmeter.Rainmeter).
2. Copia la carpeta GrupoMazi a Documentos\\Rainmeter\\Skins
3. En Rainmeter: Refrescar todo, y carga Reloj, Sistema y Ondas.
4. Acomodo sugerido en pantalla de 1366x768:
   Reloj   arriba a la derecha (x 1080, y 20)
   Sistema debajo del reloj   (x 1070, y 130)
   Ondas   abajo del logo, centrado (x 500, y 690)
5. Clic derecho en cada uno -> Configuracion -> Posicion: "En el escritorio" y "Click through".
''')
print('listo')
