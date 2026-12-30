# Material didáctico del TAMP: una presentación por módulo, manual del docente y manual del alumno.
import sys, html, os
sys.path.insert(0, '.')
import datos as d
from contenido import C, BIBLIO, REF, CORTO
from legales import a_html, a_docx
import re
CSS = re.search(r'CSS = """(.*?)"""', open('laminas.py').read(), re.S).group(1).replace('{{','{').replace('}}','}')
E = html.escape

# Dónde cae cada módulo en el calendario
DONDE = {}
for cn, nom, ws in d.CALENDARIO:
    for r, t, txt, ms in ws:
        for m in ms: DONDE.setdefault(m, (cn, nom, r, d.n_semanas(r) * d.HORAS_SEMANA, len(ms)))
MODS = list(d.MODULOS.items())

def pie(n, k): return f'<div class="pie"><span>GERALDMED · {E(k)}</span><span>{n}</span></div>'
def lam(cuerpo, n, k): return f'<section class="l">{cuerpo}{pie(n, k)}</section>'
def lista(xs, t=22): return '<ul class="b">' + ''.join(f'<li style="font-size:{t}px">{E(x)}</li>' for x in xs) + '</ul>'

def deck(nombre, m):
    cod, _, ht, hp, obj, unidades, prac, _n = m
    c = C[cod]; cn, cnom, sem, hs, comp = DONDE[nombre]; k = f"{cod} · {nombre}"
    L = []
    L.append(f'''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:170px;height:170px"><div class="k" style="margin-top:30px">Técnico en Atención Médica Prehospitalaria · Nivel Básico</div>
<h1 style="font-size:50px;margin-top:14px;max-width:1050px">{E(nombre)}</h1>
<p class="g" style="margin-top:18px">Módulo {cod[1:]} · Cuatrimestre {cn} · Semana{'s' if '–' in sem else ''} {sem}</p>
<p style="margin-top:36px;font-size:18px;color:#6b7280">Consultoría Libra · GERALDMED</p></section>''')
    L.append(lam(f'<div class="k">Objetivo</div><h2>Al terminar este módulo</h2><p class="g" style="font-size:30px;line-height:1.35">{E(obj)}</p>', len(L)+1, k))
    L.append(lam('<div class="k">Contenido</div><h2>Lo que vamos a ver</h2>' + lista([u for u, _ in unidades], 28), len(L)+1, k))
    for u, temas in unidades:
        for i in range(0, len(temas), 6):
            L.append(lam(f'<div class="k">{E(u)}</div><h2>{E(u)}{" (cont.)" if i else ""}</h2>' + lista(temas[i:i+6], 24), len(L)+1, k))
    cl = c['claves']
    for i in range(0, len(cl), 4):
        L.append(lam(f'<div class="k">Lo que hay que saber</div><h2>Puntos clave{" (cont.)" if i else ""}</h2>' + lista(cl[i:i+4], 24), len(L)+1, k))
    L.append(lam(f'<div class="k">Caso para discutir</div><h2>¿Qué harías?</h2><div class="tarjeta"><p style="font-size:28px;line-height:1.4">{E(c["caso"])}</p></div>'
                 '<p class="g" style="margin-top:28px;font-size:22px">En equipo: ¿qué amenaza la vida primero?, ¿qué haces y en qué orden?, ¿a dónde y cómo lo trasladas?</p>', len(L)+1, k))
    L.append(lam('<div class="k">Cuidado</div><h2>Errores frecuentes</h2>' + lista(c['errores'], 26), len(L)+1, k))
    L.append(lam(f'<div class="k">Práctica</div><h2>En la práctica</h2><div class="tarjeta"><p style="font-size:26px;line-height:1.4">{E(prac)}</p></div>'
                 '<p class="g" style="margin-top:26px;font-size:21px">Se evalúa con lista de cotejo. Los signos vitales se toman y se registran en todas las prácticas.</p>', len(L)+1, k))
    L.append(lam('<div class="k">Repaso</div><h2>Para cerrar</h2>' + '<ul class="b">' + ''.join(f'<li style="font-size:24px">{E(q)}</li>' for q in c['preguntas']) + '</ul>', len(L)+1, k))
    L.append(lam('<div class="k">Bibliografía</div><h2>Para estudiar más</h2>' + '<ul class="b">' + ''.join(f'<li style="font-size:18px;line-height:1.3">{E(BIBLIO[i])}</li>' for i in REF[cod]) + '</ul>', len(L)+1, k))
    return f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(L)}</body></html>'

def tabla_mods():
    return [[f"**{m[0]}**", n, f"C{DONDE[n][0]} · S{DONDE[n][2]}", str(DONDE[n][3]) + (" (compartidas)" if DONDE[n][4] > 1 else "")] for n, m in MODS]

def manual(docente):
    quien = "docente" if docente else "alumno"
    B = [('portada', f"Manual del {quien}", f"{d.PROGRAMA} · {d.NIVEL}",
          [("Programa", f"{d.PROGRAMA} · {d.NIVEL}"), ("Escuela", "GERALDMED · Consultoría Libra"), ("Duración", f"4 cuatrimestres · 9 horas por semana · {d.horas_clase()} horas de clase"), ("Edición", "Diciembre de 2026")],
          "CONSULTORÍA LIBRA · GERALDMED")]
    if docente:
        B += [('h2', "Cómo usar este manual"),
              ('p', "Este manual acompaña las presentaciones de cada módulo. Para cada uno trae el objetivo, cuándo se da, una secuencia sugerida de la clase, los puntos clave que el alumno debe dominar, los errores que hay que corregir, un caso para discutir, la práctica con lo que se evalúa y la bibliografía de apoyo."),
              ('h3', "Principios para enseñar a adultos"),
              ('ul', ["Partir de su experiencia: preguntar qué han visto o vivido antes de explicar.", "Poca exposición y mucha práctica: la clase gira alrededor del caso y de la habilidad.", "Practicar hasta que salga bien, con retroalimentación inmediata y específica.", "Repetir las destrezas críticas en varias clases (RCP, control de hemorragias, vía aérea).", "Cuidar la carga: una idea por lámina y pausas activas.", "Respetar sus tiempos: empezar y terminar a la hora."]),
              ('h3', "Secuencia sugerida de cada clase (3 horas)"),
              ('tabla', ["Tiempo", "Actividad"], [["15 min", "Repaso de la clase anterior y signos vitales en parejas"], ["40 min", "Exposición corta con la presentación del módulo"], ["20 min", "Caso en equipos y discusión"], ["10 min", "Pausa"], ["75 min", "Práctica por estaciones con lista de cotejo"], ["20 min", "Cierre: preguntas de repaso y retroalimentación"]]),
              ('h3', "Evaluación"),
              ('ul', ["Examen teórico: 40 %.", "Evaluación práctica con lista de cotejo: 50 %.", "Participación, bitácora, uniforme y actitud profesional: 10 %.", "Mínimo aprobatorio 8.0 y 90 % de asistencia.", "RCP, control de hemorragias, vía aérea y megacódigo se aprueban por separado.", "Examen final por estaciones tipo ECOE en el cuarto cuatrimestre."]),
              ('h3', "Seguridad en las prácticas"),
              ('ul', ["Inyecciones y canalizaciones sólo en simuladores.", "Equipo de protección en toda práctica con contacto.", "Prácticas de alto riesgo (rescate acuático, alturas, extracción) sólo con instructor certificado y en sede autorizada.", "Consentimiento informado firmado antes de las prácticas."])]
    else:
        B += [('h2', "Bienvenida"),
              ('p', "Este manual es tu guía de estudio. Para cada módulo trae lo que vas a aprender, los temas, los puntos clave que tienes que dominar, los errores que debes evitar, un caso para pensar y preguntas para repasar. Tráelo a clase y úsalo junto con las presentaciones."),
              ('h3', "Cómo estudiar mejor"),
              ('ul', ["Lee los puntos clave antes de la clase.", "Practica las habilidades hasta que te salgan sin pensar.", "Contesta las preguntas de repaso sin ver el manual; luego compara.", "Repasa un poco cada semana en lugar de todo antes del examen.", "Pregunta todo lo que no entiendas: en urgencias no hay preguntas tontas."]),
              ('h3', "Lo que se evalúa"),
              ('ul', ["Examen teórico: 40 %. Práctica con lista de cotejo: 50 %. Participación, bitácora, uniforme y actitud: 10 %.", "Necesitas 8.0 y 90 % de asistencia.", "RCP, control de hemorragias, vía aérea y megacódigo se aprueban por separado.", "El uniforme es obligatorio desde el segundo mes."])]
    B += [('h3', "Módulos del programa"), ('tabla', ["Módulo", "Nombre", "Cuándo", "Horas"], tabla_mods())]
    for n, m in MODS:
        cod, _, ht, hp, obj, unidades, prac, _n = m
        c = C[cod]; cn, cnom, sem, hs, comp = DONDE[n]
        B += [('salto',), ('h2', f"{cod} · {n}"),
              ('p', f"**Cuatrimestre {cn} ({cnom}) · Semana{'s' if '–' in sem else ''} {sem} · {hs} horas{' compartidas con otros módulos' if comp > 1 else ''}**"),
              ('p', f"**Objetivo:** {obj}")]
        if docente:
            B += [('p', f"**Material:** presentación «{cod} · {n}», simuladores y equipo de la práctica, listas de cotejo y bitácoras.")]
        B += [('h3', "Temas")]
        for u, temas in unidades: B += [('p', f"**{u}**"), ('ul', temas)]
        B += [('h3', "Puntos clave"), ('ul', c['claves']), ('h3', "Errores frecuentes" if not docente else "Errores que hay que corregir"), ('ul', c['errores']),
              ('h3', "Caso"), ('p', c['caso'])]
        if docente:
            B += [('p', "**Guía para la discusión:** ¿qué amenaza la vida primero?, ¿qué haces y en qué orden?, ¿qué datos buscas?, ¿a dónde y cómo trasladas?, ¿qué anotas en el FRAP? Al final, pide a un equipo que lo resuelva en voz alta y corrige con los puntos clave."),
                  ('h3', "Práctica y evaluación"), ('p', prac),
                  ('p', "**Lista de cotejo (mínimo):**"), ('casillas', ["Seguridad de la escena y equipo de protección", "Valoración primaria completa", "Signos vitales tomados y registrados"] + c['claves'][:3] + ["Comunicación con el paciente y el equipo", "Registro en el FRAP"]),
                  ('h3', "Preguntas de cierre"), ('ol', c['preguntas'])]
        else:
            B += [('h3', "Práctica"), ('p', prac), ('h3', "Para repasar"), ('ol', c['preguntas'])]
        B += [('p', "**Bibliografía:** " + " · ".join(CORTO[i] for i in REF[cod]))]
    B += [('salto',), ('h2', "Bibliografía"), ('ul', BIBLIO),
          ('aviso', "Las cifras clínicas siguen las guías citadas. Cuando se publique una actualización (por ejemplo, de las guías de la AHA), se revisa este manual antes de la siguiente generación. Los procedimientos que la NOM-034-SSA3-2013 reserva a niveles superiores se enseñan para reconocerlos, asistir y avisar.")]
    return B

if __name__ == '__main__':
    os.makedirs('mat', exist_ok=True)
    for i, (n, m) in enumerate(MODS):
        open(f'mat/{m[0]}.html', 'w').write(deck(n, m))
    for doc, nom in [(True, 'GERALDMED_TAMP_Manual_Docente'), (False, 'GERALDMED_TAMP_Manual_Alumno')]:
        B = manual(doc)
        open(nom + '.html', 'w').write(a_html(B, nom.replace('_', ' ')))
        a_docx(B, nom + '.docx')
    print('ok', len(MODS))
