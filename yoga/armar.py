"""Arma yoga/index.html (demo de giro: estudio de yoga). python3 yoga/armar.py"""
import json, pathlib, urllib.parse
R = pathlib.Path(__file__).resolve().parent
I = json.load(open(R.parent / 'presentaciones/vendor/lucide-1.48.0.json'))['iconos']
ic = lambda n: f'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[n]}</svg>'
wa = lambda t: 'https://wa.me/524428833786?text=' + urllib.parse.quote(t)
H = (R / 'plantilla.html').read_text()
for k, v in {'{{IC_WA}}': ic('message-circle'), '{{IC_X}}': ic('x'), '{{IC_RELOJ}}': ic('clock'), '{{IC_PERSONA}}': ic('user'), '{{IC_PIN}}': ic('map-pin'),
             '{{WA_RETIRO}}': wa('Hola, quiero saber del retiro (desde la demo de yoga de Grupo Mazi).'),
             '{{WA_MAZI}}': wa('Hola, vi la demo de yoga y quiero una página así para mi estudio.')}.items():
    H = H.replace(k, v)
assert '{{' not in H
(R / 'index.html').write_text(H); print('ok', len(H))
