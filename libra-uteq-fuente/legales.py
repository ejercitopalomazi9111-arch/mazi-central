# Genera tres documentos (PDF vía HTML y DOCX) a partir de bloques:
#   seguros, consentimiento, convenio
import html, re, os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

E = html.escape
NAVY = RGBColor(0x1F, 0x2A, 0x5C)
FECHA = "Noviembre de 2026"

# ---------------- bloques ----------------
# ('portada', titulo, subtitulo, [(k,v)...]) ('h2',t) ('h3',t) ('p',t) ('ul',[..]) ('ol',[..])
# ('tabla', cols, filas) ('aviso', t) ('campos', [(etiqueta, ancho)]) ('casillas', [t]) ('firmas', [(rol, nombre)]) ('salto',)
# texto admite **negritas** y [campos por llenar]

SEGUROS = [
 ('portada', "Seguros para Consultoría Libra", "Qué contratar, cómo cotizar y qué pedirle a la aseguradora",
  [("Para", "Dirección de Consultoría Libra y de su escuela GERALDMED"), ("Uso", "Preparación del convenio con la Universidad Tecnológica de Querétaro"), ("Lugar y fecha", f"Santiago de Querétaro, Qro. · {FECHA}")]),
 ('h2', "1. A qué se refiere «póliza de seguro o cotización»"),
 ('p', "En cualquier convenio para usar instalaciones de una universidad, la universidad pregunta lo mismo: **¿quién paga si alguien se lastima o si se daña algo?** La respuesta profesional es un seguro a nombre de la razón social que firma el convenio: **Consultoría Libra**."),
 ('p', "Si Consultoría Libra todavía no tiene la póliza, se lleva a la negociación una **cotización formal** de una aseguradora (un documento con las coberturas y el costo). Demuestra que el seguro se contratará antes de que empiece el primer grupo. La póliza se contrata cuando el convenio esté acordado y antes de iniciar clases."),
 ('aviso', "Además, la ley estatal de protección civil pide póliza de seguro que ampare daños a terceros para autorizar concentraciones masivas de personas (art. 84), y el reglamento municipal la pide a los establecimientos de alto riesgo (art. 49)."),
 ('h2', "2. Los dos seguros que necesita Consultoría Libra"),
 ('tabla', ["Seguro", "Qué cubre", "Ejemplo"], [
   ["**Responsabilidad civil (RC)**", "Los daños que Consultoría Libra, sus instructores o sus alumnos causen a otras personas o a bienes ajenos durante sus actividades.", "Un alumno rompe un simulador o un vidrio de la UTEQ; un visitante se lesiona durante un simulacro."],
   ["**Accidentes personales escolares**", "Al propio alumno cuando se lesiona: gastos médicos por accidente, pérdidas orgánicas y muerte accidental.", "Un alumno se tuerce el tobillo en una práctica de movilización o se corta en extracción vehicular."],
 ]),
 ('h3', "Coberturas de responsabilidad civil que conviene pedir"),
 ('ul', ["**RC general por actividades e inmuebles:** daños a terceros durante clases, prácticas y simulacros.",
         "**RC por uso de inmuebles de terceros (arrendatario):** daños a las aulas, alberca o equipo de la UTEQ.",
         "**RC profesional:** errores en la capacitación o en la atención de primeros auxilios cuando Consultoría Libra o GERALDMED cubran eventos de la UTEQ.",
         "**RC para eventos:** cuando se cubran eventos masivos (graduaciones, eventos deportivos).",
         "**Asegurado adicional:** pedir que la UTEQ aparezca como asegurado adicional o beneficiaria. Es lo que más suelen exigir las universidades."]),
 ('h3', "Coberturas de accidentes personales que conviene pedir"),
 ('ul', ["Gastos médicos por accidente (con suma suficiente para una fractura o una cirugía menor).",
         "Muerte accidental y pérdidas orgánicas.",
         "Que cubra **todas las prácticas del programa**, incluidas las de alto riesgo: rescate acuático, aguas rápidas, cuerdas y rescate vertical, extracción vehicular y prácticas en ambulancia.",
         "Que cubra las actividades **dentro y fuera de la UTEQ** (alberca, sitios de práctica, hospitales, ambulancias).",
         "Instructores: verificar si entran en la misma póliza o necesitan su propio seguro."]),
 ('salto',),
 ('h2', "3. Cómo se contrata, paso a paso"),
 ('ol', ["**Reunir los datos** de la lista de la sección 4.",
         "**Pedir al menos tres cotizaciones** a través de un agente o corredor de seguros. Verificar que el agente tenga cédula vigente de la Comisión Nacional de Seguros y Fianzas (CNSF).",
         "**Comparar** suma asegurada, deducible, coaseguro, exclusiones y si incluyen a la UTEQ como asegurado adicional (sección 5).",
         "**Llevar la mejor cotización** a la negociación con la UTEQ.",
         "**Contratar** al firmar el convenio y pedir un **certificado o carta de cobertura** para entregar a la UTEQ.",
         "**Renovar cada año** y avisar a la aseguradora si cambian las actividades, el número de alumnos o las sedes."]),
 ('h2', "4. Datos que pedirá la aseguradora"),
 ('tabla', ["", "Dato", "Respuesta de Consultoría Libra"], [
   ["☐", "Razón social, RFC y domicilio fiscal", "[por llenar]"],
   ["☐", "Giro", "Consultoría industrial, capacitación en atención médica prehospitalaria (escuela GERALDMED), protección civil y seguridad e higiene"],
   ["☐", "Actividades con riesgo", "Prácticas de RCP y movilización, extracción vehicular, cuerdas y rescate vertical, rescate acuático y aguas rápidas, simulacros con fuego controlado, prácticas en ambulancia y hospital, cobertura médica de eventos"],
   ["☐", "Alumnos por grupo y al año", "[por llenar]"],
   ["☐", "Número de instructores", "[por llenar]"],
   ["☐", "Sedes", "Instalaciones de la UTEQ, alberca, sitios de práctica externos, hospitales y ambulancias con convenio"],
   ["☐", "Eventos cubiertos al año y aforo", "[por llenar]"],
   ["☐", "Suma asegurada deseada", "[por definir con el agente]"],
   ["☐", "Siniestros previos", "[ninguno / describir]"],
   ["☐", "Asegurado adicional", "Universidad Tecnológica de Querétaro"],
 ]),
 ('h2', "5. Preguntas que hay que hacerle a la aseguradora"),
 ('ul', ["¿La póliza cubre rescate acuático, aguas rápidas, trabajo con cuerdas y extracción vehicular, o están excluidos?",
         "¿Cubre prácticas fuera del aula (hospitales, ambulancias, alberca, sitios externos)?",
         "¿Puede incluirse a la UTEQ como asegurado adicional?",
         "¿Cuál es el deducible por evento y quién lo paga?",
         "¿Los gastos médicos se pagan por reembolso o en red de hospitales? ¿Cuál es el hospital en convenio más cercano?",
         "¿Cómo y en cuánto tiempo se reporta un siniestro?",
         "¿Qué pasa si una práctica se hace sin el equipo de protección indicado?"]),
 ('aviso', "Este documento orienta sobre qué pedir. Las coberturas, exclusiones y costos los define cada aseguradora en su póliza; conviene revisarlos con el agente antes de firmar."),
]

CONSENT = [
 ('portada', "Consentimiento informado y aceptación de riesgos", "Diplomado en Atención Médica Prehospitalaria · Nivel Básico",
  [("Institución", "[razón social de Consultoría Libra] · escuela GERALDMED"), ("Sede", "[Universidad Tecnológica de Querétaro / otra]"), ("Grupo y modalidad", "[por llenar]"), ("Lugar y fecha", "Santiago de Querétaro, Qro., a [día] de [mes] de [año]")]),
 ('aviso', "En este documento, «la institución» es [razón social de Consultoría Libra], que imparte el diplomado a través de su escuela GERALDMED."),
 ('h2', "1. Datos del alumno"),
 ('campos', [("Nombre completo", 1), ("Edad", .5), ("Teléfono", .5), ("Correo electrónico", 1), ("Contacto de emergencia (nombre y parentesco)", 1), ("Teléfono del contacto de emergencia", 1), ("Servicio médico (IMSS, ISSSTE, privado, ninguno)", 1)]),
 ('h3', "Información de salud (dato sensible, ver sección 8)"),
 ('campos', [("Tipo de sangre", .5), ("Alergias (medicamentos, látex, maquillaje)", 1), ("Padecimientos o lesiones actuales", 1), ("Medicamentos que toma", 1)]),
 ('h2', "2. Qué es el programa"),
 ('p', "El diplomado es teórico-práctico. Gran parte del aprendizaje ocurre en prácticas físicas: con maniquíes y simuladores, entre compañeros, en escenarios fuera del aula y, al final, en ambulancias y hospitales con convenio. Estas prácticas son necesarias para aprender a atender emergencias reales y conllevan riesgos que se explican a continuación."),
 ('h2', "3. Prácticas, riesgos y medidas de seguridad"),
 ('tabla', ["Práctica", "Riesgos posibles", "Medidas de la institución"], [
   ["RCP, vía aérea y desfibrilador en maniquíes", "Cansancio, molestias musculares, contacto con superficies compartidas", "Maniquíes desinfectados entre usos, rotación de turnos, DEA de entrenamiento (sin descarga real)"],
   ["Signos vitales y exploración física entre compañeros", "Contacto físico", "Se pide permiso en cada práctica; puede elegir practicar con maniquí o con un compañero de su elección; nunca se descubren zonas íntimas"],
   ["Movilización, levantamientos, inmovilización y férulas", "Lesiones musculares, torceduras, caídas", "Calentamiento, técnica supervisada, cargas acordes a cada alumno"],
   ["Accesos venosos e inyecciones", "Pinchazo accidental", "Sólo en simuladores; no se hacen punciones entre alumnos; contenedores para punzocortantes"],
   ["Extracción vehicular", "Cortes con vidrio o metal, golpes", "Casco, guantes y lentes; vehículo estabilizado; instructor especializado"],
   ["Cuerdas, nudos y rescate vertical", "Caídas, quemaduras por fricción", "Baja altura, arnés y equipo certificado, doble sistema de seguridad"],
   ["Rescate acuático y aguas rápidas", "Ahogamiento, hipotermia, golpes", "Prueba de nado previa, chaleco salvavidas, guardavidas presente; se suspende si las condiciones del agua no son seguras"],
   ["Simulacros con humo o fuego controlado", "Quemaduras, inhalación de humo", "Instructor certificado, extintores a la mano, distancias de seguridad"],
   ["Escenarios con maquillaje y sangre artificial", "Reacciones en la piel", "Aviso previo de alergias; productos lavables"],
   ["Prácticas en ambulancia y hospital", "Exposición a sangre y fluidos, infecciones, accidentes viales, situaciones de violencia, impacto emocional", "Equipo de protección, vacunas requeridas, supervisión permanente, reglas de cada sede y primeros auxilios psicológicos"],
 ]),
 ('h2', "4. Declaraciones del alumno"),
 ('p', "Declaro que:"),
 ('ul', ["Leí este documento, me explicaron las prácticas y sus riesgos, y pude hacer preguntas.",
         "Mi estado de salud me permite hacer actividad física, o informé por escrito cualquier condición que deba considerarse. Entregué certificado médico.",
         "Cuento con el esquema de vacunación que pide el programa (hepatitis B y tétanos) o entregaré el comprobante antes de las prácticas en ambulancia y hospital.",
         "Informaré de inmediato cualquier cambio en mi salud (lesión, embarazo, tratamiento nuevo).",
         "Seguiré las instrucciones de los instructores, usaré el equipo de protección indicado y respetaré los reglamentos de la UTEQ y de cada sede de práctica.",
         "Sé que puedo detenerme en cualquier práctica si me siento en riesgo, avisándole al instructor. La práctica se reprograma sin afectar mi calificación."]),
 ('h2', "5. Compromisos de la institución"),
 ('ul', ["Instructores capacitados y presentes en todas las prácticas.",
         "Equipo y simuladores en buen estado.",
         "Seguro de accidentes personales para el alumno: póliza [número] de [aseguradora].",
         "Primeros auxilios inmediatos y traslado a un hospital en caso de accidente.",
         "Avisar de inmediato al contacto de emergencia."]),
 ('h2', "6. Atención en caso de accidente"),
 ('p', "Autorizo a la institución a darme primeros auxilios y a trasladarme al hospital más cercano, al de mi servicio médico o al que indique la aseguradora, y a avisar a mi contacto de emergencia."),
 ('h2', "7. Alcance de este consentimiento"),
 ('p', "Este documento acredita que conozco y acepto los riesgos propios de las prácticas. **No libera a la institución de su responsabilidad** por negligencia ni implica la renuncia a derechos que la ley no permite renunciar."),
 ('h2', "8. Datos personales e imagen"),
 ('p', "[Razón social de Consultoría Libra] es responsable de mis datos personales, que usará para mi inscripción, el control académico, la atención de emergencias y la emisión de constancias, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares y a su aviso de privacidad, que recibí. Puedo ejercer mis derechos de acceso, rectificación, cancelación y oposición escribiendo a [correo de la institución]."),
 ('casillas', ["**Consiento expresamente** el tratamiento de mis datos de salud (sección 1) para atenderme en caso de emergencia y adaptar las prácticas.",
               "Autorizo el uso de fotografías y videos en los que aparezca, tomados en clases y prácticas, para fines académicos y de difusión de la institución y de GERALDMED.",
               "No autorizo el uso de mi imagen."]),
 ('h2', "9. Revocación"),
 ('p', "Puedo revocar por escrito las autorizaciones de la sección 8 en cualquier momento. Retirar el consentimiento para las prácticas obligatorias implica no poder acreditar los módulos correspondientes."),
 ('firmas', [("Alumno", "Nombre y firma"), ("Por la institución", "Nombre, cargo y firma"), ("Testigo", "Nombre y firma")]),
]

CONVENIO = [
 ('portada', "Convenio general de colaboración y específico de educación continua", "Universidad Tecnológica de Querétaro y Consultoría Libra (escuela GERALDMED)",
  [("Carácter", "BORRADOR PARA REVISIÓN DEL ÁREA JURÍDICA DE AMBAS PARTES"), ("Programas", "Diplomado en Atención Médica Prehospitalaria · Nivel Básico; Diplomado en Seguridad, Higiene y Salud Ocupacional; capacitación y servicios de protección civil"), ("Lugar y fecha", f"Santiago de Querétaro, Qro. · {FECHA}")]),
 ('p', "CONVENIO GENERAL DE COLABORACIÓN Y ESPECÍFICO DE EDUCACIÓN CONTINUA que celebran, por una parte, la **UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO**, en lo sucesivo «**LA UTEQ**», representada en este acto por [nombre], en su carácter de [Rector(a)]; y por la otra, **[razón social de Consultoría Libra]**, en lo sucesivo «**LA CONSULTORÍA**», representada en este acto por [nombre], en su carácter de [representante legal]; y a quienes en conjunto se les denominará «**LAS PARTES**», al tenor de las siguientes declaraciones y cláusulas:"),
 ('h2', "Declaraciones"),
 ('h3', "I. Declara LA UTEQ, por conducto de su representante:"),
 ('ol', ["Que es [naturaleza jurídica conforme a su Ley o Decreto de creación], con personalidad jurídica y patrimonio propios.",
         "Que entre sus fines se encuentran la formación de profesionales, la educación continua y la vinculación con los sectores público, privado y social.",
         "Que su representante cuenta con las facultades necesarias para suscribir el presente convenio, conforme a [fundamento], las cuales no le han sido revocadas.",
         "Que señala como domicilio el ubicado en [domicilio de LA UTEQ], Santiago de Querétaro, Qro."]),
 ('h3', "II. Declara LA CONSULTORÍA, por conducto de su representante:"),
 ('ol', ["Que es [una sociedad / persona física con actividad empresarial] constituida conforme a las leyes mexicanas, según [escritura pública número __, otorgada ante notario __ / constancia de situación fiscal], con Registro Federal de Contribuyentes [RFC], y que opera comercialmente como Consultoría Libra.",
         "Que su objeto incluye la consultoría industrial, la medicina prehospitalaria y la capacitación en seguridad e higiene, protección civil y atención médica prehospitalaria.",
         "Que cuenta con registro vigente como tercero acreditado ante la Coordinación Estatal de Protección Civil de Querétaro, número [__], y como agente capacitador externo ante la Secretaría del Trabajo y Previsión Social, número [__].",
         "Que imparte el Diplomado en Atención Médica Prehospitalaria · Nivel Básico a través de su escuela denominada GERALDMED.",
         "Que cuenta con el personal docente, el equipo de simulación y la experiencia necesarios para cumplir este convenio.",
         "Que su representante cuenta con facultades suficientes, según [instrumento], que no le han sido revocadas.",
         "Que señala como domicilio el ubicado en [domicilio de LA CONSULTORÍA]."]),
 ('h3', "III. Declaran LAS PARTES:"),
 ('p', "Que se reconocen la personalidad con que se ostentan y que es su voluntad colaborar en los términos de las siguientes:"),
 ('h2', "Cláusulas"),
 ('h3', "Primera. Objeto"),
 ('p', "Establecer las bases de colaboración entre LAS PARTES para: (a) que LA UTEQ otorgue su aval académico, como programas de educación continua, al Diplomado en Atención Médica Prehospitalaria · Nivel Básico, que LA CONSULTORÍA imparte a través de su escuela GERALDMED, y al Diplomado en Seguridad, Higiene y Salud Ocupacional, que imparte directamente (en lo sucesivo, «LOS DIPLOMADOS»); (b) que LA UTEQ facilite instalaciones para su impartición y para cursos de capacitación de LA CONSULTORÍA; y (c) que LA CONSULTORÍA preste a LA UTEQ los servicios de protección civil, capacitación y apoyo médico descritos en este convenio."),
 ('h3', "Segunda. Anexos"),
 ('p', "Forman parte de este convenio los siguientes anexos, firmados por los responsables de LAS PARTES:"),
 ('ul', ["**Anexo A.** Planes de estudio y temarios de LOS DIPLOMADOS.",
         "**Anexo B.** Servicios de protección civil y capacitación para LA UTEQ, con su calendario anual.",
         "**Anexo C.** Espacios, días y horarios de uso de instalaciones.",
         "**Anexo D.** Lineamientos de uso de nombres, logotipos y marcas.",
         "**Anexo E.** Formato de consentimiento informado de los alumnos."]),
 ('h3', "Tercera. Compromisos de LA UTEQ"),
 ('ol', ["Revisar el plan de estudios a través del área académica que designe y emitir su aval como programa de educación continua.",
         "Firmar, junto con LA CONSULTORÍA, los diplomas y constancias de los alumnos que acrediten el programa, conforme a la cláusula sexta.",
         "Facilitar las aulas y espacios de práctica señalados en el Anexo C para LOS DIPLOMADOS, en los horarios acordados: matutino, vespertino y sabatino para el de atención prehospitalaria, y sabatino para el de seguridad e higiene.",
         "Facilitar salones para los cursos de capacitación de LA CONSULTORÍA en días y horarios que no interfieran con sus actividades, previa solicitud por escrito.",
         "Dar a LA CONSULTORÍA la información y el acceso necesarios para prestar los servicios del Anexo B.",
         "Designar un responsable de seguimiento conforme a la cláusula octava."]),
 ('h3', "Cuarta. Compromisos de LA CONSULTORÍA"),
 ('ol', ["Impartir LOS DIPLOMADOS conforme al Anexo A, con instructores calificados y el equipo de simulación y práctica necesario.",
         "Prestar a LA UTEQ, sin costo, los servicios del Anexo B: diagnóstico, elaboración o actualización de su Programa Interno de Protección Civil; integración y capacitación anual de sus brigadas; al menos dos simulacros al año; diagnóstico de cumplimiento normativo; y pláticas de cultura de prevención.",
         "Brindar apoyo de atención prehospitalaria en eventos de LA UTEQ con alumnos del diplomado, siempre bajo supervisión de instructores, según el calendario que acuerden LAS PARTES.",
         "Otorgar al personal de LA UTEQ [número] lugares sin costo por curso de capacitación que imparta en sus instalaciones.",
         "Contratar y mantener vigentes los seguros de la cláusula décima primera.",
         "Hacer que sus instructores y alumnos respeten la normatividad interna de LA UTEQ y entregar los espacios limpios y en el mismo estado en que los recibió.",
         "Recabar el consentimiento informado de cada alumno conforme al Anexo E.",
         "Entregar a LA UTEQ, al cierre de cada cuatrimestre, un informe de alumnos, actividades y servicios prestados."]),
 ('h3', "Quinta. Colaboración sin contraprestación económica"),
 ('p', "LAS PARTES acuerdan que este convenio es de colaboración recíproca y beneficio mutuo, y que no genera pago alguno entre ellas. Cada parte cumple sus compromisos con sus propios recursos: LA UTEQ con su aval académico y el uso de sus instalaciones, y LA CONSULTORÍA con los servicios del Anexo B, el apoyo médico en eventos y los lugares de capacitación de la cláusula cuarta. Ninguna de LAS PARTES podrá exigir a la otra pago, renta o cuota por las actividades de este convenio."),
 ('h3', "Sexta. Diplomas y constancias"),
 ('p', "Los diplomas llevarán los nombres y logotipos de LAS PARTES y de GERALDMED y la leyenda: «Programa de educación continua avalado por la Universidad Tecnológica de Querétaro. No cuenta con Reconocimiento de Validez Oficial de Estudios». Sólo se emitirán a los alumnos que acrediten el programa según sus criterios de evaluación. LAS PARTES podrán explorar, en un convenio posterior, la obtención del reconocimiento de validez oficial del programa."),
 ('h3', "Séptima. Calidad académica"),
 ('p', "LA UTEQ podrá revisar en cualquier momento el desarrollo del programa, los perfiles de los instructores y los resultados de evaluación, y hacer recomendaciones por escrito que LA CONSULTORÍA atenderá en un plazo razonable."),
 ('h3', "Octava. Comisión de seguimiento"),
 ('p', "Cada parte designa un responsable: por LA UTEQ, [nombre y cargo]; por LA CONSULTORÍA, [nombre y cargo]. Se reunirán al menos una vez por cuatrimestre para planear, dar seguimiento y resolver lo no previsto, y levantarán minuta de cada reunión."),
 ('h3', "Novena. Propiedad intelectual"),
 ('p', "El plan de estudios, los materiales didácticos y los instrumentos de evaluación de LOS DIPLOMADOS, así como la marca GERALDMED, son propiedad de LA CONSULTORÍA o de quien ésta designe. Los documentos que LA CONSULTORÍA elabore para LA UTEQ en cumplimiento del Anexo B, incluido su Programa Interno de Protección Civil, serán propiedad de LA UTEQ. Lo que LAS PARTES desarrollen en conjunto será de ambas, en la proporción que acuerden por escrito."),
 ('h3', "Décima. Uso de nombres y logotipos"),
 ('p', "Ninguna de LAS PARTES podrá usar el nombre, logotipo o marca de la otra sin su autorización previa y por escrito para cada pieza de difusión, conforme al Anexo D. Este convenio no otorga licencia general de uso de marca."),
 ('h3', "Décima primera. Seguros y responsabilidad"),
 ('p', "LA CONSULTORÍA contratará y mantendrá vigentes, durante todo el convenio: (a) un seguro de responsabilidad civil que cubra daños a terceros y a las instalaciones de LA UTEQ, en el que LA UTEQ figure como asegurado adicional; y (b) un seguro de accidentes personales para sus alumnos que cubra todas las prácticas del programa. Entregará a LA UTEQ copia de los certificados antes del inicio de cada grupo. LA CONSULTORÍA responderá por los daños que sus instructores o alumnos causen a las instalaciones y bienes de LA UTEQ."),
 ('h3', "Décima segunda. Relación laboral"),
 ('p', "El personal que cada parte asigne a este convenio seguirá bajo la dirección y dependencia de quien lo contrató. No se crea relación laboral alguna entre el personal de una parte y la otra, ni la otra será considerada patrón sustituto o solidario."),
 ('h3', "Décima tercera. Seguridad y normatividad interna"),
 ('p', "Los instructores y alumnos de LA CONSULTORÍA respetarán el reglamento interno, las disposiciones de seguridad y los horarios de LA UTEQ. LA UTEQ podrá negar el acceso a quien incumpla dichas disposiciones, informando a LA CONSULTORÍA."),
 ('h3', "Décima cuarta. Confidencialidad y datos personales"),
 ('p', "LAS PARTES guardarán confidencialidad sobre la información que reciban con ese carácter. Cada parte es responsable de los datos personales que recabe y los tratará conforme a la legislación aplicable en la materia y a su aviso de privacidad. Sólo se compartirán los datos estrictamente necesarios para cumplir este convenio."),
 ('h3', "Décima quinta. Vigencia"),
 ('p', "Este convenio entrará en vigor a la fecha de su firma y tendrá una vigencia de [dos] años. Podrá renovarse por acuerdo escrito de LAS PARTES."),
 ('h3', "Décima sexta. Modificaciones"),
 ('p', "Cualquier modificación se hará por escrito mediante convenio modificatorio firmado por LAS PARTES."),
 ('h3', "Décima séptima. Terminación anticipada"),
 ('p', "Cualquiera de LAS PARTES podrá darlo por terminado mediante aviso por escrito con [sesenta] días naturales de anticipación. En ese caso, los grupos en curso concluirán su cuatrimestre en los términos pactados."),
 ('h3', "Décima octava. Rescisión"),
 ('p', "El incumplimiento de las obligaciones de este convenio, no corregido dentro de los [treinta] días naturales siguientes a la notificación por escrito de la otra parte, será causa de rescisión, sin perjuicio de los grupos en curso."),
 ('h3', "Décima novena. Caso fortuito o fuerza mayor"),
 ('p', "Ninguna de LAS PARTES será responsable por el incumplimiento derivado de caso fortuito o fuerza mayor. Las actividades se reanudarán cuando desaparezca la causa, en los términos que acuerden LAS PARTES."),
 ('h3', "Vigésima. Solución de controversias"),
 ('p', "LAS PARTES resolverán de común acuerdo, a través de la comisión de seguimiento, cualquier controversia sobre la interpretación o cumplimiento de este convenio. De no lograrlo, se someterán a la jurisdicción de los tribunales competentes de la ciudad de Santiago de Querétaro, Qro., renunciando al fuero que pudiera corresponderles por razón de su domicilio presente o futuro."),
 ('h3', "Vigésima primera. Cesión"),
 ('p', "Ninguna de LAS PARTES podrá ceder los derechos y obligaciones de este convenio sin autorización previa y por escrito de la otra. Cuando se constituya la persona moral GERALDMED, LA CONSULTORÍA podrá solicitar a LA UTEQ la cesión de los derechos y obligaciones relativos al diplomado mediante convenio modificatorio. Los servicios de protección civil del Anexo B seguirán a cargo de LA CONSULTORÍA o de quien cuente con los registros correspondientes."),
 ('p', "Leído el presente convenio y enteradas LAS PARTES de su contenido y alcance, lo firman por duplicado en Santiago de Querétaro, Qro., el [día] de [mes] de [año]."),
 ('firmas', [("Por LA UTEQ", "[Nombre] · [Rector(a)]"), ("Por LA CONSULTORÍA", "[Nombre] · [Representante legal]"), ("Testigo por LA UTEQ", "[Nombre y cargo]"), ("Testigo por LA CONSULTORÍA", "[Nombre y cargo]")]),
]

# ---------------- HTML ----------------
CSS = re.search(r'CSS = """(.*?)"""', open('armar.py').read(), re.S).group(1)
CSS += """
.aviso { border-left: 3pt solid #1C7ED6; background: #EEF3FA; padding: 5pt 8pt; margin: .2cm 0 .3cm; font-size: 10.5pt; page-break-inside: avoid; }
.campo { display: grid; grid-template-columns: 6.2cm 1fr; gap: 6pt; align-items: end; margin: 5pt 0; font-size: 10.5pt; }
.campo span { border-bottom: .8pt solid #555; height: 14pt; }
.campos { display: grid; grid-template-columns: 1fr 1fr; column-gap: 14pt; }
.campos .full { grid-column: 1 / -1; }
.casilla { margin: 5pt 0; padding-left: 18pt; position: relative; }
.casilla::before { content: ''; position: absolute; left: 0; top: 2pt; width: 10pt; height: 10pt; border: 1pt solid #1F2A5C; }
.firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 34pt 30pt; margin-top: 1.2cm; page-break-inside: avoid; }
.firmas div { border-top: 1pt solid #1b1f2e; padding-top: 4pt; text-align: center; font-size: 10pt; }
.firmas b { display: block; color: #1F2A5C; }
.ph { background: #FFF4C2; }
table { page-break-inside: auto; } tr { break-inside: avoid; }
ol, ul { margin-top: 2pt; } ol li, ul li { margin-bottom: 3pt; }
h3 { break-after: avoid; }
"""

def fmt(t):
    t = E(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'(\[[^\]]+\])', r'<span class="ph">\1</span>', t)
    return t

def a_html(bloques, titulo):
    o = []
    for b in bloques:
        k = b[0]
        if k == 'portada':
            datos = "".join(f"<b>{E(a)}</b><span>{fmt(v)}</span>" for a, v in b[3])
            libra = os.path.exists('libra.jpg')
            logos = '<div style="display:flex;gap:1.2cm;align-items:center;justify-content:center"><img src="geraldmed.jpg" alt="GERALDMED" style="width:4.6cm;height:4.6cm"><img src="libra.jpg" alt="Consultoría Libra" style="height:5.4cm;width:auto"></div>' if libra else '<img src="geraldmed.jpg" alt="GERALDMED" style="width:5.2cm;height:5.2cm;margin-top:0">'
            o.append(f"""<section class="portada">{logos}
<div class="u">{b[4] if len(b) > 4 and isinstance(b[4], str) else ("CONSULTORÍA LIBRA · GERALDMED" if libra else "GERALDMED · ESCUELA DE ATENCIÓN MÉDICA PREHOSPITALARIA")}</div>
<div class="tit"><h1>{E(b[1])}</h1><div class="n">{E(b[2])}</div></div><div class="datos">{datos}</div></section>""")
        elif k == 'h2': o.append(f"<h2>{fmt(b[1])}</h2>")
        elif k == 'h3': o.append(f"<h3>{fmt(b[1])}</h3>")
        elif k == 'p': o.append(f"<p>{fmt(b[1])}</p>")
        elif k == 'aviso': o.append(f"<div class='aviso'>{fmt(b[1])}</div>")
        elif k in ('ul', 'ol'): o.append(f"<{k}>" + "".join(f"<li>{fmt(x)}</li>" for x in b[1]) + f"</{k}>")
        elif k == 'tabla':
            o.append("<table><tr>" + "".join(f"<th>{E(c)}</th>" for c in b[1]) + "</tr>" + "".join("<tr>" + "".join(f"<td>{fmt(c)}</td>" for c in f) + "</tr>" for f in b[2]) + "</table>")
        elif k == 'campos':
            o.append("<div class='campos'>" + "".join(f"<div class='campo {'full' if w == 1 else ''}'>{E(a)}<span></span></div>" for a, w in b[1]) + "</div>")
        elif k == 'casillas': o.append("".join(f"<div class='casilla'>{fmt(x)}</div>" for x in b[1]))
        elif k == 'firmas': o.append("<div class='firmas'>" + "".join(f"<div><b>{E(r)}</b>{fmt(n)}</div>" for r, n in b[1]) + "</div>")
        elif k == 'salto': o.append("<div style='page-break-after:always'></div>")
    return f"<!doctype html><html lang='es'><head><meta charset='utf-8'><title>{E(titulo)}</title><style>{CSS}</style></head><body>{''.join(o)}</body></html>"

# ---------------- DOCX ----------------
def runs(par, t, size=None, color=None, bold=False):
    for i, parte in enumerate(re.split(r'\*\*', t)):
        if not parte: continue
        r = par.add_run(parte); r.bold = bold or (i % 2 == 1)
        if size: r.font.size = Pt(size)
        if color: r.font.color.rgb = color

def borde_inferior(par):
    pPr = par._p.get_or_add_pPr(); b = OxmlElement('w:pBdr'); bt = OxmlElement('w:bottom')
    bt.set(qn('w:val'), 'single'); bt.set(qn('w:sz'), '6'); bt.set(qn('w:color'), '1C7ED6'); b.append(bt); pPr.append(b)

def a_docx(bloques, ruta):
    d = Document()
    s = d.sections[0]; s.page_width, s.page_height = Cm(21.59), Cm(27.94)
    for m in ('left_margin', 'right_margin'): setattr(s, m, Cm(2.3))
    s.top_margin = s.bottom_margin = Cm(2.2)
    st = d.styles['Normal']; st.font.name = 'Calibri'; st.font.size = Pt(11)
    st.element.rPr.rFonts.set(qn('w:eastAsia'), 'Calibri')
    for b in bloques:
        k = b[0]
        if k == 'portada':
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.add_run().add_picture('geraldmed.jpg', width=Cm(5))
            if os.path.exists('libra.jpg'): p.add_run('      '); p.add_run().add_picture('libra.jpg', height=Cm(5.6))
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; runs(p, "GERALDMED · ESCUELA DE ATENCIÓN MÉDICA PREHOSPITALARIA", 11, NAVY, True)
            for _ in range(3): d.add_paragraph()
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; runs(p, b[1], 22, NAVY, True)
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; runs(p, b[2], 13)
            for _ in range(4): d.add_paragraph()
            t = d.add_table(rows=0, cols=2)
            for a, v in b[3]:
                c = t.add_row().cells; runs(c[0].paragraphs[0], a, 10, NAVY, True); runs(c[1].paragraphs[0], v, 10)
            d.add_page_break()
        elif k == 'h2':
            p = d.add_paragraph(); runs(p, b[1], 15, NAVY, True); borde_inferior(p); p.paragraph_format.space_before = Pt(12); p.paragraph_format.keep_with_next = True
        elif k == 'h3':
            p = d.add_paragraph(); runs(p, b[1], 12, NAVY, True); p.paragraph_format.space_before = Pt(8); p.paragraph_format.keep_with_next = True
        elif k in ('p', 'aviso'):
            p = d.add_paragraph(); runs(p, b[1]); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            if k == 'aviso': p.paragraph_format.left_indent = Cm(.5)
        elif k in ('ul', 'ol'):
            for x in b[1]: runs(d.add_paragraph(style='List Bullet' if k == 'ul' else 'List Number'), x)
        elif k == 'tabla':
            t = d.add_table(rows=1, cols=len(b[1])); t.style = 'Table Grid'; t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for i, c in enumerate(b[1]): runs(t.rows[0].cells[i].paragraphs[0], c, 10, None, True)
            for f in b[2]:
                cs = t.add_row().cells
                for i, c in enumerate(f): runs(cs[i].paragraphs[0], c, 10)
            d.add_paragraph()
        elif k == 'campos':
            for a, w in b[1]: runs(d.add_paragraph(), f"{a}: ______________________________________________")
        elif k == 'casillas':
            for x in b[1]: runs(d.add_paragraph(), "☐  " + x)
        elif k == 'firmas':
            d.add_paragraph(); t = d.add_table(rows=0, cols=2)
            fs = b[1]
            for i in range(0, len(fs), 2):
                cs = t.add_row().cells
                for j, (r, n) in enumerate(fs[i:i + 2]):
                    p = cs[j].paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    runs(p, "\n\n\n______________________________\n", 10); runs(p, r + "\n", 10, NAVY, True); runs(p, n, 10)
        elif k == 'salto': d.add_page_break()
    d.save(ruta)

if __name__ == "__main__":
  for nombre, bl, tit in [("Libra_Guia_Seguros", SEGUROS, "Seguros para Consultoría Libra"),
                        ("Libra_GERALDMED_Consentimiento_Informado", CONSENT, "Consentimiento informado"),
                        ("Libra_UTEQ_Convenio_Borrador", CONVENIO, "Convenio UTEQ - Consultoría Libra")]:
    open(nombre + ".html", "w").write(a_html(bl, tit))
    a_docx(bl, nombre + ".docx")
    print(nombre)
