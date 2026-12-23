import sys
sys.path.insert(0, '.')
import datos as d
from legales import a_docx

HC = d.horas_clase()
def horas(r, t):
    return d.n_semanas(r) * d.HORAS_SESION if hasattr(d, 'HORAS_SESION') else (d.n_semanas(r) * d.HORAS_SEMANA if t in ("tema", "examen", "practica", "fuera") else 0)
def h(r, t):
    return d.n_semanas(r) * d.HORAS_SEMANA if t in ("tema", "examen", "practica", "fuera") else 0

B = [('portada', "Plan de estudios y temario", f"{d.PROGRAMA} · {d.NIVEL}",
      [("Programa", f"{d.PROGRAMA} · {d.NIVEL}"), ("Institución que propone", "Consultoría Libra, a través de su escuela GERALDMED"), ("Dirigido a", "Dirección de la Universidad Tecnológica de Querétaro"),
       ("Duración", f"4 cuatrimestres (16 meses) · 9 horas por semana · {HC} horas de clase"), ("Modalidades", "Presenciales: matutina, vespertina y sabatina"), ("Lugar y fecha", "Santiago de Querétaro, Qro. · Diciembre de 2026")],
      "CONSULTORÍA LIBRA · GERALDMED")]
B += [('h2', "Estructura general"),
      ('p', f"El programa dura 4 cuatrimestres de 16 semanas. En los tres primeros: clases con exámenes cortos a lo largo del cuatrimestre, examen en la semana 12, remedial en la 13, extraordinarios en la 14 y dos semanas de vacaciones. El cuarto cierra con prácticas finales, revisión de proyecto y graduación. Se cursan 9 horas por semana en cualquiera de las tres modalidades, con {HC} horas de clase en total, más las prácticas en hospital y en ambulancia."),
      ('tabla', ["Cuatrimestre", "Contenido", "Horas de clase"],
       [[f"**{c}**", f"**{nom}** · " + " · ".join(m for _, _, _, ms in ws for m in ms), str(sum(h(r, t) for r, t, _, _ in ws))] for c, nom, ws in d.CALENDARIO] + [["", "**Total** (más prácticas en hospital y ambulancia, por definir)", str(HC)]]),
      ('aviso', "**Prácticas fuera de la institución:** el comando de incidentes, la extracción vehicular, las cuerdas y nudos y el rescate acuático van en el cuarto cuatrimestre, con sus prácticas al final, porque requieren sedes externas."),
      ('h3', "Modalidades · todas presenciales"),
      ('tabla', ["Modalidad", "Días", "Horario", "Horas por semana", "Duración"], [[f"**{n}**", di, ho, str(hs), f"{cu} cuatrimestres · {me} meses"] for n, di, ho, hs, cu, me, _ in d.MODALIDADES]),
      ('ul', [f"**{n}:** {det}" for n, *_, det in d.MODALIDADES]),
      ('h2', "Modelo pedagógico"),
      ('tabla', ["Principio", "Base", "Cómo se aplica"], [[f"**{a}**", b, c] for a, b, c in d.PEDAGOGIA]),
      ('h3', "Así es una clase")]
for t, filas in d.SESIONES:
    B += [('tabla', [t, ""], [[x, y] for x, y in filas])]
B += [('h3', "Pensado para alumnos con familia"), ('ul', d.FAMILIA)]
for cn, nom, ws in d.CALENDARIO:
    B += [('salto',), ('h2', f"Cuatrimestre {cn} · {nom}"),
          ('tabla', ["Semana", "Contenido", "Horas"], [[f"**{r}**" if r else "", txt, str(h(r, t)) if h(r, t) else "—"] for r, t, txt, _ in ws])]
    if cn == "1":
        B += [('aviso', "**Uniforme:** a partir del segundo mes (después del primer examen, semana 6 del primer cuatrimestre) el uniforme es obligatorio.")]
    for r, t, txt, ms in ws:
        for nm in ms:
            m = d.MODULOS[nm]
            B += [('h3', f"{nm}{' · NUEVO' if m[7] else ''}"), ('p', f"**Semana{'s' if '–' in r else ''} {r} · {h(r, t)} horas{' (compartidas)' if len(ms) > 1 else ''}**"), ('p', f"**Objetivo:** {m[4]}")]
            for u, xs in m[5]:
                B += [('p', f"**{u}**"), ('ul', xs)]
            B += [('p', f"**Práctica:** {m[6]}")]
B += [('salto',), ('h2', "Evaluación y prácticas"),
      ('p', "En cada cuatrimestre hay exámenes cortos después de cada bloque de temas y el examen del cuatrimestre en la semana 12, todos teóricos y prácticos. Quien no apruebe tiene remedial en la semana 13 y extraordinario en la 14; quien no acredite el extraordinario cursa esa última materia al inicio del siguiente cuatrimestre."),
      ('tabla', ["Concepto", "Peso"], [["Examen teórico", "40 %"], ["Evaluación práctica con lista de cotejo", "50 %"], ["Participación, bitácora, uniforme y actitud profesional", "10 %"]]),
      ('p', "Calificación mínima aprobatoria de 8.0 y asistencia mínima de 90 %. Las destrezas críticas (RCP, control de hemorragias, vía aérea y megacódigo) se aprueban por separado. Los signos vitales se toman y registran en todas las prácticas del programa."),
      ('h3', "Examen final"), ('p', "En el cuarto cuatrimestre, durante las prácticas finales: revisión del proyecto final y evaluación práctica por estaciones (formato ECOE) con casos de trauma, urgencia médica, lectura de ECG, obstetricia, neonatología, pediatría, psiquiatría y megacódigo."),
      ('h3', "Prácticas en hospital y en ambulancia"), ('p', "Se realizan bajo supervisión de personal certificado y con bitácora firmada. Las sedes, las horas y el calendario se definen con los convenios que se firmen."),
      ('h3', "Bibliografía base"),
      ('ul', [a + "." for _, a, _ in d.PEDAGOGIA] + ["Secretaría de Salud. (2014). NOM-034-SSA3-2013, Regulación de los servicios de salud. Atención médica prehospitalaria. Diario Oficial de la Federación.", "American Heart Association. (2025). Guías de reanimación cardiopulmonar y atención cardiovascular de emergencia.", "National Association of Emergency Medical Technicians. PHTLS: Soporte vital de trauma prehospitalario (ed. vigente).", "American Academy of Orthopaedic Surgeons. Emergency Care and Transportation of the Sick and Injured (ed. vigente).", "Secretaría de Comunicaciones y Transportes. Guía de Respuesta en Caso de Emergencia (GRE) (ed. vigente)."])]

a_docx(B, "GERALDMED_Temario_TAMP_Basico.docx")
print("ok", HC)
