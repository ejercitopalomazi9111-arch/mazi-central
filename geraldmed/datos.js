// GERALDMED Central — datos clínicos de referencia (uso educativo / entrenamiento).
// Verificar siempre contra el protocolo institucional y la guía vigente antes de administrar.
// Operado por Consultoría Libra para el programa TAMP de GERALDMED.

window.BIBLIO = [
 "American Heart Association. (2025). Guías de la AHA para RCP y ACE 2025. Circulation, 152(16, Supl. 2).",
 "NAEMT. (2023). PHTLS: Soporte Vital de Trauma Prehospitalario (10.ª ed.). Jones & Bartlett.",
 "NAEMT. (2024). AMLS: Soporte Vital Médico Avanzado (4.ª ed.). Jones & Bartlett.",
 "NAEMT. (2023). EPC: Atención Pediátrica Prehospitalaria (4.ª ed.). Jones & Bartlett.",
 "AAOS. (2026). Atención del Paciente en Urgencias y su Transporte (13.ª ed.). Jones & Bartlett.",
 "Emergency Care & Safety Institute (ECSI). (2018). Advanced First Aid, CPR, and AED (7.ª ed.). Jones & Bartlett.",
 "Secretaría de Salud. (2014). NOM-034-SSA3-2013, Regulación de los servicios de salud. Atención médica prehospitalaria. DOF.",
 "Secretaría de Salud. (2012). NOM-004-SSA3-2012, Del expediente clínico. DOF.",
 "Secretaría de Salud. (2016). NOM-007-SSA2-2016, Atención de la mujer durante el embarazo, parto y puerperio.",
 "Secretaría de Comunicaciones y Transportes. (2024). Guía de Respuesta en Caso de Emergencia (GRE 2024)."
];
window.SHORT = ["AHA 2025","PHTLS 2023","AMLS 2024","EPC 2023","AAOS 2026","ECSI 2018","NOM-034","NOM-004","NOM-007","GRE 2024"];

// ---- FARMACOPEDIA ----
window.FARMACOS = [
 {n:"Adrenalina (Epinefrina)", fam:"Cardiovascular", esc:["Paro cardiaco","Anafilaxia"], pres:"Ampolleta 1 mg/1 mL (1:1000)",
  dosis:"Paro: 1 mg IV/IO c/3-5 min. Anafilaxia: 0.3-0.5 mg IM en cara anterolateral del muslo, repetir c/5-15 min.",
  peso:"Pediátrico paro: 0.01 mg/kg IV/IO. Anafilaxia: 0.01 mg/kg IM (máx 0.3 mg).", via:"IV / IO / IM",
  ind:"Paro cardiorrespiratorio, anafilaxia, bradicardia refractaria.", ref:[0,1,3]},
 {n:"Amiodarona", fam:"Cardiovascular", esc:["Paro cardiaco","Arritmias"], pres:"Ampolleta 150 mg/3 mL",
  dosis:"FV / TV sin pulso: 300 mg IV/IO en bolo; 2.ª dosis 150 mg.",
  peso:"Pediátrico: 5 mg/kg IV/IO en bolo (puede repetir hasta 3 dosis).", via:"IV / IO",
  ind:"FV / TV sin pulso que persiste tras desfibrilación.", ref:[0]},
 {n:"Atropina", fam:"Cardiovascular", esc:["Bradicardia","Intoxicación"], pres:"Ampolleta 1 mg/1 mL",
  dosis:"Bradicardia sintomática: 1 mg IV c/3-5 min, dosis máxima total 3 mg.",
  peso:"Pediátrico: 0.02 mg/kg IV (mínimo 0.1 mg).", via:"IV / IO",
  ind:"Bradicardia sintomática, intoxicación por organofosforados.", ref:[0,2]},
 {n:"Adenosina", fam:"Cardiovascular", esc:["Arritmias"], pres:"Ampolleta 6 mg/2 mL",
  dosis:"TSVP: 6 mg IV rápido con lavado; si no revierte, 12 mg; puede repetir 12 mg.",
  peso:"Pediátrico: 0.1 mg/kg (máx 6 mg) y luego 0.2 mg/kg (máx 12 mg).", via:"IV rápido",
  ind:"Taquicardia supraventricular paroxística estable, de complejo estrecho.", ref:[0]},
 {n:"Ácido acetilsalicílico (AAS)", fam:"Cardiovascular", esc:["Dolor torácico"], pres:"Tableta 300 mg",
  dosis:"SICA: 160-300 mg vía oral, masticada, lo antes posible.", peso:"No de rutina en pediatría.", via:"VO masticada",
  ind:"Sospecha de síndrome coronario agudo sin alergia ni sangrado activo.", ref:[2,4]},
 {n:"Nitroglicerina", fam:"Cardiovascular", esc:["Dolor torácico"], pres:"Tableta/spray 0.4 mg sublingual",
  dosis:"0.4 mg SL c/5 min, hasta 3 dosis, si TA sistólica > 90 mmHg.", peso:"No en pediatría.", via:"Sublingual",
  ind:"Angina / dolor torácico isquémico.", bandera:"No administrar con TAS<90, infarto de ventrículo derecho o uso de inhibidores de la fosfodiesterasa (sildenafil).", ref:[2]},
 {n:"Salbutamol", fam:"Respiratorio", esc:["Crisis asmática"], pres:"Solución para nebulizar 5 mg/mL",
  dosis:"2.5-5 mg nebulizado con oxígeno, repetir según respuesta.", peso:"Pediátrico: 2.5 mg nebulizado.", via:"Inhalado / nebulizado",
  ind:"Broncoespasmo, crisis asmática, EPOC agudizado.", ref:[2,3]},
 {n:"Bromuro de ipratropio", fam:"Respiratorio", esc:["Crisis asmática"], pres:"Solución para nebulizar 0.5 mg",
  dosis:"0.5 mg nebulizado junto con salbutamol.", peso:"Pediátrico: 0.25 mg nebulizado.", via:"Nebulizado",
  ind:"Broncoespasmo (coadyuvante del salbutamol).", ref:[2]},
 {n:"Naloxona", fam:"Antídotos", esc:["Intoxicación"], pres:"Ampolleta 0.4 mg/1 mL",
  dosis:"0.4-2 mg IV/IM/IN, repetir c/2-3 min hasta respuesta.", peso:"Pediátrico: 0.1 mg/kg.", via:"IV / IM / Intranasal",
  ind:"Depresión respiratoria por opioides.", ref:[2]},
 {n:"Naloxona intranasal", fam:"Antídotos", esc:["Intoxicación"], pres:"Atomizador 4 mg",
  dosis:"4 mg en una narina, repetir c/2-3 min en la narina opuesta.", peso:"Igual en adolescentes.", via:"Intranasal",
  ind:"Sobredosis de opioides fuera de acceso venoso.", ref:[2]},
 {n:"Glucosa 50% (Dextrosa)", fam:"Endocrino", esc:["Hipoglucemia"], pres:"Ampolleta 50% (25 g/50 mL)",
  dosis:"25 g IV (50 mL de D50) en hipoglucemia confirmada con glucómetro.", peso:"Pediátrico: usar D25 (2-4 mL/kg) o D10.", via:"IV",
  ind:"Hipoglucemia con alteración del estado de conciencia.", ref:[2]},
 {n:"Midazolam", fam:"Neurológico", esc:["Convulsión"], pres:"Ampolleta 5 mg/5 mL o 15 mg/3 mL",
  dosis:"Crisis convulsiva: 0.1-0.2 mg/kg IM/IV; adulto 10 mg IM.", peso:"Pediátrico: 0.1-0.2 mg/kg (máx 10 mg).", via:"IM / IV / Intranasal",
  ind:"Estado epiléptico, sedación.", bandera:"Vigilar depresión respiratoria e hipotensión.", ref:[2,3]},
 {n:"Diazepam", fam:"Neurológico", esc:["Convulsión"], pres:"Ampolleta 10 mg/2 mL",
  dosis:"5-10 mg IV lento; puede repetir a los 10-15 min.", peso:"Pediátrico: 0.15-0.2 mg/kg IV (máx 10 mg).", via:"IV / rectal",
  ind:"Estado epiléptico (alternativa a midazolam).", ref:[2]},
 {n:"Sulfato de magnesio", fam:"Cardiovascular", esc:["Paro cardiaco","Crisis asmática"], pres:"Ampolleta 1 g/10 mL",
  dosis:"Torsades de Pointes: 1-2 g IV. Asma grave: 2 g IV en 20 min. Eclampsia: 4-6 g IV de impregnación.", peso:"Pediátrico: 25-50 mg/kg.", via:"IV",
  ind:"Torsades, asma grave refractaria, eclampsia.", ref:[0,2,8]},
 {n:"Ketorolaco", fam:"Analgesia", esc:["Dolor"], pres:"Ampolleta 30 mg/1 mL",
  dosis:"30 mg IV o 60 mg IM dosis única.", peso:"No menores de 2 años.", via:"IV / IM",
  ind:"Dolor moderado a severo sin sangrado ni falla renal.", ref:[2,4]},
 {n:"Metamizol", fam:"Analgesia", esc:["Dolor"], pres:"Ampolleta 1 g/2 mL",
  dosis:"1-2 g IV lento diluido.", peso:"Pediátrico: 10-20 mg/kg.", via:"IV lento",
  ind:"Dolor moderado y fiebre.", bandera:"Administrar lento y diluido: riesgo de hipotensión.", ref:[2]},
 {n:"Fentanilo", fam:"Analgesia", esc:["Dolor"], pres:"Ampolleta 0.5 mg/10 mL (50 mcg/mL)",
  dosis:"1-2 mcg/kg IV/IN lento; vigilar depresión respiratoria.", peso:"Pediátrico: 1-2 mcg/kg.", via:"IV / Intranasal",
  ind:"Dolor severo, trauma.", bandera:"Vigilar hipoventilación e hipotensión. Tener naloxona disponible.", ref:[2,4]},
 {n:"Difenhidramina", fam:"Alergias", esc:["Anafilaxia"], pres:"Ampolleta 100 mg/2 mL",
  dosis:"25-50 mg IV/IM.", peso:"Pediátrico: 1 mg/kg (máx 50 mg).", via:"IV / IM",
  ind:"Reacción alérgica / anafilaxia (coadyuvante de la adrenalina).", ref:[2,3]},
 {n:"Hidrocortisona", fam:"Endocrino", esc:["Anafilaxia","Crisis asmática"], pres:"Frasco 100 mg",
  dosis:"100-200 mg IV.", peso:"Pediátrico: 2-4 mg/kg.", via:"IV",
  ind:"Anafilaxia, asma grave, insuficiencia suprarrenal.", ref:[2]},
 {n:"Metilprednisolona", fam:"Endocrino", esc:["Crisis asmática","Anafilaxia"], pres:"Frasco 500 mg",
  dosis:"1-2 mg/kg IV.", peso:"Pediátrico: 1-2 mg/kg (máx 60 mg).", via:"IV",
  ind:"Asma grave, reacción alérgica, broncoespasmo.", ref:[2]},
 {n:"Ondansetrón", fam:"Gastrointestinal", esc:["Náusea"], pres:"Ampolleta 4 mg/2 mL",
  dosis:"4-8 mg IV lento.", peso:"Pediátrico: 0.1-0.15 mg/kg.", via:"IV",
  ind:"Náusea y vómito.", ref:[2]},
 {n:"Butilhioscina", fam:"Gastrointestinal", esc:["Dolor"], pres:"Ampolleta 20 mg/1 mL",
  dosis:"20 mg IV/IM lento.", peso:"Pediátrico: 0.3-0.6 mg/kg.", via:"IV / IM",
  ind:"Dolor cólico (abdominal, renal, biliar).", ref:[2]},
 {n:"Solución Hartmann", fam:"Soluciones", esc:["Choque"], pres:"Bolsa 1000 mL",
  dosis:"Bolo 250-500 mL IV y reevaluar; en trauma, hipotensión permisiva.", peso:"Pediátrico: 20 mL/kg en bolo, reevaluar.", via:"IV / IO",
  ind:"Reposición de volumen, choque hipovolémico.", ref:[1,2]},
 {n:"Solución salina 0.9%", fam:"Soluciones", esc:["Choque"], pres:"Bolsa 1000 mL",
  dosis:"Bolo 250-500 mL IV y reevaluar.", peso:"Pediátrico: 20 mL/kg en bolo.", via:"IV / IO",
  ind:"Reposición de volumen, dilución de medicamentos.", ref:[1,2]},
 {n:"Bicarbonato de sodio", fam:"Cardiovascular", esc:["Paro cardiaco","Intoxicación"], pres:"Ampolleta 7.5% (0.9 mEq/mL)",
  dosis:"1 mEq/kg IV en acidosis grave documentada o intoxicación por antidepresivos tricíclicos / hiperkalemia.", peso:"Pediátrico: 1 mEq/kg.", via:"IV",
  ind:"Acidosis metabólica grave, hiperkalemia, intoxicación por tricíclicos.", ref:[0]},
 {n:"Clopidogrel", fam:"Cardiovascular", esc:["Dolor torácico"], pres:"Tableta 75 mg",
  dosis:"Carga 300-600 mg VO en infarto con elevación del ST (según protocolo).", peso:"No de rutina en pediatría.", via:"VO",
  ind:"SICA con elevación del ST (coadyuvante del AAS).", ref:[2,4]},
 {n:"Furosemida", fam:"Cardiovascular", esc:["Edema agudo"], pres:"Ampolleta 20 mg/2 mL",
  dosis:"20-40 mg IV lento.", peso:"Pediátrico: 1 mg/kg.", via:"IV",
  ind:"Edema agudo pulmonar / insuficiencia cardiaca.", ref:[2]},
 {n:"Paracetamol IV", fam:"Analgesia", esc:["Dolor","Fiebre"], pres:"Frasco 1 g/100 mL",
  dosis:"1 g IV en 15 min.", peso:"Pediátrico: 15 mg/kg.", via:"IV",
  ind:"Dolor leve-moderado y fiebre.", ref:[2]},
 {n:"Oxígeno", fam:"Respiratorio", esc:["Insuficiencia respiratoria"], pres:"Tanque / regulador",
  dosis:"Titular para SpO2 ≥ 94%: puntas 1-6 L/min, mascarilla simple 6-10 L/min, reservorio 10-15 L/min.", peso:"Mismo objetivo de SpO2.", via:"Inhalado",
  ind:"Hipoxia, dificultad respiratoria, choque, paro.", ref:[0,2]}
];
window.FARM_FAMILIAS = ["Todas","Cardiovascular","Respiratorio","Neurológico","Analgesia","Endocrino","Alergias","Antídotos","Gastrointestinal","Soluciones"];

// ---- GUÍA CLÍNICA (protocolos) ----
window.PROTOCOLOS = [
 {id:"sica", n:"Dolor torácico / SICA", cat:"Cardiovascular", color:"r",
  rec:["Dolor retroesternal opresivo, puede irradiar a brazo izquierdo, cuello o mandíbula.","Diaforesis, náusea, disnea.","ECG de 12 derivaciones en los primeros 10 minutos."],
  manejo:["Monitorización y oxígeno solo si SpO2 < 90%.","AAS 160-300 mg masticado si no hay contraindicación.","Nitroglicerina 0.4 mg SL c/5 min (máx 3) si TAS > 90.","Analgesia y traslado a unidad con capacidad de reperfusión.","Aviso al hospital receptor (código infarto si hay elevación del ST)."],
  banderas:["Elevación del ST en el ECG.","Hipotensión, síncope o datos de choque.","Dolor que no cede con nitratos."], ref:[2,4]},
 {id:"pcr", n:"Paro cardiorrespiratorio", cat:"Reanimación", color:"r",
  rec:["Inconsciencia, sin respiración o solo boqueo, sin pulso central en 10 seg.","Confirmar ritmo con monitor: desfibrilable (FV/TV) o no desfibrilable (AESP/asistolia)."],
  manejo:["Compresiones de alta calidad: 100-120/min, 5-6 cm, permitir reexpansión completa.","Relación 30:2 (un rescatador) o continuas con vía aérea avanzada.","Minimizar interrupciones; rotar compresor cada 2 min.","Desfibrilar cuanto antes si es FV/TV sin pulso.","Adrenalina 1 mg c/3-5 min; amiodarona 300 mg tras la 3.ª descarga en ritmo desfibrilable.","Buscar y tratar causas reversibles (H y T)."],
  banderas:["Las 5 H: hipovolemia, hipoxia, hidrogeniones (acidosis), hipo/hiperkalemia, hipotermia.","Las 5 T: taponamiento, neumotórax a tensión, trombosis (coronaria/pulmonar), tóxicos."], ref:[0]},
 {id:"anafilaxia", n:"Anafilaxia", cat:"Alergias", color:"r",
  rec:["Inicio rápido tras exposición a un alérgeno.","Compromiso de piel/mucosas + vía aérea, respiración o circulación.","Urticaria, angioedema, sibilancias, hipotensión."],
  manejo:["Adrenalina 0.3-0.5 mg IM en muslo lo antes posible, repetir c/5-15 min.","Oxígeno y posición en decúbito con piernas elevadas si hay hipotensión.","Líquidos IV en bolo si hay choque.","Salbutamol nebulizado si hay broncoespasmo.","Difenhidramina e hidrocortisona como coadyuvantes."],
  banderas:["Estridor o dificultad respiratoria progresiva.","Hipotensión que no responde a adrenalina."], ref:[2,3]},
 {id:"asma", n:"Crisis asmática", cat:"Respiratorio", color:"a",
  rec:["Disnea, sibilancias, tos, uso de músculos accesorios.","Dificultad para hablar en oraciones completas en los casos graves."],
  manejo:["Posición cómoda, oxígeno para mantener SpO2 ≥ 94%.","Salbutamol 2.5-5 mg nebulizado, repetir según respuesta.","Bromuro de ipratropio asociado al salbutamol.","Hidrocortisona o metilprednisolona IV en crisis moderada-grave.","Sulfato de magnesio 2 g IV en crisis grave refractaria.","Traslado; vigilar fatiga respiratoria."],
  banderas:["Silencio auscultatorio, cianosis o somnolencia.","SpO2 < 90% a pesar del tratamiento."], ref:[2,3]},
 {id:"evc", n:"Enfermedad vascular cerebral", cat:"Neurológico", color:"a",
  rec:["Déficit neurológico súbito: cara, brazo, lenguaje (escala FAST/Cincinnati).","Registrar la hora de inicio de los síntomas (clave para reperfusión)."],
  manejo:["Vía aérea y oxígeno según necesidad.","Glucemia capilar (descartar hipoglucemia).","No bajar la presión de forma agresiva en campo.","Traslado rápido a unidad con capacidad de código cerebral; preaviso."],
  banderas:["Hora de inicio dentro de la ventana de tratamiento.","Deterioro del estado de conciencia."], ref:[2]},
 {id:"hipoglucemia", n:"Hipoglucemia", cat:"Endocrino", color:"a",
  rec:["Glucemia capilar baja con alteración del estado de conciencia, diaforesis, temblor.","Antecedente de diabetes / uso de insulina."],
  manejo:["Si está consciente y protege la vía aérea: carbohidratos vía oral.","Si hay alteración de la conciencia: glucosa 50% 25 g IV.","Reevaluar glucemia a los minutos.","En pediátricos usar D25 o D10."],
  banderas:["No recupera el estado de conciencia tras corregir la glucosa.","Convulsión asociada."], ref:[2]},
 {id:"trauma", n:"Trauma grave (XABCDE)", cat:"Trauma prehospitalario", color:"r",
  rec:["Mecanismo de alta energía.","Hemorragia evidente, alteración de conciencia o signos de choque."],
  manejo:["X: control de hemorragia exanguinante (presión directa, torniquete).","A: vía aérea con control cervical.","B: ventilación y oxígeno; buscar neumotórax.","C: circulación, control de hemorragias, accesos y líquidos con criterio.","D: déficit neurológico (Glasgow, pupilas, glucemia).","E: exposición y prevención de hipotermia.","Traslado al centro de trauma; no retrasar por procedimientos."],
  banderas:["Choque que no responde.","Glasgow ≤ 8 (considerar vía aérea avanzada)."], ref:[1]},
 {id:"tce", n:"Traumatismo craneoencefálico", cat:"Trauma prehospitalario", color:"r",
  rec:["Trauma craneal con pérdida del estado de alerta, amnesia o Glasgow en descenso.","Vómito, pupilas asimétricas, convulsión."],
  manejo:["Control cervical y vía aérea; evitar hipoxia e hipotensión (matan al cerebro).","Oxígeno para SpO2 ≥ 94%; ventilar normal (no hiperventilar salvo herniación).","Cabecera a 30° si no hay contraindicación.","Glucemia y Glasgow seriado; traslado a centro con TAC/neurocirugía."],
  banderas:["Caída de 2 o más puntos de Glasgow.","Pupila dilatada unilateral o postura anormal (herniación)."], ref:[1,4]},
 {id:"hemorragia", n:"Hemorragia externa masiva", cat:"Trauma prehospitalario", color:"r",
  rec:["Sangrado activo que no cede con presión simple.","Signos de choque: taquicardia, piel fría, llenado capilar lento."],
  manejo:["Presión directa firme y sostenida.","Torniquete proximal si no cede (anotar la hora).","Apósito hemostático en uniones (ingle, axila, cuello).","Prevenir hipotermia; traslado rápido.","Líquidos con criterio (hipotensión permisiva en trauma)."],
  banderas:["Sangrado que no se controla.","Choque que progresa pese al manejo."], ref:[1]},
 {id:"quemadura", n:"Quemaduras", cat:"Trauma prehospitalario", color:"a",
  rec:["Lesión por calor, químico o eléctrico; calcular superficie (regla de los 9).","Buscar quemadura de vía aérea: hollín, esputo carbonáceo, estridor."],
  manejo:["Retirar la fuente; enfriar con agua limpia (no hielo) por minutos.","Vía aérea temprana si hay datos de quemadura inhalatoria.","Cubrir con apósito limpio y seco; no reventar flictenas.","Analgesia y líquidos según extensión; prevenir hipotermia."],
  banderas:["Datos de quemadura de vía aérea.","Superficie extensa o quemadura eléctrica de alto voltaje."], ref:[2,4]},
 {id:"convulsion", n:"Convulsión / estado epiléptico", cat:"Neurológico", color:"a",
  rec:["Actividad convulsiva generalizada; estado epiléptico si dura > 5 min o son crisis repetidas sin recuperación.","Posible origen: epilepsia, hipoglucemia, fiebre, intoxicación, eclampsia."],
  manejo:["Proteger de lesiones; no meter nada a la boca.","Vía aérea lateral, oxígeno, glucemia capilar.","Midazolam 10 mg IM (o 0.1-0.2 mg/kg) si la crisis persiste.","Buscar causa (glucosa, embarazo, tóxicos); traslado."],
  banderas:["Crisis que no cede con benzodiacepina.","Embarazada (sospechar eclampsia → sulfato de magnesio)."], ref:[2,8]},
 {id:"intoxicacion", n:"Intoxicación por opioides", cat:"Reanimación", color:"r",
  rec:["Depresión del estado de conciencia, pupilas puntiformes, respiración lenta y superficial.","Antecedente de consumo o entorno sugerente."],
  manejo:["Asegurar vía aérea y ventilar (lo que mata es la hipoventilación).","Naloxona 0.4-2 mg IV/IM/IN, repetir c/2-3 min hasta respuesta.","Vigilar re-sedación (la naloxona dura menos que el opioide).","Traslado y observación."],
  banderas:["No recupera ventilación pese a naloxona (buscar otra causa).","Re-depresión al terminar el efecto de la naloxona."], ref:[2]},
 {id:"obstetrica", n:"Urgencia obstétrica / parto", cat:"Gineco-obstétrica", color:"a",
  rec:["Trabajo de parto: contracciones regulares, deseo de pujar, coronamiento.","Alarmas: sangrado abundante, convulsión (eclampsia), prolapso de cordón."],
  manejo:["Preparar material limpio; apoyar la salida de la cabeza sin jalar.","Aspirar boca y nariz del recién nacido; secar y estimular; abrigar.","Pinzar y cortar el cordón cuando deje de latir (según protocolo).","Vigilar hemorragia posparto; masaje uterino.","Eclampsia: sulfato de magnesio 4-6 g IV y traslado urgente."],
  banderas:["Sangrado masivo.","Convulsión en embarazada (eclampsia).","Prolapso de cordón o presentación anómala."], ref:[8,3]}
];
window.PROTO_CATS = ["Todas","Cardiovascular","Reanimación","Respiratorio","Neurológico","Endocrino","Alergias","Trauma prehospitalario","Gineco-obstétrica"];

// ---- VÍA AÉREA Y VENTILACIÓN ----
window.VIAAEREA = {
 indicaciones:[
  "Glasgow ≤ 8 o caída de 2 o más puntos.",
  "Ausencia de reflejos de protección (tos y deglución).",
  "Obstrucción: estridor, edema o cuerpo extraño.",
  "Trauma facial o cervical grave.",
  "Quemadura de vía aérea o inhalación de humo.",
  "Vómito o hemorragia con riesgo de broncoaspiración.",
  "Convulsión prolongada o estado epiléptico.",
  "Choque con deterioro progresivo o cianosis."
 ],
 dificil:[
  "Apertura bucal < 3 cm o Mallampati III–IV.",
  "Cuello corto, obesidad, barba o trauma facial.",
  "Movilidad cervical limitada (collarín, artrosis).",
  "Antecedente de intubación difícil."
 ],
 escalera:[
  {t:"1 · Básico", d:"Posición (olfateo o alineación en trauma), aspiración, cánula orofaríngea/nasofaríngea, oxígeno."},
  {t:"2 · Ventilación", d:"Bolsa-válvula-mascarilla a dos manos, sello adecuado, 10-12 ventilaciones/min sin hiperinsuflar."},
  {t:"3 · Supraglótico", d:"Mascarilla laríngea o i-gel cuando la BVM no es suficiente y la intubación no es posible."},
  {t:"4 · Avanzado", d:"Intubación orotraqueal con confirmación (capnografía); plan de rescate si falla."},
  {t:"5 · Rescate", d:"Vía aérea quirúrgica (cricotiroidotomía) en 'no intubo, no ventilo', según alcance y protocolo."}
 ],
 tubo:[
  {g:"Adulto hombre", v:"Tubo 8.0-8.5 · pala 3-4"},
  {g:"Adulto mujer", v:"Tubo 7.0-7.5 · pala 3"},
  {g:"Pediátrico", v:"Tubo = (edad/4)+4 (sin globo) · pala según edad"}
 ]
};

// ---- SIMULACIÓN CARDIOVASCULAR (ACLS, modo aprender) ----
window.RITMOS = [
 {id:"fv", n:"Fibrilación ventricular (FV)", grupo:"Paro", desf:true,
  desc:"Actividad eléctrica caótica y desorganizada, sin gasto cardiaco. Ritmo desfibrilable.",
  energia:"120-200 J bifásico (según fabricante).",
  pasos:["Confirmar paro: sin respuesta, sin respiración, sin pulso en 10 s.","RCP de alta calidad 100-120/min, 5-6 cm, cambio de reanimador cada 2 min.","Desfibrilar en cuanto el equipo esté cargado; 'todos fuera'.","Reanudar compresiones de inmediato 2 min antes de reevaluar.","Adrenalina 1 mg c/3-5 min; amiodarona 300 mg tras la 3.ª descarga.","Buscar causas reversibles (H y T)."],
  errores:["Cargar el desfibrilador deteniendo las compresiones.","Palpar pulso después de cada descarga.","Dar adrenalina antes de la 1.ª descarga en ritmo desfibrilable.","Hiperventilar (baja el retorno venoso)."], ref:[0]},
 {id:"tvsp", n:"TV sin pulso", grupo:"Paro", desf:true,
  desc:"Taquicardia de complejos anchos sin pulso: se trata igual que la FV.",
  energia:"120-200 J bifásico.",
  pasos:["Tratar como FV: desfibrilar + RCP de alta calidad.","Adrenalina c/3-5 min; amiodarona tras la 3.ª descarga.","Comprobar siempre el pulso con la respiración."],
  errores:["Confundirla con TV con pulso (ahí NO se desfibrila a ciegas)."], ref:[0]},
 {id:"asistolia", n:"Asistolia", grupo:"Paro", desf:false,
  desc:"Ausencia de actividad eléctrica. Ritmo NO desfibrilable.",
  energia:"No se desfibrila.",
  pasos:["RCP de alta calidad continua.","Adrenalina 1 mg c/3-5 min lo antes posible.","Confirmar en otra derivación (descartar FV fina).","Buscar y tratar causas reversibles (H y T)."],
  errores:["Desfibrilar la asistolia.","No buscar causas reversibles."], ref:[0]},
 {id:"aesp", n:"AESP (actividad eléctrica sin pulso)", grupo:"Paro", desf:false,
  desc:"Hay ritmo organizado en el monitor pero no hay pulso. NO desfibrilable.",
  energia:"No se desfibrila.",
  pasos:["RCP de alta calidad + adrenalina c/3-5 min.","La clave es tratar la causa: H y T.","Reevaluar ritmo y pulso cada 2 min."],
  errores:["Tratar solo el monitor y no buscar la causa."], ref:[0]},
 {id:"tsvp", n:"Taquicardia supraventricular", grupo:"Con pulso", desf:false,
  desc:"Taquicardia regular de complejos estrechos con pulso.",
  energia:"Inestable: cardioversión sincronizada, 100 J inicial.",
  pasos:["Estable: maniobras vagales → adenosina 6 mg IV rápido → 12 mg.","Inestable (hipotensión, dolor, alteración): cardioversión sincronizada.","Monitorizar y buscar desencadenantes."],
  errores:["Dar adenosina lenta (debe ser en bolo rápido con lavado).","No sincronizar la cardioversión."], ref:[0]},
 {id:"fa", n:"FA con respuesta rápida inestable", grupo:"Con pulso", desf:false,
  desc:"Fibrilación auricular irregular con hipotensión / inestabilidad.",
  energia:"Cardioversión sincronizada, 200 J bifásico inicial.",
  pasos:["Inestable con pulso: cardioversión sincronizada.","Siempre sincronizar para no caer en FV.","Estable: control de frecuencia según protocolo médico."],
  errores:["No sincronizar.","Cardiovertir una FA crónica estable sin indicación."], ref:[0]},
 {id:"torsades", n:"Torsades de Pointes", grupo:"Con pulso", desf:true,
  desc:"TV polimórfica sobre QT largo.",
  energia:"Desfibrilación si no hay pulso.",
  pasos:["Sulfato de magnesio 1-2 g IV.","Desfibrilar si no hay pulso.","Corregir electrolitos; suspender fármacos que alargan QT."],
  errores:["Olvidar el magnesio.","Tratarla como TV monomórfica común."], ref:[0]},
 {id:"iam", n:"Infarto con elevación del ST", grupo:"Isquemia", desf:false,
  desc:"Dolor torácico isquémico con elevación del ST en el ECG.",
  energia:"No aplica (manejo médico + reperfusión).",
  pasos:["AAS masticado + oxígeno solo si SpO2 < 90%.","Nitroglicerina si TAS > 90 y sin contraindicación.","Activar código infarto y traslado a reperfusión.","Monitorizar: riesgo de arritmia letal."],
  errores:["Retrasar el traslado por procedimientos.","Dar nitroglicerina en infarto de ventrículo derecho."], ref:[0,2]}
];
window.HT = {
 H:["Hipovolemia","Hipoxia","Hidrogeniones (acidosis)","Hipo/hiperkalemia","Hipotermia"],
 T:["Taponamiento cardiaco","Neumotórax a tensión","Tóxicos","Trombosis pulmonar","Trombosis coronaria"]
};

// ---- ECG (referencia educativa) ----
window.ECG = [
 {n:"Ritmo sinusal normal", d:"P antes de cada QRS, PR 0.12-0.20 s, QRS estrecho, 60-100 lpm.", c:"g"},
 {n:"Taquicardia sinusal", d:">100 lpm con morfología normal. Buscar causa: dolor, fiebre, hipovolemia, ansiedad.", c:"a"},
 {n:"Bradicardia sinusal", d:"<60 lpm. Tratar solo si hay síntomas (atropina).", c:"a"},
 {n:"Fibrilación auricular", d:"Irregularmente irregular, sin P definidas.", c:"a"},
 {n:"TSV paroxística", d:"Regular, estrecha, muy rápida (150-250). Maniobras vagales / adenosina.", c:"a"},
 {n:"TV monomórfica", d:"Complejos anchos regulares. Con pulso = manejo; sin pulso = desfibrilar.", c:"r"},
 {n:"Fibrilación ventricular", d:"Caótica, sin complejos. Desfibrilar + RCP.", c:"r"},
 {n:"Bloqueo AV de 3er grado", d:"Disociación completa P-QRS. Riesgo de paro; marcapasos.", c:"r"},
 {n:"IAM con elevación del ST", d:"Elevación del ST en derivaciones contiguas. Código infarto.", c:"r"}
];

// ---- CHECKLIST DE UNIDAD ----
window.CHECK_UNIDAD = {
 vehiculo:["Nivel de aceite","Nivel de refrigerante","Nivel de gasolina","Llantas y refacción","Luces y torreta","Sirena","Frenos","Limpiaparabrisas","Golpes o daños en carrocería"],
 cabina:["Radio / comunicación","Oxígeno fijo (nivel)","Tanque portátil de oxígeno","Aspirador de secreciones","Camilla principal y cinturones","Tabla rígida e inmovilizadores","Férulas","Collarines (chico/mediano/grande)"]
};

// ---- CHECKLIST DE INSUMOS ----
window.CHECK_INSUMOS = [
 {g:"Vía aérea", items:["Cánulas orofaríngeas (juego)","Cánulas nasofaríngeas","Bolsa-válvula-mascarilla adulto/pediátrico","Mascarillas de oxígeno y reservorio","Puntas nasales","Laringoscopio y hojas","Tubos endotraqueales (varios calibres)","Dispositivo supraglótico"]},
 {g:"Circulación", items:["Catéteres IV (14-24 G)","Soluciones (Hartmann / salina)","Equipos de venoclisis","Torniquete","Apósitos hemostáticos","Gasas y vendas","Tela adhesiva"]},
 {g:"Monitoreo", items:["Monitor / desfibrilador","Electrodos","Oxímetro de pulso","Baumanómetro y estetoscopio","Glucómetro y tiras","Termómetro"]},
 {g:"Medicamentos", items:["Caja de medicamentos de urgencia","Medicamentos controlados (bajo resguardo)","Sueros","Jeringas y agujas"]},
 {g:"Protección", items:["Guantes","Cubrebocas / N95","Gafas o careta","Bata / overol","Bolsas rojas RPBI","Contenedor de punzocortantes"]}
];

// ---- ATENCIÓN AMBULATORIA (tipos) ----
window.AMB_TIPOS = ["Contusión","Herida","Curación","Signos vitales","Glucemia","Nebulización","Traslado","Valoración","Otro"];

// ---- Catálogos FRAP (formato SUEM / NOM-034) ----
window.CAT = {
 sexo:["","Masculino","Femenino"],
 sangre:["","O+","O-","A+","A-","B+","B-","AB+","AB-","Desconocido"],
 tipoFrap:["Atención","Traslado"],
 causa:["Clínica","Traumática","Gineco-obstétrica"],
 servicio:["","1.ª vez","Subsecuente"],
 derecho:["","Ninguna","IMSS","ISSSTE","SEDENA/SEMAR","Seguro privado","Otra"],
 condicion:["","Estable","Inestable","Crítico"],
 avdi:["","Alerta","Respuesta a la voz","Respuesta al dolor","Inconsciente"],
 pupilas:["","Isocóricas normorreflécticas","Mióticas","Midriáticas","Anisocóricas","Sin respuesta"],
 llenado:["","Menor a 2 seg","Mayor a 2 seg"],
 viaManejo:["Aspiración","Cánula orofaríngea","Cánula nasofaríngea","BVM","Mascarilla laríngea / i-gel","Intubación orotraqueal","Oxígeno suplementario"],
 agenteTrauma:["","Vehículo automotor","Motocicleta","Atropellamiento","Caída","Arma blanca","Arma de fuego","Quemadura","Maquinaria","Agresión","Otro"],
 tipoLesion:["Contusión","Herida","Fractura","Esguince / luxación","Quemadura","Amputación","Hemorragia","Otro"],
 regiones:["Cabeza","Cara","Cuello","Tórax","Abdomen","Pelvis","Columna","Brazo der.","Brazo izq.","Pierna der.","Pierna izq."],
 traslado:["","A hospital","Negativa de atención","No amerita traslado","Fallecido en escena"],
 firmante:["Paciente","Responsable del paciente","Testigo","Paramédico que atiende","Paramédico de apoyo","Médico receptor","Médico regulador"],
 tiempos:[["llamada","Llamada"],["salida","Salida de base"],["arribo","Arribo a escena"],["contacto","Contacto con paciente"],["traslado","Inicio de traslado"],["hospital","Llegada a hospital"],["disponible","Disponible / base"]]
};
// Rangos de referencia de signos vitales (adulto) para la escala de color
window.VITALES = [
 {k:"ta_sis", n:"TA sistólica", u:"mmHg", min:70, max:200, ok:[90,140], step:1, def:120},
 {k:"ta_dia", n:"TA diastólica", u:"mmHg", min:40, max:130, ok:[60,90], step:1, def:80},
 {k:"fc", n:"Frecuencia cardiaca", u:"lpm", min:30, max:180, ok:[60,100], step:1, def:80},
 {k:"fr", n:"Frecuencia respiratoria", u:"rpm", min:5, max:50, ok:[12,20], step:1, def:16},
 {k:"temp", n:"Temperatura", u:"°C", min:33, max:42, ok:[36,37.5], step:0.1, def:36.5},
 {k:"spo2", n:"Saturación (SpO2)", u:"%", min:70, max:100, ok:[94,100], step:1, def:98},
 {k:"glasgow", n:"Glasgow", u:"/15", min:3, max:15, ok:[14,15], step:1, def:15},
 {k:"glucosa", n:"Glucosa capilar", u:"mg/dL", min:30, max:400, ok:[70,140], step:1, def:100}
];
// Escala de coma de Glasgow (para el cálculo guiado)
window.GLASGOW = {
 ocular:[["4","Espontánea"],["3","A la voz"],["2","Al dolor"],["1","Sin respuesta"]],
 verbal:[["5","Orientada"],["4","Confusa"],["3","Palabras inapropiadas"],["2","Sonidos"],["1","Sin respuesta"]],
 motora:[["6","Obedece órdenes"],["5","Localiza el dolor"],["4","Retira al dolor"],["3","Flexión anormal"],["2","Extensión anormal"],["1","Sin respuesta"]]
};

// Calculadora: SOLO dosis pediátricas, una entrada por indicación (nunca mezclar paro con anafilaxia).
window.CALC = [
 {n:"Adrenalina · paro (IV/IO)", k:0.01, max:1, conc:0.1, u:"mg", nota:"Dilución 1:10,000 (0.1 mg/mL)"},
 {n:"Adrenalina · anafilaxia (IM)", k:0.01, max:0.3, conc:1, u:"mg", nota:"Ampolleta 1:1000 (1 mg/mL), sin diluir"},
 {n:"Amiodarona · FV/TV sin pulso", k:5, max:300, conc:50, u:"mg"},
 {n:"Atropina · bradicardia", k:0.02, min:0.1, max:0.5, conc:1, u:"mg"},
 {n:"Adenosina · TSV, 1.ª dosis", k:0.1, max:6, conc:3, u:"mg"},
 {n:"Naloxona · opioides", k:0.1, max:2, conc:0.4, u:"mg"},
 {n:"Midazolam · convulsión (IM)", k:0.2, max:10, conc:5, u:"mg", nota:"Presentación 15 mg/3 mL"},
 {n:"Diazepam · convulsión (IV)", k:0.2, max:10, conc:5, u:"mg"},
 {n:"Difenhidramina", k:1, max:50, conc:50, u:"mg"},
 {n:"Ondansetrón", k:0.1, max:4, conc:2, u:"mg"},
 {n:"Bicarbonato de sodio", k:1, max:50, conc:0.9, u:"mEq"},
 {n:"Paracetamol IV", k:15, max:1000, conc:10, u:"mg"}
];
