import sys, html
sys.path.insert(0, '.')
import datos as d

E = html.escape
ESC = "GERALDMED"
FECHA = "Noviembre de 2026"
T, P = d.totales()
AULA = T + P
TOTAL = AULA + d.PRACTICAS_CAMPO
NMOD = sum(len(c[2]) for c in d.CUATRIMESTRES)

CSS = """
@page { size: letter; margin: 2.2cm 2.3cm 2.2cm 2.3cm; }
* { box-sizing: border-box; }
body { font-family: Carlito, Calibri, sans-serif; font-size: 11pt; color: #1b1f2e; line-height: 1.38; margin: 0; background: #fff; }
h1, h2, h3 { color: #1F2A5C; margin: 0; }
.portada { height: 23.4cm; display: flex; flex-direction: column; align-items: center; text-align: center; page-break-after: always; }
.portada img { width: 4.2cm; height: 4.2cm; margin-top: .4cm; }
.portada .u { font-size: 14pt; font-weight: 700; color: #1F2A5C; margin-top: .3cm; letter-spacing: .02em; }
.portada .esc { font-size: 12pt; margin-top: .15cm; }
.portada .tit { margin-top: auto; margin-bottom: auto; }
.portada .tit .k { font-size: 11pt; text-transform: uppercase; letter-spacing: .12em; color: #1C7ED6; font-weight: 700; }
.portada .tit h1 { font-size: 24pt; line-height: 1.15; margin: .25cm 0; }
.portada .tit .n { font-size: 14pt; }
.datos { width: 100%; border-top: 1.5pt solid #1F2A5C; padding-top: .35cm; font-size: 10.5pt; text-align: left; display: grid; grid-template-columns: 4.2cm 1fr; row-gap: 3pt; }
.datos b { color: #1F2A5C; }
h2 { font-size: 15pt; margin: 0 0 .25cm; padding-bottom: 3pt; border-bottom: 1.2pt solid #1C7ED6; }
h2.cuatri { page-break-before: always; }
h2, h3 { break-after: avoid; page-break-after: avoid; }
h3 { font-size: 12pt; margin: .35cm 0 .1cm; }
p { margin: 0 0 .22cm; text-align: justify; }
.mod { border: 1pt solid #C9D6EA; margin: .3cm 0 .4cm; page-break-inside: avoid; }
.mod .cab { background: #1F2A5C; color: #fff; padding: 5pt 8pt; display: flex; justify-content: space-between; gap: 8pt; }
.mod .cab b { font-size: 11.5pt; }
.mod .cab span { font-size: 9.5pt; white-space: nowrap; }
.mod .cuerpo { padding: 6pt 9pt 7pt; }
.obj { font-style: italic; margin-bottom: 4pt; }
.uni { font-weight: 700; color: #1F2A5C; margin-top: 4pt; }
ul { margin: 1pt 0 2pt 0; padding-left: 14pt; }
li { margin: 0 0 1pt; }
.prac { margin-top: 5pt; font-size: 10pt; background: #EEF3FA; padding: 4pt 6pt; }
.nuevo { background: #1C7ED6; color: #fff; font-size: 8.5pt; padding: 1pt 5pt; margin-left: 5pt; font-weight: 700; }
table { border-collapse: collapse; width: 100%; margin: .2cm 0 .35cm; font-size: 10pt; page-break-inside: avoid; }
th { background: #1F2A5C; color: #fff; text-align: left; padding: 4pt 6pt; }
td { border-bottom: .8pt solid #C9D6EA; padding: 3.5pt 6pt; vertical-align: top; }
td.n, th.n { text-align: right; white-space: nowrap; }
tr.tot td { font-weight: 700; border-top: 1.2pt solid #1F2A5C; background: #EEF3FA; }
.cifras { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6pt; margin: .2cm 0 .4cm; }
.cifras div { border: 1pt solid #C9D6EA; padding: 6pt; text-align: center; }
.cifras b { display: block; font-size: 19pt; color: #1F2A5C; line-height: 1.1; }
.cifras span { font-size: 9pt; }
.pie { font-size: 9pt; color: #555; margin-top: .4cm; }
"""

def portada(titulo, subt):
    return f"""<section class="portada">
<img src="uteq.jpg" alt="">
<div class="u">UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO</div>
<div class="esc">Propuesta académica para aval universitario</div>
<div class="tit"><div class="k">{ESC} · Escuela de Atención Médica Prehospitalaria</div>
<h1>{E(titulo)}</h1><div class="n">{E(subt)}</div></div>
<div class="datos">
<b>Programa</b><span>{d.PROGRAMA} · {d.NIVEL}</span>
<b>Institución que propone</b><span>{ESC}</span>
<b>Dirigido a</b><span>Dirección de la Universidad Tecnológica de Querétaro</span>
<b>Duración</b><span>{TOTAL} horas · de 16 a 24 meses según la modalidad</span><b>Modalidades</b><span>Presenciales: matutina, vespertina y sabatina</span>
<b>Lugar y fecha</b><span>Santiago de Querétaro, Qro. · {FECHA}</span>
</div></section>"""

def doc(titulo, cuerpo):
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{E(titulo)}</title><style>{CSS}</style></head><body>{cuerpo}</body></html>"""

def tabla_mod():
    f = ["<table><tr><th>Modalidad</th><th>Días</th><th>Horario</th><th class='n'>Horas por semana</th><th class='n'>Duración</th></tr>"]
    for n, dias, hor, hs, cu, me, det in d.MODALIDADES:
        f.append(f"<tr><td><b>{n}</b></td><td>{dias}</td><td>{hor}</td><td class='n'>{hs}</td><td class='n'>{cu} cuatrimestres · {me} meses</td></tr>")
    f.append("</table><ul>" + "".join(f"<li><b>{n}:</b> {E(det)}</li>" for n, *_, det in d.MODALIDADES) + "</ul>")
    f.append(f"<p>Las tres llevan el mismo plan, los mismos {NMOD} módulos en el mismo orden, las mismas evaluaciones y la misma constancia; sólo cambia el ritmo. La matutina y la vespertina van los mismos días a distinta hora, así que comparten aulas, laboratorio e instructores, y quien falta a una clase puede reponerla con el otro grupo ese mismo día. De las {AULA} horas, {d.presenciales()} son en la escuela y {d.casa()} se estudian en casa con cápsulas cortas en el teléfono (ver modelo pedagógico). Las {d.PRACTICAS_CAMPO} horas de campo se hacen en guardias programadas fuera del horario de clase, y algunas prácticas (alberca, vehículo y simulacro) pueden programarse en un día especial avisado con anticipación.</p>")
    return "".join(f)

def pedagogia():
    f = ["<h2 class='cuatri'>Modelo pedagógico</h2><p>Casi todos los alumnos son mayores de 20 años, trabajan y tienen familia. El modelo se basa en la investigación sobre cómo aprenden los adultos y cómo se aprende una destreza, para que el programa sea exigente sin ser pesado.</p>",
         "<table><tr><th style='width:24%'>Principio</th><th style='width:30%'>Base</th><th>Cómo se aplica en GERALDMED</th></tr>"]
    for a, b, c in d.PEDAGOGIA:
        f.append(f"<tr><td><b>{E(a)}</b></td><td><i>{E(b)}</i></td><td>{E(c)}</td></tr>")
    f.append("</table><h3>Así es una clase</h3><div style='display:grid;grid-template-columns:1fr 1fr;gap:14pt'>")
    for t, filas in d.SESIONES:
        f.append(f"<table style='margin:0'><tr><th colspan='2'>{E(t)}</th></tr>" + "".join(f"<tr><td class='n' style='width:1.4cm'>{h}</td><td>{E(x)}</td></tr>" for h, x in filas) + "</table>")
    f.append("</div><h3>Pensado para alumnos con familia</h3><ul>" + "".join(f"<li>{E(x)}</li>" for x in d.FAMILIA) + "</ul>")
    return "".join(f)

def tabla_horas():
    f = ["<table style='page-break-inside:auto'><tr><th>Clave</th><th>Módulo</th><th class='n'>Teoría</th><th class='n'>En casa*</th><th class='n'>Práctica</th><th class='n'>Total</th></tr>"]
    for c, nom, mods in d.CUATRIMESTRES:
        f.append(f"<tr><td colspan='6' style='background:#EEF3FA;font-weight:700;color:#1F2A5C'>Bloque {c} · {E(nom)}</td></tr>")
        for m in mods:
            tag = "<span class='nuevo'>NUEVO</span>" if m[7] else ""
            f.append(f"<tr><td>{m[0]}</td><td>{E(m[1])}{tag}</td><td class='n'>{m[2]}</td><td class='n'>{d.en_casa(m)}</td><td class='n'>{m[3]}</td><td class='n'>{m[2]+m[3]}</td></tr>")
    f.append(f"<tr><td></td><td>Prácticas de campo (ambulancia y urgencias hospitalarias)</td><td class='n'>—</td><td class='n'>—</td><td class='n'>{d.PRACTICAS_CAMPO}</td><td class='n'>{d.PRACTICAS_CAMPO}</td></tr>")
    f.append(f"<tr class='tot'><td></td><td>Total del programa</td><td class='n'>{T}</td><td class='n'>{d.casa()}</td><td class='n'>{P + d.PRACTICAS_CAMPO}</td><td class='n'>{TOTAL}</td></tr></table><p class='pie'>* Parte de la teoría que se estudia en casa con cápsulas de 10 a 15 minutos (ya incluida en la columna de teoría). La práctica es 100 % presencial.</p>")
    return "".join(f)

# ---------- TEMARIO ----------
def temario():
    c = [portada("Plan de estudios y temario", f"{d.PROGRAMA} · {d.NIVEL}")]
    c.append(f"""<h2>Estructura general</h2>
<p>El programa se divide en cuatro bloques que se cursan en orden, con {AULA} horas en aula, laboratorio de simulación y escenarios, más {d.PRACTICAS_CAMPO} horas de prácticas de campo supervisadas. Cada módulo termina con un examen teórico y una evaluación práctica con lista de cotejo; la práctica pesa más que la teoría porque es lo que el egresado hará en la calle.</p>
{tabla_horas()}
<h3>Modalidades · todas presenciales</h3>{tabla_mod()}
{pedagogia()}
<p class="pie">Marcados como NUEVO: módulos que no traen los temarios de referencia revisados y que se agregan por su peso en la operación real en Querétaro.</p>""")
    for ci, (cn, nom, mods) in enumerate(d.CUATRIMESTRES):
        c.append(f"<h2 class='cuatri'>Bloque {cn} · {E(nom)}</h2>")
        for m in mods:
            tag = "<span class='nuevo'>NUEVO</span>" if m[7] else ""
            un = "".join(f"<div class='uni'>{E(u)}</div><ul>" + "".join(f"<li>{E(t)}</li>" for t in ts) + "</ul>" for u, ts in m[5])
            c.append(f"""<div class="mod"><div class="cab"><b>{m[0]} · {E(m[1])}{tag}</b><span>{m[2]} h teoría ({d.en_casa(m)} en casa) · {m[3]} h práctica</span></div>
<div class="cuerpo"><div class="obj">Objetivo: {E(m[4])}</div>{un}<div class="prac"><b>Práctica:</b> {E(m[6])}</div></div></div>""")
    c.append(f"""<h2 class='cuatri'>Prácticas de campo y evaluación</h2>
<h3>Prácticas de campo · {d.PRACTICAS_CAMPO} horas</h3>
<p>A partir del bloque II, en guardias programadas fuera del horario de clase, en ambulancias y servicios de urgencias con convenio, siempre bajo supervisión de personal certificado. El alumno lleva una bitácora firmada de pacientes atendidos y procedimientos realizados.</p>
<h3>Evaluación por módulo</h3>
<table><tr><th>Concepto</th><th class='n'>Peso</th></tr>
<tr><td>Examen teórico</td><td class='n'>40 %</td></tr>
<tr><td>Evaluación práctica con lista de cotejo</td><td class='n'>50 %</td></tr>
<tr><td>Participación, bitácora y actitud profesional</td><td class='n'>10 %</td></tr></table>
<p>Calificación mínima aprobatoria de 8.0 y asistencia mínima de 90 %. Las destrezas críticas (RCP, control de hemorragias, vía aérea y megacódigo) se aprueban por separado: si no se domina la destreza, no se aprueba el módulo aunque el promedio alcance.</p>
<h3>Examen final</h3>
<p>Examen teórico integrador y evaluación práctica por estaciones (formato ECOE) con casos de trauma, urgencia médica, lectura de ECG, obstetricia, neonatología, pediatría y megacódigo. Aprobarlo es requisito para la constancia de {d.PROGRAMA}, {d.NIVEL}.</p>
<h3>Bibliografía base</h3>
<ul>""" + "".join(f"<li>{E(a)}.</li>" for _, a, _ in d.PEDAGOGIA) + f"""
<li>Secretaría de Salud. (2014). <i>NOM-034-SSA3-2013, Regulación de los servicios de salud. Atención médica prehospitalaria</i>. Diario Oficial de la Federación.</li>
<li>American Heart Association. (2025). <i>Guías de reanimación cardiopulmonar y atención cardiovascular de emergencia</i>.</li>
<li>National Association of Emergency Medical Technicians. <i>PHTLS: Soporte vital de trauma prehospitalario</i> (ed. vigente).</li>
<li>American Academy of Orthopaedic Surgeons. <i>Emergency Care and Transportation of the Sick and Injured</i> (ed. vigente).</li>
<li>Secretaría de Comunicaciones y Transportes. <i>Guía de Respuesta en Caso de Emergencia (GRE)</i> (ed. vigente).</li>
</ul>""")
    return doc("Temario TAMP Básico · GERALDMED", "".join(c))

# ---------- RESUMEN (OVERALL) ----------
def resumen():
    c = [portada("Resumen ejecutivo del programa", "Propuesta para el aval académico de la UTEQ")]
    c.append(f"""<h2>El programa en una página</h2>
<div class="cifras"><div><b>3</b><span>modalidades</span></div><div><b>{NMOD}</b><span>módulos</span></div><div><b>{TOTAL}</b><span>horas totales</span></div><div><b>{round((P + d.PRACTICAS_CAMPO) / TOTAL * 100)} %</b><span>práctica</span></div></div>
<h3>Qué es</h3>
<p>{ESC} propone formar <b>Técnicos en Atención Médica Prehospitalaria de Nivel Básico</b>: el personal que llega primero a un accidente, a un paro cardíaco o a un parto fuera del hospital, estabiliza al paciente y lo traslada al lugar correcto. El egresado obtiene el nivel básico, pero con <b>conocimientos de nivel intermedio</b> en electrocardiografía, vía aérea con supraglóticos, farmacología y paciente clínico, porque son situaciones que en Querétaro se enfrentan todos los días. Los procedimientos que la norma reserva a niveles superiores se enseñan para reconocer y asistir, no para realizarse sin supervisión. El programa se apega a la NOM-034-SSA3-2013 y a las guías internacionales vigentes de reanimación y trauma.</p>
<h3>Por qué hace falta</h3>
<p>Los programas de nivel básico que revisamos en Querétaro repiten temas, incluyen contenidos que no corresponden al nivel básico y dejan fuera habilidades que la operación real exige: extracción vehicular, rescate acuático y en cuerdas, comando de incidentes y reanimación en equipo. Esta propuesta corrige eso y le da al egresado el respaldo académico de una universidad pública.</p>
<h3>Qué le pedimos a la UTEQ</h3>
<ul>
<li>Aval académico del plan de estudios y de la constancia de egreso.</li>
<li>Revisión del programa por el área académica que la Universidad designe.</li>
<li>Explorar el uso de instalaciones (aulas, laboratorio, alberca) y vincular el programa con educación continua.</li>
</ul>
<h3>Qué aporta {ESC}</h3>
<ul>
<li>Plan de estudios, temario, instrumentos de evaluación y coordinación académica.</li>
<li>Plantilla docente: médicos de urgencias, TAMP de nivel avanzado, instructores certificados en reanimación y rescatistas especializados.</li>
<li>Equipo de simulación y gestión de convenios para prácticas de campo.</li>
</ul>
<h2 class="cuatri">Estructura y horas</h2>
{tabla_horas()}
<h2 class="cuatri">Modalidades · todas presenciales</h2>{tabla_mod()}
{pedagogia()}
<h2>Perfil de ingreso</h2>
<ul><li>Bachillerato concluido y 18 años cumplidos.</li><li>Certificado médico de buena salud y esquema de vacunación (hepatitis B y tétanos).</li><li>Prueba de nado básica (requisito del módulo de rescate acuático).</li><li>Entrevista y examen de conocimientos generales.</li></ul>
<h2>Perfil de egreso</h2>
<p>Al terminar, el egresado es capaz de:</p>
<ul>
<li>Evaluar la escena y al paciente con un método ordenado (XABCDE, SAMPLE, OPQRST).</li>
<li>Dar soporte vital básico de alta calidad, usar el DEA y dirigir o integrarse a un megacódigo.</li>
<li>Asegurar la vía aérea, incluidos dispositivos supraglóticos.</li>
<li>Controlar hemorragias, reconocer el choque e inmovilizar al paciente de trauma.</li>
<li>Extraer pacientes de vehículos y participar en rescates acuáticos y con cuerdas de baja complejidad.</li>
<li>Atender urgencias médicas, partos y pacientes pediátricos y geriátricos.</li>
<li>Integrarse al Sistema de Comando de Incidentes y clasificar víctimas múltiples.</li>
<li>Monitorear al paciente, obtener un ECG de 12 derivaciones y reconocer ritmos de paro, arritmias y elevación del ST.</li><li>Atender al paciente diabético e hipertenso descompensado.</li><li>Atender el parto extrahospitalario y reanimar al recién nacido.</li><li>Atender con seguridad al paciente psiquiátrico o en crisis, valorar el riesgo suicida y dar primeros auxilios psicológicos.</li><li>Cubrir eventos deportivos, atender lesiones en cancha y aplicar tape rígido y cinta kinesiológica.</li><li>Documentar la atención y actuar dentro del marco legal mexicano.</li>
</ul>
<h3>Campo laboral</h3>
<p>Servicios de ambulancias públicos y privados, Cruz Roja, Protección Civil, cuerpos de bomberos, brigadas industriales, eventos masivos, parques y centros acuáticos.</p>
<h2>Cómo se depuraron los temarios de referencia</h2>
<p>Se revisaron dos programas de TAMP básico que se imparten en Querétaro. Se conservó lo esencial, se eliminó lo que no forma competencias, se reforzaron los temas que más se atienden en Querétaro y se agregaron módulos nuevos.</p>
<table><tr><th style="width:40%">Se quitó</th><th>Por qué</th></tr>""" + "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in d.DEPURADO) + f"""</table>
<h3>Se reforzó</h3><ul>""" + "".join(f"<li>{E(n)}</li>" for n in d.REFORZADOS) + f"""</ul><h3>Se agregó</h3>
<ul>""" + "".join(f"<li>{E(n)}</li>" for n in d.NUEVOS) + f"""</ul>
<h2>Evaluación y egreso</h2>
<p>Cada módulo: examen teórico (40 %), práctica con lista de cotejo (50 %) y participación (10 %). Mínimo 8.0 y 90 % de asistencia. Las destrezas críticas se aprueban por separado. El egreso exige un examen final teórico y práctico por estaciones (ECOE) y la bitácora de {d.PRACTICAS_CAMPO} horas de campo.</p>
<h2>Infraestructura requerida</h2>
<ul><li>Aula para 25 alumnos y laboratorio de simulación.</li><li>Maniquíes de RCP con retroalimentación, de vía aérea y de parto; DEA de entrenamiento.</li><li>Equipo de trauma, inmovilización y oxigenoterapia.</li><li>Vehículo de desecho y equipo de estabilización; alberca para rescate acuático.</li><li>Equipo de cuerdas certificado.</li><li>Monitor y simulador de ritmos para ECG; maniquí neonatal.</li><li>Tape rígido y cinta kinesiológica para talleres.</li><li>Convenios de prácticas con servicios de ambulancias y hospitales.</li></ul>""")
    return doc("Resumen ejecutivo · GERALDMED", "".join(c))

open('temario.html', 'w').write(temario())
open('resumen.html', 'w').write(resumen())
print(T, P, AULA, TOTAL, NMOD)
