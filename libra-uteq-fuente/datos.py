# Plan de estudios TAMP Nivel Básico — datos únicos para temario, resumen y presentación.
# Cada módulo: (clave, nombre, horas teoría, horas práctica, objetivo, [(unidad, [temas])], práctica, nuevo)

PROGRAMA = "Técnico en Atención Médica Prehospitalaria"
NIVEL = "Nivel Básico"
MESES = 16
SEMANAS = 15  # por cuatrimestre

_CUATRIS = [
  ("I", "Fundamentos, signos vitales y soporte vital", [
    ("Sistema de Emergencias Médicas, marco legal y ética", 20, 5,
     "Ubicar el papel del TAMP dentro del Sistema de Emergencias Médicas y actuar dentro del marco legal y ético mexicano.",
     [("El TAMP y el SEM", ["Evolución de la atención prehospitalaria en México", "Definición, niveles (básico, intermedio, avanzado), alcances y limitaciones", "Componentes del SEM, 911, centro regulador y tipos de unidades", "Coordinación interinstitucional (Cruz Roja, Protección Civil, ERUM, hospitales)"]),
      ("Marco legal", ["NOM-034-SSA3-2013 · Atención médica prehospitalaria", "NOM-004-SSA3-2012 · Expediente clínico", "NOM-087-SEMARNAT-SSA1-2002 · Residuos peligrosos biológico-infecciosos", "Responsabilidad profesional: negligencia, impericia, imprudencia y abandono"]),
      ("Ética y documentación", ["Consentimiento informado y rechazo de atención", "Confidencialidad y protección de datos del paciente", "Preservación de indicios en escena del crimen", "Llenado del FRAP (Formato de Registro de Atención Prehospitalaria)"])],
     "Llenado de FRAP con casos simulados; dramatización de rechazo de atención.", False),
    ("Primeros auxilios", 12, 18,
     "Dominar las acciones básicas de auxilio que son la base de toda la atención prehospitalaria.",
     [("Principios", ["¿Qué son los primeros auxilios? Principios de acción: proteger, avisar y socorrer", "Cómo reconocer una emergencia y una urgencia", "Activación del 911 y qué información dar", "El botiquín: contenido y uso"]),
      ("Atención básica", ["Desobstrucción de la vía aérea (adulto, niño y lactante)", "RCP comunitaria y uso del DEA de acceso público", "Heridas, hemorragias y vendajes básicos", "Quemaduras, fracturas y esguinces: inmovilización improvisada", "Desmayo, convulsión, intoxicación y golpe de calor: qué hacer mientras llega la ayuda", "Posición de recuperación"])],
     "Circuito de primeros auxilios con maniquíes, vendas, férulas y sangre artificial.", False),
    ("Anatomía, fisiología y terminología médica", 45, 10,
     "Reconocer la estructura y función normal del cuerpo para identificar lo anormal en el paciente.",
     [("Bases", ["Terminología médica", "Posición, planos, ejes, cavidades y regiones anatómicas"]),
      ("Sistemas", ["Respiratorio: mecánica ventilatoria, intercambio gaseoso, saturación", "Cardiovascular: corazón, sistema de conducción, vasos, gasto cardíaco y perfusión", "Neurológico: encéfalo, médula, sistema nervioso autónomo", "Musculoesquelético y tegumentario", "Endocrino y páncreas: insulina, glucagón y regulación de la glucosa", "Digestivo y renal: equilibrio de líquidos y electrolitos", "Reproductor femenino y masculino"]),
      ("Fisiopatología esencial", ["Perfusión e hipoperfusión", "Metabolismo aerobio y anaerobio", "Regulación de la presión arterial"])],
     "Modelos anatómicos y simuladores; identificación de referencias anatómicas en compañeros.", False),
    ("Signos vitales y monitoreo del paciente", 10, 25,
     "Tomar, interpretar y registrar signos vitales con precisión, en cualquier paciente y en cualquier escenario.",
     [("Signos vitales", ["Frecuencia y ritmo cardíaco: pulsos central y periférico", "Frecuencia y patrón respiratorio", "Presión arterial manual (auscultatoria y palpatoria) y automática; errores frecuentes", "Saturación de oxígeno: uso del oxímetro y sus limitaciones", "Temperatura", "Glucemia capilar con glucómetro"]),
      ("Valoración complementaria", ["Llenado capilar, color, temperatura y humedad de la piel", "Pupilas", "Escala de dolor", "Estado de conciencia: AVDI y escala de coma de Glasgow"]),
      ("Interpretación", ["Valores de referencia por edad: neonato, lactante, niño, adulto y adulto mayor", "Valores en la embarazada", "Tendencias: por qué se toman varias veces", "Registro en el FRAP"])],
     "Toma de signos vitales en cada sesión práctica de TODO el programa, con bitácora firmada por el instructor.", False),
    ("Seguridad, bioseguridad y valoración del paciente", 25, 20,
     "Evaluar la escena y al paciente con un método ordenado y repetible, sin exponerse a riesgos.",
     [("Seguridad", ["Evaluación de la escena: riesgos, escena segura e insegura", "Equipo de protección personal y precauciones estándar", "Cadena epidemiológica, lavado de manos y desinfección de equipo", "Bienestar del TAMP: estrés, fatiga y enfermedades ocupacionales"]),
      ("Valoración", ["Impresión general", "Evaluación primaria XABCDE", "Historia: SAMPLE y OPQRST", "Evaluación secundaria cefalocaudal y reevaluación", "Decisión de traslado y prioridad"])],
     "Estaciones de valoración completa con cronómetro.", False),
    ("Soporte vital básico y vía aérea básica", 20, 30,
     "Mantener la vía aérea, la ventilación y la circulación del paciente en paro o en riesgo de paro.",
     [("Vía aérea básica", ["Valoración de la vía aérea", "Maniobras manuales y aspiración de secreciones", "Cánulas orofaríngeas y nasofaríngeas", "Obstrucción de vía aérea por cuerpo extraño en el paciente inconsciente"]),
      ("Oxigenoterapia", ["Insuficiencia respiratoria: reconocimiento", "Tanques, reguladores y seguridad del oxígeno", "Puntas nasales, mascarilla simple y con reservorio", "Ventilación con bolsa-válvula-mascarilla"]),
      ("Reanimación", ["Reconocimiento del paro y cadena de supervivencia", "RCP de alta calidad en adulto, niño y lactante (guías AHA vigentes)", "Uso del desfibrilador automático externo (DEA)", "RCP con dos rescatadores"])],
     "Maniquíes con retroalimentación de calidad de RCP; DEA de entrenamiento.", False),
    ("Mecánica corporal, movilización y comunicación", 10, 20,
     "Levantar, mover y trasladar pacientes sin lesionarse ni lesionarlos, comunicándose bien con el equipo.",
     [("Movilización", ["Mecánica corporal y prevención de lesiones del TAMP", "Arrastres, levantamientos y transferencias", "Camilla de ambulancia, silla de traslado y camilla rígida"]),
      ("Comunicación y equipo", ["Comunicación con el paciente y la familia", "Trabajo en equipo, liderazgo y comandos de voz", "Comunicación por radio y clave de radio", "Entrega del paciente en el hospital"])],
     "Circuito de levantamiento y traslado con maniquí de cuerpo completo.", False),
  ]),
  ("II", "Trauma y rescate", [
    ("Valoración del paciente de trauma, hemorragias y choque", 25, 20,
     "Detectar y controlar a tiempo lo que mata primero en el trauma: el sangrado y el choque.",
     [("Cinemática", ["Transferencia de energía y leyes de Newton aplicadas", "Trauma cerrado, penetrante y por explosión", "Mecanismos de lesión significativos e índice de sospecha"]),
      ("Hemorragias", ["Hemorragia externa e interna", "Presión directa, vendaje compresivo y empaquetamiento", "Torniquete y agentes hemostáticos"]),
      ("Choque", ["Fisiopatología del choque", "Choque hipovolémico, distributivo, cardiogénico y obstructivo", "Reconocimiento temprano y manejo prehospitalario"])],
     "Control de hemorragias en simulador con sangre artificial; torniquete contra reloj.", False),
    ("Trauma por regiones", 35, 20,
     "Reconocer y manejar lesiones por región anatómica y decidir el destino correcto del paciente.",
     [("Cabeza y columna", ["Lesión cerebral traumática: conmoción y contusión", "Lesión de columna y lesión medular", "Restricción del movimiento espinal (criterios actuales)"]),
      ("Cara, cuello y tórax", ["Lesiones faciales, oculares y del cuello", "Neumotórax, hemotórax, tórax inestable y taponamiento", "Asfixia traumática y heridas aspirantes de tórax"]),
      ("Abdomen y extremidades", ["Lesiones abdominales abiertas y cerradas; evisceración", "Fracturas, luxaciones, esguinces y amputaciones", "Síndrome compartimental"]),
      ("Tejidos blandos y quemaduras", ["Heridas, contusiones y avulsiones", "Quemaduras: clasificación, regla de los nueves y manejo", "Quemaduras eléctricas y químicas"])],
     "Casos simulados por región con moulage.", False),
    ("Inmovilización, férulas y traslado del traumatizado", 10, 20,
     "Inmovilizar y empaquetar al paciente de trauma con la técnica y el equipo adecuados.",
     [("Técnicas", ["Principios de ferulación; férula de tracción", "Vendajes: compresivo, capelina y cabestrillo", "Collarín, camilla rígida, camilla de cuchara y colchón de vacío", "Inmovilización de paciente supino, sentado y de pie", "Retiro de casco"])],
     "Estaciones de inmovilización con evaluación por lista de cotejo.", False),
    ("Fundamentos de extracción vehicular", 10, 25,
     "Asegurar la escena de un choque y extraer al paciente con el método adecuado a su estado.",
     [("Escena vehicular", ["Seguridad en vía: abanderamiento y posición de la unidad", "Riesgos: fuego, combustibles, bolsas de aire, vehículos eléctricos e híbridos", "Estabilización del vehículo (calzas, cuñas, puntales)"]),
      ("Extracción", ["Acceso al paciente: puertas, ventanas y vidrios", "Extracción rápida y extracción con chaleco (KED)", "Coordinación con bomberos y rescate", "Nociones de herramienta hidráulica (conocimiento, no operación)"])],
     "Práctica en vehículo de desecho con equipo de estabilización.", True),
    ("Fundamentos de cuerdas y nudos", 8, 22,
     "Usar cuerdas, nudos y anclajes básicos para asegurar al rescatista y movilizar pacientes en terreno difícil.",
     [("Equipo", ["Tipos de cuerdas: estática y dinámica; cuidado y vida útil", "Mosquetones, cintas y arneses", "Factor de caída y márgenes de seguridad"]),
      ("Técnicas", ["Nudos: as de guía, ocho y sus variantes, ballestrinque, prusik, mariposa, dos medios cotes", "Anclajes básicos", "Sistemas de ventaja mecánica simples (3:1)", "Empaquetamiento en camilla de rescate y descenso de baja pendiente"]),
      ("Rescate vertical", ["Tipos: espacios confinados, estructuras, barrancas y pozos", "Aplicaciones y límites del nivel básico", "Ascenso y descenso con sistemas de cuerda: nociones y seguridad"])],
     "Taller de nudos con evaluación contra reloj; ejercicio en baja pendiente.", True),
    ("Fundamentos de rescate acuático", 10, 20,
     "Reconocer al ahogado y rescatarlo sin convertirse en una segunda víctima.",
     [("Ahogamiento", ["Fisiopatología del ahogamiento", "Cadena de supervivencia del ahogamiento", "Reanimación del paciente ahogado (prioridad a la ventilación)", "Hipotermia asociada"]),
      ("Rescate", ["Secuencia: hablar, lanzar, alcanzar, remar y por último nadar", "Equipo: tubo de rescate, aro, chaleco y tabla", "Rescate en alberca y en agua abierta (ríos, presas)", "Sospecha de lesión de columna en el agua"]),
      ("Aguas rápidas", ["Hidrología básica: corrientes, remolinos, contracorrientes y obstáculos", "Rescate desde la orilla con cuerda de lanzamiento", "Equipo de protección para aguas rápidas", "Riesgos para el rescatista y cuándo no entrar"])],
     "Prácticas en alberca con guardavidas certificado; requiere prueba de nado.", True),
    ("Lesiones deportivas y cobertura de eventos", 12, 23,
     "Cubrir eventos deportivos: atender la lesión en cancha, decidir si el atleta sigue o se traslada y aplicar vendaje funcional.",
     [("Cobertura de eventos", ["Plan médico de un evento deportivo o masivo", "Botiquín de cancha y ubicación del equipo", "Coordinación con organizadores, árbitros y servicios de emergencia", "Criterios de regreso al juego y de traslado"]),
      ("Lesiones frecuentes", ["Esguinces, distensiones y contracturas musculares", "Luxaciones y fracturas en el deporte", "Conmoción cerebral deportiva: reconocimiento y retiro del juego", "Lesiones de rodilla, tobillo, hombro y mano", "Calambres, golpe de calor y deshidratación del atleta", "Muerte súbita en el deporte: DEA en cancha"]),
      ("Fisioterapia básica", ["Manejo agudo de la lesión: protección, reposo relativo, hielo, compresión y elevación", "Tape rígido (vendaje funcional): principios, materiales y técnicas para tobillo, muñeca, dedos y rodilla", "Cinta kinesiológica: cómo funciona, tensiones y aplicaciones básicas", "Contraindicaciones del vendaje y del frío", "Estiramientos y movilización básica; cuándo referir al fisioterapeuta"])],
     "Taller de tape rígido y cinta kinesiológica entre compañeros; cobertura supervisada de un evento deportivo real.", True),
  ]),
  ("III", "Paciente clínico adulto", [
    ("Farmacología básica", 20, 10,
     "Conocer los medicamentos que el TAMP ve en la calle y asistir su administración con seguridad.",
     [("Fundamentos", ["Medicamento, fármaco y presentaciones", "Farmacocinética y farmacodinamia en lo esencial", "Vías de administración", "Los correctos de la administración y errores de medicación"]),
      ("Medicamentos del nivel básico", ["Oxígeno como medicamento", "Glucosa oral", "Ácido acetilsalicílico en dolor torácico (según protocolo)", "Asistencia con inhalador, nitroglicerina y autoinyector de epinefrina del propio paciente", "Medicamentos frecuentes del paciente: insulinas, hipoglucemiantes orales, antihipertensivos y anticoagulantes"])],
     "Talleres de cálculo de dosis y goteo; simulador de venoclisis.", True),
    ("Accesos periféricos, inyección intramuscular y fluidoterapia", 10, 20,
     "Conocer y asistir la canalización periférica, la aplicación intramuscular y el manejo de soluciones, con técnica segura.",
     [("Accesos periféricos", ["Anatomía venosa de miembros superiores", "Material: catéteres, calibres, equipo de venoclisis y fijación", "Técnica de venopunción periférica paso a paso", "Complicaciones: infiltración, flebitis, hematoma y embolia aérea", "Retiro del catéter"]),
      ("Inyección intramuscular", ["Sitios: deltoides, vasto lateral y ventroglúteo", "Técnica, ángulo, volumen máximo por sitio y aspiración", "Complicaciones y cómo evitarlas", "Autoinyector de epinefrina"]),
      ("Fluidoterapia", ["Soluciones cristaloides: tipos y usos", "Cálculo de goteo con normogotero y microgotero", "Reposición de líquidos: cuándo sí y cuándo no (hipotensión permisiva)", "Alcance del nivel básico: bajo protocolo y supervisión médica"])],
     "Brazo de venopunción y almohadillas de inyección; cálculo de goteo con casos.", False),
    ("Vía aérea complicada y dispositivos supraglóticos", 10, 20,
     "Reconocer la vía aérea difícil y asegurarla con dispositivos supraglóticos cuando la básica no alcanza.",
     [("Vía aérea difícil", ["Predictores de vía aérea difícil", "Paciente con trauma facial, obeso, pediátrico y embarazada", "Cuándo la vía aérea básica fracasa"]),
      ("Dispositivos supraglóticos", ["Mascarilla laríngea, i-gel y tubo laríngeo: indicaciones y contraindicaciones", "Técnica de inserción y verificación", "Ventilación con dispositivo y monitoreo", "Complicaciones y cuándo retirar"])],
     "Inserción en maniquí de vía aérea con lista de cotejo.", True),
    ("Electrocardiografía básica y arritmias letales", 18, 12,
     "Colocar el monitor, obtener un trazo confiable y reconocer los ritmos y hallazgos que cambian la decisión de traslado.",
     [("Bases", ["Electrofisiología y sistema de conducción", "Papel electrocardiográfico: ondas, intervalos y segmentos", "Colocación de electrodos: monitoreo de 3 y 5 derivaciones y ECG de 12 derivaciones", "Cálculo de frecuencia y análisis del ritmo"]),
      ("Reconocimiento de ritmos", ["Ritmo sinusal y sus variantes", "Ritmos de paro: fibrilación ventricular, taquicardia ventricular sin pulso, asistolia y actividad eléctrica sin pulso", "Bradiarritmias y bloqueos auriculoventriculares", "Taquiarritmias: fibrilación auricular, taquicardia supraventricular y ventricular"]),
      ("Aplicación", ["Reconocimiento de elevación del ST y activación del código infarto", "Transmisión del trazo al hospital receptor", "Alcance del nivel básico: reconocer y avisar; el tratamiento farmacológico corresponde a niveles superiores"])],
     "Simulador de ritmos y monitor de entrenamiento; colocación de 12 derivaciones entre compañeros.", False),
    ("Urgencias cardiovasculares, hipertensión y EVC", 22, 13,
     "Reconocer y dar manejo inicial a las urgencias cardiovasculares y cerebrovasculares más frecuentes en Querétaro, en especial las del paciente hipertenso.",
     [("Hipertensión arterial", ["Hipertensión arterial sistémica: el paciente crónico", "Urgencia y emergencia hipertensiva: cómo se distinguen", "Daño a órgano blanco: cerebro, corazón, riñón y ojos", "Hipertensión en la embarazada (enlace con gineco-obstetricia)"]),
      ("Otras urgencias cardiovasculares", ["Dolor torácico y síndrome coronario agudo; código infarto", "Insuficiencia cardíaca y edema agudo de pulmón", "Arritmias sintomáticas", "Disección aórtica: sospecha", "Choque cardiogénico"]),
      ("Evento vascular cerebral (EVC)", ["EVC isquémico y hemorrágico; ataque isquémico transitorio", "Escalas de reconocimiento prehospitalario (Cincinnati y similares)", "Hora de inicio de síntomas y ventana de tratamiento", "Código cerebro y traslado al hospital adecuado"])],
     "Casos clínicos simulados con paciente estandarizado y monitor.", False),
    ("Urgencias endocrino-metabólicas y del páncreas", 20, 10,
     "Atender al paciente diabético y metabólico, que es de los más frecuentes en la calle.",
     [("Páncreas y diabetes", ["Páncreas endocrino y exocrino", "Diabetes tipo 1, tipo 2 y gestacional", "Hipoglucemia: reconocimiento y manejo con glucosa oral", "Hiperglucemia, cetoacidosis diabética y estado hiperosmolar", "Pancreatitis aguda: reconocimiento y traslado", "Complicaciones crónicas: pie diabético, infecciones, insuficiencia renal"]),
      ("Otras metabólicas", ["Deshidratación y alteraciones de electrolitos", "Crisis tiroidea e insuficiencia suprarrenal: sospecha", "Paciente con insuficiencia renal y en diálisis"])],
     "Glucometría en cada práctica; casos simulados de hipoglucemia y cetoacidosis.", False),
    ("Otras urgencias clínicas del adulto", 30, 15,
     "Reconocer las demás urgencias médicas frecuentes, dar el manejo inicial y trasladar al lugar correcto.",
     [("Respiratorias", ["Disnea, crisis asmática y EPOC", "Neumonía y embolia pulmonar: sospecha"]),
      ("Neurológicas", ["Estado mental alterado y síncope", "Crisis convulsivas", "Cefalea intensa y signos de alarma neurológicos"]),
      ("Digestivas y renales", ["Dolor abdominal agudo: apendicitis, colecistitis, obstrucción intestinal", "Sangrado de tubo digestivo alto y bajo", "Insuficiencia renal aguda"]),
      ("Otras", ["Reacciones alérgicas y anafilaxia", "Intoxicaciones: alcohol, drogas, medicamentos, organofosforados y monóxido de carbono", "Mordeduras y picaduras, incluida la de alacrán", "Emergencias por calor, frío y rayo", "Sepsis y choque séptico"])],
     "Casos clínicos simulados con paciente estandarizado.", False),
    ("Fundamentos de código mega (megacódigo)", 6, 19,
     "Coordinar una reanimación completa en equipo, con roles claros y sin pausas.",
     [("Reanimación en equipo", ["Roles: líder, compresor, vía aérea, DEA y registro", "Comunicación de ciclo cerrado", "Minimizar pausas en las compresiones", "Integración de DEA, monitor, vía aérea supraglótica y oxígeno"]),
      ("Escenarios", ["Paro presenciado y no presenciado", "Paro en lugar reducido y durante el traslado", "Cuidados posparo y entrega al hospital", "Retroalimentación posevento (debriefing)"])],
     "Escenarios de megacódigo evaluados con lista de cotejo; es examen práctico obligatorio.", True),
  ]),
  ("IV", "Poblaciones especiales y operación", [
    ("Gineco-obstetricia", 28, 17,
     "Atender a la mujer embarazada y en trabajo de parto, y reconocer las urgencias ginecológicas y obstétricas.",
     [("Bases", ["Anatomía y fisiología del aparato reproductor femenino; ciclo menstrual", "Cambios fisiológicos del embarazo", "Gestación: control prenatal y edad gestacional", "Valoración obstétrica: fecha de última menstruación, edad gestacional, altura uterina y frecuencia cardíaca fetal"]),
      ("Urgencias obstétricas", ["Sangrado de la primera mitad: aborto, embarazo ectópico y enfermedad trofoblástica", "Sangrado de la segunda mitad: placenta previa y desprendimiento de placenta", "Preeclampsia, eclampsia y síndrome HELLP", "Crisis convulsivas en la embarazada", "Trauma en la embarazada", "Código mater"]),
      ("Parto", ["Fases del trabajo de parto y preparación del área", "Atención del parto extrahospitalario", "Distocias: prolapso de cordón, circular de cordón, presentación pélvica y distocia de hombros", "Alumbramiento y hemorragia posparto"]),
      ("Ginecología", ["Dolor pélvico agudo: torsión ovárica y quiste roto", "Enfermedad pélvica inflamatoria", "Violencia sexual: atención, contención y NOM-046-SSA2-2005"])],
     "Simulador de parto con distocias; práctica en ambulancia.", False),
    ("Fundamentos de neonatología", 12, 13,
     "Recibir al recién nacido, reanimarlo si lo necesita y trasladarlo con seguridad.",
     [("Recién nacido", ["Adaptación a la vida extrauterina", "Recepción del recién nacido y pinzamiento del cordón", "Valoración APGAR y Silverman-Andersen", "Termorregulación: prevenir la hipotermia"]),
      ("Reanimación neonatal", ["Pasos iniciales", "Ventilación a presión positiva", "Compresiones torácicas en el neonato", "El recién nacido prematuro"]),
      ("Neonato enfermo", ["Hipoglucemia neonatal", "Dificultad respiratoria del recién nacido", "Ictericia y fiebre: signos de alarma", "Traslado neonatal"])],
     "Maniquí neonatal; escenarios de reanimación neonatal.", True),
    ("Paciente clínico pediátrico", 25, 15,
     "Valorar y atender al niño enfermo, ajustando todo a su edad.",
     [("Bases", ["Crecimiento y desarrollo", "Diferencias anatómicas y fisiológicas", "Triángulo de evaluación pediátrica", "Signos vitales por edad y cinta de Broselow", "Comunicación con el niño y sus padres"]),
      ("Urgencias clínicas", ["Respiratorias: bronquiolitis, crup, asma y neumonía", "Diarrea, vómito y deshidratación", "Fiebre y crisis febriles", "Sepsis y meningitis: signos de alarma", "Diabetes y cetoacidosis en el niño", "Intoxicaciones accidentales", "Cardiopatías congénitas: el niño cianótico", "Niños con necesidades especiales de salud"]),
      ("Paro", ["Paro cardiorrespiratorio pediátrico: causas respiratorias primero", "Muerte súbita del lactante"])],
     "Maniquíes pediátricos; casos simulados por grupo de edad.", False),
    ("Trauma pediátrico", 18, 12,
     "Valorar y manejar al niño lesionado, con atención especial al trauma de cráneo y a las lesiones por maltrato.",
     [("Bases", ["Por qué el niño se lesiona distinto: cabeza grande, cuello débil, costillas flexibles y mayor pérdida de calor", "Mecanismos frecuentes: caídas, atropellamiento, choque con o sin silla de auto", "Valoración XABCDE pediátrica y choque compensado (la presión baja es un signo tardío)", "Equipo pediátrico: collarín, almohadilla bajo hombros, inmovilización en la silla de auto y cinta de Broselow"]),
      ("Traumatismo craneoencefálico (TCE)", ["Anatomía del cráneo infantil: fontanelas y suturas", "Escala de Glasgow pediátrica", "Conmoción y contusión cerebral", "Hematoma epidural y subdural; fracturas de cráneo", "Signos de alarma para traslado a un hospital con neurocirugía pediátrica"]),
      ("Edema cerebral e hipertensión intracraneal", ["Cómo se forma el edema cerebral tras el golpe", "Signos: vómito en proyectil, somnolencia, fontanela abombada, pupilas desiguales y tríada de Cushing", "Herniación cerebral: reconocimiento", "Manejo prehospitalario: evitar la hipoxia y la hipotensión, cabeza a 30° y glucosa normal"]),
      ("Síndrome del niño sacudido y maltrato", ["Trauma craneoencefálico por maltrato: el mecanismo de la sacudida", "Datos clave: sangrado subdural, sangrado en la retina y daño cerebral", "Cómo se ve en el lactante: irritabilidad, vómito sin fiebre, convulsiones, pausas respiratorias y fontanela abombada", "Cuando la historia no cuadra con la lesión; moretones en distintas etapas y quemaduras con forma", "Obligación de dar aviso: Procuraduría de Protección de Niñas, Niños y Adolescentes y Ley General de los Derechos de Niñas, Niños y Adolescentes", "Documentar de forma objetiva, sin acusar"]),
      ("Otras lesiones", ["Trauma de tórax y abdomen en el niño", "Fracturas que afectan el cartílago de crecimiento", "Quemaduras en niños: cálculo con la palma de la mano y tabla de Lund-Browder"])],
     "Escenarios con maniquí pediátrico y de lactante: caída de altura, atropellamiento y lactante sacudido; inmovilización en silla de auto.", True),
    ("Trauma geriátrico", 10, 5,
     "Valorar y manejar al adulto mayor lesionado, que se lesiona más con menos energía.",
     [("Adulto mayor lesionado", ["Cambios anatómicos y fisiológicos que cambian el trauma", "Diamante GEMS", "Caídas: la causa número uno", "Fractura de cadera", "Paciente con anticoagulantes: sangrado oculto y trauma de cráneo", "Choque en el adulto mayor: signos engañosos por medicamentos"])],
     "Casos simulados de caídas y fractura de cadera.", False),
    ("Poblaciones especiales", 10, 5,
     "Atender a pacientes que requieren ajustes especiales en la valoración, la comunicación y el traslado.",
     [("Adulto mayor", ["Presentación atípica de enfermedades y polifarmacia", "Delirium y demencia: cómo distinguirlos", "Abuso y descuido del adulto mayor"]),
      ("Otros pacientes", ["Personas con discapacidad física, auditiva, visual o intelectual", "Paciente con trastorno del espectro autista", "Paciente con obesidad: movilización y equipo bariátrico", "Paciente con dependencia de tecnología: oxígeno en casa, traqueostomía, sondas y diálisis", "Paciente terminal y cuidados paliativos; voluntad anticipada", "Víctimas de violencia familiar y de género"])],
     "Dramatización de comunicación y movilización de pacientes con necesidades especiales.", False),
    ("Urgencias psiquiátricas y primeros auxilios psicológicos", 18, 12,
     "Atender con seguridad y respeto al paciente con un trastorno psiquiátrico o en crisis, y dar primeros auxilios psicológicos.",
     [("Bases", ["Salud mental y estigma: el paciente psiquiátrico también es un paciente", "Seguridad de la escena con el paciente en crisis", "Valoración del estado mental", "Causas médicas que parecen psiquiátricas: hipoglucemia, hipoxia, trauma de cráneo, intoxicación y abstinencia"]),
      ("Trastornos psiquiátricos", ["Ansiedad y crisis de pánico", "Depresión", "Trastorno bipolar: episodio de manía", "Esquizofrenia y psicosis", "Consumo de sustancias y síndrome de abstinencia (alcohol y drogas)", "Trastornos de la personalidad: cómo tratar al paciente", "Síntomas somáticos y trastorno conversivo: reconocimiento sin descalificar", "Efectos adversos de psicofármacos: distonía aguda y síndrome neuroléptico maligno"]),
      ("Riesgo suicida y agitación", ["Valoración del riesgo suicida; intento suicida y autolesiones", "Paciente agitado o violento: desescalada verbal", "Sujeción física segura: técnica, monitoreo y riesgo de asfixia posicional", "Coordinación con policía y traslado a unidad psiquiátrica"]),
      ("Primeros auxilios psicológicos", ["Principios: observar, escuchar y conectar", "Protocolo ABCDE: escucha activa, reentrenamiento de la respiración, categorización de necesidades, derivación a redes y psicoeducación", "Atención a familiares, duelo y comunicación de malas noticias", "Primeros auxilios psicológicos en desastres y múltiples víctimas", "Autocuidado del TAMP: estrés agudo y estrés postraumático", "Línea de la Vida y redes de apoyo"]),
      ("Marco legal", ["Consentimiento y capacidad de decisión", "Ingreso involuntario: cuándo procede y quién lo decide", "NOM-025-SSA2-2014 · Atención integral hospitalaria médico-psiquiátrica"])],
     "Dramatización con paciente estandarizado: crisis de pánico, psicosis, riesgo suicida y paciente agitado; práctica de primeros auxilios psicológicos entre compañeros.", False),
    ("Introducción al triage", 5, 4,
     "Entender para qué sirve clasificar pacientes y aplicar los criterios de prioridad en la escena.",
     [("Triage", ["Concepto, objetivos e historia", "Triage prehospitalario, hospitalario y telefónico (911)", "Colores y prioridades", "Triage de un paciente contra triage de muchos", "Introducción al método START"])],
     "Ejercicios de clasificación con tarjetas de casos.", False),
    ("Comando de incidentes e incidentes con múltiples víctimas", 15, 15,
     "Integrarse a un Sistema de Comando de Incidentes y clasificar a muchas víctimas en poco tiempo.",
     [("Sistema de Comando de Incidentes", ["Principios del SCI: mando único, alcance de control y cadena de mando", "Funciones: mando, operaciones, planeación, logística y administración", "Puesto de comando, área de espera y área de concentración de víctimas"]),
      ("Múltiples víctimas", ["Triage START (adultos) y JumpSTART (niños)", "Organización de la escena y flujo de pacientes", "Distribución hospitalaria", "Materiales peligrosos: reconocimiento con la Guía de Respuesta en Caso de Emergencia (GRE)", "Desastres y apoyo psicológico al personal"])],
     "Simulacro de múltiples víctimas con otras instituciones al cierre del programa.", True),
    ("Operación de ambulancia", 4, 6,
     "Preparar y operar la unidad con seguridad, de la llamada a la entrega del paciente.",
     [("Operación", ["Revisión y equipamiento de la unidad", "Fases de la llamada", "Conducción defensiva y dispositivos de emergencia", "Limpieza y desinfección de la unidad"])],
     "Revisión de unidad con lista de cotejo.", False),
  ]),
]

# numera M1..Mn en orden
CUATRIMESTRES = []
_n = 0
for c, nom, mods in _CUATRIS:
    lista = []
    for m in mods:
        _n += 1
        lista.append((f"M{_n}",) + m)
    CUATRIMESTRES.append((c, nom, lista))

PRACTICAS_CAMPO = 200  # horas en ambulancia y urgencias hospitalarias

DEPURADO = [
  ("Disección de pollo y maqueta de sistemas", "No forma ninguna competencia prehospitalaria. Se usan modelos anatómicos y simuladores."),
  ("Signos vitales «con familiares de los alumnos»", "Sin supervisión ni registro. Ahora tienen módulo propio y se toman en cada práctica, con bitácora firmada."),
  ("Historia del ECG", "Se cambia por lo que sirve en la calle: colocar el monitor, obtener el trazo y reconocer ritmos."),
  ("Carbón activado y coloides", "Fuera del alcance del nivel básico y sin uso prehospitalario rutinario."),
  ("Temas repetidos", "Valoración inicial, choque, hemorragias y triage aparecían dos o tres veces. Ahora cada tema vive en un solo lugar."),
  ("Tabla espinal como regla", "Se enseña la restricción del movimiento espinal con criterios actuales; la tabla queda como herramienta de extracción."),
]

NUEVOS = ["Extracción vehicular", "Cuerdas y nudos", "Rescate acuático", "Comando de incidentes y múltiples víctimas", "Código mega (megacódigo)", "Vía aérea complicada y supraglóticos", "Farmacología básica", "Fundamentos de neonatología", "Lesiones deportivas y vendaje funcional", "Trauma pediátrico: TCE, edema cerebral y niño sacudido"]

REFORZADOS = ["Primeros auxilios", "Signos vitales y monitoreo", "Electrocardiografía básica", "Hipertensión y urgencias cardiovasculares", "Diabetes, páncreas y urgencias metabólicas", "Gineco-obstetricia", "Paciente clínico pediátrico", "Urgencias psiquiátricas y primeros auxilios psicológicos"]

def totales():
    t = p = 0
    for _, _, mods in CUATRIMESTRES:
        for m in mods:
            t += m[2]; p += m[3]
    return t, p

# Modalidades (todas presenciales, 9 horas por semana)
# (nombre, días, horario, horas por semana, cuatrimestres, meses, detalle)
MODALIDADES = [
  ("Matutina", "Lunes, miércoles y viernes", "9:00 a 12:00", 9, 4, 16,
   "Empieza después de dejar a los hijos en la escuela (primaria 8:00, preescolar 9:00) y termina antes de recogerlos (12:30)."),
  ("Vespertina", "Lunes, miércoles y viernes", "17:00 a 20:00", 9, 4, 16,
   "Termina con tiempo de sobra para alcanzar el último camión de las 21:30."),
  ("Sabatina", "Sábados", "8:00 a 18:00", 9, 4, 16,
   "9 horas de clase y 1 hora de comida. Para quien trabaja toda la semana."),
]
HORAS_SEMANA = 9

# Calendario por cuatrimestre: (semanas, tipo, texto, [módulos])
# tipo: tema, examen, practica, fuera, remedial, vacaciones, nota
_CIERRE = [("13", "remedial", "Remedial", []), ("14", "remedial", "Extraordinarios", []), ("15–16", "vacaciones", "Vacaciones", [])]
CALENDARIO = [
  ("1", "Fundamentos y trauma", [
    ("1–2", "tema", "Ético-legal y anatomía", ["Sistema de Emergencias Médicas, marco legal y ética", "Anatomía, fisiología y terminología médica"]),
    ("3", "tema", "Primeros auxilios, signos vitales, manejo y valoración del paciente, seguridad y bioseguridad, movilización", ["Primeros auxilios", "Signos vitales y monitoreo del paciente", "Seguridad, bioseguridad y valoración del paciente", "Mecánica corporal, movilización y comunicación"]),
    ("4", "tema", "Soporte vital básico (BLS) y vía aérea", ["Soporte vital básico y vía aérea básica"]),
    ("5", "examen", "Examen", []),
    ("6–8", "tema", "Trauma del adulto, pediátrico y geriátrico", ["Valoración del paciente de trauma, hemorragias y choque", "Trauma por regiones", "Trauma pediátrico", "Trauma geriátrico"]),
    ("9–10", "tema", "Inmovilización, férulas y traslado del traumatizado; lesiones deportivas y cobertura de eventos", ["Inmovilización, férulas y traslado del traumatizado", "Lesiones deportivas y cobertura de eventos"]),
    ("11", "practica", "Práctica", []),
    ("12", "examen", "Examen", []),
  ] + _CIERRE),
  ("2", "Paciente clínico adulto", [
    ("1", "tema", "Farmacología básica · entra la última materia de quien no acreditó extraordinarios", ["Farmacología básica"]),
    ("2", "tema", "Accesos periféricos, inyecciones IM y fluidoterapia", ["Accesos periféricos, inyección intramuscular y fluidoterapia"]),
    ("3", "tema", "EKG básico y arritmias letales", ["Electrocardiografía básica y arritmias letales"]),
    ("4–5", "tema", "Urgencias cardiovasculares, hipertensión y EVC", ["Urgencias cardiovasculares, hipertensión y EVC"]),
    ("6", "examen", "Examen 1", []),
    ("7–8", "tema", "Urgencias endocrino-metabólicas y del páncreas", ["Urgencias endocrino-metabólicas y del páncreas"]),
    ("9", "tema", "Otras urgencias clínicas del adulto", ["Otras urgencias clínicas del adulto"]),
    ("10", "examen", "Examen 2", []),
    ("11", "tema", "Código mega, vía aérea complicada y supraglóticos", ["Fundamentos de código mega (megacódigo)", "Vía aérea complicada y dispositivos supraglóticos"]),
    ("12", "examen", "Examen", []),
  ] + _CIERRE),
  ("3", "Gineco-obstetricia, pediatría y poblaciones especiales", [
    ("1–2", "tema", "Gineco-obstetricia: preeclampsia, eclampsia, convulsiones, gestación y parto · entra la última asignatura de los alumnos no regulares", ["Gineco-obstetricia"]),
    ("3", "examen", "Examen 1", []),
    ("4", "tema", "Fundamentos de neonatología", ["Fundamentos de neonatología"]),
    ("5", "tema", "Pediátrico clínico", ["Paciente clínico pediátrico"]),
    ("6", "examen", "Examen 2", []),
    ("7", "tema", "Poblaciones especiales", ["Poblaciones especiales"]),
    ("8", "tema", "Psiquiatría y primeros auxilios psicológicos", ["Urgencias psiquiátricas y primeros auxilios psicológicos"]),
    ("9", "examen", "Examen 3", []),
    ("10", "tema", "Operación de ambulancia", ["Operación de ambulancia"]),
    ("11", "tema", "Introducción al triage", ["Introducción al triage"]),
    ("12", "examen", "Examen", []),
  ] + _CIERRE),
  ("4", "Incidentes, rescate y prácticas finales", [
    ("1–3", "tema", "Comando de incidentes y manejo de múltiples víctimas; triage START y JumpSTART", ["Comando de incidentes e incidentes con múltiples víctimas"]),
    ("4", "examen", "Examen 1", []),
    ("5", "tema", "Fundamentos de extracción vehicular", ["Fundamentos de extracción vehicular"]),
    ("6", "tema", "Fundamentos de cuerdas y nudos; rescate vertical: tipos y aplicaciones", ["Fundamentos de cuerdas y nudos"]),
    ("7", "tema", "Fundamentos de rescate acuático y aguas rápidas", ["Fundamentos de rescate acuático"]),
    ("8", "examen", "Examen 2", []),
    ("9", "fuera", "Práctica: simulacro de múltiples víctimas", []),
    ("10", "fuera", "Práctica: extracción vehicular", []),
    ("11", "fuera", "Práctica final: rescate acuático, comando de incidentes, cuerdas y nudos", []),
    ("12–13", "practica", "Prácticas finales y revisión de proyecto", []),
    ("14", "remedial", "Remedial (los demás siguen con prácticas finales)", []),
    ("15", "remedial", "Extraordinarios (los demás siguen con prácticas finales)", []),
    ("16", "remedial", "Última materia", []),
    ("", "nota", "Graduación", []),
  ]),
]

def n_semanas(r):
    if not r:
        return 0
    a = r.replace("–", "-").split("-")
    return int(a[-1]) - int(a[0]) + 1

MODULOS = {m[1]: m for _, _, ms in CUATRIMESTRES for m in ms}

def horas_clase():
    return sum(n_semanas(r) * HORAS_SEMANA for _, _, ws in CALENDARIO for r, t, _, _ in ws if t in ("tema", "examen", "practica", "fuera"))

PENDIENTES = ["Reglamento", "Plantilla docente", "Pagos (inscripción y colegiaturas)", "Uniforme", "Prácticas en hospital", "Prácticas en ambulancia"]

# Modelo pedagógico: (principio, autor, qué hacemos)
PEDAGOGIA = [
  ("Aprendizaje de adultos (andragogía)", "Knowles, Holton y Swanson, The Adult Learner",
   "El adulto aprende lo que le sirve hoy y desde su experiencia. Cada clase arranca con un caso real de la calle, no con una definición."),
  ("Aula invertida", "Bergmann y Sams, Flip Your Classroom (2012)",
   "Cápsulas cortas de repaso en el teléfono para llegar a clase con la idea vista; el tiempo en la escuela se usa sobre todo para practicar."),
  ("Carga cognitiva", "Sweller (1988); Mayer, Multimedia Learning",
   "Cápsulas de 10 a 15 minutos con una sola idea, imagen y voz. Nada de diapositivas llenas de texto."),
  ("Práctica espaciada", "Cepeda y colaboradores (2006)",
   "Tres sesiones de 3 horas por semana retienen más que una sola larga. Lo importante (RCP, signos vitales, valoración) vuelve una y otra vez."),
  ("Práctica de recuperación", "Roediger y Karpicke (2006); Brown, Roediger y McDaniel, Make It Stick (2014)",
   "Cada clase abre con 5 preguntas rápidas de lo anterior. Recordar es lo que fija; releer no."),
  ("Práctica deliberada y dominio", "Ericsson y colaboradores (1993); Bloom, Learning for Mastery (1968)",
   "Las destrezas se practican por estaciones con corrección inmediata y se repiten hasta dominarlas, no hasta que se acaba la hora."),
  ("Aprendizaje experiencial", "Kolb, Experiential Learning (1984)",
   "Caso, práctica, análisis en grupo de lo que pasó (debriefing) y aplicación al siguiente caso."),
  ("Evaluación por niveles", "Miller, Academic Medicine (1990)",
   "Sabe, sabe cómo, lo demuestra en estaciones (ECOE) y lo hace en las prácticas de campo."),
]

SESIONES = [
  ("Matutina y vespertina · 3 horas", [("9:00 · 17:00", "Preguntas rápidas de la clase anterior"), ("9:15 · 17:15", "Caso real y teoría clave"), ("10:00 · 18:00", "Pausa"), ("10:10 · 18:10", "Estaciones de práctica"), ("11:40 · 19:40", "Análisis del caso y cierre"), ("12:00 · 20:00", "Salida puntual")]),
  ("Sabatina · 9 horas", [("8:00", "Preguntas rápidas y caso real"), ("8:30", "Teoría clave"), ("10:00", "Pausa"), ("10:15", "Estaciones de práctica"), ("13:00", "Comida"), ("14:00", "Escenarios integradores"), ("16:15", "Pausa"), ("16:30", "Práctica de destrezas y análisis de casos"), ("18:00", "Salida puntual")]),
]

FAMILIA = [
  "Salida puntual siempre: la clase no se alarga.",
  "Nada de tareas pesadas: sólo cápsulas cortas de repaso en el teléfono, a la hora que cada quien pueda.",
  "Exámenes cortos a lo largo del cuatrimestre en lugar de uno enorme al final, con remedial y extraordinario para no perder el cuatrimestre.",
  "Clases perdidas: la teoría queda grabada y la práctica se repone con el otro grupo entre semana, que lleva los mismos días.",
  "Recesos alineados con las vacaciones del calendario escolar de la SEP.",
  "Prácticas especiales (alberca, vehículo, simulacro) avisadas con un mes de anticipación.",
]
