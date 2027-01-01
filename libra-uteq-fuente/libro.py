# Libro de texto del TAMP: edición del alumno, edición del docente (PDF y Word) y libro interactivo.
import re, html, json, base64, os, sys, subprocess
sys.path.insert(0, '.')
import datos as d
from contenido import C, BIBLIO, REF, CORTO
from figuras import FIG
H = html.escape
BIBLIO = BIBLIO + ["Ley General de Salud. Diario Oficial de la Federación. Texto vigente, con la reforma en materia de salud mental y adicciones de 2022.",
 "Ley General de los Derechos de Niñas, Niños y Adolescentes. Diario Oficial de la Federación. Texto vigente.",
 "Secretaría de Salud. (2009). NOM-046-SSA2-2005, Violencia familiar, sexual y contra las mujeres. Criterios para la prevención y atención. Diario Oficial de la Federación.",
 "Secretaría de Salud. (2015). NOM-025-SSA2-2014, Para la prestación de servicios de salud en unidades de atención integral hospitalaria médico-psiquiátrica. Diario Oficial de la Federación."]
CORTO = CORTO + ['Ley General de Salud', 'Ley General de los Derechos de Niñas, Niños y Adolescentes', 'NOM-046-SSA2-2005', 'NOM-025-SSA2-2014']
REF = dict(REF); REF['M28'] = REF['M28'] + [11, 13]; REF['M29'] = REF['M29'] + [11, 14]; REF['M26'] = REF['M26'] + [12]; REF['M23'] = REF['M23'] + [13]

DONDE = {}
for cn, nom, ws in d.CALENDARIO:
    for r, t, txt, ms in ws:
        for m in ms: DONDE.setdefault(m, (cn, nom, r, d.n_semanas(r) * d.HORAS_SEMANA, len(ms)))

def bloques(s):
    """texto -> [('p',t)|('ul',[..])|('tabla',head,rows)|('aviso',t)|('ej',t)]"""
    B = []; L = [x for x in s.split('\n') if x.strip()]; i = 0
    while i < len(L):
        x = L[i]
        if x.startswith('- '):
            xs = []
            while i < len(L) and L[i].startswith('- '): xs.append(L[i][2:]); i += 1
            B.append(('ul', xs)); continue
        if x.startswith('|'):
            rs = []
            while i < len(L) and L[i].startswith('|'): rs.append([c.strip() for c in L[i][1:].split('|')]); i += 1
            n = max(len([1 for k, c in enumerate(r) if any(r[k:])]) for r in rs)
            rs = [(r + [''] * n)[:n] for r in rs]
            B.append(('tabla', rs[0] if any(rs[0]) else None, rs[1:])); continue
        if x.startswith('> '): B.append(('ej', x[2:]))
        elif x.startswith('! '): B.append(('aviso', x[2:]))
        else: B.append(('p', x))
        i += 1
    return B

def cargar():
    txt = ''.join(open(f'libro/b{i}.txt').read() for i in range(1, 8))
    p = re.split(r'^#(M\d+)\n', txt, flags=re.M)[1:]; L = dict(zip(p[::2], p[1::2]))
    p = re.split(r'^#(M\d+)\n', open('libro/docente.txt').read(), flags=re.M)[1:]; G = dict(zip(p[::2], p[1::2]))
    caps = []
    for n, m in d.MODULOS.items():
        cod, _, ht, hp, obj, unis, prac, _n = m
        q = re.split(r'^([@=][\w.]+)\n', L[cod], flags=re.M)[1:]; q = dict(zip(q[::2], q[1::2]))
        g = dict((x[0], x[2:]) for x in G[cod].strip().split('\n'))
        U = [dict(t=u, temas=[dict(id=f'{cod[1:]}.{i}.{j}', t=t, b=bloques(q[f'={i}.{j}'])) for j, t in enumerate(ts, 1)]) for i, (u, ts) in enumerate(unis, 1)]
        caps.append(dict(n=int(cod[1:]), cod=cod, t=n, obj=obj, intro=q['@I'].strip(), u=U, prac=prac, ht=ht, hp=hp, donde=DONDE[n],
            claves=C[cod]['claves'], errores=C[cod]['errores'], caso=C[cod]['caso'], resol=q['@R'].strip(), preg=C[cod]['preguntas'], resp=q['@A'].strip().split('\n'),
            glos=[x.split(': ', 1) for x in q['@G'].strip().split('\n')], ref=REF[cod],
            guia=dict(d=g['D'], m=g['M'], p=re.split(r';(?=[A-ZÁÉÍÓÚÑ«])', g['P']), o=g['O'])))
        assert len(C[cod]['preguntas']) == len(caps[-1]['resp']), cod
    return caps

def fmt(t):
    t = H(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t); return re.sub(r'\*(.+?)\*', r'<i>\1</i>', t)
def img64(f):
    os.makedirs('img/opt', exist_ok=True); o = f'img/opt/{f}.jpg'
    if not os.path.exists(o): subprocess.run(['convert', f'img/sv/{f}.png', '-background', 'white', '-alpha', 'remove', '-alpha', 'off', '-resize', '900x900>', '-quality', '86', o], check=True)
    return o
def html_b(B):
    o = []
    for b in B:
        if b[0] == 'p': o.append(f'<p{" class=k" if b[1].rstrip("*").endswith(":") else ""}>{fmt(b[1])}</p>')
        elif b[0] == 'ul': o.append('<ul>' + ''.join(f'<li>{fmt(x)}</li>' for x in b[1]) + '</ul>')
        elif b[0] == 'ej': o.append(f'<div class="ej"><span>Ejemplo</span>{fmt(b[1])}</div>')
        elif b[0] == 'aviso': o.append(f'<div class="av"><span>Alerta</span>{fmt(b[1])}</div>')
        elif b[0] == 'tabla':
            h = '<thead><tr>' + ''.join(f'<th>{fmt(x)}</th>' for x in b[1]) + '</tr></thead>' if b[1] else ''
            o.append(f'<div class="tt"><table>{h}<tbody>' + ''.join('<tr>' + ''.join(f'<td>{fmt(x)}</td>' for x in r) + '</tr>' for r in b[2]) + '</tbody></table></div>')
    return ''.join(o)

START = '''<figure class="ancha"><svg viewBox="0 0 640 330" font-family="Source Sans 3" font-size="13" text-anchor="middle">
<defs><marker id="f" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#555"/></marker></defs>
<g fill="#fff" stroke="#555"><rect x="20" y="15" width="150" height="40"/><rect x="20" y="90" width="150" height="40"/><rect x="20" y="165" width="150" height="40"/><rect x="20" y="230" width="150" height="40"/><rect x="20" y="288" width="150" height="34"/><rect x="250" y="90" width="150" height="40"/></g>
<g fill="#222"><text x="95" y="40">¿Puede caminar?</text><text x="95" y="115">¿Respira?</text><text x="95" y="190">¿Más de 30 por minuto?</text><text x="95" y="248">¿Sin pulso radial o</text><text x="95" y="263">llenado mayor de 2 s?</text><text x="95" y="310">¿Obedece órdenes?</text><text x="325" y="115">Abre la vía: ¿respira?</text></g>
<g stroke="#555" fill="none" marker-end="url(#f)"><path d="M170 35H478"/><path d="M95 55V88"/><path d="M170 110H248"/><path d="M95 130V163"/><path d="M95 205V228"/><path d="M95 270V286"/><path d="M400 100H478"/><path d="M400 122L478 158"/><path d="M170 185H478"/><path d="M170 250L478 196"/><path d="M170 300L478 206"/><path d="M95 322V327H478" /></g>
<g fill="#333" font-size="12"><text x="190" y="29">Sí</text><text x="110" y="76">No</text><text x="205" y="104">No</text><text x="110" y="150">Sí</text><text x="200" y="179">Sí</text><text x="110" y="222">No</text><text x="196" y="239">Sí</text><text x="110" y="283">No</text><text x="196" y="288">No</text><text x="440" y="94">No</text><text x="430" y="152">Sí</text><text x="250" y="321">Sí</text></g>
<g font-weight="700"><rect x="480" y="15" width="140" height="40" fill="#DCEBDD" stroke="#3F7A48"/><text x="550" y="40" fill="#2C5A34">VERDE</text><rect x="480" y="80" width="140" height="40" fill="#3A3A3A"/><text x="550" y="105" fill="#fff">NEGRO</text><rect x="480" y="150" width="140" height="62" fill="#F3DCDA" stroke="#9A3B34"/><text x="550" y="186" fill="#7C2A24">ROJO</text><rect x="480" y="294" width="140" height="34" fill="#F7EFCF" stroke="#94791F"/><text x="550" y="316" fill="#6A5610">AMARILLO</text></g></svg><figcaption><b>Figura %s.</b> Método START para adultos.</figcaption></figure>'''
ECG = '''<figure class="ancha"><svg viewBox="0 0 640 230" font-family="Source Sans 3" font-size="14"><defs><pattern id="c" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#EBD5D2" stroke-width=".8"/></pattern><pattern id="g" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="url(#c)"/><path d="M80 0H0V80" fill="none" stroke="#DDB3AE" stroke-width="1.4"/></pattern></defs>
<rect width="640" height="200" fill="url(#g)"/><path d="M0 130H90C105 130 110 108 124 108S143 130 156 130H178L186 142L202 28L218 166L226 130H288C310 130 318 92 342 92S372 130 392 130H480C495 130 500 108 514 108S533 130 546 130H566L574 142L590 28L606 166L614 130H640" fill="none" stroke="#222" stroke-width="2.4" stroke-linejoin="round"/>
<g font-weight="700" fill="#22384A" text-anchor="middle"><text x="124" y="98">P</text><text x="202" y="20">R</text><text x="178" y="160">Q</text><text x="226" y="184">S</text><text x="342" y="82">T</text></g>
<g stroke="#22384A" stroke-width="1.5"><path d="M92 206H178M92 201V211M178 201V211"/><path d="M182 206H226M182 201V211M226 201V211"/><path d="M230 206H288M230 201V211M288 201V211"/></g><g fill="#22384A" font-size="12.5" text-anchor="middle"><text x="135" y="225">PR</text><text x="204" y="225">QRS</text><text x="259" y="225">ST</text></g></svg><figcaption><b>Figura %s.</b> Ondas e intervalos del electrocardiograma. Esquema sin escala exacta.</figcaption></figure>'''

def figura(tid, c, ext=True):
    k = c['_f'] = c.get('_f', 0)
    if tid == '30.1.5': c['_f'] += 1; return START % f"{c['n']}-{c['_f']}"
    if tid == '18.1.2': c['_f'] += 1; return ECG % f"{c['n']}-{c['_f']}"
    if tid not in FIG: return ''
    f, pie = FIG[tid]; c['_f'] += 1
    return f'<figure><img src="{img64(f)}" alt="{H(pie)}"><figcaption><b>Figura {c["n"]}-{c["_f"]}.</b> {H(pie)}</figcaption></figure>'

CSS = open('libro/libro.css').read()
LISTA = ["Seguridad de la escena y equipo de protección", "Valoración primaria completa y en orden", "Signos vitales tomados, interpretados y registrados", "Comunicación con el paciente y con el equipo", "Registro completo en el FRAP"]

def capitulo(c, doc):
    c['_f'] = 0; cn, cnom, sem, hs, comp = c['donde']; o = []
    o.append(f'<section class="cap" id="c{c["n"]}" style="page:cap{c["n"]}"><header><div class="nc">Capítulo {c["n"]}</div><h1>{H(c["t"])}</h1></header>')
    o.append(f'<div class="obj"><h4>Al terminar este capítulo</h4><p>{H(c["obj"])}</p><p class="mini">Cuatrimestre {cn} · Semana{"s" if "–" in sem else ""} {sem} · {hs} horas{" compartidas con otros módulos" if comp > 1 else ""}</p>'
             '<h4>En este capítulo</h4><ol>' + ''.join(f'<li><a href="#u{c["n"]}-{i}">{H(u["t"])}</a></li>' for i, u in enumerate(c['u'], 1)) + '</ol></div>')
    o.append('<p class="intro">' + fmt(c['intro']).replace('\n', '</p><p>') + '</p>')
    if doc:
        g = c['guia']; tt = c['ht'] + c['hp']
        o.append(f'<div class="guia"><h3>Guía del docente</h3><p><b>Distribución.</b> {round(100*c["ht"]/tt)} % de teoría y {round(100*c["hp"]/tt)} % de práctica.</p>'
                 f'<p><b>Pregunta para abrir la clase.</b> {H(g["d"])}</p><p><b>Material.</b> {H(g["m"])}</p><p><b>Actividades, en este orden.</b></p><ol>' + ''.join(f'<li>{H(x)}</li>' for x in g['p']) + f'</ol><p><b>Cuidado con esto.</b> {H(g["o"])}</p></div>')
    for i, u in enumerate(c['u'], 1):
        o.append(f'<h2 id="u{c["n"]}-{i}">{H(u["t"])}</h2>')
        for t in u['temas']: o.append(f'<h3 id="t{t["id"].replace(".","-")}"><span>{t["id"]}</span>{H(t["t"])}</h3>{figura(t["id"], c)}{html_b(t["b"])}')
    o.append('<div class="cierre"><h2>Resumen del capítulo</h2><ul>' + ''.join(f'<li>{H(x)}</li>' for x in c['claves']) + '</ul>')
    o.append('<h3 class="s">Errores frecuentes</h3><ul>' + ''.join(f'<li>{H(x)}</li>' for x in c['errores']) + '</ul>')
    o.append(f'<h3 class="s">Estudio de caso</h3><p>{H(c["caso"])}</p><p>¿Qué amenaza la vida primero? ¿Qué haces y en qué orden? ¿A dónde lo trasladas y qué anotas?</p>')
    if doc: o.append(f'<div class="guia"><h4>Resolución del caso</h4><p>{fmt(c["resol"])}</p></div>')
    o.append('<h3 class="s">Preguntas de repaso</h3>')
    o.append('<ol class="pr">' + ''.join(f'<li>{H(p)}' + (f'<div class="re">{H(r)}</div>' if doc else '') + '</li>' for p, r in zip(c['preg'], c['resp'])) + '</ol>')
    if not doc: o.append(f'<p class="mini">La resolución del caso y las respuestas están en <a href="#resp{c["n"]}">la sección de respuestas</a>.</p>')
    o.append(f'<h3 class="s">Práctica</h3><p>{H(c["prac"])}</p>')
    if doc: o.append('<div class="guia"><h4>Lista de cotejo</h4><table class="cot"><thead><tr><th>Criterio</th><th>Sí</th><th>No</th></tr></thead><tbody>' + ''.join(f'<tr><td>{H(x)}</td><td></td><td></td></tr>' for x in LISTA + ['Evita los errores frecuentes del capítulo', 'Explica por qué hizo cada acción']) + '</tbody></table></div>')
    o.append('<h3 class="s">Términos clave</h3><dl>' + ''.join(f'<dt>{H(a)}</dt><dd>{H(b)}</dd>' for a, b in c['glos']) + '</dl>')
    o.append('<h3 class="s">Referencias del capítulo</h3><ul class="ref">' + ''.join(f'<li>{H(CORTO[i])}</li>' for i in c['ref']) + '</ul></div></section>')
    return ''.join(o)

def prelim(caps, doc, pag):
    P = lambda a: f'<span class="pg">{pag.get(a, "")}</span>'
    o = [f'''<section class="port"><img src="geraldmed.jpg"><div class="e">Consultoría Libra · GERALDMED</div><h1>Atención médica<br>prehospitalaria</h1><div class="n">Nivel básico</div><div class="ed">{"Manual del docente" if doc else "Manual del alumno"}</div><div class="f">Santiago de Querétaro, Qro. · 2027</div></section>''']
    o.append('''<section class="pre" style="page:pre"><h2>Aviso</h2><p>Este manual es material de estudio para el programa Técnico en Atención Médica Prehospitalaria, nivel básico. No sustituye la formación presencial, el juicio clínico ni los protocolos autorizados por el responsable médico de cada servicio. Los procedimientos que corresponden a niveles superiores se explican para reconocerlos, asistir y avisar.</p><p>Las cifras clínicas deben verificarse contra la guía vigente antes de aplicarse. Este manual requiere la revisión y firma del responsable médico del programa antes de usarse en clase.</p><table class="firma"><tr><td>Revisó (nombre y cédula)</td><td>Fecha</td><td>Firma</td></tr><tr><td></td><td></td><td></td></tr></table><p>Texto original. La organización de los capítulos toma como modelo los libros de texto de la disciplina, que se citan en la bibliografía; no reproduce su contenido.</p><p>Ilustraciones médicas: Servier Medical Art (smart.servier.com), con licencia Creative Commons Atribución 4.0. Diagramas del método START y del electrocardiograma: elaboración propia.</p></section>''')
    o.append('<section class="pre" style="page:pre"><h2>Contenido</h2><table class="toc">')
    for c in caps:
        o.append(f'<tr class="ca"><td>{c["n"]}</td><td><a href="#c{c["n"]}">{H(c["t"])}</a></td><td>{P("c%d" % c["n"])}</td></tr>' + ''.join(f'<tr><td></td><td><a href="#u{c["n"]}-{i}">{H(u["t"])}</a></td><td>{P("u%d-%d" % (c["n"], i))}</td></tr>' for i, u in enumerate(c['u'], 1)))
    for a, t in ([] if doc else [('resp', 'Respuestas')]) + [('glos', 'Glosario'), ('bib', 'Bibliografía')]: o.append(f'<tr class="ca"><td></td><td><a href="#{a}">{t}</a></td><td>{P(a)}</td></tr>')
    o.append('</table></section><section class="pre" style="page:pre">')
    if doc: o.append('''<h2>Cómo usar este manual</h2><p>Contiene el texto completo del alumno más lo que necesitas para dar la clase. Los recuadros con línea lateral doble son sólo del docente: apertura, material, actividades, resolución del caso, respuestas y lista de cotejo.</p>
<h3 class="s">Cómo aprende un adulto</h3><p>El adulto aprende cuando entiende para qué le sirve. Trae experiencias, a veces correctas y a veces no, y compara todo con ellas. Por eso cada capítulo abre con una pregunta y no con una definición: primero se escucha lo que el grupo ya cree y después se construye.</p><p>La habilidad no se adquiere escuchando. Se demuestra una vez a velocidad real y sin explicar; una segunda vez, despacio y explicando; una tercera, el alumno la narra; y una cuarta, el alumno la hace. La corrección es inmediata, concreta y sobre la acción: «sube dos dedos la mano», no «lo estás haciendo mal».</p>
<h3 class="s">Una clase de tres horas</h3><table><thead><tr><th>Tiempo</th><th>Qué ocurre</th><th>Para qué</th></tr></thead><tbody><tr><td>15 min</td><td>Repaso y signos vitales en parejas</td><td>Recuperar lo anterior</td></tr><tr><td>10 min</td><td>Pregunta de apertura</td><td>Saber qué creen y qué saben</td></tr><tr><td>40 min</td><td>Exposición con la presentación y el manual</td><td>Dar el marco teórico</td></tr><tr><td>20 min</td><td>Caso en equipos</td><td>Aplicar</td></tr><tr><td>10 min</td><td>Pausa</td><td></td></tr><tr><td>65 min</td><td>Estaciones con lista de cotejo</td><td>Practicar</td></tr><tr><td>20 min</td><td>Preguntas de repaso y retroalimentación</td><td>Comprobar y cerrar</td></tr></tbody></table>
<h3 class="s">Evaluación</h3><ul><li>Examen teórico: 40 %.</li><li>Evaluación práctica con lista de cotejo: 50 %.</li><li>Participación, bitácora, uniforme y actitud profesional: 10 %.</li><li>Mínimo aprobatorio de 8.0 y 90 % de asistencia.</li><li>RCP, control de hemorragias, vía aérea y megacódigo se aprueban por separado.</li><li>Examen final por estaciones en el cuarto cuatrimestre.</li></ul>
<h3 class="s">Seguridad en las prácticas</h3><ul><li>Inyecciones y canalizaciones, sólo en simuladores.</li><li>Equipo de protección en toda práctica con contacto.</li><li>Alturas, agua y extracción, sólo con instructor certificado y en sede autorizada.</li><li>Consentimiento informado firmado antes de empezar.</li><li>Cualquiera puede detener una práctica diciendo «alto».</li></ul>''')
    else: o.append('''<h2>Cómo usar este manual</h2><p>Cada capítulo sigue el mismo orden: qué vas a lograr, el desarrollo de cada tema, un resumen, los errores más comunes, un caso, preguntas de repaso y los términos clave. Puedes leerlo completo o consultar sólo lo que necesitas: en la versión digital, el contenido y las referencias internas se abren al tocarlas.</p>
<h3 class="s">Antes, durante y después de la clase</h3><ul><li><b>Antes:</b> lee la introducción y el resumen. Diez minutos bastan para llegar con una idea general.</li><li><b>Durante:</b> anota al margen lo que no coincide con lo que creías.</li><li><b>Después:</b> contesta las preguntas sin ver el texto y luego compara con las respuestas.</li><li><b>Cada semana:</b> repasa un capítulo anterior. Estudiar poco y seguido funciona mejor que mucho y una vez.</li></ul>
<h3 class="s">Qué significan los recuadros</h3><div class="ej"><span>Ejemplo</span>Una situación o un cálculo resuelto para entender el tema.</div><div class="av"><span>Alerta</span>Un punto en el que equivocarse puede costar una vida.</div>
<h3 class="s">Cómo se evalúa</h3><p>Examen teórico, 40 %; práctica con lista de cotejo, 50 %; participación, bitácora, uniforme y actitud, 10 %. Se aprueba con 8.0 y 90 % de asistencia. RCP, control de hemorragias, vía aérea y megacódigo se aprueban por separado.</p>''')
    return ''.join(o) + '</section>'

def finales(caps, doc):
    o = []
    if not doc:
        o.append('<section class="pre" style="page:fin" id="resp"><h2>Respuestas</h2>')
        for c in caps: o.append(f'<h3 class="s" id="resp{c["n"]}">Capítulo {c["n"]}. {H(c["t"])}</h3><p><b>Caso.</b> {fmt(c["resol"])}</p><ol>' + ''.join(f'<li>{H(r)}</li>' for r in c['resp']) + '</ol>')
        o.append('</section>')
    g = {}
    for c in caps:
        for a, b in c['glos']: g.setdefault(a, (b, c['n']))
    import unicodedata as ud
    k = lambda s: ''.join(x for x in ud.normalize('NFD', s.lower()) if not ud.combining(x))
    o.append('<section class="pre" style="page:fin" id="glos"><h2>Glosario</h2><dl class="dos">' + ''.join(f'<dt>{H(a)}</dt><dd>{H(g[a][0])} <a href="#c{g[a][1]}">Cap. {g[a][1]}</a></dd>' for a in sorted(g, key=k)) + '</dl></section>')
    o.append('<section class="pre" style="page:fin" id="bib"><h2>Bibliografía</h2><ul class="bib">' + ''.join(f'<li>{H(x)}</li>' for x in sorted(BIBLIO, key=k)) + '</ul></section>')
    return ''.join(o)

def libro_html(caps, doc, pag={}):
    R = ''.join(f'@page cap{c["n"]}{{@top-left{{content:"{c["n"]}. {c["t"]}"}}}}' for c in caps)
    return f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Atención médica prehospitalaria · {"Manual del docente" if doc else "Manual del alumno"}</title><style>{CSS}{R}</style></head><body>{prelim(caps, doc, pag)}{"".join(capitulo(c, doc) for c in caps)}{finales(caps, doc)}</body></html>'

if __name__ == '__main__':
    caps = cargar()
    for doc, nom in [(False, 'Manual_Alumno'), (True, 'Manual_Docente')]:
        pag = json.load(open(f'pag_{nom}.json')) if os.path.exists(f'pag_{nom}.json') else {}
        open(f'GERALDMED_TAMP_{nom}.html', 'w').write(libro_html(caps, doc, pag))
    print('ok')
