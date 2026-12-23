import sys
sys.path.insert(0, '.')
from legales import a_html, a_docx, FECHA
import sh_datos as S

N_SES = S.N_SES
HT = S.HT
HM = 5 * S.HORAS_SESION
U_LIBRA = "CONSULTORÍA LIBRA · CURSOS DE SEGURIDAD E HIGIENE"
U_AMBOS = "CONSULTORÍA LIBRA · GERALDMED"

def portada(t, sub, datos, u=U_LIBRA):
    return ('portada', t, sub, datos, u)

# ---------------- TEMARIO ----------------
T = [portada("Plan de estudios y temario", S.NOMBRE,
  [("Institución que imparte", "Consultoría Libra"), ("Dirigido a", "Universidad Tecnológica de Querétaro, para aval de educación continua"),
   ("Duración", f"{S.SABADOS} sábados de {S.HORAS_SESION} horas · {HT} horas · {S.DURACION_MESES} meses"), ("Lugar y fecha", f"Santiago de Querétaro, Qro. · {FECHA}")])]
T += [('h2', "Estructura general"),
 ('p', f"El diplomado se organiza en **{S.MESES} módulos mensuales**. Cada módulo trabaja un bloque de normas relacionadas en **5 sábados de 8 horas**: 4 sesiones temáticas, una norma o tema por sesión, y un **sábado de práctica del módulo** con prácticas específicas y el examen del módulo. En total son {N_SES} sesiones y {HT} horas presenciales con práctica en cada sesión, y cierra con un proyecto integrador sobre un centro de trabajo real."),
 ('tabla', ["", "Módulo", "Sesiones", "Horas"], [[str(m), f"**{n}**", " · ".join(f"{s[0]}. {s[1]}" for s in ses) + " · Sábado de práctica", str(HM)] for m, n, ses in S.MODULOS] + [["", "**Total**", "", str(HT)]]),
 ('h3', "Así es una sesión de 8 horas (sábado de 8:00 a 17:00)"),
 ('tabla', ["Hora", "Actividad"], [[h, a] for h, a in S.SESION]),
 ('p', "Son 8 horas de clase con tres pausas (40 minutos en total) y una hora de comida aparte. Cada bloque de trabajo dura entre 50 y 90 minutos y alterna teoría con práctica, para no saturar la atención."),
 ('h3', "Normas de sector que no se imparten como sesión"),
 ('p', "Se revisan en la sesión 1, en el ejercicio de aplicabilidad, porque sólo aplican a sectores muy específicos: " + "; ".join(f"{a} ({b})" for a, b in S.FUERA) + ". Pueden ofrecerse como seminarios optativos si un grupo lo requiere."),
]
for m, n, ses in S.MODULOS:
    T += [('salto',), ('h2', f"Módulo {m} · {n}"), ('p', f"Módulo {m} · {len(ses)} sesiones temáticas y 1 sábado de práctica · {HM} horas")]
    for num, tit, nor, obj, temas, prac, evid in ses:
        T += [('h3', f"Sesión {num} · {tit}"),
              ('p', f"**Normas:** {nor}"),
              ('p', f"**Objetivo:** {obj}"),
              ('ul', temas),
              ('p', f"**Práctica:** {prac}  **Evidencia:** {evid}.")]
    T += [('h3', f"Sábado de práctica del módulo {m}"), ('p', "8 horas de prácticas específicas, con análisis en grupo al final de cada una, y examen del módulo:"), ('ul', S.PRACTICA_MODULO[m - 1])]
T += [('salto',), ('h2', "Evaluación y constancias"),
 ('tabla', ["Componente", "Peso"], [["Evidencia de cada sesión (con rúbrica)", "50 %"], ["Examen corto al cierre de cada módulo", "20 %"], ["Proyecto integrador y su defensa", "30 %"]]),
 ('ul', ["Calificación mínima de 8.0 y asistencia mínima de 80 %.", "Cada sesión aprobada puede generar su constancia DC-3, porque Consultoría Libra está registrada como agente capacitador externo ante la STPS.", "Al acreditar el diplomado se entrega un diploma de Consultoría Libra con el aval de educación continua de la UTEQ y la leyenda de que no cuenta con Reconocimiento de Validez Oficial de Estudios.", "Quien falte a una sesión puede reponerla en la siguiente generación sin costo adicional."]),
 ('h2', "Perfil de ingreso"),
 ('ul', ["Bachillerato concluido y 18 años cumplidos.", "Recomendable: trabajar o estudiar en industria, mantenimiento, procesos, ingeniería, recursos humanos o protección civil.", "Entrevista breve y diagnóstico de entrada para adaptar los ejemplos al grupo."]),
 ('h2', "Perfil de egreso"), ('p', "Al terminar, el egresado:"), ('ul', S.PERFIL_EGRESO),
 ('h2', "Equipo para prácticas"),
 ('ul', ["Extintores y campo para fuego controlado", "Kit de bloqueo y etiquetado de energías", "Arneses, líneas de vida y anclajes para práctica a baja altura", "Detector multigas", "Sonómetro, luxómetro y medidor de estrés térmico", "Bomba de muestreo de demostración", "Kit de derrames, hojas de datos de seguridad y etiquetas", "Equipo de protección personal para demostración", "Maniquíes de RCP y DEA de entrenamiento (de GERALDMED)"]),
 ('h2', "Bibliografía base"),
 ('ul', ["Ley Federal del Trabajo y Reglamento Federal de Seguridad y Salud en el Trabajo (texto vigente).", "Normas Oficiales Mexicanas de la STPS citadas en cada sesión, en su versión vigente del DOF.", "NOM-003-SEGOB-2011 y legislación de protección civil del Estado y del Municipio de Querétaro.", "ISO 45001 Sistemas de gestión de la seguridad y salud en el trabajo.", "OIT, Convenio 155 sobre seguridad y salud de los trabajadores.", "NIOSH, jerarquía de controles."]),
]

# ---------------- RESUMEN ----------------
R = [portada("Resumen ejecutivo", S.NOMBRE,
  [("Presenta", "Consultoría Libra"), ("Dirigido a", "Universidad Tecnológica de Querétaro"), ("Duración", f"{S.DURACION_MESES} meses · {HT} horas · sábados"), ("Lugar y fecha", f"Santiago de Querétaro, Qro. · {FECHA}")])]
R += [('h2', "1. Qué proponemos"),
 ('p', f"Un **{S.NOMBRE}** de educación continua para adultos que trabajan: {N_SES} sesiones temáticas y {S.MESES} sábados de práctica, de 8 horas cada uno, una norma o tema por sesión, con práctica real en cada una y un proyecto integrador en un centro de trabajo. Lo imparte Consultoría Libra, que cuenta con los registros para emitir constancias DC-3 y como tercero acreditado en protección civil, y se propone con el aval académico de la UTEQ."),
 ('h2', "2. Por qué hace falta"),
 ('ul', ["Querétaro es un estado industrial: las empresas necesitan responsables de seguridad que sepan qué norma aplica y cómo cumplirla, no sólo que la conozcan.", "La mayoría de la oferta en Querétaro es en línea y con poca práctica.", "Las normas cambiaron: varias ofertas siguen enseñando versiones sustituidas (EPP, manejo de materiales).", "Las carreras de la UTEQ en mantenimiento industrial, procesos y operaciones industriales y ambiental tienen a la seguridad muy cerca: el diplomado complementa su formación."]),
 ('h2', "3. Qué hay en el mercado"),
 ('tabla', ["Programa", "Horas", "Modalidad", "Precio publicado", "Nota"], [list(x) for x in S.MERCADO] + [["**Nuestra propuesta**", f"**{HT} h**", "**Presencial, sábados, con práctica**", "Por definir", f"**Aval UTEQ y hasta {N_SES} constancias DC-3**"]]),
 ('p', "Datos públicos consultados en diciembre de 2026; las fechas, horas y precios pueden cambiar."),
 ('h2', "4. Por qué el nuestro es mejor"),
 ('tabla', ["Diferenciador", "Qué significa"], [
   ["**Práctica en cada sesión**", "Extintores con fuego real, bloqueo de energías, arnés, detector de gases, sonómetro y luxómetro. En el mercado predomina lo virtual."],
   ["**Normas al día**", "NOM-017-STPS-2024 de equipo de protección, NOM-006-STPS-2023 de manejo de materiales y NOM-037-STPS-2023 de teletrabajo."],
   ["**Una norma, una sesión, una constancia**", f"Cada sesión aprobada puede generar su DC-3: hasta {N_SES} constancias, cuando el mercado ofrece alrededor de 12."],
   ["**Proyecto real**", "El alumno sale con un diagnóstico de cumplimiento de un centro de trabajo real, listo para su portafolio."],
   ["**Puente con protección civil y primeros auxilios**", "Enlace con el Programa Interno de Protección Civil de Querétaro y primeros auxilios para brigadistas con instructores de GERALDMED."],
   ["**Diseñado para adultos que trabajan**", "Sólo sábados, salida puntual, pausas programadas y evaluación por evidencias."],
 ]),
 ('h2', "5. Estructura"),
 ('tabla', ["", "Módulo", "Horas"], [[str(m), n, str(HM)] for m, n, s in S.MODULOS] + [["", "**Total**", str(HT)]]),
 ('h2', "6. Colaboración con la UTEQ"),
 ('p', "Es una colaboración de beneficio mutuo, **sin pagos entre las partes**. La UTEQ aporta su aval de educación continua y aulas en sábado. Consultoría Libra aporta el programa, los instructores, el equipo de práctica, lugares sin costo para personal de la UTEQ, y los servicios de protección civil y seguridad descritos en la propuesta de colaboración."),
 ('h2', "7. Revisión de la tabla de normas"),
 ('p', "La tabla de normas que usamos como punto de partida tiene versiones sustituidas y le faltan normas vigentes. Este plan ya usa las correctas:"),
 ('tabla', ["En la tabla", "Versión vigente", "Nota"], [list(x) for x in S.TABLA_IMAGEN]),
]

# ---------------- MARCO PEDAGÓGICO ----------------
M = [portada("Marco pedagógico", "Diplomados de educación continua para adultos: Atención Médica Prehospitalaria y Seguridad, Higiene y Salud Ocupacional",
  [("Presentan", "Consultoría Libra y su escuela GERALDMED"), ("Dirigido a", "Universidad Tecnológica de Querétaro"), ("Alcance", "Educación continua para adultos; no conduce a grado académico"), ("Lugar y fecha", f"Santiago de Querétaro, Qro. · {FECHA}")], U_AMBOS)]
M += [('h2', "1. Para quién diseñamos"),
 ('p', "Nuestros alumnos son adultos de más de 20 años, casi siempre con trabajo y familia. Llegan con experiencia, con poco tiempo y con una pregunta concreta: ¿esto me sirve para mi trabajo? El marco pedagógico parte de ahí. Ambos diplomados son de **educación continua**: no son posgrado ni conducen a grado; forman competencias profesionales que se demuestran haciendo."),
 ('h2', "2. Principios y su fundamento"),
 ('tabla', ["Principio", "Fundamento", "Cómo se aplica"], [
   ["**Aprendizaje de adultos**", "Knowles, Holton y Swanson, The Adult Learner", "Cada sesión parte de un caso real del trabajo del alumno; se aprovecha su experiencia y se explica para qué sirve cada tema."],
   ["**Alineación constructiva**", "Biggs, Teaching for Quality Learning at University", "Objetivo, actividad y evaluación de cada sesión miden lo mismo: si el objetivo es inspeccionar, se evalúa inspeccionando."],
   ["**Diseño inverso**", "Wiggins y McTighe, Understanding by Design", "Primero se define la evidencia que el egresado debe entregar; después las clases que lo preparan."],
   ["**Aprendizaje experiencial**", "Kolb, Experiential Learning", "Ciclo de caso, práctica, reflexión en grupo y aplicación al siguiente caso."],
   ["**Aprendizaje basado en problemas**", "Barrows; literatura de educación en ingeniería y salud", "Se trabaja sobre accidentes, hallazgos y emergencias reales, anonimizados."],
   ["**Carga cognitiva**", "Sweller; Mayer, Multimedia Learning", "Bloques de 50 a 90 minutos, una idea central por bloque y materiales visuales, sin diapositivas saturadas."],
   ["**Práctica espaciada y de recuperación**", "Cepeda y colaboradores; Roediger y Karpicke; Brown, Roediger y McDaniel, Make It Stick", "Cada sesión abre con preguntas de la anterior y los temas clave vuelven en sesiones posteriores."],
   ["**Práctica deliberada y dominio**", "Ericsson y colaboradores; Bloom, Learning for Mastery", "Las destrezas se repiten con retroalimentación hasta dominarlas; las críticas se aprueban por separado."],
   ["**Evaluación por niveles**", "Miller, pirámide de competencia clínica", "Sabe, sabe cómo, lo demuestra en una práctica o estación y lo hace en un caso real."],
   ["**Evaluación del programa**", "Kirkpatrick, cuatro niveles", "Se mide la satisfacción, el aprendizaje, la aplicación en el trabajo y, cuando hay datos, el resultado en la organización."],
 ]),
 ('h2', "3. Dos ritmos, un mismo modelo"),
 ('tabla', ["", "Atención Médica Prehospitalaria", "Seguridad, Higiene y Salud Ocupacional"], [
   ["**Ritmo**", "9 horas por semana: matutino o vespertino 3 días de 3 horas, o sabatino", "Un sábado de 8 horas por semana; módulos de 5 sábados (4 temáticos y 1 de práctica)"],
   ["**Duración**", "4 cuatrimestres", f"{S.DURACION_MESES} meses · {HT} horas"],
   ["**Unidad de aprendizaje**", "Bloque de temas por semana", "Una norma o tema por sesión"],
   ["**Práctica**", "Simulación clínica, escenarios, campo, ambulancia y hospital", "Taller y práctica de campo en cada sesión"],
   ["**Evidencia final**", "Examen por estaciones (ECOE) y prácticas finales", "Proyecto integrador sobre un centro de trabajo real"],
 ]),
 ('h2', "4. Secuencia de cada sesión"),
 ('ol', ["**Recuperación:** preguntas rápidas de la sesión anterior.", "**Caso detonador:** una situación real que plantea el problema.", "**Teoría clave:** sólo lo necesario para resolver el caso.", "**Práctica guiada:** el alumno lo hace con el instructor a su lado.", "**Práctica autónoma o simulación:** lo hace solo o en equipo.", "**Análisis en grupo (debriefing):** qué salió bien, qué no y por qué.", "**Evidencia y cierre:** producto de la sesión y una pregunta para la próxima."]),
 ('h3', "Pausas y descansos"),
 ('ul', ["Ningún bloque dura más de 90 minutos sin cambio de actividad.", "Pausas de 10 a 15 minutos entre bloques y una hora de comida en sesiones largas.", "Pausas activas de estiramiento a media mañana (también se enseñan como medida ergonómica).", "La teoría se coloca temprano; la práctica, después de la comida, cuando baja la atención."]),
 ('h2', "5. Evaluación"),
 ('tabla', ["Función", "Qué mide", "Instrumentos"], [
   ["**Diagnóstica**", "Lo que el alumno ya sabe", "Cuestionario de entrada y entrevista"],
   ["**Formativa**", "Cómo va, para corregir a tiempo", "Preguntas de recuperación, retroalimentación en práctica, listas de cotejo"],
   ["**Sumativa**", "Si domina la competencia", "Rúbricas de evidencias, exámenes cortos por módulo, estaciones prácticas, proyecto integrador"],
 ]),
 ('ul', ["Las rúbricas se entregan al alumno antes de la actividad.", "En trabajo en equipo se califica también la parte individual.", "La inteligencia artificial puede usarse como apoyo, declarándolo; el criterio técnico y la defensa del trabajo son del alumno."]),
 ('h2', "6. Práctica segura"),
 ('ul', ["Cada práctica tiene su análisis de riesgos, equipo de protección y un instructor responsable.", "Los alumnos firman un consentimiento informado y cuentan con seguro de accidentes personales.", "Ninguna práctica expone a un riesgo real no controlado: fuego controlado, baja altura, simuladores.", "Toda práctica cierra con análisis en grupo."]),
 ('h2', "7. Pensado para adultos con familia y trabajo"),
 ('ul', ["Horarios fijos y salida puntual.", "Pocas tareas fuera de clase: cápsulas cortas de repaso en el teléfono.", "Reposición de sesiones con otro grupo o en la siguiente generación.", "Ejemplos adaptados a la industria y a los servicios de emergencia de Querétaro.", "Accesibilidad: materiales legibles, subtítulos en videos y ajustes razonables para personas con discapacidad."]),
 ('h2', "8. Perfil docente"),
 ('ul', ["Experiencia profesional comprobable en el tema que imparte.", "Formación o experiencia docente con adultos.", "Para prehospitalaria: médicos de urgencias, técnicos de nivel avanzado e instructores certificados en reanimación y rescate.", "Para seguridad e higiene: ingenieros o profesionales en seguridad, higiene industrial, ergonomía y protección civil.", "Actualización normativa al menos una vez al año."]),
 ('h2', "9. Mejora continua"),
 ('ul', ["Encuesta de satisfacción por módulo.", "Seguimiento de egresados a los 6 meses: si aplican lo aprendido.", "Revisión anual del plan contra el DOF y las normas vigentes.", "Comité académico con representación de la UTEQ."]),
]

if __name__ == "__main__":
    for nombre, bl, tit in [("Libra_SH_Temario", T, "Temario · Seguridad, Higiene y Salud Ocupacional"),
                            ("Libra_SH_Resumen_Ejecutivo", R, "Resumen ejecutivo · Seguridad, Higiene y Salud Ocupacional"),
                            ("Libra_GERALDMED_Marco_Pedagogico", M, "Marco pedagógico · Libra y GERALDMED")]:
        open(nombre + ".html", "w").write(a_html(bl, tit))
        a_docx(bl, nombre + ".docx")
        print(nombre, N_SES, HT)
