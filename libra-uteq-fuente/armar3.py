import sys, html, re
sys.path.insert(0, '.')
import datos as d

E = html.escape
ESC = "GERALDMED"
FECHA = "Noviembre de 2026"
CSS = re.search(r'CSS = """(.*?)"""', open('armar.py').read(), re.S).group(1)
CSS += """
.cal td.s { width: 1.5cm; font-weight: 700; color: #1F2A5C; white-space: nowrap; }
.cal td.h { width: 1.3cm; text-align: right; color: #4b5468; white-space: nowrap; }
.cal tr.examen td { background: #FCEFF1; }
.cal tr.practica td, .cal tr.fuera td { background: #EEF3FA; }
.cal tr.remedial td, .cal tr.vacaciones td { color: #6b7280; }
.cal tr.nota td { background: #1F2A5C; color: #fff; font-weight: 700; }
.aviso { border-left: 3pt solid #1C7ED6; background: #EEF3FA; padding: 5pt 8pt; margin: .2cm 0 .3cm; font-size: 10.5pt; }
"""
NMOD = len(d.MODULOS)
HC = d.horas_clase()
SEM_CUATRI = 16
TIPO = {"tema": "", "examen": "Examen", "practica": "Práctica", "fuera": "Práctica fuera", "remedial": "", "vacaciones": ""}

def portada(titulo, subt):
    return f"""<section class="portada">
<img src="geraldmed.jpg" alt="GERALDMED" style="width:5.2cm;height:5.2cm;margin-top:0">
<div class="u">PARA LA UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO</div>
<div class="esc">Propuesta académica para aval universitario</div>
<div class="tit"><div class="k">{ESC} · Escuela de Atención Médica Prehospitalaria</div>
<h1>{E(titulo)}</h1><div class="n">{E(subt)}</div></div>
<div class="datos">
<b>Programa</b><span>{d.PROGRAMA} · {d.NIVEL}</span>
<b>Institución que propone</b><span>{ESC}</span>
<b>Dirigido a</b><span>Dirección de la Universidad Tecnológica de Querétaro</span>
<b>Duración</b><span>4 cuatrimestres (16 meses) · 9 horas por semana · {HC} horas de clase</span>
<b>Modalidades</b><span>Presenciales: matutina, vespertina y sabatina</span>
<b>Lugar y fecha</b><span>Santiago de Querétaro, Qro. · {FECHA}</span>
</div></section>"""

def doc(titulo, cuerpo):
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{E(titulo)}</title><style>{CSS}</style></head><body>{cuerpo}</body></html>"""

def horas(r, t):
    return d.n_semanas(r) * d.HORAS_SEMANA if t in ("tema", "examen", "practica", "fuera") else 0

def calendario(c, nom, ws):
    f = [f"<table class='cal'><tr><th>Semana</th><th>Contenido</th><th class='n'>Horas</th></tr>"]
    for r, t, txt, _ in ws:
        h = horas(r, t)
        f.append(f"<tr class='{t}'><td class='s'>{r}</td><td>{E(txt)}</td><td class='h'>{h if h else '—'}</td></tr>")
    tot = sum(horas(r, t) for r, t, _, _ in ws)
    f.append(f"<tr class='tot'><td></td><td>Total de horas de clase del cuatrimestre</td><td class='h'>{tot}</td></tr></table>")
    return "".join(f)

def resumen_cuatris():
    f = ["<table><tr><th>Cuatrimestre</th><th>Contenido</th><th class='n'>Horas de clase</th></tr>"]
    for c, nom, ws in d.CALENDARIO:
        mods = [m for _, _, _, ms in ws for m in ms]
        tot = sum(horas(r, t) for r, t, _, _ in ws)
        f.append(f"<tr><td><b>{c}</b></td><td><b>{E(nom)}</b><br><span style='font-size:9.5pt;color:#4b5468'>{E(' · '.join(mods))}</span></td><td class='n'>{tot}</td></tr>")
    f.append(f"<tr class='tot'><td></td><td>Total del programa (más prácticas en hospital y ambulancia, por definir)</td><td class='n'>{HC}</td></tr></table>")
    return "".join(f)

def tabla_mod():
    f = ["<table><tr><th>Modalidad</th><th>Días</th><th>Horario</th><th class='n'>Horas por semana</th><th class='n'>Duración</th></tr>"]
    for n, dias, hor, hs, cu, me, det in d.MODALIDADES:
        f.append(f"<tr><td><b>{n}</b></td><td>{dias}</td><td>{hor}</td><td class='n'>{hs}</td><td class='n'>{cu} cuatrimestres · {me} meses</td></tr>")
    f.append("</table><ul>" + "".join(f"<li><b>{n}:</b> {E(det)}</li>" for n, *_, det in d.MODALIDADES) + "</ul>")
    f.append("<p>Las tres modalidades llevan exactamente el mismo calendario semana por semana, las mismas evaluaciones y la misma constancia. La matutina y la vespertina van los mismos días a distinta hora, así que comparten aulas, laboratorio e instructores, y quien falta a una clase puede reponer la práctica con el otro grupo ese mismo día.</p>")
    return "".join(f)

def pedagogia():
    f = ["<h2 class='cuatri'>Modelo pedagógico</h2><p>Casi todos los alumnos son mayores de 20 años, trabajan y tienen familia. El modelo se basa en la investigación sobre cómo aprenden los adultos y cómo se aprende una destreza, para que el programa sea exigente sin ser pesado.</p>",
         "<table><tr><th style='width:24%'>Principio</th><th style='width:30%'>Base</th><th>Cómo se aplica en GERALDMED</th></tr>"]
    for a, b, c in d.PEDAGOGIA:
        f.append(f"<tr><td><b>{E(a)}</b></td><td><i>{E(b)}</i></td><td>{E(c)}</td></tr>")
    f.append("</table><h3>Así es una clase</h3><div style='display:grid;grid-template-columns:1fr 1fr;gap:14pt'>")
    for t, filas in d.SESIONES:
        f.append(f"<table style='margin:0'><tr><th colspan='2'>{E(t)}</th></tr>" + "".join(f"<tr><td style='width:2.6cm;white-space:nowrap'>{h}</td><td>{E(x)}</td></tr>" for h, x in filas) + "</table>")
    f.append("</div><h3>Pensado para alumnos con familia</h3><ul>" + "".join(f"<li>{E(x)}</li>" for x in d.FAMILIA) + "</ul>")
    return "".join(f)

AVISO_UNIFORME = "<div class='aviso'><b>Uniforme:</b> a partir del segundo mes (después del primer examen, semana 6 del primer cuatrimestre) el uniforme es obligatorio.</div>"
AVISO_FUERA = "<div class='aviso'><b>Prácticas fuera de la institución:</b> el comando de incidentes, la extracción vehicular, las cuerdas y nudos y el rescate acuático van en el cuarto cuatrimestre, con sus prácticas al final, porque requieren sedes externas (vehículos, terreno, alberca y río).</div>"

def temario():
    c = [portada("Plan de estudios y temario", f"{d.PROGRAMA} · {d.NIVEL}")]
    c.append(f"""<h2>Estructura general</h2>
<p>El programa dura 4 cuatrimestres de 16 semanas. En los tres primeros: clases con exámenes cortos a lo largo del cuatrimestre, examen en la semana 12, remedial en la 13, extraordinarios en la 14 y dos semanas de vacaciones. El cuarto cierra con prácticas finales, revisión de proyecto y graduación. Se cursan 9 horas por semana en cualquiera de las tres modalidades, con {HC} horas de clase en total, más las prácticas en hospital y en ambulancia.</p>
{resumen_cuatris()}
{AVISO_FUERA}
<h3>Modalidades · todas presenciales</h3>{tabla_mod()}
{pedagogia()}""")
    for cn, nom, ws in d.CALENDARIO:
        c.append(f"<h2 class='cuatri'>Cuatrimestre {cn} · {E(nom)}</h2>")
        c.append(calendario(cn, nom, ws))
        if cn == "1":
            c.append(AVISO_UNIFORME)
        for r, t, txt, ms in ws:
            for nm in ms:
                m = d.MODULOS[nm]
                tag = "<span class='nuevo'>NUEVO</span>" if m[7] else ""
                sem = f"Semana {r}" if "–" not in r else f"Semanas {r}"
                comp = " (compartidas)" if len(ms) > 1 else ""
                un = "".join(f"<div class='uni'>{E(u)}</div><ul>" + "".join(f"<li>{E(x)}</li>" for x in xs) + "</ul>" for u, xs in m[5])
                c.append(f"""<div class="mod"><div class="cab"><b>{E(nm)}{tag}</b><span>{sem} · {horas(r, t)} h{comp}</span></div>
<div class="cuerpo"><div class="obj">Objetivo: {E(m[4])}</div>{un}<div class="prac"><b>Práctica:</b> {E(m[6])}</div></div></div>""")
    c.append(f"""<h2 class='cuatri'>Evaluación y prácticas</h2>
<h3>Calendario de evaluación</h3>
<p>En cada cuatrimestre hay exámenes cortos después de cada bloque de temas (las semanas se marcan en el calendario) y el examen del cuatrimestre en la semana 12, todos teóricos y prácticos. Quien no apruebe tiene remedial en la semana 13 y extraordinario en la 14; quien no acredite el extraordinario cursa esa última materia al inicio del siguiente cuatrimestre.</p>
<table><tr><th>Concepto</th><th class='n'>Peso</th></tr>
<tr><td>Examen teórico</td><td class='n'>40 %</td></tr>
<tr><td>Evaluación práctica con lista de cotejo</td><td class='n'>50 %</td></tr>
<tr><td>Participación, bitácora, uniforme y actitud profesional</td><td class='n'>10 %</td></tr></table>
<p>Calificación mínima aprobatoria de 8.0 y asistencia mínima de 90 %. Las destrezas críticas (RCP, control de hemorragias, vía aérea y megacódigo) se aprueban por separado. Los signos vitales se toman y registran en todas las prácticas del programa.</p>
<h3>Examen final</h3>
<p>En el cuarto cuatrimestre, durante las prácticas finales (semanas 12 y 13): revisión del proyecto final y evaluación práctica por estaciones (formato ECOE) con casos de trauma, urgencia médica, lectura de ECG, obstetricia, neonatología, pediatría, psiquiatría y megacódigo.</p>
<h3>Prácticas en hospital y en ambulancia</h3>
<p>Se realizan bajo supervisión de personal certificado y con bitácora firmada. Las sedes, las horas y el calendario se definen con los convenios que se firmen.</p>
<h3>Bibliografía base</h3>
<ul>""" + "".join(f"<li>{E(a)}.</li>" for _, a, _ in d.PEDAGOGIA) + """
<li>Secretaría de Salud. (2014). <i>NOM-034-SSA3-2013, Regulación de los servicios de salud. Atención médica prehospitalaria</i>. Diario Oficial de la Federación.</li>
<li>American Heart Association. (2025). <i>Guías de reanimación cardiopulmonar y atención cardiovascular de emergencia</i>.</li>
<li>National Association of Emergency Medical Technicians. <i>PHTLS: Soporte vital de trauma prehospitalario</i> (ed. vigente).</li>
<li>American Academy of Orthopaedic Surgeons. <i>Emergency Care and Transportation of the Sick and Injured</i> (ed. vigente).</li>
<li>Secretaría de Comunicaciones y Transportes. <i>Guía de Respuesta en Caso de Emergencia (GRE)</i> (ed. vigente).</li>
</ul>""")
    return doc("Temario TAMP Básico · GERALDMED", "".join(c))

def resumen():
    c = [portada("Resumen ejecutivo del programa", "Propuesta para el aval académico de la UTEQ")]
    c.append(f"""<h2>El programa en una página</h2>
<div class="cifras"><div><b>16</b><span>meses · 4 cuatrimestres</span></div><div><b>9</b><span>horas por semana</span></div><div><b>{NMOD}</b><span>módulos</span></div><div><b>3</b><span>modalidades presenciales</span></div></div>
<h3>Qué es</h3>
<p>{ESC} propone formar <b>Técnicos en Atención Médica Prehospitalaria de Nivel Básico</b>: el personal que llega primero a un accidente, a un paro cardíaco o a un parto fuera del hospital, estabiliza al paciente y lo traslada al lugar correcto. El egresado obtiene el nivel básico, pero con <b>conocimientos de nivel intermedio</b> en electrocardiografía, vía aérea con supraglóticos, farmacología y paciente clínico, porque son situaciones que en Querétaro se enfrentan todos los días. Los procedimientos que la norma reserva a niveles superiores se enseñan para reconocer y asistir, no para realizarse sin supervisión. El programa se apega a la NOM-034-SSA3-2013 y a las guías internacionales vigentes de reanimación y trauma.</p>
<h3>Por qué hace falta</h3>
<p>Los programas de nivel básico que revisamos en Querétaro repiten temas, incluyen contenidos que no corresponden al nivel y dejan fuera habilidades que la operación real exige: extracción vehicular, rescate acuático y en cuerdas, comando de incidentes y reanimación en equipo. Esta propuesta corrige eso y le da al egresado el respaldo académico de una universidad pública.</p>
<h3>Qué le pedimos a la UTEQ</h3>
<ul><li>Aval académico del plan de estudios y de la constancia de egreso.</li><li>Revisión del programa por el área académica que la Universidad designe.</li><li>Explorar el uso de instalaciones (aulas, laboratorio, alberca) y vincular el programa con educación continua.</li></ul>
<h3>Qué aporta {ESC}</h3>
<ul><li>Plan de estudios, temario, instrumentos de evaluación y coordinación académica.</li><li>Plantilla docente: médicos de urgencias, TAMP de nivel avanzado, instructores certificados en reanimación y rescatistas especializados.</li><li>Equipo de simulación y gestión de convenios para prácticas en hospital y en ambulancia.</li></ul>
<h2 class="cuatri">Estructura por cuatrimestre</h2>
<p>Cada cuatrimestre tiene 16 semanas: clases con exámenes cortos, examen en la semana 12, remedial en la 13, extraordinarios en la 14 y vacaciones en la 15 y 16. El cuarto cierra con prácticas finales, revisión de proyecto y graduación.</p>
{resumen_cuatris()}
{AVISO_FUERA}
{AVISO_UNIFORME}
<h2>Modalidades · todas presenciales</h2>{tabla_mod()}
{pedagogia()}
<h2>Perfil de ingreso</h2>
<ul><li>Bachillerato concluido y 18 años cumplidos.</li><li>Certificado médico de buena salud y esquema de vacunación (hepatitis B y tétanos).</li><li>Prueba de nado básica (requisito del módulo de rescate acuático).</li><li>Entrevista y examen de conocimientos generales.</li></ul>
<h2>Perfil de egreso</h2>
<p>Al terminar, el egresado es capaz de:</p>
<ul>
<li>Evaluar la escena y al paciente con un método ordenado (XABCDE, SAMPLE, OPQRST) y tomar signos vitales con precisión.</li>
<li>Dar soporte vital básico de alta calidad, usar el DEA y dirigir o integrarse a un megacódigo.</li>
<li>Asegurar la vía aérea, incluidos dispositivos supraglóticos.</li>
<li>Controlar hemorragias, reconocer el choque e inmovilizar al paciente de trauma adulto, pediátrico y geriátrico.</li>
<li>Monitorear al paciente, obtener un ECG y reconocer ritmos de paro, arritmias y elevación del ST.</li>
<li>Atender al paciente diabético e hipertenso descompensado.</li>
<li>Atender el parto extrahospitalario y reanimar al recién nacido.</li>
<li>Atender con seguridad al paciente psiquiátrico o en crisis y dar primeros auxilios psicológicos.</li>
<li>Extraer pacientes de vehículos y participar en rescates acuáticos y con cuerdas de baja complejidad.</li>
<li>Cubrir eventos deportivos, atender lesiones en cancha y aplicar tape rígido y cinta kinesiológica.</li>
<li>Integrarse al Sistema de Comando de Incidentes y clasificar víctimas múltiples.</li>
<li>Documentar la atención y actuar dentro del marco legal mexicano.</li>
</ul>
<h3>Campo laboral</h3>
<p>Servicios de ambulancias públicos y privados, Cruz Roja, Protección Civil, cuerpos de bomberos, brigadas industriales, eventos deportivos y masivos, parques y centros acuáticos.</p>
<h2>Cómo se depuraron los temarios de referencia</h2>
<p>Se revisaron dos programas de TAMP básico que se imparten en Querétaro. Se conservó lo esencial, se eliminó lo que no forma competencias, se reforzaron los temas que más se atienden en Querétaro y se agregaron módulos nuevos.</p>
<table><tr><th style="width:40%">Se quitó</th><th>Por qué</th></tr>""" + "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in d.DEPURADO) + """</table>
<h3>Se reforzó</h3><ul>""" + "".join(f"<li>{E(n)}</li>" for n in d.REFORZADOS) + """</ul><h3>Se agregó</h3><ul>""" + "".join(f"<li>{E(n)}</li>" for n in d.NUEVOS) + """</ul>
<h2>Evaluación y egreso</h2>
<p>Exámenes cortos después de cada bloque de temas y examen del cuatrimestre en la semana 12, con remedial y extraordinario. Cada examen es teórico (40 %) y práctico con lista de cotejo (50 %), más participación (10 %). Mínimo 8.0 y 90 % de asistencia. El egreso exige aprobar las prácticas finales, el proyecto, la evaluación por estaciones (ECOE) y la bitácora de prácticas en hospital y en ambulancia.</p>
<h2>Infraestructura requerida</h2>
<ul><li>Aula para 25 alumnos y laboratorio de simulación.</li><li>Maniquíes de RCP con retroalimentación, de vía aérea, de parto, pediátricos y neonatales; DEA de entrenamiento.</li><li>Equipo de trauma, inmovilización y oxigenoterapia; monitor y simulador de ritmos para ECG.</li><li>Sedes externas: vehículo de desecho, terreno para cuerdas y alberca.</li><li>Tape rígido y cinta kinesiológica para talleres.</li><li>Convenios de prácticas con hospitales y servicios de ambulancias.</li></ul>""")
    return doc("Resumen ejecutivo · GERALDMED", "".join(c))

open('temario.html', 'w').write(temario())
open('resumen.html', 'w').write(resumen())
print(NMOD, HC)
