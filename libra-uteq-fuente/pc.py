import html, re
E = html.escape
ESC = "GERALDMED"
FECHA = "Noviembre de 2026"
CSS = re.search(r'CSS = """(.*?)"""', open('armar.py').read(), re.S).group(1)
CSS += """
.aviso { border-left: 3pt solid #1C7ED6; background: #EEF3FA; padding: 5pt 8pt; margin: .2cm 0 .3cm; font-size: 10.5pt; }
.ojo { border-left: 3pt solid #7E1735; background: #FCEFF1; padding: 5pt 8pt; margin: .2cm 0 .3cm; font-size: 10.5pt; }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 12pt; }
.caja { border: 1pt solid #C9D6EA; padding: 6pt 9pt; }
.caja h3 { margin-top: 0; }
"""

OFRECE = [
  ("Programa Interno de Protección Civil (PIPC)", "Diagnóstico, elaboración o actualización del PIPC de la UTEQ, con sus tres subprogramas, planes por tipo de emergencia, planos y anexos, listo para su revisión por la autoridad. Actualización anual."),
  ("Formación y capacitación de brigadas", "Integración de la Unidad Interna de Protección Civil y de las brigadas (primeros auxilios, incendios, evacuación, búsqueda y rescate, comunicación), con capacitación teórico-práctica anual y constancias."),
  ("Cumplimiento normativo", "Diagnóstico de cumplimiento en protección civil y seguridad en el trabajo, matriz de obligaciones por edificio, plan para cerrar brechas y seguimiento trimestral."),
  ("Simulacros", "Diseño, conducción y evaluación de al menos dos simulacros al año, uno de ellos dentro del Simulacro Nacional, con informe de tiempos y mejoras."),
  ("Apoyo médico en eventos", "Cobertura de eventos deportivos, culturales y graduaciones de la UTEQ por alumnos del programa TAMP, siempre supervisados por instructores. Para los alumnos es práctica real; para la UTEQ, atención inmediata."),
  ("Cultura de prevención", "Pláticas para alumnos y personal: qué hacer en un sismo, incendio o emergencia médica, RCP para todos y uso del DEA."),
]

PIDE = [
  ("Instalaciones para el programa TAMP", "Aulas y espacio de práctica en los horarios del plan de estudios (matutino, vespertino y sabatino)."),
  ("Salones para capacitaciones de la STPS", "Uso de salones en días y horarios que no interfieran con las clases de la UTEQ (fines de semana y periodos intercuatrimestrales). GERALDMED se hace cargo de la limpieza, del orden y del seguro de responsabilidad civil."),
  ("Lugares para su personal", "A cambio, el personal de la UTEQ tiene lugares sin costo en los cursos de GERALDMED que le sirvan a la Universidad."),
]

NORMAS = [
  ("Federal", [
    ("Ley General de Protección Civil", "Obliga a los inmuebles públicos y privados con afluencia de personas a contar con un Programa Interno de Protección Civil y una Unidad Interna."),
    ("Reglamento de la Ley General de Protección Civil", "Detalla el contenido del Programa Interno, quién lo elabora y la carta de corresponsabilidad."),
    ("NOM-003-SEGOB-2011", "Señales y avisos para protección civil: colores, formas y símbolos (rutas de evacuación, salidas, puntos de reunión, extintores)."),
    ("NOM-002-STPS-2010", "Prevención y protección contra incendios en centros de trabajo: clasificación del riesgo, extintores, plan de atención a emergencias, brigadas contra incendio, capacitación anual y simulacros."),
    ("NOM-026-STPS-2008", "Colores y señales de seguridad e higiene, e identificación de riesgos por fluidos en tuberías."),
    ("NOM-019-STPS-2011", "Comisiones de seguridad e higiene en el centro de trabajo."),
    ("NOM-030-STPS-2009", "Servicios preventivos de seguridad y salud en el trabajo: diagnóstico y programa anual."),
    ("NOM-005-STPS-1998 y NOM-018-STPS-2015", "Manejo de sustancias químicas peligrosas y comunicación de sus peligros (laboratorios y talleres)."),
    ("NOM-017-STPS-2024", "Equipo de protección personal."),
    ("NOM-004-STPS-1999", "Seguridad en maquinaria y equipo (talleres)."),
    ("NOM-029-STPS-2011 y NOM-001-SEDE-2012", "Mantenimiento y seguridad de las instalaciones eléctricas."),
    ("NOM-154-SCFI-2005", "Servicio de mantenimiento y recarga de extintores."),
    ("NOM-035-STPS-2018", "Factores de riesgo psicosocial en el trabajo."),
    ("NOM-087-SEMARNAT-SSA1-2002", "Residuos peligrosos biológico-infecciosos (enfermería y laboratorios biológicos, si los hay)."),
    ("Ley Federal del Trabajo y Reglamento Federal de Seguridad y Salud en el Trabajo", "Obligación de capacitar al personal y de prevenir riesgos de trabajo; constancias DC-3."),
  ]),
  ("Estatal · Querétaro", [
    ("Ley del Sistema Estatal de Protección Civil, Prevención y Mitigación de Desastres para el Estado de Querétaro", "Obliga a los inmuebles públicos y privados a implementar su Programa Interno de Protección Civil, actualizado cada año por su Unidad Interna."),
    ("Reglamento de la ley estatal", "Registro de consultores y terceros acreditados ante la Coordinación Estatal de Protección Civil."),
  ]),
  ("Municipal", [
    ("Reglamento de Protección Civil para el Municipio de Querétaro", "Pide el Programa Interno con carta de corresponsabilidad de un tercero acreditado ante la Coordinación Estatal, y al menos un simulacro al año en inmuebles con concentración de personas como las escuelas."),
  ]),
]

PIPC = [
  ("1. Datos generales", ["Datos del inmueble, ubicación, giro y horarios", "Población: personal, alumnos, visitantes y personas con discapacidad, por edificio y turno", "Descripción de edificios, laboratorios, talleres, cafeterías, subestaciones y tanques de gas"]),
  ("2. Subprograma de prevención", [
    "Unidad Interna de Protección Civil: acta constitutiva, organigrama y funciones",
    "Calendario anual de actividades",
    "Directorio de integrantes y de servicios de emergencia; inventario de recursos",
    "Análisis de riesgos internos (por edificio, laboratorio y taller) y externos (fallas, inundación, vialidades, gasolineras, industrias cercanas)",
    "Señalización conforme a la NOM-003-SEGOB-2011 y a la NOM-026-STPS-2008",
    "Programa de mantenimiento preventivo y correctivo (eléctrico, gas, estructura, extintores, alarmas)",
    "Normas de seguridad para el personal, alumnos y visitantes",
    "Equipo de seguridad: extintores, detectores, alarma, botiquines y DEA",
    "Equipo de identificación de brigadistas (chalecos, gafetes)",
    "Programa anual de capacitación",
    "Difusión y concientización para la comunidad",
    "Programa de ejercicios y simulacros"]),
  ("3. Subprograma de auxilio", [
    "Sistema de alertamiento y cadena de llamadas",
    "Planes por tipo de emergencia: sismo, incendio, fuga de gas, derrame químico en laboratorio, inundación, emergencia médica, amenaza de bomba y persona armada",
    "Evacuación, repliegue y puntos de reunión; evacuación de personas con discapacidad",
    "Coordinación con 911, bomberos, Protección Civil y hospitales",
    "Evaluación inicial de daños"]),
  ("4. Subprograma de recuperación", ["Revisión de daños y regreso seguro a las instalaciones", "Apoyo psicológico (primeros auxilios psicológicos)", "Informe del evento y mejoras al programa"]),
  ("5. Plan de continuidad de operaciones", ["Funciones críticas de la Universidad", "Sedes alternas y respaldo de información", "Cómo seguir dando clases tras una emergencia"]),
  ("6. Anexos", ["Planos de rutas de evacuación, equipos y zonas de riesgo", "Constancias de capacitación de brigadistas", "Bitácoras de mantenimiento y de simulacros", "Carta de corresponsabilidad del tercero acreditado"]),
]

BRIGADAS = [
  ("Formación básica de brigadista (todas)", 8, "Qué es la protección civil, el Programa Interno, fenómenos perturbadores, funciones y coordinación."),
  ("Primeros auxilios", 16, "Valoración, hemorragias, fracturas, quemaduras, obstrucción de vía aérea, RCP y DEA."),
  ("Prevención y combate de incendios", 8, "Teoría del fuego, clases de fuego, extintores y práctica con fuego controlado (NOM-002-STPS-2010)."),
  ("Evacuación de inmuebles", 8, "Rutas, conteo, repliegue, puntos de reunión y personas con discapacidad."),
  ("Búsqueda y rescate", 8, "Búsqueda en inmuebles, arrastres y traslados improvisados."),
  ("Comunicación", 4, "Alertamiento, radio, cadena de llamadas y reporte a servicios de emergencia."),
  ("Coordinadores y jefes de piso", 8, "Sistema de Comando de Incidentes básico y toma de decisiones."),
]

CALENDARIO = [
  ("Mes 1", "Firma del convenio; recorrido de diagnóstico; integración de la Unidad Interna"),
  ("Meses 1–2", "Análisis de riesgos por edificio; diagnóstico de cumplimiento normativo"),
  ("Meses 2–3", "Elaboración o actualización del Programa Interno; planos y señalización"),
  ("Meses 3–4", "Formación y capacitación de brigadas; entrega del Programa Interno para su revisión"),
  ("Mes 4", "Primer simulacro con evaluación"),
  ("Meses 5–12", "Seguimiento trimestral, pláticas a la comunidad, cobertura de eventos"),
  ("Septiembre", "Simulacro Nacional"),
  ("Mes 12", "Informe anual y actualización del Programa Interno"),
]

REQUISITOS = [
  ("Registro como tercero acreditado ante la Coordinación Estatal de Protección Civil de Querétaro", "Lo exige la carta de corresponsabilidad del Programa Interno. Mientras sale, se puede firmar en alianza con un consultor ya acreditado."),
  ("Registro como agente capacitador externo ante la STPS (formato DC-5)", "Necesario para que las constancias DC-3 de los cursos tengan validez."),
  ("Seguro de responsabilidad civil", "Para las capacitaciones, los simulacros y el uso de las instalaciones."),
  ("Instructores con constancias vigentes", "Primeros auxilios, combate de incendios y rescate."),
]

def portada(titulo, subt):
    return f"""<section class="portada">
<img src="geraldmed.jpg" alt="GERALDMED" style="width:5.2cm;height:5.2cm;margin-top:0">
<div class="u">PARA LA UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO</div>
<div class="esc">Propuesta de colaboración</div>
<div class="tit"><div class="k">{ESC} · Escuela de Atención Médica Prehospitalaria</div>
<h1>{E(titulo)}</h1><div class="n">{E(subt)}</div></div>
<div class="datos">
<b>Institución que propone</b><span>{ESC}</span>
<b>Dirigido a</b><span>Dirección de la Universidad Tecnológica de Querétaro</span>
<b>Asunto</b><span>Protección civil, brigadas y cumplimiento normativo a cambio del uso de instalaciones</span>
<b>Lugar y fecha</b><span>Santiago de Querétaro, Qro. · {FECHA}</span>
</div></section>"""

def propuesta():
    c = [portada("Programa de protección civil para la UTEQ", "Programa Interno, brigadas y cumplimiento normativo")]
    c.append("<h2>La propuesta en una página</h2><p>Para que la UTEQ preste sus instalaciones al programa de Técnico en Atención Médica Prehospitalaria y a las capacitaciones de GERALDMED, ofrecemos hacernos cargo de lo que la ley le pide a la Universidad en protección civil: su Programa Interno, sus brigadas, sus simulacros y el cumplimiento de las normas. Así la colaboración se paga en servicio y no en dinero, y la Universidad gana seguridad y cumplimiento.</p>")
    c.append("<div class='dos'><div class='caja'><h3>GERALDMED ofrece</h3><ul>" + "".join(f"<li><b>{E(a)}</b></li>" for a, _ in OFRECE) + "</ul></div><div class='caja'><h3>GERALDMED pide</h3><ul>" + "".join(f"<li><b>{E(a)}</b></li>" for a, _ in PIDE) + "</ul></div></div>")
    c.append("<h3>Lo que gana la UTEQ</h3><ul><li>Cumplir con la Ley General de Protección Civil, la ley estatal, el reglamento municipal y las normas de la STPS.</li><li>Personal capacitado y con constancia, que además cuenta para sus obligaciones de capacitación laboral.</li><li>Una comunidad que sabe qué hacer en un sismo, un incendio o una emergencia médica.</li><li>Atención médica en sus eventos y vinculación con un programa de formación técnica en salud.</li></ul>")
    c.append("<h2 class='cuatri'>Lo que ofrece GERALDMED</h2>" + "".join(f"<h3>{E(a)}</h3><p>{E(b)}</p>" for a, b in OFRECE))
    c.append("<h2>Lo que pide GERALDMED</h2>" + "".join(f"<h3>{E(a)}</h3><p>{E(b)}</p>" for a, b in PIDE))
    c.append("<div class='aviso'><b>Reglas de uso de los salones:</b> calendario acordado con anticipación, prioridad siempre para las actividades de la UTEQ, entrega del salón limpio y en orden, registro de asistentes y responsable de GERALDMED presente en cada curso.</div>")
    f = ["<h2 class='cuatri'>Normativa que aplica a la UTEQ</h2><p>La UTEQ es un inmueble con alta concentración de personas y un centro de trabajo, así que le aplican tanto las leyes de protección civil como las normas de seguridad de la STPS.</p>"]
    for nivel, filas in NORMAS:
        f.append(f"<h3>{E(nivel)}</h3><table><tr><th style='width:38%'>Norma</th><th>Qué pide</th></tr>" + "".join(f"<tr><td><b>{E(a)}</b></td><td>{E(b)}</td></tr>" for a, b in filas) + "</table>")
    f.append("<p class='pie'>Antes de firmar se verifica en el Diario Oficial de la Federación y en La Sombra de Arteaga la última reforma de cada ordenamiento.</p>")
    c.append("".join(f))
    c.append("<h2 class='cuatri'>Qué lleva el Programa Interno de Protección Civil</h2><p>Es el documento de planeación y operación del inmueble. Se elabora a partir de un recorrido por cada edificio y se actualiza cada año.</p>" + "".join(f"<div class='mod'><div class='cab'><b>{E(t)}</b><span></span></div><div class='cuerpo'><ul>" + "".join(f"<li>{E(x)}</li>" for x in xs) + "</ul></div></div>" for t, xs in PIPC))
    c.append("<h2 class='cuatri'>Formación de brigadas</h2><p>Cada brigada se integra con personal voluntario de cada edificio y turno. La capacitación es teórico-práctica, se repite cada año y cada participante recibe su constancia.</p><table><tr><th>Curso</th><th class='n'>Horas</th><th>Contenido</th></tr>" + "".join(f"<tr><td><b>{E(a)}</b></td><td class='n'>{h}</td><td>{E(b)}</td></tr>" for a, h, b in BRIGADAS) + f"<tr class='tot'><td>Total por brigadista multifuncional</td><td class='n'>{sum(h for _, h, _ in BRIGADAS)}</td><td></td></tr></table>")
    c.append("<h2>Calendario del primer año</h2><table><tr><th style='width:22%'>Cuándo</th><th>Qué</th></tr>" + "".join(f"<tr><td><b>{E(a)}</b></td><td>{E(b)}</td></tr>" for a, b in CALENDARIO) + "</table>")
    c.append("<h2>Cómo se mide</h2><ul><li>Programa Interno entregado y actualizado cada año.</li><li>Brigadas integradas en cada edificio y turno, con su constancia vigente.</li><li>Tiempo de evacuación en cada simulacro, comparado contra el anterior.</li><li>Porcentaje de obligaciones de la matriz normativa cumplidas, revisado cada trimestre.</li><li>Eventos de la UTEQ con cobertura médica.</li></ul>")
    c.append("<h2>Lo que GERALDMED tramita antes de arrancar</h2><table><tr><th style='width:42%'>Requisito</th><th>Para qué</th></tr>" + "".join(f"<tr><td><b>{E(a)}</b></td><td>{E(b)}</td></tr>" for a, b in REQUISITOS) + "</table>")
    c.append("<h2>Siguiente paso</h2><p>Un recorrido por las instalaciones con el área responsable de protección civil de la UTEQ para conocer lo que ya existe (Programa Interno, brigadas, equipo) y ajustar esta propuesta a lo que de verdad hace falta. Con eso se firma un convenio de colaboración con los compromisos de ambas partes.</p>")
    return f"<!doctype html><html lang='es'><head><meta charset='utf-8'><title>Propuesta de protección civil · GERALDMED</title><style>{CSS}</style></head><body>{''.join(c)}</body></html>"

open('pc.html', 'w').write(propuesta())

# ---------- láminas ----------
LCSS = re.search(r'CSS = """(.*?)"""', open('laminas.py').read(), re.S).group(1)
def l(cuerpo, n):
    return f'<section class="l">{cuerpo}<div class="pie"><span>GERALDMED · Propuesta de colaboración con la UTEQ</span><span>{n}</span></div></section>'
L = [f'''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:210px;height:210px">
<div style="font-size:20px;font-weight:700;color:#1F2A5C;letter-spacing:.04em;margin-top:2px">PARA LA UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO</div>
<div class="k" style="margin-top:46px">GERALDMED · Propuesta de colaboración</div>
<h1 style="font-size:54px;margin-top:14px">Programa de protección civil<br>para la UTEQ</h1>
<p class="g" style="margin-top:20px">Programa Interno, brigadas y cumplimiento normativo</p>
<p style="margin-top:44px;font-size:18px;color:#6b7280">Santiago de Querétaro, Qro. · {FECHA}</p></section>''']
L.append(l('''<div class="k">La propuesta</div><h2>Servicio a cambio de instalaciones</h2>
<p class="g">GERALDMED se hace cargo de lo que la ley le pide a la UTEQ en protección civil. A cambio, la Universidad presta sus instalaciones al programa TAMP y salones para las capacitaciones de la STPS.</p>
<div class="dos" style="margin-top:28px"><div class="tarjeta"><h3>Ofrecemos</h3><p>Programa Interno, brigadas, simulacros, cumplimiento normativo, apoyo médico en eventos y cultura de prevención.</p></div>
<div class="tarjeta"><h3>Pedimos</h3><p>Aulas para el programa TAMP y salones para cursos STPS en horarios que no interfieran con la UTEQ.</p></div></div>''', 2))
grid = "".join(f'<div class="tarjeta"><h3 style="font-size:21px">{E(a)}</h3><p style="font-size:16px">{E(b)}</p></div>' for a, b in OFRECE)
L.append(l(f'<div class="k">Lo que ofrecemos</div><h2 style="margin-bottom:16px">Seis servicios para la UTEQ</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">{grid}</div>', 3))
L.append(l('''<div class="k">El marco legal</div><h2>La normativa que aplica</h2><div class="dos"><ul class="b">
<li><b>Ley General de Protección Civil</b> y su reglamento</li><li><b>Ley estatal</b> de protección civil de Querétaro</li><li><b>Reglamento municipal</b> de Querétaro: programa interno con carta de corresponsabilidad y simulacro anual</li><li><b>NOM-003-SEGOB-2011</b>: señalización</li></ul>
<ul class="b"><li><b>NOM-002-STPS-2010</b>: incendios, brigadas y simulacros</li><li><b>NOM-026, 019 y 030-STPS</b>: señales, comisión y servicios preventivos</li><li><b>NOM-005 y 018-STPS</b>: laboratorios y sustancias químicas</li><li><b>NOM-035-STPS-2018</b>: riesgo psicosocial</li></ul></div>''', 4))
pipc = "".join(f'<div class="tarjeta"><h3 style="font-size:20px">{E(t)}</h3><p style="font-size:15px">{E(" · ".join(xs[:3]))}</p></div>' for t, xs in PIPC)
L.append(l(f'<div class="k">Programa Interno de Protección Civil</div><h2 style="margin-bottom:16px">Qué lleva</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">{pipc}</div>', 5))
bri = "".join(f'<tr><td style="font-weight:700;color:#1F2A5C">{E(a)}</td><td style="text-align:right;color:#1C7ED6;font-weight:700">{h} h</td></tr>' for a, h, _ in BRIGADAS)
L.append(l(f'<div class="k">Brigadas</div><h2>Capacitación teórico-práctica anual</h2><div class="dos"><table style="font-size:20px">{bri}</table><div class="tarjeta" style="align-self:start"><h3>Con constancia</h3><p>Cada brigadista recibe su constancia DC-3. Las brigadas se integran por edificio y turno con personal voluntario y se reentrenan cada año.</p></div></div>', 6))
cal = "".join(f'<tr><td style="font-weight:700;color:#1C7ED6;width:170px">{E(a)}</td><td>{E(b)}</td></tr>' for a, b in CALENDARIO)
L.append(l(f'<div class="k">Calendario</div><h2>El primer año</h2><table style="font-size:19px">{cal}</table>', 7))
L.append(l('''<div class="k">Lo que gana la UTEQ</div><h2>Seguridad y cumplimiento sin costo</h2><ul class="b">
<li>Cumple con la ley federal, estatal y municipal y con las normas de la STPS.</li>
<li>Personal capacitado con constancia, que también cuenta para sus obligaciones de capacitación laboral.</li>
<li>Comunidad preparada para sismo, incendio o emergencia médica.</li>
<li>Atención médica en sus eventos por alumnos TAMP supervisados.</li>
<li>Lugares sin costo para su personal en los cursos de GERALDMED.</li></ul>''', 8))
L.append(l('''<div class="k">Siguiente paso</div><h2>Recorrido y convenio</h2>
<p class="g">Un recorrido con el área de protección civil de la UTEQ para conocer lo que ya existe y ajustar esta propuesta. Con eso se firma un convenio de colaboración con los compromisos de ambas partes.</p>''', 9))
L.append('''<section class="l oscura" style="display:flex;flex-direction:column;justify-content:center;padding-left:110px">
<div class="k" style="color:#8EC3FF">GERALDMED</div><h1 style="font-size:64px;margin-top:14px">Gracias</h1>
<p class="g" style="color:#DCE6F5;margin-top:18px">Una universidad preparada cuida a toda su comunidad.</p></section>''')
open('pc-laminas.html', 'w').write(f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{LCSS}</style></head><body>{"".join(L)}</body></html>')
print(len(L))
