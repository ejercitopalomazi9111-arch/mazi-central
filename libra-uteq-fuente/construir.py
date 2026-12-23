# Regenera todos los documentos. Si existe libra.jpg, pone los dos logos.
import os, re, subprocess, glob
from pptx import Presentation
from pptx.util import Emu
from PIL import Image
def run(*a): subprocess.run(a, check=True)
for s in ['armar3.py', 'laminas.py', 'pc.py', 'cumplimiento.py', 'cu_laminas.py', 'legales.py', 'carpeta.py']:
    run('python3', '-I', s)
LIBRA = os.path.exists('libra.jpg')
def dos_logos(path):
    h = open(path).read()
    if not LIBRA or 'libra.jpg' in h: return
    slide = 'section class="l' in h
    def sub(m):
        if slide:
            return '<div style="display:flex;gap:46px;align-items:center;justify-content:center"><img src="geraldmed.jpg" style="width:190px;height:190px"><img src="libra.jpg" style="height:220px;width:auto"></div>'
        return '<div style="display:flex;gap:1.2cm;align-items:center;justify-content:center"><img src="geraldmed.jpg" alt="GERALDMED" style="width:4.6cm;height:4.6cm"><img src="libra.jpg" alt="Consultoría Libra" style="height:5.4cm;width:auto"></div>'
    h = re.sub(r'<img src="geraldmed\.jpg"[^>]*>', sub, h)
    open(path, 'w').write(h)
DOCS = [('temario.html', 'GERALDMED_Temario_TAMP_Basico.pdf', 'Consultoría Libra · GERALDMED · Propuesta para la UTEQ'),
        ('resumen.html', 'GERALDMED_Resumen_Ejecutivo.pdf', 'Consultoría Libra · GERALDMED · Propuesta para la UTEQ'),
        ('pc.html', 'GERALDMED_Propuesta_Proteccion_Civil_UTEQ.pdf', 'Consultoría Libra · GERALDMED · Propuesta de colaboración con la UTEQ'),
        ('cumplimiento.html', 'GERALDMED_Obligaciones_Normativas_UTEQ.pdf', 'Consultoría Libra · GERALDMED · Obligaciones normativas de la UTEQ'),
        ('GERALDMED_Carpeta_Negociacion_UTEQ.html', 'GERALDMED_Carpeta_Negociacion_UTEQ.pdf', 'Consultoría Libra · GERALDMED · Carpeta de negociación con la UTEQ'),
        ('Libra_UTEQ_Convenio_Borrador.html', 'Libra_UTEQ_Convenio_Borrador.pdf', 'Convenio UTEQ · Consultoría Libra · Borrador para revisión jurídica'),
        ('Libra_GERALDMED_Consentimiento_Informado.html', 'Libra_GERALDMED_Consentimiento_Informado.pdf', 'Consultoría Libra · GERALDMED · Consentimiento informado'),
        ('Libra_Guia_Seguros.html', 'Libra_Guia_Seguros.pdf', 'Consultoría Libra · Guía de seguros')]
LAMS = [('laminas.html', 'GERALDMED_Presentacion_UTEQ', 'png'), ('pc-laminas.html', 'GERALDMED_Presentacion_Proteccion_Civil', 'pcpng'), ('cu-laminas.html', 'GERALDMED_Presentacion_Obligaciones_Normativas', 'cupng')]
for h, pdf, pie in DOCS:
    dos_logos(h); run('node', 'render.cjs', 'doc', h, pdf, pie)
for h, base, d in LAMS:
    dos_logos(h); run('node', 'render.cjs', 'laminas', h, base + '.pdf', d)
    pr = Presentation(); pr.slide_width = Emu(12192000); pr.slide_height = Emu(6858000)
    for f in sorted(glob.glob(d + '/*.png')):
        j = f.replace('.png', '.jpg'); Image.open(f).convert('RGB').save(j, quality=90)
        pr.slides.add_slide(pr.slide_layouts[6]).shapes.add_picture(j, 0, 0, pr.slide_width, pr.slide_height)
    pr.save(base + '.pptx')
print('LIBRA' if LIBRA else 'sin libra')
