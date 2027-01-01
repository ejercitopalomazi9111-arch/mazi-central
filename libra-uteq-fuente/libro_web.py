import json, os, re, shutil, sys
from libro import *
out = sys.argv[1]; shutil.rmtree(out, ignore_errors=True); os.makedirs(out + '/f'); os.makedirs(out + '/i')
for a, b in (('s4', 'serif-4-latin-400-normal'), ('s4i', 'serif-4-latin-400-italic'), ('s6', 'serif-4-latin-600-normal'), ('a4', 'sans-3-latin-400-normal'), ('a6', 'sans-3-latin-600-normal')): shutil.copy(f'img/ft/files/source-{b}.woff2', f'{out}/f/{a}.woff2')
caps = []; ix = []
for c in cargar():
    c['_f'] = 0; n = c['n']; cn, _, sem, hs, comp = c['donde']; g = c['guia']
    o = [f'<div class="nc cu">Capítulo {n} · Cuatrimestre {cn}, semana{"s" if "–" in sem else ""} {sem}</div><h1>{H(c["t"])}</h1><p class="intro">{fmt(c["intro"])}</p><nav class="idx" aria-label="En este capítulo"><b>En este capítulo</b>' + ''.join(f'<a href="#u{n}-{i}">{H(u["t"])}</a>' for i, u in enumerate(c['u'], 1)) + '</nav>']
    o.append(f'<div class="guia" style="margin-top:1.4em"><h4>Guía del docente</h4><p><b>Para abrir.</b> {H(g["d"])}</p><p><b>Material.</b> {H(g["m"])}</p><ol>' + ''.join(f'<li>{H(x)}</li>' for x in g['p']) + f'</ol><p><b>Cuidado con esto.</b> {H(g["o"])}</p></div>')
    for i, u in enumerate(c['u'], 1):
        o.append(f'<h2 id="u{n}-{i}">{H(u["t"])}</h2>')
        for t in u['temas']:
            tid = 't' + t['id'].replace('.', '-'); f = figura(t['id'], c); f = re.sub(r'src="img/opt/', 'loading="lazy" src="i/', f)
            o.append(f'<h3 id="{tid}"><span>{t["id"]}</span>{H(t["t"])}</h3>{f}{html_b(t["b"])}')
            x = html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html_b(t['b'])))).strip(); ix.append(dict(id=tid, t=t['t'], x=x))
    li = lambda xs: '<ul>' + ''.join(f'<li>{H(x)}</li>' for x in xs) + '</ul>'
    o.append(f'<h2>Resumen</h2>{li(c["claves"])}<h4>Errores frecuentes</h4>{li(c["errores"])}<h4>Estudio de caso</h4><p>{H(c["caso"])}</p><details><summary>Ver resolución</summary><p>{fmt(c["resol"])}</p></details><h4>Preguntas de repaso</h4>' + ''.join(f'<details><summary>{H(p)}</summary><p>{H(r)}</p></details>' for p, r in zip(c['preg'], c['resp'])) + f'<h4>Práctica</h4><p>{H(c["prac"])}</p><h4>Términos clave</h4><dl>' + ''.join(f'<dt>{H(a)}</dt><dd>{H(b)}</dd>' for a, b in c['glos']) + '</dl><h4>Referencias</h4>' + li([CORTO[i] for i in c['ref']]))
    caps.append(dict(n=n, t=c['t'], h=''.join(o), g=c['glos']))
for f, _ in FIG.values(): subprocess.run(['convert', img64(f), '-resize', '640x640>', '-quality', '82', f'{out}/i/{f}.jpg'])
P = '../pdf/GERALDMED_TAMP_'
json.dump(dict(caps=caps, ix=ix, bib=sorted(BIBLIO), desc=[['Alumno, PDF', P+'Manual_Alumno.pdf'], ['Alumno, Word', P+'Manual_Alumno.docx'], ['Docente, PDF', P+'Manual_Docente.pdf'], ['Docente, Word', P+'Manual_Docente.docx']]), open(out + '/manual.json', 'w'), ensure_ascii=False, separators=(',', ':'))
shutil.copy('web.html', out + '/index.html'); print(len(caps), len(ix), os.path.getsize(out + '/manual.json'))
