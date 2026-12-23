import html, re
E = html.escape
FECHA = "Noviembre de 2026"
CSS = re.search(r'CSS = """(.*?)"""', open('armar.py').read(), re.S).group(1)
CSS += """
.aviso { border-left: 3pt solid #1C7ED6; background: #EEF3FA; padding: 5pt 8pt; margin: .2cm 0 .3cm; font-size: 10.5pt; page-break-inside: avoid; }
.ojo { border-left: 3pt solid #7E1735; background: #FCEFF1; padding: 5pt 8pt; margin: .2cm 0 .3cm; font-size: 10.5pt; page-break-inside: avoid; }
.ficha { border: 1pt solid #C9D6EA; margin: .25cm 0 .35cm; }
.ficha .cab { break-after: avoid; }
.ficha .fila { break-inside: avoid; }
.ficha .cab { background: #1F2A5C; color: #fff; padding: 5pt 8pt; }
.ficha .cab b { font-size: 11.5pt; }
.ficha .cab span { display: block; font-size: 9.5pt; color: #C9D6EA; margin-top: 1pt; }
.ficha .cuerpo { padding: 6pt 9pt 7pt; }
.ficha .fila { display: grid; grid-template-columns: 3.2cm 1fr; gap: 6pt; margin: 2pt 0; }
.ficha .fila > b { color: #1F2A5C; font-size: 10pt; }
.ficha ul { margin: 0; }
.chk td:first-child { width: .6cm; text-align: center; color: #1C7ED6; font-weight: 700; }
.indice li { margin: 2pt 0; }
table { page-break-inside: auto; }
tr { break-inside: avoid; }
th { break-after: avoid; }
td.art { white-space: nowrap; color: #1F2A5C; font-weight: 700; width: 2.2cm; }
"""

def ficha(nom, titulo, aplica, que, obligaciones, evidencia, periodo):
    return f"""<div class="ficha"><div class="cab"><b>{E(nom)}</b><span>{E(titulo)}</span></div><div class="cuerpo">
<div class="fila"><b>Qué regula</b><div>{E(que)}</div></div>
<div class="fila"><b>Dónde aplica en la UTEQ</b><div>{E(aplica)}</div></div>
<div class="fila"><b>Qué hay que hacer</b><div><ul>{"".join(f"<li>{E(o)}</li>" for o in obligaciones)}</ul></div></div>
<div class="fila"><b>Evidencia</b><div>{E(evidencia)}</div></div>
<div class="fila"><b>Periodicidad</b><div>{E(periodo)}</div></div>
</div></div>"""

def tabla(cols, filas, cls=""):
    return f"<table class='{cls}'><tr>" + "".join(f"<th>{E(c)}</th>" for c in cols) + "</tr>" + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in f) + "</tr>" for f in filas) + "</table>"

C = []
# Portada
C.append(f"""<section class="portada">
<img src="geraldmed.jpg" alt="GERALDMED" style="width:5.2cm;height:5.2cm;margin-top:0">
<div class="u">PARA LA UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO</div>
<div class="esc">Documento técnico para el comité competente</div>
<div class="tit"><div class="k">Protección civil · Seguridad y salud en el trabajo</div>
<h1>Obligaciones normativas aplicables a la Universidad</h1><div class="n">Desglose de la normativa federal, estatal y municipal, y de las Normas Oficiales Mexicanas de la STPS</div></div>
<div class="datos">
<b>Dirigido a</b><span>Unidad Interna de Protección Civil y Comisión de Seguridad e Higiene de la UTEQ</span>
<b>Elaboró</b><span>GERALDMED</span>
<b>Ámbito</b><span>Instituciones de educación superior ubicadas en el municipio de Querétaro, Qro.</span>
<b>Lugar y fecha</b><span>Santiago de Querétaro, Qro. · {FECHA}</span>
</div></section>""")

# Contenido
C.append("""<h2>Contenido</h2><ol class="indice">
<li>Resumen ejecutivo</li><li>Cómo leer este documento</li><li>Marco normativo aplicable</li>
<li>Protección civil: Ley General de Protección Civil</li><li>Protección civil: ley estatal de Querétaro</li><li>Protección civil: reglamento del municipio de Querétaro</li>
<li>Señalización de protección civil: NOM-003-SEGOB-2011</li>
<li>Seguridad y salud en el trabajo: normas de la STPS que aplican a toda la Universidad</li>
<li>Seguridad y salud en el trabajo: normas de la STPS por área (laboratorios, talleres, mantenimiento)</li>
<li>Capacitación del personal</li><li>Calendario de cumplimiento</li><li>Expediente documental</li><li>Sanciones</li><li>Consideraciones y siguientes pasos</li><li>Fuentes</li></ol>""")

# 1 Resumen
C.append("""<h2 class='cuatri'>1. Resumen ejecutivo</h2>
<p>La UTEQ es, al mismo tiempo, un <b>inmueble con alta concentración de personas</b> y un <b>centro de trabajo</b>. Por eso le aplican dos grupos de normas: las de <b>protección civil</b> (federal, estatal y municipal) y las de <b>seguridad y salud en el trabajo</b> (Normas Oficiales Mexicanas de la Secretaría del Trabajo y Previsión Social, STPS).</p>
<div class="ojo"><b>Hallazgo principal.</b> El Reglamento de Protección Civil para el Municipio de Querétaro clasifica a los <b>centros educativos como establecimientos de alto riesgo</b> (artículo 48, fracción I, inciso m). Ésa es la categoría con más requisitos. La UTEQ también cae en alto riesgo por superficie (más de 3,000 m²) y por ocupación (más de 250 personas).</div>
<h3>Lo que la Universidad debe tener, en síntesis</h3>
<ul>
<li><b>Programa Interno de Protección Civil</b> por escrito, actualizado cada año, con carta de corresponsabilidad de un consultor con registro vigente ante la Coordinación Estatal de Protección Civil, aprobado y registrado por la Coordinación Municipal.</li>
<li><b>Unidad Interna de Protección Civil</b> constituida, con brigadas de primeros auxilios, combate de incendios, evacuación, y búsqueda y rescate.</li>
<li><b>Capacitación</b> de al menos 8 horas por tema (primeros auxilios, combate de incendios y evacuación), con constancias de instructores registrados ante la Coordinación Estatal y vigencia de un año.</li>
<li><b>Dos simulacros de evacuación total al año</b>, con bitácora y fotografías.</li>
<li><b>Visto bueno</b> municipal de protección civil, renovado en los primeros cinco meses de cada año.</li>
<li><b>Dictámenes</b> estructural, eléctrico y, en su caso, de gas, emitidos por unidad de inspección o perito.</li>
<li><b>Póliza de seguro de responsabilidad civil</b>.</li>
<li><b>Desfibrilador externo automático (DEA)</b> y personal capacitado para usarlo, por tener aforo mayor a 500 personas.</li>
<li>Extintores vigentes, detección de humo, señalización, botiquín, lámparas de emergencia y planos de evacuación.</li>
<li>Cumplimiento de las <b>Normas Oficiales Mexicanas de la STPS</b>: incendios (NOM-002), edificios (NOM-001), comisión de seguridad (NOM-019), servicios preventivos (NOM-030), riesgo psicosocial (NOM-035) y las que correspondan a laboratorios y talleres.</li>
</ul>
<p>El incumplimiento puede sancionarse con multas, clausura o suspensión de actividades por parte de las autoridades de protección civil (sección 13).</p>""")

# 2 Cómo leer
C.append("<h2>2. Cómo leer este documento</h2><p>Cada norma se presenta en una ficha con cinco renglones: qué regula, dónde aplica en la Universidad, qué hay que hacer, qué evidencia lo demuestra y cada cuánto. Los términos técnicos más usados son:</p>" + tabla(["Término", "Significado"], [
 ("<b>PIPC</b>", "Programa Interno de Protección Civil: el documento que dice cómo se previenen y atienden las emergencias en el inmueble."),
 ("<b>UIPC</b>", "Unidad Interna de Protección Civil: el grupo de la propia Universidad responsable de elaborar, operar y vigilar el PIPC."),
 ("<b>Brigada</b>", "Grupo de personal voluntario capacitado en una función de emergencia (primeros auxilios, incendios, evacuación, búsqueda y rescate, comunicación)."),
 ("<b>Tercero acreditado</b>", "Persona o empresa registrada ante la Coordinación Estatal de Protección Civil para asesorar, capacitar o elaborar programas internos y firmar la carta de corresponsabilidad."),
 ("<b>Carta de corresponsabilidad</b>", "Documento en el que el consultor registrado avala técnicamente el PIPC."),
 ("<b>NOM</b>", "Norma Oficial Mexicana: regla técnica obligatoria emitida por una dependencia federal."),
 ("<b>Unidad de inspección</b>", "Organismo acreditado que revisa instalaciones y emite dictámenes (antes llamado unidad de verificación)."),
 ("<b>DC-3</b>", "Constancia oficial de competencias o habilidades laborales que se entrega al trabajador que aprueba un curso."),
 ("<b>Visto bueno</b>", "Documento municipal que valida las medidas mínimas de seguridad de un establecimiento."),
]))

# 3 Marco
C.append("<h2 class='cuatri'>3. Marco normativo aplicable</h2><p>Las normas se aplican en cascada: la ley general fija la base, la ley estatal y el reglamento municipal la detallan, y las Normas Oficiales Mexicanas dan las especificaciones técnicas.</p>" + tabla(["Nivel", "Ordenamiento", "Publicación y última reforma consultada", "Autoridad"], [
 ("Federal", "<b>Ley General de Protección Civil</b>", "DOF 6 de junio de 2012 · última reforma DOF 21 de diciembre de 2023", "Coordinación Nacional de Protección Civil"),
 ("Federal", "<b>Reglamento de la Ley General de Protección Civil</b>", "DOF 13 de mayo de 2014", "Coordinación Nacional de Protección Civil"),
 ("Federal", "<b>NOM-003-SEGOB-2011</b> Señales y avisos para protección civil", "Vigente", "Secretaría de Gobernación"),
 ("Federal", "<b>Ley Federal del Trabajo</b> y <b>Reglamento Federal de Seguridad y Salud en el Trabajo</b>", "Vigentes", "STPS"),
 ("Federal", "<b>Normas Oficiales Mexicanas de la STPS</b> (secciones 8 y 9)", "Vigentes", "STPS"),
 ("Estatal", "<b>Ley del Sistema Estatal de Protección Civil, Prevención y Mitigación de Desastres para el Estado de Querétaro</b>", "La Sombra de Arteaga 18 de septiembre de 2015 · última reforma 22 de octubre de 2021", "Coordinación Estatal de Protección Civil"),
 ("Municipal", "<b>Reglamento de Protección Civil para el Municipio de Querétaro</b>", "Reformas en Gaceta Municipal hasta el 17 de septiembre de 2024", "Coordinación Municipal de Protección Civil"),
]) + "<div class='aviso'><b>Sobre la vigencia.</b> Las fechas son las que aparecen en los textos consultados en noviembre de 2026. Antes de cualquier trámite conviene confirmar en el Diario Oficial de la Federación, La Sombra de Arteaga y la Gaceta Municipal que no haya reformas posteriores.</div>")

# 4 LGPC
C.append("<h2>4. Ley General de Protección Civil</h2><p>Es la base nacional. Define qué es el Programa Interno y quién lo hace, y remite a las leyes locales para el detalle.</p>" + tabla(["Artículo", "Qué establece", "Qué significa para la UTEQ"], [
 ("<span class='art'>Art. 2, fr. XLI</span>", "Define el Programa Interno como instrumento de planeación y operación que se integra por el plan operativo de la Unidad Interna, el plan de continuidad de operaciones y el plan de contingencias.", "El PIPC no es un folleto: son tres planes con procedimientos concretos."),
 ("<span class='art'>Art. 2, fr. VI</span>", "Define la brigada: grupo capacitado en primeros auxilios, combate de conatos de incendio, evacuación, búsqueda y rescate, designado por la Unidad Interna.", "Las brigadas se integran con personal de la propia Universidad."),
 ("<span class='art'>Art. 11</span>", "Quien elabore programas internos, capacite o asesore debe tener registro ante la autoridad de protección civil; ese registro permite emitir la carta de corresponsabilidad.", "El PIPC lo debe avalar un consultor registrado."),
 ("<span class='art'>Art. 39</span>", "El Programa Interno se lleva a cabo en cada inmueble; cada instancia debe crear una Unidad Interna que lo elabore, actualice, opere y vigile.", "Si la UTEQ tiene varios edificios o sedes, el programa cubre cada uno."),
 ("<span class='art'>Art. 40</span>", "Los inmuebles de los sectores público, privado y social deben contar con Programa Interno, elaborado por su Unidad Interna, que puede asesorarse con un tercero registrado.", "Obligación directa para la Universidad como institución pública."),
 ("<span class='art'>Art. 77</span>", "Antes de eventos públicos y en espacios de concentración masiva se elaboran programas específicos de protección civil para aprobación de la autoridad.", "Graduaciones, ferias y eventos deportivos grandes necesitan su propio programa."),
 ("<span class='art'>Arts. 78 y 80</span>", "Los inmuebles con afluencia masiva deben tener Unidad Interna y Programa Interno, integrados con su propio personal.", "Refuerza la obligación por la población estudiantil."),
]))

# 5 Ley estatal
C.append("<h2 class='cuatri'>5. Ley estatal de protección civil de Querétaro</h2><p>Es la norma que más detalla el contenido del Programa Interno. Aplica expresamente a las entidades paraestatales y organismos públicos estatales.</p>" + tabla(["Artículo", "Qué establece"], [
 ("<span class='art'>Art. 35</span>", "Toda dependencia, entidad paraestatal y organismo público estatal debe conformar y mantener en operación una Unidad Interna de Protección Civil en los inmuebles que ocupe."),
 ("<span class='art'>Art. 36</span>", "La Unidad Interna se constituye en conjunto con la Coordinación Estatal y la Coordinación Municipal de Protección Civil."),
 ("<span class='art'>Art. 37</span>", "La Unidad Interna elabora y actualiza cada año el Programa Interno, por escrito y firmado por personal competente, facultado y capacitado."),
 ("<span class='art'>Art. 38</span>", "El Programa Interno se remite a la Coordinación Municipal para su revisión, aprobación y registro."),
 ("<span class='art'>Art. 39</span>", "El cumplimiento y registro del Programa Interno es responsabilidad del titular de la entidad pública."),
 ("<span class='art'>Art. 41</span>", "Contenido mínimo del Programa Interno y carta de corresponsabilidad de consultor con registro vigente ante la Coordinación Estatal (desglose abajo)."),
 ("<span class='art'>Art. 42</span>", "La Coordinación Estatal puede pedir copia del Programa Interno en cualquier momento."),
 ("<span class='art'>Art. 43</span>", "Los responsables deben capacitar a su personal y dotarlo del equipo necesario en protección civil."),
 ("<span class='art'>Art. 44</span>", "Las unidades internas de las dependencias públicas deben gestionar cada año la capacitación en protección civil de sus servidores públicos."),
 ("<span class='art'>Art. 84</span>", "Para concentraciones masivas, la autoridad exige, entre otros, unidades y personal de atención prehospitalaria y de bomberos con registro estatal, un programa específico y póliza de seguro."),
 ("<span class='art'>Art. 143</span>", "Infracciones, entre ellas: carecer de Programa Interno, tenerlo incompleto o vencido, no capacitar, no tener análisis de riesgos, no acreditar dos simulacros al año, señalización insuficiente y equipo de seguridad en mal estado u obstruido."),
]))
C.append("<h3>Desglose del contenido mínimo del Programa Interno (artículo 41)</h3>")
C.append(tabla(["", "Componente", "Qué debe incluir"], [(("☐"), f"<b>{E(a)}</b>", E(b)) for a, b in [
 ("Organización", "Acta constitutiva de la Unidad Interna y de las brigadas, con firmas y funciones de directivos y trabajadores."),
 ("Calendario de actividades", "Programación anual de todas las actividades del programa y los documentos que acreditan su cumplimiento."),
 ("Directorios e inventarios", "Directorio de la Unidad Interna y de los servicios de emergencia más cercanos; inventario del equipo de detección, alertamiento y atención de emergencias, con croquis y fotografías."),
 ("Identificación y evaluación de riesgos", "Riesgos internos (estructura, electricidad, gas, agua), externos (colindancias) y por fenómeno: geológico, hidrometeorológico, químico-tecnológico, sanitario-ecológico y socio-organizativo."),
 ("Señalización", "Conforme a la NOM-003-SEGOB-2011: rutas de evacuación, salidas, extintores, hidrantes, escaleras, alarmas y puntos de reunión externos fijo y alternativo."),
 ("Mantenimiento preventivo y correctivo", "Calendario de revisión y reparación de instalaciones de luz, agua y gas y del equipo de seguridad (extintores, hidrantes, cisterna, alertamiento, detectores, señalética, equipo de brigadistas)."),
 ("Medidas y equipos de seguridad", "Normas de seguridad obligatorias para personal y visitantes: registro de entradas, credencial, no fumar, no obstruir extintores ni salidas."),
 ("Equipo y dispositivos de seguridad", "Alertamiento, detectores de humo o calor, extintores, hidrantes, puertas con barra antipánico, escaleras de emergencia; con croquis y fotografías."),
 ("Identificación de brigadistas", "Equipo de protección y distintivos (chaleco, casco, gorra, silbato), con constancia de entrega."),
 ("Capacitación", "Cursos de mínimo 8 horas cada uno para la Unidad Interna y brigadas: primeros auxilios, contra incendio, simulacros y evacuación, búsqueda y rescate; constancias de instructores con registro estatal vigente, lista de asistencia y fotografías."),
 ("Difusión y concientización", "Impresos y materiales con las medidas de seguridad y de respuesta del inmueble."),
 ("Ejercicios y simulacros", "Mínimo dos simulacros de evacuación total al año, con hipótesis de emergencia, punto de reunión externo, plan por escrito, fotografías y aviso previo a la autoridad."),
 ("Subprograma de auxilio", "Procedimientos de emergencia antes, durante y después por tipo de riesgo: sismo, incendio, inundación, fuga de gas, toma de instalaciones y llamadas amenazantes."),
 ("Subprograma de recuperación", "Pasos posteriores a la emergencia, evaluación de daños y vuelta a la normalidad."),
 ("Plan de contingencias", "Protocolos para riesgos de actividades particulares, evaluación de riesgos por puesto de trabajo, medidas de autoprotección y difusión a empleados y contratistas."),
 ("Plan de continuidad de operaciones", "Funciones críticas, recursos humanos, materiales y financieros, dependencias, metas y tiempos de recuperación, sedes alternas y activación del plan."),
]], "chk"))

# 6 Municipal
C.append("<h2 class='cuatri'>6. Reglamento de Protección Civil para el Municipio de Querétaro</h2>" + tabla(["Artículo", "Qué establece"], [
 ("<span class='art'>Arts. 43 a 47</span>", "Todo establecimiento tramita el visto bueno de protección civil. Vigencia anual; se renueva en los primeros cinco meses de cada año y se revoca si la revisión física no coincide con lo presentado. Aun con visto bueno debe cumplirse con las NOM aplicables."),
 ("<span class='art'>Art. 48</span>", "Clasifica los establecimientos en alto, mediano y bajo riesgo. Es de alto riesgo, entre otros, el que: supere 3,000 m²; sea ocupado por más de 250 personas; tenga subestación o transformador; maneje sustancias químicas corrosivas, irritantes o tóxicas en más de 100 kg; maneje materiales biológico-infecciosos; o se trate de <b>centros educativos</b>."),
 ("<span class='art'>Art. 49</span>", "Requisitos para el visto bueno según el riesgo (desglose abajo)."),
 ("<span class='art'>Art. 49 bis</span>", "Si hay alberca o actividades acuáticas: constancias de guardavidas o rescate acuático, reglamento de alberca, gancho de rescate, dona y chaleco salvavidas, escalera con barandal y señalamiento de profundidad."),
 ("<span class='art'>Art. 49 ter</span>", "Si hay áreas o servicios para niños (por ejemplo, guardería o estancia para hijos del personal): constancia de primeros auxilios pediátricos al 50 % del personal por turno."),
 ("<span class='art'>Art. 53</span>", "Los establecimientos de alto riesgo deben tener Programa Interno que cumpla el art. 41 de la ley estatal, actualizado cada año, con carta de corresponsabilidad, lineamientos de capacitación para personal nuevo y de mayor antigüedad, aprobado y registrado por la Coordinación Municipal."),
 ("<span class='art'>Art. 54</span>", "El Programa Interno se entrega en formato digital, firmado por consultor con registro estatal vigente."),
 ("<span class='art'>Arts. 58 a 60</span>", "Los inmuebles que alberguen escuelas deben practicar simulacros por lo menos una vez al año, con planeación previa. (La ley estatal y el contenido del Programa Interno piden dos.)"),
 ("<span class='art'>Art. 114</span>", "Infracciones: carecer de Programa Interno, tenerlo incompleto o vencido, no capacitar, no tener análisis de riesgos, no acreditar simulacro anual, señalización deficiente y equipo de seguridad en mal estado."),
]))
C.append("<h3>Requisitos del visto bueno para establecimientos de alto riesgo (artículo 49, fracción I)</h3>")
C.append(tabla(["", "Requisito", "Detalle"], [("☐", f"<b>{E(a)}</b>", E(b)) for a, b in [
 ("Programa Interno de Protección Civil", "Con carta de corresponsabilidad de tercero acreditado con registro vigente ante la Coordinación Estatal."),
 ("Constancias de capacitación", "Primeros auxilios, combate de incendios y evacuación de inmuebles, 8 horas por tema, vigencia de un año, emitidas por instructor o institución con registro estatal. Con más de 100 trabajadores: al menos el 20 % del personal capacitado en los tres temas y personal capacitado en cada turno para integrar la brigada."),
 ("Póliza de seguro de responsabilidad civil", "Vigente."),
 ("Dictamen estructural", "Emitido por unidad de inspección o perito, con fecha y vigencia."),
 ("Dictamen eléctrico", "Emitido por unidad de inspección o perito, con fecha y vigencia."),
 ("Botiquín", "En las áreas que lo requieran."),
 ("Señales y avisos de protección civil", "Conforme a la NOM-003-SEGOB-2011."),
 ("Lámparas de emergencia", "Obligatorias porque hay actividades después de las 18:00 horas."),
 ("Detección de incendio o humo", "Sistemas de detección."),
 ("Extintores", "Con vigencia máxima de un año."),
 ("Bitácora y fotografías de simulacro", "Evidencia de los simulacros realizados."),
 ("Croquis, plano o mapa general", "Con rutas de evacuación, salidas de emergencia y dispositivos de seguridad."),
 ("Dictamen de gas (si aplica)", "Si hay instalación de gas (cafeterías, laboratorios), emitido por unidad de inspección o perito."),
 ("Película protectora en cristales (si aplica)", "En puertas o cristales de 1.20 m o más en diagonal."),
 ("Barandal y cinta antiderrapante (si aplica)", "En escaleras."),
 ("Material retardante al fuego (si aplica)", "Ficha técnica y evidencia de aplicación."),
 ("Red contra incendios (si aplica)", "Opinión técnica de empresa especializada y bitácora de mantenimiento."),
 ("Desfibrilador externo automático (si aplica)", "Con aforo o eventos de 500 personas o más: al menos un DEA y personal capacitado en su uso. Aplica a la UTEQ por su población."),
]]+[("", "<b>Nota</b>", "Los dictámenes estructural, eléctrico y de gas pierden vigencia si las instalaciones se modifican o sufren un siniestro.")], "chk"))

# 7 NOM-003-SEGOB
C.append("<h2 class='cuatri'>7. Señalización de protección civil</h2>" + ficha("NOM-003-SEGOB-2011", "Señales y avisos para protección civil. Colores, formas y símbolos a utilizar",
  "Todos los edificios, pasillos, escaleras, salidas, estacionamientos y puntos de reunión.",
  "Cómo deben verse las señales de protección civil para que cualquier persona las entienda igual en todo el país.",
  ["Señales informativas (verde): ruta de evacuación, salida de emergencia, punto de reunión, primeros auxilios, zona de menor riesgo.",
   "Señales de precaución (amarillo): riesgo eléctrico, materiales inflamables, piso resbaloso, entre otras.",
   "Señales prohibitivas o restrictivas (rojo): no fumar, no usar elevador en caso de sismo o incendio.",
   "Señales de obligación (azul): uso de equipo de protección, por ejemplo en laboratorios.",
   "Ubicar extintores, hidrantes, alarmas y botiquines con su señal.",
   "Tamaño de la señal según la distancia a la que debe verse; materiales que se mantengan visibles, incluso fotoluminiscentes en rutas de evacuación."],
  "Plano de señalización y fotografías; inventario de señales.", "Revisión anual dentro del programa de mantenimiento y cada vez que cambie la distribución de un edificio."))

# 8 STPS generales
C.append("<h2 class='cuatri'>8. Normas de la STPS que aplican a toda la Universidad</h2><p>Las Normas Oficiales Mexicanas de la STPS aplican a todos los centros de trabajo. En la UTEQ protegen al personal docente, administrativo y de servicios, y sus medidas también benefician a los estudiantes.</p>")
C.append(ficha("NOM-002-STPS-2010", "Condiciones de seguridad. Prevención y protección contra incendios en los centros de trabajo",
  "Todos los edificios; con especial atención a laboratorios, cafeterías con gas, archivos, bodegas y subestaciones.",
  "Cómo prevenir incendios, cómo combatirlos al inicio y cómo organizar al personal en una emergencia.",
  ["Clasificar el riesgo de incendio (ordinario o alto) de todo el centro o por edificio, según su superficie y la cantidad de materiales combustibles e inflamables. Por superficie, un centro de 3,000 m² o más es de riesgo alto.",
   "Tener un croquis o plano actualizado en entradas y lugares de paso, con áreas de riesgo, equipos contra incendio, rutas de evacuación, salidas, escaleras de emergencia y lugares seguros.",
   "Contar con instrucciones de seguridad por área y difundirlas a trabajadores, contratistas y visitantes.",
   "Extintores adecuados a la clase de fuego: al menos uno por cada 300 m² en riesgo ordinario o por cada 200 m² en riesgo alto; distancia máxima de recorrido de 23 m para fuegos clase A y C, y de 10 a 15 m para clase B y 10 m para clase K (cocinas); colocados a no más de 1.50 m de altura, visibles, señalizados y sin obstáculos.",
   "Revisar cada extintor una vez al mes (ubicación, sello, manómetro, daños) y registrarlo; darles mantenimiento al menos una vez al año conforme a la NOM-154-SCFI-2005.",
   "Programas anuales de revisión de equipos contra incendio, detectores y alarmas, instalaciones eléctricas y de gas.",
   "Rutas de evacuación con recorrido máximo de 40 m hasta la ruta, iluminación de emergencia y puertas de emergencia que abran hacia afuera, sin candados en horas de trabajo; no usar elevadores en caso de incendio.",
   "Plan de atención a emergencias de incendio: alertamiento, evacuación (incluidas personas con discapacidad), brigadas, ayuda externa, regreso a la normalidad.",
   "En centros de riesgo alto: brigadas contra incendio, sistemas fijos contra incendio y alarmas, y documento que acredite el cumplimiento (dictamen de unidad de inspección, acta de la STPS o acta de protección civil).",
   "Simulacros de incendio: al menos uno al año en riesgo ordinario y dos al año en riesgo alto.",
   "Programa anual de capacitación teórico-práctica para trabajadores y brigadistas, y equipo de protección personal para brigadistas."],
  "Clasificación de riesgo, plano, registros mensuales de extintores, programas anuales de revisión, plan de emergencias, actas de simulacro, constancias de capacitación.",
  "Mensual (extintores); anual (mantenimiento, revisiones, capacitación); uno o dos simulacros al año según el riesgo."))
C.append(ficha("NOM-001-STPS-2008", "Edificios, locales, instalaciones y áreas en los centros de trabajo. Condiciones de seguridad",
  "Aulas, oficinas, escaleras, rampas, pasillos, azoteas, estacionamientos y sanitarios.",
  "Que la construcción y sus elementos (pisos, escaleras, barandales, puertas, techos) no representen riesgo.",
  ["Revisar visualmente los edificios al menos una vez al año para detectar condiciones inseguras y reparar los daños.",
   "Pisos sin hundimientos, desniveles peligrosos ni superficies resbalosas en pasos.",
   "Escaleras y rampas con barandales y pasamanos; escalones uniformes.",
   "Puertas, pasillos y salidas libres de obstáculos.",
   "Servicios sanitarios, áreas de comida y agua potable en condiciones de higiene.",
   "Señalización de las condiciones de riesgo que no puedan eliminarse."],
  "Registro de las revisiones anuales y de las reparaciones realizadas.", "Anual."))
C.append(ficha("NOM-019-STPS-2011", "Constitución, integración, organización y funcionamiento de las comisiones de seguridad e higiene",
  "Toda la Universidad (una comisión por centro de trabajo).",
  "El grupo mixto de representantes del patrón y de los trabajadores que vigila las condiciones de seguridad.",
  ["Constituir e integrar la Comisión de Seguridad e Higiene con representantes de la Universidad y del personal.",
   "Elaborar un programa anual de recorridos de verificación.",
   "Realizar los recorridos al menos cada tres meses y levantar acta con los riesgos encontrados y las medidas propuestas.",
   "Investigar las causas de accidentes y enfermedades de trabajo.",
   "Dar capacitación a los integrantes de la comisión.",
   "Dar facilidades a la comisión para sus funciones."],
  "Acta de constitución, programa anual, actas de recorrido, constancias de capacitación de sus integrantes.", "Trimestral (recorridos); anual (programa)."))
C.append(ficha("NOM-030-STPS-2009", "Servicios preventivos de seguridad y salud en el trabajo. Funciones y actividades",
  "Toda la Universidad.",
  "La organización de la seguridad y salud: quién es responsable, qué riesgos hay y qué se va a hacer para controlarlos.",
  ["Designar un responsable de los servicios preventivos de seguridad y salud (interno o externo).",
   "Elaborar un diagnóstico de seguridad y salud en el trabajo que identifique condiciones peligrosas y cumplimiento de normas.",
   "Con base en el diagnóstico, elaborar un programa de seguridad y salud (o relación de acciones preventivas y correctivas) con responsables y fechas.",
   "Dar seguimiento al avance del programa y comunicarlo a la Comisión de Seguridad e Higiene."],
  "Designación del responsable, diagnóstico, programa y reportes de avance.", "Anual (programa); seguimiento continuo."))
C.append(ficha("NOM-035-STPS-2018", "Factores de riesgo psicosocial en el trabajo. Identificación, análisis y prevención",
  "Todo el personal; la Universidad tiene más de 50 trabajadores, por lo que le aplican todas las obligaciones.",
  "La prevención de estrés laboral, cargas excesivas, violencia laboral y eventos traumáticos.",
  ["Establecer y difundir una política de prevención de riesgos psicosociales, violencia laboral y promoción de un entorno organizacional favorable.",
   "Identificar a los trabajadores que vivieron acontecimientos traumáticos severos y canalizarlos a atención.",
   "Identificar y analizar los factores de riesgo psicosocial y evaluar el entorno organizacional mediante cuestionarios.",
   "Aplicar medidas de prevención y control, y un programa de intervención cuando los resultados lo requieran.",
   "Contar con mecanismos para recibir quejas por prácticas opuestas al entorno favorable y por violencia laboral.",
   "Difundir los resultados a los trabajadores."],
  "Política, resultados de la identificación y evaluación, programa de intervención, registros de difusión.", "Evaluación al menos cada dos años."))
C.append(ficha("NOM-026-STPS-2008", "Colores y señales de seguridad e higiene, e identificación de riesgos por fluidos conducidos en tuberías",
  "Todos los edificios; tuberías de agua contra incendio, gas, vapor y aire en cuartos de máquinas, laboratorios y cocinas.",
  "El significado de los colores de seguridad y la identificación de tuberías.",
  ["Rojo: paro, prohibición y equipo contra incendio. Amarillo: advertencia. Verde: condición segura. Azul: obligación.",
   "Identificar las tuberías por color según el fluido que conducen, con su sentido de flujo.",
   "Capacitar al personal sobre el significado de los colores y señales."],
  "Fotografías e inventario de señalización; registro de capacitación.", "Revisión anual."))
C.append(ficha("NOM-029-STPS-2011", "Mantenimiento de las instalaciones eléctricas en los centros de trabajo. Condiciones de seguridad",
  "Subestación, tableros, cuartos eléctricos y todo el personal de mantenimiento eléctrico.",
  "Cómo dar mantenimiento a las instalaciones eléctricas sin poner en riesgo al personal.",
  ["Contar con el diagrama unifilar actualizado de la instalación eléctrica.",
   "Plan de trabajo y procedimientos de seguridad para cada actividad de mantenimiento.",
   "Autorización por escrito para quienes trabajen en instalaciones energizadas.",
   "Equipo de protección personal y herramienta aislante adecuada.",
   "Capacitación del personal de mantenimiento eléctrico."],
  "Diagrama unifilar, procedimientos, autorizaciones y constancias. Para protección civil, además, el dictamen eléctrico de unidad de inspección o perito.", "Anual (capacitación y dictamen)."))
C.append(ficha("NOM-025-STPS-2008", "Condiciones de iluminación en los centros de trabajo",
  "Aulas, oficinas, talleres, laboratorios, pasillos y escaleras.",
  "Que haya luz suficiente para trabajar sin riesgo y sin daño a la vista.",
  ["Reconocer y evaluar los niveles de iluminación de las áreas de trabajo.",
   "Corregir las áreas que no cumplan con los niveles mínimos.",
   "Programa de mantenimiento de luminarias.",
   "Iluminación de emergencia en rutas de evacuación."],
  "Informe de evaluación de iluminación y programa de mantenimiento.", "Cuando cambien las condiciones de las áreas; mantenimiento periódico."))
C.append(ficha("NOM-017-STPS-2024", "Equipo de protección personal. Selección, uso y manejo en los centros de trabajo",
  "Laboratorios, talleres, mantenimiento, limpieza, cocinas y brigadistas.",
  "Qué equipo de protección debe recibir cada puesto según su riesgo.",
  ["Identificar los riesgos de cada puesto y determinar el equipo de protección que requiere.",
   "Proporcionar el equipo sin costo al trabajador y reponerlo cuando se dañe.",
   "Capacitar sobre su uso, revisión, limpieza y resguardo.",
   "Señalizar las áreas donde su uso es obligatorio."],
  "Análisis de riesgos por puesto, registros de entrega y de capacitación.", "Continua; revisión anual del análisis."))

# 9 STPS por área
C.append("<h2 class='cuatri'>9. Normas de la STPS por área</h2><p>Estas normas aplican sólo donde existe la actividad. El diagnóstico inicial define en qué edificios y laboratorios se activan.</p>")
C.append(tabla(["Norma", "Tema", "Área de la UTEQ donde puede aplicar", "Obligaciones principales"], [
 ("<b>NOM-005-STPS-1998</b>", "Manejo, transporte y almacenamiento de sustancias químicas peligrosas", "Laboratorios de química, alimentos y procesos; almacenes de reactivos", "Estudio de riesgo de las sustancias, manual de procedimientos, regaderas y lavaojos, equipo de protección, capacitación."),
 ("<b>NOM-018-STPS-2015</b>", "Identificación y comunicación de peligros de sustancias químicas (Sistema Globalmente Armonizado)", "Laboratorios, mantenimiento y limpieza", "Hojas de datos de seguridad de cada sustancia, etiquetado de recipientes con pictogramas y capacitación."),
 ("<b>NOM-010-STPS-2014</b>", "Agentes químicos contaminantes del ambiente laboral", "Laboratorios con exposición a vapores o polvos", "Reconocimiento, evaluación y control de la exposición del personal."),
 ("<b>NOM-004-STPS-1999</b>", "Protección y dispositivos de seguridad en maquinaria y equipo", "Talleres de mecánica, manufactura y mantenimiento", "Protectores y dispositivos de seguridad, procedimientos de operación y mantenimiento, bloqueo de energía, capacitación."),
 ("<b>NOM-027-STPS-2008</b>", "Soldadura y corte", "Talleres", "Análisis de riesgos, procedimientos, permisos de trabajo en caliente, equipo de protección."),
 ("<b>NOM-011-STPS-2001</b>", "Ruido", "Talleres y cuartos de máquinas", "Reconocimiento y evaluación del ruido, controles y protección auditiva."),
 ("<b>NOM-020-STPS-2011</b>", "Recipientes sujetos a presión y calderas", "Compresores, autoclaves, calderas, tanques de aire", "Listado de equipos, expediente, programa de revisión y mantenimiento; dictamen de unidad de inspección cuando corresponda."),
 ("<b>NOM-022-STPS-2015</b>", "Electricidad estática", "Áreas con inflamables; pararrayos y tierras físicas", "Sistema de puesta a tierra y pararrayos, con medición periódica de su resistencia."),
 ("<b>NOM-009-STPS-2011</b>", "Trabajos en altura", "Mantenimiento de azoteas, luminarias y fachadas", "Análisis de riesgos, sistemas de protección contra caídas, autorización y capacitación."),
 ("<b>NOM-033-STPS-2015</b>", "Espacios confinados", "Cisternas, fosas y registros", "Identificación de espacios, permisos de entrada, medición de atmósfera, vigía y rescate."),
 ("<b>NOM-036-1-STPS-2018</b>", "Ergonomía en el manejo manual de cargas", "Almacén, mantenimiento e intendencia", "Evaluación de tareas de carga y medidas de control."),
 ("<b>NOM-087-SEMARNAT-SSA1-2002</b>", "Residuos peligrosos biológico-infecciosos", "Servicio médico, enfermería y laboratorios biológicos", "Separación, envasado, almacenamiento temporal y recolección por empresa autorizada."),
]))

# 10 Capacitación
C.append("<h2 class='cuatri'>10. Capacitación del personal</h2><p>La capacitación se exige desde tres normas distintas. Un mismo curso bien diseñado puede cubrir varias a la vez si el instructor tiene los registros correctos.</p>" + tabla(["Origen de la obligación", "Qué pide", "Quién la puede impartir"], [
 ("Reglamento municipal (art. 49)", "Primeros auxilios, combate de incendios y evacuación de inmuebles, 8 horas por tema, vigencia de un año; personal capacitado en cada turno.", "Instructor o institución con registro vigente ante la Coordinación Estatal de Protección Civil."),
 ("Ley estatal (arts. 41 y 44)", "Cursos de mínimo 8 horas para la Unidad Interna y brigadas, incluida búsqueda y rescate; capacitación anual a servidores públicos.", "Instructor con registro estatal vigente."),
 ("NOM-002-STPS-2010", "Programa anual teórico-práctico de prevención de incendios y atención de emergencias para trabajadores y brigadistas.", "Instructor competente; para que la constancia DC-3 tenga validez oficial, agente capacitador externo registrado ante la STPS."),
 ("NOM-019, 029, 017, 018 y demás", "Capacitación específica del puesto o de la comisión.", "Instructor competente o agente capacitador registrado ante la STPS."),
]) + "<div class='aviso'><b>Recomendación.</b> Organizar un programa anual único que cubra protección civil y STPS, con constancias que satisfagan a las dos autoridades: registro estatal de protección civil para el visto bueno y constancia DC-3 para la STPS.</div>")

# 11 Calendario
C.append("<h2>11. Calendario de cumplimiento</h2>" + tabla(["Periodicidad", "Actividad", "Fundamento"], [
 ("<b>Mensual</b>", "Revisión de extintores con registro", "NOM-002-STPS-2010"),
 ("<b>Trimestral</b>", "Recorridos de verificación de la Comisión de Seguridad e Higiene", "NOM-019-STPS-2011"),
 ("<b>Enero a mayo</b>", "Renovación del visto bueno municipal", "Reglamento municipal, art. 46"),
 ("<b>Anual</b>", "Actualización del Programa Interno y su registro", "Ley estatal arts. 37 y 38; reglamento municipal art. 53"),
 ("<b>Anual</b>", "Dos simulacros de evacuación total (uno puede coincidir con el Simulacro Nacional)", "Ley estatal arts. 41 y 143; NOM-002"),
 ("<b>Anual</b>", "Capacitación de brigadas y personal (constancias con vigencia de un año)", "Reglamento municipal art. 49; NOM-002"),
 ("<b>Anual</b>", "Mantenimiento de extintores", "NOM-002-STPS-2010; NOM-154-SCFI-2005"),
 ("<b>Anual</b>", "Revisión de instalaciones eléctricas, gas, detectores y alarmas", "NOM-002-STPS-2010"),
 ("<b>Anual</b>", "Revisión visual de edificios", "NOM-001-STPS-2008"),
 ("<b>Anual</b>", "Programa de seguridad y salud y su seguimiento", "NOM-030-STPS-2009"),
 ("<b>Cada dos años</b>", "Evaluación de factores de riesgo psicosocial", "NOM-035-STPS-2018"),
 ("<b>Por evento</b>", "Programa específico de protección civil para eventos masivos", "LGPC art. 77; ley estatal art. 84"),
 ("<b>Por cambio</b>", "Nuevos dictámenes si hay modificaciones o siniestros en las instalaciones", "Reglamento municipal art. 49"),
]))

# 12 Expediente
C.append("<h2 class='cuatri'>12. Expediente documental</h2><p>Lista de los documentos que la Universidad debe poder mostrar ante una verificación de protección civil o de la STPS.</p>" + tabla(["", "Documento"], [("☐", E(x)) for x in [
 "Programa Interno de Protección Civil vigente, con carta de corresponsabilidad y constancia de registro municipal",
 "Acta constitutiva de la Unidad Interna y de las brigadas",
 "Visto bueno municipal del año en curso",
 "Análisis de riesgos del inmueble y clasificación de riesgo de incendio",
 "Dictámenes estructural, eléctrico y de gas vigentes",
 "Póliza de seguro de responsabilidad civil vigente",
 "Planos de evacuación, señalización y ubicación de equipos",
 "Registros mensuales de revisión de extintores y comprobantes de mantenimiento anual",
 "Programas anuales de revisión de equipos contra incendio, instalaciones eléctricas y de gas, con sus resultados",
 "Planes de emergencia por tipo de riesgo, plan de contingencias y plan de continuidad de operaciones",
 "Bitácoras, fotografías y evaluaciones de los simulacros, con aviso previo a la autoridad",
 "Programa anual de capacitación, constancias, listas de asistencia y fotografías",
 "Acta de constitución de la Comisión de Seguridad e Higiene y actas de recorridos",
 "Diagnóstico y programa de seguridad y salud en el trabajo (NOM-030)",
 "Política y evaluaciones de factores de riesgo psicosocial (NOM-035)",
 "Diagrama unifilar y procedimientos de mantenimiento eléctrico",
 "Análisis de riesgos por puesto y registros de entrega de equipo de protección",
 "Hojas de datos de seguridad de las sustancias químicas de laboratorios",
 "Registro del DEA y constancias del personal capacitado en su uso",
]], "chk"))

# 13 Sanciones
C.append("<h2>13. Sanciones</h2>" + tabla(["Ordenamiento", "Sanciones previstas"], [
 ("Ley estatal de protección civil (arts. 143 y 145)", "Multa de veinte hasta veinte mil veces el salario mínimo general diario, clausura temporal o definitiva, parcial o total, suspensión de obras o actividades, suspensión de eventos y arresto administrativo hasta por 36 horas. Pueden aplicarse varias a la vez."),
 ("Reglamento municipal (art. 114 y siguientes)", "Infracciones por carecer de Programa Interno, no capacitar, no tener análisis de riesgos, no acreditar simulacros o tener señalización o equipo deficiente; revocación del visto bueno."),
 ("Ley Federal del Trabajo", "Multas al patrón que no observe las normas de seguridad y salud en el trabajo, según el procedimiento de inspección de la STPS."),
]) + "<p>Además de la sanción administrativa, la falta de un Programa Interno vigente agrava la responsabilidad de la institución si ocurre un accidente o una emergencia con lesionados.</p>")

# 14 Consideraciones
C.append("<h2 class='cuatri'>14. Consideraciones y siguientes pasos</h2>")
C.append("<div class='aviso'><b>Régimen laboral de la Universidad.</b> Las NOM de la STPS son obligatorias en los centros de trabajo que se rigen por la Ley Federal del Trabajo. Si el personal de la UTEQ se rige por la Ley de los Trabajadores del Estado de Querétaro, conviene que el área jurídica confirme su alcance como obligación laboral. Aun así, el reglamento municipal exige cumplir las NOM aplicables (art. 43) y la ley estatal pide análisis de riesgos por puesto (art. 41), por lo que en la práctica las NOM son el estándar técnico que revisarán las autoridades.</div>")
C.append("<div class='aviso'><b>Sedes.</b> Este documento considera el municipio de Querétaro. Si la Universidad tiene instalaciones en otro municipio, aplica el reglamento de protección civil de ese municipio.</div>")
C.append("<div class='aviso'><b>Normas de referencia que no se citan como obligatorias.</b> El Reglamento de la Ley General de Protección Civil y las guías técnicas federales detallan el Programa Interno; en Querétaro su contenido mínimo lo fija el artículo 41 de la ley estatal, que es el que se usa en este documento.</div>")
C.append("""<h3>Siguientes pasos propuestos</h3><ol>
<li><b>Diagnóstico de brechas:</b> recorrido por cada edificio y revisión del expediente actual contra las listas de las secciones 5, 6 y 12.</li>
<li><b>Matriz de cumplimiento:</b> por edificio y por norma, con responsable, fecha y costo estimado.</li>
<li><b>Prioridades:</b> primero lo que impide el visto bueno (Programa Interno, capacitación, dictámenes, seguro); después las NOM por área.</li>
<li><b>Programa anual integrado</b> de capacitación y simulacros.</li>
<li><b>Seguimiento trimestral</b> en la Comisión de Seguridad e Higiene y la Unidad Interna.</li></ol>""")

# 15 Fuentes
C.append("""<h2>15. Fuentes</h2><ul style="font-size:10pt">
<li>Ley General de Protección Civil. Cámara de Diputados del H. Congreso de la Unión, texto vigente con última reforma DOF 21-12-2023. diputados.gob.mx/LeyesBiblio</li>
<li>Ley del Sistema Estatal de Protección Civil, Prevención y Mitigación de Desastres para el Estado de Querétaro. Versión de la Biblioteca del Poder Legislativo del Estado, con reformas hasta el 22-10-2021.</li>
<li>Reglamento de Protección Civil para el Municipio de Querétaro. Municipio de Querétaro, portal de transparencia, versión con reformas hasta el 17-09-2024.</li>
<li>NOM-002-STPS-2010, Condiciones de seguridad. Prevención y protección contra incendios en los centros de trabajo. DOF 9-12-2010; y Guía informativa de la STPS, febrero de 2023.</li>
<li>NOM-003-SEGOB-2011, Señales y avisos para protección civil. Catálogo de normas de la Secretaría de Economía.</li>
<li>Normas Oficiales Mexicanas de la STPS citadas en las secciones 8 y 9. Diario Oficial de la Federación.</li>
</ul>
<p class="pie">Este documento resume las obligaciones para facilitar su consulta. No sustituye el texto oficial de cada ordenamiento ni una opinión jurídica.</p>""")

open('cumplimiento.html', 'w').write(f"<!doctype html><html lang='es'><head><meta charset='utf-8'><title>Obligaciones normativas UTEQ</title><style>{CSS}</style></head><body>{''.join(C)}</body></html>")
print("ok")
