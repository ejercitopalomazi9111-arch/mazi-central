# Diplomado en Seguridad, Higiene y Salud Ocupacional — datos únicos
NOMBRE = "Diplomado en Seguridad, Higiene y Salud Ocupacional"
HORAS_SESION = 8
# (mes, nombre del módulo, [(sesión, título, normas, objetivo, [temas], práctica, evidencia)])
from sh_modulos import MODULOS, PRACTICA_MODULO
MESES = len(MODULOS)
N_SES = sum(len(m[2]) for m in MODULOS)
SABADOS = N_SES + MESES
HT = SABADOS * 8
DURACION_MESES = 8

SESION = [("8:00", "Bienvenida y 5 preguntas de repaso de la sesión anterior"), ("8:15", "Caso detonador: un accidente o hallazgo real"), ("8:45", "Bloque teórico 1"), ("9:45", "Descanso"), ("10:00", "Taller práctico 1"), ("11:30", "Pausa activa"), ("11:40", "Bloque teórico 2"), ("12:40", "Comida"), ("13:40", "Práctica de campo o simulación"), ("15:10", "Descanso"), ("15:25", "Caso integrador por equipos"), ("16:30", "Evaluación corta y cierre"), ("17:00", "Salida puntual")]

FUERA = [("NOM-003-STPS-1999", "Plaguicidas y fertilizantes"), ("NOM-007-STPS-2000", "Maquinaria y equipo agrícola"), ("NOM-008-STPS-2013", "Aprovechamiento forestal"), ("NOM-016-STPS-2001", "Ferrocarriles"), ("NOM-023-STPS-2012", "Minas"), ("NOM-032-STPS-2008", "Minas de carbón")]

TABLA_IMAGEN = [  # correcciones a la tabla de normas que se recibió
 ("NOM-006-STPS-2014", "NOM-006-STPS-2023", "Publicada en el DOF el 7 de marzo de 2024; sustituyó a la de 2014."),
 ("NOM-017-STPS-2008", "NOM-017-STPS-2024", "Publicada en el DOF el 28 de marzo de 2025; vigente desde el 28 de septiembre de 2025."),
 ("NOM-018-STPS-2000", "NOM-018-STPS-2015", "La versión vigente adopta el Sistema Globalmente Armonizado."),
 ("NOM-022-STPS-2008", "NOM-022-STPS-2015", "Versión vigente de electricidad estática."),
 ("NOM-010-STPS-1999", "NOM-010-STPS-2014", "La de 2014 es la vigente para agentes químicos."),
 ("(no aparece)", "NOM-035-STPS-2018", "Factores de riesgo psicosocial: obligatoria y de las más revisadas."),
 ("(no aparece)", "NOM-036-1-STPS-2018", "Ergonomía en el manejo manual de cargas."),
 ("(no aparece)", "NOM-037-STPS-2023", "Teletrabajo; publicada en el DOF el 8 de junio de 2023."),
 ("(no aparece)", "NOM-034-STPS-2016", "Acceso y actividades de trabajadores con discapacidad."),
]

MERCADO = [
 ("Tec de Monterrey (virtual)", "112 h", "En línea", "$60,190", "Módulos de 16 h"),
 ("UAQ · Facultad de Enfermería", "150 h", "En línea, entre semana 19-21 h", "$15,000 (externos)", "15 semanas"),
 ("ITPE", "120 h", "En vivo en línea", "No publicado", ""),
 ("Anáhuac Veracruz", "108 h", "Híbrido, sábados 9-15 h", "No publicado", "Módulos por grupos de NOM"),
 ("Coparmex Jalisco", "120 h", "Presencial y virtual", "No publicado", "44 h de análisis de NOM"),
 ("Impulso Agencia", "120 h", "No especificado", "No publicado", "Aval de una universidad privada y 12 constancias DC-3"),
 ("Inspeccion.com.mx", "170 h", "En vivo en línea", "No publicado", "Incluye espacios confinados y alturas"),
]

PERFIL_EGRESO = [
 "Determina qué normas aplican a un centro de trabajo y arma su matriz legal.",
 "Elabora el diagnóstico de seguridad y salud y su programa preventivo.",
 "Identifica peligros, evalúa riesgos y propone controles siguiendo la jerarquía de controles.",
 "Organiza la comisión de seguridad e higiene e investiga accidentes hasta su causa raíz.",
 "Prepara planes de emergencia, brigadas y simulacros, en coordinación con protección civil.",
 "Autoriza y supervisa trabajos críticos: altura, espacios confinados, eléctricos y en caliente.",
 "Mide ruido, iluminación y estrés térmico, y planea evaluaciones de agentes químicos.",
 "Aplica la NOM-035 y evalúa riesgos ergonómicos.",
 "Da primeros auxilios ante los riesgos de cada norma y organiza la brigada.",
 "Diseña o audita almacenes de sustancias químicas y de residuos peligrosos, con su documentación para auditoría.",
 "Aplica bloqueo y etiquetado de energías (LOTO) y administra equipos sujetos a presión.",
 "Integra todo en un sistema de gestión y lo audita.",
]
