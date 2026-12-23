import html, re, sys
sys.path.insert(0, '.')
import sh_datos as S
import datos as D
E = html.escape
CSS = re.search(r'CSS = """(.*?)"""', open('laminas.py').read(), re.S).group(1) + re.search(r'CSS \+= """(.*?)"""', open('cu_laminas.py').read(), re.S).group(1)
N_SES = S.N_SES; HT = S.HT
TAMP_H = D.horas_clase(); TAMP_MOD = len(D.MODULOS)

def mazo(pie):
    L = []
    def l(k, h, cuerpo):
        L.append(f'<section class="l"><div class="k">{k}</div><h2 style="margin-bottom:18px">{h}</h2>{cuerpo}<div class="pie"><span>{pie}</span><span>{len(L) + 1}</span></div></section>')
    return L, l

def portada(L, k, t, sub):
    L.append(f'''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:200px;height:200px">
<div style="font-size:19px;font-weight:700;color:#1F2A5C;letter-spacing:.04em;margin-top:6px">CONSULTORÍA LIBRA · GERALDMED</div>
<div class="k" style="margin-top:30px">{k}</div>
<h1 style="font-size:50px;margin-top:12px">{t}</h1>
<p class="g" style="margin-top:14px">{sub}</p>
<p style="margin-top:30px;font-size:18px;color:#6b7280">Para la Universidad Tecnológica de Querétaro · Diciembre de 2026</p></section>''')

def gracias(L, frase):
    L.append(f'''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:190px;height:190px"><h1 style="font-size:60px;margin-top:18px">Gracias</h1><p class="g" style="margin-top:12px">{frase}</p></section>''')

def tabla_mods():
    return '<table class="t">' + "".join(f'<tr><td>Módulo {m}</td><td><b style="color:#1F2A5C">{E(n)}</b><br><span style="font-size:15px;color:#4b5468">{E(" · ".join(s[1] for s in ses))}</span></td></tr>' for m, n, ses in S.MODULOS) + '</table>'

def sesion_html():
    return '<table class="t" style="font-size:15px">' + "".join(f'<tr><td style="width:70px;padding:4px 8px">{h}</td><td style="padding:4px 8px">{E(a)}</td></tr>' for h, a in S.SESION) + '</table>'

def mercado_html():
    filas = "".join(f'<tr><td style="width:auto;white-space:normal">{E(a)}</td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>' for a, b, c, d, _ in S.MERCADO)
    filas += f'<tr style="background:#EEF3FA"><td style="width:auto;white-space:normal;color:#1F2A5C">Nuestra propuesta</td><td><b>{HT} h</b></td><td><b>Presencial con práctica, sábados</b></td><td><b>Aval UTEQ · hasta {N_SES} DC-3</b></td></tr>'
    return f'<table class="t" style="font-size:15.5px"><tr><td style="color:#6b7280">Programa</td><td style="color:#6b7280">Horas</td><td style="color:#6b7280">Modalidad</td><td style="color:#6b7280">Precio publicado</td></tr>{filas}</table><p style="margin-top:8px;font-size:13px;color:#6b7280">Datos públicos consultados en diciembre de 2026.</p>'

DIFS = [("Práctica real en cada sesión", "Fuego controlado, bloqueo de energías, arnés, detector de gases, sonómetro y luxómetro"),
        ("Normas al día", "NOM-017-STPS-2024, NOM-006-STPS-2023 y NOM-037-STPS-2023"),
        (f"Hasta {N_SES} constancias DC-3", "Una por sesión aprobada; el mercado ofrece alrededor de 12"),
        ("Proyecto real", "Diagnóstico de cumplimiento de un centro de trabajo, para el portafolio"),
        ("Puente con protección civil", "Programa Interno, brigadas y primeros auxilios con GERALDMED"),
        ("Para adultos que trabajan", "Sólo sábados, salida puntual y evaluación por evidencias")]

# ================= SEGURIDAD E HIGIENE =================
L, l = mazo(f"Consultoría Libra · {S.NOMBRE}")
portada(L, "Educación continua · Consultoría Libra", "Diplomado en Seguridad, Higiene<br>y Salud Ocupacional", "Propuesta de plan de estudios para aval universitario")
l("Por qué", "Querétaro necesita responsables de seguridad que sepan cumplir",
  '''<div class="dos"><ul class="b"><li>Las empresas industriales necesitan saber qué norma les aplica y cómo cumplirla.</li><li>La oferta en Querétaro es casi toda en línea y con poca práctica.</li><li>Varias ofertas enseñan normas ya sustituidas.</li></ul>
<div class="tarjeta" style="align-self:start"><h3>Nuestra propuesta</h3><p>Una norma por sesión, práctica en cada una y un proyecto real, para adultos que trabajan. Complementa las ingenierías de mantenimiento, procesos y ambiental de la UTEQ.</p></div></div>''')
l("El diplomado", "En cifras", f'''<div class="cif"><div><b>{S.DURACION_MESES}</b><span>meses<br>{S.MESES} módulos</span></div><div><b>{S.SABADOS}</b><span>sábados de 8 horas<br>{N_SES} temáticos y {S.MESES} de práctica</span></div><div><b>{HT}</b><span>horas presenciales</span></div><div><b>{N_SES}</b><span>constancias DC-3<br>posibles</span></div></div>
<p class="g" style="margin-top:30px">Cada módulo dura 5 sábados: 4 sesiones temáticas, una norma o tema por sábado con práctica, y un sábado de práctica específica con el examen del módulo.</p>''')
l("Estructura", f"{S.MESES} módulos de 5 sábados", tabla_mods())
l("Una sesión", "Sábado de 8:00 a 17:00", f'<div class="dos">{sesion_html()}<div class="tarjeta" style="align-self:start"><h3>Pausas que cuidan la atención</h3><p>8 horas de clase con tres pausas y una hora de comida aparte. Ningún bloque pasa de 90 minutos sin cambiar de actividad; la práctica va después de la comida, cuando baja la atención.</p></div></div>')
l("Práctica", "Se aprende haciendo", '<div class="g3">' + "".join(f'<div class="mini"><b>{E(a)}</b><span>{E(b)}</span></div>' for a, b in [("Incendios", "Extintores con fuego controlado"), ("Maquinaria", "Bloqueo y etiquetado de energías"), ("Altura", "Arnés y línea de vida a baja altura"), ("Espacios confinados", "Permiso con detector multigas"), ("Higiene industrial", "Sonómetro, luxómetro y estrés térmico"), ("Emergencias", "Simulacro y primeros auxilios con GERALDMED")]) + '</div>')
l("Mercado", "Cómo nos comparamos", mercado_html())
l("Diferenciadores", "Por qué el nuestro es mejor", '<div class="g3">' + "".join(f'<div class="mini"><b>{E(a)}</b><span>{E(b)}</span></div>' for a, b in DIFS) + '</div>')
l("Evaluación", "Evidencias, no memoria", '''<div class="dos"><ul class="b"><li>50 %: evidencia de cada sesión con rúbrica.</li><li>20 %: examen corto por módulo.</li><li>30 %: proyecto integrador y su defensa.</li><li>Mínimo 8.0 y 80 % de asistencia.</li></ul>
<ul class="b"><li>Constancia DC-3 por sesión aprobada.</li><li>Diploma de Consultoría Libra con aval de educación continua de la UTEQ.</li><li>Leyenda: sin Reconocimiento de Validez Oficial de Estudios.</li></ul></div>''')
l("Perfil de egreso", "Al terminar, el egresado puede", '<ul class="b" style="columns:2;column-gap:40px">' + "".join(f'<li style="font-size:18px;break-inside:avoid">{E(x)}</li>' for x in S.PERFIL_EGRESO) + '</ul>')
l("Normas", "Revisamos la tabla de normas", '<table class="t" style="font-size:15.5px">' + "".join(f'<tr><td style="width:170px">{E(a)}</td><td style="width:200px;color:#1F2A5C;font-weight:700">{E(b)}</td><td>{E(c)}</td></tr>' for a, b, c in S.TABLA_IMAGEN) + '</table>')
l("Colaboración", "Ganar-ganar, sin pagos entre las partes", '''<div class="dos"><div class="tarjeta"><h3>La UTEQ aporta</h3><ul class="b"><li style="font-size:19px">Aval de educación continua.</li><li style="font-size:19px">Aulas los sábados.</li></ul></div>
<div class="tarjeta"><h3>Consultoría Libra aporta</h3><ul class="b"><li style="font-size:19px">Programa, instructores y equipo de práctica.</li><li style="font-size:19px">Lugares sin costo para personal de la UTEQ.</li><li style="font-size:19px">Servicios de protección civil y seguridad para la Universidad.</li></ul></div></div>''')
gracias(L, "Personas capacitadas, empresas que cumplen.")
open('sh-laminas.html', 'w').write(f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(L)}</body></html>')
print('SH', len(L))

# ================= COMBINADA =================
L, l = mazo("Consultoría Libra · GERALDMED · Propuesta de colaboración con la UTEQ")
portada(L, "Propuesta de colaboración", "Dos diplomados de educación<br>continua para la UTEQ", "Atención Médica Prehospitalaria · Seguridad, Higiene y Salud Ocupacional")
l("Quiénes somos", "Una consultoría, dos programas", '''<div class="dos"><div class="tarjeta"><h3>Consultoría Libra</h3><p>Consultoría industrial, medicina prehospitalaria y cursos de seguridad e higiene. Firma el convenio y tiene las acreditaciones de protección civil y de la STPS.</p></div>
<div class="tarjeta"><h3>GERALDMED</h3><p>Escuela de atención médica prehospitalaria de Consultoría Libra. Imparte el diplomado de paramédicos.</p></div></div>''')
l("La propuesta", "Dos diplomados que se complementan", f'''<div class="dos"><div class="tarjeta"><h3>Atención Médica Prehospitalaria · Nivel Básico</h3><p>{TAMP_MOD} módulos en 4 cuatrimestres, {TAMP_H} horas de clase, 9 horas por semana en horario matutino, vespertino o sabatino. Para quien atiende emergencias.</p></div>
<div class="tarjeta"><h3>Seguridad, Higiene y Salud Ocupacional</h3><p>{S.SABADOS} sábados de 8 horas en {S.DURACION_MESES} meses, {HT} horas, una norma por sesión. Para quien previene riesgos en el trabajo.</p></div></div>
<p class="g" style="margin-top:22px;font-size:20px">Se cruzan donde más importa: brigadas, primeros auxilios, simulacros, protección civil y primeros auxilios psicológicos.</p>''')
l("Prehospitalaria", "Atención Médica Prehospitalaria en cifras", f'''<div class="cif"><div><b>16</b><span>meses<br>4 cuatrimestres</span></div><div><b>9</b><span>horas<br>por semana</span></div><div><b>{TAMP_MOD}</b><span>módulos</span></div><div><b>3</b><span>modalidades<br>presenciales</span></div></div>
<p class="g" style="margin-top:28px;font-size:20px">Nivel básico con conocimientos de intermedio: ECG, vía aérea con supraglóticos, farmacología, paciente clínico, gineco-obstetricia, neonatología, pediatría, psiquiatría, rescate y comando de incidentes.</p>''')
l("Seguridad e higiene", "Seguridad, Higiene y Salud Ocupacional en cifras", f'''<div class="cif"><div><b>{S.DURACION_MESES}</b><span>meses<br>{S.MESES} módulos</span></div><div><b>{S.SABADOS}</b><span>sábados de 8 h</span></div><div><b>{HT}</b><span>horas presenciales</span></div><div><b>{N_SES}</b><span>constancias DC-3<br>posibles</span></div></div>
<p class="g" style="margin-top:28px;font-size:20px">{S.MESES} módulos de 5 sábados: {" · ".join(n.lower() if i else n for i, (_, n, _) in enumerate(S.MODULOS))}.</p>''')
l("Mercado", "Seguridad e higiene: cómo nos comparamos", mercado_html())
l("Modelo pedagógico", "Diseñado para adultos que trabajan", '<div class="g3">' + "".join(f'<div class="mini"><b>{E(a)}</b><span>{E(b)}</span></div>' for a, b in [("Aprendizaje de adultos", "Cada sesión parte de un caso real del trabajo"), ("Alineación constructiva", "Se evalúa exactamente lo que se enseña"), ("Experiencial", "Caso, práctica, análisis en grupo y aplicación"), ("Carga cognitiva", "Bloques cortos con una idea central"), ("Práctica espaciada", "Lo clave vuelve una y otra vez"), ("Evaluación por niveles", "Sabe, sabe cómo, lo demuestra y lo hace")]) + '</div>')
l("Horarios", "Pensados para quien tiene trabajo y familia", '''<div class="g3"><div class="mini"><b>Prehospitalaria matutina</b><span>Lunes, miércoles y viernes de 9:00 a 12:00, después de dejar a los hijos en la escuela</span></div>
<div class="mini"><b>Prehospitalaria vespertina</b><span>Lunes, miércoles y viernes de 17:00 a 20:00, antes del último camión</span></div>
<div class="mini"><b>Sabatinos</b><span>Prehospitalaria de 8:00 a 18:00 y seguridad e higiene de 8:00 a 17:00, con pausas y comida</span></div></div>
<p class="g" style="margin-top:22px;font-size:20px">Salida puntual, pocas tareas fuera de clase, reposición de sesiones y recesos alineados con el calendario escolar.</p>''')
l("Colaboración", "Ganar-ganar, sin pagos entre las partes", '''<div class="dos"><div class="tarjeta"><h3>La UTEQ aporta</h3><ul class="b"><li style="font-size:19px">Aval de educación continua para los dos diplomados.</li><li style="font-size:19px">Aulas y espacios de práctica en horarios acordados.</li><li style="font-size:19px">Salones para cursos de la STPS.</li></ul></div>
<div class="tarjeta"><h3>Consultoría Libra aporta</h3><ul class="b"><li style="font-size:19px">Programa Interno de Protección Civil, brigadas y dos simulacros al año.</li><li style="font-size:19px">Diagnóstico de cumplimiento en protección civil y STPS.</li><li style="font-size:19px">Atención prehospitalaria en eventos y lugares sin costo para su personal.</li></ul></div></div>''')
l("Beneficios", "Lo que gana la UTEQ", '''<ul class="b"><li>Cumple lo que el municipio exige a un centro educativo de alto riesgo, sin costo.</li><li>Dos programas de educación continua en salud y seguridad, sin poner instructores ni equipo.</li><li>Vinculación con el sector productivo y de emergencias de Querétaro.</li><li>Formación complementaria para sus estudiantes de mantenimiento, procesos y ambiental.</li><li>Una comunidad preparada para emergencias.</li></ul>''')
l("Siguientes pasos", "Cómo arrancamos", '<table class="t">' + "".join(f"<tr><td>{a}</td><td>{E(b)}</td></tr>" for a, b in [("1. Reunión", "Presentación con Vinculación y Educación Continua"), ("2. Carpeta", "Entrega de planes, marco pedagógico y borrador de convenio"), ("3. Revisión", "Revisión académica y jurídica de la UTEQ"), ("4. Firma", "Convenio de colaboración y educación continua"), ("5. Piloto", "Primera generación de cada diplomado y evaluación al cierre")]) + '</table>')
gracias(L, "Formemos juntos a quienes previenen y a quienes atienden.")
open('combo-laminas.html', 'w').write(f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(L)}</body></html>')
print('COMBO', len(L))
